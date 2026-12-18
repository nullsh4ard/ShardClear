import { useCallback, useEffect, useMemo, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  cancelScan,
  checkForUpdates,
  cleanItems,
  downloadAndInstallUpdate,
  emptyOsTrash,
  getAppVersion,
  getDrives,
  getExclusions,
  getPersistedStats,
  getSystemInfo,
  getTrashInfo,
  isTauri,
  onScanProgress,
  onUpdateDownloadProgress,
  openReleaseUrl,
  pickFolderDialog,
  revealInExplorer,
  runSmartScan,
  scanApps,
  scanDevJunk,
  scanDuplicates,
  scanJunk,
  scanLargeFiles,
  scanPhotos,
  scanStorageMap,
  setAutoCheckUpdates as saveAutoCheckUpdates,
  setExclusions as saveExclusions,
  uninstallApp,
} from "./api/tauri";
import { CleanModal } from "./components/CleanModal";
import { CommandPalette } from "./components/CommandPalette";
import { DriveBar } from "./components/DriveBar";
import { SelectionDock } from "./components/SelectionDock";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import { Titlebar } from "./components/Titlebar";
import { UpdateModal } from "./components/UpdateModal";
import {
  initLiquidGlassRefraction,
  refreshLiquidGlassRefraction,
} from "./utils/refraction";
import { translations, type Language, type ThemeMode } from "./i18n";
import type {
  CleanReport,
  DevProjectArtifact,
  DriveInfo,
  DuplicateScanResult,
  InstalledApp,
  JunkCategory,
  LargeFileItem,
  NavTab,
  PersistedState,
  PhotoScanResult,
  ScanProgressEvent,
  SmartProfile,
  SmartScanSummary,
  StorageNode,
  SystemSummary,
  TrashInfo,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from "./types";
import { AppsView } from "./views/AppsView";
import { DevJunkView } from "./views/DevJunkView";
import { DuplicatesView } from "./views/DuplicatesView";
import { JunkView } from "./views/JunkView";
import { LargeFilesView } from "./views/LargeFilesView";
import { OverviewView } from "./views/OverviewView";
import { PhotosView } from "./views/PhotosView";
import { StorageMapView } from "./views/StorageMapView";

export function App() {
  const [lang, setLang] = useState<Language>(
    () => (localStorage.getItem("shardclear_lang") as Language) || "sk"
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    () => (localStorage.getItem("shardclear_theme") as ThemeMode) || "light"
  );
  const [smartProfile, setSmartProfile] = useState<SmartProfile>("balanced");
  const [permanentDefault, setPermanentDefault] = useState<boolean>(false);
  const [permanentClean, setPermanentClean] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [systemInfo, setSystemInfo] = useState<SystemSummary | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<string>("");
  const [exclusions, setExclusionsState] = useState<string[]>([]);
  const [persistedStats, setPersistedStats] = useState<PersistedState>({
    exclusions: [],
    history: [],
    lifetimeFreedBytes: 0,
    autoCheckUpdates: true,
  });
  const [appVersion, setAppVersion] = useState<string>("2.2.0");
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [downloadingUpdate, setDownloadingUpdate] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateProgress, setUpdateProgress] = useState<UpdateDownloadProgress | null>(null);
  const [trashInfo, setTrashInfo] = useState<TrashInfo>({
    sizeBytes: 0,
    itemCount: 0,
    supported: true,
  });

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<ScanProgressEvent | null>(null);

  const [summary, setSummary] = useState<SmartScanSummary | null>(null);
  const [junkCategories, setJunkCategories] = useState<JunkCategory[] | null>(null);
  const [largeFiles, setLargeFiles] = useState<LargeFileItem[] | null>(null);
  const [photos, setPhotos] = useState<PhotoScanResult | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateScanResult | null>(null);
  const [devArtifacts, setDevArtifacts] = useState<DevProjectArtifact[] | null>(null);
  const [storageMap, setStorageMap] = useState<StorageNode | null>(null);
  const [apps, setApps] = useState<InstalledApp[] | null>(null);

  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());

  const [cleanModalOpen, setCleanModalOpen] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanPercent, setCleanPercent] = useState(0);
  const [cleanCurrentPath, setCleanCurrentPath] = useState("");
  const [cleanReport, setCleanReport] = useState<CleanReport | null>(null);
  const [overrideCleanPaths, setOverrideCleanPaths] = useState<string[] | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);

  const t = translations[lang];
  const isMac =
    (systemInfo?.osName || "").toLowerCase().includes("darwin") ||
    (systemInfo?.osName || "").toLowerCase().includes("mac");

  useEffect(() => {
    localStorage.setItem("shardclear_theme", themeMode);
    const apply = (resolved: "light" | "dark") => {
      document.documentElement.setAttribute("data-theme", resolved);
    };

    if (themeMode === "auto") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      apply(mq.matches ? "dark" : "light");
      const listener = (e: MediaQueryListEvent) => apply(e.matches ? "dark" : "light");
      mq.addEventListener("change", listener);
      return () => mq.removeEventListener("change", listener);
    } else {
      apply(themeMode);
    }
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem("shardclear_lang", lang);
  }, [lang]);

  // Global keyboard shortcuts: Ctrl/Cmd+K (Spotlight), Ctrl/Cmd+D (Light/Dark), Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        setThemeMode((prev) => (prev === "dark" ? "light" : "dark"));
      } else if (e.key === "Escape") {
        setSpotlightOpen(false);
        setSettingsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const refreshSystemSnapshot = useCallback(async () => {
    const [list, trash, stats] = await Promise.all([
      getDrives(),
      getTrashInfo(),
      getPersistedStats(),
    ]);
    setDrives(list);
    setTrashInfo(trash);
    setPersistedStats(stats);
    setSelectedTarget((prev) => {
      if (prev) return prev;
      return list[0]?.mountPoint || "";
    });
  }, []);

  useEffect(() => {
    refreshSystemSnapshot();
    getSystemInfo().then(setSystemInfo);
    getExclusions().then(setExclusionsState);
    getAppVersion().then(setAppVersion);
    initLiquidGlassRefraction();
  }, [refreshSystemSnapshot]);

  const hasDock = selectedPaths.size > 0;
  useEffect(() => {
    const id = requestAnimationFrame(() => refreshLiquidGlassRefraction());
    return () => cancelAnimationFrame(id);
  }, [activeTab, hasDock, cleanModalOpen, settingsOpen, updateModalOpen, spotlightOpen]);

  // Background GitHub update check on startup
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (persistedStats.autoCheckUpdates) {
        checkForUpdates()
          .then((res) => setUpdateInfo(res))
          .catch(() => {});
      }
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [persistedStats.autoCheckUpdates]);

  const handleCheckUpdates = async (openModal = true) => {
    if (openModal) setUpdateModalOpen(true);
    setCheckingUpdates(true);
    setUpdateError(null);
    try {
      const res = await checkForUpdates();
      setUpdateInfo(res);
    } catch (err) {
      setUpdateError(String(err));
    } finally {
      setCheckingUpdates(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!updateInfo?.assetDownloadUrl || !updateInfo.assetName) return;
    setDownloadingUpdate(true);
    setUpdateError(null);
    setUpdateProgress({
      downloadedBytes: 0,
      totalBytes: updateInfo.assetSizeBytes,
      percent: 0,
      assetName: updateInfo.assetName,
    });
    try {
      await downloadAndInstallUpdate(
        updateInfo.assetDownloadUrl,
        updateInfo.assetName,
        true
      );
      setDownloadingUpdate(false);
    } catch (err) {
      setUpdateError(String(err));
      setDownloadingUpdate(false);
    }
  };

  useEffect(() => {
    let unlistenScan: (() => void) | undefined;
    let unlistenClean: (() => void) | undefined;
    let unlistenUpdate: (() => void) | undefined;

    onScanProgress((ev) => setScanProgress(ev)).then((fn) => {
      unlistenScan = fn;
    });

    onUpdateDownloadProgress((ev) => setUpdateProgress(ev)).then((fn) => {
      unlistenUpdate = fn;
    });

    if (isTauri()) {
      listen<{ currentPath: string; percent: number }>("clean-progress", (ev) => {
        setCleanCurrentPath(ev.payload.currentPath);
        setCleanPercent(ev.payload.percent);
      }).then((fn) => {
        unlistenClean = fn;
      });
    }

    return () => {
      unlistenScan?.();
      unlistenClean?.();
      unlistenUpdate?.();
    };
  }, []);

  const pathSizeMap = useMemo(() => {
    const map = new Map<string, number>();
    junkCategories?.forEach((c) => c.items.forEach((i) => map.set(i.path, i.sizeBytes)));
    largeFiles?.forEach((f) => map.set(f.path, f.sizeBytes));
    photos?.clusters.forEach((cl) => cl.items.forEach((i) => map.set(i.path, i.sizeBytes)));
    photos?.screenshots.forEach((i) => map.set(i.path, i.sizeBytes));
    photos?.heavyMedia.forEach((i) => map.set(i.path, i.sizeBytes));
    duplicates?.groups.forEach((g) => g.items.forEach((i) => map.set(i.path, i.sizeBytes)));
    devArtifacts?.forEach((d) => map.set(d.artifactPath, d.sizeBytes));

    const walkTree = (node: StorageNode | null) => {
      if (!node) return;
      map.set(node.path, node.sizeBytes);
      node.children.forEach(walkTree);
    };
    walkTree(storageMap);

    return map;
  }, [junkCategories, largeFiles, photos, duplicates, devArtifacts, storageMap]);

  const effectivePaths = useMemo(
    () => overrideCleanPaths ?? Array.from(selectedPaths),
    [overrideCleanPaths, selectedPaths]
  );

  const selectedBytes = useMemo(() => {
    if (overrideCleanPaths) {
      let total = 0;
      apps?.forEach((a) => {
        if (overrideCleanPaths.some((p) => a.cachePaths.includes(p))) {
          total += a.cacheSizeBytes;
        }
      });
      return total;
    }
    let sum = 0;
    selectedPaths.forEach((p) => {
      sum += pathSizeMap.get(p) ?? 0;
    });
    return sum;
  }, [selectedPaths, pathSizeMap, overrideCleanPaths, apps]);

  const applySmartSelection = useCallback(
    (
      j: JunkCategory[] | null,
      l: LargeFileItem[] | null,
      p: PhotoScanResult | null,
      d: DuplicateScanResult | null,
      dev: DevProjectArtifact[] | null,
      profile: SmartProfile = smartProfile
    ) => {
      const next = new Set<string>();
      j?.forEach((cat) => {
        const allowCat = profile === "deep" ? true : cat.risk === "safe";
        cat.items.forEach((i) => {
          if (i.smartSelected || (allowCat && profile === "deep")) {
            next.add(i.path);
          }
        });
      });

      if (profile !== "conservative") {
        l?.forEach((f) => {
          if (f.smartSelected || (profile === "deep" && f.smartScore >= 65)) {
            next.add(f.path);
          }
        });
      }

      p?.clusters.forEach((cl) =>
        cl.items.forEach((i) => {
          if (i.smartSelected) next.add(i.path);
        })
      );
      if (profile === "deep") {
        p?.screenshots.forEach((s) => next.add(s.path));
      }

      d?.groups.forEach((g) =>
        g.items.forEach((i) => {
          if (i.smartSelected) next.add(i.path);
        })
      );

      if (profile !== "conservative") {
        dev?.forEach((art) => {
          if (art.smartSelected || (profile === "deep" && art.inactiveDays >= 7)) {
            next.add(art.artifactPath);
          }
        });
      }

      setSelectedPaths(next);
    },
    [smartProfile]
  );

  const handleSmartScan = async () => {
    if (!selectedTarget || isScanning) return;
    setIsScanning(true);
    setScanProgress({
      stage: "junk",
      currentPath: selectedTarget,
      scannedFiles: 0,
      foundBytes: 0,
      percent: 8,
    });
    try {
      const res = await runSmartScan(selectedTarget);
      setSummary(res);
      setJunkCategories(res.junkCategories);
      setLargeFiles(res.largeFiles);
      setPhotos(res.photos);
      setDuplicates(res.duplicates);
      setDevArtifacts(res.devArtifacts);
      setTrashInfo(res.trashInfo);
      applySmartSelection(
        res.junkCategories,
        res.largeFiles,
        res.photos,
        res.duplicates,
        res.devArtifacts,
        smartProfile
      );
      const [appList, mapTree] = await Promise.all([
        scanApps(),
        scanStorageMap(selectedTarget, 2),
      ]);
      setApps(appList);
      setStorageMap(mapTree);
    } finally {
      setIsScanning(false);
    }
  };

  const handleRescanSection = async (tab: NavTab) => {
    if (isScanning) return;
    setIsScanning(true);
    try {
      if (tab === "junk") {
        setJunkCategories(await scanJunk());
      } else if (tab === "large" && selectedTarget) {
        setLargeFiles(await scanLargeFiles(selectedTarget, 25));
      } else if (tab === "photos" && selectedTarget) {
        setPhotos(await scanPhotos(selectedTarget));
      } else if (tab === "duplicates" && selectedTarget) {
        setDuplicates(await scanDuplicates(selectedTarget, 5));
      } else if (tab === "dev" && selectedTarget) {
        setDevArtifacts(await scanDevJunk(selectedTarget));
      } else if (tab === "map" && selectedTarget) {
        setStorageMap(await scanStorageMap(selectedTarget, 2));
      } else if (tab === "apps") {
        setApps(await scanApps());
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleEmptyTrash = async () => {
    try {
      await emptyOsTrash();
      await refreshSystemSnapshot();
    } catch (err) {
      console.error(err);
    }
  };

  const togglePath = (path: string) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const toggleCategory = (cat: JunkCategory) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      const allIn = cat.items.every((i) => next.has(i.path));
      cat.items.forEach((i) => {
        if (allIn) next.delete(i.path);
        else next.add(i.path);
      });
      return next;
    });
  };

  const openCleanModal = (customPaths: string[] | null = null) => {
    setOverrideCleanPaths(customPaths);
    setCleanReport(null);
    setCleanPercent(0);
    setCleanCurrentPath("");
    setPermanentClean(permanentDefault);
    setCleanModalOpen(true);
  };

  const executeClean = async () => {
    setIsCleaning(true);
    try {
      const report = await cleanItems(effectivePaths, permanentClean, selectedTarget);
      setCleanReport(report);

      const removedSet = new Set(
        effectivePaths.filter((p) => !report.failed.some((f) => f.path === p))
      );

      setSelectedPaths((prev) => {
        const next = new Set(prev);
        removedSet.forEach((p) => next.delete(p));
        return next;
      });

      if (junkCategories) {
        setJunkCategories(
          junkCategories
            .map((cat) => {
              const items = cat.items.filter((i) => !removedSet.has(i.path));
              return {
                ...cat,
                items,
                totalBytes: items.reduce((s, i) => s + i.sizeBytes, 0),
              };
            })
            .filter((cat) => cat.items.length > 0)
        );
      }

      if (largeFiles) {
        setLargeFiles(largeFiles.filter((f) => !removedSet.has(f.path)));
      }

      if (devArtifacts) {
        setDevArtifacts(devArtifacts.filter((d) => !removedSet.has(d.artifactPath)));
      }

      if (photos) {
        setPhotos({
          ...photos,
          clusters: photos.clusters
            .map((cl) => ({
              ...cl,
              items: cl.items.filter((i) => !removedSet.has(i.path)),
            }))
            .filter((cl) => cl.items.length >= 2),
          screenshots: photos.screenshots.filter((s) => !removedSet.has(s.path)),
          heavyMedia: photos.heavyMedia.filter((m) => !removedSet.has(m.path)),
        });
      }

      if (duplicates) {
        setDuplicates({
          ...duplicates,
          groups: duplicates.groups
            .map((g) => ({
              ...g,
              items: g.items.filter((i) => !removedSet.has(i.path)),
            }))
            .filter((g) => g.items.length >= 2),
        });
      }

      await refreshSystemSnapshot();
    } finally {
      setIsCleaning(false);
    }
  };

  const handlePickFolder = async () => {
    const folder = await pickFolderDialog();
    if (folder) {
      setSelectedTarget(folder);
    }
  };

  const handleAddExclusion = async () => {
    const folder = await pickFolderDialog();
    if (folder && !exclusions.includes(folder)) {
      const next = [...exclusions, folder];
      setExclusionsState(next);
      await saveExclusions(next);
    }
  };

  const handleRemoveExclusion = async (path: string) => {
    const next = exclusions.filter((e) => e !== path);
    setExclusionsState(next);
    await saveExclusions(next);
  };

  const activeDrive = drives.find((d) => d.mountPoint === selectedTarget);
  const totalSelectedBytes = Array.from(selectedPaths).reduce(
    (s, p) => s + (pathSizeMap.get(p) ?? 0),
    0
  );

  const navTitleMap: Record<NavTab, string> = {
    overview: t.navOverview,
    junk: t.navJunk,
    large: t.navLargeFiles,
    photos: t.navPhotos,
    duplicates: t.navDuplicates,
    dev: t.navDev,
    map: t.navMap,
    apps: t.navApps,
  };

  const badges: Partial<Record<NavTab, number>> = {
    junk: junkCategories?.reduce((s, c) => s + c.totalBytes, 0),
    large: largeFiles?.filter((f) => f.smartSelected).reduce((s, f) => s + f.sizeBytes, 0),
    photos: photos?.smartSelectedBytes,
    duplicates: duplicates?.totalWastedBytes,
    dev: devArtifacts?.reduce((s, d) => s + d.sizeBytes, 0),
    apps: apps?.reduce((s, a) => s + a.cacheSizeBytes, 0),
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        t={t}
        themeMode={themeMode}
        onThemeChange={setThemeMode}
        lang={lang}
        onLangChange={setLang}
        onOpenSettings={() => setSettingsOpen(true)}
        updateInfo={updateInfo}
        onOpenUpdateModal={() => setUpdateModalOpen(true)}
        badges={badges}
        isMac={isMac}
      />

      <div className="content-pane">
        <Titlebar
          activeTarget={selectedTarget}
          sectionTitle={navTitleMap[activeTab]}
          spotlightLabel={t.spotlightTrigger}
          onOpenSpotlight={() => setSpotlightOpen(true)}
          isMac={isMac}
        />
        <div className="scroll-edge" />

        <main
          style={{
            padding: "76px 24px 108px",
          }}
        >
          {activeTab !== "apps" && (
            <DriveBar
              drives={drives}
              selectedTarget={selectedTarget}
              selectedBytes={totalSelectedBytes}
              onSelectTarget={setSelectedTarget}
              onPickFolder={handlePickFolder}
              t={t}
            />
          )}

          {activeTab === "overview" && (
            <OverviewView
              activeDrive={activeDrive}
              selectedTarget={selectedTarget}
              isScanning={isScanning}
              progress={scanProgress}
              summary={summary}
              smartProfile={smartProfile}
              onChangeProfile={setSmartProfile}
              trashInfo={trashInfo}
              onEmptyTrash={handleEmptyTrash}
              persistedStats={persistedStats}
              onStartScan={handleSmartScan}
              onStopScan={() => cancelScan()}
              onSelectSmart={(prof) =>
                applySmartSelection(
                  junkCategories,
                  largeFiles,
                  photos,
                  duplicates,
                  devArtifacts,
                  prof ?? smartProfile
                )
              }
              onNavigate={setActiveTab}
              t={t}
            />
          )}

          {activeTab === "junk" && (
            <JunkView
              categories={junkCategories}
              isScanning={isScanning}
              selectedPaths={selectedPaths}
              onTogglePath={togglePath}
              onToggleCategory={toggleCategory}
              onSelectSmart={() => {
                if (!junkCategories) return;
                setSelectedPaths((prev) => {
                  const next = new Set(prev);
                  junkCategories.forEach((c) =>
                    c.items.forEach((i) => {
                      if (i.smartSelected) next.add(i.path);
                    })
                  );
                  return next;
                });
              }}
              onRescan={() => handleRescanSection("junk")}
              onReveal={(p) => revealInExplorer(p)}
              t={t}
            />
          )}

          {activeTab === "large" && (
            <LargeFilesView
              files={largeFiles}
              isScanning={isScanning}
              selectedPaths={selectedPaths}
              onTogglePath={togglePath}
              onSelectSmart={() => {
                if (!largeFiles) return;
                setSelectedPaths((prev) => {
                  const next = new Set(prev);
                  largeFiles.forEach((f) => {
                    if (f.smartSelected) next.add(f.path);
                  });
                  return next;
                });
              }}
              onRescan={() => handleRescanSection("large")}
              onReveal={(p) => revealInExplorer(p)}
              t={t}
            />
          )}

          {activeTab === "photos" && (
            <PhotosView
              photos={photos}
              isScanning={isScanning}
              selectedPaths={selectedPaths}
              onTogglePath={togglePath}
              onSelectSmart={() => {
                if (!photos) return;
                setSelectedPaths((prev) => {
                  const next = new Set(prev);
                  photos.clusters.forEach((cl) =>
                    cl.items.forEach((i) => {
                      if (i.smartSelected) next.add(i.path);
                    })
                  );
                  return next;
                });
              }}
              onRescan={() => handleRescanSection("photos")}
              onReveal={(p) => revealInExplorer(p)}
              t={t}
            />
          )}

          {activeTab === "duplicates" && (
            <DuplicatesView
              duplicates={duplicates}
              isScanning={isScanning}
              selectedPaths={selectedPaths}
              onTogglePath={togglePath}
              onSelectSmart={() => {
                if (!duplicates) return;
                setSelectedPaths((prev) => {
                  const next = new Set(prev);
                  duplicates.groups.forEach((g) =>
                    g.items.forEach((i) => {
                      if (i.smartSelected) next.add(i.path);
                    })
                  );
                  return next;
                });
              }}
              onRescan={() => handleRescanSection("duplicates")}
              onReveal={(p) => revealInExplorer(p)}
              t={t}
            />
          )}

          {activeTab === "dev" && (
            <DevJunkView
              artifacts={devArtifacts}
              isScanning={isScanning}
              selectedPaths={selectedPaths}
              onTogglePath={togglePath}
              onSelectSmart={() => {
                if (!devArtifacts) return;
                setSelectedPaths((prev) => {
                  const next = new Set(prev);
                  devArtifacts.forEach((d) => {
                    if (d.smartSelected) next.add(d.artifactPath);
                  });
                  return next;
                });
              }}
              onRescan={() => handleRescanSection("dev")}
              onReveal={(p) => revealInExplorer(p)}
              t={t}
            />
          )}

          {activeTab === "map" && (
            <StorageMapView
              rootNode={storageMap}
              isScanning={isScanning}
              selectedPaths={selectedPaths}
              onTogglePath={togglePath}
              onRescan={() => handleRescanSection("map")}
              onReveal={(p) => revealInExplorer(p)}
              t={t}
            />
          )}

          {activeTab === "apps" && (
            <AppsView
              apps={apps}
              isScanning={isScanning}
              onRescan={() => handleRescanSection("apps")}
              onCleanCache={(cachePaths) => openCleanModal(cachePaths)}
              onUninstall={async (app) => {
                try {
                  await uninstallApp(app.uninstallCommand, app.installLocation);
                } catch (err) {
                  console.error(err);
                }
              }}
              t={t}
            />
          )}
        </main>
      </div>

      <SelectionDock
        selectedCount={selectedPaths.size}
        selectedBytes={totalSelectedBytes}
        permanent={permanentClean}
        onTogglePermanent={setPermanentClean}
        onClear={() => setSelectedPaths(new Set())}
        onClean={() => openCleanModal(null)}
        t={t}
      />

      <CleanModal
        open={cleanModalOpen}
        isCleaning={isCleaning}
        cleanPercent={cleanPercent}
        cleanCurrentPath={cleanCurrentPath}
        report={cleanReport}
        selectedCount={effectivePaths.length}
        selectedBytes={selectedBytes}
        permanent={permanentClean}
        onConfirm={executeClean}
        onClose={() => {
          setCleanModalOpen(false);
          setOverrideCleanPaths(null);
          setCleanReport(null);
        }}
        t={t}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        t={t}
        themeMode={themeMode}
        onThemeChange={setThemeMode}
        lang={lang}
        onLangChange={setLang}
        permanentDefault={permanentDefault}
        onPermanentDefaultChange={(v) => {
          setPermanentDefault(v);
          setPermanentClean(v);
        }}
        exclusions={exclusions}
        onAddExclusion={handleAddExclusion}
        onRemoveExclusion={handleRemoveExclusion}
        appVersion={appVersion}
        autoCheckUpdates={persistedStats.autoCheckUpdates}
        onAutoCheckUpdatesChange={async (val) => {
          setPersistedStats((prev) => ({ ...prev, autoCheckUpdates: val }));
          await saveAutoCheckUpdates(val);
        }}
        updateInfo={updateInfo}
        checkingUpdates={checkingUpdates}
        onCheckUpdatesNow={() => {
          setSettingsOpen(false);
          handleCheckUpdates(true);
        }}
      />

      <UpdateModal
        open={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        checking={checkingUpdates}
        downloading={downloadingUpdate}
        error={updateError}
        info={updateInfo}
        progress={updateProgress}
        onRecheck={() => handleCheckUpdates(true)}
        onInstall={handleInstallUpdate}
        onOpenReleasePage={() =>
          openReleaseUrl(
            updateInfo?.releaseUrl || "https://github.com/nullsh4ard/ShardClear/releases"
          )
        }
        t={t}
      />

      <CommandPalette
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        onNavigate={setActiveTab}
        onStartSmartScan={handleSmartScan}
        onToggleTheme={() => setThemeMode((p) => (p === "dark" ? "light" : "dark"))}
        onEmptyTrash={handleEmptyTrash}
        onOpenSettings={() => setSettingsOpen(true)}
        onCheckUpdates={() => handleCheckUpdates(true)}
        onRevealFile={(p) => revealInExplorer(p)}
        largeFiles={largeFiles}
        apps={apps}
        t={t}
      />
    </div>
  );
}

export default App;
