# versi animasi: tiap shot karakter memakai klip gerak (vid/*.mp4), efek dan teks ditumpuk di atasnya
import scenes as sc, fx
from scenes import *
@lru_cache(5)
def clip(n):
    c = cv2.VideoCapture(S + f'vid/{n}.mp4'); o = []
    while 1:
        k, f = c.read()
        if not k: break
        o.append(f)
    return o
def has(n): return os.path.exists(S + f'vid/{n}.mp4')
@lru_cache(64)
def flow(n, i):
    g = [cv2.cvtColor(clip(n)[j], cv2.COLOR_BGR2GRAY) for j in (i, i + 1)]; d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST); return d.calc(g[0], g[1], None), d.calc(g[1], g[0], None)
def inter(n, p):
    """frame antara lewat optical flow, untuk gerak lambat yang halus"""
    c = clip(n); i = int(p); u = p - i
    if i >= len(c) - 1 or u < .05: return c[min(i, len(c) - 1)]
    a, b = flow(n, i); h, w = a.shape[:2]; X, Y = grid(h, w); A = cv2.remap(c[i], X - a[..., 0] * u, Y - a[..., 1] * u, 1, borderMode=cv2.BORDER_REPLICATE); B = cv2.remap(c[i + 1], X - b[..., 0] * (1 - u), Y - b[..., 1] * (1 - u), 1, borderMode=cv2.BORDER_REPLICATE); return cv2.addWeighted(A, 1 - u, B, u, 0)
def play(n, t, sp=.5, a=0, z=1., fx=.5, fy=.5, dx=0., dy=0., rot=0., flip=False, soft=False, end=None):
    """sp=.5: tiap gambar tampil 2 frame (animasi 'on twos'); sp=1: 24 gambar/detik; soft: gerak lambat halus"""
    c = clip(n); L = (end or len(c)) - 1 - a; p = max(0, t) * 24 * sp
    if not soft: p = int(p + 1e-4)
    if p > L: p = abs((p - L) % (2 * L) - L) if L else 0
    f = inter(n, a + p) if soft else c[int(a + p)]
    f = f[:, ::-1] if flip else f; h, w = f.shape[:2]; k = 1280 / w * 1.004 * z; M = cv2.getRotationMatrix2D((w * fx, h * fy), rot, k); M[0, 2] += W * fx - w * fx + dx; M[1, 2] += H * fy - h * fy + dy
    o = cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT); return cv2.addWeighted(o, 1.45, cv2.GaussianBlur(o, (0, 0), 1.6), -.45, 0)
def seq(t, *q):
    """potongan cepat: (nama, durasi, opsi) -> frame, waktu dalam potongan, indeks"""
    for i, (n, d, o) in enumerate(q):
        if t < d or i == len(q) - 1: return play(n, t, **{k: (v(t / d) if callable(v) else v) for k, v in o.items()}), t, i
        t -= d
def sh(t, a): x, y = shake(t, a); return dict(dx=x, dy=y)
L_ = lambda a, b, e=ss: (lambda u: lerp(a, b, e(u)))
A = {}
def shot(*need):
    def d(f): A[f.__name__.rstrip('_')] = (need, f); return f
    return d
# ---- scene 1
@shot('bcosmos')
def cosmos(t, T):
    f = play('bcosmos', t, .27, z=1.02 + .1 * t / T, soft=True, **sh(t, 2 + sum(14 * max(0, 1 - (t - c) * 2.2) for c in (.8, 2.6, 4.4) if t >= c)))
    for c in (.8, 2.6, 4.4): f = flash(f, t, c, .22, (255, 225, 245), .7)
    k = ss((t - 1) / .5) * ss((5.6 - t) / .5); f = put(f, txt('SCENE 1', 'sub', 34, (230, 220, 235), 3, (0, 0, 0), 8), 168, 588, 1, 0, k); f = put(f, txt('AKHIR SEBUAH UNIVERSAL', 'anton', 58, (255, 255, 255), 4, (20, 8, 20), 3, PURP), 372, 640, 1, 0, k); return finish(bloom(fade(f, t, T, .8, 0)), t)
