# Estelle Studio

Android-Studio-Alternative im Browser, installierbar als App.

## Download

**APK (Android 7.0+):** [estelle-studio-universal.apk](https://github.com/b3taisadonna/estelle-studio/releases/download/v1.0.0/estelle-studio-universal.apk)
131.777 Bytes, SHA-256 `ce5fb08f25ca55c1…`

Alternative Download-Seite: https://estelle-studio-wxmjgl-preview.freebuff.site

Auf dem Geraet: APK antippen, Installation erlauben. Aeltere Version vorher
deinstallieren (neuer Signaturschluessel). Play Protect warnt bei selbst
signierten APKs: „Trotzdem installieren“.

## Funktionen

- Projekt aus GitHub importieren (`owner/repo`), optional mit eigenem Token
- Editor mit Tabs und Suche, Projektbaum, Git-Panel mit Branch-Wechsel
- Android-Analyse, Build-Simulation, SDK-Manager, Emulator, Logcat, Profiler, APK-Analyzer
- Assistent mit 26 Wissensthemen, 18 Erweiterungen, 6 Connectoren
- Mobile Bedienung in zwei Reihen zu je sieben Werkzeugen
- Diagnose in der App: Knopf „!“ zeigt URL, Statuscode, App-, Android- und WebView-Version

## Technik

Vite + React + TypeScript, rein clientseitig. Kein Server, kein Konto, kein API-Key.
GitHub-Zugriffe laufen ueber `api.github.com` und `raw.githubusercontent.com`.

## Entwicklung

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

## APK bauen

Die Android-Huelle liegt unter `android-app/` und wird ohne Gradle gebaut
(aapt2, javac, d8, zipalign, apksigner; JDK 17 und Android SDK build-tools 34):

```bash
cd android-app && ./build.sh
```

Ergebnis: `release/estelle-studio-universal.apk` (minSdk 24, targetSdk 34).
Die Assets werden in der App unter `https://estelle.local/` ausgeliefert, damit
`localStorage` und GitHub-CORS funktionieren.

## Stand

Im Android-11-Emulator installiert, gestartet und mit importiertem Repository
geprueft. Test auf einem physischen Geraet steht aus.
