import { FolderOpen, HardDrive } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { DriveInfo } from "../types";
import { formatBytes } from "../utils/format";

interface DriveBarProps {
  drives: DriveInfo[];
  selectedTarget: string;
  selectedBytes: number;
  onSelectTarget: (path: string) => void;
  onPickFolder: () => void;
  t: Dictionary;
}

export function DriveBar({
  drives,
  selectedTarget,
  selectedBytes,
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
        const usedPct = Math.min(100, Math.max(0, drive.usagePercent));
        const reclaimablePct =
          active && drive.totalBytes > 0 && selectedBytes > 0
            ? Math.min(usedPct, (selectedBytes / drive.totalBytes) * 100)
            : 0;
        const solidUsedPct = Math.max(0, usedPct - reclaimablePct);
        const barColor =
          usedPct > 88 ? "var(--sys-red)" : usedPct > 72 ? "var(--sys-orange)" : "var(--tint)";

        return (
          <button
            key={drive.id}
            type="button"
            onClick={() => onSelectTarget(drive.mountPoint)}
            className="glass-panel glass-panel-interactive"
            style={{
              borderRadius: 15,
              padding: "10px 15px",
              minWidth: 225,
              textAlign: "left",
              cursor: "pointer",
              boxShadow: active
                ? "0 0 0 2px var(--tint), var(--card-shadow)"
                : "var(--card-shadow)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                marginBottom: 7,
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, color: "var(--label)" }}>
                <HardDrive size={14} style={{ color: active ? "var(--tint)" : "var(--label-2)" }} />
                <span>
                  {drive.name} ({drive.mountPoint.replace(/[\\/]$/, "")})
                </span>
              </span>
              <span
                className="tnum"
                style={{ fontSize: 11.5, color: "var(--label-3)", fontWeight: 500 }}
              >
                {drive.fileSystem}
              </span>
            </div>

            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: "var(--fill)",
                overflow: "hidden",
                display: "flex",
                marginBottom: 6,
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${solidUsedPct}%`,
                  background: barColor,
                  transition: "width 0.35s var(--ease-out)",
                }}
              />
              {reclaimablePct > 0 && (
                <div
                  style={{
                    height: "100%",
                    width: `${reclaimablePct}%`,
                    background: "var(--sys-green)",
                    transition: "width 0.35s var(--ease-out)",
                  }}
                />
              )}
            </div>

            <div
              className="tnum"
              style={{
                fontSize: 11.5,
                color: "var(--label-2)",
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <span>
                {formatBytes(drive.availableBytes, 1)} {t.freeOf} {formatBytes(drive.totalBytes, 0)}
              </span>
              {active && selectedBytes > 0 && (
                <span style={{ color: "var(--sys-green)", fontWeight: 600 }}>
                  +{formatBytes(selectedBytes, 1)}
                </span>
              )}
            </div>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onPickFolder}
        className="btn-glass"
        style={{
          height: 42,
          padding: "0 16px",
          background: isCustomFolder ? "var(--tint-soft)" : undefined,
          color: isCustomFolder ? "var(--tint)" : undefined,
        }}
      >
        <FolderOpen size={15} />
        <span>{isCustomFolder ? selectedTarget : t.selectFolder}</span>
      </button>
    </div>
  );
}
