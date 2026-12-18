use std::fs::{self, File};
use std::io::Write;
use std::path::Path;
use std::process::Command;
use std::time::{Duration, Instant};

use serde::Deserialize;
use tauri::{AppHandle, Emitter};

use crate::models::{UpdateCheckResult, UpdateDownloadProgress};

pub const GITHUB_OWNER: &str = "nullsh4ard";
pub const GITHUB_REPO: &str = "ShardClear";
const RELEASES_LATEST_URL: &str =
    "https://api.github.com/repos/nullsh4ard/ShardClear/releases/latest";
const RELEASES_LIST_URL: &str =
    "https://api.github.com/repos/nullsh4ard/ShardClear/releases?per_page=5";
const RELEASES_PAGE_URL: &str = "https://github.com/nullsh4ard/ShardClear/releases";

#[derive(Debug, Clone, Deserialize)]
pub struct GitHubAsset {
    pub name: String,
    pub browser_download_url: String,
    pub size: u64,
}

#[derive(Debug, Clone, Deserialize)]
struct GitHubRelease {
    tag_name: String,
    name: Option<String>,
    body: Option<String>,
    html_url: String,
    published_at: Option<String>,
    draft: Option<bool>,
    prerelease: Option<bool>,
    #[serde(default)]
    assets: Vec<GitHubAsset>,
}

pub fn parse_semver(raw: &str) -> Option<(u64, u64, u64)> {
    let trimmed = raw.trim().trim_start_matches(['v', 'V']);
    let core = trimmed.split(['-', '+']).next()?;
    let mut parts = core.split('.');
    let major = parts.next()?.parse::<u64>().ok()?;
    let minor = parts.next().unwrap_or("0").parse::<u64>().ok()?;
    let patch = parts.next().unwrap_or("0").parse::<u64>().ok()?;
    Some((major, minor, patch))
}

pub fn is_newer_version(current: &str, latest: &str) -> bool {
    match (parse_semver(current), parse_semver(latest)) {
        (Some(c), Some(l)) => l > c,
        _ => false,
    }
}

pub fn select_platform_asset<'a>(
    assets: &'a [GitHubAsset],
    os: &str,
    arch: &str,
) -> Option<&'a GitHubAsset> {
    let lower_names: Vec<(usize, String)> = assets
        .iter()
        .enumerate()
        .map(|(i, a)| (i, a.name.to_lowercase()))
        .collect();

    let find_first = |pred: &dyn Fn(&str) -> bool| -> Option<&'a GitHubAsset> {
        lower_names
            .iter()
            .find(|(_, n)| pred(n))
            .map(|(i, _)| &assets[*i])
    };

    match os {
        "windows" => find_first(&|n| n.ends_with("-setup.exe") || (n.ends_with(".exe") && n.contains("setup")))
            .or_else(|| find_first(&|n| n.ends_with(".exe")))
            .or_else(|| find_first(&|n| n.ends_with(".msi"))),
        "macos" => {
            if arch == "aarch64" {
                find_first(&|n| n.ends_with(".dmg") && n.contains("aarch64"))
                    .or_else(|| find_first(&|n| n.ends_with(".dmg") && n.contains("universal")))
                    .or_else(|| find_first(&|n| n.ends_with(".dmg")))
            } else {
                find_first(&|n| n.ends_with(".dmg") && (n.contains("x64") || n.contains("x86_64")))
                    .or_else(|| find_first(&|n| n.ends_with(".dmg") && n.contains("universal")))
                    .or_else(|| find_first(&|n| n.ends_with(".dmg")))
            }
        }
        "linux" => find_first(&|n| n.ends_with(".appimage"))
            .or_else(|| find_first(&|n| n.ends_with(".deb")))
            .or_else(|| find_first(&|n| n.ends_with(".rpm"))),
        _ => None,
    }
}

pub fn is_trusted_release_url(url: &str) -> bool {
    url.starts_with("https://github.com/nullsh4ard/ShardClear/")
        || url.starts_with("https://objects.githubusercontent.com/")
        || url.starts_with("https://release-assets.githubusercontent.com/")
}

fn sanitize_asset_filename(name: &str) -> String {
    let base = Path::new(name)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("ShardClear-Update.bin");
    let cleaned: String = base
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
        .collect();
    if cleaned.is_empty() {
        "ShardClear-Update.bin".to_string()
    } else {
        cleaned
    }
}

fn build_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .user_agent(format!("ShardClear/{}", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| e.to_string())
}

