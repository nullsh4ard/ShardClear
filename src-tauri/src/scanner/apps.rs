use std::collections::HashSet;
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

use crate::models::InstalledApp;

fn dir_size_limited(path: &Path, max_entries: usize) -> u64 {
    let mut total = 0u64;
    for (idx, entry) in WalkDir::new(path).follow_links(false).into_iter().flatten().enumerate() {
        if idx > max_entries {
            break;
        }
        if let Ok(m) = entry.metadata() {
            if m.is_file() {
                total = total.saturating_add(m.len());
            }
        }
    }
    total
}

fn find_matching_app_caches(app_name: &str, publisher: &str) -> (u64, Vec<String>) {
    let mut cache_bytes = 0u64;
    let mut cache_paths = Vec::new();

    let clean_name: String = app_name
        .to_lowercase()
        .chars()
        .filter(|c| c.is_alphanumeric())
        .collect();
    if clean_name.len() < 3 {
        return (0, cache_paths);
    }

    let mut search_bases: Vec<PathBuf> = Vec::new();
    if let Some(local) = dirs::data_local_dir() {
        search_bases.push(local);
    }
    if let Some(roaming) = dirs::config_dir() {
        search_bases.push(roaming);
    }
    if let Some(cache) = dirs::cache_dir() {
        search_bases.push(cache);
    }

    let mut seen = HashSet::new();
    for base in search_bases {
        if !base.exists() {
            continue;
        }
        if let Ok(entries) = std::fs::read_dir(&base) {
            for entry in entries.flatten() {
                let p = entry.path();
                if !p.is_dir() {
                    continue;
                }
                let dir_name = entry.file_name().to_string_lossy().to_lowercase();
                let dir_alpha: String = dir_name.chars().filter(|c| c.is_alphanumeric()).collect();

                if dir_alpha.len() < 3 {
                    continue;
                }

                let matches_name = dir_alpha == clean_name
                    || (clean_name.len() >= 5 && dir_alpha.contains(&clean_name))
                    || (!publisher.is_empty()
                        && publisher.len() >= 5
                        && dir_alpha.contains(&publisher.to_lowercase().chars().filter(|c| c.is_alphanumeric()).collect::<String>())
                        && dir_alpha.contains(&clean_name));

                if !matches_name {
                    continue;
                }

                for sub in ["Cache", "Code Cache", "GPUCache", "logs", "Logs", "CachedData"] {
                    let sub_path = p.join(sub);
                    if sub_path.exists() && seen.insert(sub_path.clone()) {
                        let sz = dir_size_limited(&sub_path, 4000);
                        if sz > 0 {
                            cache_bytes = cache_bytes.saturating_add(sz);
                            cache_paths.push(sub_path.to_string_lossy().to_string());
                        }
                    }
                }
            }
        }
    }

    (cache_bytes, cache_paths)
}

#[cfg(windows)]
pub fn scan_installed_apps() -> Vec<InstalledApp> {
    use winreg::enums::*;
    use winreg::RegKey;

    let mut apps = Vec::new();
    let mut seen_names = HashSet::new();

    let hives = [
        (
            HKEY_LOCAL_MACHINE,
            "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
        ),
        (
            HKEY_LOCAL_MACHINE,
            "SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
        ),
        (
            HKEY_CURRENT_USER,
            "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
        ),
    ];

    for (hive, subkey_path) in hives {
        let root = RegKey::predef(hive);
        let Ok(uninstall_key) = root.open_subkey(subkey_path) else {
            continue;
        };

        for key_name in uninstall_key.enum_keys().flatten() {
            let Ok(sub) = uninstall_key.open_subkey(&key_name) else {
                continue;
            };

            let sys_comp: u32 = sub.get_value("SystemComponent").unwrap_or(0);
            if sys_comp == 1 {
                continue;
            }
            if sub.get_value::<String, _>("ParentKeyName").is_ok() {
                continue;
            }

            let Ok(name) = sub.get_value::<String, _>("DisplayName") else {
                continue;
            };
            let name = name.trim().to_string();
            if name.is_empty() || !seen_names.insert(name.to_lowercase()) {
                continue;
            }

            let publisher: String = sub.get_value("Publisher").unwrap_or_default();
            let version: String = sub.get_value("DisplayVersion").unwrap_or_default();
            let install_location: String = sub.get_value("InstallLocation").unwrap_or_default();
            let uninstall_command: String = sub
                .get_value("QuietUninstallString")
                .or_else(|_| sub.get_value("UninstallString"))
                .unwrap_or_default();
            let install_date: String = sub.get_value("InstallDate").unwrap_or_default();

            let est_kb: u32 = sub.get_value("EstimatedSize").unwrap_or(0);
            let mut estimated_size_bytes = (est_kb as u64) * 1024;

            if estimated_size_bytes == 0 && !install_location.trim().is_empty() {
                let loc = Path::new(install_location.trim());
                let lower = loc.to_string_lossy().to_lowercase();
                if loc.exists()
                    && lower != "c:\\program files"
                    && lower != "c:\\program files (x86)"
                    && lower != "c:\\windows"
                {
                    estimated_size_bytes = dir_size_limited(loc, 3000);
                }
            }

            let (cache_size_bytes, cache_paths) = find_matching_app_caches(&name, &publisher);

            apps.push(InstalledApp {
                id: key_name,
                name,
                publisher,
                version,
                install_location,
                uninstall_command,
                install_date,
                estimated_size_bytes,
                cache_size_bytes,
                cache_paths,
                platform: "windows".to_string(),
            });
        }
    }

    apps.sort_by(|a, b| b.estimated_size_bytes.cmp(&a.estimated_size_bytes));
    apps
}

