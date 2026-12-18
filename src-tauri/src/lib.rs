pub mod cleaner;
pub mod disks;
pub mod history;
pub mod models;
pub mod safety;
pub mod scanner;
pub mod updater;

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Instant;

use tauri::{AppHandle, Emitter, State};

use models::{
    CleanReport, DevProjectArtifact, DriveInfo, DuplicateScanResult, InstalledApp, JunkCategory,
    LargeFileItem, PersistedState, PhotoScanResult, ScanProgressEvent, SmartScanSummary,
    StorageNode, SystemSummary, TrashInfo, UpdateCheckResult,
};

pub struct AppState {
    pub cancel_flag: Arc<AtomicBool>,
    pub thumb_cache: Mutex<HashMap<String, String>>,
    pub persisted: Mutex<PersistedState>,
}

impl Default for AppState {
    fn default() -> Self {
        let loaded = history::load_state();
        Self {
            cancel_flag: Arc::new(AtomicBool::new(false)),
            thumb_cache: Mutex::new(HashMap::new()),
            persisted: Mutex::new(loaded),
        }
    }
}

#[tauri::command]
fn get_drives() -> Vec<DriveInfo> {
    disks::list_drives()
}

#[tauri::command]
fn get_system_info() -> SystemSummary {
    disks::get_system_summary()
}

#[tauri::command]
fn cancel_scan(state: State<'_, AppState>) {
    state.cancel_flag.store(true, Ordering::Relaxed);
}

#[tauri::command]
fn get_exclusions(state: State<'_, AppState>) -> Vec<String> {
    state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default()
}

#[tauri::command]
fn set_exclusions(exclusions: Vec<String>, state: State<'_, AppState>) {
    if let Ok(mut guard) = state.persisted.lock() {
        guard.exclusions = exclusions;
        history::save_state(&guard);
    }
}

#[tauri::command]
fn get_persisted_stats(state: State<'_, AppState>) -> PersistedState {
    state
        .persisted
        .lock()
        .map(|g| g.clone())
        .unwrap_or_default()
}

