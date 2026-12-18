export type Language = "sk" | "en";

export type ThemeMode = "light" | "dark" | "auto";

export interface Dictionary {
  appName: string;
  ecosystem: string;
  versionBadge: string;
  navOverview: string;
  navJunk: string;
  navLargeFiles: string;
  navPhotos: string;
  navDuplicates: string;
  navDev: string;
  navMap: string;
  navApps: string;
  settings: string;
  themeLight: string;
  themeDark: string;
  themeAuto: string;
  selectFolder: string;
  systemDrive: string;
  freeOf: string;
  used: string;
  projectedFree: string;
  startSmartScan: string;
  rescan: string;
  stopScan: string;
  scanning: string;
  readyToScan: string;
  readySubtitle: string;
  reclaimableTotal: string;
  smartRecommended: string;
  selectSmart: string;
  clearSelection: string;
  cleanSelected: string;
  itemsSelected: string;
  moveToTrash: string;
  permanentDelete: string;
  trashHint: string;
  permanentHint: string;
  safeBadge: string;
  reviewBadge: string;
  cautionBadge: string;
  revealInFolder: string;
  noScanYetTitle: string;
  noScanYetDesc: string;
  scanNow: string;
  emptyCleanTitle: string;
  emptyCleanDesc: string;
  allSizes: string;
  searchPlaceholder: string;
  sortSizeDesc: string;
  sortAgeDesc: string;
  sortScoreDesc: string;
  allCategories: string;
  catVideo: string;
  catArchive: string;
  catInstaller: string;
  catPhoto: string;
  catAudio: string;
  catDocument: string;
  catCode: string;
  catOther: string;
  daysAgo: string;
  today: string;
  photosSimilarTab: string;
  photosScreenshotsTab: string;
  photosHeavyTab: string;
  bestKeep: string;
  similarity: string;
  exactDuplicate: string;
  similarShot: string;
  compareDiffTitle: string;
  compareBestLabel: string;
  compareCandidateLabel: string;
  selectForClean: string;
  keepThisPhoto: string;
  duplicatesGroups: string;
  wastedSpace: string;
  keepOriginal: string;
  appsInstalled: string;
  appsCacheTotal: string;
  cleanAppCache: string;
  uninstallApp: string;
  appSize: string;
  appCache: string;
  confirmCleanTitle: string;
  confirmCleanDesc: string;
  confirmCleanBtn: string;
  cancel: string;
  cleaningProgress: string;
  cleanSuccessTitle: string;
  cleanFreedLabel: string;
  cleanRemovedLabel: string;
  cleanTrashNote: string;
  cleanErrorsNote: string;
  done: string;
  settingsTitle: string;
  appearanceSection: string;
  languageSection: string;
  safetySection: string;
  exclusionsTitle: string;
  exclusionsDesc: string;
  addExclusion: string;
  aboutSection: string;
  aboutText: string;
  profileConservative: string;
  profileBalanced: string;
  profileDeep: string;
  profileHint: string;
  trashCardTitle: string;
  trashEmptyBtn: string;
  trashEmptyState: string;
  trashItemsCount: string;
  lifetimeFreedTitle: string;
  recentHistoryTitle: string;
  spotlightTrigger: string;
  spotlightPlaceholder: string;
  spotlightEmpty: string;
  devTitleDesc: string;
  devInactive: string;
  diskLensTitle: string;
  diskLensDesc: string;
  diskLensBack: string;
  diskLensItems: string;
  updateSectionTitle: string;
  updateCurrentVersion: string;
  updateAutoCheckLabel: string;
  updateCheckBtn: string;
  updateChecking: string;
  updateUpToDate: string;
  updateAvailableBadge: string;
  updateAvailablePill: string;
  updateModalTitle: string;
  updateInstallNow: string;
  updateOpenGithub: string;
  updateDownloading: string;
  updateNoNotes: string;
  updateInstallHint: string;
  updateRetry: string;
  reasons: Record<string, string>;
  stages: Record<string, string>;
}

