#!/bin/bash
# bash test/multi.sh <folder> "nama|query|w|h" ... : beberapa screenshot paralel (maks 3 sekaligus)
D=$1; shift; i=0
for a in "$@"; do IFS='|' read -r n q w h <<< "$a"; (timeout ${TO:-75} node test/shot.cjs "$q" "$D/$n.jpg" ${w:-960} ${h:-540} ${TO2:-70} 2>&1 | sed "s/^/$n: /" | cut -c1-${CUT:-420}) & i=$((i+1)); [ $((i % 3)) = 0 ] && wait; done; wait
