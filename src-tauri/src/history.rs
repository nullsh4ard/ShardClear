use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::models::{CleanHistoryEntry, CleanReport, PersistedState};

pub fn default_state_path() -> PathBuf {
    let base = dirs::data_local_dir()
        .or_else(dirs::config_dir)
        .unwrap_or_else(std::env::temp_dir);
    base.join("NullShard").join("ShardClear").join("state.json")
}

pub fn load_state_from(path: &Path) -> PersistedState {
    if let Ok(raw) = fs::read_to_string(path) {
        if let Ok(parsed) = serde_json::from_str::<PersistedState>(&raw) {
            return parsed;
        }
    }
    PersistedState::default()
}

pub fn save_state_to(path: &Path, state: &PersistedState) {
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(json) = serde_json::to_string_pretty(state) {
        let _ = fs::write(path, json);
    }
}

pub fn load_state() -> PersistedState {
    load_state_from(&default_state_path())
}

pub fn save_state(state: &PersistedState) {
    save_state_to(&default_state_path(), state);
}

pub fn record_cleanup(state: &mut PersistedState, report: &CleanReport, target_path: &str) {
    if report.freed_bytes == 0 && report.removed_count == 0 {
        return;
    }
    let timestamp_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);

    state.lifetime_freed_bytes = state
        .lifetime_freed_bytes
        .saturating_add(report.freed_bytes);

    state.history.insert(
        0,
        CleanHistoryEntry {
            id: format!("clean_{timestamp_ms}"),
            timestamp_ms,
            freed_bytes: report.freed_bytes,
            removed_count: report.removed_count,
            used_trash: report.used_trash,
            target_path: target_path.to_string(),
        },
    );
    state.history.truncate(25);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn persists_and_reloads_state_roundtrip() {
        let dir = std::env::temp_dir().join("shardclear_history_test");
        let _ = fs::remove_dir_all(&dir);
        let file = dir.join("state.json");

        let mut state = PersistedState {
            exclusions: vec!["D:\\Vault".to_string()],
            history: vec![],
            lifetime_freed_bytes: 0,
            auto_check_updates: true,
        };
        let report = CleanReport {
            freed_bytes: 512_000_000,
            removed_count: 14,
            failed: vec![],
            duration_ms: 120,
            used_trash: true,
        };
        record_cleanup(&mut state, &report, "C:\\");
        save_state_to(&file, &state);

        let loaded = load_state_from(&file);
        assert_eq!(loaded.lifetime_freed_bytes, 512_000_000);
        assert_eq!(loaded.exclusions, vec!["D:\\Vault".to_string()]);
        assert_eq!(loaded.history.len(), 1);
        assert_eq!(loaded.history[0].removed_count, 14);

        let _ = fs::remove_dir_all(&dir);
    }
}