#[cfg(target_os = "macos")]
pub fn scan_installed_apps() -> Vec<InstalledApp> {
    let mut apps = Vec::new();
    let mut app_dirs = vec![PathBuf::from("/Applications")];
    if let Some(home) = dirs::home_dir() {
        app_dirs.push(home.join("Applications"));
    }

    for dir in app_dirs {
        let Ok(entries) = std::fs::read_dir(&dir) else {
            continue;
        };
        for entry in entries.flatten() {
            let p = entry.path();
            if p.extension().and_then(|e| e.to_str()) != Some("app") {
                continue;
            }
            let plist_path = p.join("Contents/Info.plist");
            let mut name = p
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("App")
                .to_string();
            let mut version = String::new();
            let mut bundle_id = String::new();

            if let Ok(val) = plist::Value::from_file(&plist_path) {
                if let Some(dict) = val.as_dictionary() {
                    if let Some(n) = dict.get("CFBundleDisplayName").or_else(|| dict.get("CFBundleName")).and_then(|v| v.as_string()) {
                        name = n.to_string();
                    }
                    if let Some(v) = dict.get("CFBundleShortVersionString").and_then(|v| v.as_string()) {
                        version = v.to_string();
                    }
                    if let Some(id) = dict.get("CFBundleIdentifier").and_then(|v| v.as_string()) {
                        bundle_id = id.to_string();
                    }
                }
            }

            let estimated_size_bytes = dir_size_limited(&p, 15000);
            let mut cache_size_bytes = 0u64;
            let mut cache_paths = Vec::new();

            if !bundle_id.is_empty() {
                if let Some(home) = dirs::home_dir() {
                    let c = home.join("Library/Caches").join(&bundle_id);
                    if c.exists() {
                        let sz = dir_size_limited(&c, 5000);
                        if sz > 0 {
                            cache_size_bytes = sz;
                            cache_paths.push(c.to_string_lossy().to_string());
                        }
                    }
                }
            }

            apps.push(InstalledApp {
                id: if bundle_id.is_empty() { name.clone() } else { bundle_id },
                name,
                publisher: "macOS Application".to_string(),
                version,
                install_location: p.to_string_lossy().to_string(),
                uninstall_command: String::new(),
                install_date: String::new(),
                estimated_size_bytes,
                cache_size_bytes,
                cache_paths,
                platform: "macos".to_string(),
            });
        }
    }

    apps.sort_by(|a, b| b.estimated_size_bytes.cmp(&a.estimated_size_bytes));
    apps
}

#[cfg(all(unix, not(target_os = "macos")))]
pub fn scan_installed_apps() -> Vec<InstalledApp> {
    let mut apps = Vec::new();
    let mut seen = HashSet::new();
    let mut dirs_to_scan = vec![PathBuf::from("/usr/share/applications")];
    if let Some(home) = dirs::home_dir() {
        dirs_to_scan.push(home.join(".local/share/applications"));
    }

    for dir in dirs_to_scan {
        let Ok(entries) = std::fs::read_dir(&dir) else {
            continue;
        };
        for entry in entries.flatten() {
            let p = entry.path();
            if p.extension().and_then(|e| e.to_str()) != Some("desktop") {
                continue;
            }
            let Ok(content) = std::fs::read_to_string(&p) else {
                continue;
            };
            let mut name = String::new();
            let mut no_display = false;
            for line in content.lines() {
                if let Some(v) = line.strip_prefix("Name=") {
                    if name.is_empty() {
                        name = v.trim().to_string();
                    }
                } else if line.trim() == "NoDisplay=true" {
                    no_display = true;
                }
            }
            if no_display || name.is_empty() || !seen.insert(name.to_lowercase()) {
                continue;
            }

            let (cache_size_bytes, cache_paths) = find_matching_app_caches(&name, "");
            apps.push(InstalledApp {
                id: p.to_string_lossy().to_string(),
                name,
                publisher: "Linux Desktop".to_string(),
                version: String::new(),
                install_location: p.to_string_lossy().to_string(),
                uninstall_command: String::new(),
                install_date: String::new(),
                estimated_size_bytes: 0,
                cache_size_bytes,
                cache_paths,
                platform: "linux".to_string(),
            });
        }
    }

    apps.sort_by(|a, b| b.cache_size_bytes.cmp(&a.cache_size_bytes).then_with(|| a.name.cmp(&b.name)));
    apps
}
