use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use walkdir::WalkDir;

use crate::models::DevProjectArtifact;
use crate::safety::{is_path_protected, should_skip_scan_dir};

fn dir_size_fast(path: &Path, cancel: &AtomicBool) -> u64 {
    let mut total = 0u64;
    for entry in WalkDir::new(path).follow_links(false).into_iter().flatten() {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        if entry.file_type().is_file() {
            if let Ok(m) = entry.metadata() {
                total = total.saturating_add(m.len());
            }
        }
    }
    total
}

fn detect_artifact_kind(dir_path: &Path) -> Option<&'static str> {
    let name = dir_path.file_name()?.to_str()?;
    let parent = dir_path.parent()?;

    match name {
        "target" if parent.join("Cargo.toml").exists() => Some("Rust target"),
        "node_modules" if parent.join("package.json").exists() => Some("Node modules"),
        ".next" | ".nuxt" | "dist" if parent.join("package.json").exists() => Some("Web build"),
        ".venv" | "venv"
            if parent.join("pyproject.toml").exists() || parent.join("requirements.txt").exists() =>
        {
            Some("Python venv")
        }
        "__pycache__" => Some("Python cache"),
        "DerivedData" => Some("Xcode DerivedData"),
        _ => None,
    }
}

pub fn scan_dev_artifacts_in_path(
    root: &Path,
    custom_exclusions: &[String],
    cancel: &AtomicBool,
) -> Vec<DevProjectArtifact> {
    let now_secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);

    let mut matched_dirs: Vec<(std::path::PathBuf, &'static str)> = Vec::new();

    let mut it = WalkDir::new(root)
        .follow_links(false)
        .max_depth(7)
        .into_iter();

    while let Some(entry_res) = it.next() {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        let Ok(entry) = entry_res else {
            continue;
        };
        if !entry.file_type().is_dir() {
            continue;
        }
        let p = entry.path();
        if entry.depth() > 0 && should_skip_scan_dir(p, custom_exclusions) {
            it.skip_current_dir();
            continue;
        }

        if let Some(kind) = detect_artifact_kind(p) {
            if !is_path_protected(p, custom_exclusions) {
                matched_dirs.push((p.to_path_buf(), kind));
            }
            // Never recurse inside matched node_modules / target / venv
            it.skip_current_dir();
        }
    }

    let mut artifacts = Vec::new();
    for (artifact_path, kind) in matched_dirs {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        let size_bytes = dir_size_fast(&artifact_path, cancel);
        if size_bytes < 5 * 1024 * 1024 {
            continue;
        }

        let project_root = artifact_path.parent().unwrap_or(&artifact_path);
        let project_name = project_root
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("Project")
            .to_string();

        let modified_ts = fs::metadata(project_root)
            .ok()
            .and_then(|m| m.modified().ok())
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_secs() as i64)
            .unwrap_or(now_secs);
        let inactive_days = ((now_secs - modified_ts).max(0) / 86_400) as u64;

        let smart_selected = inactive_days >= 30 && size_bytes >= 20 * 1024 * 1024;
        let path_str = artifact_path.to_string_lossy().to_string();

        artifacts.push(DevProjectArtifact {
            id: path_str.clone(),
            project_name,
            project_root: project_root.to_string_lossy().to_string(),
            artifact_path: path_str,
            artifact_kind: kind.to_string(),
            size_bytes,
            inactive_days,
            smart_selected,
        });
    }

    artifacts.sort_by(|a, b| b.size_bytes.cmp(&a.size_bytes));
    artifacts.truncate(150);
    artifacts
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn detects_rust_target_only_with_cargo_toml() {
        let dir = std::env::temp_dir().join("shardclear_devjunk_test");
        let _ = fs::remove_dir_all(&dir);

        let real_proj = dir.join("my_rust_app");
        let real_target = real_proj.join("target");
        fs::create_dir_all(&real_target).unwrap();
        fs::write(real_proj.join("Cargo.toml"), "[package]\nname=\"demo\"\n").unwrap();
        fs::File::create(real_target.join("big.rlib"))
            .unwrap()
            .write_all(&vec![0u8; 6 * 1024 * 1024])
            .unwrap();

        let fake_proj = dir.join("not_a_project");
        let fake_target = fake_proj.join("target");
        fs::create_dir_all(&fake_target).unwrap();
        fs::File::create(fake_target.join("random.bin"))
            .unwrap()
            .write_all(&vec![0u8; 6 * 1024 * 1024])
            .unwrap();

        let cancel = AtomicBool::new(false);
        let found = scan_dev_artifacts_in_path(&dir, &[], &cancel);

        assert_eq!(found.len(), 1);
        assert_eq!(found[0].project_name, "my_rust_app");
        assert_eq!(found[0].artifact_kind, "Rust target");

        let _ = fs::remove_dir_all(&dir);
    }
}
