#!/usr/bin/env python3
"""Mencampur suara, musik, efek bunyi, dan suasana menjadi satu MP3 per bab.
Pakai: python3 tools/campur.py waktu.json <folder suara wav> <folder musik> <keluaran> [bab ...]"""
import json, sys, os, subprocess, wave, zlib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bunyi; from bunyi import SR, filt, norm
W = json.load(open(sys.argv[1])); VD, MD, OUT = sys.argv[2:5]; only = sys.argv[5:]; PJ = json.load(open(f'{MD}/panjang.json')); os.makedirs(OUT, exist_ok=True)
db = lambda x: 10 ** (x / 20)
def rd(p):
    w = wave.open(p); n = w.getnchannels(); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(np.float32) / 32768; assert w.getframerate() == SR, p; return x.reshape(-1, n)
def rms(x): # hanya bagian yang berbunyi
    f = x[:len(x) // 1024 * 1024].reshape(-1, 1024); e = np.sqrt((f ** 2).mean(1)); e = e[e > e.max() * .08]; return float(np.sqrt((e ** 2).mean())) if len(e) else 1e-6
ROOM = dict(aula=(1.7, .17), koridor=(1.2, .13), koridorasrama=(.8, .10), kelas=(.7, .08), lab=(1.0, .11), penjara=(1.8, .20), penjarabawah=(2.4, .26), mimpi=(3.4, .36), hutan=(.9, .05), arena=(1.4, .07), lapangan=(1.1, .06), kamar=(.4, .05), judul=(.3, .03))
IR = {}
def ir(s):
    if s not in IR:
        d, g = ROOM.get(s, (.5, .035)); r = np.random.default_rng(zlib.crc32(s.encode())); n = int(d * SR); t = np.arange(n) / SR; L = []
        for c in range(2): x = r.standard_normal(n) * np.exp(-t * 6.9 / d); x[:int(.011 * SR)] = 0; x = filt(x, 180, 5200 if s != 'penjarabawah' else 3400); L.append(x / np.sqrt((x ** 2).sum()) * g * 2.2)
        IR[s] = np.stack(L, 1)
    return IR[s]
def conv(x, h): n = len(x) + len(h) - 1; N = 1 << (n - 1).bit_length(); X = np.fft.rfft(x, N); return np.stack([np.fft.irfft(X * np.fft.rfft(h[:, c], N), N)[:n] for c in range(2)], 1).astype(np.float32)
MUS = dict(op=-17, tenang=-25.5, misteri=-25, sedih=-25, tegang=-24.5, tarung1=-20, keren=-22.5, mimpi=-24, ceria=-25, kepsek=-23.5, konyol=-24.5, tarung2=-20, bos=-22, bos2=-19.5, tragis=-22.5, ed=-18, judul=-23, judul7=-23)
GS = dict(langkah=-20, langkahdaun=-21, kain=-22, gosok=-24, kapur=-23, denting=-21, bisik=-23, semak=-19, degup=-13, getar=-15, _kartu=-22, _tag=-19, _sapu=-20, hening=-14, scan=-23, kerikiljatuh=-20, napasmonster=-17, geram=-14, raungjauh=-15, raung=-10, raungbesar=-7.5, ledakbesar=-4.5, ledak=-6.5, hantam=-9, tabrak=-11, pedang=-14, laser=-14, bel=-21, alarm=-17, alarmjauh=-20, ketuk=-16, pohontumbang=-10, berat=-10, angin=-15, ayun=-16, ayunberat=-12, _logo=-7, _dampak=-11, meja=-9, jatuh=-11, cahaya=-17, retak=-13, kepalbunyi=-15, redup=-18, tenggelam=-14)
AMB = dict(pagi=-40, sore=-41, hutan=-39, jangkrik=-41, kerumunan=-37, kelas=-42, mesin=-43, air=-40, mimpi=-39)
def curve(n, pts): return np.interp(np.arange(n), [p[0] * SR for p in pts], [p[1] for p in pts]).astype(np.float32)[:, None]
def loop(name, d): # lagu diputar berulang tanpa celah: ekor lagu menumpuk ke putaran berikutnya
    x = rd(f'{MD}/{name}.wav'); n = int(PJ[name] * SR); N = int(d * SR); o = np.zeros((N, 2), np.float32); i = 0
    while i < N: m = min(len(x), N - i); o[i:i + m] += x[:m]; i += n
    return o * (db(MUS[name]) / rms(x.mean(1)))
def chapter(E):
    a, b = E['t0'], E['t1']; N = int(round((b - a) * SR)); dry = {}; talk = np.zeros(N // 441 + 2, np.float32); mus = np.zeros((N, 2), np.float32); fx = np.zeros((N, 2), np.float32); out = np.zeros((N, 2), np.float32); rg = np.random.default_rng(3)
    def put(dst, x, t, g=1):
        i = int(round((t - a) * SR)); j = 0
        if i < 0: j, i = -i, 0
        m = min(len(x) - j, N - i)
        if m > 0: dst[i:i + m] += x[j:j + m] * g
    for l in W['L']:
        if not a <= l['t'] < b: continue
        x = rd(f"{VD}/{l['k']}.wav").mean(1); x = filt(x, 70, 15000).astype(np.float32); g = db(-18.5 - (3.5 if l.get('w') else 0)) / rms(x); x = np.tanh(x * g * 1.05); put(dry.setdefault(l['set'], np.zeros(N, np.float32)), x, l['t']); k = int((l['t'] - a) * 100); talk[max(0, k - 8):k + int(l['d'] * 100) + 6] = 1
    voc = np.zeros((N, 2), np.float32)
    for s, x in dry.items(): voc += x[:, None] + conv(x, ir(s))[:N]
    M = [m for m in W['M']] + [[1440, None]]
    for (t, n), (t2, _) in zip(M, M[1:]):
        if n is None or t2 <= a or t >= b: continue
        n2 = 'judul7' if n == 'judul_ep7' else 'judul' if n.startswith('judul') else n; t2 = min(t2, b); last = abs(t2 - b) < .02; d = t2 - t + (0 if last else 1.3); x = loop(n2, d); m = len(x) / SR; fi = .02 if n2 in ('op', 'judul', 'tarung1', 'tarung2', 'bos2', 'keren', 'ed', 'konyol', 'ceria') else .9; fo = min(1.3, m * .4); x *= curve(len(x), [(0, 0 if fi > .1 else .6), (fi, 1), (m - fo, 1), (m, 0)]); put(mus, x, t)
    k = np.ones(30) / 30; e = np.convolve(talk, k, 'same'); r = np.zeros_like(e); g = 0
    for i, v in enumerate(e): g += (v - g) * (.16 if v > g else .022); r[i] = g
    duck = db(-7.5 * np.interp(np.arange(N), np.arange(len(r)) * 441, np.clip(r, 0, 1))).astype(np.float32)[:, None]; mus *= duck; bus = {}; cache = {}
    for n, t, g, s in W['X']:
        if not a <= t < b: continue
        x = bunyi.B[n]() if n in ('langkah', 'langkahdaun', 'hantam', 'retak', 'lariserigala') or n not in cache else cache[n]; cache[n] = x; p = rg.uniform(-.25, .25) if n[0] != '_' else 0; y = (x * db(GS.get(n, -15) + 3) * g).astype(np.float32); st = np.stack([y * (1 - max(0, p)), y * (1 + min(0, p))], 1); put(fx, st, t); put(bus.setdefault(s, np.zeros(N, np.float32)), y, t)
    for s, x in bus.items(): fx += conv(x, ir(s))[:N] * .8
    amb = np.zeros((N, 2), np.float32)
    for A in W['A']:
        if A['t0'] < a - .01 or A['t0'] >= b or not A['amb']: continue
        d = A['t1'] - A['t0'] + .4; L = [bunyi.ambient(A['amb'], d) for _ in range(2)]; x = np.stack([L[0] * .8 + L[1] * .35, L[1] * .8 + L[0] * .35], 1).astype(np.float32); x *= db(AMB[A['amb']] + 6) / (rms(x.mean(1)) + 1e-9); m = len(x) / SR; x *= curve(len(x), [(0, 0), (min(.6, m / 3), 1), (m - min(.6, m / 3), 1), (m, 0)]); put(amb, x, A['t0'])
    fx *= (1 - .28 * (1 - duck) / (1 - db(-7.5))); out = voc * 1.12 + mus + fx + amb; out[:int(.01 * SR)] *= np.linspace(0, 1, int(.01 * SR))[:, None]
    # pembatas halus supaya tidak pecah
    H = 256; pk = np.abs(out).max(1); pk = np.pad(pk, (0, -len(pk) % H)).reshape(-1, H).max(1); need = np.minimum(1, .86 / np.maximum(pk, 1e-6)); need = np.minimum.reduce([np.roll(need, s) for s in range(-3, 4)]); g = np.ones_like(need); c = 1.0
    for i, v in enumerate(need): c = v if v < c else c + (v - c) * .05; g[i] = c
    out *= np.interp(np.arange(N), np.arange(len(g)) * H + H / 2, g)[:, None]; out = np.clip(out, -.97, .97); w = f"{OUT}/{E['id']}.wav"
    with wave.open(w, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-c:a', 'libmp3lame', '-b:a', '112k', '-joint_stereo', '1', '-map_metadata', '-1', f"{OUT}/{E['id']}.mp3"], check=True)
    ac = r[:N // 441] > .5; q = lambda x: 20 * np.log10(rms(x.mean(1)) + 1e-9); print(E['id'], f'{N / SR:.2f} dtk', f'suara {q(voc):.1f} musik {q(mus):.1f} efek {q(fx):.1f} suasana {q(amb):.1f} dB, pembatas min {g.min():.2f}', flush=True)
for E in W['eps']:
    if not only or E['id'] in only: chapter(E)
