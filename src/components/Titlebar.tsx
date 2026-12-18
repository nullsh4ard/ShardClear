import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Square, X, Search } from "lucide-react";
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
      className="toolbar glass glass-text"
      data-refract="0.9"
      data-refract-bezel="14"
      data-refract-blur="12"
      style={{
        margin: "8px 16px -58px",
      }}
    >
      {/* Leading two-line title block (Apple macOS Tahoe toolbar style) */}
      <div
        data-tauri-drag-region
        style={{
          display: "flex",
          flexDirection: "column",
          lineHeight: 1.2,
          minWidth: 0,
        }}
      >
        <strong
          data-tauri-drag-region
          style={{
            fontSize: "var(--t-subhead)",
            fontWeight: 600,
            color: "var(--label)",
            whiteSpace: "nowrap",
          }}
        >
          {sectionTitle}
        </strong>
        {activeTarget && (
          <span
            data-tauri-drag-region
            style={{
              fontSize: "var(--t-caption-1)",
              color: "var(--label-2)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: 260,
            }}
          >
            {activeTarget}
          </span>
        )}
      </div>

      <div data-tauri-drag-region style={{ flex: 1 }} />

      {/* Monochromatic trailing search capsule */}
      <button
        type="button"
        onClick={onOpenSpotlight}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          height: 32,
          padding: "0 12px",
          border: 0,
          borderRadius: "var(--r-pill)",
          background: "var(--fill)",
          color: "var(--label-2)",
          font: "inherit",
          fontSize: "var(--t-footnote)",
          cursor: "pointer",
          transition: "background var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out)",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(120,120,128,0.20)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "var(--fill)")}
        onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.97)")}
        onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
      >
        <Search size={13} />
        <span>{spotlightLabel}</span>
        <kbd
          style={{
            fontSize: 11,
            padding: "1px 6px",
            borderRadius: 6,
            background: "var(--surface)",
            color: "var(--label-2)",
            fontFamily: "inherit",
          }}
        >
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      {/* Related window controls grouped in a shared capsule */}
      {!isMac && (
        <div
          style={{
            display: "inline-flex",
            padding: 2,
            borderRadius: "var(--r-pill)",
            background: "var(--fill-2)",
          }}
        >
          <button
            type="button"
            className="icon-btn"
            aria-label="Minimize"
            onClick={handleMinimize}
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Maximize"
            onClick={handleMaximize}
          >
            <Square size={11} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close"
            onClick={handleClose}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--caution-soft)";
              e.currentTarget.style.color = "var(--sys-red)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "";
              e.currentTarget.style.color = "";
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </header>
  );
}
