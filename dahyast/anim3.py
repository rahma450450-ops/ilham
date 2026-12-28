# versi 3: karakter 3D cel-shading (three.js + VRM + gerak mocap) di v3/ dan v3b/, efek 2D dan teks ditumpuk di atasnya
import anim as v2
from anim import *
CUR = ['', 0.]
P3 = lambda n: next((S + f'{d}/{n}.mp4' for d in ('v3c', 'v3b', 'v3') if os.path.exists(S + f'{d}/{n}.mp4')), None)
@lru_cache(4)
def clip3(n):
    c = cv2.VideoCapture(P3(n)); o = []; r = c.get(cv2.CAP_PROP_FPS)
    while 1:
        k, f = c.read()
        if not k: break
        o.append(f)
    return o, r
OFF = dict(g_eyes=170)
def p3(n, t, z=1., fx=.5, fy=.5, dx=0., dy=0., x0=0.):
    x0 += OFF.get(n, 0)
    c, r = clip3(n); f = c[min(len(c) - 1, max(0, int(t * r + 1e-3)))]; h, w = f.shape[:2]; k = W / w * 1.004 * z; M = np.float32([[k, 0, W * fx - w * fx * k + dx + x0], [0, k, H * fy - h * fy * k + dy]])
    o = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT); return cv2.addWeighted(o, 1.35, cv2.GaussianBlur(o, (0, 0), 1.4), -.35, 0)
def play(n, t, sp=.5, a=0, z=1., fx=.5, fy=.5, dx=0., dy=0., rot=0., flip=False, soft=False, end=None):
    s, T0 = CUR
    if n.startswith('sfly'): T0 = (int(n[4:]) - 1) * 1.3 + t
    return p3(s, T0, 1 + max(0, z - 1) * .35, fx, fy, dx, dy)
v2.play = play; v2.has = lambda n: False
def use(n, f=None):
    f = f or A[n][1]
    def g(t, T): CUR[:] = [n, t]; return f(t, T)
    FNS[n] = g
def hit(t, T):
    f = A['hit'][1](t, T)
    for q, x, y in ((1.2, 700, 330), (2.41, 660, 380)):
        u = t - q
        if 0 <= u < .085: f = impact(f, 1 if u < .04 else 2, 90)
        elif 0 < u < .7: f = ring(debris(f, u, 22, x, y, 1100, col=(30, 16, 30), hi=(200, 110, 220), seed=int(q * 9)), u, x, y, 1300, k=.8)
    return f
def dims(t, T):
    f = A['dims'][1](t, T); u = t % 1.3 - .32
    if 0 <= u < .085: f = impact(f, 1 if u < .04 else 2, 90)
    elif 0 < u < .6: f = ring(debris(f, u, 18, 690, 340, 1100, col=(30, 16, 30), hi=(220, 140, 220), seed=int(t / 1.3)), u, 690, 340, 1300, k=.7)
    return f
def katana(t, T):
    a = talk('katana', t); f = p3('katana', t, 1.02, **sh(t, 7 * a + 3)); f = speed(f, t, 70, .85, (120, 120, 255), .35)
    for i, q in enumerate((1.45, 2.2, 3.)): f = slashes(f, t - q, [(0, *((0, 600, 1280, 100), (1280, 640, 0, 60), (640, 760, 660, -40))[i], 24, 34)], life=.3) if t > q else f
    return finish(bloom(motes(flash(f, t, 0, .2, (190, 190, 255)), t, 50, (60, 80, 255), (0, -110), (1, 4))), t)
def fist(t, T):
    if t > 3.6: return finish(ring(BLK.copy(), t - 3.6, sp=1900, col=(255, 150, 215)), t) if t < 4.2 else BLK.copy()
    k = ei((t - 1.8) / 1.8, 2); FX = (int(W * .72), int(H * .36)); f = p3('fist', t, 1.02 + .3 * k, .72, .36, **sh(t, 3 + 10 * k)); X, Y = grid(H, W)
    f = aura(f, t, FX[0], FX[1], 40, 260, 4, wd=2) if two(t) % 3 and t > .6 else f
    if k > 0: m = np.clip((lerp(1400, 0, k) - np.sqrt((X - FX[0]) ** 2 + (Y - FX[1]) ** 2)) / 160 + .5, 0, 1).astype(np.float32); f = cv2.blendLinear(f, BLK, m, 1 - m); f = speed(f, -t, 100, .5, (255, 190, 230), .5 * k)
    return finish(bloom(f), t)
def namaku(t, T):
    f = p3('namaku', t, 1.02); hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); e = ((hsv[..., 0] > 135) & (hsv[..., 0] < 165) & (hsv[..., 1] > 130) & (hsv[..., 2] > 120)).astype(np.float32); X, Y = grid(H, W); e = cv2.GaussianBlur(e * ((np.abs(X - W / 2) < 330) & (np.abs(Y - H * .5) < 150)), (0, 0), 2)
    op = eo((t - .8) / .35) if t > .8 else 0; lit = ss((t - 1.6) / 1.6); g = np.clip(e * op, 0, 1).astype(np.float32); o = cv2.blendLinear(cv2.add(f, scale(f, .4)), scale(f, .95 * lit), g, 1 - g); o = glowadd(o, cv2.blendLinear(f, BLK, g, 1 - g), 1.0, (8, 34)); return finish(subs(motes(o, t, 40, (255, 150, 210), (0, -20), k=lit * .8), 'namaku', t), t)
