#!/bin/sh
# cek sintaks semua modul
d=$(mktemp -d); for f in js/*.js data/*.js; do cp "$f" "$d/x.mjs"; node --check "$d/x.mjs" 2>&1 | cut -c1-300 | head -5; done; rm -r "$d"
