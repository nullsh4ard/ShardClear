import { FolderOpen, HardDrive } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { DriveInfo } from "../types";
import { formatBytes } from "../utils/format";

interface DriveBarProps {
  drives: DriveInfo[];
  selectedTarget: string;
  onSelectTarget: (path: string) => void;
  onPickFolder: () => void;
  t: Dictionary;
}

export function DriveBar({
  drives,
  selectedTarget,
  onSelectTarget,
  onPickFolder,
  t,
}: DriveBarProps) {
  const isCustomFolder =
    selectedTarget !== "" && !drives.some((d) => d.mountPoint === selectedTarget);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        flexWrap: "wrap",
        marginBottom: 16,
      }}
    >
      {drives.map((drive) => {
        const active = selectedTarget === drive.mountPoint;
        const pct = Math.min(100, Math.max(0, drive.usagePercent));
        const barColor =
          pct > 88 ? "var(--caution)" : pct > 72 ? "var(--review)" : "var(--accent)";

        return (
          <button
            key={drive.id}
            type="button"
            onClick={() => onSelectTarget(drive.mountPoint)}
            className="glass-panel"
            style={{
              borderRadius: 15,
              padding: "9px 14px",
              minWidth: 205,
              textAlign: "left",
              cursor: "pointer",
              borderColor: active ? "var(--accent)" : "var(--border-glass)",
              boxShadow: active
                ? "0 0 0 2px var(--accent-soft), var(--shadow-panel)"
                : "var(--shadow-panel)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600 }}>
                <HardDrive size={14} style={{ color: active ? "var(--accent)" : "var(--text-secondary)" }} />
                <span>
                  {drive.name} ({drive.mountPoint.replace(/[\\/]$/, "")})
                </span>
              </span>
              <span
                className="tabular-nums"
                style={{ fontSize: 11, color: "var(--text-tertiary)", fontWeight: 500 }}
              >
                {drive.fileSystem}
              </span>
            </div>

            <div
              style={{
                height: 5,
                borderRadius: 999,
                background: "var(--ring-track)",
                overflow: "hidden",
                marginBottom: 5,
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${pct}%`,
                  borderRadius: 999,
                  background: barColor,
                  transition: "width 0.35s ease",
                }}
              />
            </div>

            <div
              className="tabular-nums"
              style={{ fontSize: 11, color: "var(--text-secondary)" }}
            >
              {formatBytes(drive.availableBytes, 1)} {t.freeOf} {formatBytes(drive.totalBytes, 0)}
            </div>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onPickFolder}
        className="btn-glass"
        style={{
          height: 44,
          padding: "0 15px",
          borderColor: isCustomFolder ? "var(--accent)" : undefined,
          background: isCustomFolder ? "var(--accent-soft)" : undefined,
          color: isCustomFolder ? "var(--accent)" : undefined,
        }}
      >
        <FolderOpen size={15} />
        <span>{isCustomFolder ? selectedTarget : t.selectFolder}</span>
      </button>
    </div>
  );
}
