#!/usr/bin/env bash
set -euo pipefail

# Builds native macOS .dmg installers for BOTH Apple Silicon (M1-M4) and Intel (x86_64)
rustup target add aarch64-apple-darwin x86_64-apple-darwin

npm ci
npm run build

echo "Building macOS Apple Silicon (aarch64) .dmg..."
npx tauri build --target aarch64-apple-darwin --config src-tauri/tauri.macos.conf.json --bundles dmg

echo "Building macOS Intel (x86_64) .dmg..."
npx tauri build --target x86_64-apple-darwin --config src-tauri/tauri.macos.conf.json --bundles dmg

echo "Done! Installers available under src-tauri/target/*/release/bundle/dmg/"
