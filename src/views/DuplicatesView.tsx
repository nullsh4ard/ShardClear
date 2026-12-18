import { Copy, FolderOpen, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { DuplicateScanResult } from "../types";
import { formatBytes, formatShortPath } from "../utils/format";

interface DuplicatesViewProps {
  duplicates: DuplicateScanResult | null;
  isScanning: boolean;
  selectedPaths: Set<string>;
  onTogglePath: (path: string) => void;
  onSelectSmart: () => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  t: Dictionary;
}

export function DuplicatesView({
  duplicates,
  isScanning,
  selectedPaths,
  onTogglePath,
  onSelectSmart,
  onRescan,
  onReveal,
  t,
}: DuplicatesViewProps) {
  if (duplicates === null) {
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

  if (duplicates.groups.length === 0) {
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
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="badge badge-accent tabular-nums">
            {duplicates.totalGroups} {t.duplicatesGroups}
          </span>
          <span className="tabular-nums" style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            {formatBytes(duplicates.totalWastedBytes, 1)} {t.wastedSpace}
          </span>
        </div>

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

      {duplicates.groups.map((group) => (
        <div key={group.hash} className="glass-panel" style={{ padding: 14 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Copy size={14} style={{ color: "var(--accent)" }} />
              <span className="tabular-nums" style={{ fontSize: 13, fontWeight: 650 }}>
                {formatBytes(group.sizeBytes, 1)} × {group.items.length}
              </span>
              <span style={{ fontSize: 11, color: "var(--text-tertiary)", fontFamily: "monospace" }}>
                #{group.hash.slice(0, 10)}
              </span>
            </div>
            <span className="tabular-nums" style={{ fontSize: 12.5, fontWeight: 650, color: "var(--review)" }}>
              -{formatBytes(group.wastedBytes, 1)}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {group.items.map((item) => {
              const checked = selectedPaths.has(item.path);
              return (
                <div
                  key={item.path}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    padding: "7px 10px",
                    borderRadius: 10,
                    background: checked ? "var(--accent-soft)" : "var(--glass-subtle)",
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
                      <div style={{ fontSize: 11.5, color: "var(--text-tertiary)" }}>
                        {formatShortPath(item.parent, 70)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                    {item.keepRecommended && (
                      <span className="badge badge-safe">{t.keepOriginal}</span>
                    )}
                    <button
                      type="button"
                      onClick={() => onReveal(item.path)}
                      title={t.revealInFolder}
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "var(--text-tertiary)",
                        cursor: "pointer",
                      }}
                    >
                      <FolderOpen size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
