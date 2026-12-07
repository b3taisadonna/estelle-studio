#!/usr/bin/env bash
#
# Baut ein universelles APK von Estelle Studio — ohne Gradle, nur mit den
# Android Build-Tools. Ein APK für alle Geräte: die App enthält keine nativen
# Bibliotheken, es gibt also nichts nach ABI zu trennen.
#
# Nötig:
#   JAVA_HOME      JDK 17
#   ANDROID_SDK    SDK-Verzeichnis mit platforms/android-34 und build-tools/34.0.0
#
# Optional:
#   WEB_BUILD      Standard 1; 0 überspringt den Web-Build und nutzt
#                  vorhandene Dateien in android-app/assets/www
#   VERSION_NAME   Standard 1.0.0
#   VERSION_CODE   Standard 1
#   KEYSTORE       eigener Schlüssel; sonst wird ein lokaler in build/ erzeugt
#   KEYSTORE_PASS  Passwort dazu            (Standard: estelle-local)
#   KEY_ALIAS      Alias im Schlüssel       (Standard: estelle)
#
# Ergebnis: android-app/build/estelle-studio-universal.apk
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/android-app"
OUT="$APP/build"
SDK="${ANDROID_SDK:?ANDROID_SDK fehlt}"
JAVA_BIN="${JAVA_HOME:?JAVA_HOME fehlt}/bin"
PLATFORM="$SDK/platforms/android-34"
BUILD_TOOLS="$SDK/build-tools/34.0.0"
# d8 und apksigner sind Wrapper-Skripte und suchen „java“ im PATH.
export PATH="$JAVA_BIN:$PATH"

VERSION_NAME="${VERSION_NAME:-1.0.0}"
VERSION_CODE="${VERSION_CODE:-1}"
# Der Schlüssel liegt bewusst außerhalb von build/: sonst würde das Aufräumen
# unten ihn löschen und jedes APK wäre mit einem neuen Zertifikat signiert —
# Android lehnt Updates dann mit „signatures do not match“ ab.
KEYSTORE="${KEYSTORE:-$APP/keystore/estelle-local.keystore}"
KEYSTORE_PASS="${KEYSTORE_PASS:-estelle-local}"
KEY_ALIAS="${KEY_ALIAS:-estelle}"
APK="$OUT/estelle-studio-universal.apk"

for tool in "$PLATFORM/android.jar" "$BUILD_TOOLS/aapt2" "$BUILD_TOOLS/d8" "$BUILD_TOOLS/zipalign" "$BUILD_TOOLS/apksigner"; do
  [ -e "$tool" ] || { echo "Fehlt: $tool" >&2; exit 1; }
done

rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex" "$APP/assets" "$(dirname "$KEYSTORE")"

echo "== 1/6 Web-App bauen (relative Pfade für das APK) =="
cd "$ROOT"
if [ "${WEB_BUILD:-1}" = "0" ]; then
  echo "   übersprungen (WEB_BUILD=0) — vorhandene Dateien in android-app/assets/www bleiben"
else
  npx vite build --base=./ --outDir "$APP/assets/www" --emptyOutDir --logLevel warn
fi

echo "== 2/6 Ressourcen kompilieren und verlinken =="
"$BUILD_TOOLS/aapt2" compile --dir "$APP/res" -o "$OUT/res.zip"
"$BUILD_TOOLS/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$PLATFORM/android.jar" \
  --manifest "$APP/AndroidManifest.xml" \
  -A "$APP/assets" \
  --java "$OUT/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  "$OUT/res.zip"

echo "== 3/6 Java kompilieren =="
find "$OUT/gen" "$APP/src" -name '*.java' > "$OUT/sources.txt"
# Java 8 als Ziel: nur so lässt sich android.jar als Bootclasspath nutzen,
# und d8 verarbeitet den Bytecode ohne weitere Umwege.
"$JAVA_BIN/javac" -source 8 -target 8 -nowarn -Xlint:-options \
  -bootclasspath "$PLATFORM/android.jar" \
  -classpath "$PLATFORM/android.jar" \
  -d "$OUT/classes" \
  @"$OUT/sources.txt"

echo "== 4/6 DEX erzeugen =="
find "$OUT/classes" -name '*.class' > "$OUT/classes.txt"
"$BUILD_TOOLS/d8" --release --min-api 24 --lib "$PLATFORM/android.jar" \
  --output "$OUT/dex" @"$OUT/classes.txt"

cp "$OUT/base.apk" "$OUT/app-unsigned.apk"
if command -v zip >/dev/null 2>&1; then
  (cd "$OUT/dex" && zip -q -X "$OUT/app-unsigned.apk" classes.dex)
else
  python3 - "$OUT/dex/classes.dex" "$OUT/app-unsigned.apk" <<'PY'
import sys, zipfile
src, apk = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(apk, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(src, 'classes.dex')
PY
fi

echo "== 5/6 Ausrichten und signieren =="
"$BUILD_TOOLS/zipalign" -f -p 4 "$OUT/app-unsigned.apk" "$OUT/app-aligned.apk"

if [ ! -f "$KEYSTORE" ]; then
  echo "   Kein Schlüssel gefunden — erzeuge einen lokalen in $KEYSTORE"
  echo "   (nur zum Installieren/Ausprobieren; für echte Releases eigenen Schlüssel behalten)"
  "$JAVA_BIN/keytool" -genkeypair -v \
    -keystore "$KEYSTORE" \
    -alias "$KEY_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KEYSTORE_PASS" \
    -dname "CN=Estelle Studio, O=Estelle Studio, L=Berlin, C=DE" >/dev/null 2>&1
fi

"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass "pass:$KEYSTORE_PASS" \
  --ks-key-alias "$KEY_ALIAS" \
  --out "$APK" \
  "$OUT/app-aligned.apk"

echo "== 6/6 Prüfen =="
"$BUILD_TOOLS/apksigner" verify --print-certs "$APK" | head -6
"$BUILD_TOOLS/aapt2" dump badging "$APK" | head -4

rm -f "$OUT/app-unsigned.apk" "$OUT/app-aligned.apk" "$OUT/res.zip" "$OUT/base.apk" "$OUT/sources.txt" "$OUT/classes.txt"
rm -rf "$OUT/classes" "$OUT/dex" "$OUT/gen"

echo
echo "Fertig: $APK ($(du -h "$APK" | cut -f1))"
sha256sum "$APK" | awk '{print "SHA-256: "$1}'
