import { useEffect, useRef } from 'react';
import type { AndroidProject, BuildState } from '../lib/types';
import { formatBytes, formatNumber } from '../lib/format';
import { Icon } from './Icon';

type Props = {
  build: BuildState;
  project: AndroidProject | null;
  variant: 'debug' | 'release';
  onVariant: (variant: 'debug' | 'release') => void;
  onBuild: () => void;
  onClean: () => void;
  onOpenApk: () => void;
  onDownloadLog: () => void;
};

export function BuildPanel({ build, project, variant, onVariant, onBuild, onClean, onOpenApk, onDownloadLog }: Props) {
  const consoleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = consoleRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [build.lines.length]);

  const statusLabel =
    build.status === 'running'
      ? 'läuft'
      : build.status === 'success'
        ? 'erfolgreich'
        : build.status === 'failed'
          ? 'fehlgeschlagen'
          : 'bereit';

  return (
    <div className="build-panel">
      <div className="build-toolbar">
        <div className="build-title">
          <Icon name="build" size={15} />
          <strong>Build</strong>
          <span className={`build-status ${build.status}`}>
            <span className="dot" />
            {statusLabel}
          </span>
        </div>

        <div className="build-controls">
          <div className="segmented">
            <button type="button" className={variant === 'debug' ? 'on' : ''} onClick={() => onVariant('debug')}>
              debug
            </button>
            <button type="button" className={variant === 'release' ? 'on' : ''} onClick={() => onVariant('release')}>
              release
            </button>
          </div>
          <button type="button" className="mini-btn" onClick={onClean} title="Gradle clean">
            <Icon name="trash" size={13} /> clean
          </button>
          <button
            type="button"
            className="btn primary small"
            onClick={onBuild}
            disabled={!project || build.status === 'running'}
          >
            <Icon name="run" size={12} />
            {build.status === 'running' ? 'Baut …' : `assemble${variant === 'debug' ? 'Debug' : 'Release'}`}
          </button>
        </div>
      </div>

      {build.status === 'running' && (
        <div className="progress-track">
          <div className="progress-bar" style={{ width: `${build.progress}%` }} />
        </div>
      )}

      {build.artifact && build.status === 'success' && (
        <div className="artifact-card">
          <div className="artifact-main">
            <span className="artifact-icon">
              <Icon name="apk" size={18} />
            </span>
            <div>
              <strong className="mono">{build.artifact.path.split('/').pop()}</strong>
              <div className="artifact-sub">
                {formatBytes(build.artifact.size)} · SHA-1 {build.artifact.sha1.slice(0, 12)}… · {build.artifact.signedWith}
              </div>
            </div>
          </div>
          <div className="artifact-actions">
            <button type="button" className="mini-btn" onClick={onDownloadLog}>
              <Icon name="download" size={13} /> Protokoll
            </button>
            <button type="button" className="mini-btn" onClick={onOpenApk}>
              <Icon name="apk" size={13} /> APK-Analyse
            </button>
          </div>
        </div>
      )}

      <div className="console" ref={consoleRef}>
        {build.lines.length === 0 && (
          <div className="console-empty">
            <p>Noch kein Build in dieser Sitzung.</p>
            <p className="muted small">
              {project
                ? `assemble${variant === 'debug' ? 'Debug' : 'Release'} für ${project.appModule} ausführen.`
                : 'Importiere zuerst ein Projekt.'}
            </p>
          </div>
        )}
        {build.lines.map((line, index) => (
          <div key={`${index}-${line.text.slice(0, 24)}`} className={`console-line${line.tone ? ` tone-${line.tone}` : ''}`}>
            {line.text || '\u00a0'}
          </div>
        ))}
      </div>

      {build.status !== 'idle' && (
        <div className="build-foot">
          <span>{build.lines.length} Zeilen</span>
          <span>
            {build.artifact ? `${build.artifact.module} · ${formatNumber(build.artifact.size)} Bytes` : `Gradle ${project?.gradleVersion ?? '—'}`}
          </span>
        </div>
      )}
    </div>
  );
}
