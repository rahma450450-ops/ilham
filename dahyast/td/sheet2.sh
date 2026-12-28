#!/bin/bash
# sheet.sh keluaran.jpg shot:t,t ...
cd "$(dirname "$0")"; rm -f st/*_*.jpg; o=$1; shift; n=$#; k=0; P=()
for w in 0 1 2; do a=(); i=0; for s in "$@"; do [ $((i%3)) = $w ] && a+=("$s"); i=$((i+1)); done; [ ${#a[@]} -gt 0 ] && timeout 100 node rend2.js $((8200+RANDOM%700)) st still "${a[@]}" & done; wait
python3 - "$o" "$@" <<'P'
import cv2,sys,numpy as np
c=[]
for a in sys.argv[2:]:
    n,_,t=a.partition(':')
    for x in t.split(','):
        x=x.lstrip('0') if x.startswith('0.') and 0 else x; f=cv2.imread(f'st/{n}_{float(x):g}.jpg'); f=np.zeros((540,960,3),np.uint8) if f is None else f; f=cv2.resize(f,(640,360),interpolation=cv2.INTER_AREA); cv2.putText(f,f'{n} {x}',(6,352),0,.6,(0,255,255),2); c.append(f)
k=3 if len(c)>4 else 2
while len(c)%k: c.append(np.zeros_like(c[0]))
cv2.imwrite('st/'+sys.argv[1],np.vstack([np.hstack(c[i:i+k]) for i in range(0,len(c),k)]))
P
