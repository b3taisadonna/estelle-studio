import type { AndroidProject, ModuleInfo, RepoInfo, TreeEntry } from './types';
import { prettyRepoName } from './format';

const SRC = /\.(kt|kts|java|xml)$/i;

function firstMatch(content: string | undefined, pattern: RegExp): string | null {
  if (!content) return null;
  const match = content.match(pattern);
  return match?.[1] ? match[1].trim() : null;
}

function resolveString(contents: Map<string, string>, value: string): string {
  if (!value.startsWith('@string/')) return value;
  const key = value.slice('@string/'.length);
  for (const [path, content] of contents) {
    if (!/\/res\/values[^/]*\/strings\.xml$/.test(path)) continue;
    const match = content.match(new RegExp(`<string[^>]*name="${key}"[^>]*>([^<]*)<`));
    if (match?.[1]) return match[1].trim();
  }
  return prettyRepoName(key.replace(/_/g, ' '));
}

export function pickKeyFiles(paths: string[]): string[] {
  const keys: string[] = [];
  const add = (path: string | undefined) => {
    if (path && !keys.includes(path)) keys.push(path);
  };

  add(paths.find((p) => /^settings\.gradle(\.kts)?$/.test(p)));
  add(paths.find((p) => /^build\.gradle(\.kts)?$/.test(p)));
  add(paths.find((p) => /^gradle\.properties$/.test(p)));
  add(paths.find((p) => p.endsWith('gradle/wrapper/gradle-wrapper.properties')));

  paths
    .filter((p) => /^[^/]+\/build\.gradle(\.kts)?$/.test(p))
    .slice(0, 6)
    .forEach(add);

  paths
    .filter((p) => /^[^/]+\/src\/main\/AndroidManifest\.xml$/.test(p))
    .slice(0, 4)
    .forEach(add);

  paths
    .filter((p) => /^[^/]+\/src\/main\/res\/values[^/]*\/strings\.xml$/.test(p))
    .slice(0, 2)
    .forEach(add);

  paths
    .filter((p) => /^[^/]+\/src\/main\/java\/.*(MainActivity|Main)\.(kt|java)$/.test(p))
    .slice(0, 2)
    .forEach(add);

  return keys;
}

