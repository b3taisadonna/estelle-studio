import { useEffect, useState } from 'react';
import {
  CONNECTORS,
  emptyConfig,
  testConnector,
  type ConnectedInfo,
  type ConnectorConfig,
  type ConnectorId,
  type ConnectorInfo,
  type ConnectorsState,
  type ConnectorTest,
} from '../lib/connectors';
import { getToken, loadJson, saveJson, setToken } from '../lib/storage';
import type { RepoInfo } from '../lib/types';
import { Icon } from './Icon';

const STORAGE_KEY = 'connectors.state';

type Props = {
  repo: RepoInfo | null;
};

function stamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function initialDrafts(stored: ConnectorsState): Record<ConnectorId, ConnectorConfig> {
  const drafts = {} as Record<ConnectorId, ConnectorConfig>;
  for (const connector of CONNECTORS) {
    drafts[connector.id] = { ...emptyConfig(connector), ...(stored[connector.id]?.config ?? {}) };
  }
  return drafts;
}

export function ConnectorsPanel({ repo }: Props) {
  const [connected, setConnected] = useState<ConnectorsState>(() => loadJson<ConnectorsState>(STORAGE_KEY, {}));
  const [drafts, setDrafts] = useState<Record<ConnectorId, ConnectorConfig>>(() => {
    const stored = loadJson<ConnectorsState>(STORAGE_KEY, {});
    const drafts = initialDrafts(stored);
    // Ein bereits gespeicherter GitHub-Zugang aus den Einstellungen zählt hier ebenfalls.
    const token = getToken();
    if (token && !drafts.github.token) drafts.github.token = token;
    return drafts;
  });
  const [open, setOpen] = useState<ConnectorId | null>(null);
  const [revealed, setRevealed] = useState<Partial<Record<ConnectorId, boolean>>>({});
  const [busy, setBusy] = useState<ConnectorId | null>(null);
  const [results, setResults] = useState<Partial<Record<ConnectorId, ConnectorTest>>>({});

  useEffect(() => {
    saveJson(STORAGE_KEY, connected);
  }, [connected]);

  useEffect(() => {
    if (!repo) return;
    setDrafts((prev) => {
      if (prev.actions.repository) return prev;
      return { ...prev, actions: { ...prev.actions, repository: repo.fullName } };
    });
  }, [repo]);

  const count = CONNECTORS.filter((connector) => Boolean(connected[connector.id])).length;

  const setField = (id: ConnectorId, key: string, value: string) => {
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }));
  };

  const report = (id: ConnectorId, result: ConnectorTest | null) => {
    setResults((prev) => {
      const next = { ...prev };
      if (result) next[id] = result;
      else delete next[id];
      return next;
    });
  };

  const save = async (connector: ConnectorInfo) => {
    const config = drafts[connector.id];
    const missing = connector.fields.filter((field) => field.required && !config[field.key]?.trim());
    if (missing.length > 0) {
      report(connector.id, {
        ok: false,
        message: `Bitte ${missing.map((field) => field.label).join(' und ')} ausfüllen.`,
      });
      return;
    }
    setBusy(connector.id);
    report(connector.id, null);
    setConnected((prev) => ({
      ...prev,
      [connector.id]: { config, connectedAt: new Date().toISOString() },
    }));
    const result = await testConnector(connector.id, config);
    if (connector.id === 'github') {
      // Ein abgelehnter Token darf nicht als App-Zugang stehen bleiben:
      // sonst scheitert danach jeder Repo-Import mit einer Token-Meldung.
      setToken(result.authFailed ? '' : (config.token ?? ''));
    }
    setConnected((prev) => {
      const entry = prev[connector.id];
      if (!entry) return prev;
      return {
        ...prev,
        [connector.id]: {
          ...entry,
          account: result.account ?? entry.account,
          verifiedAt: result.ok ? new Date().toISOString() : entry.verifiedAt,
        },
      };
    });
    report(
      connector.id,
      connector.id === 'github' && result.authFailed
        ? { ...result, message: `${result.message} Der Token wurde nicht als App-Zugang übernommen.` }
        : result,
    );
    setBusy(null);
    if (result.ok) setOpen(null);
  };

  const cancelEdit = (connector: ConnectorInfo) => {
    const entry = connected[connector.id];
    // Abbrechen verwirft ungespeicherte Eingaben, statt sie beim nächsten Öffnen wiederzuzeigen.
    setDrafts((prev) => ({
      ...prev,
      [connector.id]: { ...emptyConfig(connector), ...(entry?.config ?? {}) },
    }));
    setOpen(null);
  };

  const test = async (connector: ConnectorInfo, entry: ConnectedInfo) => {
    setBusy(connector.id);
    report(connector.id, null);
    const result = await testConnector(connector.id, entry.config);
    setConnected((prev) => {
      const current = prev[connector.id];
      if (!current) return prev;
      return {
        ...prev,
        [connector.id]: {
          ...current,
          account: result.account ?? current.account,
          verifiedAt: result.ok ? new Date().toISOString() : current.verifiedAt,
        },
      };
    });
    report(connector.id, result);
    setBusy(null);
  };

  const disconnect = (connector: ConnectorInfo) => {
    if (connector.id === 'github' && !window.confirm('GitHub-Token aus diesem Browser entfernen?')) return;
    setConnected((prev) => {
      const next = { ...prev };
      delete next[connector.id];
      return next;
    });
    setDrafts((prev) => ({ ...prev, [connector.id]: emptyConfig(connector) }));
    report(connector.id, null);
    setOpen(null);
    if (connector.id === 'github') setToken('');
  };

  return (
    <div className="tool-surface connectors-panel">
      <div className="surface-head">
        <div>
          <h2>Connectoren</h2>
          <p>Dienste mit dem Projekt verbinden — Zugangsdaten bleiben im Browser, Tests laufen direkt zum Dienst.</p>
        </div>
        <div className="surface-stat">
          <strong>
            {count} / {CONNECTORS.length}
          </strong>
          <span>verbunden</span>
        </div>
      </div>

      <div className="conn-grid">
        {CONNECTORS.map((connector) => {
          const entry = connected[connector.id];
          const draft = drafts[connector.id];
          const result = results[connector.id];
          const editing = open === connector.id;
          const hasSecret = connector.fields.some((field) => field.secret);
          const showSecrets = Boolean(revealed[connector.id]);
          const facts = connector.fields.filter((field) => !field.secret);

          return (
            <section key={connector.id} className={`conn-card${entry ? ' connected' : ''}`}>
              <header className="conn-head">
                <span className="conn-mark">
                  <Icon name="plug" size={16} />
                </span>
                <div className="conn-title">
                  <strong>{connector.name}</strong>
                  <span>{connector.tagline}</span>
                </div>
                <span className={`conn-state${entry?.verifiedAt ? ' on' : ''}`}>
                  <span className={`conn-dot${entry?.verifiedAt ? ' on' : ''}`} />
                  {entry ? (entry.verifiedAt ? 'Verbunden' : 'Gespeichert') : 'Offen'}
                </span>
              </header>

              <p className="conn-desc">{connector.description}</p>

              {entry && !editing && (
                <div className="conn-facts">
                  {facts.map((field) => (
                    <span key={field.key}>
                      {field.label}:{' '}
                      <span className="mono">{entry.config[field.key] || '—'}</span>
                    </span>
                  ))}
                  {hasSecret && <span>Zugangsschlüssel: <span className="mono">••••••••</span></span>}
                  <span>
                    {entry.verifiedAt ? 'Zuletzt geprüft' : 'Gespeichert'}: {stamp(entry.verifiedAt ?? entry.connectedAt)}
                    {entry.account ? ` · ${entry.account}` : ''}
                  </span>
                </div>
              )}

              {(editing || !entry) && (
                <div className="conn-form">
                  {connector.fields.map((field) => (
                    <label className="conn-field" key={field.key}>
                      <span>{field.label}</span>
                      <input
                        type={field.secret && !showSecrets ? 'password' : 'text'}
                        value={draft[field.key] ?? ''}
                        onChange={(event) => setField(connector.id, field.key, event.target.value)}
                        placeholder={field.placeholder}
                        spellCheck={false}
                        autoComplete="off"
                        inputMode={field.secret ? 'text' : undefined}
                      />
                      {field.hint && <span className="conn-hint">{field.hint}</span>}
                    </label>
                  ))}
                  {hasSecret && (
                    <button
                      type="button"
                      className="conn-link"
                      onClick={() => setRevealed((prev) => ({ ...prev, [connector.id]: !showSecrets }))}
                    >
                      {showSecrets ? 'Schlüssel verbergen' : 'Schlüssel anzeigen'}
                    </button>
                  )}
                </div>
              )}

              <div className="conn-actions">
                {!entry || editing ? (
                  <>
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => void save(connector)}
                      disabled={busy === connector.id}
                    >
                      {busy === connector.id ? 'Prüfe …' : 'Speichern & testen'}
                    </button>
                    {editing && entry && (
                      <button type="button" className="mini-btn" onClick={() => cancelEdit(connector)} disabled={busy === connector.id}>
                        Abbrechen
                      </button>
                    )}
                    <a className="conn-link" href={connector.docs} target="_blank" rel="noreferrer noopener">
                      <Icon name="external" size={11} /> Zugang anlegen
                    </a>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="mini-btn"
                      onClick={() => void test(connector, entry)}
                      disabled={busy === connector.id}
                    >
                      <Icon name="sync" size={12} /> {busy === connector.id ? 'Prüfe …' : 'Verbindung testen'}
                    </button>
                    <button type="button" className="mini-btn" onClick={() => setOpen(connector.id)}>
                      Bearbeiten
                    </button>
                    <button type="button" className="mini-btn" onClick={() => disconnect(connector)}>
                      <Icon name="trash" size={12} /> Trennen
                    </button>
                  </>
                )}
              </div>

              {result && (
                <p className={`conn-msg${result.ok ? '' : ' err'}`}>
                  {result.ok ? <Icon name="check" size={12} /> : <Icon name="warning" size={12} />} {result.message}
                </p>
              )}

              <p className="conn-scope">{connector.scope}</p>
            </section>
          );
        })}
      </div>

      <p className="ext-note">
        <Icon name="warning" size={13} /> Connectoren öffnen keine Server-Verbindung im Hintergrund: Sie speichern
        Zugangsdaten lokal und prüfen sie auf Anfrage. Einige Dienste blockieren Browser-Anfragen per CORS — dann
        funktioniert der Test erst in CI oder auf einem Server.
      </p>
    </div>
  );
}
