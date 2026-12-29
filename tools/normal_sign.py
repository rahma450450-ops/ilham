# Deteksi arah kanal hijau normal map (uji curl): positif = gaya DirectX (hijau ke bawah). Hasil: assets/nsign.json. python normal_sign.py
import json, numpy as np
from PIL import Image
R = 'assets/'; L = lambda f: np.asarray(Image.open(R + f).convert('RGB'))
def corr(a):
    x, y = (a[..., i].astype(np.float32) / 127.5 - 1 for i in (0, 1)); u, v = x[2:, 1:-1] - x[:-2, 1:-1], y[1:-1, 2:] - y[1:-1, :-2]; m = (abs(u) < .5) & (abs(v) < .5); u, v = u[m], v[m]; return float((u * v).sum() / (np.sqrt((u * u).sum() * (v * v).sum()) + 1e-9))
ch, p, C = json.load(open(R + 'chars.json')), json.load(open(R + 'props.json')), {}; mask = sum(1 << i for i in range(ch['layers']) if corr(L(f'ch/{i:02d}_n.webp')) > .1); pr = []
for q in p['props']:
    c, i = q['c'], q['L']; g, s = p['grid'][c], p['cls'][c]; f = f"pr/{'bms'[c]}{i // (g * g)}_n.webp"; C.setdefault(f, None); C[f] = L(f) if C[f] is None else C[f]; i %= g * g; x, y = i % g * s, i // g * s
    if corr(C[f][y:y + s, x:x + s]) > .05: pr.append(q['k'])
fp = {n: int(corr(L(f'fp/{n}_n.webp')) > .05) for n in json.load(open(R + 'fps.json'))['tex']}; json.dump(dict(ch=mask, pr=pr, fp=fp), open(R + 'nsign.json', 'w')); print(bin(mask), len(pr), fp)
