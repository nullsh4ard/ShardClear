import {
  Sparkles,
  Square,
  Trash2,
  HardDriveDownload,
  Images,
  Copy,
  ArrowRight,
  Wand2,
} from "lucide-react";
import type { Dictionary } from "../i18n";
import type {
  DriveInfo,
  NavTab,
  ScanProgressEvent,
  SmartScanSummary,
} from "../types";
import { formatBytes, formatShortPath } from "../utils/format";

interface OverviewViewProps {
  activeDrive?: DriveInfo;
  selectedTarget: string;
  isScanning: boolean;
  progress: ScanProgressEvent | null;
  summary: SmartScanSummary | null;
  onStartScan: () => void;
  onStopScan: () => void;
  onSelectSmart: () => void;
  onNavigate: (tab: NavTab) => void;
  t: Dictionary;
}

export function OverviewView({
  activeDrive,
  selectedTarget,
  isScanning,
  progress,
  summary,
  onStartScan,
  onStopScan,
  onSelectSmart,
  onNavigate,
  t,
}: OverviewViewProps) {
  const pct = isScanning
    ? progress?.percent ?? 12
    : activeDrive
    ? activeDrive.usagePercent
    : 0;

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const junkTotal =
    summary?.junkCategories.reduce((acc, c) => acc + c.totalBytes, 0) ?? 0;
  const largeSmart =
    summary?.largeFiles
      .filter((f) => f.smartSelected)
      .reduce((acc, f) => acc + f.sizeBytes, 0) ?? 0;
  const photosSmart = summary?.photos.smartSelectedBytes ?? 0;
  const dupWasted = summary?.duplicates.totalWastedBytes ?? 0;

  const stageText =
    progress && t.stages[progress.stage]
      ? t.stages[progress.stage]
      : t.scanning;

  return (
    <div className="animate-in" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Hero Liquid Glass Card */}
      <div
        className="glass-panel"
        style={{
          padding: "28px 30px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 32,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28, flex: 1, minWidth: 300 }}>
          {/* Radial Liquid Glass Gauge */}
          <div style={{ position: "relative", width: 196, height: 196, flexShrink: 0 }}>
            <svg width="196" height="196" viewBox="0 0 196 196">
              <defs>
                <linearGradient id="glassGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0A84FF" />
                  <stop offset="100%" stopColor="#46B3FF" />
                </linearGradient>
              </defs>
              <circle
                cx="98"
                cy="98"
                r={radius}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth="12"
              />
              <circle
                cx="98"
                cy="98"
                r={radius}
                fill="none"
                stroke="url(#glassGaugeGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 98 98)"
                style={{ transition: "stroke-dashoffset 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }}
              />
            </svg>
            <div
              className={isScanning ? "pulse-ring" : ""}
              style={{
                position: "absolute",
                inset: 22,
                borderRadius: "50%",
                background: "var(--glass-subtle)",
                border: "1px solid var(--border-glass)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: 12,
              }}
            >
              {isScanning ? (
                <>
                  <span className="tabular-nums" style={{ fontSize: 28, fontWeight: 750 }}>
                    {pct}%
                  </span>
                  <span style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
                    {progress?.scannedFiles ? `${progress.scannedFiles.toLocaleString()} files` : "…"}
                  </span>
                </>
              ) : summary ? (
                <>
                  <span style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 550 }}>
                    {t.smartRecommended}
                  </span>
                  <span
                    className="tabular-nums"
                    style={{ fontSize: 22, fontWeight: 750, color: "var(--accent)", marginTop: 2 }}
                  >
                    {formatBytes(summary.smartSelectedBytes, 1)}
                  </span>
                  <span className="tabular-nums" style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 2 }}>
                    / {formatBytes(summary.totalReclaimableBytes, 1)}
                  </span>
                </>
              ) : activeDrive ? (
                <>
                  <span className="tabular-nums" style={{ fontSize: 26, fontWeight: 750 }}>
                    {Math.round(activeDrive.usagePercent)}%
                  </span>
                  <span style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
                    {t.used}
                  </span>
                </>
              ) : (
                <Sparkles size={28} style={{ color: "var(--accent)" }} />
              )}
            </div>
          </div>

          {/* Copy & Actions */}
          <div style={{ flex: 1, minWidth: 240 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                borderRadius: 999,
                background: "var(--accent-soft)",
                color: "var(--accent)",
                fontSize: 11.5,
                fontWeight: 600,
                marginBottom: 10,
              }}
            >
              <Sparkles size={12} />
              <span>ShardClear Engine · {selectedTarget}</span>
            </div>

            <h1
              style={{
                margin: "0 0 8px",
                fontSize: 25,
                fontWeight: 720,
                letterSpacing: "-0.025em",
                lineHeight: 1.18,
              }}
            >
              {isScanning
                ? stageText
                : summary
                ? `${formatBytes(summary.smartSelectedBytes)} ${t.smartRecommended.toLowerCase()}`
                : t.readyToScan}
            </h1>

            <p
              style={{
                margin: "0 0 18px",
                fontSize: 13.5,
                color: "var(--text-secondary)",
                lineHeight: 1.5,
                maxWidth: 520,
              }}
            >
              {isScanning
                ? formatShortPath(progress?.currentPath || selectedTarget, 68)
                : t.readySubtitle}
            </p>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              {isScanning ? (
                <button type="button" className="btn-danger-soft" onClick={onStopScan}>
                  <Square size={14} />
                  <span>{t.stopScan}</span>
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={onStartScan}>
                  <Sparkles size={15} />
                  <span>{summary ? t.rescan : t.startSmartScan}</span>
                </button>
              )}

              {summary && !isScanning && summary.smartSelectedBytes > 0 && (
                <button type="button" className="btn-glass" onClick={onSelectSmart}>
                  <Wand2 size={14} />
                  <span>{t.selectSmart}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category Breakdown Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: 14,
        }}
      >
        <CategoryCard
          icon={<Trash2 size={18} />}
          title={t.navJunk}
          bytes={junkTotal}
          subtitle={
            summary
              ? `${summary.junkCategories.length} categories`
              : "System, Browser & GPU caches"
          }
          accent="var(--safe)"
          accentSoft="var(--safe-soft)"
          onClick={() => onNavigate("junk")}
        />
        <CategoryCard
          icon={<HardDriveDownload size={18} />}
          title={t.navLargeFiles}
          bytes={largeSmart}
          subtitle={
            summary
              ? `${summary.largeFiles.length} files (25 MB+)`
              : "Installers, archives, dormant media"
          }
          accent="var(--accent)"
          accentSoft="var(--accent-soft)"
          onClick={() => onNavigate("large")}
        />
        <CategoryCard
          icon={<Images size={18} />}
          title={t.navPhotos}
          bytes={photosSmart}
          subtitle={
            summary
              ? `${summary.photos.clusters.length} similar groups · ${summary.photos.screenshots.length} screenshots`
              : "Visual similarity & screenshots"
          }
          accent="var(--review)"
          accentSoft="var(--review-soft)"
          onClick={() => onNavigate("photos")}
        />
        <CategoryCard
          icon={<Copy size={18} />}
          title={t.navDuplicates}
          bytes={dupWasted}
          subtitle={
            summary
              ? `${summary.duplicates.totalGroups} exact groups (BLAKE3)`
              : "Byte-identical redundant copies"
          }
          accent="var(--accent)"
          accentSoft="var(--accent-soft)"
          onClick={() => onNavigate("duplicates")}
        />
      </div>
    </div>
  );
}

interface CategoryCardProps {
  icon: React.ReactNode;
  title: string;
  bytes: number;
  subtitle: string;
  accent: string;
  accentSoft: string;
  onClick: () => void;
}

function CategoryCard({
  icon,
  title,
  bytes,
  subtitle,
  accent,
  accentSoft,
  onClick,
}: CategoryCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-panel glass-panel-interactive"
      style={{
        padding: 18,
        textAlign: "left",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: accentSoft,
            color: accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </div>
        <ArrowRight size={15} style={{ color: "var(--text-tertiary)" }} />
      </div>

      <div>
        <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 4 }}>{title}</div>
        <div
          className="tabular-nums"
          style={{ fontSize: 22, fontWeight: 730, letterSpacing: "-0.02em", marginBottom: 4 }}
        >
          {formatBytes(bytes, 1)}
        </div>
        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{subtitle}</div>
      </div>
    </button>
  );
}
