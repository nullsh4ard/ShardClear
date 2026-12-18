import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import type {
  CleanReport,
  DevProjectArtifact,
  DriveInfo,
  DuplicateScanResult,
  InstalledApp,
  JunkCategory,
  LargeFileItem,
  PersistedState,
  PhotoScanResult,
  ScanProgressEvent,
  SmartScanSummary,
  StorageNode,
  SystemSummary,
  TrashInfo,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from "../types";

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

const GB = 1024 ** 3;
const MB = 1024 ** 2;

const DEMO_DRIVES: DriveInfo[] = [
  {
    id: "C:\\",
    name: "System",
    mountPoint: "C:\\",
    fileSystem: "NTFS",
    totalBytes: 512 * GB,
    availableBytes: 124 * GB,
    usedBytes: 388 * GB,
    usagePercent: 75.8,
    diskKind: "SSD",
    isRemovable: false,
    isSystemDrive: true,
  },
  {
    id: "D:\\",
    name: "NullShard",
    mountPoint: "D:\\",
    fileSystem: "NTFS",
    totalBytes: 1024 * GB,
    availableBytes: 420 * GB,
    usedBytes: 604 * GB,
    usagePercent: 59.0,
    diskKind: "SSD",
    isRemovable: false,
    isSystemDrive: false,
  },
];

const DEMO_STORAGE_MAP: StorageNode = {
  name: "C:\\",
  path: "C:\\",
  sizeBytes: 388 * GB,
  fileCount: 184220,
  isDir: true,
  children: [
    {
      name: "Users",
      path: "C:\\Users",
      sizeBytes: 214 * GB,
      fileCount: 94210,
      isDir: true,
      children: [
        { name: "Downloads", path: "C:\\Users\\Demo\\Downloads", sizeBytes: 78 * GB, fileCount: 1420, isDir: true, children: [] },
        { name: "Pictures", path: "C:\\Users\\Demo\\Pictures", sizeBytes: 64 * GB, fileCount: 14200, isDir: true, children: [] },
        { name: "Projects", path: "C:\\Users\\Demo\\Projects", sizeBytes: 48 * GB, fileCount: 68120, isDir: true, children: [] },
        { name: "AppData", path: "C:\\Users\\Demo\\AppData", sizeBytes: 24 * GB, fileCount: 10470, isDir: true, children: [] },
      ],
    },
    { name: "Games", path: "C:\\Games", sizeBytes: 112 * GB, fileCount: 41200, isDir: true, children: [] },
    { name: "ProgramData", path: "C:\\ProgramData", sizeBytes: 38 * GB, fileCount: 28100, isDir: true, children: [] },
    { name: "Other (9 items)", path: "C:\\", sizeBytes: 24 * GB, fileCount: 20710, isDir: false, children: [] },
  ],
};

const DEMO_SMART_SUMMARY: SmartScanSummary = {
  targetPath: "C:\\",
  junkCategories: [
    {
      id: "system_temp",
      name: "Systémové dočasné súbory & logy",
      description: "Safe temporary files, crash dumps and stale system logs",
      risk: "safe",
      totalBytes: 2480 * MB,
      itemCount: 4210,
      smartSelected: true,
      items: [
        { path: "C:\\Windows\\Temp\\cab_setup.tmp", name: "Windows Temp / cab_setup.tmp", sizeBytes: 1120 * MB, fileCount: 18, smartSelected: true },
        { path: "C:\\Users\\Demo\\AppData\\Local\\Temp\\crash_dumps", name: "User Temp / crash_dumps", sizeBytes: 1360 * MB, fileCount: 4192, smartSelected: true },
      ],
    },
    {
      id: "browser_cache",
      name: "Cache prehliadačov",
      description: "Cached web assets (passwords, history and tabs are untouched)",
      risk: "safe",
      totalBytes: 1640 * MB,
      itemCount: 8320,
      smartSelected: true,
      items: [
        { path: "C:\\Users\\Demo\\AppData\\Local\\Google\\Chrome\\Cache", name: "Chrome Cache", sizeBytes: 980 * MB, fileCount: 5100, smartSelected: true },
        { path: "C:\\Users\\Demo\\AppData\\Local\\Microsoft\\Edge\\Cache", name: "Edge Cache", sizeBytes: 660 * MB, fileCount: 3220, smartSelected: true },
      ],
    },
  ],
  largeFiles: [
    {
      path: "C:\\Users\\Demo\\Downloads\\Win11_24H2_x64.iso",
      name: "Win11_24H2_x64.iso",
      parent: "C:\\Users\\Demo\\Downloads",
      extension: "iso",
      category: "installer",
      sizeBytes: 5400 * MB,
      modifiedTs: 1730000000,
      modifiedDaysAgo: 46,
      risk: "safe",
      smartScore: 94,
      smartSelected: true,
      smartReasonKey: "reason_old_installer",
      smartReasonDetail: "Installer unused for 46 days",
    },
    {
      path: "C:\\Users\\Demo\\Downloads\\Adobe_Setup_2025.exe",
      name: "Adobe_Setup_2025.exe",
      parent: "C:\\Users\\Demo\\Downloads",
      extension: "exe",
      category: "installer",
      sizeBytes: 1850 * MB,
      modifiedTs: 1732000000,
      modifiedDaysAgo: 32,
      risk: "safe",
      smartScore: 92,
      smartSelected: true,
      smartReasonKey: "reason_old_installer",
      smartReasonDetail: "Installer unused for 32 days",
    },
    {
      path: "C:\\Users\\Demo\\Videos\\Studio_Render_4K.mov",
      name: "Studio_Render_4K.mov",
      parent: "C:\\Users\\Demo\\Videos",
      extension: "mov",
      category: "video",
      sizeBytes: 3200 * MB,
      modifiedTs: 1720000000,
      modifiedDaysAgo: 192,
      risk: "review",
      smartScore: 66,
      smartSelected: false,
      smartReasonKey: "reason_dormant_large",
      smartReasonDetail: "Large file (>1 GB) untouched for 192 days",
    },
  ],
  photos: {
    clusters: [],
    screenshots: [],
    heavyMedia: [],
    totalReclaimableBytes: 940 * MB,
    smartSelectedBytes: 620 * MB,
  },
  duplicates: {
    groups: [],
    totalWastedBytes: 1280 * MB,
    totalGroups: 4,
  },
  devArtifacts: [
    {
      id: "D:\\Projects\\old-rust-cli\\target",
      projectName: "old-rust-cli",
      projectRoot: "D:\\Projects\\old-rust-cli",
      artifactPath: "D:\\Projects\\old-rust-cli\\target",
      artifactKind: "Rust target",
      sizeBytes: 4200 * MB,
      inactiveDays: 64,
      smartSelected: true,
    },
    {
      id: "D:\\Projects\\landing-v1\\node_modules",
      projectName: "landing-v1",
      projectRoot: "D:\\Projects\\landing-v1",
      artifactPath: "D:\\Projects\\landing-v1\\node_modules",
      artifactKind: "Node modules",
      sizeBytes: 690 * MB,
      inactiveDays: 42,
      smartSelected: true,
    },
  ],
  trashInfo: {
    sizeBytes: 1420 * MB,
    itemCount: 38,
    supported: true,
  },
  appsCacheBytes: 780 * MB,
  totalReclaimableBytes: 19500 * MB,
  smartSelectedBytes: 15280 * MB,
  durationMs: 640,
};

export async function getDrives(): Promise<DriveInfo[]> {
  if (!isTauri()) return DEMO_DRIVES;
  return invoke<DriveInfo[]>("get_drives");
}

export async function getSystemInfo(): Promise<SystemSummary> {
  if (!isTauri()) {
    return { osName: "Windows", osVersion: "11", arch: "x86_64", hostName: "NullShard-PC" };
  }
  return invoke<SystemSummary>("get_system_info");
}

export async function pickFolderDialog(): Promise<string | null> {
  if (!isTauri()) return null;
  const selected = await open({ directory: true, multiple: false });
  return typeof selected === "string" ? selected : null;
}

export async function cancelScan(): Promise<void> {
  if (!isTauri()) return;
  return invoke("cancel_scan");
}

export async function getExclusions(): Promise<string[]> {
  if (!isTauri()) return [];
  return invoke<string[]>("get_exclusions");
}

export async function setExclusions(exclusions: string[]): Promise<void> {
  if (!isTauri()) return;
  return invoke("set_exclusions", { exclusions });
}

export async function getPersistedStats(): Promise<PersistedState> {
  if (!isTauri()) {
    return {
      exclusions: [],
      history: [],
      lifetimeFreedBytes: 18.4 * GB,
      autoCheckUpdates: true,
    };
  }
  return invoke<PersistedState>("get_persisted_stats");
}

export async function getTrashInfo(): Promise<TrashInfo> {
  if (!isTauri()) return DEMO_SMART_SUMMARY.trashInfo;
  return invoke<TrashInfo>("get_trash_info");
}

export async function emptyOsTrash(): Promise<number> {
  if (!isTauri()) return DEMO_SMART_SUMMARY.trashInfo.sizeBytes;
  return invoke<number>("empty_os_trash");
}

export async function scanJunk(): Promise<JunkCategory[]> {
  if (!isTauri()) return DEMO_SMART_SUMMARY.junkCategories;
  return invoke<JunkCategory[]>("scan_junk");
}

export async function scanLargeFiles(
  targetPath: string,
  minSizeMb = 25
): Promise<LargeFileItem[]> {
  if (!isTauri()) return DEMO_SMART_SUMMARY.largeFiles;
  return invoke<LargeFileItem[]>("scan_large_files", { targetPath, minSizeMb });
}

export async function scanPhotos(targetPath: string): Promise<PhotoScanResult> {
  if (!isTauri()) return DEMO_SMART_SUMMARY.photos;
  return invoke<PhotoScanResult>("scan_photos", { targetPath });
}

export async function scanDuplicates(
  targetPath: string,
  minSizeMb = 5
): Promise<DuplicateScanResult> {
  if (!isTauri()) return DEMO_SMART_SUMMARY.duplicates;
  return invoke<DuplicateScanResult>("scan_duplicates", { targetPath, minSizeMb });
}

export async function scanStorageMap(
  targetPath: string,
  maxDepth = 2
): Promise<StorageNode> {
  if (!isTauri()) return DEMO_STORAGE_MAP;
  return invoke<StorageNode>("scan_storage_map", { targetPath, maxDepth });
}

export async function scanDevJunk(targetPath: string): Promise<DevProjectArtifact[]> {
  if (!isTauri()) return DEMO_SMART_SUMMARY.devArtifacts;
  return invoke<DevProjectArtifact[]>("scan_dev_junk", { targetPath });
}

export async function scanApps(): Promise<InstalledApp[]> {
  if (!isTauri()) return [];
  return invoke<InstalledApp[]>("scan_apps");
}

export async function runSmartScan(targetPath: string): Promise<SmartScanSummary> {
  if (!isTauri()) return { ...DEMO_SMART_SUMMARY, targetPath };
  return invoke<SmartScanSummary>("run_smart_scan", { targetPath });
}

export async function getMediaThumbnail(path: string): Promise<string> {
  if (!isTauri()) return "";
  return invoke<string>("get_media_thumbnail", { path });
}

export async function cleanItems(
  paths: string[],
  permanent: boolean,
  targetPath?: string
): Promise<CleanReport> {
  if (!isTauri()) {
    return {
      freedBytes: 0,
      removedCount: paths.length,
      failed: [],
      durationMs: 250,
      usedTrash: !permanent,
    };
  }
  return invoke<CleanReport>("clean_items", { paths, permanent, targetPath });
}

export async function revealInExplorer(path: string): Promise<void> {
  if (!isTauri()) return;
  return invoke("reveal_in_explorer", { path });
}

export async function uninstallApp(
  uninstallCommand: string,
  installLocation: string
): Promise<string> {
  if (!isTauri()) return "Preview mode";
  return invoke<string>("uninstall_app", { uninstallCommand, installLocation });
}

export async function onScanProgress(
  cb: (ev: ScanProgressEvent) => void
): Promise<UnlistenFn> {
  if (!isTauri()) return () => {};
  return listen<ScanProgressEvent>("scan-progress", (event) => cb(event.payload));
}

export async function getAppVersion(): Promise<string> {
  if (!isTauri()) return "2.1.2";
  return invoke<string>("get_app_version");
}

export async function checkForUpdates(): Promise<UpdateCheckResult> {
  if (!isTauri()) {
    return {
      currentVersion: "2.1.2",
      latestVersion: "2.1.2",
      updateAvailable: false,
      releaseName: "ShardClear v2.1.0",
      releaseNotes: "Automatic GitHub Updater & Liquid Glass refinements.",
      publishedAt: "",
      releaseUrl: "https://github.com/nullsh4ard/ShardClear/releases",
      assetName: null,
      assetDownloadUrl: null,
      assetSizeBytes: 0,
    };
  }
  return invoke<UpdateCheckResult>("check_for_updates");
}

export async function downloadAndInstallUpdate(
  downloadUrl: string,
  assetName: string,
  launchAndExit = true
): Promise<string> {
  if (!isTauri()) return "";
  return invoke<string>("download_and_install_update", {
    downloadUrl,
    assetName,
    launchAndExit,
  });
}

export async function openReleaseUrl(url: string): Promise<void> {
  if (!isTauri()) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  return invoke("open_release_url", { url });
}

export async function setAutoCheckUpdates(enabled: boolean): Promise<void> {
  if (!isTauri()) return;
  return invoke("set_auto_check_updates", { enabled });
}

export async function onUpdateDownloadProgress(
  cb: (ev: UpdateDownloadProgress) => void
): Promise<UnlistenFn> {
  if (!isTauri()) return () => {};
  return listen<UpdateDownloadProgress>("update-download-progress", (event) =>
    cb(event.payload)
  );
}
