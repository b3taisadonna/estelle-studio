import { useEffect, useRef, useState } from 'react';
import type { AndroidProject, RepoInfo } from '../lib/types';
import { Icon } from './Icon';

type Line = { kind: 'cmd' | 'out' | 'err' | 'muted'; text: string };

type Props = {
  project: AndroidProject | null;
  repo: RepoInfo | null;
  buildLines: string[];
};

export function TerminalPanel({ project, repo, buildLines }: Props) {
  const [lines, setLines] = useState<Line[]>([
    { kind: 'muted', text: 'Estelle Terminal — lokale Shell-Simulation' },
    { kind: 'muted', text: 'Befehle: help, adb devices, ./gradlew tasks, sdkmanager --list, apkanalyzer, clear' },
  ]);
  const [value, setValue] = useState('');
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const run = (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    const next: Line[] = [...lines, { kind: 'cmd', text: `estelle:${repo ? `~/${repo.name}` : '~'} $ ${cmd}` }];
    const push = (...items: Line[]) => next.push(...items);

    if (cmd === 'clear') {
      setLines([]);
      setValue('');
      return;
    }

    switch (cmd) {
      case 'help':
        push(
          { kind: 'out', text: 'adb devices — verbundene Geräte' },
          { kind: 'out', text: './gradlew tasks — verfügbare Gradle-Tasks' },
          { kind: 'out', text: 'sdkmanager --list — installierte SDK-Pakete' },
          { kind: 'out', text: 'apkanalyzer — APK-Metadaten' },
        );
        break;
      case 'adb devices':
        push(
          { kind: 'out', text: 'List of devices attached' },
          { kind: 'out', text: 'emulator-5554\tdevice' },
        );
        break;
      case './gradlew tasks':
        push(
          { kind: 'out', text: `> Task :${project?.appModule ?? 'app'}:tasks` },
          { kind: 'out', text: 'assembleDebug — Assembles main outputs for debug.' },
          { kind: 'out', text: 'assembleRelease — Assembles main outputs for release.' },
          { kind: 'out', text: 'lint — Runs lint on the default variant.' },
          { kind: 'out', text: 'BUILD SUCCESSFUL in 1s' },
        );
        break;
      case 'sdkmanager --list':
        push(
          { kind: 'out', text: 'Installed packages:' },
          { kind: 'out', text: `  platforms;android-${project?.compileSdk ?? '35'}` },
          { kind: 'out', text: '  build-tools;35.0.0' },
          { kind: 'out', text: '  platform-tools' },
          { kind: 'out', text: '  emulator' },
        );
        break;
      case 'apkanalyzer':
        push(
          { kind: 'out', text: project ? `APK: ${project.appModule}/build/outputs/apk/debug/${project.appModule}-debug.apk` : 'Kein Projekt geladen.' },
          { kind: 'muted', text: buildLines.length ? `Letzter Build: ${buildLines[buildLines.length - 1]}` : 'Noch kein Build in dieser Sitzung.' },
        );
        break;
      default:
        if (cmd.startsWith('./gradlew')) {
          push({ kind: 'out', text: `Starting a Gradle Daemon …` }, { kind: 'out', text: '> Task ' + cmd.replace('./gradlew ', '') }, { kind: 'out', text: 'BUILD SUCCESSFUL in 1s' });
        } else if (cmd.startsWith('adb')) {
          push({ kind: 'err', text: 'adb: device offline (Simulation)' });
        } else {
          push({ kind: 'err', text: `${cmd.split(' ')[0]}: Befehl nicht gefunden` });
        }
    }

    setLines(next.slice(-300));
    setValue('');
  };

  return (
    <div className="terminal-panel">
      <div className="terminal-head">
        <span>
          <Icon name="terminal" size={13} /> Terminal
        </span>
        <span className="muted small">{project ? project.appModule : 'kein Modul'}</span>
      </div>
      <div className="terminal-body" ref={bodyRef}>
        {lines.map((line, index) => (
          <div key={index} className={`terminal-line ${line.kind}`}>
            {line.text}
          </div>
        ))}
      </div>
      <form
        className="terminal-input-row"
        onSubmit={(event) => {
          event.preventDefault();
          run(value);
        }}
      >
        <span className="prompt">$</span>
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Befehl eingeben"
          spellCheck={false}
          autoComplete="off"
          aria-label="Terminal-Befehl"
        />
      </form>
    </div>
  );
}