pub async fn check_for_updates() -> Result<UpdateCheckResult, String> {
    let current_version = env!("CARGO_PKG_VERSION").to_string();
    let client = build_client()?;

    let resp = client
        .get(RELEASES_LATEST_URL)
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|e| format!("Network error checking updates: {e}"))?;

    let release: Option<GitHubRelease> = if resp.status().is_success() {
        resp.json::<GitHubRelease>().await.ok()
    } else if resp.status().as_u16() == 404 {
        // Fallback: check recent non-draft releases list
        let list_resp = client
            .get(RELEASES_LIST_URL)
            .header("Accept", "application/vnd.github+json")
            .send()
            .await
            .map_err(|e| format!("Network error checking releases: {e}"))?;

        if list_resp.status().is_success() {
            let list = list_resp.json::<Vec<GitHubRelease>>().await.unwrap_or_default();
            list.into_iter()
                .find(|r| !r.draft.unwrap_or(false) && !r.prerelease.unwrap_or(false))
        } else {
            None
        }
    } else {
        return Err(format!("GitHub API returned status {}", resp.status()));
    };

    let Some(rel) = release else {
        return Ok(UpdateCheckResult {
            current_version: current_version.clone(),
            latest_version: current_version,
            update_available: false,
            release_name: "ShardClear".to_string(),
            release_notes: String::new(),
            published_at: String::new(),
            release_url: RELEASES_PAGE_URL.to_string(),
            asset_name: None,
            asset_download_url: None,
            asset_size_bytes: 0,
        });
    };

    let latest_clean = rel.tag_name.trim_start_matches(['v', 'V']).to_string();
    let update_available = is_newer_version(&current_version, &latest_clean);
    let matched = select_platform_asset(
        &rel.assets,
        std::env::consts::OS,
        std::env::consts::ARCH,
    );

    Ok(UpdateCheckResult {
        current_version,
        latest_version: latest_clean,
        update_available,
        release_name: rel.name.unwrap_or_else(|| rel.tag_name.clone()),
        release_notes: rel.body.unwrap_or_default(),
        published_at: rel.published_at.unwrap_or_default(),
        release_url: rel.html_url,
        asset_name: matched.map(|a| a.name.clone()),
        asset_download_url: matched.map(|a| a.browser_download_url.clone()),
        asset_size_bytes: matched.map(|a| a.size).unwrap_or(0),
    })
}

