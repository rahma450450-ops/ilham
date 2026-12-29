#!/bin/sh
# Bangun APK. Alat (Ubuntu): apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
set -eu
cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build && mkdir -p build/gen build/obj dist
[ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android \
  -alias debug -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Ubin Naga"
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I $JAR
javac -source 8 -target 8 -Xlint:-options -bootclasspath $JAR -d build/obj \
  src/com/ubinnaga/game/*.java build/gen/com/ubinnaga/game/R.java
dalvik-exchange --dex --output=build/classes.dex build/obj
aapt package -f -0 arsc -M AndroidManifest.xml -S res -A assets -I $JAR -F build/unsigned.apk
(cd build && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks debug.keystore --ks-pass pass:android --out dist/UbinNaga.apk build/aligned.apk
rm -f dist/UbinNaga.apk.idsig
apksigner verify --verbose dist/UbinNaga.apk | head -5
