export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = n;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  const digits = value < 10 && i > 0 ? 2 : value < 100 && i > 0 ? 1 : 0;
  return `${value.toFixed(digits).replace('.', ',')} ${units[i]}`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('de-DE').format(n);
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '—';
  const diff = Math.max(0, Date.now() - then);
  const min = Math.round(diff / 60000);
  if (min < 1) return 'gerade eben';
  if (min < 60) return `vor ${min} Min.`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `vor ${hours} Std.`;
  const days = Math.round(hours / 24);
  if (days < 31) return `vor ${days} Tg.`;
  const months = Math.round(days / 30);
  if (months < 12) return `vor ${months} Mon.`;
  return `vor ${Math.round(months / 12)} J.`;
}

export function timeUntil(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '—';
  const diff = Math.max(0, then - Date.now());
  const min = Math.ceil(diff / 60000);
  if (min < 1) return 'jetzt';
  if (min < 60) return `in ${min} Min.`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `in ${hours} Std.`;
  return `in ${Math.round(hours / 24)} Tg.`;
}

export function clock(date = new Date()): string {
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`;
}

export function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function hex(n: number, len: number): string {
  let out = Math.abs(n).toString(16);
  while (out.length < len) out = `0${out}`;
  return out.slice(0, len);
}

export function sha1ish(input: string): string {
  const parts: string[] = [];
  for (let i = 0; i < 5; i += 1) {
    parts.push(hex(stableHash(`${input}:${i}`), 8));
  }
  return parts.join('').slice(0, 40);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function downloadText(filename: string, text: string, type = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function prettyRepoName(name: string): string {
  return name
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
