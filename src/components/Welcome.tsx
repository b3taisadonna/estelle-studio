import { useState, type FormEvent } from 'react';
import { Icon } from './Icon';

const SAMPLES = [
  { repo: 'android/architecture-samples', title: 'Architecture Samples', note: 'Todo-App, MVVM, Varianten' },
  { repo: 'android/compose-samples', title: 'Compose Samples', note: 'Jetpack Compose Beispiele' },
  { repo: 'android/nowinandroid', title: 'Now in Android', note: 'Modulare Referenz-App' },
  { repo: 'google/accompanist', title: 'Accompanist', note: 'Compose-Bibliothek' },
];

const COMPONENTS: { title: string; icon: 'spark' | 'sdk' | 'build' | 'device' | 'apk' | 'settings'; items: string[] }[] = [
  {
    title: 'Entwicklungsumgebung',
    icon: 'spark',
    items: [
      'Editor mit Syntax-Hervorhebung für Kotlin, Java, XML und Gradle',
      'Projektbaum, Suche und Git-Verlauf direkt aus dem Repository',
      'Layout-Vorschau und Compose-Erkennung je Modul',
      'Versionskontrolle: Branches, Commits und Datei-Status',
    ],
  },
  {
    title: 'Android SDK',
    icon: 'sdk',
    items: [
      'SDK-Plattformen von API 34 bis 36',
      'Build-Tools 34 und 35 (aapt2, d8/r8, zipalign, apksigner)',
      'Platform-Tools mit ADB und Fastboot',
      'Command-line Tools: sdkmanager, avdmanager, apkanalyzer',
    ],
  },
  {
    title: 'Build-System',
    icon: 'build',
    items: [
      'Gradle-Wrapper-Version aus dem Repository erkannt',
      'Debug- und Release-Varianten inklusive R8-Verkleinerung',
      'Abhängigkeiten, SDK-Level und Compose aus den Build-Dateien gelesen',
      'Build-Protokoll als Download',
    ],
  },
  {
    title: 'Test & Debugging',
    icon: 'device',
    items: [
      'Emulator-Profile für Pixel, Tablet, Wear OS und Android TV',
      'Logcat mit Level-Filtern und Suche',
      'Profiler für CPU, Speicher und Netzwerk',
      'Layout- und Datenbank-Inspektor als Werkzeugfenster',
    ],
  },
  {
    title: 'APKs',
    icon: 'apk',
    items: [
      'APK-Analyse mit Aufteilung nach Dex, Ressourcen und Libs',
      'Release-APKs direkt aus den GitHub-Releases des Repos',
      'CI-Workflow für echte APK-Builds per GitHub Actions',
      'Signatur- und Metadaten-Vorschau',
    ],
  },
  {
    title: 'Optionale Pakete',
    icon: 'settings',
    items: [
      'NDK und CMake für native Module',
      'Google Play Services',
      'Google USB Driver für physische Geräte',
      'Android Emulator Hypervisor Driver',
    ],
  },
];

type Props = {
  onImport: (input: string) => void;
  recent: string[];
};

