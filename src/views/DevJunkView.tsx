import { Code2, FolderOpen, RefreshCw, Sparkles, Wand2 } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { DevProjectArtifact } from "../types";
import { formatBytes, formatShortPath } from "../utils/format";

interface DevJunkViewProps {
  artifacts: DevProjectArtifact[] | null;
  isScanning: boolean;
  selectedPaths: Set<string>;
  onTogglePath: (path: string) => void;
  onSelectSmart: () => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  t: Dictionary;
}

export function DevJunkView({
  artifacts,
  isScanning,
  selectedPaths,
  onTogglePath,
  onSelectSmart,
  onRescan,
  onReveal,
  t,
}: DevJunkViewProps) {
  if (artifacts === null) {
    return (
      <div className="glass-panel animate-in" style={{ padding: 42, textAlign: "center" }}>
        <Sparkles size={32} style={{ color: "var(--accent)", marginBottom: 12 }} />
        <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>{t.noScanYetTitle}</h3>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--text-secondary)" }}>
          {t.devTitleDesc}
        </p>
        <button type="button" className="btn-primary" onClick={onRescan} disabled={isScanning}>
          <RefreshCw size={14} />
          <span>{t.scanNow}</span>
        </button>
      </div>
    );
  }

  if (artifacts.length === 0) {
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

  const totalBytes = artifacts.reduce((s, a) => s + a.sizeBytes, 0);

  return (
    <div className="animate-in" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="badge badge-accent tabular-nums">
            {artifacts.length} · {formatBytes(totalBytes, 1)}
          </span>
          <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{t.devTitleDesc}</span>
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

      <div className="glass-panel" style={{ padding: 6, display: "flex", flexDirection: "column" }}>
        {artifacts.map((art) => {
          const checked = selectedPaths.has(art.artifactPath);
          return (
            <div
              key={art.id}
              className="list-row-sep"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "10px 12px",
                borderRadius: 12,
                background: checked ? "var(--accent-soft)" : "transparent",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0, flex: 1 }}>
                <input
                  type="checkbox"
                  className="glass-checkbox"
                  checked={checked}
                  onChange={() => onTogglePath(art.artifactPath)}
                />
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: "var(--glass-subtle)",
                    color: "var(--accent)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Code2 size={16} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 620 }}>{art.projectName}</span>
                    <span className="badge badge-neutral">{art.artifactKind}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-tertiary)", marginTop: 2 }}>
                    {formatShortPath(art.artifactPath, 68)}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                <span className={art.inactiveDays >= 30 ? "badge badge-safe" : "badge badge-review"}>
                  {t.devInactive.replace("{n}", String(art.inactiveDays))}
                </span>

                <button
                  type="button"
                  onClick={() => onReveal(art.artifactPath)}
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

                <span className="tabular-nums" style={{ fontSize: 13.5, fontWeight: 700, minWidth: 74, textAlign: "right" }}>
                  {formatBytes(art.sizeBytes, 1)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
