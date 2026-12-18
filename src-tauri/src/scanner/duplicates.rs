use std::collections::HashMap;
use std::fs::File;
use std::io::{BufReader, Read};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Instant, UNIX_EPOCH};

use rayon::prelude::*;
use tauri::{AppHandle, Emitter};
use walkdir::WalkDir;

use crate::models::{DuplicateFileItem, DuplicateGroup, DuplicateScanResult, ScanProgressEvent};
use crate::safety::{choose_canonical_copy, is_path_protected, should_skip_scan_dir};

fn hash_prefix_8kb(path: &Path) -> Option<[u8; 32]> {
    let mut file = File::open(path).ok()?;
    let mut buf = [0u8; 8192];
    let n = file.read(&mut buf).ok()?;
    Some(*blake3::hash(&buf[..n]).as_bytes())
}

pub fn hash_full_blake3(path: &Path) -> Option<String> {
    let file = File::open(path).ok()?;
    let mut reader = BufReader::with_capacity(65536, file);
    let mut hasher = blake3::Hasher::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = reader.read(&mut buf).ok()?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Some(hasher.finalize().to_hex().to_string())
}

pub fn scan_duplicates_in_path(
    root: &Path,
    min_size_bytes: u64,
    custom_exclusions: &[String],
    cancel: &AtomicBool,
    app: Option<&AppHandle>,
) -> DuplicateScanResult {
    let mut by_size: HashMap<u64, Vec<PathBuf>> = HashMap::new();
    let mut scanned_files: u64 = 0;
    let mut last_emit = Instant::now();

    let walker = WalkDir::new(root)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| {
            if e.depth() == 0 {
                return true;
            }
            if e.file_type().is_dir() {
                return !should_skip_scan_dir(e.path(), custom_exclusions);
            }
            true
        });

    for entry in walker.flatten() {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        if !entry.file_type().is_file() {
            continue;
        }
        scanned_files += 1;
        let path = entry.path();
        if let Ok(meta) = entry.metadata() {
            let size = meta.len();
            if size >= min_size_bytes && !is_path_protected(path, custom_exclusions) {
                by_size.entry(size).or_default().push(path.to_path_buf());
            }
        }

        if let Some(handle) = app {
            if last_emit.elapsed().as_millis() >= 140 {
                last_emit = Instant::now();
                let _ = handle.emit(
                    "scan-progress",
                    ScanProgressEvent {
                        stage: "duplicates".to_string(),
                        current_path: path.to_string_lossy().to_string(),
                        scanned_files,
                        found_bytes: 0,
                        percent: 78,
                    },
                );
            }
        }
    }

    if cancel.load(Ordering::Relaxed) {
        return DuplicateScanResult {
            groups: Vec::new(),
            total_wasted_bytes: 0,
            total_groups: 0,
        };
    }

    // Stage 2: 8KB prefix hash for size collisions
    let size_candidates: Vec<(u64, Vec<PathBuf>)> = by_size
        .into_iter()
        .filter(|(_, paths)| paths.len() >= 2)
        .collect();

    let prefix_groups: Vec<(u64, Vec<PathBuf>)> = size_candidates
        .into_par_iter()
        .flat_map(|(size, paths)| {
            if cancel.load(Ordering::Relaxed) {
                return Vec::new();
            }
            let mut map: HashMap<[u8; 32], Vec<PathBuf>> = HashMap::new();
            for p in paths {
                if let Some(h) = hash_prefix_8kb(&p) {
                    map.entry(h).or_default().push(p);
                }
            }
            map.into_values()
                .filter(|v| v.len() >= 2)
                .map(|v| (size, v))
                .collect::<Vec<_>>()
        })
        .collect();

    // Stage 3: Full BLAKE3 verification
    let mut groups: Vec<DuplicateGroup> = prefix_groups
        .into_par_iter()
        .flat_map(|(size, paths)| {
            if cancel.load(Ordering::Relaxed) {
                return Vec::new();
            }
            let mut map: HashMap<String, Vec<PathBuf>> = HashMap::new();
            for p in paths {
                if let Some(full) = hash_full_blake3(&p) {
                    map.entry(full).or_default().push(p);
                }
            }
            map.into_iter()
                .filter(|(_, v)| v.len() >= 2)
                .map(|(hash, v)| {
                    let keep_idx = choose_canonical_copy(&v);
                    let wasted_bytes = size.saturating_mul((v.len() - 1) as u64);
                    let items = v
                        .into_iter()
                        .enumerate()
                        .map(|(idx, p)| {
                            let modified_ts = std::fs::metadata(&p)
                                .ok()
                                .and_then(|m| m.modified().ok())
                                .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                                .map(|d| d.as_secs() as i64)
                                .unwrap_or(0);
                            let name = p
                                .file_name()
                                .and_then(|n| n.to_str())
                                .unwrap_or("File")
                                .to_string();
                            let parent = p
                                .parent()
                                .map(|par| par.to_string_lossy().to_string())
                                .unwrap_or_default();
                            let keep = idx == keep_idx;
                            DuplicateFileItem {
                                path: p.to_string_lossy().to_string(),
                                name,
                                parent,
                                size_bytes: size,
                                modified_ts,
                                keep_recommended: keep,
                                smart_selected: !keep,
                            }
                        })
                        .collect();

                    DuplicateGroup {
                        hash,
                        size_bytes: size,
                        wasted_bytes,
                        items,
                    }
                })
                .collect::<Vec<_>>()
        })
        .collect();

    groups.sort_by(|a, b| b.wasted_bytes.cmp(&a.wasted_bytes));
    groups.truncate(250);

    let total_wasted_bytes: u64 = groups.iter().map(|g| g.wasted_bytes).sum();
    let total_groups = groups.len();

    DuplicateScanResult {
        groups,
        total_wasted_bytes,
        total_groups,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn detects_exact_blake3_duplicates() {
        let dir = std::env::temp_dir().join("shardclear_test_dups");
        let _ = fs_remove_all_safe(&dir);
        std::fs::create_dir_all(&dir).unwrap();

        let payload = vec![42u8; 2048];
        let p1 = dir.join("alpha.bin");
        let p2 = dir.join("alpha (1).bin");
        let p3 = dir.join("unique.bin");

        std::fs::File::create(&p1).unwrap().write_all(&payload).unwrap();
        std::fs::File::create(&p2).unwrap().write_all(&payload).unwrap();
        std::fs::File::create(&p3).unwrap().write_all(&[99u8; 2048]).unwrap();

        let cancel = AtomicBool::new(false);
        let res = scan_duplicates_in_path(&dir, 1024, &[], &cancel, None);
        assert_eq!(res.groups.len(), 1);
        assert_eq!(res.groups[0].items.len(), 2);
        assert_eq!(res.total_wasted_bytes, 2048);
        let smart_count = res.groups[0].items.iter().filter(|i| i.smart_selected).count();
        assert_eq!(smart_count, 1);

        let _ = fs_remove_all_safe(&dir);
    }

    fn fs_remove_all_safe(p: &Path) -> std::io::Result<()> {
        if p.exists() {
            std::fs::remove_dir_all(p)?;
        }
        Ok(())
    }
}
