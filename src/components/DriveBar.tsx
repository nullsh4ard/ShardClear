import { FolderOpen, HardDrive } from "lucide-react";
import { useSpecularHandlers } from "../hooks/useSpecular";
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
  const specular = useSpecularHandlers();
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
          usedPct > 88 ? "var(--caution)" : usedPct > 72 ? "var(--review)" : "var(--accent)";

        return (
          <button
            key={drive.id}
            type="button"
            onClick={() => onSelectTarget(drive.mountPoint)}
            onPointerMove={specular.onPointerMove}
            className="glass-panel glass-specular"
            style={{
              borderRadius: 16,
              padding: "10px 15px",
              minWidth: 225,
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
                marginBottom: 7,
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 620 }}>
                <HardDrive size={14} style={{ color: active ? "var(--accent)" : "var(--text-secondary)" }} />
                <span>
                  {drive.name} ({drive.mountPoint.replace(/[\\/]$/, "")})
                </span>
              </span>
              <span
                className="tabular-nums"
                style={{ fontSize: 11, color: "var(--text-tertiary)", fontWeight: 550 }}
              >
                {drive.fileSystem}
              </span>
            </div>

            {/* Apple multi-segment storage bar */}
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: "var(--ring-track)",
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
                  transition: "width 0.35s ease",
                }}
              />
              {reclaimablePct > 0 && (
                <div
                  style={{
                    height: "100%",
                    width: `${reclaimablePct}%`,
                    background: "var(--safe)",
                    transition: "width 0.35s ease",
                  }}
                />
              )}
            </div>

            <div
              className="tabular-nums"
              style={{
                fontSize: 11.2,
                color: "var(--text-secondary)",
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <span>
                {formatBytes(drive.availableBytes, 1)} {t.freeOf} {formatBytes(drive.totalBytes, 0)}
              </span>
              {active && selectedBytes > 0 && (
                <span style={{ color: "var(--safe)", fontWeight: 620 }}>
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
          height: 44,
          padding: "0 16px",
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
