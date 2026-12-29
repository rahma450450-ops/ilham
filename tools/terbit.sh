#!/bin/bash
# Kumpulkan hanya berkas yang dibutuhkan pemain ke satu folder: tools/terbit.sh <folder tujuan>
set -e
cd "$(dirname "$0")/.."
T="$1"; [ -n "$T" ] || { echo "pakai: tools/terbit.sh <folder>"; exit 1; }
mkdir -p "$T"
cp index.html "$T/"
for d in src lib assets; do mkdir -p "$T/$d"; cp -r "$d/." "$T/$d/"; done
echo "$(find "$T" -type f | wc -l) berkas, $(du -sb "$T" | cut -f1) byte"
