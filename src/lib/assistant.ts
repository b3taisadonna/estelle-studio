import type { AndroidProject, BuildState, RepoInfo } from './types';
import { formatBytes, formatNumber } from './format';
import { knowledgeAnswer } from './knowledge';

export type AssistantActionId =
  | 'build'
  | 'run'
  | 'device'
  | 'apk'
  | 'logcat'
  | 'profiler'
  | 'sdk'
  | 'git'
  | 'settings'
  | 'search'
  | 'project';

export type AssistantAction = { id: AssistantActionId; label: string };

export type AssistantMessage = {
  id: number;
  from: 'bot' | 'user';
  text: string;
  actions?: AssistantAction[];
  tone?: 'ok' | 'warn';
};

export type AssistantContext = {
  repo: RepoInfo;
  project: AndroidProject;
  build: BuildState;
  device: 'off' | 'booting' | 'running';
  dirtyCount: number;
  hasToken: boolean;
  errorCount: number;
};

export type AssistantReply = {
  text: string;
  actions?: AssistantAction[];
  tone?: 'ok' | 'warn';
};

function buildStatusLine(ctx: AssistantContext): string {
  if (ctx.build.status === 'running') return `Der Build läuft gerade (${ctx.build.progress} %).`;
  if (ctx.build.status === 'success' && ctx.build.artifact) {
    return `Letzter Build: ${ctx.build.artifact.path} · ${formatBytes(ctx.build.artifact.size)} · ${(ctx.build.durationMs / 1000).toFixed(1)} s.`;
  }
  return 'In dieser Sitzung wurde noch nichts gebaut.';
}

export function nextStep(ctx: AssistantContext): AssistantReply {
  const { project, build, device, dirtyCount } = ctx;

  if (!project.isAndroid) {
    return {
      text: 'In diesem Repository steckt kein Android-App-Modul. Baum, Suche und Editor funktionieren trotzdem — für einen Build fehlt aber die App-Konfiguration. Für ein echtes Android-Projekt passt z. B. android/architecture-samples.',
      actions: [{ id: 'project', label: 'Projektübersicht' }],
    };
  }

  if (build.status === 'running') {
    return {
      text: `Der Build läuft gerade (${build.progress} %). Die Gradle-Ausgabe steht im Build-Panel; ich melde mich, sobald das APK fertig ist.`,
      actions: [{ id: 'logcat', label: 'Logcat' }],
    };
  }

  if (build.status === 'success' && build.artifact) {
    if (device !== 'running') {
      return {
        text: `Das APK ${build.artifact.path} (${formatBytes(build.artifact.size)}) ist fertig. Nächster Schritt: Emulator starten und die App ausführen — oder das Artefakt im APK-Analyzer ansehen.`,
        actions: [
          { id: 'run', label: 'App starten' },
          { id: 'apk', label: 'APK-Analyzer' },
        ],
      };
    }
    return {
      text: 'Build und Emulator stehen. Öffne Logcat für den App-Start oder den Profiler für Messwerte.',
      actions: [
        { id: 'logcat', label: 'Logcat' },
        { id: 'profiler', label: 'Profiler' },
      ],
    };
  }

  if (dirtyCount > 0) {
    return {
      text: `${dirtyCount} Datei(en) haben lokale Änderungen. Sie bleiben in dieser Sitzung erhalten; „Änderungen verwerfen“ in den Einstellungen setzt sie zurück. Danach: Build starten.`,
      actions: [
        { id: 'build', label: 'Build starten' },
        { id: 'settings', label: 'Einstellungen' },
      ],
    };
  }

  return {
    text: `Nächster Schritt für ${project.label}: Build starten (assembleDebug für :${project.appModule}). Danach Emulator, App-Start und APK-Analyzer.`,
    actions: [
      { id: 'build', label: 'Build starten' },
      { id: 'sdk', label: 'SDK prüfen' },
    ],
  };
}

