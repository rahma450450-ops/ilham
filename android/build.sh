#!/bin/sh
# Builds dist/skyball.apk without Gradle. Needs: aapt, dalvik-exchange (dx), zipalign, apksigner, a JDK and an android.jar (API 23 or newer).
# Debian/Ubuntu: apt-get install -y aapt dalvik-exchange zipalign apksigner libandroid-23-java openjdk-21-jdk-headless
# Signing: KEYSTORE=file.jks KEYPASS=secret. An update installs over the old app only when it is signed with the SAME key, so keep that file safe and out of git.
set -eu
cd "$(dirname "$0")"; ROOT=$(cd .. && pwd)
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
: "${KEYSTORE:?set KEYSTORE to your .jks file}" "${KEYPASS:?set KEYPASS to its password}"; export KEYPASS
OUT=build; rm -rf $OUT; mkdir -p $OUT/gen $OUT/cls $OUT/assets "$ROOT/dist"
for d in index.html css js vendor assets; do cp -r "$ROOT/$d" $OUT/assets/; done
aapt package -f -m -M AndroidManifest.xml -S res -A $OUT/assets -I "$JAR" -J $OUT/gen -F $OUT/raw.apk
javac -nowarn -Xlint:-options -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -d $OUT/cls $OUT/gen/id/skyball/game/R.java src/id/skyball/game/*.java
dalvik-exchange --dex --min-sdk-version=24 --output=$OUT/classes.dex $OUT/cls
(cd $OUT && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 $OUT/raw.apk $OUT/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --min-sdk-version 24 --out "$ROOT/dist/skyball.apk" $OUT/aligned.apk
apksigner verify --min-sdk-version 24 "$ROOT/dist/skyball.apk" && ls -l "$ROOT/dist/skyball.apk"
