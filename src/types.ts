export type RiskLevel = "safe" | "review" | "caution";

export type FileCategory =
  | "video"
  | "archive"
  | "installer"
  | "photo"
  | "audio"
  | "document"
  | "code"
  | "other";

export interface DriveInfo {
  id: string;
  name: string;
  mountPoint: string;
  fileSystem: string;
  totalBytes: number;
  availableBytes: number;
  usedBytes: number;
  usagePercent: number;
  diskKind: string;
  isRemovable: boolean;
  isSystemDrive: boolean;
}

export interface JunkItem {
  path: string;
  name: string;
  sizeBytes: number;
  fileCount: number;
  smartSelected: boolean;
}

export interface JunkCategory {
  id: string;
  name: string;
  description: string;
  risk: RiskLevel;
  totalBytes: number;
  itemCount: number;
  items: JunkItem[];
  smartSelected: boolean;
}

export interface LargeFileItem {
  path: string;
  name: string;
  parent: string;
  extension: string;
  category: FileCategory;
  sizeBytes: number;
  modifiedTs: number;
  modifiedDaysAgo: number;
  risk: RiskLevel;
  smartScore: number;
  smartSelected: boolean;
  smartReasonKey: string;
  smartReasonDetail: string;
}

export interface MediaItem {
  path: string;
  name: string;
  parent: string;
  sizeBytes: number;
  width: number;
  height: number;
  modifiedTs: number;
  isVideo: boolean;
  isScreenshot: boolean;
  keepRecommended: boolean;
  similarityPercent: number;
  smartSelected: boolean;
  smartReasonKey: string;
}

export interface MediaCluster {
  id: string;
  kind: "exact_duplicate" | "similar_visual" | string;
  wastedBytes: number;
  items: MediaItem[];
}

export interface PhotoScanResult {
  clusters: MediaCluster[];
  screenshots: MediaItem[];
  heavyMedia: MediaItem[];
  totalReclaimableBytes: number;
  smartSelectedBytes: number;
}

export interface DuplicateFileItem {
  path: string;
  name: string;
  parent: string;
  sizeBytes: number;
  modifiedTs: number;
  keepRecommended: boolean;
  smartSelected: boolean;
}

export interface DuplicateGroup {
  hash: string;
  sizeBytes: number;
  wastedBytes: number;
  items: DuplicateFileItem[];
}

export interface DuplicateScanResult {
  groups: DuplicateGroup[];
  totalWastedBytes: number;
  totalGroups: number;
}

export interface InstalledApp {
  id: string;
  name: string;
  publisher: string;
  version: string;
  installLocation: string;
  uninstallCommand: string;
  installDate: string;
  estimatedSizeBytes: number;
  cacheSizeBytes: number;
  cachePaths: string[];
  platform: string;
}

export interface SmartScanSummary {
  targetPath: string;
  junkCategories: JunkCategory[];
  largeFiles: LargeFileItem[];
  photos: PhotoScanResult;
  duplicates: DuplicateScanResult;
  appsCacheBytes: number;
  totalReclaimableBytes: number;
  smartSelectedBytes: number;
  durationMs: number;
}

export interface ScanProgressEvent {
  stage: string;
  currentPath: string;
  scannedFiles: number;
  foundBytes: number;
  percent: number;
}

export interface CleanFailure {
  path: string;
  reason: string;
}

export interface CleanReport {
  freedBytes: number;
  removedCount: number;
  failed: CleanFailure[];
  durationMs: number;
  usedTrash: boolean;
}

export interface SystemSummary {
  osName: string;
  osVersion: string;
  arch: string;
  hostName: string;
}

export type NavTab =
  | "overview"
  | "junk"
  | "large"
  | "photos"
  | "duplicates"
  | "apps";
