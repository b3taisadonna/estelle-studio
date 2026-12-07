import { useEffect, useMemo, useRef, useState } from 'react';
import {
  EXTENSIONS,
  EXTENSION_CATEGORIES,
  defaultExtensionStates,
  extensionCategoryLabel,
  hasUpdate,
  type ExtensionCategory,
  type ExtensionInfo,
  type ExtensionStates,
} from '../lib/extensions';
import { loadJson, saveJson } from '../lib/storage';
import { Icon } from './Icon';

const STORAGE_KEY = 'extensions.state';

export function ExtensionsPanel() {
  const [states, setStates] = useState<ExtensionStates>(() => {
    const defaults = defaultExtensionStates();
    const stored = loadJson<ExtensionStates>(STORAGE_KEY, {});
    const merged: ExtensionStates = { ...defaults };
    for (const [id, state] of Object.entries(stored)) {
      if (!state || typeof state !== 'object') continue;
      merged[id] = {
        installed: Boolean(state.installed),
        enabled: Boolean(state.enabled),
        version: typeof state.version === 'string' ? state.version : '',
      };
    }
    return merged;
  });
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ExtensionCategory | 'all'>('all');
  const [onlyInstalled, setOnlyInstalled] = useState(false);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const timers = useRef<Record<string, number>>({});

  useEffect(() => {
    saveJson(STORAGE_KEY, states);
  }, [states]);

  useEffect(
    () => () => {
      for (const timer of Object.values(timers.current)) window.clearInterval(timer);
      timers.current = {};
    },
    [],
  );

  const installedCount = EXTENSIONS.filter((extension) => states[extension.id]?.installed).length;
  const activeCount = EXTENSIONS.filter((extension) => {
    const state = states[extension.id];
    return state?.installed && state.enabled;
  }).length;
  const updates = EXTENSIONS.filter((extension) => hasUpdate(extension, states[extension.id])).length;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return EXTENSIONS.filter((extension) => {
      const state = states[extension.id];
      if (onlyInstalled && !state?.installed) return false;
      if (category !== 'all' && extension.category !== category) return false;
      if (!needle) return true;
      return `${extension.name} ${extension.publisher} ${extension.description} ${extensionCategoryLabel(extension.category)}`
        .toLowerCase()
        .includes(needle);
    });
  }, [category, onlyInstalled, query, states]);

  const startInstall = (extension: ExtensionInfo) => {
    if (timers.current[extension.id]) return;
    setProgress((prev) => ({ ...prev, [extension.id]: 6 }));
    let percent = 6;
    timers.current[extension.id] = window.setInterval(() => {
      percent += Math.max(4, Math.round((100 - percent) / 5));
      if (percent >= 100) {
        window.clearInterval(timers.current[extension.id]);
        delete timers.current[extension.id];
        setProgress((prev) => {
          const next = { ...prev };
          delete next[extension.id];
          return next;
        });
        setStates((prev) => ({
          ...prev,
          [extension.id]: { installed: true, enabled: true, version: extension.latest },
        }));
      } else {
        setProgress((prev) => ({ ...prev, [extension.id]: percent }));
      }
    }, 180);
  };

  const toggleEnabled = (extension: ExtensionInfo) => {
    setStates((prev) => {
      const state = prev[extension.id];
      if (!state?.installed) return prev;
      return { ...prev, [extension.id]: { ...state, enabled: !state.enabled } };
    });
  };

  const remove = (extension: ExtensionInfo) => {
    // Ein laufender Install-Timer würde die Erweiterung sonst wieder eintragen.
    const timer = timers.current[extension.id];
    if (timer) {
      window.clearInterval(timer);
      delete timers.current[extension.id];
    }
    setStates((prev) => {
      const next = { ...prev };
      delete next[extension.id];
      return next;
    });
    setProgress((prev) => {
      const next = { ...prev };
      delete next[extension.id];
      return next;
    });
  };

  return (
    <div className="tool-surface extensions-panel">
      <div className="surface-head">
        <div>
          <h2>Erweiterungen</h2>
          <p>Plugins für Editor, Build und Workflow — installiert bleibt alles in diesem Browser.</p>
        </div>
        <div className="surface-stat">
          <strong>
            {installedCount} / {EXTENSIONS.length}
          </strong>
          <span>{activeCount} aktiv{updates > 0 ? ` · ${updates} Update(s)` : ''}</span>
        </div>
      </div>

      <div className="ext-toolbar">
        <label className="ext-search">
          <Icon name="search" size={14} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Erweiterungen durchsuchen …"
            spellCheck={false}
          />
        </label>
        <div className="ext-tabs">
          <button
            type="button"
            className={`ext-tab${!onlyInstalled ? ' active' : ''}`}
            onClick={() => setOnlyInstalled(false)}
          >
            Marktplatz
          </button>
          <button
            type="button"
            className={`ext-tab${onlyInstalled ? ' active' : ''}`}
            onClick={() => setOnlyInstalled(true)}
          >
            Installiert ({installedCount})
          </button>
        </div>
      </div>

      <div className="ext-cats">
        {EXTENSION_CATEGORIES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={`ext-cat${category === entry.id ? ' active' : ''}`}
            onClick={() => setCategory(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="ext-list">
        {visible.length === 0 && (
          <p className="ext-empty">
            {onlyInstalled
              ? 'Noch keine Erweiterung installiert — im Marktplatz stöbern.'
              : 'Keine Erweiterung passt zu dieser Suche.'}
          </p>
        )}
        {visible.map((extension) => {
          const state = states[extension.id];
          const installed = Boolean(state?.installed);
          const update = hasUpdate(extension, state);
          const percent = progress[extension.id];
          const installing = percent !== undefined;
          return (
            <article
              key={extension.id}
              className={`ext-row${installed ? ' installed' : ''}${installed && !state?.enabled ? ' paused' : ''}`}
            >
              <div className="ext-mark">
                <Icon name="puzzle" size={18} />
              </div>
              <div className="ext-main">
                <div className="ext-title">
                  <strong>{extension.name}</strong>
                  <span className="ext-version mono">{installed ? state?.version : extension.version}</span>
                  {extension.bundled && <span className="tag">Bundled</span>}
                  {update && <span className="tag accent">Update {extension.latest}</span>}
                  {installed && !state?.enabled && <span className="tag">Pausiert</span>}
                </div>
                <p>{extension.description}</p>
                <div className="ext-meta">
                  <span className="ext-publisher">{extension.publisher}</span>
                  <span>·</span>
                  <span>{extension.downloads} Installationen</span>
                  <span>·</span>
                  <span>{extension.sizeMb} MB</span>
                  <span>·</span>
                  <span className="ext-rating">★ {extension.rating.toFixed(1)}</span>
                  <span>·</span>
                  <span>{extensionCategoryLabel(extension.category)}</span>
                </div>
                {installing && (
                  <div className="install-track">
                    <div className="install-bar" style={{ width: `${percent}%` }} />
                    <span>{update ? 'Update wird installiert …' : 'wird installiert …'}</span>
                  </div>
                )}
              </div>
              <div className="ext-side">
                <span className="muted small">
                  {extension.category === 'android' && 'Android Studio'}
                  {extension.category === 'kotlin' && 'Kotlin'}
                  {extension.category === 'quality' && 'Analyse'}
                  {extension.category === 'ui' && 'Editor-UI'}
                  {extension.category === 'git' && 'Versionskontrolle'}
                  {extension.category === 'workflow' && 'Workflow'}
                </span>
                {!installed && (
                  <button
                    type="button"
                    className="sdk-btn"
                    onClick={() => startInstall(extension)}
                    disabled={installing}
                  >
                    {installing ? '…' : 'Installieren'}
                  </button>
                )}
                {installed && update && (
                  <button
                    type="button"
                    className="sdk-btn"
                    onClick={() => startInstall(extension)}
                    disabled={installing}
                  >
                    {installing ? '…' : 'Aktualisieren'}
                  </button>
                )}
                {installed && (
                  <button
                    type="button"
                    className={`mini-btn${state?.enabled ? ' on' : ''}`}
                    onClick={() => toggleEnabled(extension)}
                    title={state?.enabled ? 'Erweiterung deaktivieren' : 'Erweiterung aktivieren'}
                  >
                    {state?.enabled ? 'Aktiv' : 'Pausiert'}
                  </button>
                )}
                {installed && !extension.bundled && (
                  <button type="button" className="mini-btn" onClick={() => remove(extension)}>
                    Entfernen
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <p className="ext-note">
        <Icon name="warning" size={13} /> Erweiterungen werden in dieser Browser-IDE nachgebildet: Sie ändern keine
        echte Gradle-Konfiguration. Bundled-Plugins lassen sich nur pausieren.
      </p>
    </div>
  );
}
