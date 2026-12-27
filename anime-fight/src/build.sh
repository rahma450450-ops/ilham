#!/bin/bash
# build.sh <node_modules parent> <workdir>
cd "$(dirname "$0")"; NODE_PATH=$1/node_modules $1/node_modules/.bin/esbuild film.js --bundle --format=iife --outfile=$2/film.js --log-level=warning
cat > $2/film.html <<H
<style>@font-face{font-family:Anton;src:url(/fonts/anton.woff2)}@font-face{font-family:Inter;src:url(/fonts/inter.woff2)}body{margin:0;background:#000}canvas{display:block}</style><body><script src="/film.js"></script>
H
