#!/bin/bash
# bash test/w.sh <port> [detik] : tunggu sampai game siap (window.DONE)
for i in $(seq 1 ${2:-90}); do r=$(curl -s -m 20 localhost:$1/eval -d 'return String(window.DONE||"")+" "+(document.getElementById("mket")?.textContent||"")+" "+(document.getElementById("mbyte")?.textContent||"")'); case "$r" in 1*|gagal*) echo "$r (${i}s)"; break;; esac; sleep 1; done; echo "$r"; curl -s localhost:$1/log
