"""Efek bunyi dan suasana, disintesis dari nol dengan numpy. Dipakai oleh campur.py."""
import numpy as np
SR = 44100; R = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR
nz = lambda d: R.standard_normal(int(d * SR)).astype(np.float32)
def filt(x, lo=0, hi=20000, s=.35):
    n = len(x); f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1); g = np.ones_like(f)
    if lo: g /= 1 + (lo / f) ** (2 / s)
    if hi < 20000: g /= 1 + (f / hi) ** (2 / s)
    return np.fft.irfft(np.fft.rfft(x) * g, n)
def env(d, *p): t = T(d); return np.interp(t, [a for a, _ in p], [b for _, b in p])
def dec(d, k, a=.002): t = T(d); return np.minimum(1, t / a) * np.exp(-t * k)
def sw(d, f0, f1, k=1.0): t = T(d); f = f0 + (f1 - f0) * (t / d) ** k; return np.sin(2 * np.pi * np.cumsum(f) / SR)
def mix(d, *L):
    o = np.zeros(int(d * SR))
    for at, x in L: i = int(at * SR); n = min(len(x), len(o) - i); o[i:i + n] += x[:n] if n > 0 else 0
    return o
def norm(x, p=.9): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def tv(x, f, bw, n=24): # tapis pita yang bergerak
    N = len(x); H = N // n; o = np.zeros(N + H * 2); w = np.hanning(2 * H)
    for i in range(n):
        a = i * H; s = x[max(0, a):a + 2 * H]; s = np.pad(s, (0, 2 * H - len(s))) * w; c = f((i + 1) / n); o[a:a + 2 * H] += filt(s, c / bw, c * bw)
    return o[:N]
def growl(d, f0, f1, pts, forms=(260, 620, 1250), rough=.6):
    t = T(d); f = np.interp(t / d, [0, .35, 1], [f0, f1, f0 * .8]) * (1 + .05 * filt(nz(d), 0, 14) / .02 * .1); ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1; sub = 2 * ((ph * .5) % 1) - 1
    am = 1 + rough * np.sin(2 * np.pi * np.cumsum(27 + 9 * np.sin(t * 5)) / SR); x = (saw + .8 * sub) * am + nz(d) * .5 * np.abs(saw); y = sum(filt(x, c * .75, c * 1.35) * g for c, g in zip(forms, (1, .8, .5))); return norm(np.tanh(norm(y) * 3) * env(d, *pts))
