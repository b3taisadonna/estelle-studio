type IconName =
  | 'project'
  | 'search'
  | 'git'
  | 'build'
  | 'logcat'
  | 'sdk'
  | 'device'
  | 'profiler'
  | 'apk'
  | 'settings'
  | 'run'
  | 'stop'
  | 'sync'
  | 'close'
  | 'chevron'
  | 'download'
  | 'external'
  | 'play'
  | 'check'
  | 'warning'
  | 'terminal'
  | 'plus'
  | 'trash'
  | 'rotate'
  | 'folder'
  | 'home'
  | 'puzzle'
  | 'plug'
  | 'spark';

const PATHS: Record<IconName, string> = {
  project: 'M3 7.5A1.5 1.5 0 0 1 4.5 6h3.4l1.7 2.1h9.9A1.5 1.5 0 0 1 21 9.6v7.9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z',
  search: 'M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM16 16l5 5',
  git: 'M6 4.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 15.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 8.5v7M18 12v1a3.5 3.5 0 0 1-3.5 3.5H8',
  build: 'M14.2 4.6l5.2 5.2-2.2 2.2-5.2-5.2zM4 16.4 13 7.4l3.4 3.4-9 9H4z',
  logcat: 'M4 7h16M4 12h10M4 17h13',
  sdk: 'M12 3.2 20 7.7v8.6L12 20.8 4 16.3V7.7zM4 7.7 12 12l8-4.3M12 12v8.8',
  device: 'M7.5 2.8h9a1.7 1.7 0 0 1 1.7 1.7v15a1.7 1.7 0 0 1-1.7 1.7h-9a1.7 1.7 0 0 1-1.7-1.7v-15a1.7 1.7 0 0 1 1.7-1.7zM10.8 18.5h2.4',
  profiler: 'M3 12h3.2l2.4-6.2 3.2 12.4 2.3-8.1 1.9 4.1H21',
  apk: 'M12 3.5v10.2M8.2 10l3.8 3.8 3.8-3.8M4.4 15.6v3.2a2 2 0 0 0 2 2h11.2a2 2 0 0 0 2-2v-3.2',
  settings: 'M4 7h9M17.5 7H20M4 12h3M11.5 12H20M4 17h9M17.5 17H20M15 5.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM9 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM15 15.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z',
  run: 'M7.4 4.6 19 12 7.4 19.4z',
  stop: 'M6.5 6.5h11v11h-11z',
  sync: 'M20.5 12a8.5 8.5 0 1 1-2.6-6.1M20.5 4.2v5.2h-5.2',
  close: 'M6 6l12 12M18 6 6 18',
  chevron: 'M9 5.8 15.5 12 9 18.2',
  download: 'M12 3.6v11M7.8 10.6 12 14.8l4.2-4.2M4.4 17.4v1.8a1.8 1.8 0 0 0 1.8 1.8h11.6a1.8 1.8 0 0 0 1.8-1.8v-1.8',
  external: 'M14 4h6v6M20 4l-8.4 8.4M18 14.5v4a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4',
  play: 'M8 5.2 18.4 12 8 18.8z',
  check: 'M4.5 12.6 9.6 17.5 19.5 6.8',
  warning: 'M12 3.8 21.2 20H2.8zM12 9.4v4.8M12 17.2v.1',
  terminal: 'M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zM7 10l2.5 2.5L7 15M12.5 15H17',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4.5 7h15M9.5 7V4.8h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5',
  rotate: 'M4.5 12a7.5 7.5 0 1 1 2.3 5.4M4.5 20.5V15h5.5',
  folder: 'M3.5 7.2a1.4 1.4 0 0 1 1.4-1.4h3.5l1.7 2.1h8.4a1.4 1.4 0 0 1 1.4 1.4v8.2a1.4 1.4 0 0 1-1.4 1.4H4.9a1.4 1.4 0 0 1-1.4-1.4z',
  home: 'M4 11 12 4l8 7M6.5 9.5V20h11V9.5M10 20v-5h4v5',
  puzzle: 'M9.6 4.4a1.9 1.9 0 0 1 3.8 0c0 .7-.3 1.1.2 1.7h3.1a1.5 1.5 0 0 1 1.5 1.5v2.9c.6-.5 1-.2 1.7-.2a1.9 1.9 0 0 1 0 3.8c-.7 0-1.1-.3-1.7.2v2.9a1.5 1.5 0 0 1-1.5 1.5h-3c-.5-.6-.2-1-.2-1.7a1.9 1.9 0 0 0-3.8 0c0 .7.3 1.1-.2 1.7h-3A1.5 1.5 0 0 1 5 17.2v-3c.6-.5 1-.2 1.7-.2a1.9 1.9 0 0 0 0-3.8c-.7 0-1.1.3-1.7-.2v-3a1.5 1.5 0 0 1 1.5-1.5h3.1c.5-.6.2-1 .2-1.7z',
  plug: 'M9 3v5M15 3v5M6.5 8h11v3.2a5.5 5.5 0 0 1-11 0zM12 16.7V21',
  spark: 'M12 3.5l1.9 4.9 4.9 1.9-4.9 1.9L12 17.1l-1.9-4.9L5.2 10.3l4.9-1.9zM18.5 16l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z',
};

const FILLED: IconName[] = ['run', 'play', 'stop'];

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={FILLED.includes(name) ? 'currentColor' : 'none'}
      stroke={FILLED.includes(name) ? 'none' : 'currentColor'}
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export type { IconName };
