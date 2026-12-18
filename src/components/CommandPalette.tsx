import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Sparkles,
  Sun,
  Moon,
  PieChart,
  Trash2,
  Settings,
  ArrowRight,
  File,
  RefreshCw,
} from "lucide-react";
import type { Dictionary } from "../i18n";
import type { InstalledApp, LargeFileItem, NavTab } from "../types";
import { formatBytes } from "../utils/format";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: NavTab) => void;
  onStartSmartScan: () => void;
  onToggleTheme: () => void;
  onEmptyTrash: () => void;
  onOpenSettings: () => void;
  onCheckUpdates: () => void;
  onRevealFile: (path: string) => void;
  largeFiles: LargeFileItem[] | null;
  apps: InstalledApp[] | null;
  t: Dictionary;
}

interface PaletteRow {
  id: string;
  label: string;
  sub: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onStartSmartScan,
  onToggleTheme,
  onEmptyTrash,
  onOpenSettings,
  onCheckUpdates,
  onRevealFile,
  largeFiles,
  apps,
  t,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const rows = useMemo(() => {
    const baseActions: PaletteRow[] = [
      {
        id: "act_scan",
        label: t.startSmartScan,
        sub: t.navOverview,
        icon: <Sparkles size={15} />,
        action: () => {
          onClose();
          onStartSmartScan();
        },
      },
      {
        id: "act_map",
        label: t.navMap,
        sub: t.diskLensTitle,
        icon: <PieChart size={15} />,
        action: () => {
          onClose();
          onNavigate("map");
        },
      },
      {
        id: "act_theme",
        label: `${t.themeLight} / ${t.themeDark}`,
        sub: t.appearanceSection,
        icon: (
          <>
            <Sun size={14} />
            <Moon size={14} />
          </>
        ),
        action: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: "act_trash",
        label: t.trashEmptyBtn,
        sub: t.trashCardTitle,
        icon: <Trash2 size={15} />,
        action: () => {
          onClose();
          onEmptyTrash();
        },
      },
      {
        id: "act_updates",
        label: t.updateCheckBtn,
        sub: t.updateSectionTitle,
        icon: <RefreshCw size={15} />,
        action: () => {
          onClose();
          onCheckUpdates();
        },
      },
      {
        id: "act_settings",
        label: t.settings,
        sub: t.settingsTitle,
        icon: <Settings size={15} />,
        action: () => {
          onClose();
          onOpenSettings();
        },
      },
    ];

    const q = query.trim().toLowerCase();
    const matchedActions = baseActions.filter(
      (r) =>
        q === "" ||
        r.label.toLowerCase().includes(q) ||
        r.sub.toLowerCase().includes(q)
    );

    const fileMatches: PaletteRow[] =
      q.length >= 2 && largeFiles
        ? largeFiles
            .filter((f) => f.name.toLowerCase().includes(q))
            .slice(0, 5)
            .map((f) => ({
              id: `file_${f.path}`,
              label: f.name,
              sub: `${formatBytes(f.sizeBytes, 1)} · ${f.parent}`,
              icon: <File size={15} />,
              action: () => {
                onClose();
                onRevealFile(f.path);
              },
            }))
        : [];

    const appMatches: PaletteRow[] =
      q.length >= 2 && apps
        ? apps
            .filter((a) => a.name.toLowerCase().includes(q))
            .slice(0, 4)
            .map((a) => ({
              id: `app_${a.id}`,
              label: a.name,
              sub: a.publisher || t.navApps,
              icon: <ArrowRight size={15} />,
              action: () => {
                onClose();
                onNavigate("apps");
              },
            }))
        : [];

    return [...matchedActions, ...fileMatches, ...appMatches];
  }, [query, largeFiles, apps, t, onClose, onStartSmartScan, onNavigate, onToggleTheme, onEmptyTrash, onOpenSettings, onRevealFile]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 95,
        background: "var(--modal-backdrop)",
        backdropFilter: "blur(14px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: "13vh",
        paddingInline: 20,
      }}
      onClick={onClose}
    >
      <div
        className="glass glass-text glass-modal animate-in"
        data-refract="0.8"
        data-refract-blur="14"
        style={{
          width: "100%",
          maxWidth: 560,
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "14px 18px",
            borderBottom: "1px solid var(--border-glass)",
          }}
        >
          <Search size={17} style={{ color: "var(--accent)", flexShrink: 0 }} />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.spotlightPlaceholder}
            style={{
              flex: 1,
              border: "none",
              background: "transparent",
              color: "var(--text-primary)",
              fontSize: 15,
              outline: "none",
            }}
          />
          <kbd
            style={{
              fontSize: 11,
              padding: "2px 7px",
              borderRadius: 7,
              background: "var(--glass-subtle)",
              color: "var(--text-tertiary)",
            }}
          >
            Esc
          </kbd>
        </div>

        <div
          className="scroll-area"
          style={{ maxHeight: 340, padding: 8, display: "flex", flexDirection: "column", gap: 3 }}
        >
          {rows.length === 0 ? (
            <div style={{ padding: 26, textAlign: "center", color: "var(--text-tertiary)", fontSize: 13 }}>
              {t.spotlightEmpty}
            </div>
          ) : (
            rows.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={row.action}
                style={{
                  width: "100%",
                  border: "none",
                  borderRadius: 12,
                  padding: "9px 12px",
                  background: "transparent",
                  color: "var(--text-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  cursor: "pointer",
                  textAlign: "left",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--glass-subtle-hover)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
                  <span style={{ color: "var(--accent)", display: "flex", gap: 3 }}>
                    {row.icon}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{row.label}</div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "var(--text-tertiary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {row.sub}
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} style={{ color: "var(--text-tertiary)", flexShrink: 0 }} />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
