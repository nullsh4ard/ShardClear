import {
  Sparkles,
  Trash2,
  HardDriveDownload,
  Images,
  Copy,
  Code2,
  PieChart,
  LayoutGrid,
  Settings,
  Sun,
  Moon,
  Monitor,
  ArrowUpCircle,
} from "lucide-react";
import type { Dictionary, Language, ThemeMode } from "../i18n";
import type { NavTab, UpdateCheckResult } from "../types";
import { formatBytes } from "../utils/format";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  t: Dictionary;
  themeMode: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  lang: Language;
  onLangChange: (lang: Language) => void;
  onOpenSettings: () => void;
  updateInfo: UpdateCheckResult | null;
  onOpenUpdateModal: () => void;
  badges: Partial<Record<NavTab, number>>;
  isMac: boolean;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  t,
  themeMode,
  onThemeChange,
  lang,
  onLangChange,
  onOpenSettings,
  updateInfo,
  onOpenUpdateModal,
  badges,
  isMac,
}: SidebarProps) {
  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: t.navOverview, icon: <Sparkles size={16} /> },
    { id: "junk", label: t.navJunk, icon: <Trash2 size={16} /> },
    { id: "large", label: t.navLargeFiles, icon: <HardDriveDownload size={16} /> },
    { id: "photos", label: t.navPhotos, icon: <Images size={16} /> },
    { id: "duplicates", label: t.navDuplicates, icon: <Copy size={16} /> },
    { id: "dev", label: t.navDev, icon: <Code2 size={16} /> },
    { id: "map", label: t.navMap, icon: <PieChart size={16} /> },
    { id: "apps", label: t.navApps, icon: <LayoutGrid size={16} /> },
  ];

  return (
    <aside
      className="sidebar glass glass-text"
      data-refract="0.85"
      data-refract-bezel="14"
      data-refract-blur="14"
      style={{
        padding: isMac ? "42px 10px 12px" : "14px 10px 12px",
      }}
    >
      <div>
        {/* Brand Header */}
        <div
          data-tauri-drag-region
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "4px 10px 14px",
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--surface)",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 2.5L4.5 12L12 21.5L11.4 12L12 2.5Z" fill="#0071E3" />
              <path d="M12 2.5L19.5 12L12 21.5L11.4 12L12 2.5Z" fill="#4DA3FF" />
              <path
                d="M14.2 6.5L19.8 14L14 19.5L10.3 13.8L14.2 6.5Z"
                fill="rgba(255,255,255,0.62)"
                stroke="rgba(255,255,255,0.92)"
                strokeWidth="0.9"
              />
            </svg>
          </div>
          <div data-tauri-drag-region>
            <div
              style={{
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                lineHeight: 1.15,
                color: "var(--label)",
              }}
            >
              {t.appName}
            </div>
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 500,
                color: "var(--label-2)",
              }}
            >
              {t.ecosystem} · 2.2
            </div>
          </div>
        </div>

        {/* Sentence-case Apple section header */}
        <div className="section-title">Storage & Cleanup</div>

        {/* Navigation Links (official .side-row pattern: tint icons, filled pill active) */}
        <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const badgeBytes = badges[item.id];
            return (
              <button
                key={item.id}
                type="button"
                className="side-row"
                aria-current={active ? "page" : undefined}
                onClick={() => onSelectTab(item.id)}
              >
                {item.icon}
                <span style={{ flex: 1 }}>{item.label}</span>
                {typeof badgeBytes === "number" && badgeBytes > 0 && (
                  <span
                    className="tnum"
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: active ? "inherit" : "var(--label-2)",
                      opacity: active ? 0.9 : 1,
                    }}
                  >
                    {formatBytes(badgeBytes, 1)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "0 2px" }}>
        {updateInfo?.updateAvailable && (
          <button
            type="button"
            onClick={onOpenUpdateModal}
            style={{
              width: "100%",
              border: 0,
              borderRadius: 12,
              padding: "8px 11px",
              background: "var(--tint)",
              color: "var(--on-tint)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <ArrowUpCircle size={15} />
              <span>{t.updateAvailablePill}</span>
            </span>
            <span className="tnum">v{updateInfo.latestVersion}</span>
          </button>
        )}

        <div className="segmented-track" style={{ width: "100%", justifyContent: "space-between" }}>
          <button
            type="button"
            className={`segmented-item ${themeMode === "light" ? "active" : ""}`}
            style={{ flex: 1, justifyContent: "center", padding: "5px 6px" }}
            onClick={() => onThemeChange("light")}
            title={t.themeLight}
          >
            <Sun size={13} />
            <span>{t.themeLight}</span>
          </button>
          <button
            type="button"
            className={`segmented-item ${themeMode === "dark" ? "active" : ""}`}
            style={{ flex: 1, justifyContent: "center", padding: "5px 6px" }}
            onClick={() => onThemeChange("dark")}
            title={t.themeDark}
          >
            <Moon size={13} />
            <span>{t.themeDark}</span>
          </button>
          <button
            type="button"
            className={`segmented-item ${themeMode === "auto" ? "active" : ""}`}
            style={{ flex: 1, justifyContent: "center", padding: "5px 6px" }}
            onClick={() => onThemeChange("auto")}
            title={t.themeAuto}
          >
            <Monitor size={13} />
            <span>{t.themeAuto}</span>
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div className="segmented-track" style={{ flexShrink: 0 }}>
            <button
              type="button"
              className={`segmented-item ${lang === "sk" ? "active" : ""}`}
              onClick={() => onLangChange("sk")}
            >
              SK
            </button>
            <button
              type="button"
              className={`segmented-item ${lang === "en" ? "active" : ""}`}
              onClick={() => onLangChange("en")}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            className="btn-glass"
            style={{ flex: 1, height: 30, padding: "0 10px" }}
            onClick={onOpenSettings}
          >
            <Settings size={14} />
            <span>{t.settings}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
