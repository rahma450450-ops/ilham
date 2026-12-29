#!/bin/bash
# Rakit APK tanpa Gradle: SANDI=... tools/apk/buat.sh <hasil.apk> <kunci.keystore> <android-all.jar>
# Paket Ubuntu: aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk-headless
# android-all.jar (kelas Android 14 untuk kompilasi saja): repo1.maven.org/maven2/org/robolectric/android-all/14-robolectric-10818077/
# Kunci harus sama untuk setiap versi, kalau tidak HP menolak memperbarui aplikasi. Kunci TIDAK disimpan di repo.
set -euo pipefail
HASIL="$(realpath -m "$1")"; KUNCI="$(realpath "$2")"; JAR="$(realpath "$3")"; : "${SANDI:?isi SANDI}"; export SANDI
cd "$(dirname "$0")"; A=/usr/lib/android-sdk/platforms/android-23/android.jar; T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
bash ../terbit.sh "$T/assets/web"
cp font/overpass.woff2 "$T/assets/web/lib/"; python3 - "$T/assets/web/index.html" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
s, n = re.subn(r'<link rel="preconnect"[^>]*>\s*', '', s); s, k = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>', '<style>@font-face{font-family:Overpass;font-weight:100 900;font-display:swap;src:url(lib/overpass.woff2) format("woff2")}</style>', s)
s = re.sub(r'<meta name="claude:[^>]*>\s*', '', s); assert k == 1 and 'googleapis' not in s and 'gstatic' not in s; open(p, 'w', encoding='utf-8').write(s)
PY
mkdir -p "$T/kelas" "$T/gen" "$T/dex"
javac -nowarn --release 8 -classpath "$JAR" -d "$T/kelas" java/id/lantai7/game/*.java 2>&1 | grep -v "^Picked up\|^warning\|^[0-9]* warning" || true
[ -f "$T/kelas/id/lantai7/game/MainActivity.class" ]
dalvik-exchange --dex --min-sdk-version=24 --output="$T/dex/classes.dex" "$T/kelas" 2>&1 | grep -v "^Picked up" || true
aapt package -f -M AndroidManifest.xml -S res -A "$T/assets" -I "$A" -0 mp3 -0 png -0 webp -0 woff2 --ignore-assets '!.git:!.DS_Store' -F "$T/a.apk"
(cd "$T/dex" && aapt add "$T/a.apk" classes.dex >/dev/null)
zipalign -f -p 4 "$T/a.apk" "$T/b.apk"
apksigner sign --ks "$KUNCI" --ks-pass env:SANDI --out "$HASIL" "$T/b.apk" 2>&1 | grep -v "^Picked up" || true
apksigner verify --verbose --min-sdk-version 24 "$HASIL" 2>&1 | grep -v "^Picked up" | grep -i "verifies\|scheme\|error"; ls -la "$HASIL"
