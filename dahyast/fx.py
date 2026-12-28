import cv2, numpy as np, math, os
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter
cv2.setNumThreads(1)
S = os.environ.get('DAHYAST', os.path.dirname(os.path.abspath(__file__))) + '/'
W, H, FPS = 1280, 720, 24
PUR = (255, 120, 190); PURW = (255, 225, 245); RED = (50, 40, 255); REDW = (200, 200, 255); TEAL = (220, 200, 60)

# ---------- math
def cl(x, a=0., b=1.): return max(a, min(b, x))
def ss(x): x = cl(x); return x * x * (3 - 2 * x)
def eo(x, p=3): return 1 - (1 - cl(x)) ** p
def ei(x, p=3): return cl(x) ** p
def rmp(t, a, b): return cl((t - a) / (b - a)) if b > a else float(t >= a)
def lerp(a, b, k): return a + (b - a) * k
def R(*s): return np.random.default_rng([int(abs(x) * 1000) % (2**31) for x in s])
def two(t): return int(t * 12)            # animasi "on twos"
def shake(t, amp, seed=0):
    if amp <= 0: return 0., 0.
    r = R(int(t * FPS), seed, 7); a = r.uniform(0, 2 * math.pi); return amp * math.cos(a), amp * math.sin(a)

# ---------- aset
@lru_cache(64)
def im(n):
    for p in (f'up/{n}.png', f'gen/{n}.png', f'art/{n}.png'):
        if os.path.exists(S + p): return cv2.imread(S + p)
    print('KURANG',n,flush=True); return cv2.imread(S+('gen/c2.png' if n[0]=='g' else 'gen/redvoid.png'))
@lru_cache(64)
def layers(n):
    """(bg tanpa karakter, fg, alpha float) - bg diisi kabur di belakang karakter untuk parallax"""
    f = im(n); h, w = f.shape[:2]
    m = cv2.resize(cv2.imread(S + f'mask/{n}.png', 0), (w, h), interpolation=cv2.INTER_CUBIC)
    k = 320 / w; s = cv2.resize(f, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    d = cv2.dilate((cv2.resize(m, (s.shape[1], s.shape[0])) > 20).astype(np.uint8) * 255, np.ones((7, 7)))
    fill = cv2.resize(cv2.GaussianBlur(cv2.inpaint(s, d, 5, cv2.INPAINT_TELEA), (0, 0), 3), (w, h), interpolation=cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9))), (0, 0), 5)[..., None] / 255.
    return (f * (1 - a) + fill * a).astype(np.uint8), f, (m / 255.).astype(np.float32)

def mat(shape, fx, fy, z, rot=0., dx=0., dy=0., clamp=True):
    h, w = shape[:2]; s = max(W / w, H / h) * z
    cx, cy = fx * w, fy * h
    if clamp:
        hw, hh = W / 2 / s, H / 2 / s; cx = cl(cx, hw, w - hw); cy = cl(cy, hh, h - hh)
    c, n = math.cos(math.radians(rot)) * s, math.sin(math.radians(rot)) * s
    return np.float32([[c, -n, W / 2 + dx - c * cx + n * cy], [n, c, H / 2 + dy - n * cx - c * cy]])
def cam(f, fx=.5, fy=.5, z=1., rot=0., dx=0., dy=0., clamp=True, border=cv2.BORDER_REFLECT):
    return cv2.warpAffine(f, mat(f.shape, fx, fy, z, rot, dx, dy, clamp), (W, H), flags=cv2.INTER_AREA if False else cv2.INTER_LINEAR, borderMode=border)
def over(bg, fg, a): return cv2.blendLinear(fg, bg, a, 1 - a)
def scale(f, k): return cv2.convertScaleAbs(f, alpha=k)
def mixc(f, col, k):
    return f if k <= 0 else cv2.addWeighted(f, 1 - k, np.full_like(f, col), k, 0)
def mix(a, b, k): return a if k <= 0 else b if k >= 1 else cv2.addWeighted(a, 1 - k, b, k, 0)
def tint(f, mul):
    return cv2.transform(f, np.diag(np.float32(mul)))
def sat(f, k):
    g = cv2.cvtColor(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR); return cv2.addWeighted(f, k, g, 1 - k, 0)

