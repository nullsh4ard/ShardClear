use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

use walkdir::WalkDir;

use crate::models::{JunkCategory, JunkItem, RiskLevel};
use crate::safety::is_path_protected;

fn measure_dir_or_file(path: &Path, cancel: &AtomicBool) -> (u64, u64) {
    let mut bytes = 0u64;
    let mut count = 0u64;
    if path.is_file() {
        if let Ok(m) = fs::symlink_metadata(path) {
            return (m.len(), 1);
        }
        return (0, 0);
    }

    for entry in WalkDir::new(path).follow_links(false).into_iter().flatten() {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        if let Ok(m) = entry.metadata() {
            if m.is_file() {
                bytes = bytes.saturating_add(m.len());
                count += 1;
            }
        }
    }
    (bytes, count)
}

/// Collects direct children of `dir` (so the user cleans children, never `dir` itself)
/// or whole `targets` paths when `expand_children` is false.
fn collect_items_from_roots(
    roots: &[(String, PathBuf, bool)],
    smart_selected: bool,
    custom_exclusions: &[String],
    cancel: &AtomicBool,
) -> Vec<JunkItem> {
    let mut items = Vec::new();

    for (label, root, expand_children) in roots {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        if !root.exists() {
            continue;
        }

        if *expand_children {
            if let Ok(entries) = fs::read_dir(root) {
                for entry in entries.flatten() {
                    if cancel.load(Ordering::Relaxed) {
                        break;
                    }
                    let p = entry.path();
                    if is_path_protected(&p, custom_exclusions) {
                        continue;
                    }
                    let (size, count) = measure_dir_or_file(&p, cancel);
                    if size == 0 {
                        continue;
                    }
                    let name = p
                        .file_name()
                        .and_then(|n| n.to_str())
                        .unwrap_or("Temp item")
                        .to_string();
                    items.push(JunkItem {
                        path: p.to_string_lossy().to_string(),
                        name: format!("{label} / {name}"),
                        size_bytes: size,
                        file_count: count,
                        smart_selected,
                    });
                }
            }
        } else {
            if is_path_protected(root, custom_exclusions) {
                continue;
            }
            let (size, count) = measure_dir_or_file(root, cancel);
            if size > 0 {
                items.push(JunkItem {
                    path: root.to_string_lossy().to_string(),
                    name: label.clone(),
                    size_bytes: size,
                    file_count: count,
                    smart_selected,
                });
            }
        }
    }

    items.sort_by(|a, b| b.size_bytes.cmp(&a.size_bytes));
    // Keep top 80 heaviest entries per category to keep UI responsive
    items.truncate(80);
    items
}

fn build_category(
    id: &str,
    name: &str,
    description: &str,
    risk: RiskLevel,
    smart_selected: bool,
    items: Vec<JunkItem>,
) -> Option<JunkCategory> {
    if items.is_empty() {
        return None;
    }
    let total_bytes: u64 = items.iter().map(|i| i.size_bytes).sum();
    let item_count: u64 = items.iter().map(|i| i.file_count).sum();
    Some(JunkCategory {
        id: id.to_string(),
        name: name.to_string(),
        description: description.to_string(),
        risk,
        total_bytes,
        item_count,
        items,
        smart_selected,
    })
}