thump = lambda d, f0, f1, k: sw(d, f0, f1, .35) * dec(d, k)
def ring(d, fs, k, a=.001): t = T(d); return sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * k * (1 + i * .35)) / (1 + i * .5) for i, f in enumerate(fs)) * np.minimum(1, t / a)
def swoosh(d, f0, f1, k=2.0, pk=.5): return norm(tv(nz(d), lambda u: f0 + (f1 - f0) * np.sin(min(1, u / pk) * np.pi / 2) if u < pk else f1 + (f0 - f1) * (u - pk) / (1 - pk), k) * env(d, (0, 0), (d * pk, 1), (d, 0)) ** 1.6)
def boom(d, big=1): return norm(np.tanh(mix(d, (0, thump(d, 120 / big, 26, 3.2 / big) * 1.5), (0, filt(nz(d), 30, 900) * dec(d, 4.5 / big) * 1.3), (0, filt(nz(d), 900, 7000) * dec(d, 16) * .8), (.05, filt(nz(d - .05), 20, 160) * dec(d - .05, 1.6 / big) * 1.2)) * 1.8))
def crack(d, n, k): return norm(mix(d, *[(float(a), filt(nz(.06), 700, 6000) * dec(.06, 70) * float(g)) for a, g in zip(np.sort(R.random(n) ** k * d * .85), .3 + R.random(n))]))
def rub(d, n, lo, hi): return norm(mix(d, *[(i * d / n, filt(nz(d / n * .9), lo, hi) * np.sin(np.linspace(0, np.pi, int(d / n * .9 * SR))) * (1 if i % 2 else .7)) for i in range(n)]))
def step(lo=90, hi=1400, k=38): return norm(mix(.22, (0, thump(.2, 150, 60, 34)), (0, filt(nz(.2), lo, hi) * dec(.2, k) * .8), (.05, filt(nz(.12), 900, 4200) * dec(.12, 40) * .12)))
leafstep = lambda: norm(mix(.4, (0, filt(nz(.3), 1200, 7000) * dec(.3, 16, .02)), (0, thump(.2, 110, 55, 30) * .7), (.09, crack(.2, 6, 1) * .4)))
def wood(d, f, k): return norm(ring(d, [f, f * 1.63, f * 2.41, f * 3.2], k) + filt(nz(d), f, f * 5) * dec(d, k * 2.4) * .5)
B = {
 'ayun': lambda: swoosh(.34, 500, 2600), 'ayunberat': lambda: norm(swoosh(.75, 90, 700, 2.4, .55) + .5 * swoosh(.75, 60, 240, 2, .55)), 'angin': lambda: norm(filt(swoosh(1.5, 260, 1500, 2.6, .35), 100, 5000)),
 'hantam': lambda: norm(np.tanh(mix(.5, (0, thump(.4, 190, 45, 13) * 1.4), (0, filt(nz(.3), 300, 3800) * dec(.3, 34) * 1.2), (.012, filt(nz(.2), 1500, 8000) * dec(.2, 60) * .6)) * 1.8)),
 'tabrak': lambda: norm(mix(.5, (0, thump(.4, 130, 45, 14)), (0, filt(nz(.4), 150, 2200) * dec(.4, 22)), (.04, rub(.3, 3, 700, 3600) * .3))), 'jatuh': lambda: norm(mix(.8, (0, thump(.6, 100, 34, 9) * 1.3), (0, filt(nz(.6), 80, 1200) * dec(.6, 12)), (.16, thump(.4, 90, 38, 14) * .5), (.18, filt(nz(.5), 900, 5000) * dec(.5, 10) * .16))),
 'ledak': lambda: boom(1.7), 'ledakbesar': lambda: norm(mix(4.2, (0, boom(4.0, 1.9)), (.10, boom(2.6, 1.3) * .7), (.35, crack(3.2, 60, 1.6) * .22))), 'retak': lambda: crack(.7, 16, 1.4), 'ranting': lambda: norm(mix(.3, (0, filt(nz(.05), 900, 7000) * dec(.05, 80)), (.045, filt(nz(.08), 600, 5000) * dec(.08, 60) * .7), (0, wood(.12, 700, 50) * .5))),
 'pohontumbang': lambda: norm(mix(2.6, (0, crack(1.1, 34, .9) * .7), (.2, tv(filt(nz(1.2), 60, 900), lambda u: 160 + 90 * np.sin(u * 9), 1.6) * env(1.2, (0, 0), (.6, .8), (1.2, 0)) * 3), (.95, boom(1.6, 1.2)), (.9, filt(nz(1.5), 1500, 8000) * dec(1.5, 3, .1) * .25))), 'kerikiljatuh': lambda: crack(2.4, 46, .7) * .8,
 'raung': lambda: growl(1.7, 74, 128, [(0, 0), (.12, .9), (.9, 1), (1.7, 0)]), 'geram': lambda: growl(1.8, 48, 56, [(0, 0), (.4, .7), (1.3, .8), (1.8, 0)], (180, 430, 900), .8), 'raungbesar': lambda: norm(mix(3.2, (0, growl(3.2, 38, 78, [(0, 0), (.25, .9), (2.0, 1), (3.2, 0)], (170, 420, 980), .7)), (.02, growl(3.1, 57, 117, [(0, 0), (.3, .7), (1.9, .8), (3.1, 0)], (300, 760, 1500), .5) * .6), (0, filt(nz(3.2), 30, 130) * env(3.2, (0, 0), (.3, 1), (3.2, 0)) * 1.3))), 'raungjauh': lambda: norm(filt(growl(3.0, 52, 86, [(0, 0), (.5, .8), (1.8, 1), (3, 0)]), 60, 620)), 'napasmonster': lambda: norm(mix(3.0, (0, tv(nz(1.3), lambda u: 240 + 260 * u, 1.8) * env(1.3, (0, 0), (.8, 1), (1.3, 0))), (1.4, growl(1.5, 40, 46, [(0, 0), (.3, 1), (1.5, 0)], (150, 380, 800), .9) * .7))),
 'langkah': lambda: step(), 'langkahdaun': lambda: norm(mix(1.4, *[(i * .42, leafstep()) for i in range(3)])), 'langkahraksasa': lambda: norm(mix(1.4, (0, thump(1.2, 70, 24, 4.5) * 1.5), (0, filt(nz(1.0), 30, 420) * dec(1.0, 7)), (.06, crack(1, 14, 1.3) * .25))), 'lariserigala': lambda: norm(mix(1.4, *[(i * .235 + j, leafstep()[:9000] * (1 - j)) for i in range(5) for j in (0, .07)])), 'semak': lambda: norm(filt(nz(.9), 1600, 8000) * np.abs(filt(nz(.9), 0, 16)) * env(.9, (0, 0), (.15, 1), (.5, .5), (.9, 0))),
 'degup': lambda: norm(mix(.8, (0, thump(.3, 72, 38, 14)), (.22, thump(.35, 60, 34, 14) * .75))), 'getar': lambda: norm(filt(nz(1.9), 24, 110) * env(1.9, (0, 0), (.5, 1), (1.4, .9), (1.9, 0)) * (1 + .5 * np.sin(T(1.9) * 70))), 'berat': lambda: norm(mix(2.2, (0, thump(2.2, 62, 28, 1.9)), (0, filt(nz(2.2), 25, 120) * dec(2.2, 2)), (0, ring(2.2, [98, 147, 196.8], 1.6) * .3))), 'hentak': lambda: norm(mix(.6, (0, thump(.5, 120, 44, 12)), (0, filt(nz(.4), 200, 2400) * dec(.4, 26) * .7))),
 'kepalbunyi': lambda: norm(mix(.6, *[(a, filt(nz(.03), 900, 5500) * dec(.03, 130) * g) for a, g in ((.04, .8), (.13, 1), (.17, .6), (.29, .9), (.36, .5))])), 'kain': lambda: rub(.35, 2, 600, 5200) * .8, 'gosok': lambda: rub(1.3, 6, 900, 5200), 'kapur': lambda: norm(mix(1.4, *[(i * .2 + .02 * (i % 3), filt(nz(.13), 1800, 6500) * dec(.13, 18, .006) + wood(.13, 900, 60)[:int(.13 * SR)] * .5) for i in range(7)])), 'ketuk': lambda: norm(mix(.5, (0, wood(.2, 420, 45)), (.2, wood(.2, 430, 45)))),
 'meja': lambda: norm(np.tanh(mix(.8, (0, wood(.7, 150, 13) * 1.2), (0, thump(.4, 150, 55, 14)), (0, filt(nz(.3), 400, 4500) * dec(.3, 40)), (.1, ring(.6, [1900, 2710], 16) * .10)) * 1.6)), 'kursi': lambda: norm(tv(nz(.55), lambda u: 380 + 240 * np.sin(u * 7), 1.4) * env(.55, (0, 0), (.1, 1), (.42, .8), (.55, 0)) + filt(nz(.55), 300, 2200) * dec(.55, 10) * .2), 'pintu': lambda: norm(mix(1.3, (0, wood(.15, 700, 50) * .7), (.1, tv(nz(.9), lambda u: 500 + 300 * u, 1.25) * env(.9, (0, 0), (.3, .6), (.9, 0)) * .8), (.95, wood(.3, 190, 22)))), 'pintututup': lambda: norm(mix(.7, (0, thump(.4, 120, 50, 14)), (0, wood(.5, 170, 18)), (.06, filt(nz(.08), 1500, 6000) * dec(.08, 60) * .4))), 'bel': lambda: norm(mix(5.6, *[(i * .62 + (1.3 if i > 3 else 0), ring(2.2, [f, f * 2.01, f * 2.98, f * 4.2], 2.3)) for i, f in enumerate((659.3, 523.3, 587.3, 392, 392, 587.3))])),
 'pedang': lambda: norm(mix(1.0, (0, swoosh(.2, 1800, 7000)), (.05, ring(.95, [2310, 3470, 4920, 6650], 7) * .7), (.05, filt(nz(.12), 3000, 12000) * dec(.12, 45)))), 'laser': lambda: norm(mix(.8, (0, sw(.5, 2600, 320, .5) * dec(.5, 6)), (0, sw(.5, 1300, 160, .5) * dec(.5, 5) * .7), (0, filt(nz(.6), 1200, 9000) * dec(.6, 10) * .5), (.05, boom(.6, .7) * .4))),
 'scan': lambda: norm(mix(3.0, (0, sw(3.0, 420, 880, 1) * (1 + .5 * np.sin(T(3.0) * 38)) * env(3.0, (0, 0), (.3, 1), (2.5, 1), (3, 0)) * .5), *[(i * .42, ring(.3, [1760 + 220 * (i % 3)], 14) * .5) for i in range(7)])), 'redup': lambda: norm(sw(1.2, 620, 70, .6) * env(1.2, (0, .8), (.8, .5), (1.2, 0)) + filt(nz(1.2), 100, 900) * dec(1.2, 4) * .3), 'cahaya': lambda: norm(mix(2.6, *[(i * .07, ring(2.0, [1046.5 * 2 ** (n / 12)], 2.6)) for i, n in enumerate((0, 4, 7, 12, 16, 19, 24))], (0, swoosh(2.0, 2000, 7000, 2, .4) * .25))), 'denting': lambda: norm(ring(2.4, [1318.5, 2637, 3951, 5274], 2.4)), 'bisik': lambda: norm(filt(nz(2.4), 1500, 7000) * np.abs(filt(nz(2.4), 2, 9)) * env(2.4, (0, 0), (.5, 1), (1.9, 1), (2.4, 0))), 'tenggelam': lambda: norm(mix(3.0, (0, sw(3.0, 260, 40, .5) * env(3, (0, 0), (.2, 1), (3, 0))), (0, filt(nz(3.0), 40, 380) * env(3, (0, 0), (.6, 1), (3, 0)) * 2.4), *[(.3 + i * .19, sw(.13, 340 + 90 * (i % 4), 700 + 90 * (i % 4)) * dec(.13, 22) * .25) for i in range(11)])),
 'alarm': lambda: norm(np.tanh(mix(4.8, *[(i * 1.2, filt(np.sign(sw(.55, 620, 940, 1)) * .5 + sw(.55, 620, 940, 1), 300, 3600) * env(.55, (0, 0), (.02, 1), (.5, 1), (.55, 0))) for i in range(4)]) * 1.4)), 'alarmjauh': lambda: norm(filt(mix(3.4, *[(i * 1.7, sw(1.7, 430, 640, 1) * env(1.7, (0, 0), (.3, 1), (1.4, 1), (1.7, 0))) for i in range(2)]), 200, 1100)), 'hening': lambda: norm(mix(2.2, (0, swoosh(.8, 4000, 300, 2.4, .1) * .5), (.1, np.sin(2 * np.pi * 6200 * T(2.0)) * env(2.0, (0, 0), (.3, .12), (2.0, 0))), (.0, thump(1, 60, 30, 3) * .7))),
 '_kartu': lambda: norm(mix(.7, (0, swoosh(.22, 900, 5000)), (.12, ring(.55, [1568, 2349, 3136], 8) * .6))), '_tag': lambda: norm(mix(.7, (0, swoosh(.28, 400, 3000)), (.16, thump(.3, 170, 60, 16)), (.16, ring(.5, [880, 1318.5], 9) * .35))), '_beku': lambda: norm(mix(2.0, (0, boom(1.4, 1.1)), (0, ring(1.9, [440, 659.3, 932.3], 2.2) * .4), (0, swoosh(.4, 3000, 9000, 2, .1) * .4))), '_sapu': lambda: swoosh(.75, 300, 3200, 2.4, .5), '_logo': lambda: norm(mix(3.0, (0, boom(2.4, 1.3)), (.02, ring(2.8, [880, 1108.7, 1318.5, 1760], 1.7) * .5))), '_dampak': lambda: norm(mix(.9, (0, thump(.8, 90, 30, 6) * 1.2), (0, filt(nz(.3), 1500, 9000) * dec(.3, 28)))),
}
def ambient(n, d):
    n0 = int(d * SR); L = []; a = lambda lo, hi: filt(nz(d), lo, hi)[:n0]; slow = lambda f, k=.5: 1 - k + k * norm(np.abs(filt(nz(d), 0, f)), 1)[:n0]
    def burst(rate, make, g=1):
        o = np.zeros(n0)
        for t in np.sort(R.random(max(1, int(rate * d))) * max(.1, d - 1.5)): x = make(); i = int(t * SR); m = min(len(x), n0 - i); o[i:i + m] += x[:m] * (.3 + R.random() * .7) * g
        return o
    def bird(): f = 2600 + R.random() * 2200; k = R.integers(2, 6); return mix(1.0, *[(i * .13, sw(.09, f * (1 + .2 * R.random()), f * (1.1 + .3 * R.random())) * np.hanning(int(.09 * SR))) for i in range(k)]) * .5
    def syl(): f = 130 + R.random() * 160; d_ = .12 + R.random() * .2; t = T(d_); s = 2 * ((f * t) % 1) - 1; c = 400 + R.random() * 900; return filt(s, c * .6, c * 1.6) * np.hanning(len(t))
    if n == 'pagi': return a(150, 900) * slow(.4) * .35 + burst(.9, bird, 3.0)
    if n == 'sore': return a(120, 700) * slow(.3) * .5 + burst(.18, lambda: filt(growl(.5, 330, 420, [(0, 0), (.08, 1), (.35, .8), (.5, 0)], (900, 1500, 2300), .3), 500, 3000) * .5, 1.6) + burst(.25, bird, 1)
    if n == 'hutan': return a(200, 1800) * slow(.35, .7) * .5 + a(2500, 8000) * slow(.8, .8) * .12 + burst(.35, bird, 1.5)
    if n == 'jangkrik': t = T(d)[:n0]; return a(100, 500) * .25 + sum(np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * r * t) > .2) * (np.sin(2 * np.pi * q * t + f) > -.2) for f, r, q in ((4300, 17, .8), (4750, 21, .53))) * .35
    if n == 'kerumunan': return burst(26, syl, 1.1) + a(200, 1200) * .25
    if n == 'kelas': return burst(9, syl, .7) + a(150, 900) * .2 + burst(.3, lambda: wood(.2, 500, 40), .4)
    if n == 'mesin': t = T(d)[:n0]; return (np.sin(2 * np.pi * 60 * t) + .5 * np.sin(2 * np.pi * 120 * t) + .25 * np.sin(2 * np.pi * 240.5 * t)) * .5 + a(300, 2400) * .18 + burst(.6, lambda: ring(.2, [1760], 20), .5)
    if n == 'air': return a(80, 420) * .3 + burst(1.5, lambda: np.concatenate([sw(.05, 700, 1700) * dec(.05, 40), np.zeros(100)]), 2.4) + burst(.7, lambda: sw(.09, 380, 900) * dec(.09, 30), 2)
    if n == 'mimpi': t = T(d)[:n0]; return sum(np.sin(2 * np.pi * f * t + 3 * np.sin(t * .3 + f)) for f in (110, 164.8, 220.6)) * .4 * slow(.2) + a(1500, 6000) * slow(.3, .9) * .12
    raise KeyError(n)
