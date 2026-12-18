use std::path::{Path, PathBuf};

use crate::models::{FileCategory, RiskLevel};

fn normalize_for_compare(path: &Path) -> String {
    let raw = path.to_string_lossy().replace('/', "\\");
    let trimmed = raw.trim_end_matches('\\').to_string();
    #[cfg(windows)]
    {
        trimmed.to_lowercase()
    }
    #[cfg(not(windows))]
    {
        path.to_string_lossy().trim_end_matches('/').to_string()
    }
}

/// Checks whether a path is a critical OS / protected path that must NEVER be deleted.
/// Note: Children *inside* `C:\Windows\Temp` or `%TEMP%` are cleanable, while `C:\Windows\Temp`
/// itself or `C:\Windows\System32` etc. are strictly protected.
pub fn is_path_protected(path: &Path, custom_exclusions: &[String]) -> bool {
    let norm = normalize_for_compare(path);
    if norm.is_empty() {
        return true;
    }

    // Custom user exclusions
    for ex in custom_exclusions {
        let ex_norm = normalize_for_compare(Path::new(ex));
        if !ex_norm.is_empty() && (norm == ex_norm || norm.starts_with(&format!("{ex_norm}\\")) || norm.starts_with(&format!("{ex_norm}/"))) {
            return true;
        }
    }

    #[cfg(windows)]
    {
        // Drive roots like "c:" or "d:"
        if norm.len() == 2 && norm.ends_with(':') {
            return true;
        }

        // Exact critical filenames anywhere
        if let Some(fname) = path.file_name().and_then(|n| n.to_str()) {
            let fl = fname.to_lowercase();
            if matches!(
                fl.as_str(),
                "pagefile.sys" | "hiberfil.sys" | "swapfile.sys" | "bootmgr" | "ntldr"
            ) {
                return true;
            }
        }

        // Protected Windows system trees
        let protected_exact_or_tree = [
            "c:\\windows\\system32",
            "c:\\windows\\syswow64",
            "c:\\windows\\winsxs",
            "c:\\windows\\boot",
            "c:\\windows\\fonts",
            "c:\\windows\\servicing",
            "c:\\windows\\systemapps",
            "c:\\windows\\systemresources",
            "c:\\program files",
            "c:\\program files (x86)",
            "c:\\programdata\\microsoft\\windows",
            "c:\\recovery",
            "c:\\system volume information",
            "c:\\$recycle.bin",
            "c:\\boot",
            "c:\\efi",
        ];

        for p in protected_exact_or_tree {
            if norm == p || norm.starts_with(&format!("{p}\\")) {
                return true;
            }
        }

        // Never delete C:\Windows or C:\Windows\Temp itself (only children inside Temp)
        if matches!(
            norm.as_str(),
            "c:\\windows" | "c:\\windows\\temp" | "c:\\users" | "c:\\programdata"
        ) {
            return true;
        }

        if let Some(home) = dirs::home_dir() {
            let home_norm = normalize_for_compare(&home);
            if norm == home_norm {
                return true;
            }
            for sub in ["appdata", "appdata\\local", "appdata\\roaming", "appdata\\local\\temp", "documents", "desktop", "pictures", "downloads", "videos", "music"] {
                if norm == format!("{home_norm}\\{sub}") {
                    return true;
                }
            }
        }
    }

    #[cfg(not(windows))]
    {
        if norm.is_empty() || norm == "/" {
            return true;
        }

        let protected_unix = [
            "/system",
            "/usr",
            "/bin",
            "/sbin",
            "/etc",
            "/dev",
            "/proc",
            "/sys",
            "/boot",
            "/lib",
            "/lib64",
            "/library/apple",
            "/applications",
            "/users",
            "/home",
        ];
        let lower = norm.to_lowercase();
        for p in protected_unix {
            if lower == p || (p != "/users" && p != "/home" && p != "/applications" && lower.starts_with(&format!("{p}/"))) {
                return true;
            }
        }

        if let Some(home) = dirs::home_dir() {
            let home_norm = normalize_for_compare(&home);
            if norm == home_norm {
                return true;
            }
            for sub in ["Library", "Library/Caches", "Documents", "Desktop", "Pictures", "Downloads", ".cache"] {
                if norm == format!("{home_norm}/{sub}") {
                    return true;
                }
            }
        }
    }

    false
}

