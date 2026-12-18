use std::collections::{HashMap, HashSet};
use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Instant, UNIX_EPOCH};

use base64::Engine;
use image::imageops::FilterType;
use image::ImageFormat;
use rayon::prelude::*;
use tauri::{AppHandle, Emitter};
use walkdir::WalkDir;

use crate::models::{MediaCluster, MediaItem, PhotoScanResult, ScanProgressEvent};
use crate::safety::{choose_canonical_copy, is_path_protected, should_skip_scan_dir};
use crate::scanner::duplicates::hash_full_blake3;

const IMAGE_EXTS: &[&str] = &["jpg", "jpeg", "png", "webp", "bmp", "tiff", "gif"];
const VIDEO_EXTS: &[&str] = &["mp4", "mov", "mkv", "avi", "webm", "m4v"];

#[derive(Clone)]
struct RawImageEntry {
    path: PathBuf,
    size_bytes: u64,
    modified_ts: i64,
    width: u32,
    height: u32,
    dhash: Option<u64>,
    is_screenshot: bool,
}

fn is_screenshot_path(path: &Path) -> bool {
    let lower = path.to_string_lossy().to_lowercase();
    lower.contains("screenshot")
        || lower.contains("screen shot")
        || lower.contains("snimka")
        || lower.contains("snímka")
        || lower.contains("snimek")
        || lower.contains("\\screenshots\\")
        || lower.contains("/screenshots/")
}

/// Computes a 64-bit difference hash (dHash) over a 9x8 grayscale thumbnail.
pub fn compute_dhash(img: &image::DynamicImage) -> u64 {
    let gray = img.resize_exact(9, 8, FilterType::Triangle).to_luma8();
    let mut hash: u64 = 0;
    for y in 0..8u32 {
        for x in 0..8u32 {
            let left = gray.get_pixel(x, y).0[0];
            let right = gray.get_pixel(x + 1, y).0[0];
            if left > right {
                hash |= 1u64 << (y * 8 + x);
            }
        }
    }
    hash
}

fn hamming_distance(a: u64, b: u64) -> u32 {
    (a ^ b).count_ones()
}

fn media_search_roots(root: &Path) -> Vec<PathBuf> {
    // When scanning a drive root like C:\ or /, focus on user media libraries + chosen root non-OS folders
    // so photo scanning completes quickly without walking tens of thousands of tiny app asset PNGs.
    let is_win_root = {
        let s = root.to_string_lossy();
        s.len() <= 3 && s.contains(':')
    };
    let is_unix_root = root == Path::new("/");

    if is_win_root || is_unix_root {
        let mut roots = Vec::new();
        if let Some(p) = dirs::picture_dir() {
            if p.exists() {
                roots.push(p);
            }
        }
        if let Some(p) = dirs::download_dir() {
            if p.exists() {
                roots.push(p);
            }
        }
        if let Some(p) = dirs::desktop_dir() {
            if p.exists() {
                roots.push(p);
            }
        }
        if let Some(p) = dirs::video_dir() {
            if p.exists() {
                roots.push(p);
            }
        }
        if roots.is_empty() {
            roots.push(root.to_path_buf());
        }
        roots
    } else {
        vec![root.to_path_buf()]
    }
}

