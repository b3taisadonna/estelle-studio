import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityBar } from './components/ActivityBar';
import { ApkPanel } from './components/ApkPanel';
import { AssistantPanel } from './components/AssistantPanel';
import { BuildPanel } from './components/BuildPanel';
import { ConnectorsPanel } from './components/ConnectorsPanel';
import { DevicePanel } from './components/DevicePanel';
import { ExtensionsPanel } from './components/ExtensionsPanel';
import { EditorPane } from './components/EditorPane';
import { GitPanel } from './components/GitPanel';
import { Icon } from './components/Icon';
import { LogcatPanel } from './components/LogcatPanel';
import { ProfilerPanel } from './components/ProfilerPanel';
import { ProjectPanel } from './components/ProjectPanel';
import { SearchPanel } from './components/SearchPanel';
import { SdkPanel } from './components/SdkPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { StatusBar } from './components/StatusBar';
import { TerminalPanel } from './components/TerminalPanel';
import { TopBar } from './components/TopBar';
import { ImportScreen, Welcome, type ImportStage } from './components/Welcome';
import { flattenFiles, pickKeyFiles, analyzeRepo } from './lib/android';
import { buildLogText, buildPlan, makeArtifact, toneFor } from './lib/build';
import { clock, downloadText, sleep } from './lib/format';
import {
  fetchBranches,
  fetchCommits,
  fetchRaw,
  fetchReleases,
  fetchRepo,
  fetchTree,
  GithubError,
  parseRepoInput,
} from './lib/github';
import { clearEdits, editedPaths, getEdit, getRecent, getToken, pushRecent, setEdit } from './lib/storage';
import {
  assistantBranchSwitched,
  assistantBuildDone,
  assistantDeviceReady,
  assistantReply,
  assistantWelcome,
  type AssistantActionId,
  type AssistantContext,
  type AssistantMessage,
  type AssistantReply,
} from './lib/assistant';
import { buildTree } from './lib/tree';
import type {
  AndroidProject,
  BottomTab,
  BuildLine,
  BuildState,
  CommitInfo,
  LogLevel,
  LogLine,
  ReleaseInfo,
  RepoInfo,
  ToolId,
  TreeEntry,
} from './lib/types';

type Phase = 'welcome' | 'loading' | 'ready';

type DeviceState = 'off' | 'booting' | 'running';

const STAGE_LABELS = [
  'Repository lesen',
  'Dateibaum analysieren',
  'Gradle, Module und Manifest prüfen',
  'Projektmodell aufbauen',
  'Releases und Commits laden',
];

function stageList(activeIndex = -1): ImportStage[] {
  return STAGE_LABELS.map((label, index) => ({
    label,
    status: index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'wait',
  }));
}

function emptyBuild(): BuildState {
  return { status: 'idle', lines: [], progress: 0, artifact: null, startedAt: null, durationMs: 0 };
}

const WIDE_TOOLS: ToolId[] = ['sdk', 'device', 'profiler', 'apk', 'extensions', 'connectors', 'settings', 'assistant'];
const SIDE_TOOLS: ToolId[] = ['project', 'search', 'git'];