/// Returns true if a directory should be skipped during recursive large-file / duplicate scans
/// to avoid wasting time on OS internals or VCS object stores.
pub fn should_skip_scan_dir(path: &Path, custom_exclusions: &[String]) -> bool {
    if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
        let lower = name.to_lowercase();
        if matches!(
            lower.as_str(),
            ".git" | "$recycle.bin" | "system volume information" | "winsxs" | "recovery"
        ) {
            return true;
        }
    }

    let norm = normalize_for_compare(path);
    for ex in custom_exclusions {
        let ex_norm = normalize_for_compare(Path::new(ex));
        if !ex_norm.is_empty() && norm == ex_norm {
            return true;
        }
    }

    #[cfg(windows)]
    {
        if matches!(
            norm.as_str(),
            "c:\\windows" | "c:\\program files" | "c:\\program files (x86)" | "c:\\programdata\\microsoft"
        ) {
            return true;
        }
    }

    #[cfg(not(windows))]
    {
        if matches!(
            norm.as_str(),
            "/System" | "/usr" | "/bin" | "/sbin" | "/etc" | "/proc" | "/sys" | "/dev" | "/private/var/vm"
        ) {
            return true;
        }
    }

    false
}

pub fn classify_extension(ext: &str) -> FileCategory {
    match ext.to_lowercase().as_str() {
        "mp4" | "mov" | "mkv" | "avi" | "webm" | "wmv" | "flv" | "m4v" => FileCategory::Video,
        "zip" | "rar" | "7z" | "tar" | "gz" | "bz2" | "xz" | "zst" => FileCategory::Archive,
        "exe" | "msi" | "dmg" | "pkg" | "iso" | "img" | "deb" | "rpm" | "appimage" | "msix" => {
            FileCategory::Installer
        }
        "jpg" | "jpeg" | "png" | "webp" | "heic" | "heif" | "raw" | "cr2" | "nef" | "arw" | "dng" | "bmp" | "tiff" | "gif" => {
            FileCategory::Photo
        }
        "mp3" | "wav" | "flac" | "aac" | "m4a" | "ogg" | "opus" => FileCategory::Audio,
        "pdf" | "docx" | "doc" | "xlsx" | "pptx" | "txt" | "md" | "csv" => FileCategory::Document,
        "rs" | "ts" | "tsx" | "js" | "py" | "cpp" | "c" | "go" | "java" | "json" | "sqlite" | "db" => {
            FileCategory::Code
        }
        _ => FileCategory::Other,
    }
}

