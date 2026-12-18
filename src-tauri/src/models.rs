use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum RiskLevel {
    Safe,
    Review,
    Caution,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum FileCategory {
    Video,
    Archive,
    Installer,
    Photo,
    Audio,
    Document,
    Code,
    Other,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum SmartProfile {
    Conservative,
    Balanced,
    Deep,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DriveInfo {
    pub id: String,
    pub name: String,
    pub mount_point: String,
    pub file_system: String,
    pub total_bytes: u64,
    pub available_bytes: u64,
    pub used_bytes: u64,
    pub usage_percent: f64,
    pub disk_kind: String,
    pub is_removable: bool,
    pub is_system_drive: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JunkItem {
    pub path: String,
    pub name: String,
    pub size_bytes: u64,
    pub file_count: u64,
    pub smart_selected: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct JunkCategory {
    pub id: String,
    pub name: String,
    pub description: String,
    pub risk: RiskLevel,
    pub total_bytes: u64,
    pub item_count: u64,
    pub items: Vec<JunkItem>,
    pub smart_selected: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LargeFileItem {
    pub path: String,
    pub name: String,
    pub parent: String,
    pub extension: String,
    pub category: FileCategory,
    pub size_bytes: u64,
    pub modified_ts: i64,
    pub modified_days_ago: u64,
    pub risk: RiskLevel,
    pub smart_score: u8,
    pub smart_selected: bool,
    pub smart_reason_key: String,
    pub smart_reason_detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaItem {
    pub path: String,
    pub name: String,
    pub parent: String,
    pub size_bytes: u64,
    pub width: u32,
    pub height: u32,
    pub modified_ts: i64,
    pub is_video: bool,
    pub is_screenshot: bool,
    pub keep_recommended: bool,
    pub similarity_percent: u8,
    pub smart_selected: bool,
    pub smart_reason_key: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaCluster {
    pub id: String,
    pub kind: String,
    pub wasted_bytes: u64,
    pub items: Vec<MediaItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PhotoScanResult {
    pub clusters: Vec<MediaCluster>,
    pub screenshots: Vec<MediaItem>,
    pub heavy_media: Vec<MediaItem>,
    pub total_reclaimable_bytes: u64,
    pub smart_selected_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DuplicateFileItem {
    pub path: String,
    pub name: String,
    pub parent: String,
    pub size_bytes: u64,
    pub modified_ts: i64,
    pub keep_recommended: bool,
    pub smart_selected: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DuplicateGroup {
    pub hash: String,
    pub size_bytes: u64,
    pub wasted_bytes: u64,
    pub items: Vec<DuplicateFileItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DuplicateScanResult {
    pub groups: Vec<DuplicateGroup>,
    pub total_wasted_bytes: u64,
    pub total_groups: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledApp {
    pub id: String,
    pub name: String,
    pub publisher: String,
    pub version: String,
    pub install_location: String,
    pub uninstall_command: String,
    pub install_date: String,
    pub estimated_size_bytes: u64,
    pub cache_size_bytes: u64,
    pub cache_paths: Vec<String>,
    pub platform: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageNode {
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    pub file_count: u64,
    pub is_dir: bool,
    pub children: Vec<StorageNode>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DevProjectArtifact {
    pub id: String,
    pub project_name: String,
    pub project_root: String,
    pub artifact_path: String,
    pub artifact_kind: String,
    pub size_bytes: u64,
    pub inactive_days: u64,
    pub smart_selected: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct TrashInfo {
    pub size_bytes: u64,
    pub item_count: u64,
    pub supported: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanHistoryEntry {
    pub id: String,
    pub timestamp_ms: u64,
    pub freed_bytes: u64,
    pub removed_count: usize,
    pub used_trash: bool,
    pub target_path: String,
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PersistedState {
    pub exclusions: Vec<String>,
    pub history: Vec<CleanHistoryEntry>,
    pub lifetime_freed_bytes: u64,
    #[serde(default = "default_true")]
    pub auto_check_updates: bool,
}

impl Default for PersistedState {
    fn default() -> Self {
        Self {
            exclusions: Vec::new(),
            history: Vec::new(),
            lifetime_freed_bytes: 0,
            auto_check_updates: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub current_version: String,
    pub latest_version: String,
    pub update_available: bool,
    pub release_name: String,
    pub release_notes: String,
    pub published_at: String,
    pub release_url: String,
    pub asset_name: Option<String>,
    pub asset_download_url: Option<String>,
    pub asset_size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateDownloadProgress {
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
    pub percent: u8,
    pub asset_name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SmartScanSummary {
    pub target_path: String,
    pub junk_categories: Vec<JunkCategory>,
    pub large_files: Vec<LargeFileItem>,
    pub photos: PhotoScanResult,
    pub duplicates: DuplicateScanResult,
    pub dev_artifacts: Vec<DevProjectArtifact>,
    pub trash_info: TrashInfo,
    pub apps_cache_bytes: u64,
    pub total_reclaimable_bytes: u64,
    pub smart_selected_bytes: u64,
    pub duration_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanProgressEvent {
    pub stage: String,
    pub current_path: String,
    pub scanned_files: u64,
    pub found_bytes: u64,
    pub percent: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanFailure {
    pub path: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CleanReport {
    pub freed_bytes: u64,
    pub removed_count: usize,
    pub failed: Vec<CleanFailure>,
    pub duration_ms: u64,
    pub used_trash: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemSummary {
    pub os_name: String,
    pub os_version: String,
    pub arch: String,
    pub host_name: String,
}
