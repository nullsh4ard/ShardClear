import { useEffect, useState } from "react";
import { Film, FolderOpen, Image as ImageIcon, RefreshCw, Sparkles, Wand2, X } from "lucide-react";
import { getMediaThumbnail } from "../api/tauri";
import type { Dictionary } from "../i18n";
import type { MediaItem, PhotoScanResult } from "../types";
import { formatBytes, formatShortPath } from "../utils/format";

interface PhotosViewProps {
  photos: PhotoScanResult | null;
  isScanning: boolean;
  selectedPaths: Set<string>;
  onTogglePath: (path: string) => void;
  onSelectSmart: () => void;
  onRescan: () => void;
  onReveal: (path: string) => void;
  t: Dictionary;
}

export function PhotosView({
  photos,
  isScanning,
  selectedPaths,
  onTogglePath,
  onSelectSmart,
  onRescan,
  onReveal,
  t,
}: PhotosViewProps) {
  const [subTab, setSubTab] = useState<"clusters" | "screenshots" | "heavy">("clusters");
  const [compareState, setCompareState] = useState<{
    item: MediaItem;
    reference?: MediaItem;
  } | null>(null);

  if (photos === null) {
    return (
      <div className="glass-panel animate-in" style={{ padding: 42, textAlign: "center" }}>
        <Sparkles size={32} style={{ color: "var(--accent)", marginBottom: 12 }} />
        <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>{t.noScanYetTitle}</h3>
        <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--text-secondary)" }}>
          {t.noScanYetDesc}
        </p>
        <button type="button" className="btn-primary" onClick={onRescan} disabled={isScanning}>
          <RefreshCw size={14} />
          <span>{t.scanNow}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="animate-in" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <div className="segmented-track">
          <button
            type="button"
            className={`segmented-item ${subTab === "clusters" ? "active" : ""}`}
            onClick={() => setSubTab("clusters")}
          >
            {t.photosSimilarTab} ({photos.clusters.length})
          </button>
          <button
            type="button"
            className={`segmented-item ${subTab === "screenshots" ? "active" : ""}`}
            onClick={() => setSubTab("screenshots")}
          >
            {t.photosScreenshotsTab} ({photos.screenshots.length})
          </button>
          <button
            type="button"
            className={`segmented-item ${subTab === "heavy" ? "active" : ""}`}
            onClick={() => setSubTab("heavy")}
          >
            {t.photosHeavyTab} ({photos.heavyMedia.length})
          </button>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn-glass" onClick={onSelectSmart}>
            <Wand2 size={14} />
            <span>{t.selectSmart}</span>
          </button>
          <button type="button" className="btn-glass" onClick={onRescan} disabled={isScanning}>
            <RefreshCw size={14} />
            <span>{t.rescan}</span>
          </button>
        </div>
      </div>

      {subTab === "clusters" && (
        <>
          {photos.clusters.length === 0 ? (
            <EmptyBox title={t.emptyCleanTitle} desc={t.emptyCleanDesc} />
          ) : (
            photos.clusters.map((cluster) => {
              const bestRef =
                cluster.items.find((i) => i.keepRecommended) ?? cluster.items[0];
              return (
                <div key={cluster.id} className="glass-panel" style={{ padding: 16 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        className={
                          cluster.kind === "exact_duplicate"
                            ? "badge badge-caution"
                            : "badge badge-review"
                        }
                      >
                        {cluster.kind === "exact_duplicate" ? t.exactDuplicate : t.similarShot}
                      </span>
                      <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                        {cluster.items.length} photos
                      </span>
                    </div>
                    <span className="tabular-nums" style={{ fontSize: 13.5, fontWeight: 700 }}>
                      {formatBytes(cluster.wastedBytes, 1)} {t.wastedSpace}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(186px, 1fr))",
                      gap: 12,
                    }}
                  >
                    {cluster.items.map((item) => (
                      <MediaCard
                        key={item.path}
                        item={item}
                        checked={selectedPaths.has(item.path)}
                        onToggle={() => onTogglePath(item.path)}
                        onPreview={() =>
                          setCompareState({
                            item,
                            reference: bestRef && bestRef.path !== item.path ? bestRef : undefined,
                          })
                        }
                        onReveal={() => onReveal(item.path)}
                        t={t}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </>
      )}

      {subTab === "screenshots" && (
        <>
          {photos.screenshots.length === 0 ? (
            <EmptyBox title={t.emptyCleanTitle} desc={t.emptyCleanDesc} />
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(195px, 1fr))",
                gap: 12,
              }}
            >
              {photos.screenshots.map((item) => (
                <MediaCard
                  key={item.path}
                  item={item}
                  checked={selectedPaths.has(item.path)}
                  onToggle={() => onTogglePath(item.path)}
                  onPreview={() => setCompareState({ item })}
                  onReveal={() => onReveal(item.path)}
                  t={t}
                />
              ))}
            </div>
          )}
        </>
      )}

      {subTab === "heavy" && (
        <>
          {photos.heavyMedia.length === 0 ? (
            <EmptyBox title={t.emptyCleanTitle} desc={t.emptyCleanDesc} />
          ) : (
            <div className="glass-panel" style={{ padding: 8, display: "flex", flexDirection: "column", gap: 4 }}>
              {photos.heavyMedia.map((item) => {
                const checked = selectedPaths.has(item.path);
                return (
                  <div
                    key={item.path}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: checked ? "var(--accent-soft)" : "transparent",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <input
                        type="checkbox"
                        className="glass-checkbox"
                        checked={checked}
                        onChange={() => onTogglePath(item.path)}
                      />
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: "var(--glass-subtle)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "var(--accent)",
                          flexShrink: 0,
                        }}
                      >
                        {item.isVideo ? <Film size={16} /> : <ImageIcon size={16} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{item.name}</div>
                        <div style={{ fontSize: 11.5, color: "var(--text-tertiary)" }}>
                          {formatShortPath(item.parent, 65)}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => onReveal(item.path)}
                        title={t.revealInFolder}
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "var(--text-tertiary)",
                          cursor: "pointer",
                        }}
                      >
                        <FolderOpen size={14} />
                      </button>
                      <span className="tabular-nums" style={{ fontSize: 13.5, fontWeight: 700 }}>
                        {formatBytes(item.sizeBytes, 1)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {compareState && (
        <LightboxModal
          item={compareState.item}
          reference={compareState.reference}
          isSelected={selectedPaths.has(compareState.item.path)}
          onToggleSelect={() => onTogglePath(compareState.item.path)}
          onClose={() => setCompareState(null)}
          t={t}
        />
      )}
    </div>
  );
}

function MediaCard({
  item,
  checked,
  onToggle,
  onPreview,
  onReveal,
  t,
}: {
  item: MediaItem;
  checked: boolean;
  onToggle: () => void;
  onPreview: () => void;
  onReveal: () => void;
  t: Dictionary;
}) {
  const [thumb, setThumb] = useState<string>("");

  useEffect(() => {
    let active = true;
    if (!item.isVideo) {
      getMediaThumbnail(item.path)
        .then((url) => {
          if (active && url) setThumb(url);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [item.path, item.isVideo]);

  return (
    <div
      className="glass-panel"
      style={{
        borderRadius: 15,
        overflow: "hidden",
        borderColor: checked ? "var(--accent)" : undefined,
        boxShadow: checked ? "0 0 0 2px var(--accent-soft)" : undefined,
      }}
    >
      <div
        onClick={onPreview}
        style={{
          position: "relative",
          height: 136,
          background: "var(--glass-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          overflow: "hidden",
        }}
      >
        {thumb ? (
          <img
            src={thumb}
            alt={item.name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <ImageIcon size={24} style={{ color: "var(--text-tertiary)" }} />
        )}

        <div
          style={{ position: "absolute", top: 8, left: 8 }}
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="checkbox"
            className="glass-checkbox"
            checked={checked}
            onChange={onToggle}
          />
        </div>

        {item.keepRecommended && (
          <span
            className="badge badge-safe"
            style={{
              position: "absolute",
              bottom: 8,
              left: 8,
              backdropFilter: "blur(10px)",
            }}
          >
            {t.bestKeep}
          </span>
        )}

        {!item.keepRecommended && item.similarityPercent > 0 && (
          <span
            className="badge badge-neutral tabular-nums"
            style={{
              position: "absolute",
              bottom: 8,
              left: 8,
              backdropFilter: "blur(10px)",
            }}
          >
            {item.similarityPercent}% {t.similarity}
          </span>
        )}
      </div>

      <div style={{ padding: "10px 11px" }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginBottom: 4,
          }}
        >
          {item.name}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span className="tabular-nums" style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
            {formatBytes(item.sizeBytes, 1)}
            {item.width > 0 ? ` · ${item.width}×${item.height}` : ""}
          </span>
          <button
            type="button"
            onClick={onReveal}
            title={t.revealInFolder}
            style={{
              border: "none",
              background: "transparent",
              color: "var(--text-tertiary)",
              cursor: "pointer",
              padding: 2,
            }}
          >
            <FolderOpen size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

function LightboxModal({
  item,
  reference,
  isSelected,
  onToggleSelect,
  onClose,
  t,
}: {
  item: MediaItem;
  reference?: MediaItem;
  isSelected: boolean;
  onToggleSelect: () => void;
  onClose: () => void;
  t: Dictionary;
}) {
  const [thumb, setThumb] = useState<string>("");
  const [refThumb, setRefThumb] = useState<string>("");

  useEffect(() => {
    getMediaThumbnail(item.path).then(setThumb).catch(() => {});
    if (reference) {
      getMediaThumbnail(reference.path).then(setRefThumb).catch(() => {});
    }
  }, [item.path, reference]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 90,
        background: "var(--modal-backdrop)",
        backdropFilter: "blur(14px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
      onClick={onClose}
    >
      <div
        className="glass glass-text glass-modal animate-in"
        data-refract="0.8"
        data-refract-blur="14"
        style={{
          padding: 22,
          maxWidth: reference ? 860 : 660,
          width: "100%",
          position: "relative",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 700 }}>
            {reference ? t.compareDiffTitle : item.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 30,
              height: 30,
              borderRadius: 999,
              border: "none",
              background: "var(--glass-subtle)",
              color: "var(--text-primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={15} />
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: reference ? "1fr 1fr" : "1fr",
            gap: 14,
          }}
        >
          {reference && (
            <div>
              <div style={{ marginBottom: 6 }}>
                <span className="badge badge-safe">{t.compareBestLabel}</span>
              </div>
              <div
                style={{
                  height: 300,
                  borderRadius: 16,
                  background: "var(--glass-subtle)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  marginBottom: 8,
                }}
              >
                {refThumb ? (
                  <img src={refThumb} alt={reference.name} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                ) : (
                  <ImageIcon size={36} style={{ color: "var(--text-tertiary)" }} />
                )}
              </div>
              <div style={{ fontSize: 13, fontWeight: 620 }}>{reference.name}</div>
              <div className="tabular-nums" style={{ fontSize: 11.8, color: "var(--text-secondary)" }}>
                {formatBytes(reference.sizeBytes)}
                {reference.width > 0 ? ` · ${reference.width}×${reference.height}` : ""}
              </div>
            </div>
          )}

          <div>
            {reference && (
              <div style={{ marginBottom: 6 }}>
                <span className="badge badge-review">
                  {t.compareCandidateLabel}
                  {item.similarityPercent > 0 ? ` · ${item.similarityPercent}%` : ""}
                </span>
              </div>
            )}
            <div
              style={{
                height: 300,
                borderRadius: 16,
                background: "var(--glass-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                marginBottom: 8,
              }}
            >
              {thumb ? (
                <img src={thumb} alt={item.name} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
              ) : (
                <ImageIcon size={36} style={{ color: "var(--text-tertiary)" }} />
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 620 }}>{item.name}</div>
                <div className="tabular-nums" style={{ fontSize: 11.8, color: "var(--text-secondary)" }}>
                  {formatBytes(item.sizeBytes)}
                  {item.width > 0 ? ` · ${item.width}×${item.height}` : ""}
                </div>
              </div>
              <button
                type="button"
                className={isSelected ? "btn-danger-soft" : "btn-glass"}
                onClick={onToggleSelect}
              >
                {isSelected ? t.keepThisPhoto : t.selectForClean}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyBox({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="glass-panel" style={{ padding: 36, textAlign: "center" }}>
      <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>{title}</h3>
      <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>{desc}</p>
    </div>
  );
}