pub fn scan_photos_in_path(
    root: &Path,
    custom_exclusions: &[String],
    cancel: &AtomicBool,
    app: Option<&AppHandle>,
) -> PhotoScanResult {
    let search_roots = media_search_roots(root);
    let mut image_paths: Vec<(PathBuf, u64, i64)> = Vec::new();
    let mut heavy_videos: Vec<(PathBuf, u64, i64)> = Vec::new();
    let mut scanned_files: u64 = 0;
    let mut last_emit = Instant::now();

    for sr in search_roots {
        let walker = WalkDir::new(&sr)
            .follow_links(false)
            .into_iter()
            .filter_entry(|e| {
                if e.depth() == 0 {
                    return true;
                }
                if e.file_type().is_dir() {
                    if let Some(name) = e.file_name().to_str() {
                        let lower = name.to_lowercase();
                        if matches!(lower.as_str(), "node_modules" | "target" | ".git" | "cache" | "appdata") {
                            return false;
                        }
                    }
                    return !should_skip_scan_dir(e.path(), custom_exclusions);
                }
                true
            });

        for entry in walker.flatten() {
            if cancel.load(Ordering::Relaxed) {
                break;
            }
            if !entry.file_type().is_file() {
                continue;
            }
            scanned_files += 1;
            let p = entry.path();
            if is_path_protected(p, custom_exclusions) {
                continue;
            }
            let ext = p
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("")
                .to_lowercase();

            if let Ok(meta) = entry.metadata() {
                let size = meta.len();
                let modified_ts = meta
                    .modified()
                    .ok()
                    .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                    .map(|d| d.as_secs() as i64)
                    .unwrap_or(0);

                if IMAGE_EXTS.contains(&ext.as_str()) && size >= 20_000 {
                    image_paths.push((p.to_path_buf(), size, modified_ts));
                } else if VIDEO_EXTS.contains(&ext.as_str()) && size >= 50 * 1024 * 1024 {
                    heavy_videos.push((p.to_path_buf(), size, modified_ts));
                }
            }

            if let Some(handle) = app {
                if last_emit.elapsed().as_millis() >= 140 {
                    last_emit = Instant::now();
                    let _ = handle.emit(
                        "scan-progress",
                        ScanProgressEvent {
                            stage: "photos".to_string(),
                            current_path: p.to_string_lossy().to_string(),
                            scanned_files,
                            found_bytes: 0,
                            percent: 68,
                        },
                    );
                }
            }
        }
    }

    // Cap decoded images to keep perceptual hashing fast
    image_paths.sort_by(|a, b| b.1.cmp(&a.1));
    image_paths.truncate(2500);

    let decoded_entries: Vec<RawImageEntry> = image_paths
        .into_par_iter()
        .map(|(path, size_bytes, modified_ts)| {
            let is_screenshot = is_screenshot_path(&path);
            if cancel.load(Ordering::Relaxed) {
                return RawImageEntry {
                    path,
                    size_bytes,
                    modified_ts,
                    width: 0,
                    height: 0,
                    dhash: None,
                    is_screenshot,
                };
            }

            let mut width = 0;
            let mut height = 0;
            let mut dhash = None;

            if let Ok(reader) = image::ImageReader::open(&path) {
                if let Ok(with_fmt) = reader.with_guessed_format() {
                    if let Ok(img) = with_fmt.decode() {
                        width = img.width();
                        height = img.height();
                        dhash = Some(compute_dhash(&img));
                    }
                }
            }

            RawImageEntry {
                path,
                size_bytes,
                modified_ts,
                width,
                height,
                dhash,
                is_screenshot,
            }
        })
        .collect();

    let mut clusters: Vec<MediaCluster> = Vec::new();
    let mut clustered_paths: HashSet<PathBuf> = HashSet::new();

    // 1) Exact image duplicates grouped by byte size -> BLAKE3
    let mut by_size: HashMap<u64, Vec<&RawImageEntry>> = HashMap::new();
    for entry in &decoded_entries {
        by_size.entry(entry.size_bytes).or_default().push(entry);
    }

    for (size, group) in by_size {
        if group.len() < 2 {
            continue;
        }
        let mut by_hash: HashMap<String, Vec<&RawImageEntry>> = HashMap::new();
        for item in group {
            if let Some(h) = hash_full_blake3(&item.path) {
                by_hash.entry(h).or_default().push(item);
            }
        }
        for (hash, dup_items) in by_hash {
            if dup_items.len() < 2 {
                continue;
            }
            let raw_paths: Vec<PathBuf> = dup_items.iter().map(|i| i.path.clone()).collect();
            let keep_idx = choose_canonical_copy(&raw_paths);
            let wasted = size.saturating_mul((dup_items.len() - 1) as u64);

            let items = dup_items
                .iter()
                .enumerate()
                .map(|(idx, e)| {
                    clustered_paths.insert(e.path.clone());
                    let keep = idx == keep_idx;
                    MediaItem {
                        path: e.path.to_string_lossy().to_string(),
                        name: e
                            .path
                            .file_name()
                            .and_then(|n| n.to_str())
                            .unwrap_or("Photo")
                            .to_string(),
                        parent: e
                            .path
                            .parent()
                            .map(|p| p.to_string_lossy().to_string())
                            .unwrap_or_default(),
                        size_bytes: e.size_bytes,
                        width: e.width,
                        height: e.height,
                        modified_ts: e.modified_ts,
                        is_video: false,
                        is_screenshot: e.is_screenshot,
                        keep_recommended: keep,
                        similarity_percent: 100,
                        smart_selected: !keep,
                        smart_reason_key: if keep {
                            "photo_keep_original".to_string()
                        } else {
                            "photo_exact_duplicate".to_string()
                        },
                    }
                })
                .collect();

            clusters.push(MediaCluster {
                id: format!("exact_{}", &hash[..10]),
                kind: "exact_duplicate".to_string(),
                wasted_bytes: wasted,
                items,
            });
        }
    }

    // 2) Visual similarity clustering via dHash Hamming distance <= 6
    let unclustered: Vec<&RawImageEntry> = decoded_entries
        .iter()
        .filter(|e| !clustered_paths.contains(&e.path) && e.dhash.is_some())
        .collect();

    let mut visited = vec![false; unclustered.len()];
    for i in 0..unclustered.len() {
        if visited[i] {
            continue;
        }
        let h_i = unclustered[i].dhash.unwrap();
        let mut group_indices = vec![i];

        for j in (i + 1)..unclustered.len() {
            if visited[j] {
                continue;
            }
            let h_j = unclustered[j].dhash.unwrap();
            let dist = hamming_distance(h_i, h_j);
            if dist <= 6 {
                visited[j] = true;
                group_indices.push(j);
            }
        }

        if group_indices.len() >= 2 {
            visited[i] = true;
            // Pick highest pixel count, tie-break by largest file size
            let mut best_pos = 0usize;
            let mut best_score = 0u64;
            for (pos, &idx) in group_indices.iter().enumerate() {
                let e = unclustered[idx];
                let pixels = (e.width as u64) * (e.height as u64);
                let score = pixels.saturating_mul(1000).saturating_add(e.size_bytes / 1024);
                if score > best_score {
                    best_score = score;
                    best_pos = pos;
                }
            }

            let best_hash = unclustered[group_indices[best_pos]].dhash.unwrap();
            let mut wasted = 0u64;
            let items: Vec<MediaItem> = group_indices
                .iter()
                .enumerate()
                .map(|(pos, &idx)| {
                    let e = unclustered[idx];
                    let keep = pos == best_pos;
                    if !keep {
                        wasted = wasted.saturating_add(e.size_bytes);
                    }
                    let dist = hamming_distance(best_hash, e.dhash.unwrap());
                    let similarity = (100u32.saturating_sub(dist * 3)).max(75) as u8;
                    MediaItem {
                        path: e.path.to_string_lossy().to_string(),
                        name: e
                            .path
                            .file_name()
                            .and_then(|n| n.to_str())
                            .unwrap_or("Photo")
                            .to_string(),
                        parent: e
                            .path
                            .parent()
                            .map(|p| p.to_string_lossy().to_string())
                            .unwrap_or_default(),
                        size_bytes: e.size_bytes,
                        width: e.width,
                        height: e.height,
                        modified_ts: e.modified_ts,
                        is_video: false,
                        is_screenshot: e.is_screenshot,
                        keep_recommended: keep,
                        similarity_percent: similarity,
                        smart_selected: !keep,
                        smart_reason_key: if keep {
                            "photo_best_quality".to_string()
                        } else {
                            "photo_similar_shot".to_string()
                        },
                    }
                })
                .collect();

            clusters.push(MediaCluster {
                id: format!("sim_{:x}", h_i),
                kind: "similar_visual".to_string(),
                wasted_bytes: wasted,
                items,
            });
        }
    }

    clusters.sort_by(|a, b| b.wasted_bytes.cmp(&a.wasted_bytes));
    clusters.truncate(120);

    // 3) Screenshots list
    let mut screenshots: Vec<MediaItem> = decoded_entries
        .iter()
        .filter(|e| e.is_screenshot)
        .map(|e| MediaItem {
            path: e.path.to_string_lossy().to_string(),
            name: e
                .path
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("Screenshot")
                .to_string(),
            parent: e
                .path
                .parent()
                .map(|p| p.to_string_lossy().to_string())
                .unwrap_or_default(),
            size_bytes: e.size_bytes,
            width: e.width,
            height: e.height,
            modified_ts: e.modified_ts,
            is_video: false,
            is_screenshot: true,
            keep_recommended: false,
            similarity_percent: 0,
            smart_selected: false,
            smart_reason_key: "photo_screenshot".to_string(),
        })
        .collect();
    screenshots.sort_by(|a, b| b.size_bytes.cmp(&a.size_bytes));
    screenshots.truncate(200);

    // 4) Heavy Media (videos > 50MB + photos > 5MB)
    let mut heavy_media: Vec<MediaItem> = heavy_videos
        .into_iter()
        .map(|(p, size, ts)| MediaItem {
            path: p.to_string_lossy().to_string(),
            name: p
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("Video")
                .to_string(),
            parent: p
                .parent()
                .map(|par| par.to_string_lossy().to_string())
                .unwrap_or_default(),
            size_bytes: size,
            width: 0,
            height: 0,
            modified_ts: ts,
            is_video: true,
            is_screenshot: false,
            keep_recommended: false,
            similarity_percent: 0,
            smart_selected: false,
            smart_reason_key: "media_heavy_video".to_string(),
        })
        .collect();

    for e in &decoded_entries {
        if e.size_bytes >= 5 * 1024 * 1024 {
            heavy_media.push(MediaItem {
                path: e.path.to_string_lossy().to_string(),
                name: e
                    .path
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or("Photo")
                    .to_string(),
                parent: e
                    .path
                    .parent()
                    .map(|p| p.to_string_lossy().to_string())
                    .unwrap_or_default(),
                size_bytes: e.size_bytes,
                width: e.width,
                height: e.height,
                modified_ts: e.modified_ts,
                is_video: false,
                is_screenshot: e.is_screenshot,
                keep_recommended: false,
                similarity_percent: 0,
                smart_selected: false,
                smart_reason_key: "media_heavy_photo".to_string(),
            });
        }
    }

    heavy_media.sort_by(|a, b| b.size_bytes.cmp(&a.size_bytes));
    heavy_media.truncate(200);

    let cluster_wasted: u64 = clusters.iter().map(|c| c.wasted_bytes).sum();
    let screenshot_bytes: u64 = screenshots.iter().map(|s| s.size_bytes).sum();
    let smart_selected_bytes: u64 = clusters
        .iter()
        .flat_map(|c| c.items.iter())
        .filter(|i| i.smart_selected)
        .map(|i| i.size_bytes)
        .sum();

    PhotoScanResult {
        clusters,
        screenshots,
        heavy_media,
        total_reclaimable_bytes: cluster_wasted.saturating_add(screenshot_bytes),
        smart_selected_bytes,
    }
}

