# ShardClear v2.2 — NullShard

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Version-2.2.0_Regular_Liquid_Glass-0071E3.svg)](#)
[![Built with Rust & Tauri v2](https://img.shields.io/badge/Built%20with-Rust%20%2B%20Tauri%20v2-1D1D1F.svg)](https://v2.tauri.app/)
[![Platforms](https://img.shields.io/badge/Platforms-Windows%20%7C%20macOS%20(Intel%20%26%20Apple%20Silicon)%20%7C%20Linux-1D1D1F.svg)](#packaging--installers)

**ShardClear** is an open-source, cross-platform intelligent disk cleaner and storage optimizer from the **NullShard** ecosystem, written in **Rust (Tauri v2)** with Apple's **Regular Liquid Glass** interface (Light alabaster default + Obsidian dark mode, Slovak & English).

---

## What's New in v2.2.0
- **Official Apple Regular Liquid Glass Architecture** — Implements Apple's two-layer model: close-to-opaque milky **Regular Liquid Glass** (`--glass: 0.78` tint, 135° bevel rim, specular sheen, optical SVG displacement rim refraction, scroll-edge dissolve, and Reduced Transparency/Motion fallbacks) strictly on functional chrome (floating sidebar, uniform toolbar, selection dock, sheets), paired with crisp opaque grouped `--surface` cards and `0.5px` inset hairlines in the content layer.
- **v2.1.1 / v2.1.2 Highlights** — Automatic GitHub Updater with UAC `ShellExecuteW` elevation on Windows, and strict app/DLL exclusion rules in Duplicates & Large Files.

## Highlights from v2.0.0 — v2.1.0
- **Floating Detached Liquid Glass UI** — Detached translucent glass sidebar, scrolling under floating title & Spotlight (`Ctrl+K` / `⌘K`) capsules, optical caustic studio backdrop, cursor-tracked specular glass highlights, and native macOS `hudWindow` vibrancy.
- **Disk Lens (Visual Storage Map)** — Interactive proportional folder treemap + ranked drill-down explorer to find what consumes your drive space in seconds.
- **Dev Artifacts Scanner** — Safely detects rebuildable developer build folders (`target` next to `Cargo.toml`, `node_modules` next to `package.json`, `.venv`, `.next`, `DerivedData`) with project inactivity tracking.
- **3 Smart Select Profiles** — Switch instantaneously between **Conservative**, **Balanced**, and **Deep** pre-selection strategies.
- **Native Recycle Bin / Trash Inspector** — Inspects system Trash size and empties it safely in one click (`SHQueryRecycleBinW` / `SHEmptyRecycleBinW` on Windows, `~/.Trash` on macOS, XDG Trash on Linux).
- **Photo Side-by-Side Diff Lightbox** — Compare similar shots directly against the highest-quality recommended photo before deleting.
- **Persistent History & Exclusions** — Lifetime reclaimed space counter, cleanup history, and protected folder exclusions persisted locally in `<data_local_dir>/NullShard/ShardClear/state.json`.

---

## Features
- **Smart Scan** — One-click analysis across system & browser caches, large dormant files, similar photos, exact duplicates, dev builds, and Trash.
- **System & Cache** — Cleans OS temporary files, browser caches (without touching passwords, bookmarks, or history), GPU shader caches, logs, and package caches.
- **Large Files** — Size filters (`25 MB+` to `1 GB+`), category filters, and smart risk scoring.
- **Photos & Media** — Exact BLAKE3 + perceptual **dHash** visual similarity clustering, screenshots, and heavy media.
- **Exact Duplicates (BLAKE3)** — Fast 3-stage pipeline preserving the canonical original.
- **Applications** — Installed apps inventory, per-app cache cleaning, and native uninstallers.

---

## Local Development

```bash
npm install
npm run tauri dev
```

Run tests and production frontend checks:
```bash
cd src-tauri && cargo test
cd .. && npm run build
```

---

## Packaging & Installers

- **Windows (NSIS `.exe` / `.msi`)**: `powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1`
- **macOS (Intel `x86_64` `.dmg` & Apple Silicon `aarch64` `.dmg`)**: `./scripts/build-macos.sh`
- **Linux (`.deb`, `.rpm`, `.AppImage`)**: `./scripts/build-linux.sh`

GitHub Actions in `.github/workflows/release.yml` builds all 4 platform targets automatically on `v*` tags.

---

## License
Released under the [MIT License](LICENSE) © 2026 NullShard.