def teaser(t, T):
    if t >= 2.7: return BLK.copy()
    f = p3('teaser', t); X, _ = grid(H, W); w = sum(np.clip(1 - np.abs(X - W * c) / (W * .17), 0, 1) ** .5 * eo((t - q) / .2) for c, q in ((.2, .4), (.5, 1.), (.8, 1.6)) if t > q); w = np.clip(w, 0, 1).astype(np.float32) if t > .4 else np.zeros((H, W), np.float32)
    f = cv2.blendLinear(f, BLK, w, 1 - w); return finish(glowadd(f, cv2.subtract(f, (90, 90, 90, 0)), .8, (8, 36)), t)
def title(t, T):
    if t < .35: return BLK.copy()
    u = t - .35; dx, dy = shake(t, 16 * max(0, 1 - u * 2.2) + 12 * max(0, 1 - abs(t - 2.3) * 4) + 12 * max(0, 1 - abs(t - 3.2) * 4)); a = p3('titleG', u, 1, dx=dx, dy=dy, x0=-300 + 14 * u); b = p3('titleF', u, 1, dx=dx, dy=dy, x0=290 - 14 * u)
    X, Y = grid(H, W); m = np.clip((X - (W / 2 + 120 - (Y / H) * 240)) / 2, 0, 1); f = scale(cv2.blendLinear(b, a, m, 1 - m), .95); f = cv2.multiply(f, np.repeat(np.clip(1.3 - np.linspace(0, 1, H) * .95, .32, 1).astype(np.float32)[:, None], W, 1)[..., None].repeat(3, 2), dtype=cv2.CV_8U); l = BLK.copy(); cv2.line(l, (W // 2 + 120, 0), (W // 2 - 120, H), (255, 240, 250), 6, cv2.LINE_AA); f = glowadd(f, l); f = bolts(f, [((W / 2 + 120, -10), (W / 2 - 120, H + 10))], two(t), PURP, 3, .8, .06, 4)
    f = put(f, txt('DAHYAST', 'anton', 200, (255, 255, 255), 0, (0, 0, 0), 12, PURP), W / 2 + dx, 470 + dy, 1 + 2.2 * (1 - eo(u / .14)), 0, eo(u / .1))
    if t > 2.2: v = t - 2.2; f = put(f, txt('UNIVERSAL DESTRUCTION', 'anton', 74, (120, 130, 255), 0, (0, 0, 0), 14, (30, 20, 180)), W / 2 - dx, 605, 1 + 1.4 * (1 - eo(v / .14)), 0, eo(v / .1)); f = slashes(f, v, [(0, -50, 625, W + 50, 585, 26, 30)], life=.3)
    if t > 3.1: v = t - 3.1; f = put(f, txt('GARRON TI  VS  SFIGH', 'dela', 42, (255, 255, 255), 6, (20, 6, 20), 3), W / 2, 678, 1 + 1.2 * (1 - eo(v / .14)), 0, eo(v / .1))
    f = flash(flash(flash(f, t, .35, .3), t, 2.2, .2), t, 3.1, .15); return finish(scale(f, ss((T - t) / .35)), t)
def gate(t, T):
    if t < .3: return BLK.copy()
    return A['gate'][1](t, T)
def cosmos(t, T):
    cr = [(.8, 100, -20, 760, 420, 3, 5), (2.6, 1300, 60, 560, 470, 8, 5), (4.4, 640, -20, 660, 740, 12, 8)]; f = p3('cosmos', t, 1.03, **sh(t, 2 + sum(16 * max(0, 1 - (t - c[0]) * 2.2) for c in cr if t >= c[0]))); f = cracks(f, t, cr)
    for c in cr: f = flash(f, t, c[0], .22, (255, 225, 245), .7)
    f = debris(f, max(0, t - 4.4), 26, 650, 360, 520, col=(60, 30, 50), hi=(200, 130, 190), seed=4) if t > 4.4 else f; k = ss((t - 1) / .5) * ss((5.6 - t) / .5)
    f = put(f, txt('SCENE 1', 'sub', 34, (230, 220, 235), 3, (0, 0, 0), 8), 168, 588, 1, 0, k); f = put(f, txt('AKHIR SEBUAH UNIVERSAL', 'anton', 58, (255, 255, 255), 4, (20, 8, 20), 3, PURP), 372, 640, 1, 0, k); return finish(bloom(fade(motes(f, t, 60, sp=(8, -18)), t, T, .8, 0)), t)
slashes = fx.slashes if hasattr(fx, 'slashes') else slashes
CUSTOM = dict(hit=hit, dims=dims, katana=katana, fist=fist, namaku=namaku, teaser=teaser, title=title, cosmos=cosmos)
for n in A: FNS[n] = getattr(sc, n, None) or getattr(sc, n + '_', None) or FNS[n]
for n in INFO:
    if n != 'gate' and P3('titleG' if n == 'title' else n) and (n != 'title' or P3('titleF')) and (n in CUSTOM or n in A): use(n, CUSTOM.get(n))
def ready(n): return FNS[n].__module__ == __name__
def frame(n, t): return sc.frame(n, t)
