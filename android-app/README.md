# Estelle Studio als Android-App

Diese Hülle verpackt die Web-IDE als installierbares APK. Sie enthält die
Oberfläche selbst (kein Nachladen von einem Server) und braucht im Betrieb nur
Netz für die GitHub-API.

## Warum ein APK für alle Geräte

Die App besteht nur aus Java-Code und Web-Dateien, es gibt keine nativen
Bibliotheken. Deshalb existiert keine Aufteilung nach ABI (`arm64-v8a`,
`armeabi-v7a`, `x86_64` …) — ein einziges universelles APK läuft auf allen
Geräten ab Android 7.0 (API 24).

## Wie die Oberfläche geladen wird

`MainActivity` beantwortet alle Anfragen an `https://estelle.local/` selbst und
liefert die Dateien aus `assets/www`. Die Seite läuft damit auf einer echten
HTTPS-Origin: `localStorage` funktioniert, und Anfragen an `api.github.com` sind
normale CORS-Anfragen. Über `file://` würde der Browser Netzwerkzugriffe
blockieren.

## Bauen

```bash
JAVA_HOME=/pfad/zum/jdk17 \
ANDROID_SDK=/pfad/zum/android-sdk \
android-app/build.sh
```

Das Skript baut zuerst die Web-App (`vite build --base=./`), kompiliert dann
Ressourcen mit `aapt2`, den Java-Code mit `javac`, erzeugt `classes.dex` mit
`d8`, richtet das APK mit `zipalign` aus und signiert es mit `apksigner`.
Ergebnis: `android-app/build/estelle-studio-universal.apk`.

## Fehler nachvollziehen

Schlägt in der App etwas fehl (Import, Netzwerk, CORS), erscheint oben rechts
ein Knopf **!**. Er öffnet eine kurze Diagnose mit App-Version, Android- und
WebView-Version, der Origin und den letzten Meldungen samt URL und Statuscode —
mit **Kopieren** landet der Text in der Zwischenablage. Damit braucht es weder
Kabel noch `adb`, um einen Fehler zu melden.

Dieselben Meldungen stehen im Logcat unter dem Tag `Estelle`:

```bash
adb logcat -s Estelle
```

## Signatur

Ohne eigenen Schlüssel erzeugt das Skript einen lokalen Schlüssel unter
`android-app/build/`. Damit lässt sich die App installieren und aktualisieren,
solange derselbe Schlüssel verwendet wird. Für Veröffentlichungen einen eigenen
Schlüssel erzeugen und sicher aufbewahren:

```bash
keytool -genkeypair -keystore mein-release.keystore -alias estelle \
  -keyalg RSA -keysize 2048 -validity 10000
KEYSTORE=mein-release.keystore KEYSTORE_PASS=… android-app/build.sh
```

## Installieren

APK aufs Gerät kopieren und antippen, oder:

```bash
adb install -r estelle-studio-universal.apk
```

Bei der Installation aus unbekannter Quelle muss Android das einmal bestätigen.

## Was die Hülle nicht ändert

Build, Emulator, Logcat, Profiler und der APK-Analyzer in der IDE bleiben
Simulation; echte APKs entstehen weiterhin über Release-Assets oder den
generierten GitHub-Actions-Workflow. Die Hülle macht nur die Oberfläche zu
einer installierbaren App.

## GitHub-Release

```bash
gh release create v1.0.0 android-app/build/estelle-studio-universal.apk \
  --title "Estelle Studio 1.0.0" --notes "Universelles APK, Android 7.0+"
```
