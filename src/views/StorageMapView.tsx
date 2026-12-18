import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, File, Folder, FolderOpen, PieChart, RefreshCw } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { StorageNode } from "../types";
import { formatBytes } from "../utils/format";

interface StorageMapViewProps {
  rootNode: StorageNode | null;
  isScanning: boolean;
  selectedPaths: Set<string>;
  onTogglePath: (path: string) => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  t: Dictionary;
}

const TILE_ACCENTS = [
  "rgba(0, 113, 227, 0.13)",
  "rgba(52, 199, 89, 0.14)",
  "rgba(255, 149, 0, 0.14)",
  "rgba(90, 200, 250, 0.16)",
  "rgba(142, 142, 147, 0.14)",
];

export function StorageMapView({
  rootNode,
  isScanning,
  selectedPaths,
  onTogglePath,
  onRescan,
  onReveal,
  t,
}: StorageMapViewProps) {
  const [trail, setTrail] = useState<StorageNode[]>([]);

  useEffect(() => {
    if (rootNode) {
      setTrail([rootNode]);
    }
  }, [rootNode]);

  if (!rootNode) {
    return (
      <div className="glass-panel animate-in" style={{ padding: 44, textAlign: "center" }}>
        <PieChart size={34} style={{ color: "var(--tint)", marginBottom: 12 }} />
        <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>{t.diskLensTitle}</h3>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--label-2)" }}>
          {t.diskLensDesc}
        </p>
        <button type="button" className="btn-primary" onClick={onRescan} disabled={isScanning}>
          <RefreshCw size={14} />
          <span>{t.scanNow}</span>
        </button>
      </div>
    );
  }

  const current = trail[trail.length - 1] ?? rootNode;
  const total = Math.max(1, current.sizeBytes);
  const children = current.children;

  const canDrill = (node: StorageNode) => node.isDir && node.children.length > 0;

  return (
    <div className="animate-in" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Breadcrumb & Rescan Bar */}
      <div
        className="glass-panel"
        style={{
          padding: "11px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {trail.length > 1 && (
            <button
              type="button"
              className="btn-glass"
              style={{ height: 30, padding: "0 10px" }}
              onClick={() => setTrail((prev) => prev.slice(0, -1))}
            >
              <ArrowLeft size={13} />
              <span>{t.diskLensBack}</span>
            </button>
          )}
          {trail.map((node, idx) => (
            <span key={node.path + idx} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              {idx > 0 && <ChevronRight size={13} style={{ color: "var(--label-3)" }} />}
              <button
                type="button"
                onClick={() => setTrail(trail.slice(0, idx + 1))}
                style={{
                  border: 0,
                  background: idx === trail.length - 1 ? "var(--tint-soft)" : "transparent",
                  color: idx === trail.length - 1 ? "var(--tint)" : "var(--label-2)",
                  fontWeight: idx === trail.length - 1 ? 600 : 500,
                  fontSize: 12.5,
                  padding: "4px 10px",
                  borderRadius: 999,
                  cursor: "pointer",
                }}
              >
                {node.name}
              </button>
            </span>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="tnum" style={{ fontSize: 14, fontWeight: 700 }}>
            {formatBytes(current.sizeBytes, 1)}
          </span>
          <button type="button" className="btn-glass" onClick={onRescan} disabled={isScanning}>
            <RefreshCw size={14} />
            <span>{t.rescan}</span>
          </button>
        </div>
      </div>

      {/* Proportional Opaque Treemap Tiles */}
      <div
        className="glass-panel"
        style={{
          padding: 14,
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        {children.slice(0, 10).map((node, idx) => {
          const share = Math.max(8, Math.round((node.sizeBytes / total) * 100));
          const tint = TILE_ACCENTS[idx % TILE_ACCENTS.length];
          const drillable = canDrill(node);

          return (
            <button
              key={node.path + node.name + idx}
              type="button"
              onClick={() => {
                if (drillable) setTrail((prev) => [...prev, node]);
                else onReveal(node.path);
              }}
              style={{
                flex: `${share} 1 ${share > 22 ? "240px" : "155px"}`,
                minHeight: 96,
                borderRadius: 14,
                border: 0,
                background: tint,
                padding: 14,
                textAlign: "left",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                color: "var(--label)",
                transition: "transform var(--dur-fast) var(--ease-out)",
              }}
              onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.98)")}
              onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13.5, fontWeight: 600, minWidth: 0 }}>
                  {node.isDir ? <Folder size={15} /> : <File size={15} />}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {node.name}
                  </span>
                </span>
                <span className="tnum" style={{ fontSize: 11.5, color: "var(--label-2)" }}>
                  {((node.sizeBytes / total) * 100).toFixed(1)}%
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: 10 }}>
                <span className="tnum" style={{ fontSize: 18, fontWeight: 700 }}>
                  {formatBytes(node.sizeBytes, 1)}
                </span>
                <span className="tnum" style={{ fontSize: 11.5, color: "var(--label-2)" }}>
                  {node.fileCount.toLocaleString()} {t.diskLensItems}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Inset Grouped Ranked List with 0.5px Hairlines */}
      <div className="glass-panel" style={{ padding: 6, display: "flex", flexDirection: "column" }}>
        {children.map((node, idx) => {
          const sharePct = (node.sizeBytes / total) * 100;
          const isSynthetic = node.name.startsWith("Other (");
          const checked = !isSynthetic && selectedPaths.has(node.path);
          const drillable = canDrill(node);

          return (
            <div
              key={node.path + node.name + idx}
              className="list-row-sep"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "10px 12px",
                borderRadius: 12,
                background: checked ? "var(--tint-soft)" : "transparent",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
                {!isSynthetic ? (
                  <input
                    type="checkbox"
                    className="glass-checkbox"
                    checked={checked}
                    onChange={() => onTogglePath(node.path)}
                  />
                ) : (
                  <span style={{ width: 18 }} />
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (drillable) setTrail((prev) => [...prev, node]);
                  }}
                  style={{
                    border: 0,
                    background: "transparent",
                    color: "var(--label)",
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                    cursor: drillable ? "pointer" : "default",
                    textAlign: "left",
                    minWidth: 0,
                    flex: 1,
                    padding: 0,
                  }}
                >
                  <span style={{ color: "var(--tint)", display: "flex", flexShrink: 0 }}>
                    {node.isDir ? <Folder size={16} /> : <File size={16} />}
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{node.name}</div>
                    <div
                      style={{
                        height: 4,
                        maxWidth: 260,
                        borderRadius: 999,
                        background: "var(--fill)",
                        overflow: "hidden",
                        marginTop: 4,
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${Math.min(100, Math.max(2, sharePct))}%`,
                          background: "var(--tint)",
                        }}
                      />
                    </div>
                  </div>
                </button>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                {!isSynthetic && (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onReveal(node.path)}
                    title={t.revealInFolder}
                  >
                    <FolderOpen size={14} />
                  </button>
                )}
                <span className="tnum" style={{ fontSize: 12, color: "var(--label-3)", width: 46, textAlign: "right" }}>
                  {sharePct.toFixed(1)}%
                </span>
                <span className="tnum" style={{ fontSize: 13.5, fontWeight: 700, minWidth: 74, textAlign: "right" }}>
                  {formatBytes(node.sizeBytes, 1)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
