import {
  Sparkles,
  Square,
  Trash2,
  HardDriveDownload,
  Images,
  Copy,
  ArrowRight,
  Wand2,
  Code2,
  PieChart,
  History,
  Award,
} from "lucide-react";
import { useAnimatedNumber } from "../hooks/useAnimatedNumber";
import { useSpecularHandlers } from "../hooks/useSpecular";
import type { Dictionary } from "../i18n";
import type {
  DriveInfo,
  NavTab,
  PersistedState,
  ScanProgressEvent,
  SmartProfile,
  SmartScanSummary,
  TrashInfo,
} from "../types";
import { formatBytes, formatShortPath } from "../utils/format";

interface OverviewViewProps {
  activeDrive?: DriveInfo;
  selectedTarget: string;
  isScanning: boolean;
  progress: ScanProgressEvent | null;
  summary: SmartScanSummary | null;
  smartProfile: SmartProfile;
  onChangeProfile: (profile: SmartProfile) => void;
  trashInfo: TrashInfo;
  onEmptyTrash: () => void;
  persistedStats: PersistedState;
  onStartScan: () => void;
  onStopScan: () => void;
  onSelectSmart: (profile?: SmartProfile) => void;
  onNavigate: (tab: NavTab) => void;
  t: Dictionary;
}

