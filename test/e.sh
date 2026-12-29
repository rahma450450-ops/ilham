#!/bin/bash
# bash test/e.sh <port> 'kode' : jalankan kode async di halaman, lalu tampilkan log galat
curl -s -m 110 localhost:$1/eval -d "$2"; echo; curl -s localhost:$1/log
