#!/bin/bash
# Ekspor APK rilis bertanda tangan. Pakai: bash tools/apk.sh keluaran.apk kunci.keystore
# Butuh: Godot 4.4.1 + template Android, apksigner, zipalign, Java 17+. Kunci TIDAK disimpan di repo.
# Kalau belum punya kunci: keytool -genkeypair -keystore kunci.keystore -storepass android -keypass android -alias androiddebugkey -keyalg RSA -validity 10950 -dname "CN=Android Debug"
set -e; cd "$(dirname "$0")/.."; O=$(realpath -m "$1"); K=$(realpath "$2"); SDK=$(mktemp -d)
mkdir -p $SDK/build-tools/34.0.0 $SDK/platform-tools $SDK/platforms/android-34
for t in apksigner zipalign aapt; do ln -s "$(command -v $t)" $SDK/build-tools/34.0.0/$t; done
printf '#!/bin/sh\nexit 0\n' > $SDK/platform-tools/adb; chmod +x $SDK/platform-tools/adb
sed -i "s#^export/android/android_sdk_path = .*#export/android/android_sdk_path = \"$SDK\"#" ~/.config/godot/editor_settings-4.4.tres
export GODOT_ANDROID_KEYSTORE_RELEASE_PATH=$K GODOT_ANDROID_KEYSTORE_RELEASE_USER=androiddebugkey GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD=android
godot --headless --path . --export-release Android "$O"; apksigner verify -v "$O" | head -3
