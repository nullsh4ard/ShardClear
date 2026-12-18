import {
  Sparkles,
  Trash2,
  HardDriveDownload,
  Images,
  Copy,
  LayoutGrid,
  Settings,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import type { Dictionary, Language, ThemeMode } from "../i18n";
import type { NavTab } from "../types";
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
  badges,
  isMac,
}: SidebarProps) {
  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: t.navOverview, icon: <Sparkles size={16} /> },
    { id: "junk", label: t.navJunk, icon: <Trash2 size={16} /> },
    { id: "large", label: t.navLargeFiles, icon: <HardDriveDownload size={16} /> },
    { id: "photos", label: t.navPhotos, icon: <Images size={16} /> },
    { id: "duplicates", label: t.navDuplicates, icon: <Copy size={16} /> },
    { id: "apps", label: t.navApps, icon: <LayoutGrid size={16} /> },
  ];

  return (
    <aside
      className="glass-sidebar"
      style={{
        width: 248,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: isMac ? "44px 14px 16px" : "18px 14px 16px",
        zIndex: 2,
      }}
    >
      <div>
        {/* Brand Header */}
        <div
          data-tauri-drag-region
          style={{
            display: "flex",
            alignItems: "center",
            gap: 11,
            padding: "6px 10px 18px",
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
              background: "linear-gradient(145deg, rgba(255,255,255,0.92), rgba(226,238,255,0.72))",
              border: "1px solid rgba(15, 23, 42, 0.08)",
              boxShadow: "0 4px 14px -4px rgba(0, 113, 227, 0.25)",
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2.5L4.5 12L12 21.5L11.4 12L12 2.5Z"
                fill="#0A5ECC"
              />
              <path
                d="M12 2.5L19.5 12L12 21.5L11.4 12L12 2.5Z"
                fill="#399EFD"
              />
              <path
                d="M14.2 6.5L19.8 14L14 19.5L10.3 13.8L14.2 6.5Z"
                fill="rgba(255,255,255,0.55)"
                stroke="rgba(255,255,255,0.9)"
                strokeWidth="0.9"
              />
            </svg>
          </div>
          <div data-tauri-drag-region>
            <div
              style={{
                fontSize: 15.5,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                lineHeight: 1.15,
              }}
            >
              {t.appName}
            </div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: "var(--text-tertiary)",
                letterSpacing: "0.01em",
              }}
            >
              {t.ecosystem}
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const badgeBytes = badges[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                style={{
                  width: "100%",
                  border: active ? "1px solid var(--border-glass)" : "1px solid transparent",
                  borderRadius: 13,
                  padding: "9px 11px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  cursor: "pointer",
                  background: active ? "var(--glass-elevated)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  boxShadow: active
                    ? "inset 0 1px 0 var(--specular-top), 0 4px 14px -6px rgba(15,23,42,0.14)"
                    : "none",
                  fontSize: 13.5,
                  fontWeight: active ? 600 : 500,
                  transition: "all 0.16s ease",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ color: active ? "var(--accent)" : "var(--text-tertiary)", display: "flex" }}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {typeof badgeBytes === "number" && badgeBytes > 0 && (
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      padding: "2px 7px",
                      borderRadius: 999,
                      background: active ? "var(--accent-soft)" : "var(--glass-subtle)",
                      color: active ? "var(--accent)" : "var(--text-secondary)",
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
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {/* Theme Segmented Pill */}
        <div className="segmented-track" style={{ width: "100%", justifyContent: "space-between" }}>
          <button
            type="button"
            className={`segmented-item ${themeMode === "light" ? "active" : ""}`}
            style={{ flex: 1, justifyContent: "center" }}
            onClick={() => onThemeChange("light")}
            title={t.themeLight}
          >
            <Sun size={13} />
            <span>{t.themeLight}</span>
          </button>
          <button
            type="button"
            className={`segmented-item ${themeMode === "dark" ? "active" : ""}`}
            style={{ flex: 1, justifyContent: "center" }}
            onClick={() => onThemeChange("dark")}
            title={t.themeDark}
          >
            <Moon size={13} />
            <span>{t.themeDark}</span>
          </button>
          <button
            type="button"
            className={`segmented-item ${themeMode === "auto" ? "active" : ""}`}
            style={{ flex: 1, justifyContent: "center" }}
            onClick={() => onThemeChange("auto")}
            title={t.themeAuto}
          >
            <Monitor size={13} />
            <span>{t.themeAuto}</span>
          </button>
        </div>

        {/* Language + Settings Row */}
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
            style={{ flex: 1, padding: "6px 10px" }}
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
