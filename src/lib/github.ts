import type { CommitInfo, ReleaseAsset, ReleaseInfo, RepoInfo, TreeEntry } from './types';
import { getToken } from './storage';

const API = 'https://api.github.com';
const RAW = 'https://raw.githubusercontent.com';

export class GithubError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'GithubError';
    this.status = status;
  }
}

type ApiRepo = {
  name: string;
  full_name: string;
  owner: { login: string };
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  html_url: string;
  default_branch: string;
  private: boolean;
  pushed_at: string;
  archived: boolean;
  topics?: string[];
  license: { spdx_id?: string | null; name?: string } | null;
};

type ApiTree = {
  tree: { path: string; type: string; size?: number }[];
  truncated: boolean;
};

type ApiRelease = {
  tag_name: string;
  name: string | null;
  published_at: string | null;
  prerelease: boolean;
  html_url: string;
  assets: { name: string; size: number; browser_download_url: string; download_count: number }[];
};

type ApiCommit = {
  sha: string;
  commit: { message: string; author: { name: string; date: string } | null };
};

function headers(): Record<string, string> {
  const h: Record<string, string> = { Accept: 'application/vnd.github+json' };
  const token = getToken();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function api<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, { headers: headers() });
  } catch {
    throw new GithubError('Netzwerkfehler — GitHub ist von hier aus nicht erreichbar.');
  }
  if (!res.ok) {
    if (res.status === 404) {
      throw new GithubError('Repository nicht gefunden. Ist es privat oder falsch geschrieben?', 404);
    }
    if (res.status === 403 || res.status === 429) {
      const remaining = res.headers.get('x-ratelimit-remaining');
      throw new GithubError(
        remaining === '0'
          ? 'GitHub-API-Limit erreicht. Hinterlege in den Einstellungen einen Personal Access Token.'
          : 'GitHub hat die Anfrage blockiert (Rate-Limit oder Zugriff).',
        res.status,
      );
    }
    if (res.status === 401) {
      throw new GithubError('Der hinterlegte GitHub-Token ist ungültig.', 401);
    }
    throw new GithubError(`GitHub antwortet mit Fehler ${res.status}.`, res.status);
  }
  return (await res.json()) as T;
}

export function parseRepoInput(raw: string): { owner: string; name: string; branch?: string } | null {
  let input = raw.trim();
  if (!input) return null;
  input = input
    .replace(/^git@github\.com:/i, '')
    .replace(/^ssh:\/\/git@github\.com\//i, '')
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^github\.com\//i, '');

  let branch: string | undefined;
  const hash = input.indexOf('#');
  if (hash >= 0) {
    branch = input.slice(hash + 1).trim() || undefined;
    input = input.slice(0, hash);
  }
  input = input.replace(/\.git$/i, '').replace(/\/+$/, '');
  const parts = input.split('/').filter(Boolean);
  if (parts.length < 2) return null;
  const [owner, name] = parts;
  if (!/^[\w.-]+$/.test(owner) || !/^[\w.-]+$/.test(name)) return null;
  return { owner, name, branch };
}

export async function fetchRepo(owner: string, name: string): Promise<RepoInfo> {
  const data = await api<ApiRepo>(`/repos/${owner}/${name}`);
  return {
    owner: data.owner.login,
    name: data.name,
    fullName: data.full_name,
    description: data.description ?? '',
    stars: data.stargazers_count,
    forks: data.forks_count,
    language: data.language,
    htmlUrl: data.html_url,
    defaultBranch: data.default_branch,
    private: data.private,
    pushedAt: data.pushed_at,
    license: data.license?.spdx_id ?? data.license?.name ?? null,
    archived: data.archived,
    topics: data.topics ?? [],
  };
}

export async function fetchTree(repo: RepoInfo, branch?: string): Promise<{ entries: TreeEntry[]; truncated: boolean }> {
  const ref = branch ?? repo.defaultBranch;
  const data = await api<ApiTree>(
    `/repos/${repo.owner}/${repo.name}/git/trees/${encodeURIComponent(ref)}?recursive=1`,
  );
  const entries: TreeEntry[] = [];
  for (const item of data.tree) {
    if (item.type !== 'blob' && item.type !== 'tree') continue;
    entries.push({ path: item.path, type: item.type, size: item.size });
  }
  return { entries, truncated: data.truncated };
}

export function rawUrl(repo: RepoInfo, path: string, branch?: string): string {
  const ref = branch ?? repo.defaultBranch;
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `${RAW}/${repo.owner}/${repo.name}/${encodeURIComponent(ref)}/${encoded}`;
}

export async function fetchRaw(repo: RepoInfo, path: string, branch?: string): Promise<string> {
  const res = await fetch(rawUrl(repo, path, branch), { cache: 'force-cache' });
  if (!res.ok) throw new GithubError(`Datei ${path} konnte nicht geladen werden (${res.status}).`, res.status);
  return res.text();
}

export async function fetchReleases(repo: RepoInfo): Promise<ReleaseInfo[]> {
  const data = await api<ApiRelease[]>(`/repos/${repo.owner}/${repo.name}/releases?per_page=10`);
  return data.map((release) => {
    const apks: ReleaseAsset[] = release.assets
      .filter((asset) => /\.(apk|aab)$/i.test(asset.name))
      .map((asset) => ({
        name: asset.name,
        size: asset.size,
        url: asset.browser_download_url,
        downloads: asset.download_count,
      }));
    return {
      tag: release.tag_name,
      name: release.name ?? release.tag_name,
      publishedAt: release.published_at ?? '',
      prerelease: release.prerelease,
      htmlUrl: release.html_url,
      apks,
    };
  });
}

export async function fetchBranches(repo: RepoInfo): Promise<string[]> {
  const data = await api<{ name: string }[]>(`/repos/${repo.owner}/${repo.name}/branches?per_page=100`);
  const names = data.map((branch) => branch.name);
  // Aktueller Branch zuerst, danach die restlichen Namen ohne Duplikate.
  return [...new Set([repo.defaultBranch, ...names])];
}

export async function fetchCommits(repo: RepoInfo, branch?: string): Promise<CommitInfo[]> {
  const ref = branch ? `&sha=${encodeURIComponent(branch)}` : '';
  const data = await api<ApiCommit[]>(`/repos/${repo.owner}/${repo.name}/commits?per_page=12${ref}`);
  return data.map((commit) => ({
    sha: commit.sha,
    message: commit.commit.message.split('\n')[0] ?? '',
    author: commit.commit.author?.name ?? 'Unbekannt',
    date: commit.commit.author?.date ?? '',
  }));
}

export type RateLimit = {
  limit: number;
  remaining: number;
  resetAt: string;
};

export async function fetchRateLimit(): Promise<RateLimit> {
  const data = await api<{ resources: { core: { limit: number; remaining: number; reset: number } } }>('/rate_limit');
  const core = data.resources.core;
  return {
    limit: core.limit,
    remaining: core.remaining,
    resetAt: new Date(core.reset * 1000).toISOString(),
  };
}