@shot('bgalaxy')
def galaxy(t, T):
    s = ei((t - 1.) / 3.4, 2); f = play('bgalaxy', t, .37, z=1.02 + .9 * s, fx=.45, fy=.55, soft=True); f = swirl(f, 2.2 * s, 1); f = zblur(f, .14 * s)
    if t > 4.4: u = t - 4.4; f = ring(mixc(f, (255, 250, 255), max(0, 1 - u * 2.2)), u, sp=1400, k=.9); f = scale(f, ss((T - t) / .5))
    return finish(bloom(f, 180), t)
@shot('back')
def g_back(t, T): return finish(bloom(motes(fade(play('back', t, .32, z=1.0 + .22 * ss(t / T), fy=.55, soft=True), t, T, .7, 0), t, 60, (255, 205, 235), (-26, -14))), t)
@shot('intro')
def gu_intro(t, T): f = play('intro', t, .42, z=1.12 - .1 * ss(t / T)); f = aura(f, t, W / 2, 560, 90, 430, 4, wd=2, k=.8) if (1.2 < t < 1.6 or 3. < t < 3.4) else f; return finish(bloom(motes(f, t, 40, (255, 170, 215), (10, -70), (1, 3.5)), 195), t)
@shot('talk1')
def face1(t, T): return finish(bloom(play('talk1', t, .4, z=1.0 + .08 * ss(t / T)), 205), t)
@shot('bgate')
def gate(t, T):
    if t < .3: return BLK.copy()
    u = t - .3; f = play('bgate', u, .33, z=1.25 - .2 * eo(u / 5.5, 2), fy=.4, soft=True, **sh(t, 26 * math.exp(-u * 2.4) + 5)); f = flash(f, t, .3, .35); f = bolts(f, [((R(two(t)).uniform(0, W), -10), (W / 2, 300))], two(t), CRIM, 3) if (4.2 < t < 4.6 or .35 < t < .6) else f
    f = sfxtxt(f, u, 'BOOOOOOOM!!!', W / 2, 250, 190, -7, life=1.05); f = motes(f, t, 60, (60, 70, 255), (0, -90), (1, 4)); return finish(bloom(ca(f, 9 * math.exp(-u * 3))), t)
@shot('sdark')
def eyes(t, T):
    k = ei((t - 2.) / 2.5, 2); f = play('sdark', t, .43, z=1.0 + .06 * t / T, **sh(t, 5 * k)); f = scale(f, .12 + .6 * k); e = cv2.subtract(f, (255, 60, 90, 0)); f = fog(f, t, .22, (20, 12, 34)); return finish(bloom(glowadd(f, cv2.subtract(play('sdark', t, .43, z=1.0 + .06 * t / T), (200, 120, 130, 0)), .9 * ss((t - .4) / .6), (6, 26))), t)
@shot('sroar')
def reveal(t, T):
    a = cl((t - .1) / .3) * ss((2.8 - t) / .5); f = play('sroar', t, .5 if t < 4 else .5, z=lerp(1.35, 1.0, eo(t / 1.1)) + .05 * t / T, fy=.45, **sh(t, 22 * a + 2)); f = zblur(f, .1 * math.exp(-t * 2.4)); f = speed(f, t, 80, .82, (120, 120, 255), .5 * a); f = flash(motes(f, t, 60, (70, 90, 255), (0, -120), (1, 4.5)), t, 0, .3, (200, 200, 255))
    f = card(f, t - 2.5, 4.0, 'SFIGH', 'RAJA SAMURAI DIMENSI', '次元王', CRIM) if t > 2.5 else sfxtxt(f, t - .3, 'GRRAAAAAAA!!', 760, 600, 130, -5, life=1.9); return finish(bloom(ca(f, 7 * a)), t)
