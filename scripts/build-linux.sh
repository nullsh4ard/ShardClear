#!/usr/bin/env bash
set -euo pipefail

# Builds native Linux installers (.deb, .rpm, .AppImage) with desktop & menu integration
# Prerequisites on Debian/Ubuntu:
#   sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf rpm

npm ci
npm run build

npx tauri build --bundles deb,rpm,appimage

echo "Done! Installers available under src-tauri/target/release/bundle/{deb,rpm,appimage}/"
