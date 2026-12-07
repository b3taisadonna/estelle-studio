type KnowledgeEntry = {
  title: string;
  keywords: string[];
  text: string;
};

const ENTRIES: KnowledgeEntry[] = [
  {
    title: 'O-Notation & Komplexität',
    keywords: ['o-notation', 'o notation', 'big o', 'komplexität', 'komplexitaet', 'laufzeit', 'landau'],
    text: `Die O-Notation beschreibt, wie der Aufwand eines Algorithmus mit der Eingabegröße n wächst — nicht die exakte Laufzeit in Millisekunden.

Häufige Klassen: O(1) konstant · O(log n) halbieren (Binärsuche) · O(n) linear · O(n log n) gutes Sortieren · O(n²) verschachtelte Schleifen · O(2ⁿ) exponentielle Rekursion.

Beispiel: eine Schleife über n Elemente ist O(n), zwei verschachtelte Schleifen sind O(n²). Konstanten und kleinere Terme fallen weg: 3n + 7 → O(n).

Faustregel: zuerst den Algorithmus verbessern, dann Micro-Optimierungen.`,
  },
  {
    title: 'Sortieralgorithmen',
    keywords: ['sortier', 'quicksort', 'mergesort', 'heapsort', 'bubblesort', 'einfügesort'],
    text: `Merge Sort teilt die Liste, sortiert die Hälften und mischt — stabil, O(n log n), braucht O(n) Zusatzspeicher.

Quick Sort partitioniert um ein Pivot — im Mittel O(n log n), im Worst Case O(n²), arbeitet in-place. Heap Sort baut einen Heap — O(n log n), in-place, nicht stabil.

Bubble/Insertion Sort sind O(n²) und nur für kleine oder fast sortierte Daten sinnvoll.

In der Praxis: Standardbibliothek nutzen (in Kotlin sortedBy/sortedWith), selbst implementieren nur zum Lernen oder bei Spezialfällen.`,
  },
  {
    title: 'Binäre Suche',
    keywords: ['binärsuche', 'binäre suche', 'binary search', 'logarithmisch'],
    text: `Binäre Suche findet ein Element in einer sortierten Folge in O(log n): mittleres Element prüfen, dann links oder rechts weitersuchen. Bei 1.000.000 Einträgen sind das höchstens rund 20 Schritte.

Voraussetzung: sortierte Daten und wahlfreier Zugriff (Array, nicht verkettete Liste).

Typischer Fehler: Grenzen falsch aktualisieren (low/high) → Endlosschleife. In Kotlin: List.binarySearch oder eine Schleife mit low <= high und mid = low + (high - low) / 2.`,
  },
  {
    title: 'Datenstrukturen',
    keywords: [
      'datenstruktur',
      'hashmap',
      'hash',
      'hashing',
      'streuwert',
      'dictionary',
      'array',
      'arraylist',
      'stack',
      'queue',
      'heap',
      'baum',
      'graph',
      'set',
    ],
    text: `Die wichtigsten Datenstrukturen und ihre Kosten im Mittel:
• Array/ArrayList — Zugriff O(1), Einfügen am Ende amortisiert O(1), dazwischen O(n).
• HashMap — Schlüssel→Wert in O(1), ungeordnet, braucht korrektes hashCode/equals.
• HashSet — Duplikatprüfung in O(1).
• Stack (LIFO) und Queue (FIFO) — O(1) an den Enden.
• Heap/PriorityQueue — Minimum bzw. Maximum in O(1), Einfügen O(log n).
• Balancierter Baum — Suchen/Einfügen O(log n), geordnet.
• Graph — Knoten und Kanten; BFS (kürzeste Kantenzahl), DFS (Zusammenhang, Zyklen), Dijkstra (gewichtet).

Wahl nach Operation: häufig suchen → HashMap; Reihenfolge → Liste/Baum; Priorität → Heap.`,
  },
  {
    title: 'Rekursion',
    keywords: ['rekursion', 'rekursiv', 'basisfall', 'stack overflow'],
    text: `Rekursion löst ein Problem, indem sich eine Funktion mit kleineren Eingaben selbst aufruft. Jede Rekursion braucht einen Basisfall (Abbruch) und einen Schritt, der garantiert kleiner wird.

Beispiel Fakultät: fac(n) = 1 für n ≤ 1, sonst n · fac(n − 1).

Jeder Aufruf belegt Stack — fehlt der Basisfall oder ist die Rekursion zu tief, gibt es einen Stack Overflow. Rekursion lässt sich oft in eine Schleife umbauen; in Kotlin mit tailrec für Endrekursion.

Merksatz: erst den Basisfall hinschreiben, dann den Rekursionsschritt.`,
  },
  {
    title: 'Dynamische Programmierung',
    keywords: ['dynamische programmierung', 'memoization', 'memoisation', 'dynamische'],
    text: `Dynamische Programmierung löst Probleme mit überlappenden Teilproblemen, indem Ergebnisse gespeichert (Memoization, Top-down) oder tabellarisch von klein nach groß gefüllt werden (Bottom-up).

Voraussetzungen: optimale Teilstruktur und überlappende Teilprobleme. Beispiele: Fibonacci (naiv O(2ⁿ), mit DP O(n)), Rucksackproblem, längste gemeinsame Teilsequenz, Editierdistanz.

Vorgehen: Zustand definieren (was beschreibt ein Teilproblem?), Übergang formulieren, Basisfälle festlegen, Reihenfolge wählen.`,
  },
  {
    title: 'Objektorientierung & SOLID',
    keywords: ['objektorient', 'oop', 'solid', 'vererbung', 'komposition', 'kapselung', 'polymorphie'],
    text: `Objektorientierung bündelt Daten und Verhalten in Objekten mit klaren Schnittstellen. Prinzipien: Kapselung (Interna verbergen), Vererbung (ist-ein), Komposition (hat-ein), Polymorphie (gleiche Schnittstelle, verschiedene Implementierungen).

SOLID: Single Responsibility, Open/Closed, Liskov-Substitution, Interface Segregation, Dependency Inversion.

Praxis: Komposition vor Vererbung, kleine Schnittstellen, Abhängigkeiten von Abstraktionen. In Kotlin: interfaces, sealed classes, data classes.`,
  },
  {
    title: 'Design Patterns',
    keywords: ['design pattern', 'entwurfsmuster', 'singleton', 'factory', 'observer', 'strategy', 'adapter'],
    text: `Design Patterns sind benannte Lösungen für wiederkehrende Entwurfsprobleme:
• Factory — Objekterzeugung kapseln.
• Singleton — genau eine Instanz (in Android meist vom Framework verwaltet).
• Observer — Zustandsänderungen abonnieren (LiveData/Flow, Listener).
• Strategy — austauschbare Algorithmen hinter einer Schnittstelle.
• Adapter — inkompatible Schnittstellen verbinden.
• Repository — Datenzugriff hinter einer Fassade bündeln (Android: Repository + ViewModel).

Wichtig: Patterns sind Werkzeuge, keine Checkliste — erst das Problem, dann das Muster.`,
  },
  {
    title: 'Kotlin',
    keywords: ['kotlin', 'data class', 'coroutine', 'nullability', 'sealed class', 'extension function'],
    text: `Kotlin läuft auf der JVM und ist die Standardsprache für Android. Merkmale:
• Null-Sicherheit: String? vs. String, ?., ?: und !! (letzteres vermeiden).
• data class → equals/hashCode/toString/copy automatisch.
• sealed class/interface → beschränkte Typhierarchien, when wird erschöpfend geprüft.
• Coroutines: suspend-Funktionen statt Callback-Hölle, strukturierte Nebenläufigkeit über CoroutineScope.
• Extension Functions, Lambdas, Standardfunktionen (let, apply, also, run).
• val statt var, unveränderliche Daten bevorzugen.`,
  },
  {
    title: 'Java & JVM',
    keywords: ['jvm', 'java ', 'bytecode', 'garbage collector', 'jdk', 'jre'],
    text: `Java-Quellcode wird zu Bytecode kompiliert und von der JVM ausgeführt; der JIT-Compiler übersetzt heiße Pfade in Maschinencode. JDK = Compiler plus Werkzeuge, JRE = Laufzeitumgebung.

Speicher: Objekte leben im Heap und werden vom Garbage Collector freigegeben (Mark-and-Sweep, Generational GC); Referenzen liegen auf dem Stack. Kein manuelles free, aber gehaltene Referenzen erzeugen Memory Leaks.

Moderne Java-Versionen bringen Records, Sealed Classes und virtuelle Threads. Für Android ist Kotlin meist die bessere Wahl, Java bleibt für Bibliotheken wichtig.`,
  },
  {
    title: 'Android-Grundlagen',
    keywords: ['android', 'activity', 'lifecycle', 'viewmodel', 'mvvm', 'mvi', 'jetpack', 'compose'],
    text: `Eine Android-App besteht aus Komponenten (Activity, Service, BroadcastReceiver, ContentProvider), die das System startet — nicht die App selbst.

Activity-Lebenszyklus: onCreate → onStart → onResume → onPause → onStop → onDestroy. Zustand in onSaveInstanceState sichern, Ressourcen in onPause/onStop freigeben.

Architektur: UI (Compose oder Views) → ViewModel (UI-Zustand, überlebt Konfigurationswechsel) → Repository → Datenquelle. Compose beschreibt UI deklarativ; Recomposition passiert bei Zustandsänderungen.

API-Level: minSdk (kleinste unterstützte Version), targetSdk (Verhalten), compileSdk (Bibliotheken beim Bauen).`,
  },
  {
    title: 'SQL & Datenbanken',
    keywords: ['sql', 'datenbank', 'normalisierung', 'acid', 'join', 'index', 'transaktion'],
    text: `Relationale Datenbanken: Tabellen mit Zeilen und Spalten, Beziehungen über Schlüssel. SQL teilt sich in DDL (CREATE/ALTER), DML (SELECT/INSERT/UPDATE/DELETE) und TCL (COMMIT/ROLLBACK).

ACID: Atomicity, Consistency, Isolation, Durability — Transaktionen sind ganz oder gar nicht.

JOIN verbindet Tabellen über Schlüssel (INNER, LEFT, RIGHT, FULL). Normalisierung (1NF–3NF) vermeidet Redundanz; Denormalisierung kann Lesezugriffe beschleunigen.

Indexe beschleunigen WHERE/JOIN, kosten aber Schreibzeit und Speicher. EXPLAIN zeigt den Ausführungsplan; N+1-Abfragen sind ein klassischer Performance-Fehler.`,
  },
  {
    title: 'HTTP & REST',
    keywords: ['http', 'rest', 'api', 'statuscode', 'idempotent', 'get-anfrage', 'post'],
    text: `HTTP ist ein zustandsloses Anfrage-/Antwort-Protokoll: Methode, Pfad, Header, optional Body. GET liest (sicher, idempotent), POST erzeugt, PUT ersetzt (idempotent), PATCH ändert teilweise, DELETE löscht (idempotent).

Statuscodes: 2xx Erfolg (200, 201, 204), 3xx Umleitung (301, 304), 4xx Client-Fehler (400, 401, 403, 404, 429), 5xx Server-Fehler.

REST modelliert Ressourcen über URLs und nutzt HTTP-Semantik; Antworten oft JSON. Wichtig: Authentifizierung (Bearer-Token), CORS für Browser, Caching über ETag/Cache-Control, Rate-Limits.

GraphQL ist eine Alternative: ein Endpunkt, der Client wählt die Felder — flexibler, aber komplexer (Caching, Query-Kosten).`,
  },
  {
    title: 'Netzwerke: TCP, UDP, DNS, TLS',
    keywords: ['tcp', 'udp', 'dns', 'tls', 'netzwerk', 'handshake', 'ip-adresse'],
    text: `TCP vs. UDP: TCP ist verbindungsorientiert, liefert in Reihenfolge und bestätigt (Handshake, Retransmission) — geeignet für HTTP und Dateien. UDP ist verbindungslos, schnell, ohne Garantien — geeignet für Streaming, Games, DNS.

DNS löst Namen in IP-Adressen auf (rekursiv über Resolver). TLS verschlüsselt Verbindungen und authentifiziert den Server per Zertifikat (HTTPS = HTTP über TLS).

Ports: 80 HTTP, 443 HTTPS, 22 SSH. NAT übersetzt lokale Adressen. Latenz entsteht durch Distanz, Handshakes und Congestion Control — CDNs verkürzen Wege.`,
  },
  {
    title: 'Betriebssysteme',
    keywords: ['betriebssystem', 'prozess', 'thread', 'scheduling', 'paging', 'virtueller speicher'],
    text: `Ein Betriebssystem verwaltet CPU, Speicher, Dateien und Geräte. Prozess = laufendes Programm mit eigenem Adressraum; Thread = Ausführungsstrang innerhalb eines Prozesses, teilt sich den Speicher.

Scheduling verteilt CPU-Zeit (Round Robin, Prioritäten). Virtueller Speicher bildet Adressen über Seitentabellen auf RAM ab; Paging lädt Seiten bei Bedarf, Page Faults kosten Zeit.

Deadlock entsteht, wenn Prozesse zyklisch auf Ressourcen warten (Coffman-Bedingungen). Vermeidung: feste Sperrreihenfolge, Timeouts, Ressourcen nur kurz halten.

Dateisysteme organisieren Blöcke und Metadaten (Inodes, Journaling).`,
  },
  {
    title: 'Git: Merge, Rebase, Commits',
    keywords: ['rebase', 'merge', 'commit', 'pull request', 'fast-forward', 'detached head', 'git '],
    text: `Merge vs. Rebase: Merge erhält die Historie und erzeugt einen Merge-Commit; Rebase spielt Commits auf eine neue Basis und ergibt eine lineare Historie — nur auf eigenen, noch nicht geteilten Branches verwenden.

Fast-Forward: hat der Zielbranch keine eigenen Commits, rückt Git einfach vor. Pull Request/Merge Request = Review und Integration über die Plattform.

Faustregeln: kleine Commits, aussagekräftige Nachrichten, vor dem Rebase einen Sicherungsbranch, nie gemeinsam genutzte Branches umschreiben. Konflikte: Ursache verstehen, beide Seiten prüfen, Tests laufen lassen.`,
  },
  {
    title: 'Nebenläufigkeit',
    keywords: ['nebenläufig', 'nebenlaeufig', 'race condition', 'deadlock', 'mutex', 'lock', 'parallel', 'async'],
    text: `Nebenläufigkeit: mehrere Aufgaben machen Fortschritt; Parallelität: wirklich gleichzeitig auf mehreren Kernen. Gemeinsamer Zustand ohne Synchronisation führt zu Race Conditions — das Ergebnis hängt vom Timing ab.

Werkzeuge: Mutex/Lock (gegenseitiger Ausschluss), atomare Operationen, unveränderliche Daten, thread-sichere Collections, Nachrichten/Channels statt geteiltem Speicher.

Deadlock vermeiden: Sperren immer in derselben Reihenfolge, Timeouts, keine Sperren über Await-Punkte halten. In Kotlin: Coroutines mit strukturierter Nebenläufigkeit, Dispatchers.IO für Blocking, Mutex statt synchronized.`,
  },
  {
    title: 'Speicher: Stack, Heap, GC',
    keywords: ['speicherverwaltung', 'memory leak', 'garbage collection', 'zeiger', 'pointer', 'heap', 'stack'],
    text: `Stack vs. Heap: Der Stack hält Aufrufrahmen, lokale Variablen und Rücksprungadressen (schnell, begrenzt, LIFO). Der Heap hält dynamisch allokierte Objekte (groß, fragmentierungsanfällig).

In Java/Kotlin gibt der Garbage Collector Heap-Objekte frei, wenn keine Referenz mehr erreichbar ist. Memory Leaks entstehen durch versehentlich gehaltene Referenzen (Listener, statische Sammlungen, Context in Android).

In C/C++ gibt es manuelle Allokation (malloc/free, new/delete) — doppeltes Freigeben oder Vergessen führt zu Abstürzen bzw. Leaks; Smart Pointer helfen.`,
  },
  {
    title: 'Compiler & Interpreter',
    keywords: ['compiler', 'interpreter', 'parser', 'syntaxbaum', 'jit', 'bytecode'],
    text: `Compiler vs. Interpreter: Ein Compiler übersetzt vorab in Maschinen- oder Bytecode (Fehler früh, schnell zur Laufzeit); ein Interpreter führt Anweisungen direkt aus (flexibel, langsamer). Viele Sprachen mischen beides (JVM: Bytecode + JIT).

Pipeline: Lexer (Token) → Parser (Syntaxbaum/AST) → Semantik/Typecheck → Optimierung → Codegenerierung.

ASTs sind auch praktisch: Linter, Formatter, Refactorings und Language Server arbeiten darauf. In Estelle hebt der Editor Code heuristisch hervor — ein vollständiger Parser wäre der nächste Schritt.`,
  },
  {
    title: 'Sicherheit & Kryptografie',
    keywords: ['verschlüssel', 'verschluessel', 'hashing', 'hashfunktion', 'sha', 'aes', 'passwort', 'owasp', 'xss', 'sql-injection'],
    text: `Verschlüsselung vs. Hashing: Verschlüsselung ist umkehrbar (AES, mit Schlüssel), Hashing ist Einweg (SHA-256) und dient Integrität und Passwörtern — für Passwörter aber bcrypt/Argon2 mit Salt, nicht SHA.

HTTPS nutzt TLS: Das Zertifikat authentifiziert den Server, danach schützt ein symmetrischer Schlüssel die Daten. Niemals Secrets in Client-Code oder Repositories.

Typische Web-Angriffe: XSS (Ausgaben escapen, CSP), SQL-Injection (Prepared Statements), CSRF (SameSite-Cookies, Tokens), Broken Access Control (serverseitig prüfen, nie der UI vertrauen).

Grundsatz: minimale Rechte, Eingaben validieren, Fehlermeldungen ohne interne Details.`,
  },
  {
    title: 'Testing',
    keywords: ['unit test', 'integrationstest', 'e2e', 'tdd', 'mock', 'testpyramide', 'testabdeckung'],
    text: `Testpyramide: viele schnelle Unit-Tests (ein Baustein, isoliert), weniger Integrationstests (Zusammenspiel), wenige End-to-End-Tests (ganze App, langsam, fragil).

Unit-Tests prüfen Verhalten über öffentliche Schnittstellen; Mocks ersetzen Abhängigkeiten (Netzwerk, Datenbank). TDD: Rot → Grün → Refactor.

Gute Tests sind deterministisch, unabhängig, schnell und prüfen eine Sache. Coverage ist ein Indikator, kein Ziel. In Android: JUnit für Unit-Tests, Compose-Test/Espresso für UI, Gradle-Tasks testDebugUnitTest und connectedAndroidTest.`,
  },
  {
    title: 'Clean Code & Refactoring',
    keywords: ['clean code', 'refactor', 'code smell', 'lesbarkeit', 'technische schuld'],
    text: `Clean Code heißt lesbar, testbar, änderbar. Hebel: sprechende Namen, kleine Funktionen mit einer Aufgabe, wenige Parameter, keine versteckten Seiteneffekte, frühe Returns statt tiefer Verschachtelung, Duplikate zusammenführen.

Code Smells: lange Methoden, Gottklassen, Feature Envy, primitive Obsession, Copy-Paste, toter Code. Refactoring ändert die Struktur ohne das Verhalten — abgesichert durch Tests.

Boy-Scout-Regel: den Code etwas besser verlassen, als man ihn vorgefunden hat. Kommentare erklären das Warum, nicht das Was.`,
  },
  {
    title: 'Open-Source-Lizenzen',
    keywords: ['lizenz', 'apache 2', 'gpl', 'mit-lizenz', 'open source', 'copyleft'],
    text: `MIT und Apache-2.0 sind permissiv (kommerzielle Nutzung erlaubt, Namensnennung und Patentklausel beachten). GPL ist Copyleft: abgeleitete Werke müssen ebenfalls GPL-konform offengelegt werden. LGPL erlaubt dynamisches Linken ohne Copyleft für die eigene Anwendung.

Pflichten prüfen: Copyright-Hinweis, Lizenztext beilegen, Änderungen kennzeichnen (Apache-2.0), keine Markenrechte verletzen.

Für Bibliotheken in Apps: Lizenzliste pflegen (z. B. per Gradle-Plugin), AGPL bei Netzdiensten besonders prüfen. Keine Lizenz bedeutet alle Rechte vorbehalten.`,
  },
  {
    title: 'Binärzahlen & Bitoperationen',
    keywords: ['binärzahl', 'binärsystem', 'bitweise', 'zweierkomplement', 'hexadezimal', 'bitoperation'],
    text: `Binär: jede Stelle ist eine Zweierpotenz (1011₂ = 8+0+2+1 = 11). Hexadezimal fasst 4 Bits zusammen (0xF = 1111₂).

Negative Zahlen im Zweierkomplement: ~x + 1; das höchste Bit zeigt das Vorzeichen. Bitoperationen: AND (&) maskiert, OR (|) setzt, XOR (^) toggelt, NOT (~) invertiert, Shifts (<<, >>, ushr) multiplizieren bzw. dividieren mit Zweierpotenzen.

Praxis: Flags als Bitmaske, Hash-Funktionen, Farbwerte (ARGB), schnelle Checks (n & 1 prüft ungerade). In Kotlin ist Int 32 Bit breit, Long 64 Bit.`,
  },
  {
    title: 'KI & Machine Learning',
    keywords: ['künstliche intelligenz', 'maschinelles lernen', 'machine learning', 'neuronale', 'llm', 'sprachmodell'],
    text: `Beim überwachten Lernen lernt ein Modell aus Eingabe-Label-Paaren, beim unüberwachten aus Strukturen, beim Reinforcement Learning aus Belohnung.

Neuronale Netze bestehen aus Schichten gewichteter Summen plus Aktivierungsfunktionen; Training minimiert einen Verlust per Gradientenabstieg/Backpropagation. Wichtig: Trainings-, Validierungs- und Testdaten trennen, Overfitting erkennen, Datenqualität vor Modellgröße.

LLMs sagen das wahrscheinlichste nächste Token voraus; sie halluzinieren und brauchen Retrieval oder Tools für Fakten. Ich arbeite bewusst regelbasiert und lokal — keine Cloud, keine erfundenen Quellen.`,
  },
  {
    title: 'Web: HTML, CSS, JavaScript',
    keywords: ['html', 'css', 'javascript', 'typescript', 'browser', 'dom', 'cors', 'react', 'vite'],
    text: `HTML strukturiert, CSS gestaltet, JavaScript/TypeScript verhält sich. Der Browser baut DOM und CSSOM, berechnet Layout und malt Pixel; React und ähnliche Bibliotheken aktualisieren das DOM über einen Virtual-DOM-Vergleich.

CORS: Der Browser erlaubt Cross-Origin-Antworten nur, wenn der Server die Herkunft per Access-Control-Allow-Origin freigibt — deshalb brauchen manche APIs einen Proxy.

Performance: kritisches CSS, Bilder in richtiger Größe, Caching (Cache-Control/ETag), Code-Splitting, Virtualisierung langer Listen. Vite bündelt für Produktion und liefert im Dev schnelle ES-Module.`,
  },
];

function matches(text: string, keyword: string): boolean {
  if (keyword.length >= 4) return text.includes(keyword);
  return new RegExp(`(^|[^a-zäöüß])${keyword}($|[^a-zäöüß])`).test(text);
}

export function knowledgeAnswer(input: string): { title: string; text: string } | null {
  const text = input.toLowerCase();
  let best: { entry: KnowledgeEntry; score: number } | null = null;

  for (const entry of ENTRIES) {
    let score = 0;
    for (const keyword of entry.keywords) {
      if (matches(text, keyword)) score += keyword.length;
    }
    if (score > 0 && (!best || score > best.score)) best = { entry, score };
  }

  if (!best || best.score < 3) return null;
  return { title: best.entry.title, text: best.entry.text };
}

