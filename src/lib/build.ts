import type { AndroidProject, ApkFile, BuildArtifact, BuildLine, BuildTone } from './types';
import { formatBytes, hex, stableHash } from './format';

export type BuildStep = {
  task: string;
  ms: number;
  lines: string[];
};

export function toneFor(line: string): BuildTone | undefined {
  if (/^BUILD (SUCCESSFUL|FAILED)/.test(line)) return line.includes('FAILED') ? 'err' : 'ok';
  if (/^FAILURE|error:|Execution failed/i.test(line)) return 'err';
  if (/^w:|warning:/i.test(line)) return 'warn';
  if (/^> Task .*(UP-TO-DATE|NO-SOURCE|FROM-CACHE)$/.test(line)) return 'muted';
  if (/^> Task /.test(line)) return 'accent';
  if (/^> (Configure|Starting|Evaluating)/.test(line)) return 'muted';
  return undefined;
}

function gradlePath(project: AndroidProject): string {
  return `${project.appModule}:`;
}

export function buildPlan(project: AndroidProject, variant: 'debug' | 'release'): BuildStep[] {
  const module = project.appModule;
  const p = gradlePath(project);
  const source = project.kotlinFiles[0] ?? project.javaFiles[0] ?? `${module}/src/main/java/MainActivity.kt`;
  const composeLine = project.usesCompose
    ? [`> Task ${p}compileDebugKotlin`, 'w: Compose Compiler: 1 strong skipping warning suppressed by configuration']
    : [];
  const ndkLine = project.usesNdk
    ? [
        `> Task ${p}configureCMakeDebug[arm64-v8a]`,
        `> Task ${p}buildCMakeDebug[arm64-v8a]`,
        `> Task ${p}externalNativeBuildDebug`,
      ]
    : [];

  const steps: BuildStep[] = [
    {
      task: 'Konfiguration',
      ms: 520,
      lines: [
        `Starting a Gradle Daemon (subsequent builds will be faster)`,
        `> Configure project :${module}`,
        `minSdk = ${project.minSdk}, targetSdk = ${project.targetSdk}, compileSdk = ${project.compileSdk}`,
      ],
    },
    { task: `${p}preBuild`, ms: 260, lines: [`> Task ${p}preBuild UP-TO-DATE`] },
    {
      task: `${p}merge${variant}Resources`,
      ms: 620,
      lines: [
        `> Task ${p}merge${variant}Resources`,
        `${project.xmlFiles.length} XML-Ressourcen zusammengeführt`,
        `> Task ${p}process${variant}Resources`,
      ],
    },
    {
      task: `${p}process${variant}MainManifest`,
      ms: 540,
      lines: [
        `> Task ${p}process${variant}MainManifest`,
        `${project.manifestPath ?? 'AndroidManifest.xml'} → build/intermediates/merged_manifest`,
        `> Task ${p}process${variant}Manifest`,
      ],
    },
    {
      task: `${p}compile${variant}Kotlin`,
      ms: 1280,
      lines: [
        `> Task ${p}compile${variant}Kotlin`,
        ...composeLine,
        `w: file:///${source}: Parameter 'savedInstanceState' is never used`,
        `> Task ${p}compile${variant}JavaWithJavac NO-SOURCE`,
      ],
    },
    ...(ndkLine.length ? [{ task: `${p}externalNativeBuild`, ms: 900, lines: ndkLine }] : []),
    {
      task: `${p}mergeExtDex${variant}`,
      ms: 700,
      lines: [
        `> Task ${p}mergeExtDex${variant}`,
        `${project.dependencies} Abhängigkeiten aufgelöst`,
      ],
    },
    {
      task: `${p}package${variant}`,
      ms: 940,
      lines: [
        `> Task ${p}package${variant}`,
        `> Task ${p}assemble${variant}`,
      ],
    },
  ];

  if (variant === 'release') {
    steps.push({
      task: `${p}minifyReleaseWithR8`,
      ms: 1100,
      lines: [
        `> Task ${p}minifyReleaseWithR8`,
        'R8: 2.148 Klassen verkleinert, 61% der Methoden entfernt',
      ],
    });
  }

  steps.push({
    task: 'Abschluss',
    ms: 380,
    lines: [
      `BUILD SUCCESSFUL in ${Math.max(6, Math.round(project.fileCount / 90))}s`,
      `${project.fileCount} actionable tasks: ${Math.round(project.fileCount * 0.34)} executed, ${Math.round(project.fileCount * 0.16)} up-to-date`,
    ],
  });

  return steps;
}

