import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Square, X, HardDrive } from "lucide-react";
import { isTauri } from "../api/tauri";

interface TitlebarProps {
  activeTarget: string;
  sectionTitle: string;
  isMac: boolean;
}

export function Titlebar({ activeTarget, sectionTitle, isMac }: TitlebarProps) {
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
        height: 44,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: isMac ? "0 18px 0 18px" : "0 12px 0 22px",
        flexShrink: 0,
      }}
    >
      <div
        data-tauri-drag-region
        style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}
      >
        <span
          data-tauri-drag-region
          style={{
            fontSize: 13.5,
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: "var(--text-primary)",
          }}
        >
          {sectionTitle}
        </span>

        {activeTarget && (
          <span
            className="glass-pill"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "3px 10px",
              fontSize: 11.5,
              color: "var(--text-secondary)",
              maxWidth: 260,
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

      {!isMac && (
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button
            type="button"
            aria-label="Minimize"
            onClick={handleMinimize}
            style={winBtnStyle}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--glass-subtle-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            aria-label="Maximize"
            onClick={handleMaximize}
            style={winBtnStyle}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--glass-subtle-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            <Square size={12} />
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
            <X size={14} />
          </button>
        </div>
      )}
    </header>
  );
}

const winBtnStyle: React.CSSProperties = {
  width: 30,
  height: 28,
  border: "none",
  borderRadius: 8,
  background: "transparent",
  color: "var(--text-secondary)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  transition: "background 0.14s ease, color 0.14s ease",
};