def head(n, c, sp=.55, z1=1.1, s=5., fx=.5, fy=.45, a=0):
    def g(t, T): f = whip(play(c, t, sp, a, z=1.02 * lerp(1, z1, eo(t / T, 2)), fx=fx, fy=fy, **sh(t, s * min(1, talk(n, t)))), t); return finish(subs(bloom(motes(f, t, 30, (60, 60, 255), (30, -60), (1, 4)), 205), n, t), t)
    A[n] = ((c,), g)
head('h1', 'h1', .62); head('h2', 'h2', .4); head('h1b', 'h1b', .6, s=8); head('h2c', 'h2c', .45, 1.14, 6); head('h2b', 'h2b', .6, s=3)
@shot('h3')
def h3(t, T): f = whip(play('h3', t, .85, z=lerp(1.02, 1.2, eo(t / T, 2)), fx=.6, **sh(t, 16 * min(1, talk('h3', t)))), t); f = speed(f, t, 90, .8, (110, 110, 255), .6 * cl(t / .4)); f = sfxtxt(f, t - .42, 'MATI!!', 330, 520, 230, -10, life=1.7); return finish(ca(f, 6 * talk('h3', t)), t)
@shot('h3b')
def h3b(t, T): k = ss((t - 3.4) / .3); f = whip(play('h3b', t, .45, z=1.02 + .16 * eo(t / T, 2) + .1 * k, fx=.6, **sh(t, 14 * max(min(1, talk('h3b', t)), k))), t); f = speed(f, t, 90, .85, (100, 100, 255), .45); f = bolts(f, [((900, -10), (1100, 260)), ((200, -10), (60, 500))], two(t), CRIM, 3) if .45 < t < .75 or 3.6 < t < 4 else f; return finish(subs(ca(zblur(f, .1 * k), 6 * k), 'h3b', t), t)
@shot('geyes')
def g_eyes(t, T): f = play('geyes', t, .5, z=1.02 + .1 * ss(t / T)); f = bars(f, .56 * eo(t / .5) if t < 1.4 else lerp(.56, 1, eo((t - 1.4) / .4))); f = card(f, t - 1.5, 2.5, 'GARRON TI', 'PENGHANCUR UNIVERSAL', '破壊者', PURP) if t > 1.5 else f; return finish(bloom(flash(f, t, 1.45, .15, (255, 220, 245), .6), 195), t)
@shot('talk2')
def face2(t, T): return finish(bloom(play('talk2', t, .55, z=1.02 + .07 * ss(t / T)), 205), t)
# ---- scene 2
@shot('sdraw')
def katana(t, T):
    if t < 1.15: return sc.katana(t, T)
    u = t - 1.15; f = play('sdraw', u, .6, z=1.12 - .1 * eo(u / 1.5), **sh(t, 7 * min(1, talk('katana', t)) + 3)); f = speed(f, t, 70, .85, (120, 120, 255), .35); return finish(bloom(motes(flash(f, u, 0, .2, (190, 190, 255)), t, 50, (60, 80, 255), (0, -110), (1, 4))), t)
