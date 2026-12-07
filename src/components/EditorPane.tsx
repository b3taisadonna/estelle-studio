import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import type { AndroidProject, RepoInfo } from '../lib/types';
import { highlight, langOf } from '../lib/highlight';
import { extOf } from '../lib/tree';
import { formatBytes, formatNumber } from '../lib/format';
import { Icon } from './Icon';

const MAX_HIGHLIGHT = 220_000;

type Props = {
  repo: RepoInfo | null;
  project: AndroidProject | null;
  tabs: string[];
  active: string | null;
  contents: Map<string, string>;
  dirty: Set<string>;
  loading: boolean;
  error: string | null;
  onSelect: (path: string) => void;
  onClose: (path: string) => void;
  onChange: (path: string, value: string) => void;
  onRevert: (path: string) => void;
  onCursor: (line: number, col: number) => void;
  onBuild: () => void;
  onOpenDevice: () => void;
};

export function EditorPane({
  repo,
  project,
  tabs,
  active,
  contents,
  dirty,
  loading,
  error,
  onSelect,
  onClose,
  onChange,
  onRevert,
  onCursor,
  onBuild,
  onOpenDevice,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const content = active ? contents.get(active) : undefined;
  // Hervorhebung darf das Tippen in großen Dateien nicht ausbremsen. Der Pfad reist
  // im verzögerten Wert mit, damit beim Tab-Wechsel nie der Code der vorherigen
  // Datei unter der neuen steht.
  const activeDoc = useMemo(
    () => (active && content !== undefined ? { path: active, text: content } : null),
    [active, content],
  );
  const deferredDoc = useDeferredValue(activeDoc);
  const highlightDoc = deferredDoc && deferredDoc.path === active ? deferredDoc : null;
  const highlighted = useMemo(() => {
    if (!highlightDoc) return null;
    if (highlightDoc.text.length > MAX_HIGHLIGHT) return null;
    return highlight(highlightDoc.text, langOf(highlightDoc.path));
  }, [highlightDoc]);

  const lines = useMemo(() => (content ? content.split('\n').length : 0), [content]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.scrollTop = 0;
    el.scrollLeft = 0;
    syncScroll();
    onCursor(1, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const syncScroll = () => {
    const el = textareaRef.current;
    if (!el) return;
    if (preRef.current) {
      preRef.current.scrollTop = el.scrollTop;
      preRef.current.scrollLeft = el.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.style.transform = `translateY(${-el.scrollTop}px)`;
    }
  };

  const updateCursor = () => {
    const el = textareaRef.current;
    if (!el || !content) return;
    const upto = content.slice(0, el.selectionStart);
    const line = upto.split('\n').length;
    const col = el.selectionStart - upto.lastIndexOf('\n');
    onCursor(line, col);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const el = event.currentTarget;
      const { selectionStart, selectionEnd, value } = el;
      const next = `${value.slice(0, selectionStart)}    ${value.slice(selectionEnd)}`;
      if (active) onChange(active, next);
      window.requestAnimationFrame(() => {
        el.selectionStart = selectionStart + 4;
        el.selectionEnd = selectionStart + 4;
      });
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      if (active && content !== undefined) onChange(active, content);
    }
  };

  return (
    <section className="editor-area">
      <div className="tabs">
        {tabs.length === 0 && <span className="tabs-placeholder">Keine Datei geöffnet</span>}
        {tabs.map((path) => {
          const name = path.split('/').pop() ?? path;
          return (
            <div key={path} className={`tab${active === path ? ' active' : ''}`} onClick={() => onSelect(path)}>
              <span className="tab-ext">{extOf(path).toUpperCase() || '·'}</span>
              <span className="tab-name">{name}</span>
              {dirty.has(path) && <span className="tab-dirty" />}
              <button
                type="button"
                className="tab-close"
                title="Tab schließen"
                onClick={(event) => {
                  event.stopPropagation();
                  onClose(path);
                }}
              >
                <Icon name="close" size={11} />
              </button>
            </div>
          );
        })}
      </div>

      {active === null || content === undefined ? (
        <ProjectHome project={project} repo={repo} loading={loading} error={error} onBuild={onBuild} onOpenDevice={onOpenDevice} onOpen={onSelect} />
      ) : (
        <>
          <div className="editor-bar">
            <div className="breadcrumb">
              <Icon name="folder" size={12} />
              {active.split('/').map((segment, index, all) => (
                <span key={`${segment}-${index}`} className="crumb">
                  {segment}
                  {index < all.length - 1 && <span className="crumb-sep">/</span>}
                </span>
              ))}
            </div>
            <div className="editor-actions">
              {content.length > MAX_HIGHLIGHT && <span className="warn-text">Vorschau ohne Hervorhebung (Datei zu groß)</span>}
              {dirty.has(active) && (
                <button type="button" className="mini-btn" onClick={() => onRevert(active)} title="Auf Repository-Stand zurücksetzen">
                  <Icon name="rotate" size={13} /> Original
                </button>
              )}
              <span className="muted small">{formatBytes(content.length)}</span>
            </div>
          </div>

          <div className="code-scroll">
            <div className="gutter-wrap">
              <div className="gutter" ref={gutterRef}>
                {Array.from({ length: lines }, (_, i) => (
                  <div key={i} className="gutter-line">
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>
            <div className="code-layers">
              {highlighted !== null ? (
                <pre className="code-hl" ref={preRef} aria-hidden="true">
                  <code dangerouslySetInnerHTML={{ __html: `${highlighted}\n` }} />
                </pre>
              ) : (
                <pre className="code-hl" ref={preRef} aria-hidden="true">
                  <code>{content}</code>
                </pre>
              )}
              <textarea
                ref={textareaRef}
                className="code-input"
                value={content}
                spellCheck={false}
                wrap="off"
                autoCapitalize="off"
                autoCorrect="off"
                aria-label={`Editor für ${active}`}
                onChange={(event) => onChange(active, event.target.value)}
                onScroll={syncScroll}
                onKeyDown={handleKeyDown}
                onKeyUp={updateCursor}
                onClick={updateCursor}
              />
            </div>
          </div>
        </>
      )}
    </section>
  );
}

type HomeProps = {
  project: AndroidProject | null;
  repo: RepoInfo | null;
  loading: boolean;
  error: string | null;
  onBuild: () => void;
  onOpenDevice: () => void;
  onOpen: (path: string) => void;
};

function ProjectHome({ project, repo, loading, error, onBuild, onOpenDevice, onOpen }: HomeProps) {
  if (!project || !repo) {
    return (
      <div className="editor-empty">
        {loading ? <div className="spinner" /> : <Icon name="project" size={28} />}
        <p>{error ?? (loading ? 'Datei wird geladen …' : 'Wähle links eine Datei aus dem Projektbaum.')}</p>
      </div>
    );
  }

  const quick = [
    project.manifestPath,
    project.buildFile,
    project.entryFile,
    project.gradleFiles.find((p) => p.startsWith('settings')),
  ].filter((p): p is string => Boolean(p));

  return (
    <div className="project-home">
      <div className="home-hero">
        <div className="home-app">
          <span className="app-avatar big">{project.label.slice(0, 1).toUpperCase()}</span>
          <div>
            <h2>{project.label}</h2>
            <p className="mono">{project.applicationId}</p>
          </div>
        </div>
        <div className="home-tags">
          <span className="tag">compileSdk {project.compileSdk}</span>
          <span className="tag">minSdk {project.minSdk}</span>
          <span className="tag">targetSdk {project.targetSdk}</span>
          <span className="tag">v{project.versionName} ({project.versionCode})</span>
          {project.usesCompose && <span className="tag accent">Jetpack Compose</span>}
          {project.usesKotlinDsl && <span className="tag">Kotlin DSL</span>}
        </div>
        <p className="home-desc">{repo.description || 'Keine Beschreibung im Repository hinterlegt.'}</p>
        <div className="home-actions">
          <button type="button" className="btn primary" onClick={onBuild}>
            <Icon name="build" size={15} /> Debug-APK bauen
          </button>
          <button type="button" className="btn" onClick={onOpenDevice}>
            <Icon name="device" size={15} /> Emulator öffnen
          </button>
        </div>
      </div>

      <div className="home-grid">
        <div className="home-card">
          <h3>Projekt</h3>
          <dl>
            <div>
              <dt>Module</dt>
              <dd>{project.modules.map((m) => m.name).join(', ') || project.appModule}</dd>
            </div>
            <div>
              <dt>Kotlin / Java</dt>
              <dd>
                {formatNumber(project.kotlinFiles.length)} / {formatNumber(project.javaFiles.length)}
              </dd>
            </div>
            <div>
              <dt>Abhängigkeiten</dt>
              <dd>{project.dependencies || '—'}</dd>
            </div>
            <div>
              <dt>Gradle</dt>
              <dd>{project.gradleVersion}</dd>
            </div>
            <div>
              <dt>Berechtigungen</dt>
              <dd>{project.permissions.length ? project.permissions.join(', ') : 'keine'}</dd>
            </div>
            <div>
              <dt>Tests</dt>
              <dd>{project.hasTests ? 'vorhanden' : 'keine gefunden'}</dd>
            </div>
          </dl>
        </div>

        <div className="home-card">
          <h3>Schnell öffnen</h3>
          <div className="quick-list">
            {quick.map((path) => (
              <button type="button" key={path} className="quick-item" onClick={() => onOpen(path)}>
                <span className="mono">{path.split('/').pop()}</span>
                <span className="muted small">{path.split('/').slice(0, -1).join('/')}</span>
              </button>
            ))}
            {quick.length === 0 && <p className="muted small">Keine Standarddateien gefunden.</p>}
          </div>
          <h3 className="spaced">SDK-Ziel</h3>
          <p className="muted small">
            Das Projekt kompiliert gegen API {project.compileSdk} und läuft ab API {project.minSdk}. Fehlende
            Plattformen lassen sich im SDK-Manager nachinstallieren.
          </p>
        </div>
      </div>
    </div>
  );
}
