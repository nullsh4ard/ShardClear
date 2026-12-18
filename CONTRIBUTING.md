# Contributing to ShardClear

Thank you for helping improve **ShardClear** (part of the **NullShard** open-source ecosystem).

## Local Development

Prerequisites:
- [Rust](https://rustup.rs/) (stable toolchain)
- [Node.js](https://nodejs.org/) 20+
- Tauri v2 platform prerequisites ([Windows / macOS / Linux guide](https://v2.tauri.app/start/prerequisites/))

Run locally:
```bash
npm install
npm run tauri dev
```

## Running Tests & Checks

Before opening a pull request, please verify both Rust tests and the TypeScript/Vite build:

```bash
cd src-tauri
cargo test
cd ..
npm run build
```

## Guidelines
- Keep destructive actions safe: never bypass `safety::is_path_protected()` and keep Trash-first deletion as the default.
- Preserve both Light and Dark Apple Liquid Glass theme parity and both `sk` / `en` localization keys.
- Keep pull requests focused and include unit tests for any new scanning or safety rules.
