export type ConnectorId = 'github' | 'actions' | 'firebase' | 'supabase' | 'sentry' | 'slack';

export type ConnectorField = {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
  required?: boolean;
  hint?: string;
};

export type ConnectorInfo = {
  id: ConnectorId;
  name: string;
  tagline: string;
  description: string;
  docs: string;
  scope: string;
  fields: ConnectorField[];
};

export type ConnectorConfig = Record<string, string>;

export type ConnectedInfo = {
  config: ConnectorConfig;
  connectedAt: string;
  account?: string;
  verifiedAt?: string;
};

export type ConnectorsState = Partial<Record<ConnectorId, ConnectedInfo>>;

export type ConnectorTest = {
  ok: boolean;
  message: string;
  account?: string;
  /** Der Dienst hat die Zugangsdaten abgelehnt (nicht: Netzwerk oder CORS). */
  authFailed?: boolean;
};

export const CONNECTORS: ConnectorInfo[] = [
  {
    id: 'github',
    name: 'GitHub',
    tagline: 'Repositories, Dateien und Rate-Limit',
    description:
      'Derselbe Zugang, den Estelle für den Import nutzt: mit Token steigt das API-Limit und private Repositories werden lesbar.',
    docs: 'https://github.com/settings/tokens',
    scope: 'Der Token wird lokal gespeichert und nur an api.github.com gesendet.',
    fields: [
      {
        key: 'token',
        label: 'Personal Access Token',
        placeholder: 'github_pat_… oder ghp_…',
        secret: true,
        required: true,
        hint: 'Fein granulierter Token mit Lesezugriff auf Contents und Metadata.',
      },
    ],
  },
  {
    id: 'actions',
    name: 'GitHub Actions',
    tagline: 'Workflows prüfen und Builds auslösen',
    description:
      'Prüft die Workflows eines Repositories. Echte APKs entstehen über den generierten android.yml-Workflow und die Artefakte des Laufs.',
    docs: 'https://docs.github.com/rest/actions',
    scope: 'Benötigt einen Token mit Actions-Leserecht; Anfragen gehen direkt an die GitHub-API.',
    fields: [
      {
        key: 'repository',
        label: 'Repository',
        placeholder: 'owner/repo',
        required: true,
      },
      {
        key: 'token',
        label: 'Token mit Actions-Zugriff',
        placeholder: 'github_pat_…',
        secret: true,
        required: true,
      },
    ],
  },
  {
    id: 'firebase',
    name: 'Firebase',
    tagline: 'Firestore und Projekt-Konfiguration',
    description:
      'Verbindet ein Firebase-Projekt, damit Crashlytics, Analytics und Firestore-Zugriffe im Projekt nachvollziehbar bleiben.',
    docs: 'https://console.firebase.google.com',
    scope: 'Der Web-API-Key ist öffentlich gedacht, bleibt hier aber trotzdem lokal gespeichert.',
    fields: [
      {
        key: 'projectId',
        label: 'Projekt-ID',
        placeholder: 'mein-projekt-1234',
        required: true,
      },
      {
        key: 'apiKey',
        label: 'Web-API-Key',
        placeholder: 'AIza…',
        secret: true,
        required: true,
        hint: 'Firebase-Konsole → Projekteinstellungen → Allgemein → Web-App.',
      },
    ],
  },
  {
    id: 'supabase',
    name: 'Supabase',
    tagline: 'Postgres, Auth und Storage',
    description:
      'Für Apps, die statt Firebase Supabase nutzen: Projekt-URL und anon key verbinden die REST-Schnittstelle mit dem Projekt.',
    docs: 'https://supabase.com/dashboard/project/_/settings/api',
    scope: 'Der anon key ist für Clients gedacht; Row Level Security bleibt die eigentliche Absicherung.',
    fields: [
      {
        key: 'url',
        label: 'Projekt-URL',
        placeholder: 'https://abcdefgh.supabase.co',
        required: true,
      },
      {
        key: 'key',
        label: 'anon public key',
        placeholder: 'eyJhbGciOi…',
        secret: true,
        required: true,
      },
    ],
  },
  {
    id: 'sentry',
    name: 'Sentry',
    tagline: 'Abstürze und Performance-Fehler',
    description:
      'Verbindet Sentry, damit Crash-Berichte und ANR-Meldungen aus der App einem Projekt zugeordnet werden können.',
    docs: 'https://sentry.io/settings/account/api/auth-tokens/',
    scope: 'Der Auth-Token wird nur für Leseanfragen an die Sentry-API verwendet.',
    fields: [
      {
        key: 'token',
        label: 'Auth-Token',
        placeholder: 'sntrys_…',
        secret: true,
        required: true,
        hint: 'Organisations-Token mit project:read.',
      },
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    tagline: 'Build- und Release-Benachrichtigungen',
    description:
      'Meldet Build-Ergebnisse und neue Releases in einen Kanal. Der Bot-Token wird für auth.test und spätere Nachrichten genutzt.',
    docs: 'https://api.slack.com/apps',
    scope: 'Der Bot-Token bleibt lokal; der Verbindungstest ruft nur auth.test auf.',
    fields: [
      {
        key: 'token',
        label: 'Bot-Token',
        placeholder: 'xoxb-…',
        secret: true,
        required: true,
        hint: 'Bot mit den Scopes chat:write und team:read.',
      },
    ],
  },
];

export function connectorById(id: ConnectorId): ConnectorInfo {
  const connector = CONNECTORS.find((entry) => entry.id === id);
  if (!connector) throw new Error(`Unbekannter Connector: ${id}`);
  return connector;
}

export function emptyConfig(connector: ConnectorInfo): ConnectorConfig {
  const config: ConnectorConfig = {};
  for (const field of connector.fields) config[field.key] = '';
  return config;
}

const TIMEOUT_MS = 12000;

async function request(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function networkMessage(): string {
  return 'Der Browser konnte den Dienst nicht direkt erreichen (Netzwerk oder CORS). Die Zugangsdaten sind gespeichert und können in CI oder auf einem Server genutzt werden.';
}

function value(config: ConnectorConfig, key: string): string {
  return (config[key] ?? '').trim();
}

export async function testConnector(id: ConnectorId, config: ConnectorConfig): Promise<ConnectorTest> {
  try {
    switch (id) {
      case 'github':
        return await testGithub(value(config, 'token'));
      case 'actions':
        return await testActions(value(config, 'repository'), value(config, 'token'));
      case 'firebase':
        return await testFirebase(value(config, 'projectId'), value(config, 'apiKey'));
      case 'supabase':
        return await testSupabase(value(config, 'url'), value(config, 'key'));
      case 'sentry':
        return await testSentry(value(config, 'token'));
      case 'slack':
        return await testSlack(value(config, 'token'));
    }
  } catch {
    return { ok: false, message: networkMessage() };
  }
}

async function testGithub(token: string): Promise<ConnectorTest> {
  if (!token) return { ok: false, message: 'Bitte einen GitHub-Token eintragen.' };
  const response = await request('https://api.github.com/user', {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (response.status === 401) return { ok: false, message: 'GitHub lehnt den Token ab (HTTP 401).', authFailed: true };
  if (response.status === 403) return { ok: false, message: 'GitHub blockiert die Anfrage (HTTP 403).', authFailed: true };
  if (!response.ok) return { ok: false, message: `GitHub antwortet mit HTTP ${response.status}.` };
  const data = (await response.json()) as { login?: string; name?: string };
  const account = data.login ?? 'GitHub-Nutzer';
  return { ok: true, message: `Verbunden als ${account}.`, account };
}

async function testActions(repository: string, token: string): Promise<ConnectorTest> {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) {
    return { ok: false, message: 'Repository bitte als owner/repo angeben.' };
  }
  if (!token) return { ok: false, message: 'Bitte einen Token mit Actions-Zugriff eintragen.' };
  const response = await request(`https://api.github.com/repos/${repository}/actions/workflows?per_page=100`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (response.status === 404) {
    return { ok: false, message: 'Repository nicht gefunden oder für diesen Token nicht sichtbar (HTTP 404).' };
  }
  if (response.status === 401) return { ok: false, message: 'GitHub lehnt den Token ab (HTTP 401).', authFailed: true };
  if (!response.ok) return { ok: false, message: `GitHub antwortet mit HTTP ${response.status}.` };
  const data = (await response.json()) as { total_count?: number };
  return {
    ok: true,
    message: `${data.total_count ?? 0} Workflow(s) in ${repository} sichtbar.`,
    account: repository,
  };
}

async function testFirebase(projectId: string, apiKey: string): Promise<ConnectorTest> {
  if (!/^[a-z0-9][a-z0-9-]{2,40}$/.test(projectId)) {
    return { ok: false, message: 'Projekt-ID sieht ungültig aus (klein, Ziffern, Bindestriche).' };
  }
  if (!apiKey) return { ok: false, message: 'Bitte den Web-API-Key eintragen.' };
  const response = await request(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents?pageSize=1&key=${encodeURIComponent(apiKey)}`,
  );
  const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
  if (!response.ok) {
    return {
      ok: false,
      message: data?.error?.message ?? `Firebase antwortet mit HTTP ${response.status}.`,
    };
  }
  return { ok: true, message: `Firestore von ${projectId} erreichbar.`, account: projectId };
}

async function testSupabase(url: string, key: string): Promise<ConnectorTest> {
  const clean = url.replace(/\/+$/, '');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(clean)) {
    return { ok: false, message: 'Bitte die Projekt-URL als https://<projekt>.supabase.co eintragen.' };
  }
  if (!key) return { ok: false, message: 'Bitte den anon public key eintragen.' };
  const response = await request(`${clean}/rest/v1/`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (response.status === 401 || response.status === 403) {
    return { ok: false, message: 'Supabase lehnt den anon key ab (HTTP 401/403).', authFailed: true };
  }
  if (!response.ok) return { ok: false, message: `Supabase antwortet mit HTTP ${response.status}.` };
  return { ok: true, message: 'REST-API erreichbar, OpenAPI-Spezifikation geladen.', account: clean.replace('https://', '') };
}

async function testSentry(token: string): Promise<ConnectorTest> {
  if (!token) return { ok: false, message: 'Bitte einen Sentry-Auth-Token eintragen.' };
  const response = await request('https://sentry.io/api/0/', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) return { ok: false, message: 'Sentry lehnt den Token ab (HTTP 401).', authFailed: true };
  if (!response.ok) return { ok: false, message: `Sentry antwortet mit HTTP ${response.status}.` };
  return { ok: true, message: 'Sentry-API erreichbar.' };
}

async function testSlack(token: string): Promise<ConnectorTest> {
  if (!token) return { ok: false, message: 'Bitte einen Slack-Bot-Token eintragen.' };
  const response = await request('https://slack.com/api/auth.test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }).toString(),
  });
  const data = (await response.json().catch(() => null)) as
    | { ok?: boolean; error?: string; user?: string; team?: string }
    | null;
  if (!data) return { ok: false, message: `Slack antwortet mit HTTP ${response.status}.` };
  if (!data.ok) return { ok: false, message: `Slack: ${data.error ?? 'unbekannter Fehler'}.`, authFailed: true };
  return {
    ok: true,
    message: `Verbunden mit ${data.team ?? 'Workspace'} als ${data.user ?? 'Bot'}.`,
    account: data.team,
  };
}