/// Intelligent heuristic scoring for large files.
/// Returns `(risk, smart_score_0_100, smart_selected, reason_key, reason_detail)`.
pub fn score_large_file(
    path: &Path,
    size_bytes: u64,
    modified_days_ago: u64,
    category: FileCategory,
) -> (RiskLevel, u8, bool, String, String) {
    let lower_path = path.to_string_lossy().to_lowercase();
    let in_downloads = lower_path.contains("\\downloads\\") || lower_path.contains("/downloads/");
    let in_temp_or_cache = lower_path.contains("\\temp\\")
        || lower_path.contains("/tmp/")
        || lower_path.contains("\\cache\\")
        || lower_path.contains("/caches/")
        || lower_path.contains("node_modules")
        || lower_path.contains("\\target\\debug")
        || lower_path.contains("/target/debug")
        || lower_path.contains("deriveddata");

    if in_temp_or_cache {
        return (
            RiskLevel::Safe,
            95,
            true,
            "reason_cache_artifact".to_string(),
            "Temporary or build cache artifact".to_string(),
        );
    }

    if category == FileCategory::Installer {
        if in_downloads {
            let score = if modified_days_ago >= 30 { 94 } else { 86 };
            return (
                RiskLevel::Safe,
                score,
                true,
                "reason_old_installer".to_string(),
                format!("Installer in Downloads unused for {modified_days_ago} days"),
            );
        }
        return (
            RiskLevel::Caution,
            20,
            false,
            "reason_recent_installer".to_string(),
            "Application executable outside Downloads".to_string(),
        );
    }

    if category == FileCategory::Archive && in_downloads && modified_days_ago >= 45 {
        return (
            RiskLevel::Review,
            82,
            true,
            "reason_old_download_archive".to_string(),
            format!("Archive in Downloads untouched for {modified_days_ago} days"),
        );
    }

    if lower_path.ends_with(".log") || lower_path.ends_with(".dmp") || lower_path.ends_with(".tmp") {
        return (
            RiskLevel::Safe,
            91,
            true,
            "reason_log_or_dump".to_string(),
            "Large diagnostic log or crash dump".to_string(),
        );
    }

    if matches!(category, FileCategory::Document | FileCategory::Code) {
        return (
            RiskLevel::Caution,
            24,
            false,
            "reason_personal_work".to_string(),
            "Personal document or project file".to_string(),
        );
    }

    if size_bytes >= 1_073_741_824 && modified_days_ago >= 180 {
        return (
            RiskLevel::Review,
            66,
            false,
            "reason_dormant_large".to_string(),
            format!("Large file (>1 GB) untouched for {modified_days_ago} days"),
        );
    }

    (
        RiskLevel::Review,
        45,
        false,
        "reason_manual_review".to_string(),
        "Review before removing".to_string(),
    )
}

/// Returns true when path resides inside a user Downloads directory.
pub fn is_in_user_downloads(path: &Path) -> bool {
    let lower = path.to_string_lossy().to_lowercase();
    lower.contains("\\downloads\\") || lower.contains("/downloads/")
}

/// Extensions belonging to installed apps, runtimes, drivers, or game assets
/// that must NEVER appear in Duplicates or Large Files.
pub fn is_app_or_runtime_extension(ext: &str) -> bool {
    matches!(
        ext.to_lowercase().as_str(),
        "dll"
            | "sys"
            | "drv"
            | "ocx"
            | "cpl"
            | "so"
            | "dylib"
            | "pyd"
            | "node"
            | "pak"
            | "asar"
            | "rlib"
            | "rmeta"
            | "lib"
            | "a"
            | "o"
            | "obj"
            | "pdb"
            | "winmd"
            | "tlb"
            | "mui"
            | "cat"
            | "inf"
            | "manifest"
            | "wasm"
            | "jar"
            | "class"
            | "pyc"
            | "pyo"
            | "vpk"
            | "bsp"
            | "upk"
            | "uasset"
            | "uexp"
            | "ba2"
            | "bsa"
            | "esm"
            | "esp"
            | "pck"
            | "ress"
            | "bundle"
            | "nupkg"
            | "whl"
    )
}

pub fn is_executable_or_installer_ext(ext: &str) -> bool {
    matches!(
        ext.to_lowercase().as_str(),
        "exe"
            | "msi"
            | "msix"
            | "dmg"
            | "pkg"
            | "deb"
            | "rpm"
            | "appimage"
            | "bat"
            | "cmd"
            | "ps1"
            | "sh"
            | "com"
            | "scr"
    )
}

