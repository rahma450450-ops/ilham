#!/bin/bash
# Rakit APK tanpa Android Studio. Di Ubuntu:
#   apt-get install aapt apksigner zipalign dalvik-exchange libandroid-23-java android-framework-res default-jdk
set -euo pipefail
cd "$(dirname "$0")"
B=$(mktemp -d); trap 'rm -rf "$B"' EXIT
KEY=${KEYSTORE:-$HOME/.mahjong.keystore}; PASS=${KEYPASS:-android}
mkdir -p "$B/classes"
javac -nowarn -source 8 -target 8 -bootclasspath /usr/lib/android-sdk/platforms/android-23/android.jar -d "$B/classes" $(find android/src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$B/classes.dex" "$B/classes"
aapt package -f -M android/AndroidManifest.xml -S android/res -A assets -I /usr/share/android-framework-res/framework-res.apk -0 arsc -F "$B/raw.apk"
(cd "$B" && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 "$B/raw.apk" "$B/aligned.apk"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias app -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=mahjong"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --out mahjong.apk "$B/aligned.apk"
rm -f mahjong.apk.idsig
echo "jadi: $PWD/mahjong.apk"
