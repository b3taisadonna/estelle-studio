import type { AndroidProject, RepoInfo } from '../lib/types';
import { Icon } from './Icon';

type Props = {
  repo: RepoInfo | null;
  project: AndroidProject | null;
  file: string | null;
  cursor: { line: number; col: number };
  dirty: boolean;
  syncing: boolean;
  building: boolean;
  deviceRunning: boolean;
};

export function StatusBar({ repo, project, file, cursor, dirty, syncing, building, deviceRunning }: Props) {
  return (
    <footer className="statusbar">
      <div className="status-left">
        {repo && (
          <span className="status-item">
            <Icon name="git" size={12} /> {repo.defaultBranch}
          </span>
        )}
        <span className={`status-item${syncing ? ' busy' : ''}`}>
          <span className={`status-dot${syncing ? ' pulse' : ''}`} />
          {syncing ? 'Gradle-Sync läuft' : 'Sync ok'}
        </span>
        {building && <span className="status-item accent">Build läuft</span>}
        {deviceRunning && (
          <span className="status-item">
            <Icon name="device" size={12} /> Emulator läuft
          </span>
        )}
      </div>
      <div className="status-right">
        {file && (
          <span className="status-item mono">
            {file.split('/').pop()}:{cursor.line}:{cursor.col}
          </span>
        )}
        <span className="status-item">UTF-8</span>
        <span className="status-item">LF</span>
        {project && <span className="status-item">API {project.targetSdk}</span>}
        <span className="status-item">{dirty ? 'Änderungen lokal' : 'Repository-Stand'}</span>
        <span className="status-item muted">Estelle 1.0</span>
      </div>
    </footer>
  );
}
