use std::collections::HashSet;
use sysinfo::Disks;

use crate::models::{DriveInfo, SystemSummary};

pub fn list_drives() -> Vec<DriveInfo> {
    let disks = Disks::new_with_refreshed_list();
    let mut seen_mounts = HashSet::new();
    let mut result = Vec::new();

    for disk in disks.list() {
        let mount = disk.mount_point().to_string_lossy().to_string();
        if mount.is_empty() || !seen_mounts.insert(mount.clone()) {
            continue;
        }

        let fs = disk.file_system().to_string_lossy().to_string();
        let fs_lower = fs.to_lowercase();
        if matches!(
            fs_lower.as_str(),
            "tmpfs" | "devtmpfs" | "squashfs" | "overlay" | "proc" | "sysfs" | "autofs"
        ) {
            continue;
        }

        let total = disk.total_space();
        if total == 0 {
            continue;
        }
        let available = disk.available_space().min(total);
        let used = total.saturating_sub(available);
        let usage_percent = ((used as f64 / total as f64) * 1000.0).round() / 10.0;

        let raw_name = disk.name().to_string_lossy().trim().to_string();
        let display_name = if raw_name.is_empty() {
            mount.trim_end_matches(['\\', '/']).to_string()
        } else {
            raw_name
        };

        let is_system_drive = {
            #[cfg(windows)]
            {
                mount.to_lowercase().starts_with("c:")
            }
            #[cfg(not(windows))]
            {
                mount == "/" || mount == "/System/Volumes/Data"
            }
        };

        let disk_kind = format!("{:?}", disk.kind());

        result.push(DriveInfo {
            id: mount.clone(),
            name: if display_name.is_empty() {
                "System".to_string()
            } else {
                display_name
            },
            mount_point: mount,
            file_system: if fs.is_empty() { "Unknown".to_string() } else { fs },
            total_bytes: total,
            available_bytes: available,
            used_bytes: used,
            usage_percent,
            disk_kind,
            is_removable: disk.is_removable(),
            is_system_drive,
        });
    }

    result.sort_by(|a, b| {
        b.is_system_drive
            .cmp(&a.is_system_drive)
            .then_with(|| a.mount_point.cmp(&b.mount_point))
    });
    result
}

pub fn get_system_summary() -> SystemSummary {
    SystemSummary {
        os_name: sysinfo::System::name().unwrap_or_else(|| std::env::consts::OS.to_string()),
        os_version: sysinfo::System::os_version().unwrap_or_default(),
        arch: std::env::consts::ARCH.to_string(),
        host_name: sysinfo::System::host_name().unwrap_or_else(|| "Workstation".to_string()),
    }
}
