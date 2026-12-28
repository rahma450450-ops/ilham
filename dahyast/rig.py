from fx import *
# ---------- SFIGH (gambar asli pengguna 1456x816)
SW, SH = 1456, 816
EY = dict(h1=[(222, 378, 26)], h2=[(683, 170, 15), (767, 168, 15)], h3=[(1225, 87, 17)])
def _b(cx, cy, rx, ry, p=1.4): return blob(SH, SW, cx / SW, cy / SH, rx / SW, ry / SH, p)
def _hi(n, hi):
    return n + '2x' if hi and os.path.exists(S + f'up/{n}2x.png') else n
def sfigh(t, talk=(0, 0, 0), laugh=0., eyes=1., bob=1., hi=False):
    """-> warna, alpha dengan kepala, rahang dan napas bergerak"""
    n = _hi('sfigh', hi); f, m = layers(n)[1:]; h, w = f.shape[:2]; K = w / SW; q = two(t) / 12.; s = lambda sp, ph, a: a * math.sin(q * sp + ph) * bob
    B = lambda cx, cy, rx, ry, p=1.4: blob(h, w, cx / SW, cy / SH, rx / SW, ry / SH, p); L = lambda ph: laugh * 9 * math.sin(q * 26 + ph)
    d = [(B(230, 330, 230, 330), s(1.7, 0, 7), s(2.3, 1, 7) + L(0)), (B(725, 140, 130, 190), s(1.3, 2, 4), s(2., .4, 4) + L(1.4)), (B(1215, 230, 230, 270), s(1.9, 4, 7), s(2.5, 2.2, 7) + L(2.8)), (B(728, 640, 420, 260), 0, s(2., 0, 3.5))]
    if talk[0] > 0: d += [(B(222, 632, 78, 62), -10 * talk[0], 34 * talk[0]), (B(170, 500, 90, 50), 0, -8 * talk[0])]
    if talk[1] > 0: d += [(B(728, 277, 62, 30), 0, 17 * talk[1])]
    if talk[2] > 0: d += [(B(1235, 400, 110, 66), -14 * talk[2], 32 * talk[2]), (B(1300, 170, 130, 80), 6 * talk[2], -12 * talk[2])]
    c, a = warp(f, [(x, u * K, v * K) for x, u, v in d], m)
    if eyes > 0:
        l = np.zeros((SH // 4, SW // 4, 3), np.uint8); p = .75 + .25 * math.sin(q * 5)
        for v in EY.values():
            for x, y, r in v: cv2.circle(l, (int(x * 4), int(y * 4)), int(r * eyes * 4), (30, 20, 200), -1, cv2.LINE_AA, 4); cv2.circle(l, (int(x * 4), int(y * 4)), int(r * 1.6 * eyes), (190, 190, 255), -1, cv2.LINE_AA, 4)
        c = cv2.add(c, scale(cv2.resize(cv2.GaussianBlur(l, (0, 0), 7), (w, h)), 2.2 * p * eyes))
    return c, a
def sfigh_on(bg, t, fx=.5, fy=.5, z=1., rot=0., dx=0., dy=0., sil=0., silc=(12, 4, 10), rim=None, clamp=False, soft=False, **k):
    c, a = sfigh(t, hi=z > 1.45, **k); M = mat(c.shape, fx, fy, z, rot, dx, dy, clamp)
    if soft: a = a * _soft(*a.shape, two(t) % 3)
    a = cv2.warpAffine(a, M, (W, H)); c = cv2.warpAffine(c, M, (W, H), borderMode=cv2.BORDER_REPLICATE)
    if sil > 0: c = mixc(c, silc, sil)
    return over(bg, c, a)
@lru_cache(8)
def _soft(h, w, s):
    """tepi bawah/samping larut jadi asap supaya potongan gambar tidak terlihat lurus"""
    r = R(s, 83); n = np.zeros((h, w), np.float32)
    for g, a in ((9, .5), (22, .32), (50, .2)): n += a * cv2.resize(r.uniform(-1, 1, (g, g * 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    x, y = grid(h, w); e = np.minimum((h - y) / h / .34, np.minimum(x, w - x) / w / .09); v = np.clip((e + n * .55 * (e < 1.6) - .35) / .35, 0, 1); v[-3:] = 0; v[:, :3] = 0; v[:, -3:] = 0; return v.astype(np.float32)
def eyes_only(t, on=(1, 1, 1), fx=.5, fy=.5, z=1., k=1.):
    l = np.zeros((H, W, 3), np.uint8); M = mat((SH, SW), fx, fy, z, 0, 0, 0, False)
    for o, v in zip(on, EY.values()):
        if o <= 0: continue
        for x, y, r in v:
            p = M @ np.float32([x, y, 1]); s = M[0, 0] * r; cv2.line(l, (int(p[0] - s * 3.4 * o), int(p[1])), (int(p[0] + s * 3.4 * o), int(p[1])), (50, 40, 220), max(1, int(s * .14)), cv2.LINE_AA); cv2.ellipse(l, (int(p[0]), int(p[1])), (int(s * 1.5), max(1, int(s * .85 * min(1, o)))), 0, 0, 360, (45, 30, 255), -1, cv2.LINE_AA); cv2.circle(l, (int(p[0]), int(p[1])), max(1, int(s * .42 * min(1, o))), (215, 215, 255), -1, cv2.LINE_AA)
    return glowadd(np.zeros_like(l), l, k, (6, 26))
# ---------- GARRON (gambar asli pengguna 1024x1536)
def garron(t, talk=0., wind=1., hi=False):
    f, m = layers(_hi('garron', hi))[1:]; h, w = f.shape[:2]; K = w / 1024; q = two(t) / 12.
    d = [sway(h, w, q, blob(h, w, .5, .075, .2, .075, 1.2), 8 * wind * K), sway(h, w, q, blob(h, w, .1, 1., .3, .22, 1.), 9 * wind * K, 1.6), sway(h, w, q, blob(h, w, .9, 1., .25, .2, 1.), 9 * wind * K, 1.5), (blob(h, w, .5, .46, .45, .2, 1.), 0, 3.5 * K * math.sin(q * 2.1))]
    if talk > .05: d.append((blob(h, w, 510 / 1024, 478 / 1536, 44 / 1024, 24 / 1536, 1.2), 0, 10 * talk * K))
    c, a = warp(f, d, m)
    if talk > .05: mouth(c, 510 * K, 440 * K, 27 * K, 14 * talk * K, 0)
    return c, a
def gar(bg, t, fy=.27, z=1., fx=.5, rot=0., dx=0., dy=0., talk=0., sil=0., silc=(14, 4, 10), wind=1., mul=None):
    c, a = garron(t, talk, wind, z > 1.6); M = mat(c.shape, fx, fy, z, rot, dx, dy, False)
    a = cv2.warpAffine(a, M, (W, H)); c = cv2.warpAffine(c, M, (W, H), borderMode=cv2.BORDER_REPLICATE)
    if mul is not None: c = tint(c, mul)
    if sil > 0: c = mixc(c, silc, sil)
    return over(bg, c, a)
def mouth(c, x, y, w, op, ang=0., col=(38, 22, 58), tongue=(90, 80, 170)):
    """mulut anime sederhana di koordinat gambar sumber"""
    if op < 1: return c
    n = 18; u = np.linspace(-1, 1, n); up = np.stack([u * w, -op * .25 * (1 - u ** 2) + 0 * u], 1); lo = np.stack([u[::-1] * w * .86, op * (1 - u[::-1] ** 2) ** .75], 1); p = np.concatenate([up, lo]); a = math.radians(ang); Rm = np.float32([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]])
    P = np.int32((p @ Rm + (x, y)) * 16); cv2.fillPoly(c, [P], col, cv2.LINE_AA, 4)
    if op > w * .3: q = np.stack([u * w * .5, op * (.95 - .42 * (1 - u ** 2))], 1); q = np.concatenate([q, np.stack([u[::-1] * w * .5, op * .95 * (1 - (u[::-1] * .55) ** 2) ** .75], 1)]); cv2.fillPoly(c, [np.int32((q @ Rm + (x, y)) * 16)], tongue, cv2.LINE_AA, 4)
    cv2.polylines(c, [P[:n]], False, (18, 8, 22), max(1, int(w * .09)), cv2.LINE_AA, 4); return c
