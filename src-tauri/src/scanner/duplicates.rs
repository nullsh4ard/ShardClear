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
use crate::safety::{
    choose_canonical_copy, folder_looks_like_installed_app, is_app_dir_below_root,
    is_safe_duplicate_candidate, should_skip_scan_dir,
};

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

fn duplicate_search_roots(root: &Path) -> Vec<PathBuf> {
    let is_win_root = {
        let s = root.to_string_lossy();
        s.len() <= 3 && s.contains(':')
    };
    let is_unix_root = root == Path::new("/");

    if is_win_root || is_unix_root {
        let mut roots = Vec::new();
        for dir in [
            dirs::download_dir(),
            dirs::document_dir(),
            dirs::desktop_dir(),
            dirs::picture_dir(),
            dirs::video_dir(),
            dirs::audio_dir(),
        ]
        .into_iter()
        .flatten()
        {
            if dir.exists() {
                roots.push(dir);
            }
        }
        if roots.is_empty() {
            roots.push(root.to_path_buf());
        }
        roots
    } else {
        vec![root.to_path_buf()]
    }
}

pub fn scan_duplicates_in_path(
    root: &Path,
    min_size_bytes: u64,
    custom_exclusions: &[String],
    cancel: &AtomicBool,
    app: Option<&AppHandle>,
) -> DuplicateScanResult {
    let search_roots = duplicate_search_roots(root);
    let mut by_size: HashMap<u64, Vec<PathBuf>> = HashMap::new();
    let mut scanned_files: u64 = 0;
    let mut last_emit = Instant::now();

    for sr in search_roots {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        let walker = WalkDir::new(&sr)
            .follow_links(false)
            .into_iter()
            .filter_entry(|e| {
                if e.depth() == 0 {
                    return true;
                }
                if e.file_type().is_dir() {
                    let dir = e.path();
                    if should_skip_scan_dir(dir, custom_exclusions)
                        || is_app_dir_below_root(dir, &sr)
                        || folder_looks_like_installed_app(dir)
                    {
                        return false;
                    }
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
                if size >= min_size_bytes && is_safe_duplicate_candidate(path, &sr, custom_exclusions)
                {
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

    #[test]
    fn skips_dlls_and_installed_app_files_allows_downloads_installers() {
        let dir = std::env::temp_dir().join("shardclear_test_dups_apps");
        let _ = fs_remove_all_safe(&dir);

        let downloads = dir.join("Downloads");
        let docs = dir.join("Documents");
        let portable_app = dir.join("PortableApp");
        std::fs::create_dir_all(&downloads).unwrap();
        std::fs::create_dir_all(&docs).unwrap();
        std::fs::create_dir_all(&portable_app).unwrap();

        let dll_payload = vec![11u8; 2048];
        let exe_payload = vec![22u8; 2048];
        let asset_payload = vec![33u8; 2048];

        // Identical DLLs in Downloads & Documents -> must be ignored
        std::fs::File::create(downloads.join("helper.dll"))
            .unwrap()
            .write_all(&dll_payload)
            .unwrap();
        std::fs::File::create(docs.join("helper.dll"))
            .unwrap()
            .write_all(&dll_payload)
            .unwrap();

        // Installed/portable app folder with a DLL + exe + data file -> must be ignored
        std::fs::File::create(portable_app.join("core.dll"))
            .unwrap()
            .write_all(&[7u8; 2048])
            .unwrap();
        std::fs::File::create(portable_app.join("app.exe"))
            .unwrap()
            .write_all(&exe_payload)
            .unwrap();
        std::fs::File::create(portable_app.join("data.bin"))
            .unwrap()
            .write_all(&asset_payload)
            .unwrap();

        // Identical data.bin outside app folder -> only 1 copy outside portable_app, so 0 groups!
        std::fs::File::create(docs.join("data.bin"))
            .unwrap()
            .write_all(&asset_payload)
            .unwrap();

        // Identical executables in Documents -> must be ignored (outside Downloads)
        std::fs::File::create(docs.join("tool_a.exe"))
            .unwrap()
            .write_all(&exe_payload)
            .unwrap();
        std::fs::File::create(docs.join("tool_b.exe"))
            .unwrap()
            .write_all(&exe_payload)
            .unwrap();

        // Identical installers INSIDE Downloads -> MUST be detected!
        std::fs::File::create(downloads.join("setup.exe"))
            .unwrap()
            .write_all(&exe_payload)
            .unwrap();
        std::fs::File::create(downloads.join("setup (1).exe"))
            .unwrap()
            .write_all(&exe_payload)
            .unwrap();

        let cancel = AtomicBool::new(false);
        let res = scan_duplicates_in_path(&dir, 1024, &[], &cancel, None);

        assert_eq!(res.groups.len(), 1);
        assert_eq!(res.groups[0].items.len(), 2);
        assert!(res.groups[0]
            .items
            .iter()
            .all(|i| i.path.to_lowercase().contains("downloads") && i.name.ends_with(".exe")));
        assert_eq!(
            res.groups[0].items.iter().filter(|i| i.smart_selected).count(),
            1
        );

        let _ = fs_remove_all_safe(&dir);
    }

    fn fs_remove_all_safe(p: &Path) -> std::io::Result<()> {
        if p.exists() {
            std::fs::remove_dir_all(p)?;
        }
        Ok(())
    }
}