export const translations: Record<Language, Dictionary> = {
  sk: {
    appName: "ShardClear",
    ecosystem: "by NullShard",
    versionBadge: "v2.2 Regular Liquid Glass",
    navOverview: "Smart Scan",
    navJunk: "Systém & Cache",
    navLargeFiles: "Veľké súbory",
    navPhotos: "Fotky & Médiá",
    navDuplicates: "Duplikáty",
    navDev: "Dev Artefakty",
    navMap: "Disk Lens",
    navApps: "Aplikácie",
    settings: "Nastavenia",
    themeLight: "Svetlý",
    themeDark: "Tmavý",
    themeAuto: "Auto",
    selectFolder: "Vybrať priečinok…",
    systemDrive: "Systémový disk",
    freeOf: "voľných z",
    used: "obsadené",
    projectedFree: "Po vyčistení",
    startSmartScan: "Spustiť Smart Scan",
    rescan: "Skenovať znova",
    stopScan: "Zastaviť",
    scanning: "Prebieha inteligentná analýza…",
    readyToScan: "Pripravené na hĺbkové uvoľnenie miesta",
    readySubtitle:
      "ShardClear bezpečne analyzuje systémové cache, veľké súbory, podobné fotky, duplikáty, dev buildy a mapu disku.",
    reclaimableTotal: "Nájdený priestor spolu",
    smartRecommended: "Inteligentne odporúčané",
    selectSmart: "Vybrať inteligentné",
    clearSelection: "Zrušiť výber",
    cleanSelected: "Uvoľniť",
    itemsSelected: "položiek vybraných",
    moveToTrash: "Do Koša (bezpečné)",
    permanentDelete: "Natrvalo vymazať",
    trashHint: "Súbory pôjdu do Koša, odkiaľ ich vieš kedykoľvek obnoviť.",
    permanentHint: "Súbory budú okamžite odstránené bez presunu do Koša.",
    safeBadge: "Bezpečné",
    reviewBadge: "Skontrolovať",
    cautionBadge: "Opatrne",
    revealInFolder: "Ukázať v priečinku",
    noScanYetTitle: "Zatiaľ nebolo skenované",
    noScanYetDesc: "Spusti analýzu pre zobrazenie konkrétnych položiek na uvoľnenie miesta.",
    scanNow: "Skenovať teraz",
    emptyCleanTitle: "Všetko je čisté",
    emptyCleanDesc: "V tejto kategórii sa nenašli žiadne zbytočné položky.",
    allSizes: "Všetky veľkosti",
    searchPlaceholder: "Hľadať podľa názvu alebo cesty…",
    sortSizeDesc: "Najväčšie najprv",
    sortAgeDesc: "Najdlhšie nepoužívané",
    sortScoreDesc: "Smart odporúčanie",
    allCategories: "Všetko",
    catVideo: "Videá",
    catArchive: "Archívy",
    catInstaller: "Inštalátory",
    catPhoto: "Fotky",
    catAudio: "Audio",
    catDocument: "Dokumenty",
    catCode: "Kód & DB",
    catOther: "Ostatné",
    daysAgo: "pred {n} dňami",
    today: "dnes",
    photosSimilarTab: "Podobné & Duplikáty",
    photosScreenshotsTab: "Snímky obrazovky",
    photosHeavyTab: "Veľké médiá",
    bestKeep: "Najlepšia · Ponechať",
    similarity: "zhoda",
    exactDuplicate: "Presný duplikát",
    similarShot: "Podobný záber",
    compareDiffTitle: "Porovnanie záberov",
    compareBestLabel: "Odporúčané ponechať",
    compareCandidateLabel: "Kandidát na odstránenie",
    selectForClean: "Označiť na odstránenie",
    keepThisPhoto: "Ponechať fotku",
    duplicatesGroups: "skupín duplikátov",
    wastedSpace: "zbytočne obsadené",
    keepOriginal: "Originál · Ponechať",
    appsInstalled: "nainštalovaných aplikácií",
    appsCacheTotal: "Cache aplikácií spolu",
    cleanAppCache: "Vyčistiť cache",
    uninstallApp: "Odinštalovať",
    appSize: "Veľkosť",
    appCache: "Cache",
    confirmCleanTitle: "Potvrdiť uvoľnenie priestoru",
    confirmCleanDesc: "Vybrané položky ({count}) spolu uvoľnia {size} na vašom disku.",
    confirmCleanBtn: "Uvoľniť {size}",
    cancel: "Zrušiť",
    cleaningProgress: "Prebieha čistenie…",
    cleanSuccessTitle: "Priestor bol úspešne uvoľnený",
    cleanFreedLabel: "Uvoľnené miesto",
    cleanRemovedLabel: "Odstránených položiek",
    cleanTrashNote: "Položky boli bezpečne presunuté do Koša.",
    cleanErrorsNote: "Niektoré položky sú momentálne používané systémom a boli preskočené.",
    done: "Hotovo",
    settingsTitle: "Nastavenia ShardClear",
    appearanceSection: "Vzhľad (Apple Liquid Glass)",
    languageSection: "Jazyk aplikácie",
    safetySection: "Bezpečnosť a predvolené čistenie",
    exclusionsTitle: "Chránené priečinky (výnimky)",
    exclusionsDesc: "Tieto priečinky ShardClear nikdy neprehľadá ani neodstráni.",
    addExclusion: "Pridať priečinok…",
    aboutSection: "O aplikácii",
    aboutText:
      "ShardClear 2.2.0 — natívna multiplatformová aplikácia v Ruste z ekosystému NullShard s oficiálnym Apple Regular Liquid Glass dizajnom a automatickými aktualizáciami z GitHubu.",
    profileConservative: "Konzervatívny",
    profileBalanced: "Vyvážený",
    profileDeep: "Hĺbkový",
    profileHint: "Profil inteligentného predvýberu",
    trashCardTitle: "Systémový Kôš",
    trashEmptyBtn: "Vysypať Kôš",
    trashEmptyState: "Kôš je prázdny",
    trashItemsCount: "položiek v Koši",
    lifetimeFreedTitle: "Celkovo uvoľnené",
    recentHistoryTitle: "Nedávne čistenia",
    spotlightTrigger: "Rýchle príkazy…",
    spotlightPlaceholder: "Hľadať súbory, aplikácie alebo príkazy…",
    spotlightEmpty: "Žiadne zhody",
    devTitleDesc: "Znovu vygenerovateľné build priečinky (target, node_modules, .venv, .next)",
    devInactive: "Nečinný {n} dní",
    diskLensTitle: "Disk Lens — Mapa úložiska",
    diskLensDesc: "Klikni na priečinok pre hĺbkový náhľad alebo ho označ na vyčistenie",
    diskLensBack: "O úroveň vyššie",
    diskLensItems: "súborov",
    updateSectionTitle: "Aktualizácie (GitHub)",
    updateCurrentVersion: "Nainštalovaná verzia",
    updateAutoCheckLabel: "Automaticky kontrolovať pri spustení",
    updateCheckBtn: "Skontrolovať aktualizácie",
    updateChecking: "Kontrolujem GitHub Releases…",
    updateUpToDate: "Máš najnovšiu verziu",
    updateAvailableBadge: "Dostupná verzia",
    updateAvailablePill: "Aktualizácia",
    updateModalTitle: "Dostupná nová verzia ShardClear",
    updateInstallNow: "Stiahnuť a nainštalovať",
    updateOpenGithub: "Otvoriť GitHub Release",
    updateDownloading: "Sťahujem inštalátor…",
    updateNoNotes: "Nová verzia obsahuje vylepšenia a opravy chýb.",
    updateInstallHint: "Po stiahnutí sa spustí inštalátor, ktorý plynulo aktualizuje aplikáciu.",
    updateRetry: "Skúsiť znova",
    reasons: {
      reason_cache_artifact: "Dočasný alebo build cache súbor",
      reason_old_installer: "Starší inštalátor — pravdepodobne už nainštalovaný",
      reason_recent_installer: "Nedávno stiahnutý inštalátor",
      reason_old_download_archive: "Starší archív v priečinku Stiahnuté",
      reason_log_or_dump: "Diagnostický log alebo výpis chyby",
      reason_personal_work: "Osobný dokument alebo projektový súbor",
      reason_dormant_large: "Dlhodobo nepoužívaný veľký súbor (>1 GB)",
      reason_manual_review: "Odporúčame skontrolovať pred zmazaním",
    },
    stages: {
      junk: "Kontrola systémových a prehliadačových cache…",
      large_files: "Vyhľadávanie veľkých a nevyužitých súborov…",
      photos: "Vizuálna analýza podobných fotiek a snímok…",
      duplicates: "Kontrola presných duplikátov (BLAKE3)…",
      dev: "Analýza neaktívnych vývojárskych buildov…",
      apps: "Analýza nainštalovaných aplikácií a Koša…",
      done: "Analýza dokončená",
    },
  },
  en: {
    appName: "ShardClear",
    ecosystem: "by NullShard",
    versionBadge: "v2.2 Regular Liquid Glass",
    navOverview: "Smart Scan",
    navJunk: "System & Cache",
    navLargeFiles: "Large Files",
    navPhotos: "Photos & Media",
    navDuplicates: "Duplicates",
    navDev: "Dev Artifacts",
    navMap: "Disk Lens",
    navApps: "Applications",
    settings: "Settings",
    themeLight: "Light",
    themeDark: "Dark",
    themeAuto: "Auto",
    selectFolder: "Choose folder…",
    systemDrive: "System Drive",
    freeOf: "free of",
    used: "used",
    projectedFree: "After clean",
    startSmartScan: "Run Smart Scan",
    rescan: "Scan Again",
    stopScan: "Stop",
    scanning: "Running intelligent storage analysis…",
    readyToScan: "Ready to reclaim storage intelligently",
    readySubtitle:
      "ShardClear safely inspects system caches, large dormant files, similar photos, exact duplicates, dev builds, and your disk map.",
    reclaimableTotal: "Total Reclaimable",
    smartRecommended: "Smart Recommended",
    selectSmart: "Select Smart",
    clearSelection: "Clear Selection",
    cleanSelected: "Clean",
    itemsSelected: "items selected",
    moveToTrash: "Move to Trash (Safe)",
    permanentDelete: "Delete Permanently",
    trashHint: "Items are moved to your OS Trash so you can restore them anytime.",
    permanentHint: "Items are deleted immediately without using the Trash.",
    safeBadge: "Safe",
    reviewBadge: "Review",
    cautionBadge: "Caution",
    revealInFolder: "Reveal in Folder",
    noScanYetTitle: "Not scanned yet",
    noScanYetDesc: "Run a scan to inspect reclaimable files and caches in this section.",
    scanNow: "Scan Now",
    emptyCleanTitle: "Everything is spotless",
    emptyCleanDesc: "No reclaimable items were found in this category.",
    allSizes: "All sizes",
    searchPlaceholder: "Search by file name or path…",
    sortSizeDesc: "Largest first",
    sortAgeDesc: "Oldest untouched",
    sortScoreDesc: "Smart score",
    allCategories: "All",
    catVideo: "Videos",
    catArchive: "Archives",
    catInstaller: "Installers",
    catPhoto: "Photos",
    catAudio: "Audio",
    catDocument: "Documents",
    catCode: "Code & DB",
    catOther: "Other",
    daysAgo: "{n}d ago",
    today: "today",
    photosSimilarTab: "Similar & Duplicates",
    photosScreenshotsTab: "Screenshots",
    photosHeavyTab: "Heavy Media",
    bestKeep: "Best · Keep",
    similarity: "match",
    exactDuplicate: "Exact duplicate",
    similarShot: "Similar shot",
    compareDiffTitle: "Side-by-Side Comparison",
    compareBestLabel: "Recommended Keep",
    compareCandidateLabel: "Redundant Candidate",
    selectForClean: "Select to Remove",
    keepThisPhoto: "Keep Photo",
    duplicatesGroups: "duplicate groups",
    wastedSpace: "wasted space",
    keepOriginal: "Original · Keep",
    appsInstalled: "installed apps",
    appsCacheTotal: "Total app caches",
    cleanAppCache: "Clean Cache",
    uninstallApp: "Uninstall",
    appSize: "Size",
    appCache: "Cache",
    confirmCleanTitle: "Confirm Space Cleanup",
    confirmCleanDesc: "The selected items ({count}) will free {size} on your disk.",
    confirmCleanBtn: "Reclaim {size}",
    cancel: "Cancel",
    cleaningProgress: "Cleaning selected items…",
    cleanSuccessTitle: "Storage Reclaimed Successfully",
    cleanFreedLabel: "Space Freed",
    cleanRemovedLabel: "Items Removed",
    cleanTrashNote: "Items were safely moved to your Trash.",
    cleanErrorsNote: "Some locked system items could not be removed and were skipped.",
    done: "Done",
    settingsTitle: "ShardClear Settings",
    appearanceSection: "Appearance (Apple Liquid Glass)",
    languageSection: "Language",
    safetySection: "Safety & Default Cleanup",
    exclusionsTitle: "Protected Folders (Exclusions)",
    exclusionsDesc: "ShardClear will never scan or delete anything inside these folders.",
    addExclusion: "Add Folder…",
    aboutSection: "About",
    aboutText:
      "ShardClear 2.2.0 — native cross-platform Rust storage optimizer from the NullShard ecosystem with Apple Regular Liquid Glass design and automatic GitHub updates.",
    profileConservative: "Conservative",
    profileBalanced: "Balanced",
    profileDeep: "Deep",
    profileHint: "Smart selection profile",
    trashCardTitle: "System Trash",
    trashEmptyBtn: "Empty Trash",
    trashEmptyState: "Trash is empty",
    trashItemsCount: "items in Trash",
    lifetimeFreedTitle: "Lifetime Reclaimed",
    recentHistoryTitle: "Recent Cleanups",
    spotlightTrigger: "Quick commands…",
    spotlightPlaceholder: "Search files, apps, or quick actions…",
    spotlightEmpty: "No matches found",
    devTitleDesc: "Rebuildable project artifacts (target, node_modules, .venv, .next)",
    devInactive: "Inactive {n}d",
    diskLensTitle: "Disk Lens — Visual Storage Map",
    diskLensDesc: "Click any folder to drill down or select heavy items directly",
    diskLensBack: "Up one level",
    diskLensItems: "files",
    updateSectionTitle: "Updates (GitHub)",
    updateCurrentVersion: "Installed version",
    updateAutoCheckLabel: "Automatically check on startup",
    updateCheckBtn: "Check for Updates",
    updateChecking: "Checking GitHub Releases…",
    updateUpToDate: "You are up to date",
    updateAvailableBadge: "Update available",
    updateAvailablePill: "Update",
    updateModalTitle: "New ShardClear Update Available",
    updateInstallNow: "Download & Install",
    updateOpenGithub: "Open GitHub Release",
    updateDownloading: "Downloading installer…",
    updateNoNotes: "Includes performance improvements and stability fixes.",
    updateInstallHint: "Once downloaded, the installer launches to upgrade ShardClear cleanly.",
    updateRetry: "Try Again",
    reasons: {
      reason_cache_artifact: "Temporary or build cache artifact",
      reason_old_installer: "Old installer package — likely already installed",
      reason_recent_installer: "Recently downloaded installer",
      reason_old_download_archive: "Dormant archive in Downloads",
      reason_log_or_dump: "Diagnostic log or crash dump",
      reason_personal_work: "Personal document or active project file",
      reason_dormant_large: "Dormant large file (>1 GB)",
      reason_manual_review: "Review before deleting",
    },
    stages: {
      junk: "Scanning system and browser caches…",
      large_files: "Indexing large and dormant files…",
      photos: "Analyzing similar photos and screenshots…",
      duplicates: "Verifying exact duplicates (BLAKE3)…",
      dev: "Scanning dormant developer build folders…",
      apps: "Checking installed applications and Trash…",
      done: "Scan complete",
    },
  },
};