function deviceScript(project: AndroidProject): { level: LogLevel; tag: string; message: string }[] {
  const pkg = project.applicationId;
  return [
    { level: 'I', tag: 'ActivityTaskManager', message: `START u0 {act=MAIN cmp=${pkg}/.MainActivity}` },
    { level: 'D', tag: 'ActivityManager', message: `Start proc 4123:${pkg}/u0a123 for activity ${pkg}/.MainActivity` },
    { level: 'V', tag: 'ViewRootImpl', message: 'ViewRootImpl #2[MainActivity] visible' },
    { level: 'I', tag: 'OpenGLRenderer', message: 'Davey! duration=812ms' },
    { level: 'I', tag: 'ActivityTaskManager', message: `Displayed ${pkg}/.MainActivity: +734ms` },
    { level: 'D', tag: 'Compose', message: 'Recomposer: 2 compositions, 41.2 ms total' },
    { level: 'W', tag: 'Choreographer', message: 'Skipped 34 frames! The application may be doing too much work on its main thread.' },
    { level: 'I', tag: 'ProfileInstaller', message: `Installing profile for ${pkg}` },
    { level: 'D', tag: 'NetworkSecurityConfig', message: 'Using default network security configuration' },
    { level: 'I', tag: 'chatty', message: 'uid=10123 identical 4 lines' },
    { level: 'E', tag: 'libc', message: 'Access denied finding property "vendor.debug.sf.comp_byp"' },
    { level: 'D', tag: 'ProfileInstaller', message: 'Profile installed in 41 ms' },
    { level: 'I', tag: 'System.out', message: `${project.label}: activity resumed` },
  ];
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('welcome');
  const [stages, setStages] = useState<ImportStage[]>(stageList());
  const [importError, setImportError] = useState<string | null>(null);
  const [lastInput, setLastInput] = useState('');
  const [recent, setRecent] = useState<string[]>(() => getRecent());

  const [repo, setRepo] = useState<RepoInfo | null>(null);
  const [project, setProject] = useState<AndroidProject | null>(null);
  const [entries, setEntries] = useState<TreeEntry[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [contents, setContents] = useState<Map<string, string>>(new Map());
  const [tabs, setTabs] = useState<string[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [commits, setCommits] = useState<CommitInfo[]>([]);
  const [releases, setReleases] = useState<ReleaseInfo[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [branches, setBranches] = useState<string[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [branchSwitching, setBranchSwitching] = useState(false);
  const [branchError, setBranchError] = useState<string | null>(null);
  const [chat, setChat] = useState<AssistantMessage[]>([]);

  const [tool, setTool] = useState<ToolId>('project');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [bottomTab, setBottomTab] = useState<BottomTab>('build');
  const [bottomOpen, setBottomOpen] = useState(() => window.innerWidth > 900);

  const [build, setBuild] = useState<BuildState>(emptyBuild);
  const [buildVariant, setBuildVariant] = useState<'debug' | 'release'>('debug');
  const [device, setDevice] = useState<DeviceState>('off');
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [logsRunning, setLogsRunning] = useState(true);

  const contentsRef = useRef(contents);
  const originalsRef = useRef(new Map<string, string>());
  const buildToken = useRef(0);
  const importToken = useRef(0);
  const branchListToken = useRef(0);
  const switchToken = useRef(0);
  const fileToken = useRef(0);
  const branchRepoRef = useRef<string | null>(null);
  const logId = useRef(1);
  const chatId = useRef(1);
  const assistantBuiltAt = useRef<string | null>(null);
  const assistantDevice = useRef<DeviceState>('off');

  useEffect(() => {
    contentsRef.current = contents;
  }, [contents]);

  const pushLog = useCallback((level: LogLevel, tag: string, message: string) => {
    setLogs((prev) => [
      ...prev.slice(-360),
      { id: logId.current++, time: clock(), level, tag, message, pid: 4000 + (logId.current % 300) },
    ]);
  }, []);

  const setStage = useCallback((index: number) => {
    setStages(stageList(index));
  }, []);

  const addBotMessage = useCallback((reply: AssistantReply) => {
    setChat((prev) => [...prev.slice(-80), { id: chatId.current++, from: 'bot', ...reply }]);
  }, []);

  const openFile = useCallback(
    async (path: string) => {
      setTabs((prev) => (prev.includes(path) ? prev : [...prev, path].slice(-9)));
      setActiveFile(path);
      if (window.innerWidth <= 900) setSidebarOpen(false);
      setFileError(null);
      if (contentsRef.current.has(path)) return;
      const currentRepo = repo;
      if (!currentRepo) return;
      const token = fileToken.current;
      setFileLoading(true);
      try {
        const raw = await fetchRaw(currentRepo, path);
        // Läuft während eines Branch-Wechsels oder Imports noch eine Anfrage,
        // gehört ihre Antwort nicht mehr zum aktuellen Projekt.
        if (token !== fileToken.current) return;
        if (!originalsRef.current.has(path)) originalsRef.current.set(path, raw);
        const edited = getEdit(currentRepo.fullName, path);
        setContents((prev) => new Map(prev).set(path, edited ?? raw));
      } catch (error) {
        setFileError(error instanceof GithubError ? error.message : 'Datei konnte nicht geladen werden.');
      } finally {
        setFileLoading(false);
      }
    },
    [repo],
  );

  const importRepo = useCallback(
    async (input: string) => {
      setLastInput(input);
      setImportError(null);
      setStages(stageList(0));
      setPhase('loading');
      fileToken.current += 1;
      setChat([]);

      const ref = parseRepoInput(input);
      if (!ref) {
        setImportError('Bitte ein Repository als "owner/repo" oder als GitHub-URL eingeben.');
        return;
      }

      const token = ++importToken.current;

      try {
        const fetched = await fetchRepo(ref.owner, ref.name);
        if (token !== importToken.current) return;
        // Bei "owner/repo#branch" gelten Baum und Dateien für diesen Branch.
        const info = ref.branch ? { ...fetched, defaultBranch: ref.branch } : fetched;
        setStage(1);
        const treeRes = await fetchTree(info);
        if (token !== importToken.current) return;
        const paths = treeRes.entries.filter((entry) => entry.type === 'blob').map((entry) => entry.path);
        setStage(2);

        const keyFiles = pickKeyFiles(paths);
        const loaded = new Map<string, string>();
        await Promise.all(
          keyFiles.map(async (path) => {
            try {
              loaded.set(path, await fetchRaw(info, path, ref.branch));
            } catch {
              /* Eine fehlende Datei darf den Import nicht abbrechen. */
            }
          }),
        );
        if (token !== importToken.current) return;
        setStage(3);

        const analyzed = analyzeRepo(info, treeRes.entries, loaded);
        const entry = analyzed.entryFile;
        if (entry && !loaded.has(entry)) {
          try {
            loaded.set(entry, await fetchRaw(info, entry, ref.branch));
          } catch {
            /* Editor öffnet dann die Projektübersicht. */
          }
        }
        // Nach einem Abbruch keine weiteren API-Anfragen mehr verbrauchen.
        if (token !== importToken.current) return;
        setStage(4);

        const [releaseResult, commitResult] = await Promise.allSettled([fetchReleases(info), fetchCommits(info)]);
        if (token !== importToken.current) return;
        setReleases(releaseResult.status === 'fulfilled' ? releaseResult.value : []);
        setCommits(commitResult.status === 'fulfilled' ? commitResult.value : []);
        setBranches([]);
        setBranchError(null);
        branchRepoRef.current = null;

        originalsRef.current = new Map(loaded);
        setRepo(info);
        setProject(analyzed);
        setEntries(treeRes.entries);
        setTruncated(treeRes.truncated);
        setContents(loaded);
        setTabs(entry ? [entry] : []);
        setActiveFile(entry);
        setDirty(new Set(editedPaths(info.fullName)));
        setBuild(emptyBuild());
        setDevice('off');
        setLogs([]);
        setTool('project');
        setSidebarOpen(true);
        setCursor({ line: 1, col: 1 });
        pushRecent(info.fullName);
        setRecent(getRecent());
        setPhase('ready');
        setChat([
          { id: chatId.current++, from: 'bot', ...assistantWelcome(info, analyzed, editedPaths(info.fullName).length) },
        ]);
        if (!analyzed.isAndroid) {
          pushLog('W', 'Estelle', 'Kein Android-App-Modul erkannt — Dateien sind trotzdem durchsuchbar.');
        }
      } catch (error) {
        if (token !== importToken.current) return;
        setImportError(
          error instanceof GithubError
            ? error.message
            : 'Unbekannter Fehler beim Import. Bitte erneut versuchen.',
        );
      }
    },
    [pushLog, setStage],
  );

  const sync = useCallback(async () => {
    if (!repo) return;
    setSyncing(true);
    try {
      const fresh = await fetchRepo(repo.owner, repo.name);
      // Bei einem Import von "owner/repo#branch" bleibt der Sync auf diesem Branch,
      // sonst mischten sich Standard-Branch und Dateien aus dem Branch.
      const info = { ...fresh, defaultBranch: repo.defaultBranch };
      const treeRes = await fetchTree(info);
      const paths = treeRes.entries.filter((entry) => entry.type === 'blob').map((entry) => entry.path);
      const loaded = new Map(contentsRef.current);
      await Promise.all(
        pickKeyFiles(paths).map(async (path) => {
          if (loaded.has(path)) return;
          try {
            loaded.set(path, await fetchRaw(info, path));
          } catch {
            /* ignorieren */
          }
        }),
      );
      const analyzed = analyzeRepo(info, treeRes.entries, loaded);
      for (const [path, text] of loaded) {
        if (!originalsRef.current.has(path)) originalsRef.current.set(path, text);
      }
      setRepo(info);
      setProject(analyzed);
      setEntries(treeRes.entries);
      setTruncated(treeRes.truncated);
      setContents(loaded);
      pushLog('I', 'Gradle', `Sync abgeschlossen — ${info.fullName} (${info.defaultBranch})`);
    } catch (error) {
      pushLog('E', 'Gradle', error instanceof GithubError ? error.message : 'Sync fehlgeschlagen.');
    } finally {
      setSyncing(false);
    }
  }, [pushLog, repo]);

  const loadBranches = useCallback(
    async (force = false) => {
      if (!repo) return;
      if (!force && branchRepoRef.current === repo.fullName) return;
      const token = ++branchListToken.current;
      setBranchesLoading(true);
      setBranchError(null);
      try {
        const list = await fetchBranches(repo);
        if (token !== branchListToken.current) return;
        setBranches(list);
        branchRepoRef.current = repo.fullName;
      } catch (error) {
        if (token !== branchListToken.current) return;
        setBranchError(error instanceof GithubError ? error.message : 'Branches konnten nicht geladen werden.');
      } finally {
        if (token === branchListToken.current) setBranchesLoading(false);
      }
    },
    [repo],
  );

  const switchBranch = useCallback(
    async (branch: string) => {
      if (!repo || branch === repo.defaultBranch) return;
      if (dirty.size > 0) {
        const confirmed = window.confirm(
          `${dirty.size} lokale ${dirty.size === 1 ? 'Änderung wird' : 'Änderungen werden'} beim Branch-Wechsel verworfen.\n\nZu „${branch}“ wechseln?`,
        );
        if (!confirmed) return;
      }

      const token = ++switchToken.current;
      const previous = repo.defaultBranch;
      setBranchSwitching(true);
      setBranchError(null);
      buildToken.current += 1;
      fileToken.current += 1;

      try {
        const info = { ...repo, defaultBranch: branch };
        const treeRes = await fetchTree(info, branch);
        if (token !== switchToken.current) return;
        const paths = treeRes.entries.filter((entry) => entry.type === 'blob').map((entry) => entry.path);
        const loaded = new Map<string, string>();
        await Promise.all(
          pickKeyFiles(paths).map(async (path) => {
            try {
              loaded.set(path, await fetchRaw(info, path, branch));
            } catch {
              /* Eine fehlende Datei darf den Wechsel nicht verhindern. */
            }
          }),
        );
        if (token !== switchToken.current) return;

        const analyzed = analyzeRepo(info, treeRes.entries, loaded);
        const entry = analyzed.entryFile;
        if (entry && !loaded.has(entry)) {
          try {
            loaded.set(entry, await fetchRaw(info, entry, branch));
          } catch {
            /* Editor öffnet dann die Projektübersicht. */
          }
        }
        if (token !== switchToken.current) return;

        let nextCommits: CommitInfo[] = [];
        try {
          nextCommits = await fetchCommits(info, branch);
        } catch {
          /* Commits sind optional — der Wechsel gilt trotzdem. */
        }
        if (token !== switchToken.current) return;

        if (dirty.size > 0) clearEdits(repo.fullName);
        originalsRef.current = new Map(loaded);
        setRepo(info);
        setProject(analyzed);
        setEntries(treeRes.entries);
        setTruncated(treeRes.truncated);
        setContents(loaded);
        setTabs(entry ? [entry] : []);
        setActiveFile(entry);
        setDirty(new Set());
        setFileError(null);
        setCommits(nextCommits);
        setBuild(emptyBuild());
        setCursor({ line: 1, col: 1 });
        pushLog('I', 'Git', `Branch gewechselt: ${previous} → ${branch} (${paths.length} Dateien)`);
        addBotMessage(assistantBranchSwitched(branch, paths.length, analyzed));
      } catch (error) {
        if (token !== switchToken.current) return;
        const message = error instanceof GithubError ? error.message : 'Branch-Wechsel fehlgeschlagen.';
        setBranchError(message);
        pushLog('E', 'Git', message);
      } finally {
        if (token === switchToken.current) setBranchSwitching(false);
      }
    },
    [addBotMessage, dirty, pushLog, repo],
  );

  const startBuild = useCallback(
    async (variant: 'debug' | 'release', focus = true) => {
      if (!project) return;
      const token = ++buildToken.current;
      setBuildVariant(variant);
      if (focus) {
        setBottomTab('build');
        setBottomOpen(true);
      }
      setBuild({ status: 'running', lines: [], progress: 0, artifact: null, startedAt: Date.now(), durationMs: 0 });
      const plan = buildPlan(project, variant);
      const collected: BuildLine[] = [];

      for (let index = 0; index < plan.length; index += 1) {
        await sleep(plan[index].ms);
        if (token !== buildToken.current) return;
        for (const text of plan[index].lines) collected.push({ text, tone: toneFor(text) });
        setBuild((prev) => ({
          ...prev,
          lines: [...collected],
          progress: Math.round(((index + 1) / plan.length) * 100),
        }));
      }

      const artifact = makeArtifact(project, variant);
      setBuild((prev) => ({
        ...prev,
        status: 'success',
        progress: 100,
        artifact,
        durationMs: Date.now() - (prev.startedAt ?? Date.now()),
      }));
      pushLog('I', 'Gradle', `BUILD SUCCESSFUL — ${artifact.path}`);
    },
    [project, pushLog],
  );

  const clean = useCallback(() => {
    buildToken.current += 1;
    setBuild({
      status: 'success',
      startedAt: null,
      durationMs: 0,
      progress: 100,
      artifact: null,
      lines: [
        { text: `> Task :clean`, tone: 'accent' },
        { text: '> Task :app:clean', tone: 'accent' },
        { text: 'BUILD SUCCESSFUL in 1s', tone: 'ok' },
        { text: '1 actionable task: 1 executed', tone: 'muted' },
      ],
    });
  }, []);

  const startDevice = useCallback(async () => {
    setDevice('booting');
    setLogsRunning(true);
    pushLog('I', 'Emulator', 'emulator -avd Pixel_8_API_35 -no-snapshot-load');
    await sleep(1900);
    setDevice('running');
    pushLog('I', 'Emulator', 'Device boot completed in 8.4 s');
    pushLog('I', 'ActivityManager', 'System ready — package manager available');
  }, [pushLog]);

  const stopDevice = useCallback(() => {
    setDevice('off');
    setLogsRunning(false);
    pushLog('I', 'Emulator', 'Device stopped');
  }, [pushLog]);

  const startRun = useCallback(async () => {
    if (!project) return;
    setBottomTab('logcat');
    setBottomOpen(true);
    setLogsRunning(true);
    if (device !== 'running') {
      await startDevice();
    }
    pushLog('I', 'PackageManager', `Installing ${project.appModule}-debug.apk`);
    void startBuild('debug', false);
    await sleep(900);
    pushLog('I', 'PackageManager', `Success — ${project.applicationId}`);
    pushLog('I', 'ActivityTaskManager', `START u0 {cmp=${project.applicationId}/.MainActivity}`);
  }, [device, project, pushLog, startBuild, startDevice]);

  const installApk = useCallback(async () => {
    if (!project) return;
    setTool('device');
    if (device !== 'running') await startDevice();
    pushLog('I', 'PackageManager', `adb install -r ${project.appModule}-debug.apk`);
    pushLog('I', 'PackageManager', `Success — ${project.applicationId}`);
  }, [device, project, pushLog, startDevice]);

  const closeProject = useCallback(() => {
    buildToken.current += 1;
    fileToken.current += 1;
    setPhase('welcome');
    setRepo(null);
    setProject(null);
    setEntries([]);
    setContents(new Map());
    setTabs([]);
    setActiveFile(null);
    setDirty(new Set());
    setBuild(emptyBuild());
    setDevice('off');
    setLogs([]);
    setTool('project');
    setReleases([]);
    setCommits([]);
    setBranches([]);
    setBranchError(null);
    setBranchesLoading(false);
    branchRepoRef.current = null;
    setChat([]);
    assistantBuiltAt.current = null;
    assistantDevice.current = 'off';
  }, []);

  const handleChange = useCallback(
    (path: string, value: string) => {
      setContents((prev) => new Map(prev).set(path, value));
      if (!repo) return;
      const original = originalsRef.current.get(path) ?? null;
      setEdit(repo.fullName, path, value, original);
      setDirty(new Set(editedPaths(repo.fullName)));
    },
    [repo],
  );

  const handleRevert = useCallback(
    async (path: string) => {
      if (!repo) return;
      let original = originalsRef.current.get(path);
      if (original === undefined) {
        try {
          original = await fetchRaw(repo, path);
          originalsRef.current.set(path, original);
        } catch {
          pushLog('E', 'Estelle', `Original von ${path} konnte nicht geladen werden.`);
          return;
        }
      }
      setEdit(repo.fullName, path, original, original);
      setContents((prev) => new Map(prev).set(path, original as string));
      setDirty(new Set(editedPaths(repo.fullName)));
    },
    [pushLog, repo],
  );

  const handleClearEdits = useCallback(async () => {
    if (!repo) return;
    const discarded = editedPaths(repo.fullName);
    clearEdits(repo.fullName);
    // Verworfene Änderungen dürfen nicht im Speicher weiterleben: Datei auf den
    // Repository-Stand zurücksetzen, sonst zeigt der Editor später den alten Text.
    setContents((prev) => {
      const next = new Map(prev);
      for (const path of discarded) {
        const original = originalsRef.current.get(path);
        if (original !== undefined) next.set(path, original);
        else next.delete(path);
      }
      return next;
    });
    setDirty(new Set());
  }, [repo]);

  const closeTab = useCallback(
    (path: string) => {
      const next = tabs.filter((tab) => tab !== path);
      setTabs(next);
      if (activeFile === path) setActiveFile(next.length > 0 ? next[next.length - 1] : null);
    },
    [activeFile, tabs],
  );

  const selectTool = useCallback((next: ToolId) => {
    setTool(next);
    setSidebarOpen(SIDE_TOOLS.includes(next));
    // Der Assistent braucht auf dem Handy die volle Höhe für Verlauf und Eingabe.
    if (next === 'assistant' && window.innerWidth <= 900) setBottomOpen(false);
  }, []);

  const openBottom = useCallback((tab: BottomTab) => {
    setBottomTab(tab);
    setBottomOpen(true);
    if (window.innerWidth <= 900) setSidebarOpen(false);
  }, []);

  const assistantContext = useCallback((): AssistantContext | null => {
    if (!repo || !project) return null;
    return {
      repo,
      project,
      build,
      device,
      dirtyCount: dirty.size,
      hasToken: Boolean(getToken()),
      errorCount: logs.filter((line) => line.level === 'E').length,
    };
  }, [build, device, dirty.size, logs, project, repo]);

  const sendAssistant = useCallback(
    (input: string) => {
      const text = input.trim();
      if (!text) return;
      const context = assistantContext();
      if (!context) return;
      setChat((prev) => [...prev.slice(-80), { id: chatId.current++, from: 'user', text }]);
      const reply = assistantReply(text, context);
      window.setTimeout(() => addBotMessage(reply), 380);
    },
    [addBotMessage, assistantContext],
  );

  const runAssistantAction = useCallback(
    (id: AssistantActionId) => {
      switch (id) {
        case 'build':
          void startBuild('debug');
          break;
        case 'run':
          void startRun();
          break;
        case 'logcat':
          openBottom('logcat');
          break;
        case 'device':
        case 'apk':
        case 'sdk':
        case 'git':
        case 'settings':
        case 'search':
        case 'project':
        case 'profiler':
          selectTool(id);
          break;
      }
    },
    [openBottom, selectTool, startBuild, startRun],
  );

  useEffect(() => {
    const context = assistantContext();
    if (!context || build.status !== 'success' || !build.artifact) return;
    if (assistantBuiltAt.current === build.artifact.builtAt) return;
    assistantBuiltAt.current = build.artifact.builtAt;
    addBotMessage(assistantBuildDone(context));
  }, [addBotMessage, assistantContext, build.artifact, build.status]);

  useEffect(() => {
    if (device === 'running' && assistantDevice.current !== 'running') {
      const context = assistantContext();
      if (context) addBotMessage(assistantDeviceReady());
    }
    assistantDevice.current = device;
  }, [addBotMessage, assistantContext, device]);

  useEffect(() => {
    if (phase === 'ready' && repo && tool === 'git') void loadBranches();
  }, [phase, repo, tool, loadBranches]);

  useEffect(() => {
    if (tool !== 'assistant') return;
    // Auch nach Drehen/Resize: der Chat braucht auf dem Handy die volle Höhe.
    const fit = () => {
      if (window.innerWidth <= 900) setBottomOpen(false);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [tool]);

  useEffect(() => {
    if (device !== 'running' || !logsRunning || !project) return;
    const script = deviceScript(project);
    let index = 0;
    const timer = window.setInterval(() => {
      const item = script[index % script.length];
      index += 1;
      pushLog(item.level, item.tag, item.message);
    }, 1250);
    return () => window.clearInterval(timer);
  }, [device, logsRunning, project, pushLog]);

  const tree = useMemo(
    () => buildTree(entries.filter((entry) => entry.type === 'blob').map((entry) => entry.path)),
    [entries],
  );
  const flatFiles = useMemo(
    () => flattenFiles(entries.filter((entry) => entry.type === 'blob').map((entry) => entry.path)),
    [entries],
  );

  if (phase !== 'ready') {
    if (phase === 'loading') {
      return (
        <ImportScreen
          stages={stages}
          error={importError}
          onRetry={() => void importRepo(lastInput)}
          onCancel={() => {
            importToken.current += 1;
            setPhase('welcome');
            setImportError(null);
          }}
        />
      );
    }
    return <Welcome onImport={(input) => void importRepo(input)} recent={recent} />;
  }

  if (!repo || !project) {
    return <Welcome onImport={(input) => void importRepo(input)} recent={recent} />;
  }

  const wide = WIDE_TOOLS.includes(tool);
  const activeDirty = activeFile ? dirty.has(activeFile) : false;
  const deviceName = 'Pixel 8 · emulator-5554';

  return (
    <div className="app">
      <TopBar
        repo={repo}
        project={project}
        building={build.status === 'running'}
        syncing={syncing}
        deviceRunning={device === 'running'}
        onHome={closeProject}
        onSync={() => void sync()}
        onBuild={(variant) => void startBuild(variant)}
        onRun={() => void startRun()}
        onStop={stopDevice}
        onTool={selectTool}
        onBottom={openBottom}
      />

      <div className="ide">
        <ActivityBar tool={tool} bottomTab={bottomTab} bottomOpen={bottomOpen} onTool={selectTool} onBottom={openBottom} />

        {SIDE_TOOLS.includes(tool) && (
          <aside className={`sidebar${sidebarOpen ? ' open' : ''}`}>
            {tool === 'project' && (
              <ProjectPanel
                repo={repo}
                project={project}
                tree={tree}
                activeFile={activeFile}
                dirty={dirty}
                syncing={syncing}
                truncated={truncated}
                onOpen={(path) => void openFile(path)}
                onRefresh={() => void sync()}
              />
            )}
            {tool === 'search' && <SearchPanel files={flatFiles} loaded={contents} onOpen={(path) => void openFile(path)} />}
            {tool === 'git' && (
              <GitPanel
                repo={repo}
                commits={commits}
                loading={branchSwitching}
                branches={branches}
                branchesLoading={branchesLoading}
                switching={branchSwitching}
                error={branchError}
                onBranch={(branch) => void switchBranch(branch)}
                onRefreshBranches={() => void loadBranches(true)}
              />
            )}
          </aside>
        )}

        <main className="main">
          {wide ? (
            <div className={`tool-host${tool === 'assistant' ? ' is-assistant' : ''}`}>
              {tool === 'sdk' && <SdkPanel project={project} />}
              {tool === 'device' && (
                <DevicePanel
                  project={project}
                  state={device}
                  logs={logs}
                  onStart={() => void startDevice()}
                  onStop={stopDevice}
                  onOpenLogcat={() => openBottom('logcat')}
                />
              )}
              {tool === 'profiler' && <ProfilerPanel project={project} deviceRunning={device === 'running'} deviceName={deviceName} />}
              {tool === 'apk' && (
                <ApkPanel
                  project={project}
                  repo={repo}
                  artifact={build.artifact}
                  releases={releases}
                  onBuild={() => void startBuild('debug')}
                  onInstall={() => void installApk()}
                  onOpenDevice={() => selectTool('device')}
                />
              )}
              {tool === 'extensions' && <ExtensionsPanel />}
              {tool === 'connectors' && <ConnectorsPanel repo={repo} />}
              {tool === 'assistant' && (
                <AssistantPanel
                  messages={chat}
                  onSend={sendAssistant}
                  onAction={runAssistantAction}
                  onClear={() => setChat([])}
                />
              )}
              {tool === 'settings' && (
                <SettingsPanel
                  repo={repo}
                  project={project}
                  dirtyCount={dirty.size}
                  onClearEdits={() => void handleClearEdits()}
                  onCloseProject={closeProject}
                />
              )}
            </div>
          ) : (
            <EditorPane
              repo={repo}
              project={project}
              tabs={tabs}
              active={activeFile}
              contents={contents}
              dirty={dirty}
              loading={fileLoading}
              error={fileError}
              onSelect={(path) => void openFile(path)}
              onClose={closeTab}
              onChange={handleChange}
              onRevert={(path) => void handleRevert(path)}
              onCursor={(line, col) => setCursor({ line, col })}
              onBuild={() => void startBuild('debug')}
              onOpenDevice={() => selectTool('device')}
            />
          )}

          {bottomOpen && (
            <section className="bottom-panel">
              <div className="bottom-tabs">
                <button type="button" className={`bottom-tab${bottomTab === 'build' ? ' active' : ''}`} onClick={() => setBottomTab('build')}>
                  <Icon name="build" size={13} /> Build
                  {build.status === 'success' && <span className="tab-badge ok" />}
                  {build.status === 'running' && <span className="tab-badge busy" />}
                </button>
                <button type="button" className={`bottom-tab${bottomTab === 'logcat' ? ' active' : ''}`} onClick={() => setBottomTab('logcat')}>
                  <Icon name="logcat" size={13} /> Logcat
                  {logs.length > 0 && <span className="tab-count">{logs.length}</span>}
                </button>
                <button type="button" className={`bottom-tab${bottomTab === 'terminal' ? ' active' : ''}`} onClick={() => setBottomTab('terminal')}>
                  <Icon name="terminal" size={13} /> Terminal
                </button>
                <span className="bottom-spacer" />
                <button type="button" className="icon-btn tiny" onClick={() => setBottomOpen(false)} title="Panel schließen">
                  <Icon name="close" size={12} />
                </button>
              </div>
              <div className="bottom-body">
                {bottomTab === 'build' && (
                  <BuildPanel
                    build={build}
                    project={project}
                    variant={buildVariant}
                    onVariant={setBuildVariant}
                    onBuild={() => void startBuild(buildVariant)}
                    onClean={clean}
                    onOpenApk={() => selectTool('apk')}
                    onDownloadLog={() => {
                      if (!build.artifact) return;
                      downloadText(`build-${build.artifact.variant}.log`, buildLogText(project, build.artifact, build.lines));
                    }}
                  />
                )}
                {bottomTab === 'logcat' && (
                  <LogcatPanel
                    lines={logs}
                    running={logsRunning && device === 'running'}
                    deviceName={deviceName}
                    onToggle={() => setLogsRunning(!logsRunning)}
                    onClear={() => setLogs([])}
                  />
                )}
                {bottomTab === 'terminal' && (
                  <TerminalPanel project={project} repo={repo} buildLines={build.lines.map((line) => line.text)} />
                )}
              </div>
            </section>
          )}

          {!bottomOpen && tool !== 'assistant' && (
            <button type="button" className="bottom-reopen" onClick={() => setBottomOpen(true)} title="Werkzeugfenster öffnen">
              <Icon name="build" size={13} />
              <span>Build · Logcat · Terminal</span>
            </button>
          )}
        </main>
      </div>

      <StatusBar
        repo={repo}
        project={project}
        file={activeFile}
        cursor={cursor}
        dirty={activeDirty}
        syncing={syncing}
        building={build.status === 'running'}
        deviceRunning={device === 'running'}
      />
    </div>
  );
}