pub fn generate_thumbnail_data_url(path: &Path) -> Result<String, String> {
    let reader = image::ImageReader::open(path)
        .map_err(|e| e.to_string())?
        .with_guessed_format()
        .map_err(|e| e.to_string())?;
    let img = reader.decode().map_err(|e| e.to_string())?;
    let thumb = img.thumbnail(320, 320);

    let mut buf = Cursor::new(Vec::new());
    thumb
        .write_to(&mut buf, ImageFormat::Jpeg)
        .map_err(|e| e.to_string())?;
    let encoded = base64::engine::general_purpose::STANDARD.encode(buf.into_inner());
    Ok(format!("data:image/jpeg;base64,{encoded}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{ImageBuffer, Rgb};

    #[test]
    fn dhash_matches_for_nearly_identical_images() {
        let mut img_a = ImageBuffer::<Rgb<u8>, Vec<u8>>::new(64, 64);
        let mut img_b = ImageBuffer::<Rgb<u8>, Vec<u8>>::new(64, 64);

        for y in 0..64 {
            for x in 0..64 {
                let v = ((x * 4 + y * 2) % 255) as u8;
                img_a.put_pixel(x, y, Rgb([v, v.saturating_add(10), 120]));
                // Slight brightness variation
                img_b.put_pixel(x, y, Rgb([v.saturating_add(3), v.saturating_add(12), 122]));
            }
        }

        let ha = compute_dhash(&image::DynamicImage::ImageRgb8(img_a));
        let hb = compute_dhash(&image::DynamicImage::ImageRgb8(img_b));
        assert!(hamming_distance(ha, hb) <= 4);
    }
}
