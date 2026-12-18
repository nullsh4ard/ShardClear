import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { open } from "@tauri-apps/plugin-dialog";
import type {
  CleanReport,
  DriveInfo,
  DuplicateScanResult,
  InstalledApp,
  JunkCategory,
  LargeFileItem,
  PhotoScanResult,
  ScanProgressEvent,
  SmartScanSummary,
  SystemSummary,
} from "../types";

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

const DEMO_DRIVES: DriveInfo[] = [
  {
    id: "C:\\",
    name: "System",
    mountPoint: "C:\\",
    fileSystem: "NTFS",
    totalBytes: 512 * 1024 ** 3,
    availableBytes: 124 * 1024 ** 3,
    usedBytes: 388 * 1024 ** 3,
    usagePercent: 75.8,
    diskKind: "SSD",
    isRemovable: false,
    isSystemDrive: true,
  },
  {
    id: "D:\\",
    name: "Workspace",
    mountPoint: "D:\\",
    fileSystem: "NTFS",
    totalBytes: 1024 * 1024 ** 3,
    availableBytes: 420 * 1024 ** 3,
    usedBytes: 604 * 1024 ** 3,
    usagePercent: 59.0,
    diskKind: "SSD",
    isRemovable: false,
    isSystemDrive: false,
  },
];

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

export async function scanJunk(): Promise<JunkCategory[]> {
  if (!isTauri()) return [];
  return invoke<JunkCategory[]>("scan_junk");
}

export async function scanLargeFiles(
  targetPath: string,
  minSizeMb = 25
): Promise<LargeFileItem[]> {
  if (!isTauri()) return [];
  return invoke<LargeFileItem[]>("scan_large_files", { targetPath, minSizeMb });
}

export async function scanPhotos(targetPath: string): Promise<PhotoScanResult> {
  if (!isTauri()) {
    return {
      clusters: [],
      screenshots: [],
      heavyMedia: [],
      totalReclaimableBytes: 0,
      smartSelectedBytes: 0,
    };
  }
  return invoke<PhotoScanResult>("scan_photos", { targetPath });
}

export async function scanDuplicates(
  targetPath: string,
  minSizeMb = 5
): Promise<DuplicateScanResult> {
  if (!isTauri()) {
    return { groups: [], totalWastedBytes: 0, totalGroups: 0 };
  }
  return invoke<DuplicateScanResult>("scan_duplicates", { targetPath, minSizeMb });
}

export async function scanApps(): Promise<InstalledApp[]> {
  if (!isTauri()) return [];
  return invoke<InstalledApp[]>("scan_apps");
}

export async function runSmartScan(targetPath: string): Promise<SmartScanSummary> {
  if (!isTauri()) {
    return {
      targetPath,
      junkCategories: [],
      largeFiles: [],
      photos: {
        clusters: [],
        screenshots: [],
        heavyMedia: [],
        totalReclaimableBytes: 0,
        smartSelectedBytes: 0,
      },
      duplicates: { groups: [], totalWastedBytes: 0, totalGroups: 0 },
      appsCacheBytes: 0,
      totalReclaimableBytes: 0,
      smartSelectedBytes: 0,
      durationMs: 420,
    };
  }
  return invoke<SmartScanSummary>("run_smart_scan", { targetPath });
}

export async function getMediaThumbnail(path: string): Promise<string> {
  if (!isTauri()) return "";
  return invoke<string>("get_media_thumbnail", { path });
}

export async function cleanItems(paths: string[], permanent: boolean): Promise<CleanReport> {
  if (!isTauri()) {
    return {
      freedBytes: 0,
      removedCount: paths.length,
      failed: [],
      durationMs: 250,
      usedTrash: !permanent,
    };
  }
  return invoke<CleanReport>("clean_items", { paths, permanent });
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
