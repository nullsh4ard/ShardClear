import { FolderPlus, X, Trash2, Sun, Moon, Monitor, Shield, RefreshCw } from "lucide-react";
import type { Dictionary, Language, ThemeMode } from "../i18n";
import type { UpdateCheckResult } from "../types";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  t: Dictionary;
  themeMode: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  lang: Language;
  onLangChange: (lang: Language) => void;
  permanentDefault: boolean;
  onPermanentDefaultChange: (val: boolean) => void;
  exclusions: string[];
  onAddExclusion: () => void;
  onRemoveExclusion: (path: string) => void;
  appVersion: string;
  autoCheckUpdates: boolean;
  onAutoCheckUpdatesChange: (val: boolean) => void;
  updateInfo: UpdateCheckResult | null;
  checkingUpdates: boolean;
  onCheckUpdatesNow: () => void;
}

export function SettingsModal({
  open,
  onClose,
  t,
  themeMode,
  onThemeChange,
  lang,
  onLangChange,
  permanentDefault,
  onPermanentDefaultChange,
  exclusions,
  onAddExclusion,
  onRemoveExclusion,
  appVersion,
  autoCheckUpdates,
  onAutoCheckUpdatesChange,
  updateInfo,
  checkingUpdates,
  onCheckUpdatesNow,
}: SettingsModalProps) {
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
      onClick={onClose}
    >
      <div
        className="glass glass-text glass-modal animate-in scroll-area"
        data-refract="0.8"
        data-refract-blur="14"
        style={{
          width: "100%",
          maxWidth: 540,
          maxHeight: "86vh",
          padding: 24,
          position: "relative",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, letterSpacing: "-0.02em" }}>
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{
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
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Appearance */}
          <div style={sectionBox}>
            <div style={sectionTitle}>{t.appearanceSection}</div>
            <div className="segmented-track">
              <button
                type="button"
                className={`segmented-item ${themeMode === "light" ? "active" : ""}`}
                onClick={() => onThemeChange("light")}
              >
                <Sun size={13} />
                <span>{t.themeLight}</span>
              </button>
              <button
                type="button"
                className={`segmented-item ${themeMode === "dark" ? "active" : ""}`}
                onClick={() => onThemeChange("dark")}
              >
                <Moon size={13} />
                <span>{t.themeDark}</span>
              </button>
              <button
                type="button"
                className={`segmented-item ${themeMode === "auto" ? "active" : ""}`}
                onClick={() => onThemeChange("auto")}
              >
                <Monitor size={13} />
                <span>{t.themeAuto}</span>
              </button>
            </div>
          </div>

          {/* Language */}
          <div style={sectionBox}>
            <div style={sectionTitle}>{t.languageSection}</div>
            <div className="segmented-track">
              <button
                type="button"
                className={`segmented-item ${lang === "sk" ? "active" : ""}`}
                onClick={() => onLangChange("sk")}
              >
                Slovenčina (SK)
              </button>
              <button
                type="button"
                className={`segmented-item ${lang === "en" ? "active" : ""}`}
                onClick={() => onLangChange("en")}
              >
                English (EN)
              </button>
            </div>
          </div>

          {/* Default Cleanup Mode */}
          <div style={sectionBox}>
            <div style={sectionTitle}>{t.safetySection}</div>
            <div className="segmented-track">
              <button
                type="button"
                className={`segmented-item ${!permanentDefault ? "active" : ""}`}
                onClick={() => onPermanentDefaultChange(false)}
              >
                {t.moveToTrash}
              </button>
              <button
                type="button"
                className={`segmented-item ${permanentDefault ? "active" : ""}`}
                onClick={() => onPermanentDefaultChange(true)}
              >
                {t.permanentDelete}
              </button>
            </div>
          </div>

          {/* Exclusions */}
          <div style={sectionBox}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 8,
              }}
            >
              <div>
                <div style={{ ...sectionTitle, marginBottom: 2 }}>{t.exclusionsTitle}</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {t.exclusionsDesc}
                </div>
              </div>
              <button type="button" className="btn-glass" onClick={onAddExclusion}>
                <FolderPlus size={14} />
                <span>{t.addExclusion}</span>
              </button>
            </div>

            {exclusions.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
                {exclusions.map((ex) => (
                  <div
                    key={ex}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "7px 10px",
                      borderRadius: 10,
                      background: "var(--glass-subtle)",
                      fontSize: 12.5,
                    }}
                  >
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 7,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <Shield size={13} style={{ color: "var(--safe)", flexShrink: 0 }} />
                      <span>{ex}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveExclusion(ex)}
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "var(--text-tertiary)",
                        cursor: "pointer",
                        padding: 4,
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Updates */}
          <div style={sectionBox}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 10,
              }}
            >
              <div>
                <div style={{ ...sectionTitle, marginBottom: 2 }}>{t.updateSectionTitle}</div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {t.updateCurrentVersion}: <strong className="tabular-nums">v{appVersion}</strong>
                  {updateInfo?.updateAvailable ? (
                    <span className="badge badge-accent" style={{ marginLeft: 8 }}>
                      {t.updateAvailableBadge}: v{updateInfo.latestVersion}
                    </span>
                  ) : updateInfo ? (
                    <span className="badge badge-safe" style={{ marginLeft: 8 }}>
                      {t.updateUpToDate}
                    </span>
                  ) : null}
                </div>
              </div>
              <button
                type="button"
                className="btn-glass"
                onClick={onCheckUpdatesNow}
                disabled={checkingUpdates}
              >
                <RefreshCw size={13} />
                <span>{t.updateCheckBtn}</span>
              </button>
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                fontSize: 12.5,
                color: "var(--text-secondary)",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                className="glass-checkbox"
                checked={autoCheckUpdates}
                onChange={(e) => onAutoCheckUpdatesChange(e.target.checked)}
              />
              <span>{t.updateAutoCheckLabel}</span>
            </label>
          </div>

          {/* About */}
          <div style={sectionBox}>
            <div style={sectionTitle}>{t.aboutSection}</div>
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
              {t.aboutText}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const sectionBox: React.CSSProperties = {
  padding: 15,
  borderRadius: 16,
  background: "var(--surface)",
  boxShadow: "var(--card-shadow)",
};

const sectionTitle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 650,
  marginBottom: 10,
};
