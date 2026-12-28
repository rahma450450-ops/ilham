#!/bin/bash
cd "$(dirname "$0")"; export MALLOC_MMAP_THRESHOLD_=262144 MALLOC_TRIM_THRESHOLD_=262144
while pgrep -f "python3 (vgen|prep).py" >/dev/null; do sleep 3; done
for i in 1 2 3; do python3 vgen.py ${@} >> vgen.log 2>&1 && break; sleep 5; done
echo "klip jadi: $(ls vid/*.mp4 | wc -l)"
