# Security Policy

## Safety Architecture
ShardClear is designed to prevent accidental system damage:
- **Protected Path Guard (`src-tauri/src/safety.rs`)**: Critical OS directories (e.g., `C:\Windows\System32`, `C:\Program Files`, `/System`, `/usr`, `/bin`, `/etc`, drive roots, and user home roots) and user-configured exclusions are blocked at the backend layer prior to any deletion.
- **Trash-First Deletion**: By default, ShardClear moves items to the OS Trash / Recycle Bin (`trash` crate) rather than unlinking them permanently.
- **No Telemetry or Network Uploads**: All file scanning, BLAKE3 hashing, and perceptual image hashing run 100% locally on your device.

## Reporting a Vulnerability
If you discover a path-safety bypass, privilege escalation issue, or uninstaller command-injection bug, please open a private security advisory on GitHub or contact **NullShard** directly before disclosing publicly.
