use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};

use rayon::prelude::*;
use walkdir::WalkDir;

use crate::models::StorageNode;
use crate::safety::should_skip_scan_dir;

const MAX_CHILDREN_PER_NODE: usize = 14;

fn measure_flat(path: &Path, custom_exclusions: &[String], cancel: &AtomicBool) -> (u64, u64) {
    let mut size = 0u64;
    let mut count = 0u64;
    let walker = WalkDir::new(path)
        .follow_links(false)
        .into_iter()
        .filter_entry(|e| {
            if e.depth() == 0 {
                return true;
            }
            if e.file_type().is_dir() {
                return !should_skip_scan_dir(e.path(), custom_exclusions);
            }
            true
        });

    for entry in walker.flatten() {
        if cancel.load(Ordering::Relaxed) {
            break;
        }
        if entry.file_type().is_file() {
            if let Ok(m) = entry.metadata() {
                size = size.saturating_add(m.len());
                count += 1;
            }
        }
    }
    (size, count)
}

fn build_node_recursive(
    path: &Path,
    depth: usize,
    max_depth: usize,
    custom_exclusions: &[String],
    cancel: &AtomicBool,
) -> StorageNode {
    let name = path
        .file_name()
        .and_then(|n| n.to_str())
        .filter(|s| !s.is_empty())
        .map(|s| s.to_string())
        .unwrap_or_else(|| path.to_string_lossy().to_string());

    if cancel.load(Ordering::Relaxed) {
        return StorageNode {
            name,
            path: path.to_string_lossy().to_string(),
            size_bytes: 0,
            file_count: 0,
            is_dir: path.is_dir(),
            children: Vec::new(),
        };
    }

    if path.is_file() {
        let sz = fs::symlink_metadata(path).map(|m| m.len()).unwrap_or(0);
        return StorageNode {
            name,
            path: path.to_string_lossy().to_string(),
            size_bytes: sz,
            file_count: 1,
            is_dir: false,
            children: Vec::new(),
        };
    }

    if depth >= max_depth {
        let (size_bytes, file_count) = measure_flat(path, custom_exclusions, cancel);
        return StorageNode {
            name,
            path: path.to_string_lossy().to_string(),
            size_bytes,
            file_count,
            is_dir: true,
            children: Vec::new(),
        };
    }

    let entries: Vec<_> = match fs::read_dir(path) {
        Ok(rd) => rd.flatten().map(|e| e.path()).collect(),
        Err(_) => Vec::new(),
    };

    let mut children: Vec<StorageNode> = if depth == 0 {
        entries
            .into_par_iter()
            .filter_map(|child| {
                if cancel.load(Ordering::Relaxed) {
                    return None;
                }
                if child.is_dir() && should_skip_scan_dir(&child, custom_exclusions) {
                    return None;
                }
                let node = build_node_recursive(&child, depth + 1, max_depth, custom_exclusions, cancel);
                if node.size_bytes == 0 {
                    None
                } else {
                    Some(node)
                }
            })
            .collect()
    } else {
        entries
            .into_iter()
            .filter_map(|child| {
                if cancel.load(Ordering::Relaxed) {
                    return None;
                }
                if child.is_dir() && should_skip_scan_dir(&child, custom_exclusions) {
                    return None;
                }
                let node = build_node_recursive(&child, depth + 1, max_depth, custom_exclusions, cancel);
                if node.size_bytes == 0 {
                    None
                } else {
                    Some(node)
                }
            })
            .collect()
    };

    children.sort_by(|a, b| b.size_bytes.cmp(&a.size_bytes));

    let total_size: u64 = children.iter().map(|c| c.size_bytes).sum();
    let total_files: u64 = children.iter().map(|c| c.file_count).sum();

    if children.len() > MAX_CHILDREN_PER_NODE {
        let rest: Vec<StorageNode> = children.drain(MAX_CHILDREN_PER_NODE..).collect();
        let other_size: u64 = rest.iter().map(|c| c.size_bytes).sum();
        let other_files: u64 = rest.iter().map(|c| c.file_count).sum();
        if other_size > 0 {
            children.push(StorageNode {
                name: format!("Other ({} items)", rest.len()),
                path: path.to_string_lossy().to_string(),
                size_bytes: other_size,
                file_count: other_files,
                is_dir: false,
                children: Vec::new(),
            });
        }
    }

    StorageNode {
        name,
        path: path.to_string_lossy().to_string(),
        size_bytes: total_size,
        file_count: total_files,
        is_dir: true,
        children,
    }
}

pub fn scan_storage_map(
    root: &Path,
    max_depth: usize,
    custom_exclusions: &[String],
    cancel: &AtomicBool,
) -> StorageNode {
    build_node_recursive(root, 0, max_depth.clamp(1, 4), custom_exclusions, cancel)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    #[test]
    fn aggregates_folder_sizes_accurately() {
        let dir = std::env::temp_dir().join("shardclear_storagemap_test");
        let _ = fs::remove_dir_all(&dir);
        let sub_a = dir.join("heavy");
        let sub_b = dir.join("light");
        fs::create_dir_all(&sub_a).unwrap();
        fs::create_dir_all(&sub_b).unwrap();

        fs::File::create(sub_a.join("a.bin"))
            .unwrap()
            .write_all(&vec![1u8; 4096])
            .unwrap();
        fs::File::create(sub_b.join("b.bin"))
            .unwrap()
            .write_all(&vec![2u8; 1024])
            .unwrap();

        let cancel = AtomicBool::new(false);
        let tree = scan_storage_map(&dir, 2, &[], &cancel);

        assert_eq!(tree.size_bytes, 5120);
        assert_eq!(tree.file_count, 2);
        assert_eq!(tree.children.len(), 2);
        assert_eq!(tree.children[0].name, "heavy");
        assert_eq!(tree.children[0].size_bytes, 4096);

        let _ = fs::remove_dir_all(&dir);
    }
}
