import {
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import type { Dictionary } from "../i18n";
import type { UpdateCheckResult, UpdateDownloadProgress } from "../types";
import { formatBytes } from "../utils/format";

interface UpdateModalProps {
  open: boolean;
  onClose: () => void;
  checking: boolean;
  downloading: boolean;
  error: string | null;
  info: UpdateCheckResult | null;
  progress: UpdateDownloadProgress | null;
  onRecheck: () => void;
  onInstall: () => void;
  onOpenReleasePage: () => void;
  t: Dictionary;
}

export function UpdateModal({
  open,
  onClose,
  checking,
  downloading,
  error,
  info,
  progress,
  onRecheck,
  onInstall,
  onOpenReleasePage,
  t,
}: UpdateModalProps) {
  if (!open) return null;

  const canAutoInstall = Boolean(info?.updateAvailable && info.assetDownloadUrl);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 92,
        background: "var(--modal-backdrop)",
        backdropFilter: "blur(14px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
      onClick={() => {
        if (!downloading) onClose();
      }}
    >
      <div
        className="glass glass-text glass-modal animate-in"
        data-refract="0.8"
        data-refract-blur="14"
        style={{
          width: "100%",
          maxWidth: 500,
          padding: 24,
          position: "relative",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {!downloading && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              width: 30,
              height: 30,
              borderRadius: 999,
              border: "none",
              background: "var(--glass-subtle)",
              color: "var(--text-secondary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={15} />
          </button>
        )}

        {checking ? (
          <div style={{ textAlign: "center", padding: "22px 0" }}>
            <Loader2
              size={34}
              style={{
                color: "var(--accent)",
                animation: "spin 1s linear infinite",
                marginBottom: 12,
              }}
            />
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            <div style={{ fontSize: 15.5, fontWeight: 650 }}>{t.updateChecking}</div>
          </div>
        ) : downloading ? (
          <div style={{ padding: "8px 0" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                background: "var(--accent-soft)",
                color: "var(--accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <Download size={22} />
            </div>
            <h3 style={{ margin: "0 0 6px", fontSize: 17.5, fontWeight: 700 }}>
              {t.updateDownloading}
            </h3>
            <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 14 }}>
              {progress?.assetName || info?.assetName}
            </div>

            <div
              style={{
                height: 7,
                borderRadius: 999,
                background: "var(--ring-track)",
                overflow: "hidden",
                marginBottom: 10,
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progress?.percent ?? 10}%`,
                  background: "var(--accent)",
                  transition: "width 0.15s ease",
                }}
              />
            </div>

            <div
              className="tabular-nums"
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12,
                color: "var(--text-secondary)",
              }}
            >
              <span>{progress?.percent ?? 0}%</span>
              <span>
                {formatBytes(progress?.downloadedBytes ?? 0, 1)}
                {progress?.totalBytes ? ` / ${formatBytes(progress.totalBytes, 1)}` : ""}
              </span>
            </div>
          </div>
        ) : error ? (
          <div>
            <h3 style={{ margin: "0 0 8px", fontSize: 17.5, fontWeight: 700 }}>
              {t.updateSectionTitle}
            </h3>
            <div
              style={{
                padding: "11px 13px",
                borderRadius: 13,
                background: "var(--caution-soft)",
                color: "var(--caution)",
                fontSize: 13,
                marginBottom: 18,
              }}
            >
              {error}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" className="btn-glass" onClick={onOpenReleasePage}>
                <ExternalLink size={14} />
                <span>{t.updateOpenGithub}</span>
              </button>
              <button type="button" className="btn-primary" onClick={onRecheck}>
                <RefreshCw size={14} />
                <span>{t.updateRetry}</span>
              </button>
            </div>
          </div>
        ) : info?.updateAvailable ? (
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "4px 11px",
                borderRadius: 999,
                background: "var(--accent-soft)",
                color: "var(--accent)",
                fontSize: 12,
                fontWeight: 650,
                marginBottom: 12,
              }}
            >
              <Sparkles size={13} />
              <span>v{info.currentVersion}</span>
              <ArrowRight size={12} />
              <span>v{info.latestVersion}</span>
            </div>

            <h3 style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 730, letterSpacing: "-0.02em" }}>
              {info.releaseName || t.updateModalTitle}
            </h3>

            {info.assetName && (
              <div
                className="tabular-nums"
                style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}
              >
                {info.assetName}
                {info.assetSizeBytes > 0 ? ` · ${formatBytes(info.assetSizeBytes, 1)}` : ""}
              </div>
            )}

            <div
              className="scroll-area"
              style={{
                maxHeight: 170,
                padding: "12px 14px",
                borderRadius: 14,
                background: "var(--surface)",
                boxShadow: "var(--card-shadow)",
                fontSize: 12.8,
                color: "var(--text-secondary)",
                lineHeight: 1.55,
                whiteSpace: "pre-wrap",
                marginBottom: 12,
              }}
            >
              {info.releaseNotes?.trim() || t.updateNoNotes}
            </div>

            <p style={{ margin: "0 0 18px", fontSize: 12, color: "var(--text-tertiary)" }}>
              {t.updateInstallHint}
            </p>

            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <button type="button" className="btn-glass" onClick={onOpenReleasePage}>
                <ExternalLink size={14} />
                <span>{t.updateOpenGithub}</span>
              </button>

              {canAutoInstall && (
                <button type="button" className="btn-primary" onClick={onInstall}>
                  <Download size={15} />
                  <span>{t.updateInstallNow}</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 15,
                background: "var(--safe-soft)",
                color: "var(--safe)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <CheckCircle2 size={24} />
            </div>
            <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700 }}>
              {t.updateUpToDate}
            </h3>
            <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--text-secondary)" }}>
              ShardClear v{info?.currentVersion || "2.2.0"}
            </p>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <button type="button" className="btn-glass" onClick={onOpenReleasePage}>
                <ExternalLink size={14} />
                <span>{t.updateOpenGithub}</span>
              </button>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="button" className="btn-glass" onClick={onRecheck}>
                  <RefreshCw size={14} />
                  <span>{t.updateCheckBtn}</span>
                </button>
                <button type="button" className="btn-primary" onClick={onClose}>
                  {t.done}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
