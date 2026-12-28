from rig import *
from fx import _speed
import subprocess
from timeline import TL, ST, TOTAL
PURP, CRIM, GOLD, LAV, LRED = (255, 120, 190), (50, 40, 255), (140, 215, 255), (255, 228, 246), (185, 190, 255)
INFO = {n: (d, v) for n, d, v, _ in TL}
@lru_cache(None)
def venv(f):
    p = S + 'audio/' + f; p += '.mp3' if os.path.exists(p + '.mp3') else '.wav'
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', '12000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32); n = len(x) // 1000
    e = np.sqrt((x[:n * 1000].reshape(n, 1000) ** 2).mean(1)); return np.clip(e / (np.percentile(e, 92) + 1e-6), 0, 1.15), n / 12
def talk(n, t, i=0):
    t0, f, _, _ = INFO[n][1][i]; e, L = venv(f); k = int((t - t0) * 12); return float(e[k]) ** .8 if 0 <= k < len(e) else 0.
def subs(f, n, t):
    for t0, a, s, w in INFO[n][1]:
        if s and t0 - .05 <= t < t0 + venv(a)[1] + .35: f = subtitle(f, s, dict(G=LAV, S=LRED, M=GOLD)[w])
    return f
def bgc(n, t=0., z=1.08, fx=.5, fy=.5, blur=0., k=1., mul=None, dx=0, dy=0, rot=0.):
    f = cam(im(n), fx, fy, z, rot, dx, dy)
    if blur: q = cv2.resize(f, (W // 4, H // 4), interpolation=cv2.INTER_AREA); f = cv2.resize(cv2.GaussianBlur(q, (0, 0), blur / 4), (W, H), interpolation=cv2.INTER_CUBIC)
    if mul: f = tint(f, mul)
    return f if k == 1 else scale(f, k)
def par(n, t, T, z=(1.02, 1.12), fx=(.5, .5), fy=(.5, .5), k=.05, sw=3., rot=(0, 0), dx=0., dy=0., e=None, bk=1.):
    """gambar tunggal jadi 2.5D: latar dan karakter bergerak beda kecepatan + kain bergoyang"""
    u = (e or ss)(t / T); Z, X, Y, Ro = (lerp(*q, u) for q in (z, fx, fy, rot))
    if not os.path.exists(S + f'mask/{n}.png'): return cam(im(n), X, Y, Z, Ro, dx, dy)
    b, f, m = layers(n); h, w = f.shape[:2]; q = two(t) / 12.
    if sw: f, m = warp(f, [sway(h, w, q, 1., sw, 1.6, 7.), (blob(h, w, .5, .4, .5, .4, 1.), 0, 3 * math.sin(q * 2.2))], m)
    o = cam(b, X, Y, Z * (1 - k * .4 * u), Ro, dx * .6, dy * .6); M = mat(f.shape, X, Y, Z * (1 + k * u), Ro, dx, dy)
    if bk != 1: o = scale(o, bk)
    return over(o, cv2.warpAffine(f, M, (W, H), borderMode=cv2.BORDER_REFLECT), cv2.warpAffine(m, M, (W, H), borderMode=cv2.BORDER_REFLECT))
def spot(n, nx, ny, t, T, z=(1.02, 1.12), fx=(.5, .5), fy=(.5, .5), k=.05, e=None, dx=0., dy=0.):
    """posisi layar dari titik ternormalisasi pada karakter di par()"""
    u = (e or ss)(t / T); h, w = im(n).shape[:2]; p = mat((h, w), lerp(*fx, u), lerp(*fy, u), lerp(*z, u) * (1 + k * u), 0, dx, dy) @ np.float32([nx * w, ny * h, 1]); return int(p[0]), int(p[1])
def whip(f, t, d=.16, n=70, ang=0): return mblur(f, n * (1 - t / d), ang) if t < d else f
def flash(f, t, t0, d=.25, col=(255, 255, 255), k=1.): return mixc(f, col, k * (1 - (t - t0) / d)) if t0 <= t < t0 + d else f
def fade(f, t, T, a=.4, b=.4): return scale(f, ss(t / a if a else 1) * (ss((T - t) / b) if b else 1))
def fog(f, t, k=.5, col=(120, 100, 110), sp=40, seed=5):
    a = _fog(seed); x = int(t * sp) % W; q = np.roll(a, x, 1); return cv2.blendLinear(np.full_like(f, col), f, q * k, 1 - q * k)
@lru_cache(4)
def _fog(seed):
    r = R(seed, 61); o = np.zeros((H, W), np.float32)
    for g, a in ((4, 1.), (8, .6), (16, .35), (32, .18)): n = r.uniform(0, 1, (g, g)).astype(np.float32); n = np.pad(n, 2, mode='wrap'); o += a * cv2.resize(n, (W + 4 * W // g, H + 4 * H // g), interpolation=cv2.INTER_CUBIC)[2 * H // g:2 * H // g + H, 2 * W // g:2 * W // g + W]
    o = (o - o.min()) / (o.max() - o.min()); return ss_arr(o * np.linspace(.45, 1.15, H, dtype=np.float32)[:, None])
def ss_arr(x): x = np.clip((x - .25) / .6, 0, 1); return (x * x * (3 - 2 * x)).astype(np.float32)
def rays(f, t, cx, cy, col=(255, 190, 235), k=.5, n=26): a = _speed(two(t) // 3 % 3 + 50, n, .02, int(cx), int(cy), 5.).astype(np.float32) / 255; a = cv2.resize(cv2.GaussianBlur(cv2.resize(a, (W // 4, H // 4)), (0, 0), 3), (W, H)) * k; return cv2.add(f, (np.float32(col) * a[..., None]).astype(np.uint8))
def cracks(f, t, lst, col=(255, 210, 235)):
    l = np.zeros((H, W, 3), np.uint8)
    for t0, x0, y0, x1, y1, sd, w in lst:
        if t < t0: continue
        p = boltpts((x0, y0), (x1, y1), sd, .11, 7); m = max(2, int(len(p) * eo((t - t0) / .35))); cv2.polylines(l, [p[:m]], False, col, w, cv2.LINE_AA); r = R(sd, 9)
        for j in range(7):
            i = int(r.integers(4, len(p) - 4)); 
            if i < m: a = math.atan2(y1 - y0, x1 - x0) + r.choice([-1, 1]) * r.uniform(.4, 1.2); L = r.uniform(60, 240); q = boltpts(p[i], p[i] + np.float32([math.cos(a), math.sin(a)]) * L, sd + j + .3, .13, 5); cv2.polylines(l, [q[:max(2, int(len(q) * eo((t - t0 - .1) / .4)))]], False, col, max(1, w - 2), cv2.LINE_AA)
    return glowadd(f, l)
def swirl(f, k, z=1., cx=W / 2, cy=H / 2):
    x, y = grid(H, W); dx, dy = x - cx, y - cy; d = np.sqrt(dx * dx + dy * dy); a = k * np.exp(-d / 330); c, s = np.cos(a) / z, np.sin(a) / z; return cv2.remap(f, cx + dx * c - dy * s, cy + dx * s + dy * c, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
def kat(l, cx, cy, L, ang, col=CRIM, w=.03, k=1.):
    """katana bercahaya; ang = arah bilah"""
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang)); P = lambda u, v: (cx + c * u * L - s * v * L, cy + s * u * L + c * v * L); q = np.linspace(0, 1, 16); b = lambda u: -.05 * u ** 2
    up = [P(u - .3, b(u) - w * (1 - .35 * u) * (1 if u < .93 else (1 - u) / .07)) for u in q]; lo = [P(u - .3, b(u) + w * (1 - .35 * u) * (1 if u < .985 else 0)) for u in q]
    I = lambda p: np.int32(np.float32(p) * 16); cv2.fillPoly(l, [I(up + lo[::-1])], tuple(int(v * k) for v in (225, 222, 250)), cv2.LINE_AA, 4); cv2.fillPoly(l, [I([P(u - .3, b(u) + w * .1) for u in q] + lo[::-1])], tuple(int(v * k) for v in col), cv2.LINE_AA, 4)
    cv2.polylines(l, [I(lo)], False, tuple(int(v * k) for v in col), 3, cv2.LINE_AA, 4); cv2.fillPoly(l, [I([P(-.32, -.06), P(-.29, -.06), P(-.29, .06), P(-.32, .06)])], tuple(int(v * k) for v in (60, 150, 200)), cv2.LINE_AA, 4)
    cv2.fillPoly(l, [I([P(-.32, -.024), P(-.32, .024), P(-.62, .03), P(-.62, -.018)])], tuple(int(v * k) for v in (45, 25, 110)), cv2.LINE_AA, 4)
    for i in range(6): cv2.line(l, tuple(np.int32(P(-.34 - i * .045, -.024))), tuple(np.int32(P(-.37 - i * .045, .026))), tuple(int(v * k) for v in (70, 170, 215)), 2, cv2.LINE_AA)
    return l
BLK = np.zeros((H, W, 3), np.uint8)
def closeS(n, t, T, who, z, fx, fy, rot=0., bg='redvoid', e=1., z1=1.07, sh=5., lit=None, tk=None):
    a = talk(n, t) if tk is None else tk; k = [0, 0, 0]; k[who] = a; dx, dy = shake(t, sh * a, who); u = eo(t / T, 2); b = bgc(bg, t, 1.35 + .1 * u, fx, .45, blur=9, k=.72)
    f = sfigh_on(motes(b, t, 40, (60, 60, 255), (30, -60), (1, 4)), t, fx, fy, z * lerp(1, z1, u), rot, dx, dy, talk=k, eyes=e); f = whip(f, t); return f
# =============================================================== SCENE 0
def prolog(t, T):
    f = scale(bgc('blackvoid', t, 1.2 - .1 * t / T), .55 * ss(t / 2.5)); f = motes(f, t, 90, (255, 215, 235), (0, -8), (.6, 2), 3)
    k = ss((t - 1.2) / .9) * ss((6.3 - t) / .7); f = put(f, txt('UNIVERSAL VOID', 'anton', 92, (255, 255, 255), 0, (0, 0, 0), 22 , PURP), W / 2, 330, 1 + .02 * t, 0, k); f = put(f, txt('Wilayah di antara seluruh dimensi', 'sub', 40, (225, 215, 225), 0, (0, 0, 0), 5), W / 2, 420, 1, 0, ss((t - 2.6) / .9) * ss((6.3 - t) / .7)); return finish(f, t)
def title_(t, T):
    if t < .35: return BLK.copy()
    u = t - .35; dx, dy = shake(t, 16 * max(0, 1 - u * 2.2) + 12 * max(0, 1 - abs(t - 2.3) * 4) + 12 * max(0, 1 - abs(t - 3.2) * 4))
    a = gar(bgc('explosion', t, 1.2, blur=5, k=.55), t, .235, 1.0 + .05 * u, .5, 0, -345 + dx + 14 * u, -150 + dy); b = sfigh_on(bgc('redvoid', t, 1.3, blur=4, k=.6), t, .5, .33, 1.12 + .05 * u, 0, 330 + dx - 14 * u, 10 + dy, talk=(.4 + .3 * math.sin(u * 9), .3, .5))
    X, Y = grid(H, W); m = np.clip((X - (W / 2 + 120 - (Y / H) * 240)) / 2, 0, 1); f = scale(cv2.blendLinear(b, a, m, 1 - m), .8); f = cv2.multiply(f, np.repeat(np.clip(1.25 - np.linspace(0, 1, H) * 1.0, .3, 1).astype(np.float32)[:, None], W, 1)[..., None].repeat(3, 2), dtype=cv2.CV_8U); l = BLK.copy(); cv2.line(l, (W // 2 + 120, 0), (W // 2 - 120, H), (255, 240, 250), 6, cv2.LINE_AA); f = glowadd(f, l); f = bolts(f, [((W / 2 + 120, -10), (W / 2 - 120, H + 10))], two(t), PURP, 3, .8, .06, 4)
    f = put(f, txt('DAHYAST', 'anton', 230, (255, 255, 255), 0, (0, 0, 0), 12, PURP), W / 2 + dx, 415 + dy, 1 + 2.2 * (1 - eo(u / .14)), 0, eo(u / .1))
    if t > 2.2: v = t - 2.2; f = put(f, txt('UNIVERSAL DESTRUCTION', 'anton', 78, (120, 130, 255), 0, (0, 0, 0), 14, (30, 20, 180)), W / 2 - dx, 575, 1 + 1.4 * (1 - eo(v / .14)), 0, eo(v / .1)); f = slashes(f, v, [(0, -50, 595, W + 50, 555, 26, 30)], life=.3)
    if t > 3.1: v = t - 3.1; f = put(f, txt('GARRON TI  VS  SFIGH', 'dela', 46, (255, 255, 255), 6, (20, 6, 20), 3), W / 2, 660, 1 + 1.2 * (1 - eo(v / .14)), 0, eo(v / .1))
    f = flash(flash(flash(f, t, .35, .3), t, 2.2, .2), t, 3.1, .15); f = speed(f, t, 60, .9, k=.35 * max(0, 1 - u * 1.5)) if u < .66 else f; return finish(scale(f, ss((T - t) / .35)), t)
# =============================================================== SCENE 1
def cosmos(t, T):
    cr = [(.8, 100, -20, 760, 420, 3, 5), (2.6, 1300, 60, 560, 470, 8, 5), (4.4, 640, -20, 660, 740, 12, 8)]; amp = sum(16 * max(0, 1 - (t - c[0]) * 2.2) for c in cr if t >= c[0]); dx, dy = shake(t, 2 + amp)
    f = cam(im('cosmos'), lerp(.42, .55, t / T), lerp(.4, .5, t / T), lerp(1.32, 1.1, ss(t / T)), 0, dx, dy); f = cracks(f, t, cr)
    for c in cr: f = flash(f, t, c[0], .22, (255, 225, 245), .7)
    f = debris(f, max(0, t - 4.4), 26, 650, 360, 520, col=(60, 30, 50), hi=(200, 130, 190), seed=4) if t > 4.4 else f; f = motes(f, t, 60, sp=(8, -18)); k = ss((t - 1) / .5) * ss((5.6 - t) / .5)
    f = put(f, txt('SCENE 1', 'sub', 34, (230, 220, 235), 3, (0, 0, 0), 8), 168, 588, 1, 0, k); f = put(f, txt('AKHIR SEBUAH UNIVERSAL', 'anton', 58, (255, 255, 255), 4, (20, 8, 20), 3, PURP), 372, 640, 1, 0, k); return finish(bloom(fade(f, t, T, .8, 0)), t)
def galaxy(t, T):
    s = ei((t - 1.) / 3.4, 2); f = cam(im('galaxy'), lerp(.5, .3, s), lerp(.5, .66, s), 1.05 + .1 * t / T + 1.3 * s); f = swirl(f, 3.4 * s + .12 * t, 1); f = zblur(f, .16 * s)
    if t > 4.4: u = t - 4.4; f = ring(mixc(f, (255, 250, 255), max(0, 1 - u * 2.2)), u, sp=1400, k=.9); f = scale(f, ss((T - t) / .5))
    else: f = scale(f, 1 - .55 * ss((t - 3.9) / .5))
    return finish(bloom(motes(f, t, 40, (190, 215, 255), (-40, 20)), 170), t)
def starsout(t, T):
    f = scale(bgc('blackvoid', t, 1.1), .3 * ss((2.4 - t) / 2)); l = BLK.copy(); r = R(77); death = np.concatenate([[.2, .8, 1.3, 1.7, 2.1], r.uniform(.2, 2.5, 120)])
    for i, d in enumerate(death):
        x, y = r.uniform(40, W - 40), r.uniform(30, H - 30); big = i < 5; u = t - d
        if u > .28: continue
        s = (5 if big else r.uniform(1, 2.6)) * (1 + (3 * math.sin(math.pi * u / .28) if u > 0 else .25 * math.sin(t * 6 + i))); c = (255, 235, 245) if i % 3 else (200, 220, 255); cv2.circle(l, (int(x), int(y)), max(1, int(s * .6)), c, -1, cv2.LINE_AA)
        if big or u > 0: cv2.line(l, (int(x - s * 5), int(y)), (int(x + s * 5), int(y)), c, 1, cv2.LINE_AA); cv2.line(l, (int(x), int(y - s * 5)), (int(x), int(y + s * 5)), c, 1, cv2.LINE_AA)
    return finish(glowadd(f, l), t)
def g_back(t, T): f = par('g_back', t, T, (1.35, 1.03), fy=(.55, .5), k=-.03, sw=2.2); f = motes(f, t, 80, (255, 205, 235), (-26, -14)); return finish(bloom(fade(f, t, T, .7, .0)), t)
def gu_intro(t, T):
    u = ss(t / 4.2); b = bgc('cosmos', t, 1.35, lerp(.4, .5, u), .35, blur=5, k=.72); f = gar(b, t, lerp(.66, .27, u), lerp(1.75, 1.18, u), .5); y = lerp(150, 700, u)
    f = aura(f, t, W / 2, y, 90, 430, 5, wd=2, k=.8) if (1.2 < t < 1.75 or 3. < t < 3.5) else f; return finish(bloom(motes(f, t, 50, (255, 170, 215), (10, -70), (1, 3.5)), 190), t)
def face1(t, T): b = bgc('cosmos', t, 1.6, .6, .3, blur=12, k=.7); f = gar(b, t, .262, 2.3 + .22 * ss(t / T), .5, -2, 60, 0, talk('face1', t)); return finish(bloom(motes(f, t, 40, (255, 180, 220), (20, -40)), 200), t)
def gate(t, T):
    if t < .3: return BLK.copy()
    u = t - .3; dx, dy = shake(t, 26 * math.exp(-u * 2.4) + 5); f = cam(im('gate'), .5, lerp(.36, .44, ss(u / 5)), 1.75 - .62 * eo(u / 5.5, 2), 0, dx, dy)
    op = ei((t - 1.2) / 2.1, 2) if t > 1.2 else 0; l = W / 2 * op
    if op < 1:
        d = tint(cam(im('gate'), .2, .8, 2.4), (.3, .22, .5)); X, _ = grid(H, W); g = np.clip((np.abs(X - W / 2) - l) / 3, 0, 1).astype(np.float32); c = BLK.copy(); w = max(3, int(l * .25)); cv2.rectangle(c, (int(W / 2 - l - w), 0), (int(W / 2 - l), H), CRIM, -1); cv2.rectangle(c, (int(W / 2 + l), 0), (int(W / 2 + l + w), H), CRIM, -1); f = cv2.blendLinear(d, f, g, 1 - g); f = glowadd(f, c, .8 * (1 - op) if t > 1.0 else .25)
    f = rays(f, t, W / 2, H * .42, (70, 60, 255), .55 * ss((t - 2) / 1.5)); f = flash(f, t, .3, .35); f = bolts(f, [((R(two(t)).uniform(0, W), -10), (W / 2, 300))], two(t), CRIM, 3) if (4.2 < t < 4.6 or .35 < t < .6 or R(two(t), 2).uniform() > .86) else f
    f = sfxtxt(f, u, 'BOOOOOOOM!!!', W / 2, 250, 190, -7, life=1.05); f = motes(debris(f, u, 34, 640, 330, 1100, col=(20, 10, 22), hi=(70, 60, 200), seed=6), t, 70, (60, 70, 255), (0, -90), (1, 4)); return finish(bloom(ca(f, 9 * math.exp(-u * 3))), t)
def eyes(t, T):
    op = [eo((t - q) / .3) for q in (.6, 1.6, 2.6)]; op = [o if o > 0 else 0 for o in op]; k = ei((t - 3.) / 1.5, 2); f = sfigh_on(scale(bgc('gate', t, 1.4, blur=6), .16 + .1 * k), t, .5, .5, .93 + .05 * t / T, 0, 0, 20, sil=1 - .12 * k, silc=(8, 2, 8), eyes=0); f = fog(f, t, .32, (20, 12, 34)); dx, dy = shake(t, 5 * k)
    e = eyes_only(t, op, .5, .5, .93 + .05 * t / T, .85 + .15 * math.sin(t * 9)); return finish(cv2.add(f, cv2.warpAffine(e, np.float32([[1, 0, dx], [0, 1, dy + 20]]), (W, H))), t)
def reveal(t, T):
    a = cl((t - .25) / .3) * ss((2.6 - t) / .5); dx, dy = shake(t, 24 * a + 3); b = cam(im('redvoid'), .5, .4, 1.5 - .3 * eo(t / T, 2), 0, dx * .5, dy * .5); b = rays(b, t, W / 2, 300, (90, 90, 255), .5); r = eo(t / .7)
    f = sfigh_on(b, t, .5, .5, lerp(1.5, .98, eo(t / 1.2)) + .05 * t / T, 0, dx, lerp(620, 34, r) + dy, talk=(a * 1.1, a, a * 1.1), laugh=.35 * a); f = zblur(f, .1 * math.exp(-t * 2.2) + .012 * a, W / 2, 330); f = speed(f, t, 80, .82, (120, 120, 255), .5 * a); f = debris(f, t, 40, 640, 720, 1300, 300, (30, 14, 26), (60, 60, 190), 34, 8)
    f = flash(motes(f, t, 80, (70, 90, 255), (0, -120), (1, 4.5)), t, 0, .3, (200, 200, 255)); f = card(f, t - 2.5, 4.0, 'SFIGH', 'RAJA SAMURAI DIMENSI', '次元王', CRIM) if t > 2.5 else sfxtxt(f, t - .3, 'GRRAAAAAAA!!', 760, 600, 130, -5, life=1.9); return finish(bloom(ca(f, 7 * a)), t)
def h1(t, T): return finish(subs(closeS('h1', t, T, 0, 2.05, .165, .56, 3), 'h1', t), t)
def h2(t, T): return finish(subs(closeS('h2', t, T, 1, 2.55, .5, .235, 0), 'h2', t), t)
def h3(t, T):
    f = closeS('h3', t, T, 2, 2.0, .855, .33, -4, sh=16, z1=1.22); f = speed(f, t, 90, .8, (110, 110, 255), .6 * cl(t / .4)); f = sfxtxt(f, t - .42, 'MATI!!', 330, 520, 230, -10, life=1.7); return finish(ca(f, 6 * talk('h3', t)), t)
def bars(f, k):
    h = int(H / 2 * (1 - k)); f = f.copy(); f[:h] = 0; f[H - h:] = 0; return f
def g_eyes(t, T): f = par('g_eyes', t, T, (1.15, 1.28), k=.02, sw=2); f = bars(f, .56 * eo(t / .5) if t < 1.4 else lerp(.56, 1, eo((t - 1.4) / .4))); f = card(f, t - 1.5, 2.5, 'GARRON TI', 'PENGHANCUR UNIVERSAL', '破壊者', PURP) if t > 1.5 else f; f = flash(f, t, 1.45, .15, (255, 220, 245), .6); return finish(bloom(f, 190), t)
def face2(t, T): b = bgc('gate', t, 1.5, .5, .35, blur=13, k=.6); return finish(bloom(gar(b, t, .264, 2.6 + .16 * ss(t / T), .5, 3, -40, 0, talk('face2', t)), 205), t)
# =============================================================== SCENE 2
def boss(b, t, z=.92, dx=0., dy=150., blades=(), col=CRIM, rot=0., **k):
    """SFIGH asli + katana bercahaya di belakangnya; blades: (cx, cy, panjang, sudut)"""
    if blades:
        l = BLK.copy()
        for q in blades: kat(l, q[0] + dx, q[1] + dy * .4, q[2], q[3], col, .024)
        b = glowadd(b, l, 1, (5, 24))
    return sfigh_on(b, t, .5, .5, z, rot, dx, dy, **k)
def fan(u): return [(640 + (i - 1) * 190 * eo(cl(u * 2.6 - i * .35)), 470 - 60 * eo(cl(u * 2.6 - i * .35)), 640 * eo(cl(u * 2.6 - i * .35)), -90 + (i - 1) * 27) for i in range(3) if u * 2.6 > i * .35]
def giant(t, lift=0.): return [(470, 210 - 30 * lift, 1250, -13 - 20 * lift)]
def katana(t, T):
    if t < 1.15:
        i = int(cl((t - .1) / .4, 0, 2)); u = t - .1 - i * .4; f = scale(cam(im('katana'), (.3, .7, .5)[i], (.4, .5, .6)[i], (1.9, 1.7, 1.3)[i] + .3 * u, (12, -14, 3)[i]), .85); f = slashes(f, u, [(0, *((0, 600, 1280, 100), (1280, 640, 0, 60), (640, 760, 660, -40))[i], 30, 40)], life=.35); return finish(bloom(whip(f, max(0, u), .1, 50, (25, 150, 90)[i])), t)
    u = t - 1.15; a = talk('katana', t); dx, dy = shake(t, 7 * a + 3); b = rays(bgc('s_katana', t, 1.3 - .06 * u, blur=3, k=.62, mul=(.8, .8, 1.15)), t, W / 2, 330, (70, 60, 255), .4); f = boss(b, t, .9 + .02 * u, dx, 150 + dy, fan(u), talk=(a, a, a)); f = speed(f, t, 70, .85, (120, 120, 255), .35)
    return finish(bloom(motes(flash(f, u, 0, .2, (190, 190, 255)), t, 70, (60, 80, 255), (0, -110), (1, 4))), t)
def t_exec(t, T): f = boss(bgc('s_katana', t, 1.2, blur=3, k=.6), t, 1.0 + .06 * t, 0, 150, fan(2)); f = speed(f, t, 80, .7, (90, 90, 255), .6); f = title(scale(f, .75), t, T, 'DIMENSIONAL EXECUTION', 'JURUS RAJA SAMURAI', '次元処刑', CRIM); return finish(flash(bloom(f), t, 0, .2), t)
def _sl(seed, n, t0, t1, big=True):
    r = R(seed, 71); o = []
    for i in range(n): a = r.uniform(0, math.pi); x, y = r.uniform(300, 980), r.uniform(160, 560); L = r.uniform(700, 1100) if big else r.uniform(200, 620); o.append((lerp(t0, t1, i / max(1, n)), x - math.cos(a) * L, y - math.sin(a) * L, x + math.cos(a) * L, y + math.sin(a) * L, r.uniform(14, 30) if big else r.uniform(5, 14), r.uniform(-90, 90)))
    return o
SL1 = [(.05, -40, 640, 1320, 60, 34, 90), (.35, 1320, 560, -40, 200, 24, -60), (.95, 200, -40, 1100, 760, 36, -90), (1.2, 1200, -40, 150, 760, 24, 60), (1.85, -40, 330, 1320, 400, 40, 120), (2.1, 700, 760, 560, -40, 28, 60)]
def slashes_(t, T):
    if t < 2.4:
        k = [q for q in (.05, .95, 1.85) if t >= q]; u = t - k[-1] if k else 1; dx, dy = shake(t, 20 * max(0, 1 - u * 3)); b = bgc('gate', t, 1.3, blur=4, k=.6); f = gar(b, t, .3, 1.12 + .05 * t, .5, 0, dx, dy)
        if 0 <= u < .085: f = impact(f, 2 if int(u * 24) == 0 else 1, 75)
        f = slashes(f, t, SL1, life=.42)
        for i, q in enumerate((.05, .95, 1.85)): f = sfxtxt(f, t - q, 'SLASH!', (300, 990, 420)[i], (200, 300, 560)[i], 165, (-12, 10, -6)[i], life=.72)
    else:
        u = t - 2.4; dx, dy = shake(t, 9); f = cam(scale(im('g_back'), .7), .5, .55, 1.25 - .1 * u, 0, dx, dy); f = slashes(f, u, _sl(5, 90, 0, 1.75, False) + _sl(6, 8, 0, 1.7), life=.3); f = mixc(f, (60, 50, 200), .18)
    return finish(bloom(f), t)
def split(t, T):
    f = par('g_back', t, T, (1.12, 1.2), k=0, sw=0); w = cam(im('redvoid'), .5, .5, 1.1); dx, dy = shake(t, 5 + 12 * max(0, 1 - abs(t - .15) * 4) + 12 * max(0, 1 - abs(t - .95) * 4))
    if t > .1: f = cut(f, 640, 380, -24, 46 * eo((t - .1) / .7), 26 * eo((t - .1) / .9), CRIM, w)
    if t > .9: f = cut(f, 600, 340, 38, -40 * eo((t - .9) / .7), 20 * eo((t - .9) / .9), CRIM, w)
    if t > 1.4: f = cut(f, 700, 330, 82, 34 * eo((t - 1.4) / .6), 16 * eo((t - 1.4) / .8), CRIM, w)
    if t > 2.1: f = shatter(f, np.full_like(f, (150, 135, 145)), t - 2.1, 9, 80, v=900, col=(230, 230, 255)); f = mixc(f, (150, 135, 145), ei((t - 2.5) / 1.1, 2))
    return finish(cv2.warpAffine(f, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT), t)
def unhurt(t, T):
    k = ss((t - .5) / 3.2); b = bgc('redvoid', t, 1.25, .5, .5, blur=8, k=.8, mul=(.9, .75, .7)); f = gar(b, t, .33, 1.0 + .16 * ss(t / T), .5, sil=.94 * (1 - ss((t - 1.6) / 1.9)), silc=(52, 40, 50), wind=.7); d = (150, 135, 145)
    f = mixc(f, d, .92 * (1 - k)); f = fog(f, t, .95 * (1 - .75 * k), d, 60); f = fog(f, t + 9, .5 * (1 - .6 * k), (175, 160, 170), -35, 8); return finish(motes(f, t, 60, (170, 160, 230), (30, -20)), t)
def h2b(t, T): a = talk('h2b', t); return finish(subs(closeS('h2b', t, T, 1, 2.85, .5, .22, 2, e=1 + .5 * math.sin(t * 22) * (t < 1.4), z1=1.1, sh=3), 'h2b', t), t)
def face3(t, T): b = bgc('redvoid', t, 1.6, .3, .4, blur=13, k=.6, mul=(1.1, .7, .7)); return finish(bloom(gar(b, t, .262, 2.2 + .12 * ss(t / T), .5, 5, 150, 10, talk('face3', t)), 205), t)
def finger(t, T):
    FP = spot('g_finger', .79, .195, t, T, (1.05, 1.22), fy=(.5, .42), k=.05)
    f = par('g_finger', t, T, (1.05, 1.22), fy=(.5, .42), k=.05); 
    if t > 2.6: u = t - 2.6; f = scale(f, 1 - .35 * ss(u / .5)); f = aura(f, t, *FP, 10, 120 + 260 * u, 6, k=.9); l = BLK.copy(); cv2.circle(l, FP, int(8 + 16 * u + 4 * math.sin(t * 40)), (255, 235, 250), -1, cv2.LINE_AA); f = glowadd(f, l, 1, (8, 40)); f = speed(f, t, 70, .8, (255, 200, 235), .45 * ss(u)); f = flash(f, t, 2.6, .18, (255, 225, 245), .8)
    return finish(subs(bloom(motes(f, t, 40)), 'finger', t), t)
def dash(t, T):
    if t < .55: b = bgc('redvoid', t, 1.3, blur=6, k=.6); u = t / .55; f = gar(b, t, .34, 1.0, .5, 0, 0, 0); g = gar(b, t, .34, 1.0, .5, 0, -1500 * ei(u, 2), 0, mul=(1.5, 1.1, 1.4)); f = mix(f, mblur(g, 90), ss(u * 1.4)) if u > .25 else f; f = rush(f, t, 0, 50, (255, 210, 235), ss((u - .2) * 2)); return finish(bloom(f), t)
    u = t - .55; f = par('g_dash', u, T - .55, (1.02, 1.5), k=.14, e=lambda x: ei(x, 2)); f = zblur(f, .09 + .1 * u); f = speed(f, t, 130, .62, (255, 225, 245), .85); return finish(bloom(ca(whip(f, u, .12, 90), 4)), t)
def punch(t, T): FP = spot('g_punch', .76, .6, t, T, (1.02, 1.6), (.5, .7), (.5, .6), .06, lambda x: ei(x, 4)); u = t / T; dx, dy = shake(t, 5 + 14 * u); f = par('g_punch', t, T, (1.02, 1.6), fx=(.5, .7), fy=(.5, .6), k=.06, dx=dx, dy=dy, e=lambda x: ei(x, 4)); f = zblur(f, .012 + .16 * ei(u, 4), *FP); f = aura(f, t, *FP, 60, 520, 6); f = speed(f, t, 110, .78, (255, 230, 250), .7); return finish(bloom(f), t)
def hit(t, T):
    a = 30 * math.exp(-t * 2.4); dx, dy = shake(t, a); r = eo(t / 1.4, 2); b = bgc('s_hit', t, 1.5 - .25 * r, blur=2, k=.85, dx=dx, dy=dy); b = sfigh_on(b, t, .5, .5, 1.22 - .22 * r, 3 + 5 * r, dx + 20 * r, 60 + dy - 20 * r, talk=(1.2, 1.2, 1.2), eyes=1.4); b = cracks(b, t, [(0, 640, 430, 640 + 560 * math.cos(q), 430 + 330 * math.sin(q), 60 + i, 4) for i, q in enumerate((-2.6, -1.1, .3, 1.2, 2.5))], (255, 205, 235))
    if t < .3: i = int(t * 24) // 2; return impact(b, (2, 1, 3, 0)[i % 4], 90)
    f = b; u = t - .3
    if t > 1.7: k = ei((t - 1.7) / 1.1, 2); r = sfigh_on(cam(im('redvoid'), .5, .45, 1.1 + .3 * k), t, .5, .5, lerp(1.1, .1, eo((t - 1.7) / 1.2, 2)), 40 * k, 0, -40 * k, talk=(1, 1, 1), sil=.35, soft=True); f = zblur(r, .12, W / 2, H * .45); f = speed(f, t, 130, .55, k=.8)
    f = ring(ring(f, u, sp=1500), max(0, u - .18), sp=1200, k=.8); f = debris(f, u, 50, 640, 380, 1500, col=(30, 16, 30), hi=(110, 90, 220), seed=12); f = sfxtxt(f, u, 'BOOOOOOM!!!', W / 2, 300, 210, -8, (255, 110, 190), 1.35); f = flash(f, t, .3, .35); return finish(bloom(ca(zblur(f, .16 * math.exp(-u * 3)), 10 * math.exp(-u * 2))), t)
def dims(t, T):
    D = 1.3; i = min(6, int(t / D)); u = t - i * D
    def world(i, u):
        k = u / D; b = cam(im(f'dim{i+1}'), lerp(.38, .62, k) if i % 2 else lerp(.62, .38, k), .5, 1.18 + .5 * ei(k, 2)); s = 1 if i % 2 else -1; x = lerp(-s * 820, s * 90, eo(k, 2)); b = zblur(b, .02 + .06 * k); b = rush(b, t, 180 if s > 0 else 0, 24, (255, 255, 255), .45)
        f = sfigh_on(b, t, .5, .42, .44 + .1 * k, s * (25 + 560 * k), x, -40 + 90 * k, talk=(1, 1, 1), sil=.18, eyes=1.3, soft=True); return speed(f, t, 60, .75, k=.5)
    f = world(i, u)
    if i and u < .62: p = world(i - 1, D - .001); f = shatter(p, f, u, 20 + i, 46, W * (.62 if i % 2 == 0 else .4), H / 2, 1100, 700, .045)
    if u < .045 * (i > 0): f = impact(f, 0, 120)
    dx, dy = shake(t, 20 * math.exp(-u * 5)); f = cv2.warpAffine(f, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    f = put(f, txt(str(i + 1), 'anton', 300, (255, 255, 255), 0, (0, 0, 0), 0, (40, 20, 60)), W - 150, H - 190, 1 + .9 * (1 - eo(u / .13)), 0, .92); f = put(f, txt('DIMENSI', 'sub', 46, (255, 255, 255), 4, (20, 8, 20), 8), W - 330, H - 110, 1, 0, .95); return finish(ca(bloom(f, 200), 9 * math.exp(-u * 5)), t)
# =============================================================== SCENE 3
def kneel(t, T):
    dx, dy = shake(t, 22 * math.exp(-t * 2.2)); e = ss((t - 3.3) / .5); r = ss((t - 2.6) / 3.); f = scale(bgc('s_kneel', t, 1.5 - .15 * t / T, .5, .4, blur=2.5, dx=dx, dy=dy), .6); f = sfigh_on(f, t, .5, .5, 1.02, lerp(-13, 0, r), dx + lerp(-60, 0, r), lerp(400, 90, r) + dy, sil=.8 - .55 * ss((t - 3.2) / 2.4), silc=(22, 10, 16), eyes=1.4 * e, bob=.6 + r)
    f = fog(f, t, .85 * (1 - .55 * ss(t / 4.5)), (70, 52, 62), 46); f = debris(f, t + .02, 40, 640, 520, 700, 420, (26, 16, 24), (90, 70, 90), 30, 14); f = flash(f, t, 0, .4); return finish(motes(f, t, 60, (60, 70, 230), (6, -46)), t)
def laugh(t, T):
    a, b = talk('laugh', t), talk('laugh', t, 1); q = .5 + .5 * math.sin(t * 24); on = cl((t - .5) / .2) * cl((T - t) / .5); dx, dy = shake(t, 5 * on); u = t / T; bg = rays(cam(im('redvoid'), .5, .4, 1.25, 0, dx * .5, 0), t, W / 2, 250, (80, 70, 255), .45); f = sfigh_on(bg, t, .5, .44, 1.0 + .13 * u, -2 + 4 * u, dx, dy + 24, talk=(max(a, .8 * q) * on, max(a, b) * on, max(b, .8 * (1 - q)) * on), laugh=on)
    for i, (t0, x, y, r) in enumerate(((.55, 210, 170, -14), (1.05, 1080, 200, 12), (1.6, 380, 90, -6), (2.15, 1130, 430, 9), (2.7, 160, 400, -10), (3.2, 900, 90, 7), (3.8, 250, 200, -12), (4.3, 1090, 300, 10))): f = sfxtxt(f, t - t0, 'HA HA!' if i % 2 else 'HAHA!', x, y, 104, r, life=.75)
    return finish(subs(bloom(motes(f, t, 60, (70, 80, 255), (0, -100), (1, 4))), 'laugh', t), t)
def h1b(t, T): return finish(subs(closeS('h1b', t, T, 0, 1.75, .2, .5, -3, 'gate', sh=8), 'h1b', t), t)
def h2c(t, T): return finish(subs(closeS('h2c', t, T, 1, 2.1, .5, .28, 0, 'gate', sh=6, z1=1.16), 'h2c', t), t)
def h3b(t, T):
    f = closeS('h3b', t, T, 2, 1.72, .84, .35, 4, 'gate', sh=14, z1=1.2, tk=max(talk('h3b', t), 1.1 * ss((t - 3.6) / .2) * ss((T - t) / .2))); f = speed(f, t, 90, .85, (100, 100, 255), .45); f = bolts(f, [((900, -10), (1100, 260)), ((200, -10), (60, 500))], two(t), CRIM, 3) if .45 < t < .75 or 3.6 < t < 4 else f; f = zblur(f, .12 * ss((t - 3.6) / .3)); return finish(subs(ca(f, 6 * (t > 3.6)), 'h3b', t), t)
def merge(t, T):
    b = scale(cam(im('redvoid'), .5, .4, 1.2 + .1 * t / T), .5); b = sfigh_on(b, t, .5, .5, .95, 0, 0, 60, sil=.8, silc=(16, 4, 14), eyes=1.2); l = BLK.copy(); k = ei((t - 2.2) / 1.8, 2)
    if t < 4:
        for i in range(3):
            v = eo((t - .2 - .5 * i) / .5)
            if v > 0: a = math.radians(-90 + 120 * i + 260 * ei((t - 1.6) / 2.4, 2)); r = 215 * (1 - k); kat(l, W / 2 + math.cos(a) * r, 360 + math.sin(a) * r * .8, 470 * v, lerp((-60, -90, -120)[i] + 720 * ei((t - 1.8) / 2.2, 2.5) * (1 - k), -90, k))
        f = glowadd(b, l, 1, (6, 24)); f = aura(f, t, W / 2, 340, 40, 330 * (.4 + k), 5, CRIM, 2, .8) if t > 1.6 else f; f = zblur(f, .1 * k)
        for i in range(3): f = flash(f, t, .2 + .5 * i, .12, (190, 190, 255), .5)
        f = mixc(f, (255, 255, 255), ei((t - 3.75) / .25))
    else: u = t - 4; dx, dy = shake(t, 22 * math.exp(-u * 2.2)); kat(l, W / 2 + dx, 470 + dy, 800, -90, CRIM, .02); f = rays(b, t, W / 2, 330, (90, 80, 255), .75); f = glowadd(f, l, 1, (8, 40)); f = ring(f, u, W / 2, 330, 1300, col=(170, 170, 255)); f = aura(f, t, W / 2, 330, 50, 460, 6, CRIM, 3); f = flash(f, t, 4, .45)
    return finish(bloom(motes(f, t, 80, (60, 70, 255), (0, -150), (1, 4))), t)
def ult(t, T): a = talk('ult', t); dx, dy = shake(t, 8 * a + 3); b = rays(bgc('s_ult', t, 1.25 + .1 * t / T, blur=3, k=.62), t, W / 2, 200, (70, 60, 255), .45); f = boss(b, t, .92 + .05 * t / T, dx, 185 + dy, giant(t, .15 * math.sin(t * 1.5)), talk=(a, a, a), eyes=1.2); f = aura(f, t, 660, 170, 60, 560, 4, CRIM, 3, .8) if two(t) % 3 else f; f = speed(f, t, 60, .9, (120, 120, 255), .35); return finish(subs(bloom(motes(flash(f, t, 0, .25, (190, 190, 255)), t, 90, (60, 80, 255), (0, -160), (1, 4.5))), 'ult', t), t)
def t_king(t, T): f = boss(bgc('s_ult', t, 1.35, blur=3, k=.6), t, 1.02 + .05 * t, 0, 170, giant(t)); f = speed(f, t, 90, .7, (90, 90, 255), .6); return finish(flash(bloom(title(scale(f, .7), t, T, 'FINAL SAMURAI', 'JURUS PAMUNGKAS : DIMENSIONAL KING', '最終侍', CRIM)), t, 0, .2), t)
def redsky(t, T):
    a = cam(im('blackvoid'), .5, .4, 1.2); b = cam(im('redvoid'), .5, lerp(.7, .35, ss(t / T)), 1.45 - .15 * t / T, 0, *shake(t, 6)); X, Y = grid(H, W); m = np.clip((t / 1.5 * 1.5 * W - np.sqrt((X - W * .5) ** 2 + (Y - H * .3) ** 2)) / 200, 0, 1).astype(np.float32); f = cv2.blendLinear(b, a, m, 1 - m); s = two(t); r = R(s, 4)
    if t < .5 or 1.8 < t < 2.3 or r.uniform() > .7: f = bolts(f, [((r.uniform(0, W), -10), (r.uniform(200, W - 200), r.uniform(350, 640)))], s, CRIM, 4); f = mixc(f, (120, 110, 255), .15)
    return finish(bloom(motes(f, t, 90, (60, 70, 255), (-50, -70), (1, 4))), t)
def bigslash(t, T):
    if t < 1.3: k = ei(t / 1.3, 2); f = scale(boss(bgc('redvoid', t, 1.25, blur=2, k=.7), t, .95, shake(t, 6 * k)[0], 185, giant(t, 1.6 * k), eyes=1.4), 1 - .6 * k); l = BLK.copy(); x = lerp(300, 1000, t / 1.3); cv2.line(l, (int(x - 260 * k), 250), (int(x + 260 * k), 250 - int(60 * k)), (220, 220, 255), 3, cv2.LINE_AA); return finish(glowadd(f, l, 1, (6, 30)), t)
    u = t - 1.3; b = cam(im('cosmos'), .5, .45, 1.15); dx, dy = shake(t, 34 * math.exp(-u * 1.8))
    if u < .25: i = int(u * 24) // 2; return impact(slashes(boss(bgc('redvoid', t, 1.2), t, 1., 0, 150, talk=(1, 1, 1)), u, [(0, -80, 700, W + 80, 30, 70, 120)], life=.6), (0, 2, 1)[i % 3], 110)
    f = mixc(b, (60, 50, 230), .25 * math.exp(-u)); f = slashes(f, u - .25, [(0, -120, 730, W + 120, 40, 120, 160)], life=1.1); f = cracks(f, u - .5, [(0, 640, 390, -20, 60, 31, 5), (.1, 640, 390, 1300, 640, 32, 5), (.4, 640, 390, 520, -20, 33, 4), (.7, 640, 390, 800, 740, 34, 4)], (170, 170, 255)); f = cv2.warpAffine(f, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT); f = sfxtxt(f, u - .25, 'KRRRRAAAAAAAK!!!', W / 2, 330, 190, -14, life=1.9); return finish(bloom(ca(f, 14 * math.exp(-u * 1.5))), t)
def cutuni(t, T):
    z = lerp(1.35, 1.02, ss(t / T)); f = cam(im('cosmos'), .5, .48, z); o = eo(t / 3.5, 2); w = scale(cam(im('explosion'), .5, .5, 1.1 + .1 * t), 1.25); f = cut(f, 640, 370, -27, 120 * o, 10 + 150 * o, CRIM, w); dx, dy = shake(t, 14 * math.exp(-t * 1.3) + 3); f = debris(f, t, 60, 640, 370, 700, 0, (50, 26, 44), (180, 120, 200), 30, 21, .8)
    f = cv2.warpAffine(f, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT); return finish(bloom(motes(flash(f, t, 0, .3), t, 70, (150, 150, 255), (40, -30))), t)
def hands(t, T): k = ss((t - .6) / 1.4); f = par('g_hands', t, T, (1.03, 1.2), k=.06, sw=5, dx=shake(t, 4)[0]); f = rush(f, t, 165, 40, (200, 190, 255), .5, 3600); f = ring(f, t - .8, W / 2, 330, 1100, 30, k=.7) if t > .8 else f; f = aura(f, t, W / 2, 330, 120, 560, 5, k=.8 * k) if k > .2 and two(t) % 4 < 2 else f; return finish(subs(bloom(motes(f, t, 60, (110, 110, 255), (-160, -40), (1, 4))), 'hands', t), t)
def smirk(t, T): f = par('g_smirk', t, T, (1.08, 1.32), fy=(.45, .42), k=.03, sw=3); return finish(bloom(motes(f, t, 50, (100, 110, 255), (-90, -30), (1, 3.5)), 195), t)
def salah(t, T): b = bgc('redvoid', t, 1.4, .55, .35, blur=9, k=.75); b = rush(b, t, 170, 20, (120, 110, 255), .4, 2600); return finish(subs(bloom(motes(gar(b, t, .27, 1.95 + .3 * ss(t / T), .5, -6, -70, 0, talk('salah', t), wind=1.8), t, 50, (100, 110, 255), (-120, -40), (1, 4)), 200), 'salah', t), t)
# =============================================================== SCENE 4
def fist(t, T):
    if t > 3.6: return finish(ring(BLK.copy(), t - 3.6, sp=1900, col=(255, 150, 215)), t) if t < 4.2 else BLK.copy()
    k = ei((t - 1.6) / 2, 2); FX = spot('g_fist', .86, .42, t, 3.7, (1.02, 1.55), (.5, .8), (.5, .45), .05); f = par('g_fist', t, 3.7, (1.02, 1.55), (.5, .8), (.5, .45), k=.05, sw=2, dx=shake(t, 3 + 10 * k)[0], dy=shake(t, 3 + 10 * k)[1]); f = aura(f, t, *FX, 90, 260 + 420 * k, 4 + int(5 * k), k=.9) if t > .6 else f; X, Y = grid(H, W); d = np.sqrt((X - FX[0]) ** 2 + (Y - FX[1]) ** 2)
    if k > 0: m = np.clip((lerp(1300, 0, k) - d) / 160 + .5, 0, 1).astype(np.float32); f = cv2.blendLinear(f, BLK, m, 1 - m); f = speed(f, -t, 100, .5, (255, 190, 230), .5 * k)
    return finish(bloom(f), t)
def dark(t, T):
    f = BLK.copy()
    for t0, s in ((.8, 'Tidak ada suara.'), (3., 'Tidak ada cahaya.'), (5.2, 'Tidak ada dimensi.')): f = put(f, txt(s, 'sub', 54, (235, 228, 235), 0, (0, 0, 0), 6), W / 2, H / 2, 1 + .015 * (t - t0), 0, ss((t - t0) / .5) * ss((t0 + 1.95 - t) / .4)) if t0 < t < t0 + 1.95 else f
    return f
def apa(t, T): a = talk('apa', t); dx, dy = shake(t, 4 + 10 * a, 2); f = sfigh_on(BLK, t, .5 , .42, 1.12 + .06 * t / T, 1.5 * math.sin(t * 2), dx, dy + 20, talk=(a, a, a), eyes=1.15 + .4 * math.sin(t * 31), bob=1.6); g = tint(f, (.34, .17, .2)); f = mix(BLK, g, ss(t / .5)); e = eyes_only(t, (1, 1, 1), .5, .42, 1.12 + .06 * t / T, .7); f = cv2.add(f, cv2.warpAffine(e, np.float32([[1, 0, dx], [0, 1, dy + 20]]), (W, H))) if abs(t - 2.6) > .06 else f; return finish(subs(f, 'apa', t), t)
def namaku(t, T):
    a = talk('namaku', t); z = 2.15 + .3 * ss(t / T); f = gar(BLK, t, .262, z, .5, 0, 0, 0, a); lit = ss((t - 1.9) / 1.6); g = tint(f, tuple(q * (.1 + .75 * lit) for q in (1.08, .85, 1.))); op = eo((t - .8) / .35) if t > .8 else 0
    s = W / 1024 * z; X, Y = grid(H, W); m = 0
    for ex, ey in ((455, 354), (569, 354)): px, py = W / 2 + (ex - 512) * s, H / 2 + (ey - .262 * 1536) * s; m = m + np.exp(-(((X - px) / (48 * s)) ** 2 + ((Y - py) / (17 * s * max(.02, op))) ** 2) ** 2)
    m = np.clip(m, 0, 1).astype(np.float32) * op; bright = cv2.add(f, scale(f, .5)); f = cv2.blendLinear(bright, scale(g, ss((t - 1.2) / 1.5)), m, 1 - m); f = glowadd(f, cv2.subtract(cv2.blendLinear(bright, BLK, m, 1 - m), (95, 95, 95, 0)), .8 - .45 * lit, (8, 34)); return finish(subs(motes(f, t, 40, (255, 150, 210), (0, -20), k=lit * .8), 'namaku', t), t)
def walk(t, T):
    s = [.5, 1.4, 2.3, 3.2, 4.1]; n = sum(t >= q for q in s); u = t - (s[n - 1] if n else 0); z = 1.0 + .1 * (n - 1 + eo(u / .7) if n else 0); bob = 9 * math.sin(math.pi * cl(u / .85)); f = par('g_walk', t, T, (z, z), fy=(.5, .2), k=.0, sw=3.5, dy=bob); f = ring(f, u, W / 2, H * .87, 700, 12, 40, (255, 140, 210), .55, .22) if n else f; return finish(bloom(motes(fade(f, t, T, .5, 0), t, 60, (255, 150, 210), (0, -30))), t)
def dimensi(t, T): b = scale(bgc('blackvoid', t, 1.4, .5, .5, blur=6), .9); f = gar(b, t, lerp(.3, .268, ss(t / T)), lerp(1.45, 2.3, ss(t / T)), .5, lerp(-3, 2, t / T), 0, 0, talk('dimensi', t)); f = aura(f, t, W / 2, 620, 80, 640, 4, k=.8) if t > 4.3 and two(t) % 3 else f; return finish(subs(bloom(motes(f, t, 50, (255, 150, 215), (0, -50), (1, 3.5)), 200), 'dimensi', t), t)
def wind_(t, T): WP = spot('g_wind', .27, .66, t, T, (1.02, 1.3), k=.06); k = ei(t / T, 2); dx, dy = shake(t, 3 + 15 * k); f = par('g_wind', t, T, (1.02, 1.3), k=.06, sw=4, dx=dx, dy=dy); f = speed(f, -t, 110, .6, (255, 170, 225), .3 + .5 * k); f = aura(f, t, *WP, 40, 300 + 520 * k, 4 + int(6 * k), wd=2 + int(2 * k)); f = mixc(f, (255, 235, 250), .35 * ei((t - 3.2) / .8, 2)); return finish(bloom(zblur(f, .05 * k, *WP), 180), t)
def t_breaker(t, T): WP = spot('g_wind', .27, .66, t, T, (1.3, 1.5), k=.06); f = par('g_wind', t, T, (1.3, 1.5), k=.06); f = speed(f, t, 100, .7, (255, 170, 225), .6); f = aura(f, t, *WP, 60, 600, 5) if two(t) % 3 else f; return finish(flash(bloom(title(scale(f, .7), t, T, 'UNIVERSAL BREAKER', 'JURUS GARRON TI', '宇宙崩壊', PURP)), t, 0, .2), t)
def breaker(t, T):
    k = ei(t / T, 2); dx, dy = shake(t, 10 + 20 * k); f = par('g_breaker', t, T, (1.02, 1.7), fx=(.5, .4), k=.12, dx=dx, dy=dy, e=lambda x: ei(x, 2)); f = impact(f, 3 if int(t * 24) % 4 < 2 else 0, 110) if t < .17 else f; f = zblur(f, .06 + .2 * k); f = aura(f, t, W * .16, H * .82, 60, 800, 7, wd=3); f = speed(f, t, 140, .58, (255, 235, 250), .85); return finish(mixc(bloom(f), (255, 255, 255), ei((t - 1.5) / .9, 2)), t, .3)
def kaboom(t, T):
    if t < .7:
        l = BLK.copy(); cv2.circle(l, (W // 2, H // 2), int(5 + 3 * math.sin(t * 40)), (255, 255, 255), -1, cv2.LINE_AA); L = int(420 * ei(t / .7, 3)); cv2.line(l, (W // 2 - L, H // 2), (W // 2 + L, H // 2), (255, 220, 245), 2, cv2.LINE_AA); return glowadd(BLK.copy(), l, 1, (8, 40)) if t > .1 else np.full((H, W, 3), 255, np.uint8)
    u = t - .7
    if u < .33: i = int(u * 24) // 2; return impact(cam(im('explosion'), .5, .5, 1.5), (0, 3, 1, 0)[i % 4], 80)
    a = 40 * math.exp(-u * .75); dx, dy = shake(t, a); f = cam(im('explosion'), .5, .5, 1.9 - .8 * eo(u / 4, 2), 3 * math.sin(u * 2), dx, dy); f = scale(f, 1.25); f = zblur(f, .26 * math.exp(-u * .7)); f = rays(f, t, W / 2, H / 2, (255, 200, 240), .8 * math.exp(-u * .4)); l = BLK.copy(); r = int(60 + 230 * eo(u / 2.4)); cv2.circle(l, (W // 2, H // 2), r, (255, 245, 252), -1, cv2.LINE_AA); f = glowadd(f, scale(l, cl(1.5 - u * .42)), 1, (14, 60))
    for q in (.0, .5, .9, 2.1): f = ring(f, u - q, sp=1050, k=.9) if u > q else f
    f = debris(f, u, 70, 640, 360, 1300, col=(60, 24, 52), hi=(255, 190, 240), sz=30, seed=33, drag=.9); f = flash(f, u, .33, .6); f = sfxtxt(f, u - .45, 'KABOOOOOOOOM!!!', W / 2, 360, 215, -8, (255, 90, 170), 2.2)
    if t > 3.6 : v = t - 3.6; f = shatter(f, np.full_like(f, (255, 248, 253)), v, 41, 90, v=520, g=0, hold=.5)
    return finish(ca(mixc(f, (255, 252, 255), ei((t - 5.4) / 1.6, 2)), a * .4), t, .3)
def scream(t, T):
    a = max(talk('scream', t), .75 * ss((2.6 - t) / .3)) if t > .2 else 0; dx, dy = shake(t, 20 * max(a, .25)); b = rays(cam(im('explosion'), .5, .5, 1.3), t, W / 2, 380, (255, 220, 245), .9); f = sfigh_on(scale(b, 1.3), t, .5, .45, 1.06 + .1 * t / T, 2 * math.sin(t * 9), dx, dy + 20, talk=(1.2 * a, 1.2 * a, 1.2 * a), eyes=1.4, laugh=.35); f = tint(f, (1.18, .95, 1.05)); f = cracks(f, t - .9, [(0, 640, 760, 700, 300, 51, 4), (.35, 560, 700, 200, 250, 52, 4), (.7, 740, 640, 1180, 160, 53, 4), (1.1, 640, 420, 640, 40, 54, 4)], (255, 235, 250)); f = sfxtxt(f, t - .25, 'AAAAAAAAAAAA!!!', W / 2, 600, 150, 4, life=2.7); f = flash(zblur(f, .022 * a), t, 0, .5); return finish(mixc(bloom(ca(f, 4 * a)), (255, 250, 255), .8 * ei((t - 3.4) / 1.1, 2)), t, .4)
def armor(t, T):
    b = rays(bgc('s_shatter', t, 1.3 - .1 * t / T, blur=4, k=.75, mul=(1.15, .85, .8)), t, W / 2, 360, (255, 200, 240), .5); dx, dy = shake(t, 7 if t < 2.2 else 2); cr = [(.05 + .16 * i, 640 + 60 * math.cos(q), 430, 640 + 700 * math.cos(q), 400 + 420 * math.sin(q), 70 + i, 5) for i, q in enumerate((-2.7, -1.6, -.5, .4, 1.5, 2.6, -2.1, -1.0, .1, 3.0))]
    a = cracks(sfigh_on(b, min(t, 2.2), .5, .5, 1.0 + .05 * min(t, 2.2), 0, dx, 50 + dy, talk=(1, 1, 1), eyes=1.2 * (1 - .5 * ss(t / 2.2))), min(t, 2.2), cr, (255, 235, 250)); f = a if t < 2.2 else shatter(a, b, .12 + (t - 2.2) * .8, 77, 90, W / 2, 420, 330, 40, .12)
    for i, q in enumerate((.4, 1.3, 2.2)): f = debris(flash(f, t, q, .25, (255, 235, 250), .75), t - q, 30, (520, 780, 640)[i], (420, 330, 460)[i], 900, 260, (60, 44, 34), (90, 190, 230), 30, 60 + i, .9) if t > q else f
    f = ring(f, t - 2.25, sp=1000) if t > 2.25 else f; return finish(bloom(motes(f, t, 90, (240, 200, 255), (0, -90), (1, 4))), t)
def dust(t, T):
    f = scale(bgc('blackvoid', t, 1.3), .8); f = rays(f, t, W / 2, 360, (150, 90, 200), .35); l = BLK.copy(); r = R(88); P = []
    for i in range(3):
        cx, cy, a = 330 + 310 * i, 400 + 14 * math.sin(t * 2 + i), (-78, -90, -102)[i]; b = .5 + .6 * i; u = t - b
        if u < 0: kat(l, cx + (shake(t, 5, i)[0] if u > -.3 else 0), cy + 70, 520, a, CRIM, .03, .95)
        else:
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); n = 330; v = r.uniform(-.62, .7, n); w = r.uniform(-.035, .035, n); g = r.uniform(-1, 1, (n, 2)); z = r.uniform(1, 5, n)
            for j in range(n):
                x = cx + c * v[j] * 520 - s * w[j] * 520 + g[j, 0] * (260 * (1 - math.exp(-u * 2)) + 40 * u) + 70 * u * u; y = cy + 70 + s * v[j] * 520 + g[j, 1] * 90 * (1 - math.exp(-u * 2)) - 30 * u * u * abs(g[j, 0]); k = cl(1.25 - u / 2.6 - .3 * abs(g[j, 1]))
                if k > 0: P.append((x, y, z[j] * (1 - .25 * u), k, j))
    for x, y, z, k, j in P: cv2.circle(l, (int(x), int(y)), max(1, int(z)), tuple(int(q * k) for q in ((225, 222, 250) if j % 3 else (60, 50, 255))), -1, cv2.LINE_AA)
    f = glowadd(f, l, 1, (5, 18))
    for q in (.5, 1.1, 1.7): f = flash(f, t, q, .15, (235, 225, 255), .5)
    return finish(f, t)
def fall(t, T):
    k = eo(t / T, 2); b = scale(cam(im('blackvoid'), .5, lerp(.35, .65, k), 1.5 - .3 * k), .95); b = rush(b, t, -90, 26, (120, 70, 110), .4, 2200); z = lerp(.75, .05, k); dx = 60 * math.sin(t * 1.3); f = sfigh_on(b, t, .5, .5, z, -14 + 75 * k, dx, lerp(-180, 90, k), sil=.25 + .6 * k, silc=(20, 8, 18), eyes=1.1 * ss((3.9 - t) / .8), laugh=.0, talk=(.3, .2, .3), soft=True); f = debris(f, t + .5, 24, W / 2 + dx, lerp(200, 440, k), 260, -20, (44, 30, 40), (120, 90, 150), 16 * (1 - .7 * k), 71, .7); return finish(fade(motes(f, t, 60, (210, 150, 220), (0, -150)), t, T, .3, .7), t)
# =============================================================== SCENE 5
def alone(t, T): f = par('g_alone', t, T, (1.32, 1.04), k=-.02, sw=1.6); return finish(motes(fade(f, t, T, 1.2, .0), t, 50, (235, 190, 225), (6, -9), (.6, 2)), t, .7)
def face4(t, T): b = scale(bgc('blackvoid', t, 1.4, blur=9), .8); f = sat(gar(b, t, .25, 2.05 + .1 * t / T, .5, 0, -110, 0, wind=.4), .75); f = subtitle(f, '...', LAV) if .9 < t < 2.9 else f; return finish(motes(scale(f, .85), t, 30, (220, 180, 215), (4, -9)), t, .7)
def m1(t, T):
    f = par('g_alone', t, T, (1.2, 1.32), k=.02, sw=1.6); f = scale(f, .8)
    for q in (.8, 1.35, 1.9): f = ring(f, t - q, W / 2, 200, 620, 20, 60, GOLD, .5) if t > q else f
    return finish(subs(motes(f, t, 50, (150, 200, 240), (0, 14), (.6, 2)), 'm1', t), t, .75)
def turn(t, T): f = par('g_turn', t, T, (1.06, 1.22), k=.04, sw=3); f = whip(f, t - .3, .22, 80) if t > .3 else scale(cam(im('g_turn'), .3, .5, 1.5), .5); return finish(bloom(motes(f, t, 30, (150, 200, 240)), 200), t, .65)
def m2(t, T):
    o = eo((t - .6) / 2.6, 2) if t > .6 else 0; f = cam(im('eye'), .49, .35, 1.45 + .4 * ss(t / T), 0, *shake(t, 2.5)); X, Y = grid(H, W); e = 340 * o * np.sqrt(np.clip(1 - ((X - W / 2) / (W * .62)) ** 2, 0, 1)); m = np.clip((e - np.abs(Y - H / 2)) / 46 + .15, 0, 1).astype(np.float32) * float(o > 0); f = cv2.blendLinear(scale(f, .95), BLK, m, 1 - m); f = glowadd(f, cv2.subtract(f, (120, 120, 120, 0)), .5 + .2 * math.sin(t * 4), (10, 40)); return finish(subs(motes(f, t, 40, (150, 210, 250), (0, 10), (.6, 2)), 'm2', t), t, .6)
def face5(t, T): b = scale(bgc('blackvoid', t, 1.5, blur=10), .8); f = gar(b, t, .264, 2.4 + .3 * ss(t / T), .5, -3, 40, 0, talk('face5', t), wind=.6); k = 1 - .55 * ss(t / T); return finish(subs(motes(tint(f, (.85 * k, .92 * k, 1.05 * k)), t, 30, (150, 200, 240), (0, 12)), 'face5', t), t, .8)
def black(t, T): return BLK.copy()
def tbc(t, T):
    f = motes(scale(bgc('blackvoid', t, 1.15), .35), t, 60, (225, 180, 220), (0, -10), (.6, 2)); s = 'TO BE CONTINUED...'; n = int(cl((t - .2) / .9) * len(s)); k = ss((T - t) / .4); f = put(f, txt(s, 'anton', 104, (255, 255, 255), 0, (0, 0, 0), 8, PURP), W / 2, 320, 1 + .012 * t, 0, k, n / len(s)) if t > .2 else f
    f = put(f, txt('Hasil sementara: Garron Ti menang.', 'sub', 40, LAV, 0, (0, 0, 0), 3), W / 2, 425, 1, 0, k * ss((t - 1.5) / .5)); f = put(f, txt('Tapi... apakah SFIGH benar-benar mati?', 'sub', 40, LRED, 0, (0, 0, 0), 3), W / 2, 478, 1, 0, k * ss((t - 2.6) / .5)); return finish(f, t)
def teaser(t, T): return finish(eyes_only(t, [eo((t - q) / .25) if t > q else 0 for q in (.4, 1., 1.6)], .5, .45, .9 + .06 * t, .9 + .1 * math.sin(t * 20)), t) if t < 2.7 else BLK.copy()
FNS = {n: globals().get(n) or globals().get(n + '_') for n, *_ in TL}
FNS.update(title=title_, slashes=slashes_, wind=wind_)
SUBSELF = {'h1', 'h2', 'h2b', 'h1b', 'h2c', 'h3b', 'finger', 'laugh', 'ult', 'hands', 'salah', 'apa', 'namaku', 'dimensi', 'm1', 'm2', 'face5'}
def frame(n, t):
    f = FNS[n](t, INFO[n][0])
    return f if n in SUBSELF or not INFO[n][1] or n in ('scream',) else subs(f, n, t)
