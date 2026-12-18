import { ShieldCheck, Trash2, X } from "lucide-react";
import type { Dictionary } from "../i18n";
import { formatBytes } from "../utils/format";

interface SelectionDockProps {
  selectedCount: number;
  selectedBytes: number;
  permanent: boolean;
  onTogglePermanent: (permanent: boolean) => void;
  onClear: () => void;
  onClean: () => void;
  t: Dictionary;
}

export function SelectionDock({
  selectedCount,
  selectedBytes,
  permanent,
  onTogglePermanent,
  onClear,
  onClean,
  t,
}: SelectionDockProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      className="glass glass-text glass-dock dock-animate"
      data-refract="1"
      data-refract-bezel="16"
      data-refract-blur="12"
      style={{
        position: "fixed",
        bottom: 18,
        left: "calc(50% + 126px)",
        transform: "translateX(-50%)",
        padding: "8px 10px 8px 18px",
        display: "flex",
        alignItems: "center",
        gap: 14,
        zIndex: 40,
        maxWidth: "calc(100vw - 290px)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          className="tnum"
          style={{
            width: 30,
            height: 30,
            borderRadius: "var(--r-pill)",
            background: "var(--tint-soft)",
            color: "var(--tint)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: 13,
          }}
        >
          {selectedCount}
        </div>
        <div>
          <div className="tnum" style={{ fontSize: 13.5, fontWeight: 700, color: "var(--label)" }}>
            {formatBytes(selectedBytes)}
          </div>
          <div style={{ fontSize: 11.5, color: "var(--label-2)" }}>
            {selectedCount} {t.itemsSelected}
          </div>
        </div>
      </div>

      <div className="segmented-track">
        <button
          type="button"
          className={`segmented-item ${!permanent ? "active" : ""}`}
          onClick={() => onTogglePermanent(false)}
          title={t.trashHint}
        >
          <ShieldCheck size={13} />
          <span>{t.moveToTrash}</span>
        </button>
        <button
          type="button"
          className={`segmented-item ${permanent ? "active" : ""}`}
          style={permanent ? { color: "var(--sys-red)" } : undefined}
          onClick={() => onTogglePermanent(true)}
          title={t.permanentHint}
        >
          <Trash2 size={13} />
          <span>{t.permanentDelete}</span>
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <button
          type="button"
          className="icon-btn"
          onClick={onClear}
          title={t.clearSelection}
          aria-label={t.clearSelection}
        >
          <X size={15} />
        </button>
        <button
          type="button"
          className={permanent ? "btn-danger-soft tnum" : "btn-primary tnum"}
          onClick={onClean}
          style={{ height: 34, padding: "0 16px" }}
        >
          {t.cleanSelected} {formatBytes(selectedBytes, 1)}
        </button>
      </div>
    </div>
  );
}