export function assistantWelcome(repo: RepoInfo, project: AndroidProject, dirtyCount: number): AssistantReply {
  const step = nextStep({
    repo,
    project,
    build: { status: 'idle', lines: [], progress: 0, artifact: null, startedAt: null, durationMs: 0 },
    device: 'off',
    dirtyCount,
    hasToken: false,
    errorCount: 0,
  });
  const summary = project.isAndroid
    ? `${project.label} · ${project.applicationId} · API ${project.compileSdk}, Gradle ${project.gradleVersion}`
    : `${repo.fullName} · kein Android-App-Modul erkannt`;
  return {
    text: `Hallo! Ich bin dein Informatik-Meister und begleite dich durch ${repo.fullName} (Branch ${repo.defaultBranch}).\n${summary} — ${formatNumber(project.fileCount)} Dateien, ${project.modules.length} Modul(e).\n\n${step.text}\n\nFrag mich außerdem alles zu Informatik: Algorithmen, Datenstrukturen, SQL, Netze, Android, Kotlin, Git, Sicherheit und mehr.`,
    actions: step.actions,
  };
}

export function assistantBuildDone(ctx: AssistantContext): AssistantReply {
  const artifact = ctx.build.artifact;
  if (!artifact) return nextStep(ctx);
  return {
    text: `Build erfolgreich in ${(ctx.build.durationMs / 1000).toFixed(1)} s — ${artifact.path} (${formatBytes(artifact.size)}). Du kannst das APK jetzt im Analyzer prüfen oder die App im Emulator starten.`,
    actions: [
      { id: 'apk', label: 'APK-Analyzer' },
      { id: ctx.device === 'running' ? 'run' : 'device', label: ctx.device === 'running' ? 'App starten' : 'Emulator' },
    ],
    tone: 'ok',
  };
}

export function assistantDeviceReady(): AssistantReply {
  return {
    text: 'Der Emulator Pixel 8 (API 35) läuft. Logcat streamt bereits — „App starten“ installiert das APK und öffnet die MainActivity.',
    actions: [
      { id: 'logcat', label: 'Logcat öffnen' },
      { id: 'run', label: 'App starten' },
    ],
  };
}

export function assistantBranchSwitched(branch: string, fileCount: number, project: AndroidProject): AssistantReply {
  return {
    text: `Branch „${branch}“ geladen — ${formatNumber(fileCount)} Dateien, ${project.modules.length} Modul(e), API ${project.compileSdk}. Baum, Editor und Commits zeigen jetzt diesen Stand.`,
    actions: [
      { id: 'git', label: 'Git-Ansicht' },
      { id: 'project', label: 'Projektübersicht' },
    ],
  };
}

function greet(ctx: AssistantContext): AssistantReply {
  const step = nextStep(ctx);
  return {
    text: `Hi! Ich bin dein Informatik-Meister und Prozessbegleiter — ich kenne Projekt, Build, Emulator und Logcat und erkläre dir Informatik-Grundlagen.\n\n${step.text}`,
    actions: step.actions,
  };
}

