import { useCallback, useEffect, useMemo, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  cancelScan,
  cleanItems,
  getDrives,
  getExclusions,
  getSystemInfo,
  isTauri,
  onScanProgress,
  pickFolderDialog,
  revealInExplorer,
  runSmartScan,
  scanApps,
  scanDuplicates,
  scanJunk,
  scanLargeFiles,
  scanPhotos,
  setExclusions as saveExclusions,
  uninstallApp,
} from "./api/tauri";
import { CleanModal } from "./components/CleanModal";
import { DriveBar } from "./components/DriveBar";
import { SelectionDock } from "./components/SelectionDock";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import { Titlebar } from "./components/Titlebar";
import { translations, type Language, type ThemeMode } from "./i18n";
import type {
  CleanReport,
  DriveInfo,
  DuplicateScanResult,
  InstalledApp,
  JunkCategory,
  LargeFileItem,
  NavTab,
  PhotoScanResult,
  ScanProgressEvent,
  SmartScanSummary,
  SystemSummary,
} from "./types";
import { AppsView } from "./views/AppsView";
import { DuplicatesView } from "./views/DuplicatesView";
import { JunkView } from "./views/JunkView";
import { LargeFilesView } from "./views/LargeFilesView";
import { OverviewView } from "./views/OverviewView";
import { PhotosView } from "./views/PhotosView";

