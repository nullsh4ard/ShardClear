import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Square, X, HardDrive, Search } from "lucide-react";
import { isTauri } from "../api/tauri";

interface TitlebarProps {
  activeTarget: string;
  sectionTitle: string;
  spotlightLabel: string;
  onOpenSpotlight: () => void;
  isMac: boolean;
}

export function Titlebar({
  activeTarget,
  sectionTitle,
  spotlightLabel,
  onOpenSpotlight,
  isMac,
}: TitlebarProps) {
  const handleMinimize = () => {
    if (isTauri()) getCurrentWindow().minimize();
  };
  const handleMaximize = () => {
    if (isTauri()) getCurrentWindow().toggleMaximize();
  };
  const handleClose = () => {
    if (isTauri()) getCurrentWindow().close();
  };

  return (
    <header
      data-tauri-drag-region
      style={{
        position: "absolute",
        top: 12,
        left: 20,
        right: 20,
        height: 44,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        zIndex: 25,
        pointerEvents: "none",
      }}
    >
      <div
        data-tauri-drag-region
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          minWidth: 0,
          pointerEvents: "auto",
        }}
      >
        <div
          data-tauri-drag-region
          className="glass-header-pill"
          style={{
            padding: "6px 14px",
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span
            data-tauri-drag-region
            style={{
              fontSize: 13.5,
              fontWeight: 650,
              letterSpacing: "-0.015em",
              color: "var(--text-primary)",
            }}
          >
            {sectionTitle}
          </span>

          {activeTarget && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                paddingLeft: 9,
                borderLeft: "1px solid var(--border-glass)",
                fontSize: 11.5,
                color: "var(--text-secondary)",
                maxWidth: 220,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              <HardDrive size={12} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                {activeTarget}
              </span>
            </span>
          )}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          pointerEvents: "auto",
        }}
      >
        <button
          type="button"
          onClick={onOpenSpotlight}
          className="glass-header-pill"
          style={{
            padding: "6px 12px",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            cursor: "pointer",
            color: "var(--text-secondary)",
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          <Search size={13} />
          <span>{spotlightLabel}</span>
          <kbd
            style={{
              fontSize: 10.5,
              padding: "1px 6px",
              borderRadius: 6,
              background: "var(--glass-subtle)",
              border: "1px solid var(--border-glass)",
              color: "var(--text-tertiary)",
              fontFamily: "inherit",
            }}
          >
            {isMac ? "⌘K" : "Ctrl K"}
          </kbd>
        </button>

        {!isMac && (
          <div
            className="glass-header-pill"
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "3px 4px",
              gap: 2,
            }}
          >
            <button
              type="button"
              aria-label="Minimize"
              onClick={handleMinimize}
              style={winBtnStyle}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--glass-subtle-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <Minus size={13} />
            </button>
            <button
              type="button"
              aria-label="Maximize"
              onClick={handleMaximize}
              style={winBtnStyle}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--glass-subtle-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <Square size={11} />
            </button>
            <button
              type="button"
              aria-label="Close"
              onClick={handleClose}
              style={winBtnStyle}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--caution-soft)";
                e.currentTarget.style.color = "var(--caution)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = "var(--text-secondary)";
              }}
            >
              <X size={13} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

const winBtnStyle: React.CSSProperties = {
  width: 28,
  height: 26,
  border: "none",
  borderRadius: 999,
  background: "transparent",
  color: "var(--text-secondary)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  transition: "background 0.14s ease, color 0.14s ease",
};
