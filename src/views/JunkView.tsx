import { useState } from "react";
import { ChevronDown, ChevronRight, FolderOpen, RefreshCw, Wand2, Sparkles } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { JunkCategory } from "../types";
import { formatBytes, formatShortPath } from "../utils/format";

interface JunkViewProps {
  categories: JunkCategory[] | null;
  isScanning: boolean;
  selectedPaths: Set<string>;
  onTogglePath: (path: string) => void;
  onToggleCategory: (category: JunkCategory) => void;
  onSelectSmart: () => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  t: Dictionary;
}

export function JunkView({
  categories,
  isScanning,
  selectedPaths,
  onTogglePath,
  onToggleCategory,
  onSelectSmart,
  onRescan,
  onReveal,
  t,
}: JunkViewProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  if (categories === null) {
    return (
      <div className="glass-panel animate-in" style={{ padding: 42, textAlign: "center" }}>
        <Sparkles size={32} style={{ color: "var(--accent)", marginBottom: 12 }} />
        <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>{t.noScanYetTitle}</h3>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--text-secondary)" }}>
          {t.noScanYetDesc}
        </p>
        <button type="button" className="btn-primary" onClick={onRescan} disabled={isScanning}>
          <RefreshCw size={14} />
          <span>{t.scanNow}</span>
        </button>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="glass-panel animate-in" style={{ padding: 42, textAlign: "center" }}>
        <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>{t.emptyCleanTitle}</h3>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--text-secondary)" }}>
          {t.emptyCleanDesc}
        </p>
        <button type="button" className="btn-glass" onClick={onRescan} disabled={isScanning}>
          <RefreshCw size={14} />
          <span>{t.rescan}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="animate-in" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn-glass" onClick={onSelectSmart}>
            <Wand2 size={14} />
            <span>{t.selectSmart}</span>
          </button>
          <button type="button" className="btn-glass" onClick={onRescan} disabled={isScanning}>
            <RefreshCw size={14} />
            <span>{t.rescan}</span>
          </button>
        </div>
      </div>

      {categories.map((cat) => {
        const isOpen = expanded[cat.id] ?? cat.risk === "safe";
        const allChecked =
          cat.items.length > 0 && cat.items.every((item) => selectedPaths.has(item.path));

        const badgeClass =
          cat.risk === "safe"
            ? "badge badge-safe"
            : cat.risk === "review"
            ? "badge badge-review"
            : "badge badge-caution";
        const badgeLabel =
          cat.risk === "safe"
            ? t.safeBadge
            : cat.risk === "review"
            ? t.reviewBadge
            : t.cautionBadge;

        return (
          <div key={cat.id} className="glass-panel" style={{ overflow: "hidden" }}>
            <div
              style={{
                padding: "14px 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                <input
                  type="checkbox"
                  className="glass-checkbox"
                  checked={allChecked}
                  onChange={() => onToggleCategory(cat)}
                />
                <button
                  type="button"
                  onClick={() => setExpanded((p) => ({ ...p, [cat.id]: !isOpen }))}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "var(--text-primary)",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    textAlign: "left",
                    padding: 0,
                  }}
                >
                  {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 650 }}>{cat.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {cat.description}
                    </div>
                  </div>
                </button>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                <span className={badgeClass}>{badgeLabel}</span>
                <span className="tabular-nums" style={{ fontSize: 15, fontWeight: 700 }}>
                  {formatBytes(cat.totalBytes, 1)}
                </span>
              </div>
            </div>

            {isOpen && (
              <div
                style={{
                  borderTop: "1px solid var(--border-glass)",
                  padding: "6px 14px 12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                {cat.items.map((item) => {
                  const checked = selectedPaths.has(item.path);
                  return (
                    <div
                      key={item.path}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        padding: "7px 10px",
                        borderRadius: 11,
                        background: checked ? "var(--accent-soft)" : "transparent",
                        transition: "background 0.14s ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <input
                          type="checkbox"
                          className="glass-checkbox"
                          checked={checked}
                          onChange={() => onTogglePath(item.path)}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 550 }}>{item.name}</div>
                          <div
                            style={{
                              fontSize: 11.5,
                              color: "var(--text-tertiary)",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {formatShortPath(item.path, 70)}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => onReveal(item.path)}
                          title={t.revealInFolder}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "var(--text-tertiary)",
                            cursor: "pointer",
                            padding: 4,
                          }}
                        >
                          <FolderOpen size={14} />
                        </button>
                        <span
                          className="tabular-nums"
                          style={{ fontSize: 13, fontWeight: 600, minWidth: 70, textAlign: "right" }}
                        >
                          {formatBytes(item.sizeBytes, 1)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
