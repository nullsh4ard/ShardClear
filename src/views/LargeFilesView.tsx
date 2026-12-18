import { useMemo, useState } from "react";
import {
  FileArchive,
  FileCode2,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Music,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  Wand2,
  File,
} from "lucide-react";
import type { Dictionary } from "../i18n";
import type { FileCategory, LargeFileItem } from "../types";
import { formatBytes, formatShortPath } from "../utils/format";

interface LargeFilesViewProps {
  files: LargeFileItem[] | null;
  isScanning: boolean;
  selectedPaths: Set<string>;
  onTogglePath: (path: string) => void;
  onSelectSmart: () => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  t: Dictionary;
}

const SIZE_FILTERS_MB = [25, 50, 100, 500, 1024];

export function LargeFilesView({
  files,
  isScanning,
  selectedPaths,
  onTogglePath,
  onSelectSmart,
  onRescan,
  onReveal,
  t,
}: LargeFilesViewProps) {
  const [minMb, setMinMb] = useState<number>(25);
  const [category, setCategory] = useState<"all" | FileCategory>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"size" | "age" | "score">("size");

  const filtered = useMemo(() => {
    if (!files) return [];
    const minBytes = minMb * 1024 * 1024;
    const q = search.trim().toLowerCase();

    return files
      .filter((f) => f.sizeBytes >= minBytes)
      .filter((f) => category === "all" || f.category === category)
      .filter(
        (f) =>
          q === "" ||
          f.name.toLowerCase().includes(q) ||
          f.parent.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (sortBy === "age") return b.modifiedDaysAgo - a.modifiedDaysAgo;
        if (sortBy === "score") return b.smartScore - a.smartScore;
        return b.sizeBytes - a.sizeBytes;
      });
  }, [files, minMb, category, search, sortBy]);

  if (files === null) {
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

  const catLabels: { id: "all" | FileCategory; label: string }[] = [
    { id: "all", label: t.allCategories },
    { id: "installer", label: t.catInstaller },
    { id: "archive", label: t.catArchive },
    { id: "video", label: t.catVideo },
    { id: "photo", label: t.catPhoto },
    { id: "document", label: t.catDocument },
    { id: "code", label: t.catCode },
    { id: "other", label: t.catOther },
  ];

  return (
    <div className="animate-in" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Filter Toolbar */}
      <div
        className="glass-panel"
        style={{
          padding: 14,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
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

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <select
              className="glass-input"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "size" | "age" | "score")}
              style={{ cursor: "pointer" }}
            >
              <option value="size">{t.sortSizeDesc}</option>
              <option value="age">{t.sortAgeDesc}</option>
              <option value="score">{t.sortScoreDesc}</option>
            </select>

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

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <div className="segmented-track" style={{ flexWrap: "wrap" }}>
            {catLabels.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`segmented-item ${category === c.id ? "active" : ""}`}
                onClick={() => setCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="segmented-track">
            {SIZE_FILTERS_MB.map((sz) => (
              <button
                key={sz}
                type="button"
                className={`segmented-item tabular-nums ${minMb === sz ? "active" : ""}`}
                onClick={() => setMinMb(sz)}
              >
                {sz >= 1024 ? "1 GB+" : `${sz} MB+`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* File List */}
      {filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: 36, textAlign: "center" }}>
          <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>{t.emptyCleanTitle}</h3>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
            {t.emptyCleanDesc}
          </p>
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: 8, display: "flex", flexDirection: "column", gap: 4 }}>
          {filtered.map((item) => {
            const checked = selectedPaths.has(item.path);
            const reason = t.reasons[item.smartReasonKey] ?? item.smartReasonDetail;
            const riskClass =
              item.risk === "safe"
                ? "badge badge-safe"
                : item.risk === "review"
                ? "badge badge-review"
                : "badge badge-caution";

            return (
              <div
                key={item.path}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "10px 12px",
                  borderRadius: 13,
                  background: checked ? "var(--accent-soft)" : "transparent",
                  transition: "background 0.14s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0, flex: 1 }}>
                  <input
                    type="checkbox"
                    className="glass-checkbox"
                    checked={checked}
                    onChange={() => onTogglePath(item.path)}
                  />
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      background: "var(--glass-subtle)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--accent)",
                      flexShrink: 0,
                    }}
                  >
                    <CategoryIcon category={item.category} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.name}
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "var(--text-tertiary)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {formatShortPath(item.parent, 64)} ·{" "}
                      {item.modifiedDaysAgo === 0
                        ? t.today
                        : t.daysAgo.replace("{n}", String(item.modifiedDaysAgo))}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                  <span className={riskClass} title={item.smartReasonDetail}>
                    {reason}
                  </span>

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
                    style={{ fontSize: 13.5, fontWeight: 700, minWidth: 78, textAlign: "right" }}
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
}

function CategoryIcon({ category }: { category: FileCategory }) {
  switch (category) {
    case "video":
      return <Film size={16} />;
    case "archive":
      return <FileArchive size={16} />;
    case "installer":
      return <Package size={16} />;
    case "photo":
      return <ImageIcon size={16} />;
    case "audio":
      return <Music size={16} />;
    case "document":
      return <FileText size={16} />;
    case "code":
      return <FileCode2 size={16} />;
    default:
      return <File size={16} />;
  }
}
