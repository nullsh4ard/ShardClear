use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Instant;

use tauri::{AppHandle, Emitter};
use walkdir::WalkDir;

use crate::models::{CleanFailure, CleanReport, TrashInfo};
use crate::safety::is_path_protected;

pub fn dir_or_file_size(path: &Path) -> u64 {
    if let Ok(meta) = fs::symlink_metadata(path) {
        if meta.is_file() {
            return meta.len();
        }
        if meta.is_dir() {
            let mut total = 0u64;
            for entry in WalkDir::new(path).follow_links(false).into_iter().flatten() {
                if let Ok(m) = entry.metadata() {
                    if m.is_file() {
                        total = total.saturating_add(m.len());
                    }
                }
            }
            return total;
        }
    }
    0
}

pub fn execute_cleanup(
    paths: &[String],
    permanent: bool,
    custom_exclusions: &[String],
    app: Option<&AppHandle>,
) -> CleanReport {
    let start = Instant::now();
    let mut freed_bytes: u64 = 0;
    let mut removed_count: usize = 0;
    let mut failed: Vec<CleanFailure> = Vec::new();
    let total = paths.len().max(1);

    for (idx, raw) in paths.iter().enumerate() {
        let path = PathBuf::from(raw);
        if is_path_protected(&path, custom_exclusions) {
            failed.push(CleanFailure {
                path: raw.clone(),
                reason: "Protected system or excluded path".to_string(),
            });
            continue;
        }

        if !path.exists() {
            continue;
        }

        let size = dir_or_file_size(&path);

        if let Some(handle) = app {
            let pct = (((idx + 1) as f64 / total as f64) * 100.0).min(100.0) as u8;
            let _ = handle.emit(
                "clean-progress",
                serde_json::json!({
                    "currentPath": raw,
                    "processed": idx + 1,
                    "total": total,
                    "percent": pct,
                    "freedBytes": freed_bytes,
                }),
            );
        }

        let outcome: Result<(), String> = if permanent {
            if path.is_dir() {
                fs::remove_dir_all(&path).map_err(|e| e.to_string())
            } else {
                fs::remove_file(&path).map_err(|e| e.to_string())
            }
        } else {
            trash::delete(&path).map_err(|e| e.to_string())
        };

        match outcome {
            Ok(()) => {
                freed_bytes = freed_bytes.saturating_add(size);
                removed_count += 1;
            }
            Err(err) => {
                failed.push(CleanFailure {
                    path: raw.clone(),
                    reason: err,
                });
            }
        }
    }

    CleanReport {
        freed_bytes,
        removed_count,
        failed,
        duration_ms: start.elapsed().as_millis() as u64,
        used_trash: !permanent,
    }
}

#[cfg(windows)]
mod win_trash {
    use std::ffi::c_void;

    #[repr(C)]
    pub struct ShQueryRbInfo {
        pub cb_size: u32,
        pub i64_size: i64,
        pub i64_num_items: i64,
    }

    #[link(name = "shell32")]
    extern "system" {
        pub fn SHQueryRecycleBinW(psz_root_path: *const u16, p_sh_query_rb_info: *mut ShQueryRbInfo) -> i32;
        pub fn SHEmptyRecycleBinW(hwnd: *mut c_void, psz_root_path: *const u16, dw_flags: u32) -> i32;
    }
}

pub fn get_trash_info() -> TrashInfo {
    #[cfg(windows)]
    {
        let mut info = win_trash::ShQueryRbInfo {
            cb_size: std::mem::size_of::<win_trash::ShQueryRbInfo>() as u32,
            i64_size: 0,
            i64_num_items: 0,
        };
        let hr = unsafe { win_trash::SHQueryRecycleBinW(std::ptr::null(), &mut info) };
        if hr >= 0 {
            return TrashInfo {
                size_bytes: info.i64_size.max(0) as u64,
                item_count: info.i64_num_items.max(0) as u64,
                supported: true,
            };
        }
        return TrashInfo {
            size_bytes: 0,
            item_count: 0,
            supported: true,
        };
    }

    #[cfg(target_os = "macos")]
    {
        if let Some(home) = dirs::home_dir() {
            let trash_dir = home.join(".Trash");
            if trash_dir.exists() {
                let mut total = 0u64;
                let mut count = 0u64;
                if let Ok(rd) = fs::read_dir(&trash_dir) {
                    for entry in rd.flatten() {
                        total = total.saturating_add(dir_or_file_size(&entry.path()));
                        count += 1;
                    }
                }
                return TrashInfo {
                    size_bytes: total,
                    item_count: count,
                    supported: true,
                };
            }
        }
        TrashInfo::default()
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        if let Some(home) = dirs::home_dir() {
            let trash_files = home.join(".local/share/Trash/files");
            if trash_files.exists() {
                let mut total = 0u64;
                let mut count = 0u64;
                if let Ok(rd) = fs::read_dir(&trash_files) {
                    for entry in rd.flatten() {
                        total = total.saturating_add(dir_or_file_size(&entry.path()));
                        count += 1;
                    }
                }
                return TrashInfo {
                    size_bytes: total,
                    item_count: count,
                    supported: true,
                };
            }
        }
        TrashInfo::default()
    }
}