export function assistantReply(input: string, ctx: AssistantContext): AssistantReply {
  const text = input.toLowerCase();
  const { repo, project, build, device, errorCount, hasToken } = ctx;

  if (/\b(hallo|hi|hey|moin|servus|guten tag)\b/.test(text)) return greet(ctx);

  if (/(wer bist du|was kannst du|deine fähigkeiten|welche themen|hilfe themen)/.test(text)) {
    return {
      text: 'Ich bin dein Informatik-Meister in Estelle Studio: Ich begleite den Ablauf Import → Editor → Build → Emulator → APK und erkläre Informatik-Grundlagen.\n\nProjekt: Build, APK, Emulator, Logcat, Profiler, SDK, Branches, Suche, GitHub-Token.\nInformatik: O-Notation, Datenstrukturen, Algorithmen, Rekursion, SQL, HTTP/REST, TCP/UDP, Betriebssysteme, Git, Nebenläufigkeit, Kotlin/Java, Android, Testing, Clean Code, Sicherheit, Lizenzen, KI.\n\nAlles lokal, ohne Cloud.',
      actions: [
        { id: 'build', label: 'Build starten' },
        { id: 'apk', label: 'APK-Analyzer' },
      ],
    };
  }

  if (/(nächste|naechste|was jetzt|wie weiter|weiter\?|hilfe|schritt|anfangen|loslegen)/.test(text)) {
    return nextStep(ctx);
  }

  if (/(build|gradle|assemble|kompil|bauen|baue|compile)/.test(text)) {
    return {
      text: `So plant Estelle den Build für :${project.appModule}:\nconfigure → :app:preBuild → aapt2 (Ressourcen) → Kotlin/Java → d8/r8 → package${build.artifact ? 'Debug' : ''} → Signierung.\n\nDer Ablauf ist originalgetreu simuliert (echte APKs kommen aus den GitHub-Releases oder dem generierten android.yml-Workflow). ${buildStatusLine(ctx)}`,
      actions: [
        { id: 'build', label: 'Build starten' },
        { id: 'logcat', label: 'Build-Log' },
      ],
    };
  }

  if (/(apk|artefakt|signier|release|sha)/.test(text)) {
    if (build.artifact) {
      return {
        text: `${build.artifact.path}\n${formatBytes(build.artifact.size)} · SHA-1 ${build.artifact.sha1.slice(0, 12)}…\nModul :${build.artifact.module} · minSdk ${build.artifact.minSdk} · targetSdk ${build.artifact.targetSdk}\nSigniert mit ${build.artifact.signedWith} (simuliert).`,
        actions: [{ id: 'apk', label: 'APK-Analyzer' }],
      };
    }
    return {
      text: 'Es gibt noch kein Artefakt. Starte zuerst einen Build — danach stehen APK-Größe, Dateiverteilung und Workflow im APK-Analyzer.',
      actions: [{ id: 'build', label: 'Build starten' }],
    };
  }

  if (/(emulator|gerät|geraet|adb|app starten|app ausführen|app ausfuehren|app installieren)/.test(text)) {
    if (device === 'off') {
      return {
        text: 'Der Emulator ist aus. Pixel 8 (API 35) starten, dann „Ausführen“ — Estelle installiert das Debug-APK und öffnet die MainActivity.',
        actions: [
          { id: 'device', label: 'Emulator' },
          { id: 'run', label: 'App starten' },
        ],
      };
    }
    if (device === 'booting') {
      return { text: 'Der Emulator bootet gerade (ca. 8 Sekunden). Logcat ist gleich bereit.', actions: [{ id: 'device', label: 'Gerät ansehen' }] };
    }
    return {
      text: 'Der Emulator läuft. Logcat streamt die laufenden App-Logs, der Profiler zeigt Messwerte zum Start.',
      actions: [
        { id: 'logcat', label: 'Logcat' },
        { id: 'profiler', label: 'Profiler' },
      ],
    };
  }

  if (/(logcat|log|fehler|error|absturz|crash|exception)/.test(text)) {
    return {
      text:
        errorCount > 0
          ? `Im Logcat stehen ${errorCount} Fehlerzeilen. Öffne das Panel, filtere nach „E“ und lies den Stacktrace von unten nach oben.`
          : 'Aktuell keine Fehlerzeilen im Logcat. Die Logs sind ein realistisches Pixel-8-Profil; nach dem App-Start erscheinen ActivityManager- und Compose-Zeilen.',
      actions: [{ id: 'logcat', label: 'Logcat öffnen' }],
    };
  }

  if (/(profil|performance|fps|jank)/.test(text)) {
    return {
      text: `Der Profiler zeigt CPU-, Speicher- und Frame-Verläufe für ${project.label}. Starte die App im Emulator, dann öffne den Profiler für Messwerte.`,
      actions: [
        { id: 'profiler', label: 'Profiler' },
        { id: 'device', label: 'Gerät' },
      ],
    };
  }

  if (/(sdk|api[- ]?level|compile|minSdk|targetSdk|ndk|cmake)/.test(text)) {
    return {
      text: `SDK-Stand: compileSdk ${project.compileSdk}, minSdk ${project.minSdk}, targetSdk ${project.targetSdk}, Gradle ${project.gradleVersion}. ${project.usesNdk ? 'NDK/CMake ist aktiv. ' : ''}Alle installierten Pakete und API-Stufen stehen im SDK-Manager.`,
      actions: [{ id: 'sdk', label: 'SDK-Manager' }],
    };
  }

  if (/(branch|zweig|synchron|sync)/.test(text)) {
    return {
      text: `Aktueller Branch: ${repo.defaultBranch}. In der Git-Ansicht kannst du zwischen den Branches wechseln — Baum, Dateien und Commits laden dann neu, ohne das Repo erneut zu importieren. „Synchronisieren“ holt den neuesten Stand des aktuellen Branches.`,
      actions: [{ id: 'git', label: 'Git-Ansicht' }],
    };
  }

  if (/(token|limit|rate|anmeld|privat|einstellung|zugang)/.test(text)) {
    return {
      text: hasToken
        ? 'Ein Personal Access Token ist hinterlegt — private Repos und höhere API-Limits funktionieren. Verwalten kannst du ihn in den Einstellungen.'
        : 'Ohne Token erlaubt GitHub 60 Anfragen pro Stunde; ein Import kostet etwa 4. Für private Repos oder mehr Limit: Einstellungen → GitHub-Zugang → Token hinterlegen.',
      actions: [{ id: 'settings', label: 'Einstellungen' }],
    };
  }

  if (/(suche öffnen|datei finden|dateien suchen|wo ist die datei|finde die datei)/.test(text)) {
    return {
      text: `Die Suche findet Dateien und geladene Inhalte in ${formatNumber(project.fileCount)} Dateien. Tippe einen Klassennamen oder Pfadteil — Treffer öffnen direkt im Editor.`,
      actions: [{ id: 'search', label: 'Suche öffnen' }],
    };
  }

  if (/(tests im projekt|testquellen|junit im projekt|welche tests)/.test(text)) {
    return {
      text: project.hasTests
        ? 'Das Projekt enthält Testquellen (src/test bzw. src/androidTest). Estelle führt sie nicht aus — der Build-Ablauf prüft die Testaufgaben aber mit.'
        : 'In diesem Projekt sind keine Testquellen erkannt.',
      actions: [{ id: 'project', label: 'Projektübersicht' }],
    };
  }

  if (/(compose im projekt|jetpack compose|nutzt.*compose)/.test(text)) {
    return {
      text: `${project.label} nutzt ${project.usesCompose ? 'Jetpack Compose' : 'klassische Views'} · ${formatNumber(project.kotlinFiles.length)} Kotlin- und ${formatNumber(project.javaFiles.length)} Java-Dateien · ${formatNumber(project.dependencies)} Abhängigkeiten.`,
      actions: [{ id: 'project', label: 'Projektübersicht' }],
    };
  }

  if (/(danke|super|top|klasse)/.test(text)) {
    return { text: 'Gern! Wenn du weiterbauen willst: Ich bin immer über den Assistenten in der Werkzeugleiste erreichbar.' };
  }

  const knowledge = knowledgeAnswer(text);
  if (knowledge) {
    return { text: `${knowledge.title}\n\n${knowledge.text}` };
  }

  return {
    text: 'Dazu habe ich lokal keine Erklärung — ich arbeite ohne Cloud und stütze mich auf ein kuratiertes Informatik-Wissen.\n\nFrag mich z. B. nach: O-Notation, Datenstrukturen, Rekursion, SQL, HTTP/REST, TCP/UDP, Betriebssystemen, Git (Merge/Rebase), Nebenläufigkeit, Kotlin/Java, Android, Tests, Clean Code, Verschlüsselung oder Lizenzen. Für den Projektablauf helfe ich bei Build, APK, Emulator, Logcat, SDK, Branches und Suche.',
    actions: [
      { id: 'build', label: 'Build starten' },
      { id: 'apk', label: 'APK-Analyzer' },
      { id: 'logcat', label: 'Logcat' },
    ],
  };
}