export function analyzeRepo(repo: RepoInfo, entries: TreeEntry[], contents: Map<string, string>): AndroidProject {
  const paths = entries.filter((e) => e.type === 'blob').map((e) => e.path);
  const sizeOf = new Map<string, number>();
  for (const entry of entries) {
    if (entry.type === 'blob') sizeOf.set(entry.path, entry.size ?? 0);
  }

  const gradleFiles = paths.filter((p) => /(^|\/)(build|settings)\.gradle(\.kts)?$/.test(p));
  const kotlinFiles = paths.filter((p) => /\.(kt|kts)$/i.test(p));
  const javaFiles = paths.filter((p) => /\.java$/i.test(p));
  const xmlFiles = paths.filter((p) => /\.xml$/i.test(p));
  const sourceFiles = paths.filter((p) => SRC.test(p));

  const buildFiles = paths.filter((p) => /^[^/]+\/build\.gradle(\.kts)?$/.test(p));
  const modules: ModuleInfo[] = buildFiles.map((buildFile) => {
    const dir = buildFile.split('/')[0];
    const content = contents.get(buildFile) ?? '';
    return {
      name: dir,
      path: dir,
      buildFile,
      manifest: paths.find((p) => p === `${dir}/src/main/AndroidManifest.xml`) ?? null,
      sources: sourceFiles.filter((p) => p.startsWith(`${dir}/`)).length,
      application: /com\.android\.application/.test(content),
    };
  });

  const appModuleInfo =
    modules.find((m) => m.application) ??
    modules.find((m) => m.name === 'app') ??
    modules[0] ??
    null;

  const appModule = appModuleInfo?.name ?? 'app';
  const appBuildContent = appModuleInfo?.buildFile ? contents.get(appModuleInfo.buildFile) : undefined;
  const manifestPath =
    appModuleInfo?.manifest ??
    paths.find((p) => p.endsWith('src/main/AndroidManifest.xml')) ??
    null;
  const manifest = manifestPath ? contents.get(manifestPath) ?? '' : '';

  const labelAttr = firstMatch(manifest, /android:label="([^"]+)"/);
  const label = labelAttr ? resolveString(contents, labelAttr) : prettyRepoName(repo.name);

  const applicationId =
    firstMatch(appBuildContent, /applicationId\s*=?\s*["']([^"']+)["']/) ??
    firstMatch(manifest, /package="([^"]+)"/) ??
    `com.example.${repo.name.replace(/[^a-z0-9]/gi, '').toLowerCase()}`;

  const namespace = firstMatch(appBuildContent, /namespace\s*=?\s*["']([^"']+)["']/) ?? applicationId;

  const compileSdk =
    firstMatch(appBuildContent, /compileSdk(?:Version)?\s*=?\s*(\d+)/) ??
    firstMatch(appBuildContent, /compileSdk\s*=\s*(\d+)/) ??
    '35';
  const minSdk = firstMatch(appBuildContent, /minSdk(?:Version)?\s*=?\s*(\d+)/) ?? '24';
  const targetSdk =
    firstMatch(appBuildContent, /targetSdk(?:Version)?\s*=?\s*(\d+)/) ??
    firstMatch(appBuildContent, /targetSdk\s*=\s*(\d+)/) ??
    compileSdk;
  const versionName = firstMatch(appBuildContent, /versionName\s*=?\s*["']([^"']+)["']/) ?? '1.0';
  const versionCode = firstMatch(appBuildContent, /versionCode\s*=?\s*(\d+)/) ?? '1';

  const wrapper = paths.find((p) => p.endsWith('gradle/wrapper/gradle-wrapper.properties'));
  const wrapperContent = wrapper ? contents.get(wrapper) ?? '' : '';
  const gradleVersion = firstMatch(wrapperContent, /gradle-([\d.]+)-(?:all|bin)\.zip/) ?? '8.7';

  const allGradleContent = [...contents.entries()]
    .filter(([p]) => /build\.gradle(\.kts)?$/.test(p))
    .map(([, c]) => c)
    .join('\n');

  const dependencies = (allGradleContent.match(/^\s*(implementation|api|ksp|kapt|compileOnly|runtimeOnly)\s*\(/gm) ?? []).length;

  const usesNdk =
    paths.some((p) => /CMakeLists\.txt$|Android\.mk$/.test(p)) || /externalNativeBuild|ndkVersion/.test(allGradleContent);
  const usesCompose = /androidx\.compose|composeOptions|buildFeatures[\s\S]{0,80}compose/.test(allGradleContent);

  const permissions = Array.from(
    new Set(
      Array.from(manifest.matchAll(/<uses-permission[^>]*android:name="([^"]+)"/g)).map((m) =>
        (m[1] ?? '').replace('android.permission.', ''),
      ),
    ),
  ).filter(Boolean);

  const entryFile =
    paths.find((p) => /MainActivity\.kt$/.test(p)) ??
    paths.find((p) => /MainActivity\.java$/.test(p)) ??
    kotlinFiles.find((p) => p.includes('/src/main/')) ??
    javaFiles.find((p) => p.includes('/src/main/')) ??
    null;

  const codeBytes = sourceFiles.reduce((sum, p) => sum + (sizeOf.get(p) ?? 4200), 0);

  return {
    isAndroid: Boolean(appBuildContent && /com\.android\.(application|library)/.test(appBuildContent)) || Boolean(manifest),
    label,
    applicationId,
    namespace,
    compileSdk,
    minSdk,
    targetSdk,
    versionName,
    versionCode,
    gradleVersion,
    modules,
    appModule,
    manifestPath,
    buildFile: appModuleInfo?.buildFile ?? null,
    entryFile,
    kotlinFiles,
    javaFiles,
    xmlFiles,
    gradleFiles,
    usesCompose,
    usesNdk,
    usesKotlinDsl: gradleFiles.some((p) => p.endsWith('.kts')),
    hasTests: paths.some((p) => /src\/(test|androidTest)\//.test(p)),
    fileCount: paths.length,
    codeBytes,
    dependencies: dependencies || 12,
    variants: ['debug', 'release'],
    permissions,
    previews: kotlinFiles.filter((p) => /preview|sample/i.test(p)).length,
  };
}

export type FlatFile = {
  path: string;
  name: string;
  dir: string;
  ext: string;
};

export function flattenFiles(paths: string[]): FlatFile[] {
  return paths.map((path) => {
    const segments = path.split('/');
    const name = segments[segments.length - 1] ?? path;
    const dot = name.lastIndexOf('.');
    return {
      path,
      name,
      dir: segments.slice(0, -1).join('/'),
      ext: dot > 0 ? name.slice(dot + 1).toLowerCase() : '',
    };
  });
}
