import { CheckCircle2, ShieldCheck, AlertTriangle, X, Loader2 } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { CleanReport } from "../types";
import { formatBytes } from "../utils/format";

interface CleanModalProps {
  open: boolean;
  isCleaning: boolean;
  cleanPercent: number;
  cleanCurrentPath: string;
  report: CleanReport | null;
  selectedCount: number;
  selectedBytes: number;
  permanent: boolean;
  onConfirm: () => void;
  onClose: () => void;
  t: Dictionary;
}

export function CleanModal({
  open,
  isCleaning,
  cleanPercent,
  cleanCurrentPath,
  report,
  selectedCount,
  selectedBytes,
  permanent,
  onConfirm,
  onClose,
  t,
}: CleanModalProps) {
  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 80,
        background: "var(--modal-backdrop)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        className="glass glass-text glass-modal animate-in"
        data-refract="0.8"
        data-refract-blur="14"
        style={{
          width: "100%",
          maxWidth: 460,
          padding: 24,
          position: "relative",
        }}
      >
        {!isCleaning && (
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

        {isCleaning ? (
          <div style={{ textAlign: "center", padding: "12px 0" }}>
            <Loader2
              size={38}
              style={{
                color: "var(--accent)",
                animation: "spin 1s linear infinite",
                marginBottom: 14,
              }}
            />
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
            <h3 style={{ margin: "0 0 8px", fontSize: 17, fontWeight: 650 }}>
              {t.cleaningProgress}
            </h3>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: "var(--ring-track)",
                overflow: "hidden",
                margin: "14px 0 10px",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${cleanPercent}%`,
                  background: "var(--accent)",
                  transition: "width 0.15s ease",
                }}
              />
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
              {cleanCurrentPath || "…"}
            </div>
          </div>
        ) : report ? (
          <div>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                background: "var(--safe-soft)",
                color: "var(--safe)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <CheckCircle2 size={26} />
            </div>
            <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700 }}>
              {t.cleanSuccessTitle}
            </h3>
            <p style={{ margin: "0 0 18px", fontSize: 13, color: "var(--text-secondary)" }}>
              {report.usedTrash ? t.cleanTrashNote : t.permanentHint}
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: "var(--surface)",
                  boxShadow: "var(--card-shadow)",
                }}
              >
                <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                  {t.cleanFreedLabel}
                </div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: 22, fontWeight: 750, color: "var(--safe)", marginTop: 3 }}
                >
                  {formatBytes(report.freedBytes)}
                </div>
              </div>
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: "var(--surface)",
                  boxShadow: "var(--card-shadow)",
                }}
              >
                <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                  {t.cleanRemovedLabel}
                </div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: 22, fontWeight: 750, marginTop: 3 }}
                >
                  {report.removedCount}
                </div>
              </div>
            </div>

            {report.failed.length > 0 && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "var(--review-soft)",
                  color: "var(--review)",
                  fontSize: 12,
                  marginBottom: 16,
                }}
              >
                {t.cleanErrorsNote} ({report.failed.length})
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="btn-primary" onClick={onClose}>
                {t.done}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 15,
                background: permanent ? "var(--caution-soft)" : "var(--accent-soft)",
                color: permanent ? "var(--caution)" : "var(--accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              {permanent ? <AlertTriangle size={24} /> : <ShieldCheck size={24} />}
            </div>

            <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700 }}>
              {t.confirmCleanTitle}
            </h3>
            <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              {t.confirmCleanDesc
                .replace("{count}", String(selectedCount))
                .replace("{size}", formatBytes(selectedBytes))}
            </p>
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 12,
                background: permanent ? "var(--caution-soft)" : "var(--safe-soft)",
                color: permanent ? "var(--caution)" : "var(--safe)",
                fontSize: 12.5,
                fontWeight: 550,
                marginBottom: 20,
              }}
            >
              {permanent ? t.permanentHint : t.trashHint}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" className="btn-glass" onClick={onClose}>
                {t.cancel}
              </button>
              <button type="button" className="btn-primary tabular-nums" onClick={onConfirm}>
                {t.confirmCleanBtn.replace("{size}", formatBytes(selectedBytes, 1))}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
