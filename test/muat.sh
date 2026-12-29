#!/bin/bash
# bash test/muat.sh <port> : muat ulang halaman, lanjutkan simpanan terakhir, siapkan pembantu
curl -s localhost:$1/eval -d 'if(window.g&&!ui.cur) g.save(0); location.reload(); return 1' >/dev/null; sleep 1.5; bash test/w.sh $1 60 | tail -1; bash test/e.sh $1 "await import('/test/bantu.js?'+Date.now()); const s=JSON.parse(localStorage['lantai7-simpan']||'null'); await begin(${2:-s}); await fast(0.5); return state()"