export function Welcome({ onImport, recent }: Props) {
  const [value, setValue] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const target = value.trim();
    if (!target) return;
    onImport(target);
  };

  return (
    <div className="welcome">
      <div className="welcome-glow" aria-hidden="true" />
      <header className="welcome-head">
        <div className="brand large">
          <span className="brand-mark">E</span>
          <span className="brand-name">Estelle Studio</span>
        </div>
        <div className="welcome-head-actions">
          <span className="pill">Android-IDE im Browser</span>
          <a
            className="pill"
            href="https://github.com/settings/tokens"
            target="_blank"
            rel="noreferrer noopener"
            title="Personal Access Token auf GitHub erstellen"
          >
            Token erstellen
          </a>
        </div>
      </header>

      <main className="welcome-main">
        <section className="hero">
          <h1>
            Dein Android-Studio-Workflow,
            <br />
            <span className="grad">direkt aus jedem GitHub-Repo.</span>
          </h1>
          <p className="hero-sub">
            Repository einfügen, Estelle liest Modulstruktur, Gradle-Wrapper, SDK-Level und Manifest — und öffnet
            die vollständige IDE: Projektbaum, Editor, Build-Konsole, SDK-Manager, Emulator, Logcat, Profiler und
            APK-Analyse.
          </p>

          <form className="import-card" onSubmit={submit}>
            <label htmlFor="repo-input">GitHub-Repository</label>
            <div className="import-row">
              <span className="import-prefix">github.com/</span>
              <input
                id="repo-input"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="android/architecture-samples"
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className="btn primary" disabled={!value.trim()}>
                Projekt importieren
                <Icon name="chevron" size={14} />
              </button>
            </div>
            <div className="samples">
              <span className="samples-label">Beispiele</span>
              {SAMPLES.map((sample) => (
                <button
                  key={sample.repo}
                  type="button"
                  className="sample"
                  onClick={() => {
                    setValue(sample.repo);
                    onImport(sample.repo);
                  }}
                >
                  <strong>{sample.title}</strong>
                  <span>{sample.note}</span>
                </button>
              ))}
            </div>
            {recent.length > 0 && (
              <div className="recent">
                <span className="samples-label">Zuletzt</span>
                {recent.map((repo) => (
                  <button key={repo} type="button" className="recent-chip" onClick={() => onImport(repo)}>
                    {repo}
                  </button>
                ))}
              </div>
            )}
          </form>

          <p className="fineprint">
            Öffentliche Repositories funktionieren ohne Anmeldung. Für private Repos oder mehr API-Kontingent
            hinterlege in den Einstellungen einen Personal Access Token (nur lokal gespeichert).
          </p>
        </section>

        <section className="features">
          <h2>Alles, was dazu gehört</h2>
          <div className="feature-grid">
            {COMPONENTS.map((group) => (
              <article className="feature-card" key={group.title}>
                <div className="feature-head">
                  <span className="feature-icon">
                    <Icon name={group.icon} size={17} />
                  </span>
                  <h3>{group.title}</h3>
                </div>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="limit-note">
          <div className="limit-head">
            <Icon name="warning" size={16} />
            <strong>Wie hier APKs entstehen</strong>
          </div>
          <p>
            Ein Browser kann keinen Android-Compiler ausführen — dafür braucht es JDK, Android SDK und Build-Tools.
            Estelle bildet deshalb den kompletten Ablauf originalgetreu nach: Gradle-Tasks, Varianten, R8,
            Signierung und APK-Struktur. Echte, installierbare APKs bekommst du auf zwei Wegen direkt hier:
            über die <strong>Release-APKs des Repositories</strong> und über den <strong>generierten
            GitHub-Actions-Workflow</strong>, der in deinem Repo tatsächlich <code>assembleDebug</code> ausführt.
          </p>
        </section>
      </main>

      <footer className="welcome-foot">
        <span>Estelle Studio 1.0</span>
        <span>Kotlin · Java · Jetpack Compose · Gradle</span>
        <span>SDK 34 – 36</span>
      </footer>
    </div>
  );
}

export type ImportStage = {
  label: string;
  status: 'wait' | 'active' | 'done';
};

type ImportProps = {
  stages: ImportStage[];
  error: string | null;
  onRetry: () => void;
  onCancel: () => void;
};

export function ImportScreen({ stages, error, onRetry, onCancel }: ImportProps) {
  return (
    <div className="import-screen">
      <div className="import-panel">
        <div className="import-logo">
          <span className="brand-mark">E</span>
          <span className={error ? 'spinner stopped' : 'spinner'} aria-hidden="true" />
        </div>
        <h2>{error ? 'Import fehlgeschlagen' : 'Projekt wird importiert'}</h2>
        <p className="import-sub">
          {error
            ? 'Estelle konnte das Repository nicht vollständig lesen.'
            : 'Gradle-Projekt lesen, Module erkennen, SDK-Versionen prüfen.'}
        </p>

        {error ? (
          <>
            <div className="error-box">
              <Icon name="warning" size={16} />
              <span>{error}</span>
            </div>
            <div className="import-actions">
              <button type="button" className="btn" onClick={onCancel}>
                Zurück
              </button>
              <button type="button" className="btn primary" onClick={onRetry}>
                Erneut versuchen
              </button>
            </div>
          </>
        ) : (
          <>
            <ol className="stage-list">
              {stages.map((stage) => (
                <li key={stage.label} className={`stage ${stage.status}`}>
                  <span className="stage-dot">
                    {stage.status === 'done' ? <Icon name="check" size={12} /> : stage.status === 'active' ? <span className="pulse" /> : null}
                  </span>
                  <span>{stage.label}</span>
                </li>
              ))}
            </ol>
            <div className="import-actions">
              <button type="button" className="btn" onClick={onCancel}>
                Abbrechen
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
