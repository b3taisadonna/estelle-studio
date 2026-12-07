import type { BottomTab, ToolId } from '../lib/types';
import { Icon, type IconName } from './Icon';

type Props = {
  tool: ToolId;
  bottomTab: BottomTab;
  bottomOpen: boolean;
  onTool: (tool: ToolId) => void;
  onBottom: (tab: BottomTab) => void;
};

const PRIMARY: { id: ToolId; label: string; icon: IconName }[] = [
  { id: 'project', label: 'Projekt', icon: 'project' },
  { id: 'search', label: 'Suche', icon: 'search' },
  { id: 'git', label: 'Git', icon: 'git' },
];

const TOOLS: { id: ToolId; label: string; icon: IconName }[] = [
  { id: 'sdk', label: 'SDK', icon: 'sdk' },
  { id: 'device', label: 'Gerät', icon: 'device' },
  { id: 'profiler', label: 'Profiler', icon: 'profiler' },
  { id: 'apk', label: 'APK', icon: 'apk' },
  { id: 'extensions', label: 'Plugins', icon: 'puzzle' },
  { id: 'connectors', label: 'Connect', icon: 'plug' },
];

export function ActivityBar({ tool, bottomTab, bottomOpen, onTool, onBottom }: Props) {
  return (
    <nav className="activitybar" aria-label="Werkzeugleiste">
      <div className="activity-group">
        {PRIMARY.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`activity-item${tool === item.id ? ' active' : ''}`}
            onClick={() => onTool(item.id)}
            title={item.label}
          >
            <Icon name={item.icon} size={20} />
            <span className="activity-label">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="activity-group">
        <button
          type="button"
          className={`activity-item${bottomOpen && bottomTab === 'build' ? ' active' : ''}`}
          onClick={() => onBottom('build')}
          title="Build"
        >
          <Icon name="build" size={20} />
          <span className="activity-label">Build</span>
        </button>
        <button
          type="button"
          className={`activity-item${bottomOpen && bottomTab === 'logcat' ? ' active' : ''}`}
          onClick={() => onBottom('logcat')}
          title="Logcat"
        >
          <Icon name="logcat" size={20} />
          <span className="activity-label">Logcat</span>
        </button>
        <button
          type="button"
          className={`activity-item${bottomOpen && bottomTab === 'terminal' ? ' active' : ''}`}
          onClick={() => onBottom('terminal')}
          title="Terminal"
        >
          <Icon name="terminal" size={20} />
          <span className="activity-label">Terminal</span>
        </button>
      </div>

      <div className="activity-group bottom">
        <button
          type="button"
          className={`activity-item${tool === 'assistant' ? ' active' : ''}`}
          onClick={() => onTool('assistant')}
          title="Assistent"
        >
          <Icon name="spark" size={20} />
          <span className="activity-label">Assistent</span>
        </button>
        {TOOLS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`activity-item${tool === item.id ? ' active' : ''}`}
            onClick={() => onTool(item.id)}
            title={item.label}
          >
            <Icon name={item.icon} size={20} />
            <span className="activity-label">{item.label}</span>
          </button>
        ))}
        <button
          type="button"
          className={`activity-item${tool === 'settings' ? ' active' : ''}`}
          onClick={() => onTool('settings')}
          title="Einstellungen"
        >
          <Icon name="settings" size={20} />
          <span className="activity-label">Setup</span>
        </button>
      </div>
    </nav>
  );
}
