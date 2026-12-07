import { useEffect, useRef, useState } from 'react';
import type { AndroidProject, BottomTab, RepoInfo, ToolId } from '../lib/types';
import { Icon } from './Icon';

type MenuItem = {
  label: string;
  hint?: string;
  action?: () => void;
  disabled?: boolean;
  separator?: boolean;
};

type Props = {
  repo: RepoInfo | null;
  project: AndroidProject | null;
  building: boolean;
  syncing: boolean;
  deviceRunning: boolean;
  onHome: () => void;
  onSync: () => void;
  onBuild: (variant: 'debug' | 'release') => void;
  onRun: () => void;
  onStop: () => void;
  onTool: (tool: ToolId) => void;
  onBottom: (tab: BottomTab) => void;
};

export function TopBar({
  repo,
  project,
  building,
  syncing,
  deviceRunning,
  onHome,
  onSync,
  onBuild,
  onRun,
  onStop,
  onTool,
  onBottom,
}: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const barRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (event: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) setOpen(null);
    };
    const keyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, [open]);

  const run = (action?: () => void) => {
    setOpen(null);
    action?.();
  };

  const menus: { id: string; label: string; items: MenuItem[] }[] = [
    {
      id: 'file',
      label: 'Datei',
      items: [
        { label: 'Projekt importieren …', hint: 'GitHub', action: onHome },
        { label: 'Projekt synchronisieren', hint: 'Strg+Alt+Y', action: onSync, disabled: !repo },
        { separator: true, label: '' },
        { label: 'APK-Analyzer öffnen', action: () => onTool('apk'), disabled: !project },
        { label: 'Einstellungen …', action: () => onTool('settings') },
      ],
    },
    {
      id: 'build',
      label: 'Build',
      items: [
        { label: 'Projekt bauen (Debug)', hint: 'Strg+F9', action: () => onBuild('debug'), disabled: !project },
        { label: 'Release-APK bauen', action: () => onBuild('release'), disabled: !project },
        { separator: true, label: '' },
        { label: 'Build-Ausgabe anzeigen', action: () => onBottom('build') },
        { label: 'SDK-Manager …', action: () => onTool('sdk') },
      ],
    },
    {
      id: 'run',
      label: 'Ausführen',
      items: [
        { label: 'App starten', hint: 'Umschalt+F10', action: onRun, disabled: !project },
        { label: 'App stoppen', action: onStop, disabled: !deviceRunning },
        { separator: true, label: '' },
        { label: 'Device-Manager …', action: () => onTool('device') },
        { label: 'Logcat öffnen', action: () => onBottom('logcat') },
      ],
    },
    {
      id: 'tools',
      label: 'Werkzeuge',
      items: [
        { label: 'Assistent', hint: 'Prozessbegleiter', action: () => onTool('assistant') },
        { label: 'SDK-Manager', action: () => onTool('sdk') },
        { label: 'Device-Manager', action: () => onTool('device') },
        { label: 'Profiler', action: () => onTool('profiler') },
        { label: 'APK-Analyzer', action: () => onTool('apk') },
        { label: 'Erweiterungen', hint: 'Marktplatz', action: () => onTool('extensions') },
        { label: 'Connectoren', hint: 'Dienste verbinden', action: () => onTool('connectors') },
        { separator: true, label: '' },
        { label: 'Terminal', action: () => onBottom('terminal') },
      ],
    },
    {
      id: 'help',
      label: 'Hilfe',
      items: [
        { label: 'Über Estelle Studio', action: () => onTool('settings') },
        { label: 'GitHub-Repository öffnen', action: () => repo && window.open(repo.htmlUrl, '_blank', 'noopener') },
      ],
    },
  ];

  return (
    <header className="topbar" ref={barRef}>
      <button type="button" className="brand" onClick={onHome} title="Zur Projektauswahl">
        <span className="brand-mark">E</span>
        <span className="brand-name">Estelle Studio</span>
      </button>

      <nav className="menubar" aria-label="Hauptmenü">
        {menus.map((menu) => (
          <div className="menu" key={menu.id}>
            <button
              type="button"
              className={`menu-btn${open === menu.id ? ' open' : ''}`}
              onClick={() => setOpen(open === menu.id ? null : menu.id)}
            >
              {menu.label}
            </button>
            {open === menu.id && (
              <div className="menu-sheet" role="menu">
                {menu.items.map((item, index) =>
                  item.separator ? (
                    <div className="menu-sep" key={`sep-${index}`} />
                  ) : (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      className="menu-item"
                      disabled={item.disabled}
                      onClick={() => run(item.action)}
                    >
                      <span>{item.label}</span>
                      {item.hint && <kbd>{item.hint}</kbd>}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        ))}
      </nav>

      <div className="topbar-right">
        {repo && (
          <a className="repo-chip" href={repo.htmlUrl} target="_blank" rel="noreferrer noopener" title="Repository auf GitHub öffnen">
            <span className="chip-dot" />
            <span className="chip-name">{repo.fullName}</span>
            <span className="chip-branch">{repo.defaultBranch}</span>
          </a>
        )}
        <button
          type="button"
          className={`icon-btn${syncing ? ' spinning' : ''}`}
          onClick={onSync}
          disabled={!repo || syncing}
          title="Gradle-Sync / Projekt aktualisieren"
          aria-label="Synchronisieren"
        >
          <Icon name="sync" />
        </button>
        {deviceRunning ? (
          <button type="button" className="btn danger-ghost" onClick={onStop} title="App stoppen">
            <Icon name="stop" size={14} />
            <span className="btn-label">Stopp</span>
          </button>
        ) : (
          <button type="button" className="btn run" onClick={onRun} disabled={!project || building} title="App starten">
            <Icon name="run" size={14} />
            <span className="btn-label">Ausführen</span>
          </button>
        )}
      </div>
    </header>
  );
}
