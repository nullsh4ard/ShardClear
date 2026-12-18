# ShardClear — NullShard

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Built with Rust & Tauri v2](https://img.shields.io/badge/Built%20with-Rust%20%2B%20Tauri%20v2-0071E3.svg)](https://v2.tauri.app/)
[![Platforms](https://img.shields.io/badge/Platforms-Windows%20%7C%20macOS%20(Intel%20%26%20Apple%20Silicon)%20%7C%20Linux-1D1D1F.svg)](#packaging--installers)

**ShardClear** is an open-source, cross-platform intelligent disk cleaner and storage optimizer from the **NullShard** ecosystem, written in **Rust (Tauri v2)** with an **Apple Liquid Glass** interface (Light alabaster default + Dark obsidian mode, Slovak & English).

---

## Features
- **Smart Scan** — One-click analysis across system & browser caches, large dormant files, similar photos, and exact duplicates with intelligent pre-selection of safe items.
- **System & Cache** — Cleans OS temporary files, browser caches (without touching passwords, bookmarks, or history), GPU shader caches, logs, and package caches.
- **Large Files** — Size filters (`25 MB+` to `1 GB+`), category filters, and smart risk scoring (flagging forgotten installers, dormant downloads, and diagnostic dumps while protecting personal documents).
- **Photos & Media** — Detects exact image duplicates (BLAKE3) and visually similar shots via perceptual **dHash**, highlights the highest-resolution copy to keep, and isolates screenshots and heavy videos.
- **Exact Duplicates (BLAKE3)** — Fast 3-stage pipeline (file size → 8 KB prefix hash → full BLAKE3) that preserves the canonical original.
- **Applications** — Lists installed apps (Windows Registry, macOS `.app` bundles, Linux `.desktop`), measures per-app caches, and launches native uninstallers.
- **Safety First** — Hardcoded critical OS path protection, custom folder exclusions, and Trash-first deletion by default.

---

## Architecture
- **Backend (`src-tauri/src/`)**: Rust (`sysinfo`, `walkdir`, `rayon`, `blake3`, `image`, `trash`, `winreg` / `plist`)
- **Frontend (`src/`)**: React 18, TypeScript, Vite 6, custom Apple Liquid Glass design tokens (`src/styles/liquid-glass.css`)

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

- **Windows (NSIS `.exe` / `.msi`)**: `powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1` (Start Menu shortcut, Desktop shortcut, Add/Remove Programs uninstaller)
- **macOS (Intel `x86_64` `.dmg` & Apple Silicon `aarch64` `.dmg`)**: `./scripts/build-macos.sh`
- **Linux (`.deb`, `.rpm`, `.AppImage`)**: `./scripts/build-linux.sh` (native desktop entry integration)

GitHub Actions in `.github/workflows/release.yml` builds all 4 platform targets automatically on `v*` tags.

---

## License
Released under the [MIT License](LICENSE) © 2026 NullShard.
