import { useEffect, useMemo, useRef, useState } from 'react';
import type { LogLevel, LogLine } from '../lib/types';
import { Icon } from './Icon';

const LEVELS: LogLevel[] = ['V', 'D', 'I', 'W', 'E'];

type Props = {
  lines: LogLine[];
  running: boolean;
  deviceName: string;
  onToggle: () => void;
  onClear: () => void;
};

export function LogcatPanel({ lines, running, deviceName, onToggle, onClear }: Props) {
  const [level, setLevel] = useState<'ALL' | LogLevel>('ALL');
  const [query, setQuery] = useState('');
  const [follow, setFollow] = useState(true);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = level === 'ALL' ? -1 : LEVELS.indexOf(level);
    return lines.filter((line) => {
      if (min >= 0 && LEVELS.indexOf(line.level) < min) return false;
      if (q && !`${line.tag} ${line.message}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [lines, level, query]);

  useEffect(() => {
    if (!follow) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [filtered.length, follow]);

  return (
    <div className="logcat-panel">
      <div className="logcat-toolbar">
        <span className="logcat-title">
          <Icon name="logcat" size={14} />
          <strong>Logcat</strong>
          <span className="muted small">{deviceName}</span>
        </span>
        <div className="level-chips">
          <button type="button" className={level === 'ALL' ? 'chip on' : 'chip'} onClick={() => setLevel('ALL')}>
            alle
          </button>
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              className={`chip level-${l.toLowerCase()}${level === l ? ' on' : ''}`}
              onClick={() => setLevel(l)}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="logcat-actions">
          <input
            className="logcat-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="filtern"
            spellCheck={false}
          />
          <button type="button" className={`mini-btn${follow ? ' on' : ''}`} onClick={() => setFollow(!follow)}>
            Folgen
          </button>
          <button type="button" className="mini-btn" onClick={onToggle}>
            {running ? 'Pause' : 'Start'}
          </button>
          <button type="button" className="mini-btn" onClick={onClear}>
            Leeren
          </button>
        </div>
      </div>

      <div className="logcat-body" ref={scrollRef}>
        {filtered.length === 0 && (
          <p className="empty-hint">
            {running ? 'Warte auf Log-Ausgaben des Geräts …' : 'Logcat ist pausiert. Starte den Emulator und die App.'}
          </p>
        )}
        {filtered.map((line) => (
          <div className={`log-row level-${line.level.toLowerCase()}`} key={line.id}>
            <span className="log-time">{line.time}</span>
            <span className="log-pid">{line.pid}</span>
            <span className="log-level">{line.level}</span>
            <span className="log-tag">{line.tag}</span>
            <span className="log-msg">{line.message}</span>
          </div>
        ))}
      </div>
      <div className="logcat-foot">
        <span>{filtered.length} von {lines.length} Zeilen</span>
        <span>{running ? 'Streaming aktiv' : 'pausiert'}</span>
      </div>
    </div>
  );
}