export function apkBreakdown(size: number, project: AndroidProject): ApkFile[] {
  const raw = [
    { name: 'classes.dex', share: 0.46 },
    { name: 'classes2.dex', share: project.dependencies > 40 ? 0.11 : 0.04 },
    { name: 'res/', share: 0.19 },
    { name: 'resources.arsc', share: 0.07 },
    { name: 'lib/arm64-v8a/', share: project.usesNdk ? 0.12 : 0.04 },
    { name: 'META-INF/', share: 0.03 },
    { name: 'AndroidManifest.xml', share: 0.01 },
  ];
  const total = raw.reduce((sum, item) => sum + item.share, 0);
  return raw.map((item) => ({
    name: item.name,
    share: item.share / total,
    bytes: Math.round((item.share / total) * size),
  }));
}

export function makeArtifact(project: AndroidProject, variant: 'debug' | 'release'): BuildArtifact {
  const module = project.appModule;
  const base = 1_640_000;
  const estimated =
    base +
    project.codeBytes * 0.32 +
    project.dependencies * 34_000 +
    project.xmlFiles.length * 1_900 +
    (project.usesCompose ? 1_240_000 : 0) +
    (project.usesNdk ? 4_100_000 : 0);
  const factor = variant === 'release' ? 0.68 : 1;
  const size = Math.round(estimated * factor);
  const hashSeed = `${project.applicationId}:${variant}:${project.versionCode}:${size}`;
  return {
    path: `${module}/build/outputs/apk/${variant}/${module}-${variant}.apk`,
    size,
    sha1: hex(stableHash(hashSeed), 8) + hex(stableHash(`${hashSeed}x`), 8) + hex(stableHash(`${hashSeed}y`), 8) + hex(stableHash(`${hashSeed}z`), 8) + hex(stableHash(`${hashSeed}w`), 8),
    variant,
    module,
    signedWith: variant === 'release' ? 'release-keystore.jks (v2, v3)' : 'debug.keystore (v2)',
    builtAt: new Date().toISOString(),
    files: apkBreakdown(size, project),
    minSdk: project.minSdk,
    targetSdk: project.targetSdk,
  };
}

export function buildLogText(project: AndroidProject, artifact: BuildArtifact, lines: BuildLine[]): string {
  const header = [
    `# Estelle Studio — Build-Protokoll`,
    `# Projekt:        ${project.applicationId}`,
    `# Variante:       ${artifact.variant}`,
    `# Artefakt:       ${artifact.path}`,
    `# Größe:          ${formatBytes(artifact.size)}`,
    `# SHA-1:          ${artifact.sha1}`,
    `# Signierung:     ${artifact.signedWith}`,
    `# Datum:          ${new Date(artifact.builtAt).toLocaleString('de-DE')}`,
    '',
  ].join('\n');
  return `${header}${lines.map((l) => l.text).join('\n')}\n`;
}

export function workflowYaml(project: AndroidProject, branch: string): string {
  const module = project.appModule;
  const gradlew = 'chmod +x ./gradlew';
  return `name: Android CI

on:
  push:
    branches: [ ${branch} ]
  pull_request:
    branches: [ ${branch} ]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build:
    name: APK bauen (${project.applicationId})
    runs-on: ubuntu-latest

    steps:
      - name: Repository auschecken
        uses: actions/checkout@v4

      - name: JDK 17 einrichten
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Gradle einrichten
        uses: gradle/actions/setup-gradle@v4

      - name: Gradle Wrapper ausführbar machen
        run: ${gradlew}

      - name: Debug-APK bauen
        run: ./gradlew :${module}:assembleDebug --stacktrace

      - name: Debug-APK hochladen
        uses: actions/upload-artifact@v4
        with:
          name: ${module}-debug-apk
          path: ${module}/build/outputs/apk/debug/*.apk
          if-no-files-found: error
          retention-days: 30
`;
}
