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
      className="glass-dock dock-animate"
      style={{
        position: "fixed",
        bottom: 20,
        left: "calc(50% + 124px)",
        transform: "translateX(-50%)",
        borderRadius: 999,
        padding: "8px 10px 8px 18px",
        display: "flex",
        alignItems: "center",
        gap: 16,
        zIndex: 40,
        maxWidth: "calc(100vw - 290px)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 999,
            background: "var(--accent-soft)",
            color: "var(--accent)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: 13,
          }}
          className="tabular-nums"
        >
          {selectedCount}
        </div>
        <div>
          <div className="tabular-nums" style={{ fontSize: 13.5, fontWeight: 700 }}>
            {formatBytes(selectedBytes)}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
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
          onClick={() => onTogglePermanent(true)}
          title={t.permanentHint}
        >
          <Trash2 size={13} />
          <span>{t.permanentDelete}</span>
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button
          type="button"
          className="btn-glass"
          onClick={onClear}
          style={{ padding: "8px 12px" }}
          title={t.clearSelection}
        >
          <X size={14} />
        </button>
        <button
          type="button"
          className="btn-primary tabular-nums"
          onClick={onClean}
          style={{ padding: "9px 18px" }}
        >
          {t.cleanSelected} {formatBytes(selectedBytes, 1)}
        </button>
      </div>
    </div>
  );
}