@shot('sslash')
def t_exec(t, T): f = play('sslash', t, .7, z=1.05 + .05 * t); return finish(flash(bloom(title(scale(f, .72), t, T, 'DIMENSIONAL EXECUTION', 'JURUS RAJA SAMURAI', '次元処刑', CRIM)), t, 0, .2), t)
@shot('sslash', 'dodge', 'duel1')
def slashes(t, T):
    f, u, i = seq(t, ('sslash', .9, dict(sp=1., a=6, z=L_(1.05, 1.15))), ('dodge', .9, dict(sp=1., a=8)), ('sslash', .6, dict(sp=1., a=26, z=1.2, flip=True)), ('dodge', 1.8, dict(sp=.85, a=22 if False else 14, z=L_(1.1, 1.0))))
    b = [0, .9, 1.8, 2.4][i]; dx, dy = shake(t, 18 * math.exp(-u * 4) + 3); f = cv2.warpAffine(f, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    if u < .085: f = impact(f, 2 if u < .04 else 1, 75)
    f = slashes_fx(f, t, SL1, .3)
    for j, q in enumerate((.05, .95, 1.85)): f = sfxtxt(f, t - q, 'SLASH!', (300, 990, 420)[j], (200, 300, 560)[j], 150, (-12, 10, -6)[j], life=.6)
    if t > 2.4: f = slashes_fx(f, t - 2.4, sc._sl(5, 34, 0, 1.6, False), .22)
    return finish(bloom(f), t)
def slashes_fx(f, t, l, life): return fx.slashes(f, t, l, life=life)
@shot('split')
def split(t, T):
    f = play('split', t, .55, z=1.03 + .06 * t / T, soft=True); w = play('bred', t, .5) if has('bred') else cam(im('redvoid'), .5, .5, 1.1); dx, dy = shake(t, 5 + 12 * max(0, 1 - abs(t - .15) * 4) + 12 * max(0, 1 - abs(t - .95) * 4))
    if t > .1: f = cut(f, 640, 380, -24, 46 * eo((t - .1) / .7), 26 * eo((t - .1) / .9), CRIM, w)
    if t > .9: f = cut(f, 600, 340, 38, -40 * eo((t - .9) / .7), 20 * eo((t - .9) / .9), CRIM, w)
    if t > 2.1: f = shatter(f, np.full_like(f, (150, 135, 145)), t - 2.1, 9, 80, v=900, col=(230, 230, 255)); f = mixc(f, (150, 135, 145), ei((t - 2.5) / 1.1, 2))
    return finish(cv2.warpAffine(f, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT), t)
@shot('smoke')
def unhurt(t, T): k = ss(t / 2.6); f = play('smoke', t, .38, z=1.0 + .1 * ss(t / T)); f = mixc(f, (150, 135, 145), .95 * (1 - k)); return finish(motes(fog(f, t, .8 * (1 - .85 * k), (150, 135, 145), 60), t, 50, (170, 160, 230), (30, -20)), t)
@shot('talk3')
def face3(t, T): return finish(bloom(play('talk3', t, .6, z=1.02 + .07 * ss(t / T)), 205), t)
@shot('finger')
def finger(t, T):
    f = play('finger', t, .48, z=1.02 + .1 * ss(t / T), fy=.4)
    if t > 2.6: u = t - 2.6; f = scale(f, 1 - .25 * ss(u / .5)); f = speed(f, t, 70, .8, (255, 200, 235), .45 * ss(u)); f = flash(f, t, 2.6, .18, (255, 225, 245), .8)
    return finish(subs(bloom(motes(f, t, 30)), 'finger', t), t)
@shot('dash')
def dash(t, T): f = play('dash', t, 1., a=4, z=1.02 + .25 * ei(t / T, 2), **sh(t, 6)); f = zblur(f, .02 + .06 * ei(t / T, 3)); f = speed(f, t, 110, .72, (255, 225, 245), .7); return finish(bloom(ca(whip(f, t, .12, 90), 3)), t)
@shot('punch')
def punch(t, T): u = t / T; f = play('punch', t, 1., a=10, z=1.02 + .3 * ei(u, 3), fx=.7, fy=.6, **sh(t, 5 + 12 * u)); f = zblur(f, .01 + .1 * ei(u, 4), W * .75, H * .6); f = speed(f, t, 100, .8, (255, 230, 250), .6); return finish(bloom(f), t)
@shot('shit')
def hit(t, T):
    f = play('shit', max(0, t - .25), .62, z=1.25 - .22 * eo(t / 1.2, 2), **sh(t, 30 * math.exp(-t * 2.4)))
    if t < .3: return impact(f, (2, 1, 3, 0)[int(t * 24) // 2 % 4], 90)
    u = t - .3; f = ring(ring(f, u, sp=1500), max(0, u - .18), sp=1200, k=.8); f = debris(f, u, 40, 640, 380, 1500, col=(30, 16, 30), hi=(110, 90, 220), seed=12); f = sfxtxt(f, u, 'BOOOOOOM!!!', W / 2, 300, 200, -8, (255, 110, 190), 1.2); f = flash(f, t, .3, .3); f = mblur(f, 120 * ei((t - 2.7) / .7, 2)) if t > 2.7 else f; return finish(bloom(ca(zblur(f, .12 * math.exp(-u * 3)), 9 * math.exp(-u * 2))), t)
@shot(*[f'sfly{i}' for i in range(1, 8)])
def dims(t, T):
    D = 1.3; i = min(6, int(t / D + 1e-6)); u = t - i * D; w = lambda i, u: speed(play(f'sfly{i+1}', u, 1., z=1.15 - .15 * eo(u / D), rot=(-1) ** i * 5 * u, **sh(u, 4)), u, 50, .8, k=.4); f = w(i, u)
    if i and u < .5: f = shatter(w(i - 1, D - .001), f, u, 20 + i, 46, W / 2, H / 2, 1300, 700, .02)
    if u < .045 * (i > 0): f = impact(f, 0, 120)
    dx, dy = shake(t, 20 * math.exp(-u * 5)); f = cv2.warpAffine(f, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    f = put(f, txt(str(i + 1), 'anton', 300, (255, 255, 255), 0, (0, 0, 0), 0, (40, 20, 60)), W - 150, H - 190, 1 + .9 * (1 - eo(u / .13)), 0, .92); f = put(f, txt('DIMENSI', 'sub', 46, (255, 255, 255), 4, (20, 8, 20), 8), W - 330, H - 110, 1, 0, .95); return finish(ca(bloom(f, 205), 9 * math.exp(-u * 5)), t)
# ---- scene 3
@shot('skneel')
def kneel(t, T): f = play('skneel', t, .34, z=1.12 - .1 * ss(t / T), fy=.6, soft=True, **sh(t, 22 * math.exp(-t * 2.2))); f = scale(f, .45 + .55 * ss((t - 2.5) / 2.5)); f = fog(f, t, .75 * (1 - .6 * ss(t / 4.5)), (70, 52, 62), 46); return finish(motes(flash(debris(f, t + .02, 40, 640, 520, 700, 420, (26, 16, 24), (90, 70, 90), 30, 14), t, 0, .4), t, 50, (60, 70, 230), (6, -46)), t)
@shot('slaugh')
def laugh(t, T):
    f = play('slaugh', t, .72, z=1.02 + .1 * t / T, **sh(t, 5 * cl((t - .5) / .2)))
    for i, (t0, x, y, r) in enumerate(((.55, 210, 170, -14), (1.05, 1080, 200, 12), (1.6, 380, 90, -6), (2.15, 1130, 430, 9), (2.7, 160, 400, -10), (3.2, 900, 90, 7), (3.8, 250, 200, -12), (4.3, 1090, 300, 10))): f = sfxtxt(f, t - t0, 'HA HA!' if i % 2 else 'HAHA!', x, y, 96, r, life=.75)
    return finish(subs(bloom(motes(f, t, 50, (70, 80, 255), (0, -100), (1, 4)), 205), 'laugh', t), t)
@shot('smerge')
def merge(t, T): f = play('smerge', t, .5 if t < 4 else .5, z=1.02 + .2 * ei(t / 4, 2) if t < 4 else 1.1, soft=True, **sh(t, 4 if t < 4 else 22 * math.exp(-(t - 4) * 2.2))); f = speed(f, t, 80, .75, (120, 120, 255), .4); f = mixc(f, (255, 255, 255), ei((t - 3.7) / .3)) if t < 4 else flash(ring(f, t - 4, W / 2, 330, 1300, col=(170, 170, 255)), t, 4, .45); return finish(bloom(motes(f, t, 70, (60, 70, 255), (0, -150), (1, 4))), t)
@shot('sult')
def ult(t, T): f = play('sult', t, .42, z=1.02 + .1 * t / T, fy=.4, **sh(t, 8 * min(1, talk('ult', t)) + 3)); f = speed(f, t, 60, .85, (120, 120, 255), .35); return finish(subs(bloom(motes(flash(f, t, 0, .25, (190, 190, 255)), t, 70, (60, 80, 255), (0, -160), (1, 4.5))), 'ult', t), t)
@shot('sult')
def t_king(t, T): return finish(flash(bloom(title(scale(play('sult', t, .6, a=18, z=1.15 + .04 * t), .7), t, T, 'FINAL SAMURAI', 'JURUS PAMUNGKAS : DIMENSIONAL KING', '最終侍', CRIM)), t, 0, .2), t)
@shot('bred')
def redsky(t, T):
    f = play('bred', t, .5, z=1.2 - .15 * t / T, soft=True, **sh(t, 6)); s = two(t); r = R(s, 4)
    if t < .5 or 1.8 < t < 2.3: f = bolts(f, [((r.uniform(0, W), -10), (r.uniform(200, W - 200), r.uniform(350, 640)))], s, CRIM, 4); f = mixc(f, (120, 110, 255), .15)
    return finish(bloom(fade(motes(f, t, 80, (60, 70, 255), (-50, -70), (1, 4)), t, T, .3, 0)), t)
@shot('sbig')
def bigslash(t, T):
    u = t - 1.3
    if t < 1.3: return finish(speed(play('sbig', t, .75, z=1.02 + .15 * ei(t / 1.3, 2), **sh(t, 5)), t, 70, .8, (120, 120, 255), .4), t)
    f = play('sbig', t, .75, z=1.1, **sh(t, 34 * math.exp(-u * 1.8)))
    if u < .25: return impact(slashes_fx(f, u, [(0, -80, 700, W + 80, 30, 70, 120)], .6), (0, 2, 1)[int(u * 24) // 2 % 3], 110)
    f = play('bcut', u - .25, .6, z=1.1, soft=True, **sh(t, 34 * math.exp(-u * 1.8))) if has('bcut') and u > 1. else f; f = slashes_fx(f, u - .25, [(0, -120, 730, W + 120, 40, 120, 160)], 1.1); f = sfxtxt(f, u - .25, 'KRRRRAAAAAAAK!!!', W / 2, 330, 180, -14, life=1.7); return finish(bloom(ca(f, 14 * math.exp(-u * 2))), t)
@shot('bcut')
def cutuni(t, T): f = play('bcut', t, .34, z=1.25 - .2 * ss(t / T), soft=True, **sh(t, 14 * math.exp(-t * 1.3) + 3)); o = eo(t / 3.5, 2); f = cut(f, 640, 370, -27, 60 * o, 8 + 60 * o, CRIM, scale(play('bboom', t, .3, soft=True) if has('bboom') else cam(im('explosion'), .5, .5, 1.1), 1.2)); f = debris(f, t, 50, 640, 370, 700, 0, (50, 26, 44), (180, 120, 200), 30, 21, .8); return finish(bloom(motes(flash(f, t, 0, .3), t, 60, (150, 150, 255), (40, -30))), t)
@shot('catch')
def hands(t, T): f = play('catch', t, .37, z=1.02 + .1 * ss(t / T), **sh(t, 4)); f = rush(f, t, 165, 30, (200, 190, 255), .4, 3600); f = ring(f, t - .8, W / 2, 330, 1100, 30, k=.6) if t > .8 else f; return finish(subs(bloom(motes(f, t, 40, (110, 110, 255), (-160, -40), (1, 4))), 'hands', t), t)
@shot('smirk')
def smirk(t, T): return finish(bloom(motes(play('smirk', t, .55, z=1.02 + .14 * ss(t / T), fy=.42), t, 40, (100, 110, 255), (-90, -30), (1, 3.5)), 200), t)
@shot('talk4')
def salah(t, T): return finish(subs(bloom(rush(play('talk4', t, .48, z=1.02 + .1 * ss(t / T)), t, 170, 14, (120, 110, 255), .3, 2600), 205), 'salah', t), t)
# ---- scene 4
@shot('fist')
def fist(t, T):
    if t > 3.6: return finish(ring(BLK.copy(), t - 3.6, sp=1900, col=(255, 150, 215)), t) if t < 4.2 else BLK.copy()
    k = ei((t - 1.8) / 1.8, 2); FX = (int(W * .86), int(H * .42)); f = play('fist', t, .56, z=1.02 + .4 * k, fx=.8, fy=.45, **sh(t, 3 + 10 * k)); X, Y = grid(H, W)
    if k > 0: m = np.clip((lerp(1400, 0, k) - np.sqrt((X - FX[0]) ** 2 + (Y - FX[1]) ** 2)) / 160 + .5, 0, 1).astype(np.float32); f = cv2.blendLinear(f, BLK, m, 1 - m); f = speed(f, -t, 100, .5, (255, 190, 230), .5 * k)
    return finish(bloom(f), t)
@shot('spanic')
def apa(t, T): f = play('spanic', t, .55, z=1.05 + .06 * t / T, **sh(t, 4 + 10 * min(1, talk('apa', t)))); f = tint(f, (.5, .34, .6)); return finish(subs(fade(f, t, T, .4, 0), 'apa', t), t)
@shot('walk')
def walk(t, T):
    s = [.5, 1.4, 2.3, 3.2, 4.1]; n = sum(t >= q for q in s); u = t - (s[n - 1] if n else 0); f = play('walk', t, .4, z=1.0 + .15 * t / T, fy=.3, dy=5 * math.sin(math.pi * cl(u / .85))); f = ring(f, u, W / 2, H * .87, 700, 10, 36, (255, 140, 210), .4, .22) if n else f; return finish(bloom(motes(fade(f, t, T, .5, 0), t, 50, (255, 150, 210), (0, -30))), t)
@shot('talk5')
def dimensi(t, T): f = play('talk5', t, .37, z=1.02 + .1 * ss(t / T)); f = aura(f, t, W / 2, 620, 80, 640, 4, k=.7) if t > 4.3 and two(t) % 3 else f; return finish(subs(bloom(f, 205), 'dimensi', t), t)
@shot('wind')
def wind(t, T): k = ei(t / T, 2); f = play('wind', t, .5, z=1.02 + .2 * k, fx=.3, fy=.6, **sh(t, 3 + 15 * k)); f = speed(f, -t, 100, .65, (255, 170, 225), .25 + .45 * k); f = aura(f, t, W * .28, H * .62, 40, 300 + 420 * k, 3 + int(4 * k), wd=2) if two(t) % 3 else f; return finish(bloom(zblur(mixc(f, (255, 235, 250), .35 * ei((t - 3.2) / .8, 2)), .04 * k, W * .28, H * .62), 185), t)
@shot('wind')
def t_breaker(t, T): return finish(flash(bloom(title(scale(speed(play('wind', t, .65, a=14, z=1.25 + .05 * t), t, 90, .7, (255, 170, 225), .5), .7), t, T, 'UNIVERSAL BREAKER', 'JURUS GARRON TI', '宇宙崩壊', PURP)), t, 0, .2), t)
@shot('breaker')
def breaker(t, T): k = ei(t / T, 2); f = play('breaker', t, .85, z=1.02 + .3 * k, fy=.45, **sh(t, 10 + 20 * k)); f = impact(f, 3 if int(t * 24) % 4 < 2 else 0, 110) if t < .17 else f; f = speed(zblur(f, .03 + .12 * k), t, 120, .68, (255, 235, 250), .7); return finish(mixc(bloom(f), (255, 255, 255), ei((t - 1.6) / .8, 2)), t, .3)
@shot('sscream')
def scream(t, T): f = play('sscream', t, .48, z=1.02 + .1 * t / T, **sh(t, 14 * ss((3 - t) / 1.) + 3)); f = rays(f, t, W / 2, 380, (255, 220, 245), .5); return finish(bloom(mixc(flash(f, t, 0, .4), (255, 240, 250), .7 * ei((t - 3.4) / 1.1, 2))), t)
@shot('sbreak')
def armor(t, T):
    f = play('sbreak', t, .42, z=1.02 + .08 * t / T, **sh(t, 7 if t < 2.4 else 3))
    for i, q in enumerate((.4, 1.3, 2.2, 3.)): f = debris(flash(f, t, q, .25, (255, 235, 250), .75), t - q, 26, (520, 780, 640, 640)[i], (420, 330, 460, 380)[i], 900, 260, (60, 44, 34), (90, 190, 230), 26, 60 + i, .9) if t > q else f
    f = ring(f, t - 3., sp=1000) if t > 3. else f; return finish(bloom(motes(mixc(f, (255, 248, 253), ei((t - 4.2) / .8, 2)), t, 80, (240, 200, 255), (0, -90), (1, 4))), t)
@shot('sfall')
def fall(t, T): f = play('sfall', t, .4, z=lerp(1.15, 1.0, ss(t / T)), rot=-4 * t / T, soft=True, dy=lerp(-20, 30, t / T)); f = scale(f, 1 - .75 * ss((t - 2.2) / 2.6)); f = rush(f, t, -90, 20, (120, 70, 110), .3, 2200); return finish(fade(motes(f, t, 60, (170, 130, 190), (0, -120), (1, 3)), t, T, .4, .5), t)
# ---- scene 5
@shot('alone')
def alone(t, T): return finish(motes(fade(play('alone', t, .29, z=1.18 - .15 * ss(t / T), fy=.4, soft=True), t, T, 1.2, 0), t, 40, (235, 190, 225), (6, -9), (.6, 2)), t, .7)
@shot('alone')
def m1(t, T):
    f = scale(play('alone', t, .4, a=8, z=1.3 + .1 * t / T, fx=.52, fy=.3, soft=True), .8)
    for q in (.8, 1.35, 1.9): f = ring(f, t - q, W / 2, 200, 620, 20, 60, GOLD, .4) if t > q else f
    return finish(subs(motes(f, t, 40, (150, 200, 240), (0, 14), (.6, 2)), 'm1', t), t, .75)
@shot('talk6')
def face4(t, T): f = subtitle(play('talk6', t, .5, z=1.06, end=20), '...', LAV) if .9 < t < 2.9 else play('talk6', t, .5, z=1.06, end=20); return finish(scale(f, .85), t, .7)
@shot('turn')
def turn(t, T): return finish(bloom(motes(play('turn', t, .63, z=1.02 + .1 * ss(t / T)), t, 25, (150, 200, 240)), 200), t, .65)
@shot('eye')
def m2(t, T):
    o = eo((t - .6) / 2.6, 2) if t > .6 else 0; f = play('eye', t, .28, z=1.15 + .3 * ss(t / T), fx=.5, fy=.4, soft=True, **sh(t, 2.5)); X, Y = grid(H, W); e = 340 * o * np.sqrt(np.clip(1 - ((X - W / 2) / (W * .62)) ** 2, 0, 1)); m = np.clip((e - np.abs(Y - H / 2)) / 46 + .15, 0, 1).astype(np.float32) * float(o > 0); f = cv2.blendLinear(f, BLK, m, 1 - m); return finish(subs(motes(f, t, 30, (150, 210, 250), (0, 10), (.6, 2)), 'm2', t), t, .8)
@shot('talk6')
def face5(t, T): f = play('talk6', t, .43, z=1.02 + .12 * ss(t / T)); return finish(subs(scale(f, 1 - .5 * ss(t / T)), 'face5', t), t, .8)
for n, (need, f) in A.items():
    if all(has(c) for c in need): FNS[n] = f
SUBSELF |= {'h1', 'h2'}
def frame(n, t): return sc.frame(n, t)