export function OverviewView({
  activeDrive,
  selectedTarget,
  isScanning,
  progress,
  summary,
  smartProfile,
  onChangeProfile,
  trashInfo,
  onEmptyTrash,
  persistedStats,
  onStartScan,
  onStopScan,
  onSelectSmart,
  onNavigate,
  t,
}: OverviewViewProps) {
  const specular = useSpecularHandlers();

  const pct = isScanning
    ? progress?.percent ?? 12
    : activeDrive
    ? activeDrive.usagePercent
    : 0;

  const animatedSmartBytes = useAnimatedNumber(summary?.smartSelectedBytes ?? 0);
  const animatedLifetimeBytes = useAnimatedNumber(persistedStats.lifetimeFreedBytes);

  const radius = 86;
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
  const devTotal =
    summary?.devArtifacts.reduce((acc, d) => acc + d.sizeBytes, 0) ?? 0;

  const stageText =
    progress && t.stages[progress.stage]
      ? t.stages[progress.stage]
      : t.scanning;

  return (
    <div className="animate-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Hero Liquid Glass Card */}
      <div
        className="glass-panel glass-specular"
        onPointerMove={specular.onPointerMove}
        style={{
          padding: "26px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 28,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 26, flex: 1, minWidth: 300 }}>
          {/* Living Liquid Glass Radial Orb */}
          <div style={{ position: "relative", width: 204, height: 204, flexShrink: 0 }}>
            <svg width="204" height="204" viewBox="0 0 204 204">
              <defs>
                <linearGradient id="glassGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0A84FF" />
                  <stop offset="55%" stopColor="#46B3FF" />
                  <stop offset="100%" stopColor="#32D74B" />
                </linearGradient>
              </defs>
              <circle
                cx="102"
                cy="102"
                r={radius}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth="12"
              />
              <circle
                cx="102"
                cy="102"
                r={radius}
                fill="none"
                stroke="url(#glassGaugeGrad)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 102 102)"
                style={{ transition: "stroke-dashoffset 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }}
              />
            </svg>
            <div
              className={isScanning ? "pulse-ring" : ""}
              style={{
                position: "absolute",
                inset: 22,
                borderRadius: "50%",
                background: "var(--glass-elevated)",
                border: "1px solid var(--border-glass-strong)",
                boxShadow:
                  "inset 0 2px 4px var(--specular-top), 0 12px 28px -12px rgba(0, 113, 227, 0.22)",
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
                  <span className="tabular-nums" style={{ fontSize: 30, fontWeight: 760 }}>
                    {pct}%
                  </span>
                  <span style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
                    {progress?.scannedFiles ? `${progress.scannedFiles.toLocaleString()} files` : "…"}
                  </span>
                </>
              ) : summary ? (
                <>
                  <span style={{ fontSize: 10.8, color: "var(--text-secondary)", fontWeight: 600 }}>
                    {t.smartRecommended}
                  </span>
                  <span
                    className="tabular-nums"
                    style={{ fontSize: 22, fontWeight: 760, color: "var(--accent)", marginTop: 2 }}
                  >
                    {formatBytes(animatedSmartBytes, 1)}
                  </span>
                  <span className="tabular-nums" style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 2 }}>
                    / {formatBytes(summary.totalReclaimableBytes, 1)}
                  </span>
                </>
              ) : activeDrive ? (
                <>
                  <span className="tabular-nums" style={{ fontSize: 28, fontWeight: 760 }}>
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

          {/* Copy, Profile Switcher & Actions */}
          <div style={{ flex: 1, minWidth: 250 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 10px",
                  borderRadius: 999,
                  background: "var(--accent-soft)",
                  color: "var(--accent)",
                  fontSize: 11.5,
                  fontWeight: 620,
                }}
              >
                <Sparkles size={12} />
                <span>{t.versionBadge} · {selectedTarget}</span>
              </span>
            </div>

            <h1
              style={{
                margin: "0 0 8px",
                fontSize: 24,
                fontWeight: 740,
                letterSpacing: "-0.025em",
                lineHeight: 1.18,
              }}
            >
              {isScanning
                ? stageText
                : summary
                ? `${formatBytes(summary.smartSelectedBytes, 1)} ${t.smartRecommended.toLowerCase()}`
                : t.readyToScan}
            </h1>

            <p
              style={{
                margin: "0 0 16px",
                fontSize: 13.3,
                color: "var(--text-secondary)",
                lineHeight: 1.5,
                maxWidth: 540,
              }}
            >
              {isScanning
                ? formatShortPath(progress?.currentPath || selectedTarget, 68)
                : t.readySubtitle}
            </p>

            {/* Smart Select Intelligence Profiles */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
              <div className="segmented-track" title={t.profileHint}>
                {(["conservative", "balanced", "deep"] as SmartProfile[]).map((prof) => (
                  <button
                    key={prof}
                    type="button"
                    className={`segmented-item ${smartProfile === prof ? "active" : ""}`}
                    onClick={() => {
                      onChangeProfile(prof);
                      if (summary) onSelectSmart(prof);
                    }}
                  >
                    {prof === "conservative"
                      ? t.profileConservative
                      : prof === "balanced"
                      ? t.profileBalanced
                      : t.profileDeep}
                  </button>
                ))}
              </div>
            </div>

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

              {summary && !isScanning && (
                <button type="button" className="btn-glass" onClick={() => onSelectSmart()}>
                  <Wand2 size={14} />
                  <span>{t.selectSmart}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* System Trash + Lifetime Freed Glass Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: 14,
        }}
      >
        <div
          className="glass-panel glass-specular"
          onPointerMove={specular.onPointerMove}
          style={{
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 13,
                background: trashInfo.sizeBytes > 0 ? "var(--review-soft)" : "var(--safe-soft)",
                color: trashInfo.sizeBytes > 0 ? "var(--review)" : "var(--safe)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Trash2 size={19} />
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 650 }}>{t.trashCardTitle}</div>
              <div className="tabular-nums" style={{ fontSize: 12.2, color: "var(--text-secondary)", marginTop: 2 }}>
                {trashInfo.sizeBytes > 0 || trashInfo.itemCount > 0
                  ? `${formatBytes(trashInfo.sizeBytes, 1)} · ${trashInfo.itemCount} ${t.trashItemsCount}`
                  : t.trashEmptyState}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn-glass"
            disabled={trashInfo.sizeBytes === 0 && trashInfo.itemCount === 0}
            onClick={onEmptyTrash}
          >
            {t.trashEmptyBtn}
          </button>
        </div>

        <div
          className="glass-panel glass-specular"
          onPointerMove={specular.onPointerMove}
          style={{
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 13,
                background: "var(--accent-soft)",
                color: "var(--accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Award size={19} />
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 650 }}>{t.lifetimeFreedTitle}</div>
              <div className="tabular-nums" style={{ fontSize: 19, fontWeight: 750, color: "var(--accent)" }}>
                {formatBytes(animatedLifetimeBytes, 1)}
              </div>
            </div>
          </div>

          {persistedStats.history.length > 0 && (
            <span className="badge badge-neutral tabular-nums">
              <History size={11} />
              <span>{persistedStats.history.length} runs</span>
            </span>
          )}
        </div>
      </div>

      {/* 6-Pillar Category Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(225px, 1fr))",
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
              ? `${summary.photos.clusters.length} similar · ${summary.photos.screenshots.length} screenshots`
              : "Visual similarity & diff compare"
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
        <CategoryCard
          icon={<Code2 size={18} />}
          title={t.navDev}
          bytes={devTotal}
          subtitle={
            summary
              ? `${summary.devArtifacts.length} projects`
              : "Rust target, node_modules, .venv"
          }
          accent="var(--safe)"
          accentSoft="var(--safe-soft)"
          onClick={() => onNavigate("dev")}
        />
        <CategoryCard
          icon={<PieChart size={18} />}
          title={t.navMap}
          bytes={activeDrive?.usedBytes ?? 0}
          subtitle={t.diskLensDesc}
          accent="var(--accent)"
          accentSoft="var(--accent-soft)"
          onClick={() => onNavigate("map")}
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
  const specular = useSpecularHandlers();

  return (
    <button
      type="button"
      onClick={onClick}
      onPointerMove={specular.onPointerMove}
      className="glass-panel glass-panel-interactive glass-specular"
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
        <div style={{ fontSize: 13.5, fontWeight: 620, marginBottom: 4 }}>{title}</div>
        <div
          className="tabular-nums"
          style={{ fontSize: 22, fontWeight: 740, letterSpacing: "-0.02em", marginBottom: 4 }}
        >
          {formatBytes(bytes, 1)}
        </div>
        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{subtitle}</div>
      </div>
    </button>
  );
}