pub fn is_app_or_toolchain_dir_name(name: &str) -> bool {
    let lower = name.to_lowercase();
    if lower.ends_with(".app")
        || lower.ends_with(".framework")
        || lower.ends_with(".kext")
        || lower.ends_with(".plugin")
        || lower.ends_with(".appex")
    {
        return true;
    }

    matches!(
        lower.as_str(),
        "appdata"
            | "programdata"
            | "program files"
            | "program files (x86)"
            | "windows"
            | "applications"
            | "library"
            | "programs"
            | "games"
            | "steam"
            | "steamlibrary"
            | "steamapps"
            | "epic games"
            | "riot games"
            | "xboxgames"
            | "ea games"
            | "origin games"
            | "gog games"
            | "ubisoft"
            | "battle.net"
            | "blizzard"
            | "scoop"
            | "chocolatey"
            | "winget"
            | "node_modules"
            | "target"
            | ".venv"
            | "venv"
            | "site-packages"
            | "dist-packages"
            | ".cargo"
            | ".rustup"
            | ".gradle"
            | ".m2"
            | ".npm"
            | ".yarn"
            | ".pnpm"
            | ".nvm"
            | ".pyenv"
            | ".conda"
            | ".vscode"
            | ".idea"
            | ".gemini"
            | ".cursor"
            | "android"
            | "sdk"
            | "jdk"
            | "jre"
            | "dotnet"
            | "mingw"
            | "msys64"
            | "cygwin"
            | "llvm"
            | "_commonredist"
            | "redist"
            | "swiftshader"
            | "locales"
            | "frameworks"
    )
}

/// Checks directory components strictly below `scan_root` against `is_app_or_toolchain_dir_name`.
pub fn is_app_dir_below_root(dir_path: &Path, scan_root: &Path) -> bool {
    let rel = dir_path.strip_prefix(scan_root).unwrap_or(dir_path);
    for comp in rel.components() {
        if let std::path::Component::Normal(os_str) = comp {
            if let Some(s) = os_str.to_str() {
                if is_app_or_toolchain_dir_name(s) {
                    return true;
                }
            }
        }
    }
    false
}

/// Heuristic: detects whether a folder holds an installed or portable application
/// (contains `.dll`, `.so`, `.dylib`, `.pak`, `.asar`, or uninstaller binaries).
/// Top-level personal user folders (Downloads, Desktop, etc.) are never flagged as app folders.
pub fn folder_looks_like_installed_app(dir: &Path) -> bool {
    if let Some(name) = dir.file_name().and_then(|n| n.to_str()) {
        let lower = name.to_lowercase();
        if matches!(
            lower.as_str(),
            "downloads" | "desktop" | "documents" | "pictures" | "videos" | "music"
        ) {
            return false;
        }
    }

    let Ok(rd) = std::fs::read_dir(dir) else {
        return false;
    };

    for entry in rd.take(120).flatten() {
        let p = entry.path();
        if !p.is_file() {
            continue;
        }
        if let Some(fname) = p.file_name().and_then(|n| n.to_str()) {
            let fl = fname.to_lowercase();
            if matches!(fl.as_str(), "unins000.exe" | "uninstall.exe") {
                return true;
            }
        }
        if let Some(ext) = p.extension().and_then(|e| e.to_str()) {
            if matches!(
                ext.to_lowercase().as_str(),
                "dll" | "so" | "dylib" | "pak" | "asar"
            ) {
                return true;
            }
        }
    }

    false
}

/// Strict safety gate for duplicate candidate files:
/// - Never matches protected OS paths, app/toolchain subdirs, or `.dll`/runtime files anywhere.
/// - Executables/installers (`.exe`, `.msi`, `.dmg`, etc.) are ONLY allowed inside `Downloads`
///   and never inside an installed/portable app folder.
pub fn is_safe_duplicate_candidate(
    path: &Path,
    scan_root: &Path,
    custom_exclusions: &[String],
) -> bool {
    if is_path_protected(path, custom_exclusions) {
        return false;
    }

    let parent = path.parent().unwrap_or(path);
    if is_app_dir_below_root(parent, scan_root) {
        return false;
    }

    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();

    if is_app_or_runtime_extension(&ext) {
        return false;
    }

    if is_executable_or_installer_ext(&ext) {
        return is_in_user_downloads(path) && !folder_looks_like_installed_app(parent);
    }

    !folder_looks_like_installed_app(parent)
}

