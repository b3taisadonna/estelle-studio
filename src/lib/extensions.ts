export type ExtensionCategory = 'android' | 'kotlin' | 'quality' | 'ui' | 'git' | 'workflow';

export type ExtensionInfo = {
  id: string;
  name: string;
  publisher: string;
  description: string;
  category: ExtensionCategory;
  version: string;
  latest: string;
  rating: number;
  downloads: string;
  sizeMb: number;
  bundled?: boolean;
  preview?: boolean;
};

export type ExtensionState = {
  installed: boolean;
  enabled: boolean;
  version: string;
};

export type ExtensionStates = Record<string, ExtensionState>;

export const EXTENSION_CATEGORIES: { id: ExtensionCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Alle' },
  { id: 'android', label: 'Android' },
  { id: 'kotlin', label: 'Kotlin' },
  { id: 'quality', label: 'Code-Qualität' },
  { id: 'ui', label: 'Oberfläche' },
  { id: 'git', label: 'Git' },
  { id: 'workflow', label: 'Workflow' },
];

export const EXTENSIONS: ExtensionInfo[] = [
  {
    id: 'firebase-assistant',
    name: 'Firebase Assistant',
    publisher: 'Google',
    description:
      'Verknüpft Firebase-Dienste (Auth, Firestore, Crashlytics) mit dem Projekt und trägt die Gradle-Abhängigkeiten ein.',
    category: 'android',
    version: '4.2.1',
    latest: '4.2.1',
    rating: 4.6,
    downloads: '12,4 Mio.',
    sizeMb: 6.8,
    bundled: true,
  },
  {
    id: 'database-inspector',
    name: 'Database Inspector',
    publisher: 'Google',
    description:
      'Zeigt Room- und SQLite-Datenbanken der laufenden App, führt Abfragen aus und beobachtet Änderungen live.',
    category: 'android',
    version: '1.1.4',
    latest: '1.2.0',
    rating: 4.5,
    downloads: '9,1 Mio.',
    sizeMb: 3.4,
    bundled: true,
  },
  {
    id: 'drawable-preview',
    name: 'Android Drawable Preview',
    publisher: 'Alexander Chigrik',
    description: 'Rendert Vektor- und Bitmap-Drawables direkt im Projektbaum und in der Autovervollständigung.',
    category: 'android',
    version: '2024.3',
    latest: '2024.3',
    rating: 4.5,
    downloads: '2,3 Mio.',
    sizeMb: 1.2,
  },
  {
    id: 'adb-idea',
    name: 'ADB Idea',
    publisher: 'Philippe Breault',
    description: 'Schnellaktionen für Geräte: App neu starten, Daten löschen, Berechtigungen zurücksetzen, Prozess beenden.',
    category: 'android',
    version: '3.4.0',
    latest: '3.4.0',
    rating: 4.4,
    downloads: '1,8 Mio.',
    sizeMb: 0.6,
  },
  {
    id: 'compose-preview',
    name: 'Compose Preview Inspector',
    publisher: 'Google',
    description: 'Erweiterte Vorschau für @Preview-Composables mit Themes, Gerätegrößen und Interaktionsmodus.',
    category: 'android',
    version: '1.0.2',
    latest: '1.0.2',
    rating: 4.3,
    downloads: '740 k',
    sizeMb: 4.1,
  },
  {
    id: 'kotlin-multiplatform',
    name: 'Kotlin Multiplatform',
    publisher: 'JetBrains',
    description:
      'Zielplattformen für KMP-Module verwalten, gemeinsamen Code teilen und iOS-/Desktop-Targets synchronisieren.',
    category: 'kotlin',
    version: '2.1.0',
    latest: '2.1.2',
    rating: 4.7,
    downloads: '6,2 Mio.',
    sizeMb: 8.4,
  },
  {
    id: 'ktlint',
    name: 'Ktlint (Spotless)',
    publisher: 'Pinterest',
    description: 'Prüft und formatiert Kotlin nach den offiziellen Style-Regeln, inklusive Auto-Format beim Speichern.',
    category: 'kotlin',
    version: '1.5.0',
    latest: '1.5.0',
    rating: 4.4,
    downloads: '3,7 Mio.',
    sizeMb: 1.1,
  },
  {
    id: 'kotlin-notebook',
    name: 'Kotlin Notebook',
    publisher: 'JetBrains',
    description: 'Ausführbare Notebook-Zellen für Datenanalyse und API-Experimente mit Kotlin im Projektkontext.',
    category: 'kotlin',
    version: '0.9.1',
    latest: '0.9.1',
    rating: 4.2,
    downloads: '410 k',
    sizeMb: 12.0,
  },
  {
    id: 'detekt',
    name: 'Detekt',
    publisher: 'detekt',
    description: 'Statische Analyse für Kotlin: Complexity, Code Smells, ungenutzte Deklarationen und eigene Regel-Sets.',
    category: 'quality',
    version: '1.23.7',
    latest: '1.23.7',
    rating: 4.5,
    downloads: '2,9 Mio.',
    sizeMb: 2.6,
  },
  {
    id: 'sonarlint',
    name: 'SonarQube for IDE',
    publisher: 'SonarSource',
    description: 'Analysiert Kotlin, Java und XML auf Bugs und Sicherheitsmuster, synchron mit SonarQube-Profilen.',
    category: 'quality',
    version: '10.8.1',
    latest: '10.9.0',
    rating: 4.6,
    downloads: '5,4 Mio.',
    sizeMb: 9.3,
  },
  {
    id: 'material-theme',
    name: 'Material Theme UI',
    publisher: 'Gerard Paligot',
    description: 'Farbthemen und Editor-Designs im Material-Stil, inklusive angepasster Icons und Tab-Farben.',
    category: 'ui',
    version: '7.4.0',
    latest: '7.4.0',
    rating: 4.4,
    downloads: '8,8 Mio.',
    sizeMb: 5.2,
  },
  {
    id: 'codeglance',
    name: 'CodeGlance Pro',
    publisher: 'Vladimir Schneider',
    description: 'Minimap am rechten Editorrand mit Syntaxfarben und Markierungen für Fehler und Suchtreffer.',
    category: 'ui',
    version: '1.7.3',
    latest: '1.7.3',
    rating: 4.6,
    downloads: '4,1 Mio.',
    sizeMb: 0.8,
  },
  {
    id: 'rainbow-brackets',
    name: 'Rainbow Brackets',
    publisher: 'izhangzhihao',
    description: 'Färbt zusammengehörende Klammern ein und hebt den umgebenden Block farblich hervor.',
    category: 'ui',
    version: '6.2.0',
    latest: '6.2.0',
    rating: 4.2,
    downloads: '3,6 Mio.',
    sizeMb: 0.4,
  },
  {
    id: 'gittoolbox',
    name: 'GitToolBox',
    publisher: 'Vladimir Krivosheev',
    description: 'Zeigt Blame-Infos, Branch-Status und ungepushte Commits direkt in der Statusleiste und im Editor.',
    category: 'git',
    version: '5.11.0',
    latest: '5.11.0',
    rating: 4.7,
    downloads: '2,1 Mio.',
    sizeMb: 1.3,
    bundled: true,
  },
  {
    id: 'git-machete',
    name: 'Git Machete',
    publisher: 'Tomek Urbaszek',
    description: 'Verwaltet abhängige Branches und zeigt, welche Branch-Kette neu rebased werden muss.',
    category: 'git',
    version: '3.26.0',
    latest: '3.26.0',
    rating: 4.3,
    downloads: '480 k',
    sizeMb: 0.9,
  },
  {
    id: 'version-catalog',
    name: 'Version Catalog Usages',
    publisher: 'Mario Arias',
    description: 'Sucht Verwendungen von libs.versions.toml-Einträgen und springt zwischen Katalog und Build-Datei.',
    category: 'workflow',
    version: '0.4.2',
    latest: '0.4.2',
    rating: 4.4,
    downloads: '320 k',
    sizeMb: 0.3,
  },
  {
    id: 'key-promoter',
    name: 'Key Promoter X',
    publisher: 'Halil İbrahim Kalkan',
    description: 'Erinnert an Tastenkürzel, wenn eine Aktion mit der Maus ausgeführt wurde, und lernt mit.',
    category: 'workflow',
    version: '2023.2',
    latest: '2023.2',
    rating: 4.5,
    downloads: '1,5 Mio.',
    sizeMb: 0.5,
  },
  {
    id: 'string-manipulation',
    name: 'String Manipulation',
    publisher: 'Vojtech Krasa',
    description: 'Konvertiert Groß-/Kleinschreibung, sortiert Zeilen, kodiert URLs und formatiert Ressourcen-Strings.',
    category: 'workflow',
    version: '9.12.0',
    latest: '9.12.0',
    rating: 4.4,
    downloads: '1,1 Mio.',
    sizeMb: 0.7,
  },
];

export function defaultExtensionStates(): ExtensionStates {
  const states: ExtensionStates = {};
  for (const extension of EXTENSIONS) {
    if (extension.bundled) {
      states[extension.id] = { installed: true, enabled: true, version: extension.version };
    }
  }
  return states;
}

export function extensionCategoryLabel(category: ExtensionCategory): string {
  return EXTENSION_CATEGORIES.find((entry) => entry.id === category)?.label ?? category;
}

export function hasUpdate(extension: ExtensionInfo, state: ExtensionState | undefined): boolean {
  return Boolean(state?.installed && state.version !== extension.latest);
}
