export function formatBytes(bytes: number, decimals = 2): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  const val = bytes / Math.pow(k, i);
  return `${val.toFixed(i === 0 ? 0 : dm)} ${sizes[i]}`;
}

export function formatShortPath(fullPath: string, maxLen = 58): string {
  if (fullPath.length <= maxLen) return fullPath;
  const sep = fullPath.includes("\\") ? "\\" : "/";
  const parts = fullPath.split(sep).filter(Boolean);
  if (parts.length <= 3) return fullPath;
  return `${parts[0]}${sep}…${sep}${parts.slice(-2).join(sep)}`;
}
