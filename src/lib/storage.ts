const PREFIX = 'estelle.';

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  try {
    window.localStorage.setItem(PREFIX + key, value);
  } catch {
    /* Speicher voll oder blockiert — die Sitzung funktioniert weiter. */
  }
}

export function loadJson<T>(key: string, fallback: T): T {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  writeRaw(key, JSON.stringify(value));
}

export function getToken(): string {
  return readRaw('token') ?? '';
}

export function setToken(value: string): void {
  writeRaw('token', value.trim());
}

export function getEdits(repo: string): Record<string, string> {
  return loadJson<Record<string, string>>(`edits:${repo}`, {});
}

export function getEdit(repo: string, path: string): string | null {
  const edits = getEdits(repo);
  return typeof edits[path] === 'string' ? edits[path] : null;
}

export function setEdit(repo: string, path: string, text: string, original: string | null): void {
  const edits = getEdits(repo);
  if (original !== null && text === original) {
    delete edits[path];
  } else {
    edits[path] = text;
  }
  saveJson(`edits:${repo}`, edits);
}

export function clearEdits(repo: string): void {
  saveJson(`edits:${repo}`, {});
}

export function editedPaths(repo: string): string[] {
  return Object.keys(getEdits(repo));
}

export function getRecent(): string[] {
  return loadJson<string[]>('recent', []);
}

export function pushRecent(fullName: string): void {
  const list = getRecent().filter((r) => r !== fullName);
  list.unshift(fullName);
  saveJson('recent', list.slice(0, 6));
}

export function loadFlag(key: string, fallback: boolean): boolean {
  const raw = readRaw(`flag:${key}`);
  if (raw === null) return fallback;
  return raw === '1';
}

export function saveFlag(key: string, value: boolean): void {
  writeRaw(`flag:${key}`, value ? '1' : '0');
}