#[cfg(any(windows, test))]
fn to_wide_null(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

#[cfg(windows)]
fn launch_windows_installer(path: &Path) -> Result<(), String> {
    use std::ffi::c_void;

    #[link(name = "shell32")]
    extern "system" {
        fn ShellExecuteW(
            hwnd: *mut c_void,
            lp_operation: *const u16,
            lp_file: *const u16,
            lp_parameters: *const u16,
            lp_directory: *const u16,
            n_show_cmd: i32,
        ) -> isize;
    }

    let op = to_wide_null("open");
    let file = to_wide_null(&path.to_string_lossy());
    let res = unsafe {
        ShellExecuteW(
            std::ptr::null_mut(),
            op.as_ptr(),
            file.as_ptr(),
            std::ptr::null(),
            std::ptr::null(),
            1, // SW_SHOWNORMAL
        )
    };

    if res > 32 {
        Ok(())
    } else {
        Err(format!("Failed to launch elevated installer (ShellExecuteW code {res})"))
    }
}

pub async fn download_and_install_update(
    download_url: String,
    asset_name: String,
    launch_and_exit: bool,
    app: AppHandle,
) -> Result<String, String> {
    if !is_trusted_release_url(&download_url) {
        return Err("Blocked untrusted update download URL".to_string());
    }

    let safe_name = sanitize_asset_filename(&asset_name);
    let update_dir = std::env::temp_dir().join("ShardClear-Updates");
    fs::create_dir_all(&update_dir).map_err(|e| e.to_string())?;
    let dest_path = update_dir.join(&safe_name);

    let client = reqwest::Client::builder()
        .user_agent(format!("ShardClear/{}", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(300))
        .build()
        .map_err(|e| e.to_string())?;

    let mut resp = client
        .get(&download_url)
        .send()
        .await
        .map_err(|e| format!("Failed to download update: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("Download failed with HTTP {}", resp.status()));
    }

    let total_bytes = resp.content_length().unwrap_or(0);
    let mut file = File::create(&dest_path).map_err(|e| e.to_string())?;
    let mut downloaded_bytes: u64 = 0;
    let mut last_emit = Instant::now();

    while let Some(chunk) = resp.chunk().await.map_err(|e| e.to_string())? {
        file.write_all(&chunk).map_err(|e| e.to_string())?;
        downloaded_bytes = downloaded_bytes.saturating_add(chunk.len() as u64);

        if last_emit.elapsed().as_millis() >= 80 {
            last_emit = Instant::now();
            let percent = if total_bytes > 0 {
                ((downloaded_bytes as f64 / total_bytes as f64) * 100.0).min(100.0) as u8
            } else {
                0
            };
            let _ = app.emit(
                "update-download-progress",
                UpdateDownloadProgress {
                    downloaded_bytes,
                    total_bytes,
                    percent,
                    asset_name: safe_name.clone(),
                },
            );
        }
    }
    file.flush().map_err(|e| e.to_string())?;
    drop(file);

    let _ = app.emit(
        "update-download-progress",
        UpdateDownloadProgress {
            downloaded_bytes,
            total_bytes: total_bytes.max(downloaded_bytes),
            percent: 100,
            asset_name: safe_name.clone(),
        },
    );

    if launch_and_exit {
        #[cfg(windows)]
        {
            launch_windows_installer(&dest_path)?;
            tokio::time::sleep(Duration::from_millis(350)).await;
            app.exit(0);
        }

        #[cfg(target_os = "macos")]
        {
            Command::new("open")
                .arg(&dest_path)
                .spawn()
                .map_err(|e| format!("Failed to open DMG: {e}"))?;
        }

        #[cfg(all(unix, not(target_os = "macos")))]
        {
            if safe_name.to_lowercase().ends_with(".appimage") {
                use std::os::unix::fs::PermissionsExt;
                if let Ok(meta) = fs::metadata(&dest_path) {
                    let mut perms = meta.permissions();
                    perms.set_mode(0o755);
                    let _ = fs::set_permissions(&dest_path, perms);
                }
            }
            let _ = Command::new("xdg-open").arg(&update_dir).spawn();
        }
    }

    Ok(dest_path.to_string_lossy().to_string())
}

pub fn open_release_url(url: &str) -> Result<(), String> {
    if !url.starts_with("https://github.com/nullsh4ard/ShardClear") {
        return Err("Untrusted release URL".to_string());
    }

    #[cfg(windows)]
    {
        Command::new("cmd")
            .args(["/C", "start", "", url])
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(url)
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        Command::new("xdg-open")
            .arg(url)
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn semver_comparison_handles_v_prefix_and_ordering() {
        assert_eq!(parse_semver("v2.1.0"), Some((2, 1, 0)));
        assert_eq!(parse_semver("2.10.3-beta.1"), Some((2, 10, 3)));
        assert!(is_newer_version("2.1.0", "v2.2.0"));
        assert!(is_newer_version("2.1.0", "2.1.1"));
        assert!(!is_newer_version("2.1.0", "v2.1.0"));
        assert!(!is_newer_version("2.1.0", "2.0.9"));
    }

    #[test]
    fn selects_correct_installer_per_platform_and_arch() {
        let assets = vec![
            GitHubAsset {
                name: "ShardClear_2.2.0_x64-setup.exe".into(),
                browser_download_url: "https://github.com/nullsh4ard/ShardClear/releases/download/v2.2.0/ShardClear_2.2.0_x64-setup.exe".into(),
                size: 2800000,
            },
            GitHubAsset {
                name: "ShardClear_2.2.0_aarch64.dmg".into(),
                browser_download_url: "https://github.com/nullsh4ard/ShardClear/releases/download/v2.2.0/ShardClear_2.2.0_aarch64.dmg".into(),
                size: 5100000,
            },
            GitHubAsset {
                name: "ShardClear_2.2.0_x64.dmg".into(),
                browser_download_url: "https://github.com/nullsh4ard/ShardClear/releases/download/v2.2.0/ShardClear_2.2.0_x64.dmg".into(),
                size: 5400000,
            },
            GitHubAsset {
                name: "ShardClear_2.2.0_amd64.AppImage".into(),
                browser_download_url: "https://github.com/nullsh4ard/ShardClear/releases/download/v2.2.0/ShardClear_2.2.0_amd64.AppImage".into(),
                size: 7200000,
            },
        ];

        assert_eq!(
            select_platform_asset(&assets, "windows", "x86_64").map(|a| a.name.as_str()),
            Some("ShardClear_2.2.0_x64-setup.exe")
        );
        assert_eq!(
            select_platform_asset(&assets, "macos", "aarch64").map(|a| a.name.as_str()),
            Some("ShardClear_2.2.0_aarch64.dmg")
        );
        assert_eq!(
            select_platform_asset(&assets, "macos", "x86_64").map(|a| a.name.as_str()),
            Some("ShardClear_2.2.0_x64.dmg")
        );
        assert_eq!(
            select_platform_asset(&assets, "linux", "x86_64").map(|a| a.name.as_str()),
            Some("ShardClear_2.2.0_amd64.AppImage")
        );
    }

    #[test]
    fn rejects_untrusted_download_urls() {
        assert!(is_trusted_release_url(
            "https://github.com/nullsh4ard/ShardClear/releases/download/v2.2.0/ShardClear_2.2.0_x64-setup.exe"
        ));
        assert!(is_trusted_release_url(
            "https://objects.githubusercontent.com/github-production-release-asset-123/foo.exe"
        ));
        assert!(!is_trusted_release_url("https://evil.example.com/payload.exe"));
        assert!(!is_trusted_release_url("http://github.com/nullsh4ard/ShardClear/foo.exe"));
    }

    #[test]
    fn encodes_utf16_nul_terminated_paths() {
        let wide = to_wide_null("C:\\Temp\\Setup.exe");
        assert_eq!(wide.last().copied(), Some(0));
        assert_eq!(wide.len(), "C:\\Temp\\Setup.exe".encode_utf16().count() + 1);
    }
}