#[tauri::command]
async fn get_trash_info() -> Result<TrashInfo, String> {
    tokio::task::spawn_blocking(cleaner::get_trash_info)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn empty_os_trash(state: State<'_, AppState>) -> Result<u64, String> {
    let freed = tokio::task::spawn_blocking(cleaner::empty_os_trash)
        .await
        .map_err(|e| e.to_string())??;

    if freed > 0 {
        if let Ok(mut guard) = state.persisted.lock() {
            let report = CleanReport {
                freed_bytes: freed,
                removed_count: 1,
                failed: vec![],
                duration_ms: 0,
                used_trash: false,
            };
            history::record_cleanup(&mut guard, &report, "OS Trash");
            history::save_state(&guard);
        }
    }
    Ok(freed)
}

#[tauri::command]
async fn scan_junk(state: State<'_, AppState>) -> Result<Vec<JunkCategory>, String> {
    state.cancel_flag.store(false, Ordering::Relaxed);
    let cancel = state.cancel_flag.clone();
    let exclusions = state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default();

    tokio::task::spawn_blocking(move || scanner::junk::scan_junk_categories(&exclusions, &cancel))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_large_files(
    target_path: String,
    min_size_mb: u64,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<Vec<LargeFileItem>, String> {
    state.cancel_flag.store(false, Ordering::Relaxed);
    let cancel = state.cancel_flag.clone();
    let exclusions = state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default();
    let min_bytes = min_size_mb.max(1) * 1024 * 1024;

    tokio::task::spawn_blocking(move || {
        scanner::large_files::scan_large_files_in_path(
            PathBuf::from(target_path).as_path(),
            min_bytes,
            &exclusions,
            &cancel,
            Some(&app),
        )
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_photos(
    target_path: String,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<PhotoScanResult, String> {
    state.cancel_flag.store(false, Ordering::Relaxed);
    let cancel = state.cancel_flag.clone();
    let exclusions = state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default();

    tokio::task::spawn_blocking(move || {
        scanner::photos::scan_photos_in_path(
            PathBuf::from(target_path).as_path(),
            &exclusions,
            &cancel,
            Some(&app),
        )
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_duplicates(
    target_path: String,
    min_size_mb: u64,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<DuplicateScanResult, String> {
    state.cancel_flag.store(false, Ordering::Relaxed);
    let cancel = state.cancel_flag.clone();
    let exclusions = state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default();
    let min_bytes = min_size_mb.max(1) * 1024 * 1024;

    tokio::task::spawn_blocking(move || {
        scanner::duplicates::scan_duplicates_in_path(
            PathBuf::from(target_path).as_path(),
            min_bytes,
            &exclusions,
            &cancel,
            Some(&app),
        )
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_storage_map(
    target_path: String,
    max_depth: Option<usize>,
    state: State<'_, AppState>,
) -> Result<StorageNode, String> {
    state.cancel_flag.store(false, Ordering::Relaxed);
    let cancel = state.cancel_flag.clone();
    let exclusions = state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default();
    let depth = max_depth.unwrap_or(2);

    tokio::task::spawn_blocking(move || {
        scanner::storage_map::scan_storage_map(
            PathBuf::from(target_path).as_path(),
            depth,
            &exclusions,
            &cancel,
        )
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_dev_junk(
    target_path: String,
    state: State<'_, AppState>,
) -> Result<Vec<DevProjectArtifact>, String> {
    state.cancel_flag.store(false, Ordering::Relaxed);
    let cancel = state.cancel_flag.clone();
    let exclusions = state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default();

    tokio::task::spawn_blocking(move || {
        scanner::dev_junk::scan_dev_artifacts_in_path(
            PathBuf::from(target_path).as_path(),
            &exclusions,
            &cancel,
        )
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn scan_apps() -> Result<Vec<InstalledApp>, String> {
    tokio::task::spawn_blocking(scanner::apps::scan_installed_apps)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn run_smart_scan(
    target_path: String,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<SmartScanSummary, String> {
    state.cancel_flag.store(false, Ordering::Relaxed);
    let cancel = state.cancel_flag.clone();
    let exclusions = state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default();

    tokio::task::spawn_blocking(move || {
        let start = Instant::now();
        let root = PathBuf::from(&target_path);

        let _ = app.emit(
            "scan-progress",
            ScanProgressEvent {
                stage: "junk".to_string(),
                current_path: "Scanning system & browser caches...".to_string(),
                scanned_files: 0,
                found_bytes: 0,
                percent: 12,
            },
        );
        let junk_categories = scanner::junk::scan_junk_categories(&exclusions, &cancel);

        let _ = app.emit(
            "scan-progress",
            ScanProgressEvent {
                stage: "large_files".to_string(),
                current_path: target_path.clone(),
                scanned_files: 0,
                found_bytes: 0,
                percent: 34,
            },
        );
        let large_files = scanner::large_files::scan_large_files_in_path(
            &root,
            25 * 1024 * 1024,
            &exclusions,
            &cancel,
            Some(&app),
        );

        let _ = app.emit(
            "scan-progress",
            ScanProgressEvent {
                stage: "photos".to_string(),
                current_path: "Analyzing similar photos & screenshots...".to_string(),
                scanned_files: 0,
                found_bytes: 0,
                percent: 56,
            },
        );
        let photos = scanner::photos::scan_photos_in_path(&root, &exclusions, &cancel, Some(&app));

        let _ = app.emit(
            "scan-progress",
            ScanProgressEvent {
                stage: "duplicates".to_string(),
                current_path: "Hashing exact duplicates (BLAKE3)...".to_string(),
                scanned_files: 0,
                found_bytes: 0,
                percent: 74,
            },
        );
        let duplicates = scanner::duplicates::scan_duplicates_in_path(
            &root,
            5 * 1024 * 1024,
            &exclusions,
            &cancel,
            Some(&app),
        );

        let _ = app.emit(
            "scan-progress",
            ScanProgressEvent {
                stage: "dev".to_string(),
                current_path: "Checking dormant developer build folders...".to_string(),
                scanned_files: 0,
                found_bytes: 0,
                percent: 88,
            },
        );
        let dev_artifacts =
            scanner::dev_junk::scan_dev_artifacts_in_path(&root, &exclusions, &cancel);

        let _ = app.emit(
            "scan-progress",
            ScanProgressEvent {
                stage: "apps".to_string(),
                current_path: "Checking installed apps & Trash...".to_string(),
                scanned_files: 0,
                found_bytes: 0,
                percent: 95,
            },
        );
        let apps = scanner::apps::scan_installed_apps();
        let apps_cache_bytes: u64 = apps.iter().map(|a| a.cache_size_bytes).sum();
        let trash_info = cleaner::get_trash_info();

        let junk_total: u64 = junk_categories.iter().map(|c| c.total_bytes).sum();
        let junk_smart: u64 = junk_categories
            .iter()
            .flat_map(|c| c.items.iter())
            .filter(|i| i.smart_selected)
            .map(|i| i.size_bytes)
            .sum();

        let large_smart: u64 = large_files
            .iter()
            .filter(|f| f.smart_selected)
            .map(|f| f.size_bytes)
            .sum();
        let large_total: u64 = large_files.iter().map(|f| f.size_bytes).sum();

        let dev_total: u64 = dev_artifacts.iter().map(|d| d.size_bytes).sum();
        let dev_smart: u64 = dev_artifacts
            .iter()
            .filter(|d| d.smart_selected)
            .map(|d| d.size_bytes)
            .sum();

        let total_reclaimable_bytes = junk_total
            .saturating_add(large_total)
            .saturating_add(photos.total_reclaimable_bytes)
            .saturating_add(duplicates.total_wasted_bytes)
            .saturating_add(dev_total)
            .saturating_add(apps_cache_bytes)
            .saturating_add(trash_info.size_bytes);

        let smart_selected_bytes = junk_smart
            .saturating_add(large_smart)
            .saturating_add(photos.smart_selected_bytes)
            .saturating_add(duplicates.total_wasted_bytes)
            .saturating_add(dev_smart);

        let _ = app.emit(
            "scan-progress",
            ScanProgressEvent {
                stage: "done".to_string(),
                current_path: "".to_string(),
                scanned_files: 0,
                found_bytes: smart_selected_bytes,
                percent: 100,
            },
        );

        SmartScanSummary {
            target_path,
            junk_categories,
            large_files,
            photos,
            duplicates,
            dev_artifacts,
            trash_info,
            apps_cache_bytes,
            total_reclaimable_bytes,
            smart_selected_bytes,
            duration_ms: start.elapsed().as_millis() as u64,
        }
    })
    .await
    .map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_media_thumbnail(path: String, state: State<'_, AppState>) -> Result<String, String> {
    if let Ok(cache) = state.thumb_cache.lock() {
        if let Some(hit) = cache.get(&path) {
            return Ok(hit.clone());
        }
    }

    let p = path.clone();
    let encoded = tokio::task::spawn_blocking(move || {
        scanner::photos::generate_thumbnail_data_url(PathBuf::from(p).as_path())
    })
    .await
    .map_err(|e| e.to_string())??;

    if let Ok(mut cache) = state.thumb_cache.lock() {
        if cache.len() > 500 {
            cache.clear();
        }
        cache.insert(path, encoded.clone());
    }

    Ok(encoded)
}

#[tauri::command]
async fn clean_items(
    paths: Vec<String>,
    permanent: bool,
    target_path: Option<String>,
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<CleanReport, String> {
    let exclusions = state
        .persisted
        .lock()
        .map(|g| g.exclusions.clone())
        .unwrap_or_default();

    let report = tokio::task::spawn_blocking(move || {
        cleaner::execute_cleanup(&paths, permanent, &exclusions, Some(&app))
    })
    .await
    .map_err(|e| e.to_string())?;

    if let Ok(mut guard) = state.persisted.lock() {
        history::record_cleanup(
            &mut guard,
            &report,
            target_path.as_deref().unwrap_or("Selection"),
        );
        history::save_state(&guard);
    }

    Ok(report)
}

#[tauri::command]
fn reveal_in_explorer(path: String) -> Result<(), String> {
    cleaner::reveal_in_file_manager(&path)
}

#[tauri::command]
fn uninstall_app(uninstall_command: String, install_location: String) -> Result<String, String> {
    cleaner::launch_app_uninstaller(&uninstall_command, &install_location)
}

#[tauri::command]
fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
async fn check_for_updates() -> Result<UpdateCheckResult, String> {
    updater::check_for_updates().await
}

#[tauri::command]
async fn download_and_install_update(
    download_url: String,
    asset_name: String,
    launch_and_exit: bool,
    app: AppHandle,
) -> Result<String, String> {
    updater::download_and_install_update(download_url, asset_name, launch_and_exit, app).await
}

#[tauri::command]
fn open_release_url(url: String) -> Result<(), String> {
    updater::open_release_url(&url)
}

#[tauri::command]
fn set_auto_check_updates(enabled: bool, state: State<'_, AppState>) {
    if let Ok(mut guard) = state.persisted.lock() {
        guard.auto_check_updates = enabled;
        history::save_state(&guard);
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            get_drives,
            get_system_info,
            cancel_scan,
            get_exclusions,
            set_exclusions,
            get_persisted_stats,
            get_trash_info,
            empty_os_trash,
            scan_junk,
            scan_large_files,
            scan_photos,
            scan_duplicates,
            scan_storage_map,
            scan_dev_junk,
            scan_apps,
            run_smart_scan,
            get_media_thumbnail,
            clean_items,
            reveal_in_explorer,
            uninstall_app,
            get_app_version,
            check_for_updates,
            download_and_install_update,
            open_release_url,
            set_auto_check_updates,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ShardClear");
}
