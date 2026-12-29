#!/bin/bash
# Pakai: ./build.sh <folder-kunci>   (folder kunci JANGAN dimasukkan ke git)
# Butuh (Ubuntu): aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 openssl default-jdk
set -euo pipefail
cd "$(dirname "$0")"
KEYS=$(realpath -m "${1:?Pakai: ./build.sh <folder-kunci>}")
case "$KEYS/" in "$(git rev-parse --show-toplevel)"/*) echo "Folder kunci harus di luar repo" >&2; exit 1;; esac
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
mkdir -p "$KEYS" dist
if [ ! -f "$KEYS/koin.pem" ] && [ ! -f "$KEYS/app.keystore" ]; then
  openssl ecparam -name prime256v1 -genkey -noout -out "$KEYS/koin.pem"
  openssl rand -hex 16 > "$KEYS/keystore.pass"
  keytool -genkeypair -keystore "$KEYS/app.keystore" -storepass:file "$KEYS/keystore.pass" \
    -alias app -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Mahjong Santai"
fi

build() { # <folder> <nama-apk> <berkas-kunci-asset> <isi-kunci>
  local w; w=$(mktemp -d)
  mkdir -p "$w/classes" "$w/assets"
  cp -r "$1/assets/." "$w/assets/"
  echo "$4" > "$w/assets/$3"
  javac -nowarn --release 8 -encoding utf-8 -classpath "$JAR" -d "$w/classes" $(find "$1/src" -name '*.java')
  dalvik-exchange --dex --output="$w/classes.dex" "$w/classes"
  aapt package -f -M "$1/AndroidManifest.xml" -S app/res -A "$w/assets" -I "$JAR" -F "$w/u.apk"
  (cd "$w" && aapt add u.apk classes.dex >/dev/null)
  zipalign -f 4 "$w/u.apk" "$w/a.apk"
  apksigner sign --ks "$KEYS/app.keystore" --ks-pass "file:$KEYS/keystore.pass" --out "dist/$2" "$w/a.apk"
  rm -f "dist/$2.idsig"; rm -rf "$w"
  echo "Jadi: dist/$2"
}
build app MahjongSantai.apk pubkey.txt "$(openssl ec -in "$KEYS/koin.pem" -pubout -outform DER 2>/dev/null | base64 -w0)"
build admin AdminKoin-RAHASIA.apk privkey.txt "$(openssl pkcs8 -topk8 -nocrypt -in "$KEYS/koin.pem" -outform DER | base64 -w0)"
