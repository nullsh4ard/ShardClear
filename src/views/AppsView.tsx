import { useMemo, useState } from "react";
import { LayoutGrid, RefreshCw, Search, Sparkles, Trash2 } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { InstalledApp } from "../types";
import { formatBytes } from "../utils/format";

interface AppsViewProps {
  apps: InstalledApp[] | null;
  isScanning: boolean;
  onRescan: () => void;
  onCleanCache: (paths: string[]) => void;
  onUninstall: (app: InstalledApp) => void;
  t: Dictionary;
}

export function AppsView({
  apps,
  isScanning,
  onRescan,
  onCleanCache,
  onUninstall,
  t,
}: AppsViewProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"size" | "cache" | "name">("size");

  const filtered = useMemo(() => {
    if (!apps) return [];
    const q = search.trim().toLowerCase();
    return apps
      .filter(
        (a) =>
          q === "" ||
          a.name.toLowerCase().includes(q) ||
          a.publisher.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === "cache") return b.cacheSizeBytes - a.cacheSizeBytes;
        if (sortBy === "name") return a.name.localeCompare(b.name);
        return b.estimatedSizeBytes - a.estimatedSizeBytes;
      });
  }, [apps, search, sortBy]);

  if (apps === null) {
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

  const totalCache = apps.reduce((acc, a) => acc + a.cacheSizeBytes, 0);

  return (
    <div className="animate-in" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div
        className="glass-panel"
        style={{
          padding: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 220 }}>
          <div style={{ position: "relative", flex: 1 }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: 11,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-tertiary)",
              }}
            />
            <input
              type="text"
              className="glass-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              style={{ width: "100%", paddingLeft: 33 }}
            />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="badge badge-neutral tabular-nums">
            {apps.length} {t.appsInstalled}
          </span>
          {totalCache > 0 && (
            <span className="badge badge-safe tabular-nums">
              {t.appsCacheTotal}: {formatBytes(totalCache, 1)}
            </span>
          )}
          <select
            className="glass-input"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "size" | "cache" | "name")}
            style={{ cursor: "pointer" }}
          >
            <option value="size">{t.appSize}</option>
            <option value="cache">{t.appCache}</option>
            <option value="name">A–Z</option>
          </select>
          <button type="button" className="btn-glass" onClick={onRescan} disabled={isScanning}>
            <RefreshCw size={14} />
            <span>{t.rescan}</span>
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: 6, display: "flex", flexDirection: "column" }}>
        {filtered.map((app) => (
          <div
            key={app.id}
            className="list-row-sep"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "10px 12px",
              borderRadius: 12,
              background: "transparent",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0, flex: 1 }}>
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
                <LayoutGrid size={16} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {app.name}
                  {app.version ? (
                    <span style={{ fontWeight: 450, color: "var(--text-tertiary)", marginLeft: 6, fontSize: 12 }}>
                      v{app.version}
                    </span>
                  ) : null}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                  {app.publisher || "Unknown publisher"}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
              {app.cacheSizeBytes > 0 && (
                <button
                  type="button"
                  className="btn-glass tabular-nums"
                  style={{ padding: "5px 11px", fontSize: 12 }}
                  onClick={() => onCleanCache(app.cachePaths)}
                >
                  {t.cleanAppCache} ({formatBytes(app.cacheSizeBytes, 1)})
                </button>
              )}

              <span
                className="tabular-nums"
                style={{ fontSize: 13, fontWeight: 650, minWidth: 68, textAlign: "right" }}
              >
                {app.estimatedSizeBytes > 0 ? formatBytes(app.estimatedSizeBytes, 1) : "—"}
              </span>

              {(app.uninstallCommand || app.platform === "macos") && (
                <button
                  type="button"
                  className="btn-danger-soft"
                  style={{ padding: "5px 11px", fontSize: 12 }}
                  onClick={() => onUninstall(app)}
                >
                  <Trash2 size={12} />
                  <span>{t.uninstallApp}</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
