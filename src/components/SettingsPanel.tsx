import { useState } from 'react';
import type { AndroidProject, RepoInfo } from '../lib/types';
import { fetchRateLimit, GithubError } from '../lib/github';
import { getToken, setToken } from '../lib/storage';
import { timeUntil } from '../lib/format';
import { Icon } from './Icon';

type Props = {
  repo: RepoInfo | null;
  project: AndroidProject | null;
  dirtyCount: number;
  onClearEdits: () => void;
  onCloseProject: () => void;
};

export function SettingsPanel({ repo, project, dirtyCount, onClearEdits, onCloseProject }: Props) {
  const [token, setTokenValue] = useState(() => getToken());
  const [reveal, setReveal] = useState(false);
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const save = () => {
    setToken(token);
    setSaved(true);
    setStatus('Token lokal gespeichert.');
    window.setTimeout(() => setSaved(false), 2000);
  };

  const test = async () => {
    setChecking(true);
    setStatus(null);
    try {
      const limit = await fetchRateLimit();
      setStatus(`Verbindung ok — ${limit.remaining} von ${limit.limit} API-Anfragen übrig (Reset ${timeUntil(limit.resetAt)}).`);
    } catch (error) {
      setStatus(error instanceof GithubError ? error.message : 'Verbindung fehlgeschlagen.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="tool-surface settings-panel">
      <div className="surface-head">
        <div>
          <h2>Einstellungen</h2>
          <p>Zugang, lokale Änderungen und Grenzen dieser Umgebung.</p>
        </div>
      </div>

      <div className="settings-grid">
        <section className="settings-card">
          <h3>GitHub-Zugang</h3>
          <p className="muted small">
            Ohne Token nutzt Estelle die öffentliche API (60 Anfragen pro Stunde). Ein Token erhöht das Limit und
            öffnet private Repositories. Der Token bleibt ausschließlich im Browser-Speicher.
          </p>
          <label className="field">
            <span>Personal Access Token</span>
            <div className="field-row">
              <input
                type={reveal ? 'text' : 'password'}
                value={token}
                onChange={(event) => setTokenValue(event.target.value)}
                placeholder="github_pat_… oder gh_…"
                spellCheck={false}
                autoComplete="off"
              />
              <button type="button" className="mini-btn" onClick={() => setReveal(!reveal)}>
                {reveal ? 'Verbergen' : 'Zeigen'}
              </button>
            </div>
          </label>
          <div className="field-actions">
            <button type="button" className="btn primary" onClick={save} disabled={!token.trim()}>
              {saved ? 'Gespeichert' : 'Speichern'}
            </button>
            <button type="button" className="btn" onClick={test} disabled={checking}>
              {checking ? 'Prüfe …' : 'Verbindung testen'}
            </button>
          </div>
          {status && <p className="status-line">{status}</p>}
        </section>

        <section className="settings-card">
          <h3>Aktuelles Projekt</h3>
          {repo && project ? (
            <dl className="settings-facts">
              <div>
                <dt>Repository</dt>
                <dd className="mono ellipsis">{repo.fullName}</dd>
              </div>
              <div>
                <dt>App</dt>
                <dd>
                  {project.label} · {project.applicationId}
                </dd>
              </div>
              <div>
                <dt>Module</dt>
                <dd>{project.modules.map((m) => m.name).join(', ') || project.appModule}</dd>
              </div>
              <div>
                <dt>Lokale Änderungen</dt>
                <dd>{dirtyCount} Datei(en)</dd>
              </div>
            </dl>
          ) : (
            <p className="muted small">Kein Projekt geladen.</p>
          )}
          <div className="field-actions">
            <button type="button" className="mini-btn" onClick={onClearEdits} disabled={dirtyCount === 0}>
              <Icon name="rotate" size={13} /> Änderungen verwerfen
            </button>
            <button type="button" className="mini-btn" onClick={onCloseProject} disabled={!repo}>
              Projekt schließen
            </button>
          </div>
          <p className="muted small">
            Bearbeitungen werden lokal gespeichert und nicht in das Repository zurückgeschrieben. Ein Push ist von
            hier aus bewusst nicht möglich.
          </p>
        </section>

        <section className="settings-card">
          <h3>Über Estelle Studio</h3>
          <p className="muted small">
            Estelle bildet die Android-Studio-Oberfläche und ihren Workflow im Browser nach: Projektimport aus
            GitHub, Editor, Gradle-Build-Konsole, SDK-Manager, Emulator, Logcat, Profiler und APK-Analyse.
          </p>
          <ul className="about-list">
            <li>Version 1.0 · React + TypeScript</li>
            <li>SDK-Plattformen 34 – 36</li>
            <li>Gradle-Version aus dem jeweiligen Repository</li>
            <li>Builds und Emulator sind simuliert, echte APKs kommen aus Releases oder CI</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