# ---------- warp ala Live2D
@lru_cache(16)
def grid(h, w):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); return x, y
@lru_cache(64)
def blob(h, w, cx, cy, rx, ry, p=2.):
    x, y = grid(h, w); d = ((x / w - cx) / rx) ** 2 + ((y / h - cy) / ry) ** 2
    return np.clip(1.25 * np.exp(-d * p), 0, 1).astype(np.float32)
def warp(f, disp, *others):
    """disp: list (bobot, dx, dy) dalam piksel sumber; dx/dy angka atau array"""
    h, w = f.shape[:2]; x, y = grid(h, w); mx, my = x.copy(), y.copy()
    for b, dx, dy in disp: mx -= b * dx; my -= b * dy
    r = [cv2.remap(q, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for q in (f,) + others]
    return r[0] if len(r) == 1 else r
def sway(h, w, t, b, amp, sp=2.2, k=9.):
    x, y = grid(h, w); return (b, amp * np.sin(y / h * k + x / w * 4 - t * sp * 2), amp * .35 * np.sin(x / w * k - t * sp * 1.7))
def jaw(h, w, cx, cy, rx, ry, op, vx=0., vy=1.):
    return (blob(h, w, cx, cy, rx, ry), vx * op, vy * op)

# ---------- cahaya & kabur
def glowadd(f, l, k=1., r=(6, 22)):
    q = cv2.resize(l, (W // 4, H // 4), interpolation=cv2.INTER_AREA); g = np.zeros_like(q)
    for s in r: g = cv2.add(g, scale(cv2.GaussianBlur(q, (0, 0), s / 4 + .3), 1.5))
    return cv2.add(cv2.add(f, scale(l, k)), scale(cv2.resize(g, (W, H)), k))
def bloom(f, th=185, k=.55):
    q = cv2.resize(f, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    return cv2.add(f, cv2.resize(scale(cv2.GaussianBlur(cv2.subtract(q, (th, th, th, 0)), (0, 0), 7), k * 3), (W, H)))
def zblur(f, k, cx=W / 2, cy=H / 2, n=5):
    if k < .004: return f
    o = f.astype(np.float32)
    for i in range(1, n):
        s = 1 + k * i / n; o += cv2.warpAffine(f, np.float32([[s, 0, cx * (1 - s)], [0, s, cy * (1 - s)]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    return (o / n).astype(np.uint8)
def mblur(f, n, ang=0):
    n = int(n)
    if n < 3: return f
    k = np.zeros((n, n), np.float32); c = n // 2; v = (math.cos(math.radians(ang)) * c, math.sin(math.radians(ang)) * c)
    cv2.line(k, (int(c - v[0]), int(c - v[1])), (int(c + v[0]), int(c + v[1])), 1, 1); return cv2.filter2D(f, -1, k / k.sum())
def ca(f, d):
    d = int(round(d))
    if d == 0: return f
    b, g, r = cv2.split(f); M = lambda s: np.float32([[1, 0, s], [0, 1, 0]])
    return cv2.merge([cv2.warpAffine(b, M(d), (W, H), borderMode=cv2.BORDER_REFLECT), g, cv2.warpAffine(r, M(-d), (W, H), borderMode=cv2.BORDER_REFLECT)])
@lru_cache(4)
def vig(k):
    x, y = grid(H, W); d = np.sqrt(((x - W / 2) / (W * .62)) ** 2 + ((y - H / 2) / (H * .66)) ** 2); return cv2.merge([np.clip(1.12 - k * d ** 2.2, .1, 1).astype(np.float32)] * 3)
@lru_cache(8)
def noise(i): return np.clip(R(i, 99).normal(128, 7, (H, W, 1)).repeat(3, 2), 0, 255).astype(np.uint8)
def finish(f, t, v=.55, grain=True):
    f = cv2.multiply(f, vig(v), dtype=cv2.CV_8U)
    return cv2.addWeighted(f, 1, noise(two(t) % 8), .55, -.55 * 128) if grain else f

# ---------- petir, tebasan, garis cepat
def boltpts(p0, p1, seed, d=.18, n=6):
    r = R(seed, 3); p = [np.float32(p0), np.float32(p1)]; L = np.linalg.norm(p[1] - p[0]) * d
    for _ in range(n):
        q = []
        for a, b in zip(p, p[1:]):
            v = b - a; nn = np.float32([-v[1], v[0]]) / (np.linalg.norm(v) + 1e-6); q += [a, (a + b) / 2 + nn * r.normal(0, L)]
        p = q + [p[-1]]; L *= .52
    return np.int32(p)
def bolts(f, segs, seed, col=PUR, wd=3, k=1., d=.16, fork=2):
    l = np.zeros((H, W, 3), np.uint8)
    for i, (a, b) in enumerate(segs):
        p = boltpts(a, b, seed + i * 13.7, d); cv2.polylines(l, [p], False, col, wd + 3, cv2.LINE_AA); cv2.polylines(l, [p], False, PURW if col == PUR else REDW, wd, cv2.LINE_AA)
        r = R(seed, i, 5)
        for j in range(fork):
            s = p[r.integers(8, len(p) - 8)]; v = np.float32(b) - np.float32(a); an = math.atan2(v[1], v[0]) + r.uniform(-.9, .9); L = np.linalg.norm(v) * r.uniform(.15, .4)
            cv2.polylines(l, [boltpts(s, (s[0] + math.cos(an) * L, s[1] + math.sin(an) * L), seed + i + j + .5, d, 5)], False, col, max(1, wd - 1), cv2.LINE_AA)
    return glowadd(f, l, k)
def aura(f, t, cx, cy, r0, r1, n=6, col=PUR, wd=2, k=1.):
    s = two(t); r = R(s, 17); seg = []
    for _ in range(n):
        a = r.uniform(0, 2 * math.pi); q = r.uniform(.6, 1); seg.append(((cx + math.cos(a) * r0, cy + math.sin(a) * r0), (cx + math.cos(a + r.uniform(-.5, .5)) * r1 * q, cy + math.sin(a) * r1 * q)))
    return bolts(f, seg, s, col, wd, k, .2, 1)
def blade(l, a, b, w, col, core=(255, 255, 255), bend=0.):
    a, b = np.float32(a), np.float32(b); v = b - a; n = np.float32([-v[1], v[0]]) / (np.linalg.norm(v) + 1e-6); u = np.linspace(0, 1, 24)[:, None]
    c = a + v * u + n * (np.sin(u * math.pi) * bend); wd = np.sin(u * math.pi) ** .7
    for ww, cc in ((w, col), (w * .42, core)):
        cv2.fillPoly(l, [np.int32(np.concatenate([c + n * wd * ww, (c - n * wd * ww)[::-1]]))], cc, cv2.LINE_AA)
def slashes(f, t, lst, col=RED, life=.22):
    """lst: (t0, x0,y0,x1,y1, lebar, bend)"""
    l = np.zeros((H, W, 3), np.uint8); hit = False
    for t0, x0, y0, x1, y1, w, bd in lst:
        u = (t - t0) / life
        if 0 <= u < 1:
            hit = True; g = eo(u * 2.6); fd = 1 - ei(u, 2); s = ei(cl(u * 1.4 - .4), 2)
            blade(l, (lerp(x0, x1, s), lerp(y0, y1, s)), (lerp(x0, x1, g), lerp(y0, y1, g)), w * fd, col, bend=bd)
    return glowadd(f, l) if hit else f
@lru_cache(24)
def _speed(seed, n, r0, cx, cy, wd):
    l = np.zeros((H, W), np.uint8); r = R(seed, 21)
    for _ in range(n):
        a = r.uniform(0, 2 * math.pi); q = r0 * r.uniform(.8, 1.6); w = r.uniform(.3, 1) * wd; c, s = math.cos(a), math.sin(a)
        p = [(cx + c * q * W / 2, cy + s * q * H / 2), (cx + c * 1100 - s * w * 9, cy + s * 1100 + c * w * 9), (cx + c * 1100 + s * w * 9, cy + s * 1100 - c * w * 9)]
        cv2.fillPoly(l, [np.int32(p)], 255, cv2.LINE_AA)
    return l
def speed(f, t, n=90, r0=.75, col=(255, 255, 255), k=.8, cx=W // 2, cy=H // 2, wd=1.6):
    a = _speed(two(t) % 4, n, r0, cx, cy, wd).astype(np.float32) / 255 * k; return cv2.blendLinear(np.full_like(f, col), f, a, 1 - a)
def rush(f, t, ang=0, n=60, col=(255, 255, 255), k=.7, sp=5200):
    l = np.zeros((H, W, 3), np.uint8); r = R(31); c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang)); D = 1800
    for _ in range(n):
        o = r.uniform(-800, 800); q = (r.uniform(0, D) + t * sp * r.uniform(.6, 1.2)) % D - D / 2; L = r.uniform(150, 520); w = int(r.integers(1, 5))
        x, y = W / 2 + c * q - s * o, H / 2 + s * q + c * o; cv2.line(l, (int(x), int(y)), (int(x + c * L), int(y + s * L)), col, w, cv2.LINE_AA)
    return cv2.add(f, scale(l, k))
def impact(f, mode=0, th=105):
    g = cv2.GaussianBlur(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (0, 0), 1.2); m = (g > th)
    a, b = [((255, 255, 255), (0, 0, 0)), ((0, 0, 0), (255, 255, 255)), ((40, 30, 235), (0, 0, 0)), ((255, 150, 200), (30, 0, 15))][mode]
    o = np.empty_like(f); o[:] = b; o[m] = a; return o

# ---------- partikel
def motes(f, t, n=70, col=(255, 190, 220), sp=(0, -26), sz=(1, 3), seed=1, k=.9, tw=True):
    r = R(seed, 41); l = np.zeros((H, W, 3), np.uint8); p = r.uniform(0, 1, (n, 5))
    for a, b, c, d, e in p:
        q = .4 + c; x = (a * W + sp[0] * t * q + 14 * math.sin(t * 1.3 + d * 9)) % (W + 40) - 20; y = (b * H + sp[1] * t * q) % (H + 40) - 20
        g = (.45 + .55 * math.sin(t * 3 * q + e * 9) ** 2) if tw else 1; cv2.circle(l, (int(x * 8), int(y * 8)), int(lerp(sz[0], sz[1], c) * 8), tuple(int(v * g) for v in col), -1, cv2.LINE_AA, 3)
    return glowadd(f, l, k, (5,))
def debris(f, t, n=40, cx=W / 2, cy=H / 2, v=900, g=0, col=(40, 28, 34), hi=(120, 90, 110), sz=26, seed=2, drag=1.6, r0=30):
    r = R(seed, 43)
    for i in range(n):
        a = r.uniform(0, 2 * math.pi); s = r.uniform(.25, 1); u = v * s * (1 - math.exp(-t * drag)) / drag + r0 * s; x = cx + math.cos(a) * u; y = cy + math.sin(a) * u + g * t * t / 2
        q = sz * r.uniform(.25, 1) * (1 + .5 * t); ro = r.uniform(0, 6) + t * r.uniform(-7, 7); m = int(r.integers(3, 6)); an = np.sort(r.uniform(0, 2 * math.pi, m)); rr = r.uniform(.6, 1, m)
        p = np.stack([x + np.cos(an + ro) * q * rr, y + np.sin(an + ro) * q * rr], 1)
        if -60 < x < W + 60 and -60 < y < H + 60:
            cv2.fillPoly(f, [np.int32(p)], col, cv2.LINE_AA); cv2.polylines(f, [np.int32(p[:2])], False, hi, 2, cv2.LINE_AA)
    return f
def ring(f, t, cx=W / 2, cy=H / 2, sp=1500, amp=46, wd=70, col=(255, 230, 250), k=1., sq=1.):
    rad = sp * t; fade = cl(1.25 - rad / 1300)
    if fade <= 0: return f
    x, y = grid(H, W); dx, dy = x - cx, (y - cy) / sq; d = np.sqrt(dx * dx + dy * dy) + 1e-3; g = np.exp(-((d - rad) / wd) ** 2) * amp * fade
    f = cv2.remap(f, x - dx / d * g, y - dy / d * g, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    l = np.zeros((H, W, 3), np.uint8); cv2.ellipse(l, (int(cx), int(cy)), (int(rad), int(rad * sq)), 0, 0, 360, tuple(int(c * fade) for c in col), max(1, int(16 * fade)), cv2.LINE_AA)
    return glowadd(f, l, k)

# ---------- pecah & belah
@lru_cache(8)
def cells(seed, n, cx, cy):
    r = R(seed, 47); a = r.uniform(0, 2 * math.pi, n); q = r.uniform(0, 1, n) ** 1.5 * 900 + 12
    p = np.stack([cx + np.cos(a) * q, cy + np.sin(a) * q], 1); p = p[(p[:, 0] > 1) & (p[:, 0] < W - 1) & (p[:, 1] > 1) & (p[:, 1] < H - 1)]
    s = cv2.Subdiv2D((-2000, -2000, 6000, 6000)); [s.insert((float(u), float(v))) for u, v in p]; fs, cs = s.getVoronoiFacetList([])
    box = np.float32([(0, 0), (W, 0), (W, H), (0, H)]); o = []
    for k, c in zip(fs, cs):
        q = cv2.intersectConvexConvex(np.float32(k), box)[1]
        if q is not None and len(q) > 2: o.append((q.reshape(-1, 2).astype(np.float32), np.float32(c)))
    return o
def shatter(a, b, t, seed=1, n=70, cx=W / 2, cy=H / 2, v=700, g=500, hold=.12, col=(255, 240, 250)):
    """a pecah lalu b terlihat"""
    if t < hold:
        o = a.copy()
        for p, c in cells(seed, n, cx, cy): cv2.polylines(o, [np.int32(p)], True, col, 2, cv2.LINE_AA)
        return o
    u = t - hold; o = b.copy(); r = R(seed, 53)
    for p, c in cells(seed, n, cx, cy):
        d = c - (cx, cy); L = np.linalg.norm(d) + 1; w = v * r.uniform(.5, 1.3); rot = r.uniform(-160, 160) * u; s = 1 + u * r.uniform(-.2, 1.); dl = u - L / 5200
        if dl <= 0: dl = 0; rot = 0; s = 1
        c2 = c + d / L * w * dl + (0, g * dl * dl); M = cv2.getRotationMatrix2D((float(c[0]), float(c[1])), rot, s); M[:, 2] += c2 - c
        q = np.int32(cv2.transform(p[None], M)[0]); x0, y0 = np.maximum(q.min(0) - 2, 0); x1, y1 = np.minimum(q.max(0) + 2, (W, H))
        if x1 <= x0 or y1 <= y0: continue
        M[:, 2] -= (x0, y0); sz = (int(x1 - x0), int(y1 - y0)); pc = cv2.warpAffine(a, M, sz, borderMode=cv2.BORDER_REFLECT); m = np.zeros((sz[1], sz[0]), np.uint8); cv2.fillPoly(m, [q - (x0, y0)], 255, cv2.LINE_AA)
        cv2.polylines(pc, [q - (x0, y0)], True, col, 2, cv2.LINE_AA); roi = o[y0:y1, x0:x1]; k = m.astype(np.float32) / 255; roi[:] = cv2.blendLinear(pc, roi.copy(), k, 1 - k)
    return o
def cut(f, x, y, ang, off, gap=0, col=RED, under=None):
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang)); X, Y = grid(H, W); d = -(X - x) * s + (Y - y) * c; T = lambda k: cv2.warpAffine(f, np.float32([[1, 0, k * (c * off) - k * s * gap / 2], [0, 1, k * (s * off) + k * c * gap / 2]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    a = np.clip(d - gap / 2, 0, 1); b = np.clip(-d - gap / 2, 0, 1); o = cv2.blendLinear(T(1), T(-1), a, b)
    if under is not None: m = np.clip(1 - a - b, 0, 1); o = cv2.add(o, cv2.blendLinear(under, np.zeros_like(under), m, 1 - m))
    l = np.zeros((H, W, 3), np.uint8)
    for q in ((-1, 1) if gap > 6 else (0,)):
        px, py = x - s * gap / 2 * q, y + c * gap / 2 * q; cv2.line(l, (int(px - c * 2000), int(py - s * 2000)), (int(px + c * 2000), int(py + s * 2000)), col, 7, cv2.LINE_AA); cv2.line(l, (int(px - c * 2000), int(py - s * 2000)), (int(px + c * 2000), int(py + s * 2000)), (255, 255, 255), 3, cv2.LINE_AA)
    return glowadd(o, l)

# ---------- teks
FN = dict(anton='Anton-Regular.ttf', bang='Bangers-Regular.ttf', sub='BarlowCondensed-SemiBoldItalic.ttf', dela='DelaGothicOne-Regular.ttf', brush='YujiBoku-Regular.ttf', reg='ReggaeOne-Regular.ttf')
@lru_cache(256)
def txt(s, font, size, fill=(255, 255, 255), stroke=0, sc=(0, 0, 0), track=0, glow=None):
    F = ImageFont.truetype(S + 'fonts/' + FN[font], size); wd = [F.getlength(c) + track for c in s] if track else [F.getlength(s)]
    p = stroke + 30; w = int(sum(wd)) + p * 2; h = int(size * 1.55) + p * 2; I = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(I); x = p
    for c, q in (zip(s, wd) if track else [(s, 0)]): d.text((x, p), c, font=F, fill=fill[::-1] + (255,), stroke_width=stroke, stroke_fill=sc[::-1] + (255,)); x += q
    if glow:
        g = Image.new('RGBA', (w, h), glow[::-1] + (0,)); g.putalpha(I.getchannel('A').filter(ImageFilter.GaussianBlur(11)).point(lambda v: min(255, int(v * 1.5)))); I = Image.alpha_composite(g, I)
    b = I.getbbox(); I = I.crop(b) if b else I; a = np.array(I); return a[..., 2::-1].copy(), (a[..., 3] / 255.).astype(np.float32)
def put(f, tx, cx, cy, z=1., rot=0., k=1., wipe=1.):
    if k <= 0 or z <= 0: return f
    c, a = tx; h, w = a.shape; M = cv2.getRotationMatrix2D((w / 2, h / 2), rot, z); M[:, 2] += (cx - w / 2, cy - h / 2)
    q = cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_AREA if z < .7 else cv2.INTER_LINEAR) * k
    if wipe < 1: X, _ = grid(H, W); e = cx - w * z / 2 + (w * z + 60) * wipe; q = q * np.clip((e - X) / 60, 0, 1)
    return cv2.blendLinear(cv2.warpAffine(c, M, (W, H), borderMode=cv2.BORDER_REPLICATE), f, q, 1 - q)
def sfxtxt(f, t, s, cx, cy, size=150, rot=-8, col=(60, 50, 255), life=.9, font='bang', sc=(255, 255, 255)):
    if not 0 <= t < life: return f
    z = 1 + 1.6 * (1 - eo(t / .12)) + .12 * t; dx, dy = shake(t, 9 * (1 - t / life), 3); T = txt(s, font, size, col, 12, sc, 4); z *= min(1, 1080 / T[1].shape[1]); return put(f, T, cx + dx, cy + dy, z, rot, 1 - ei(rmp(t, life - .2, life), 2))
def title(f, t, T, big, small=None, kanji=None, col=PUR, y=H * .5):
    """kartu jurus"""
    k = eo(t / .18) * (1 - rmp(t, T - .25, T)); band = np.zeros((H, W), np.float32); hh = 118 * k; band[int(y - hh):int(y + hh)] = .82; f = cv2.blendLinear(np.zeros_like(f), f, band, 1 - band)
    for q in (-1, 1): cv2.line(f, (0, int(y + hh * q)), (W, int(y + hh * q)), col, 3, cv2.LINE_AA)
    if kanji: f = put(f, txt(kanji, 'brush', 190, tuple(int(c * .55) for c in col)), W / 2 - 30 * t, y, 1.1, 0, .75 * k)
    if small: f = put(f, txt(small, 'sub', 40, (235, 235, 235), 0, (0, 0, 0), 9), W / 2 + 26 * t, y - 70, 1, 0, k)
    return put(f, txt(big, 'anton', 104, (255, 255, 255), 0, (0, 0, 0), 5, col), W / 2 - 14 * t, y + (18 if small else 4), 1 + .7 * (1 - eo(t / .16)), 0, k)
def card(f, t, T, name, sub, kanji, col, side=0):
    k = eo(t / .35) * (1 - rmp(t, T - .35, T)); x = 330 if side == 0 else W - 330; o = (1 - k) * (-500 if side == 0 else 500); f = put(f, txt(kanji, 'brush', 210, col), x + o * 1.4, 470, 1, 0, .55 * k)
    f = put(f, txt(name, 'anton', 108, (255, 255, 255), 0, (0, 0, 0), 4, col), x + o, 500, 1, 0, k); X = int(x - 210 + o); cv2.rectangle(f, (X, 566), (X + int(420 * k), 571), col, -1); return put(f, txt(sub, 'sub', 36, (240, 240, 240), 2, (0, 0, 0), 5), x + o * .6, 598, 1, 0, k)
def subtitle(f, s, col, k=1.):
    F = ImageFont.truetype(S + 'fonts/' + FN['sub'], 40); ln = ['']
    for w in s.split():
        if F.getlength(ln[-1] + ' ' + w) > 980: ln.append(w)
        else: ln[-1] = (ln[-1] + ' ' + w).strip()
    for i, q in enumerate(ln): f = put(f, txt(q, 'sub', 40, col, 4, (12, 6, 10)), W / 2, H - 46 - 46 * (len(ln) - 1 - i), 1, 0, k)
    return f