export function App() {
  const [lang, setLang] = useState<Language>(
    () => (localStorage.getItem("shardclear_lang") as Language) || "sk"
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    () => (localStorage.getItem("shardclear_theme") as ThemeMode) || "light"
  );
  const [permanentDefault, setPermanentDefault] = useState<boolean>(false);
  const [permanentClean, setPermanentClean] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [systemInfo, setSystemInfo] = useState<SystemSummary | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<string>("");
  const [exclusions, setExclusionsState] = useState<string[]>([]);

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState<ScanProgressEvent | null>(null);

  const [summary, setSummary] = useState<SmartScanSummary | null>(null);
  const [junkCategories, setJunkCategories] = useState<JunkCategory[] | null>(null);
  const [largeFiles, setLargeFiles] = useState<LargeFileItem[] | null>(null);
  const [photos, setPhotos] = useState<PhotoScanResult | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateScanResult | null>(null);
  const [apps, setApps] = useState<InstalledApp[] | null>(null);

  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());

  const [cleanModalOpen, setCleanModalOpen] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanPercent, setCleanPercent] = useState(0);
  const [cleanCurrentPath, setCleanCurrentPath] = useState("");
  const [cleanReport, setCleanReport] = useState<CleanReport | null>(null);
  const [overrideCleanPaths, setOverrideCleanPaths] = useState<string[] | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);

  const t = translations[lang];
  const isMac = (systemInfo?.osName || "").toLowerCase().includes("darwin") ||
    (systemInfo?.osName || "").toLowerCase().includes("mac");

  // Apply Light / Dark / Auto Liquid Glass Theme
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

  const refreshDrives = useCallback(async () => {
    const list = await getDrives();
    setDrives(list);
    setSelectedTarget((prev) => {
      if (prev) return prev;
      return list[0]?.mountPoint || "";
    });
  }, []);

  useEffect(() => {
    refreshDrives();
    getSystemInfo().then(setSystemInfo);
    getExclusions().then(setExclusionsState);
  }, [refreshDrives]);

  useEffect(() => {
    let unlistenScan: (() => void) | undefined;
    let unlistenClean: (() => void) | undefined;

    onScanProgress((ev) => setScanProgress(ev)).then((fn) => {
      unlistenScan = fn;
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
    };
  }, []);

  // Build path -> size map so SelectionDock always displays exact total bytes
  const pathSizeMap = useMemo(() => {
    const map = new Map<string, number>();
    junkCategories?.forEach((c) => c.items.forEach((i) => map.set(i.path, i.sizeBytes)));
    largeFiles?.forEach((f) => map.set(f.path, f.sizeBytes));
    photos?.clusters.forEach((cl) => cl.items.forEach((i) => map.set(i.path, i.sizeBytes)));
    photos?.screenshots.forEach((i) => map.set(i.path, i.sizeBytes));
    photos?.heavyMedia.forEach((i) => map.set(i.path, i.sizeBytes));
    duplicates?.groups.forEach((g) => g.items.forEach((i) => map.set(i.path, i.sizeBytes)));
    return map;
  }, [junkCategories, largeFiles, photos, duplicates]);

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
      d: DuplicateScanResult | null
    ) => {
      const next = new Set<string>();
      j?.forEach((cat) =>
        cat.items.forEach((i) => {
          if (i.smartSelected) next.add(i.path);
        })
      );
      l?.forEach((f) => {
        if (f.smartSelected) next.add(f.path);
      });
      p?.clusters.forEach((cl) =>
        cl.items.forEach((i) => {
          if (i.smartSelected) next.add(i.path);
        })
      );
      d?.groups.forEach((g) =>
        g.items.forEach((i) => {
          if (i.smartSelected) next.add(i.path);
        })
      );
      setSelectedPaths(next);
    },
    []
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
      applySmartSelection(res.junkCategories, res.largeFiles, res.photos, res.duplicates);
      const appList = await scanApps();
      setApps(appList);
    } finally {
      setIsScanning(false);
    }
  };

  const handleRescanSection = async (tab: NavTab) => {
    if (isScanning) return;
    setIsScanning(true);
    try {
      if (tab === "junk") {
        const res = await scanJunk();
        setJunkCategories(res);
      } else if (tab === "large" && selectedTarget) {
        const res = await scanLargeFiles(selectedTarget, 25);
        setLargeFiles(res);
      } else if (tab === "photos" && selectedTarget) {
        const res = await scanPhotos(selectedTarget);
        setPhotos(res);
      } else if (tab === "duplicates" && selectedTarget) {
        const res = await scanDuplicates(selectedTarget, 5);
        setDuplicates(res);
      } else if (tab === "apps") {
        const res = await scanApps();
        setApps(res);
      }
    } finally {
      setIsScanning(false);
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
      const report = await cleanItems(effectivePaths, permanentClean);
      setCleanReport(report);

      // Remove cleaned paths from local state immediately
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

      await refreshDrives();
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

  const navTitleMap: Record<NavTab, string> = {
    overview: t.navOverview,
    junk: t.navJunk,
    large: t.navLargeFiles,
    photos: t.navPhotos,
    duplicates: t.navDuplicates,
    apps: t.navApps,
  };

  const badges: Partial<Record<NavTab, number>> = {
    junk: junkCategories?.reduce((s, c) => s + c.totalBytes, 0),
    large: largeFiles?.filter((f) => f.smartSelected).reduce((s, f) => s + f.sizeBytes, 0),
    photos: photos?.smartSelectedBytes,
    duplicates: duplicates?.totalWastedBytes,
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
        badges={badges}
        isMac={isMac}
      />

      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          height: "100%",
        }}
      >
        <Titlebar
          activeTarget={selectedTarget}
          sectionTitle={navTitleMap[activeTab]}
          isMac={isMac}
        />

        <main
          className="scroll-area"
          style={{
            flex: 1,
            padding: "8px 24px 104px",
          }}
        >
          {activeTab !== "apps" && (
            <DriveBar
              drives={drives}
              selectedTarget={selectedTarget}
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
              onStartScan={handleSmartScan}
              onStopScan={() => cancelScan()}
              onSelectSmart={() =>
                applySmartSelection(junkCategories, largeFiles, photos, duplicates)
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
        selectedBytes={
          Array.from(selectedPaths).reduce((s, p) => s + (pathSizeMap.get(p) ?? 0), 0)
        }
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
      />
    </div>
  );
}

export default App;