pub fn empty_os_trash() -> Result<u64, String> {
    let before = get_trash_info();
    if before.size_bytes == 0 && before.item_count == 0 {
        return Ok(0);
    }

    #[cfg(windows)]
    {
        // SHERB_NOCONFIRMATION (0x1) | SHERB_NOPROGRESSUI (0x2) | SHERB_NOSOUND (0x4)
        let hr = unsafe {
            win_trash::SHEmptyRecycleBinW(std::ptr::null_mut(), std::ptr::null(), 0x0007)
        };
        if hr >= 0 {
            return Ok(before.size_bytes);
        }
        return Err(format!("SHEmptyRecycleBinW failed with HRESULT 0x{:08x}", hr as u32));
    }

    #[cfg(target_os = "macos")]
    {
        if let Some(home) = dirs::home_dir() {
            let trash_dir = home.join(".Trash");
            if let Ok(rd) = fs::read_dir(&trash_dir) {
                for entry in rd.flatten() {
                    let p = entry.path();
                    if p.is_dir() {
                        let _ = fs::remove_dir_all(&p);
                    } else {
                        let _ = fs::remove_file(&p);
                    }
                }
            }
        }
        return Ok(before.size_bytes);
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        if let Some(home) = dirs::home_dir() {
            for sub in [".local/share/Trash/files", ".local/share/Trash/info"] {
                let d = home.join(sub);
                if let Ok(rd) = fs::read_dir(&d) {
                    for entry in rd.flatten() {
                        let p = entry.path();
                        if p.is_dir() {
                            let _ = fs::remove_dir_all(&p);
                        } else {
                            let _ = fs::remove_file(&p);
                        }
                    }
                }
            }
        }
        Ok(before.size_bytes)
    }
}

pub fn reveal_in_file_manager(raw_path: &str) -> Result<(), String> {
    let path = Path::new(raw_path);
    if !path.exists() {
        if let Some(parent) = path.parent() {
            if parent.exists() {
                return open_path(parent);
            }
        }
        return Err("Path no longer exists".to_string());
    }

    #[cfg(windows)]
    {
        Command::new("explorer")
            .arg(format!("/select,{}", path.display()))
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .args(["-R", &path.to_string_lossy()])
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok(());
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let target = if path.is_dir() {
            path
        } else {
            path.parent().unwrap_or(path)
        };
        open_path(target)
    }
}

fn open_path(path: &Path) -> Result<(), String> {
    #[cfg(windows)]
    {
        Command::new("explorer")
            .arg(path)
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(path)
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(path)
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
}

pub fn launch_app_uninstaller(uninstall_command: &str, _install_location: &str) -> Result<String, String> {
    let cmd = uninstall_command.trim();

    #[cfg(windows)]
    {
        if cmd.is_empty() {
            return Err("No uninstaller command registered for this application".to_string());
        }
        Command::new("cmd")
            .args(["/C", "start", "", cmd])
            .spawn()
            .map_err(|e| e.to_string())?;
        return Ok("Launched native uninstaller".to_string());
    }

    #[cfg(target_os = "macos")]
    {
        let _ = cmd;
        if !_install_location.is_empty() && _install_location.ends_with(".app") {
            let p = Path::new(_install_location);
            if p.exists() {
                trash::delete(p).map_err(|e| e.to_string())?;
                return Ok("Moved application bundle to Trash".to_string());
            }
        }
        Err("Unable to locate .app bundle".to_string())
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let _ = (cmd, _install_location);
        Err("Use your system package manager (apt/dnf/flatpak) to remove system packages on Linux".to_string())
    }
}