pub fn scan_junk_categories(custom_exclusions: &[String], cancel: &AtomicBool) -> Vec<JunkCategory> {
    let mut categories = Vec::new();
    let home = dirs::home_dir().unwrap_or_default();
    let local_app_data = dirs::data_local_dir().unwrap_or_else(|| home.join("AppData\\Local"));
    let roaming_app_data = dirs::config_dir().unwrap_or_else(|| home.join("AppData\\Roaming"));
    let cache_dir = dirs::cache_dir().unwrap_or_else(|| home.join(".cache"));

    // 1. System & User Temp
    let mut temp_roots: Vec<(String, PathBuf, bool)> = Vec::new();
    #[cfg(windows)]
    {
        temp_roots.push(("User Temp".into(), std::env::temp_dir(), true));
        temp_roots.push(("Windows Temp".into(), PathBuf::from("C:\\Windows\\Temp"), true));
        temp_roots.push((
            "Windows CrashDumps".into(),
            local_app_data.join("CrashDumps"),
            true,
        ));
    }
    #[cfg(target_os = "macos")]
    {
        temp_roots.push(("User Caches".into(), home.join("Library/Caches"), true));
        temp_roots.push(("User Logs".into(), home.join("Library/Logs"), true));
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        temp_roots.push(("User Cache".into(), cache_dir.clone(), true));
        temp_roots.push(("User Trash".into(), home.join(".local/share/Trash/files"), true));
    }

    let temp_items = collect_items_from_roots(&temp_roots, true, custom_exclusions, cancel);
    if let Some(cat) = build_category(
        "system_temp",
        "Systémové dočasné súbory & logy",
        "Safe temporary files, crash dumps and stale system logs",
        RiskLevel::Safe,
        true,
        temp_items,
    ) {
        categories.push(cat);
    }

    // 2. Browser Caches
    let mut browser_roots: Vec<(String, PathBuf, bool)> = Vec::new();
    #[cfg(windows)]
    {
        browser_roots.push((
            "Chrome Cache".into(),
            local_app_data.join("Google\\Chrome\\User Data\\Default\\Cache"),
            false,
        ));
        browser_roots.push((
            "Chrome Code Cache".into(),
            local_app_data.join("Google\\Chrome\\User Data\\Default\\Code Cache"),
            false,
        ));
        browser_roots.push((
            "Edge Cache".into(),
            local_app_data.join("Microsoft\\Edge\\User Data\\Default\\Cache"),
            false,
        ));
        browser_roots.push((
            "Edge Code Cache".into(),
            local_app_data.join("Microsoft\\Edge\\User Data\\Default\\Code Cache"),
            false,
        ));
        browser_roots.push((
            "Brave Cache".into(),
            local_app_data.join("BraveSoftware\\Brave-Browser\\User Data\\Default\\Cache"),
            false,
        ));
        browser_roots.push((
            "Firefox Profiles Cache".into(),
            local_app_data.join("Mozilla\\Firefox\\Profiles"),
            true,
        ));
    }
    #[cfg(target_os = "macos")]
    {
        browser_roots.push(("Chrome Cache".into(), home.join("Library/Caches/Google/Chrome"), false));
        browser_roots.push(("Firefox Cache".into(), home.join("Library/Caches/Firefox"), false));
        browser_roots.push(("Brave Cache".into(), home.join("Library/Caches/BraveSoftware"), false));
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        browser_roots.push(("Chrome Cache".into(), cache_dir.join("google-chrome"), false));
        browser_roots.push(("Chromium Cache".into(), cache_dir.join("chromium"), false));
        browser_roots.push(("Firefox Cache".into(), cache_dir.join("mozilla/firefox"), false));
    }

    let browser_items = collect_items_from_roots(&browser_roots, true, custom_exclusions, cancel);
    if let Some(cat) = build_category(
        "browser_cache",
        "Cache prehliadačov",
        "Cached web assets (passwords, history and tabs are untouched)",
        RiskLevel::Safe,
        true,
        browser_items,
    ) {
        categories.push(cat);
    }

    // 3. App & GPU Shader Caches
    let mut app_cache_roots: Vec<(String, PathBuf, bool)> = Vec::new();
    #[cfg(windows)]
    {
        app_cache_roots.push(("DirectX Shader Cache".into(), local_app_data.join("D3DSCache"), true));
        app_cache_roots.push(("NVIDIA DXCache".into(), local_app_data.join("NVIDIA\\DXCache"), true));
        app_cache_roots.push(("NVIDIA GLCache".into(), local_app_data.join("NVIDIA\\GLCache"), true));
        app_cache_roots.push(("AMD DxCache".into(), local_app_data.join("AMD\\DxCache"), true));
        app_cache_roots.push(("Discord Cache".into(), roaming_app_data.join("discord\\Cache"), false));
        app_cache_roots.push(("Discord Code Cache".into(), roaming_app_data.join("discord\\Code Cache"), false));
        app_cache_roots.push(("Spotify Storage".into(), local_app_data.join("Spotify\\Storage"), false));
        app_cache_roots.push(("VS Code CachedData".into(), roaming_app_data.join("Code\\CachedData"), false));
        app_cache_roots.push(("VS Code Cache".into(), roaming_app_data.join("Code\\Cache"), false));
        app_cache_roots.push((
            "Explorer Thumbnails".into(),
            local_app_data.join("Microsoft\\Windows\\Explorer"),
            true,
        ));
    }
    #[cfg(target_os = "macos")]
    {
        app_cache_roots.push(("Discord Cache".into(), home.join("Library/Application Support/discord/Cache"), false));
        app_cache_roots.push(("Spotify Cache".into(), home.join("Library/Caches/com.spotify.client"), false));
        app_cache_roots.push(("VS Code Cache".into(), home.join("Library/Application Support/Code/Cache"), false));
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        app_cache_roots.push(("Thumbnails".into(), cache_dir.join("thumbnails"), true));
        app_cache_roots.push(("Discord Cache".into(), home.join(".config/discord/Cache"), false));
        app_cache_roots.push(("VS Code Cache".into(), home.join(".config/Code/Cache"), false));
    }

    let app_items = collect_items_from_roots(&app_cache_roots, true, custom_exclusions, cancel);
    if let Some(cat) = build_category(
        "app_gpu_cache",
        "Cache aplikácií & GPU shaderov",
        "Rebuilt automatically when needed by apps or graphics drivers",
        RiskLevel::Safe,
        true,
        app_items,
    ) {
        categories.push(cat);
    }

    // 4. Developer & Package Caches (Review by default, not auto-checked unless user wants)
    let mut dev_roots: Vec<(String, PathBuf, bool)> = Vec::new();
    #[cfg(windows)]
    {
        dev_roots.push(("npm Cache".into(), local_app_data.join("npm-cache"), false));
        dev_roots.push(("npm Cache (Roaming)".into(), roaming_app_data.join("npm-cache"), false));
        dev_roots.push(("pip Cache".into(), local_app_data.join("pip\\Cache"), false));
        dev_roots.push(("Cargo Registry Cache".into(), home.join(".cargo\\registry\\cache"), false));
        dev_roots.push(("Gradle Caches".into(), home.join(".gradle\\caches"), false));
        dev_roots.push(("NuGet HTTP Cache".into(), local_app_data.join("NuGet\\v3-cache"), false));
    }
    #[cfg(target_os = "macos")]
    {
        dev_roots.push(("Xcode DerivedData".into(), home.join("Library/Developer/Xcode/DerivedData"), true));
        dev_roots.push(("Homebrew Cache".into(), home.join("Library/Caches/Homebrew"), false));
        dev_roots.push(("npm Cache".into(), home.join(".npm/_cacache"), false));
        dev_roots.push(("Cargo Registry Cache".into(), home.join(".cargo/registry/cache"), false));
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        dev_roots.push(("pip Cache".into(), cache_dir.join("pip"), false));
        dev_roots.push(("npm Cache".into(), home.join(".npm/_cacache"), false));
        dev_roots.push(("Cargo Registry Cache".into(), home.join(".cargo/registry/cache"), false));
    }

    let dev_items = collect_items_from_roots(&dev_roots, false, custom_exclusions, cancel);
    if let Some(cat) = build_category(
        "dev_caches",
        "Vývojárske & balíčkové cache",
        "Package manager & build caches (npm, pip, Cargo, Gradle, Xcode)",
        RiskLevel::Review,
        false,
        dev_items,
    ) {
        categories.push(cat);
    }

    let _ = (&local_app_data, &roaming_app_data, &cache_dir);
    categories
}
