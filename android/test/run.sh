#!/bin/sh
# socket test on the desktop, no phone needed
set -eu; cd "$(dirname "$0")/.."; mkdir -p build/test
javac -nowarn -encoding UTF-8 -d build/test src/id/skyball/game/LanNet.java test/LanTest.java && java -cp build/test LanTest
