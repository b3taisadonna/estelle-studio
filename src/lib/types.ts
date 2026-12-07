export type RepoInfo = {
  owner: string;
  name: string;
  fullName: string;
  description: string;
  stars: number;
  forks: number;
  language: string | null;
  htmlUrl: string;
  defaultBranch: string;
  private: boolean;
  pushedAt: string;
  license: string | null;
  archived: boolean;
  topics: string[];
};

export type TreeEntry = {
  path: string;
  type: 'blob' | 'tree';
  size?: number;
};

export type ReleaseAsset = {
  name: string;
  size: number;
  url: string;
  downloads: number;
};

export type ReleaseInfo = {
  tag: string;
  name: string;
  publishedAt: string;
  prerelease: boolean;
  htmlUrl: string;
  apks: ReleaseAsset[];
};

export type CommitInfo = {
  sha: string;
  message: string;
  author: string;
  date: string;
};

export type ModuleInfo = {
  name: string;
  path: string;
  buildFile: string | null;
  manifest: string | null;
  sources: number;
  application: boolean;
};

export type AndroidProject = {
  isAndroid: boolean;
  label: string;
  applicationId: string;
  namespace: string;
  compileSdk: string;
  minSdk: string;
  targetSdk: string;
  versionName: string;
  versionCode: string;
  gradleVersion: string;
  modules: ModuleInfo[];
  appModule: string;
  manifestPath: string | null;
  buildFile: string | null;
  entryFile: string | null;
  kotlinFiles: string[];
  javaFiles: string[];
  xmlFiles: string[];
  gradleFiles: string[];
  usesCompose: boolean;
  usesNdk: boolean;
  usesKotlinDsl: boolean;
  hasTests: boolean;
  fileCount: number;
  codeBytes: number;
  dependencies: number;
  variants: string[];
  permissions: string[];
  previews: number;
};

export type BuildTone = 'ok' | 'warn' | 'err' | 'muted' | 'accent';

export type BuildLine = {
  text: string;
  tone?: BuildTone;
};

export type ApkFile = {
  name: string;
  bytes: number;
  share: number;
};

export type BuildArtifact = {
  path: string;
  size: number;
  sha1: string;
  variant: string;
  module: string;
  signedWith: string;
  builtAt: string;
  files: ApkFile[];
  minSdk: string;
  targetSdk: string;
};

export type BuildStatus = 'idle' | 'running' | 'success' | 'failed';

export type BuildState = {
  status: BuildStatus;
  lines: BuildLine[];
  progress: number;
  artifact: BuildArtifact | null;
  startedAt: number | null;
  durationMs: number;
};

export type LogLevel = 'V' | 'D' | 'I' | 'W' | 'E';

export type LogLine = {
  id: number;
  time: string;
  level: LogLevel;
  tag: string;
  message: string;
  pid: number;
};

export type ToolId =
  | 'project'
  | 'search'
  | 'git'
  | 'sdk'
  | 'device'
  | 'profiler'
  | 'apk'
  | 'extensions'
  | 'connectors'
  | 'assistant'
  | 'settings';

export type BottomTab = 'build' | 'logcat' | 'terminal';

export type TreeNode = {
  name: string;
  path: string;
  type: 'dir' | 'file';
  children?: TreeNode[];
};