/// Picks the best canonical copy index to KEEP inside a duplicate group.
pub fn choose_canonical_copy(paths: &[PathBuf]) -> usize {
    if paths.is_empty() {
        return 0;
    }

    let mut best_idx = 0;
    let mut best_score: i32 = i32::MIN;

    for (idx, p) in paths.iter().enumerate() {
        let mut score: i32 = 0;
        let full = p.to_string_lossy().to_lowercase();
        let name = p
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("")
            .to_lowercase();

        // Prefer structured personal folders
        if full.contains("\\pictures\\") || full.contains("/pictures/") {
            score += 40;
        }
        if full.contains("\\documents\\") || full.contains("/documents/") {
            score += 35;
        }
        if full.contains("\\videos\\") || full.contains("/movies/") || full.contains("/videos/") {
            score += 30;
        }

        // Penalize temporary / download / copy locations
        if full.contains("\\downloads\\") || full.contains("/downloads/") {
            score -= 35;
        }
        if full.contains("\\desktop\\") || full.contains("/desktop/") {
            score -= 15;
        }
        if full.contains("\\temp\\") || full.contains("/tmp/") {
            score -= 50;
        }

        // Penalize typical duplicate suffixes like " (1)", " - Copy", " copy"
        if name.contains(" - copy") || name.contains(" copy") || name.contains("kópia") {
            score -= 45;
        }
        if name.contains(" (1)") || name.contains(" (2)") || name.contains(" (3)") || name.contains("_copy") {
            score -= 40;
        }

        // Slightly prefer shorter, cleaner filenames
        score -= (name.len() as i32) / 4;

        if score > best_score {
            best_score = score;
            best_idx = idx;
        }
    }

    best_idx
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn protects_critical_paths_and_allows_temp_children() {
        #[cfg(windows)]
        {
            assert!(is_path_protected(Path::new("C:\\"), &[]));
            assert!(is_path_protected(Path::new("C:\\Windows"), &[]));
            assert!(is_path_protected(Path::new("C:\\Windows\\System32\\cmd.exe"), &[]));
            assert!(is_path_protected(Path::new("C:\\Windows\\Temp"), &[]));
            assert!(!is_path_protected(Path::new("C:\\Windows\\Temp\\old_installer.tmp"), &[]));
            assert!(is_path_protected(Path::new("C:\\Program Files\\App"), &[]));
            assert!(is_path_protected(
                Path::new("D:\\MyImportantVault\\secret.txt"),
                &["D:\\MyImportantVault".to_string()]
            ));
        }

        #[cfg(not(windows))]
        {
            assert!(is_path_protected(Path::new("/"), &[]));
            assert!(is_path_protected(Path::new("/System/Library"), &[]));
            assert!(is_path_protected(Path::new("/usr/bin/ls"), &[]));
            assert!(!is_path_protected(Path::new("/tmp/test_cache.tmp"), &[]));
        }
    }

    #[test]
    fn smart_scores_old_download_installer_higher_than_document() {
        let (_, score_inst, sel_inst, _, _) = score_large_file(
            Path::new("C:\\Users\\Demo\\Downloads\\setup_old.exe"),
            250_000_000,
            60,
            FileCategory::Installer,
        );
        let (_, score_doc, sel_doc, _, _) = score_large_file(
            Path::new("C:\\Users\\Demo\\Documents\\thesis_final.pdf"),
            120_000_000,
            60,
            FileCategory::Document,
        );
        assert!(sel_inst);
        assert!(!sel_doc);
        assert!(score_inst > score_doc);
    }

    #[test]
    fn canonical_copy_prefers_clean_pictures_over_downloads_copy() {
        let paths = vec![
            PathBuf::from("C:\\Users\\Demo\\Downloads\\vacation (1).jpg"),
            PathBuf::from("C:\\Users\\Demo\\Pictures\\vacation.jpg"),
            PathBuf::from("C:\\Users\\Demo\\Desktop\\vacation - Copy.jpg"),
        ];
        assert_eq!(choose_canonical_copy(&paths), 1);
    }
}
