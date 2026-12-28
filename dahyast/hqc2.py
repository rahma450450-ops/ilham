# beri efek pada klip 720p begitu tersedia; berhenti ambil kerja baru setelah batas waktu
import os,time,sys
from multiprocessing import Pool
import render as r, anim3 as C
END=float(sys.argv[1]); done=set(); jobs={}
ok=lambda n: all(os.path.exists(C.S+f'v3c/{x}.mp4') for x in (('titleG','titleF') if n=='title' else (n,)))
PR=['h3','h1b','h3b','apa','hit','dims','katana','punch','breaker','wind','bigslash','hands','namaku','title','armor','scream']
old=lambda n: not ok(n) or os.path.getmtime(C.S+f'seg/{n}.mp4')<os.path.getmtime(C.S+f"v3c/{'titleF' if n=='title' else n}.mp4")
want=sorted([n for n in C.INFO if C.ready(n) and old(n)],key=lambda n:PR.index(n) if n in PR else 99)
with Pool(4,maxtasksperchild=5) as p:
    while time.time()<END and len(done)<len(want):
        for n in want:
            if n not in jobs and ok(n) and sum(not j.ready() for j in jobs.values())<4: jobs[n]=p.apply_async(r.one,(n,))
        for n,j in jobs.items():
            if j.ready() and n not in done: j.get(); done.add(n)
        time.sleep(.2)
    for n,j in jobs.items(): j.get(); done.add(n)
print('SELESAI',len(done),'dari',len(want),'belum:',[n for n in want if n not in done],flush=True)
