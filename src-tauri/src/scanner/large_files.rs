use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Instant, SystemTime, UNIX_EPOCH};

use tauri::{AppHandle, Emitter};
use walkdir::WalkDir;

use crate::models::{LargeFileItem, ScanProgressEvent};
use crate::safety::{
    classify_extension, folder_looks_like_installed_app, is_app_dir_below_root,
    is_app_or_runtime_extension, is_in_user_downloads, is_path_protected, score_large_file,
    should_skip_scan_dir,
};

pub fn scan_large_files_in_path(
    root: &Path,
    min_size_bytes: u64,
    custom_exclusions: &[String],
    cancel: &AtomicBool,
    app: Option<&AppHandle>,
) -> Vec<LargeFileItem> {
    let now_secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);

    let mut results = Vec::new();
    let mut scanned_files: u64 = 0;
    let mut found_bytes: u64 = 0;
    let mut last_emit = Instant::now();

    let walker = WalkDir::new(root)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| {
            if e.depth() == 0 {
                return true;
            }
            if e.file_type().is_dir() {
                let dir = e.path();
                return !should_skip_scan_dir(dir, custom_exclusions)
                    && !is_app_dir_below_root(dir, root)
                    && !folder_looks_like_installed_app(dir);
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
            if size >= min_size_bytes {
                if is_path_protected(path, custom_exclusions) {
                    continue;
                }

                let modified_ts = meta
                    .modified()
                    .ok()
                    .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                    .map(|d| d.as_secs() as i64)
                    .unwrap_or(now_secs);
                let modified_days_ago = ((now_secs - modified_ts).max(0) / 86_400) as u64;

                let ext = path
                    .extension()
                    .and_then(|e| e.to_str())
                    .unwrap_or("")
                    .to_lowercase();
                if is_app_or_runtime_extension(&ext) {
                    continue;
                }
                let parent_dir = path.parent().unwrap_or(path);
                if !is_in_user_downloads(path) && folder_looks_like_installed_app(parent_dir) {
                    continue;
                }
                let category = classify_extension(&ext);
                let (risk, smart_score, smart_selected, reason_key, reason_detail) =
                    score_large_file(path, size, modified_days_ago, category);

                let name = path
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or("Unknown")
                    .to_string();
                let parent = path
                    .parent()
                    .map(|p| p.to_string_lossy().to_string())
                    .unwrap_or_default();

                found_bytes = found_bytes.saturating_add(size);
                results.push(LargeFileItem {
                    path: path.to_string_lossy().to_string(),
                    name,
                    parent,
                    extension: ext,
                    category,
                    size_bytes: size,
                    modified_ts,
                    modified_days_ago,
                    risk,
                    smart_score,
                    smart_selected,
                    smart_reason_key: reason_key,
                    smart_reason_detail: reason_detail,
                });
            }
        }

        if let Some(handle) = app {
            if last_emit.elapsed().as_millis() >= 120 {
                last_emit = Instant::now();
                let _ = handle.emit(
                    "scan-progress",
                    ScanProgressEvent {
                        stage: "large_files".to_string(),
                        current_path: path.to_string_lossy().to_string(),
                        scanned_files,
                        found_bytes,
                        percent: 55,
                    },
                );
            }
        }
    }

    results.sort_by(|a, b| b.size_bytes.cmp(&a.size_bytes));
    results.truncate(600);
    results
}
