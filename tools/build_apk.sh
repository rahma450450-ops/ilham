#!/usr/bin/env bash
# Membuat HukumKelima.apk. Paket Ubuntu: aapt apksigner zipalign dalvik-exchange libandroid-23-java + JDK.
# Kunci tanda tangan harus sama agar pembaruan bisa dipasang di atas versi lama: android/debug.keystore
set -euo pipefail
cd "$(dirname "$0")/.."; AJ=/usr/lib/android-sdk/platforms/android-23/android.jar; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
mkdir -p "$W/c" "$W/a/game" "$W/res/drawable"; cp android/icon.png "$W/res/drawable/"; cp -r game/. "$W/a/game/"
javac -nowarn -source 8 -target 8 -bootclasspath "$AJ" -d "$W/c" android/src/id/hukum5/*.java 2>&1 | grep -E 'error|\^' && exit 1 || true
dalvik-exchange --dex --min-sdk-version=26 --output="$W/classes.dex" "$W/c"
aapt package -f -M android/AndroidManifest.xml -S "$W/res" -A "$W/a" -I "$AJ" -0 glb -0 mp3 -0 webp -0 woff2 -F "$W/u.apk"
(cd "$W" && aapt add u.apk classes.dex >/dev/null); zipalign -f 4 "$W/u.apk" "$W/z.apk"
K=android/debug.keystore; [ -f $K ] || keytool -genkeypair -keystore $K -storepass android -keypass android -alias debug -dname CN=HukumKelima -keyalg RSA -keysize 2048 -validity 20000 2>/dev/null
apksigner sign --ks $K --ks-pass pass:android --min-sdk-version 26 --out HukumKelima.apk "$W/z.apk"; rm -f HukumKelima.apk.idsig; ls -la HukumKelima.apk
