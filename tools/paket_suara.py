"""Rangkum durasi + gerak rahang tiap dialog: python paket_suara.py naskah.json folder_wav data/suara.json"""
import json, sys, re, numpy as np, soundfile as sf, importlib.util, os
L = json.load(open(sys.argv[1])); d = sys.argv[2]; out = {}; info = {}
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'suara.py')).read(); ns = {'re': re}; exec(src[src.index('KATA = '):src.index('def f0')], ns)
for l in L:
    x, sr = sf.read(f"{d}/{l['k']}.wav", dtype='float32'); n = sr // 20; m = int(np.ceil(len(x) / n)); r = np.array([np.sqrt((x[i * n:(i + 1) * n] ** 2).mean() + 1e-9) for i in range(m)]); r = np.clip(r / (np.percentile(r, 92) + 1e-6), 0, 1) ** .7
    out[l['k']] = dict(d=round(len(x) / sr, 3), e=''.join(chr(48 + int(v * 40)) for v in r)); info[l['k']] = dict(n=ns['norm'](l['text']), d=out[l['k']]['d'], who=l['who'])
json.dump(out, open(sys.argv[3], 'w'), separators=(',', ':')); json.dump(info, open(f'{d}/info_all.json', 'w'), ensure_ascii=False); print(len(out), round(sum(v['d'] for v in out.values()), 1), 'detik')
