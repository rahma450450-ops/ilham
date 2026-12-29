# Tekstur noise kecil: bluenoise 64x64 RGBA (void-and-cluster) + noise ubin 256x256 RGBA. python build_noise.py <keluaran>
import sys, numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
O = sys.argv[1]; N = 64
def vac(seed):
    rng = np.random.default_rng(seed); s = 1.9; x = np.minimum(np.arange(N), N - np.arange(N)); G = np.exp(-(x[:, None]**2 + x[None]**2) / (2 * s * s)); F = np.fft.fft2(G)
    n1 = N * N // 10; pts = rng.permutation(N * N)[:n1]; B = np.zeros(N * N, bool); B[pts] = True
    en = lambda B: np.real(np.fft.ifft2(np.fft.fft2(B.reshape(N, N)) * F)).ravel()
    R = lambda i: np.roll(np.roll(G, i // N, 0), i % N, 1).ravel()
    E = en(B)
    while True:
        a = np.where(B, E, -1e9).argmax(); B[a] = False; E -= R(a); b = np.where(B, 1e9, E).argmin(); B[b] = True; E += R(b)
        if a == b: break
    rank = np.zeros(N * N, int); P = B.copy(); e = en(P)
    for r in range(n1 - 1, -1, -1): a = np.where(P, e, -1e9).argmax(); P[a] = False; e -= R(a); rank[a] = r
    P = B.copy(); e = en(P)
    for r in range(n1, N * N): b = np.where(P, 1e9, e).argmin(); P[b] = True; e += R(b); rank[b] = r
    return (rank.reshape(N, N) + 0.5) / (N * N)
def grad(n, f, rng):  # noise gradien berulang
    a = rng.random((f, f)) * 2 * np.pi; g = np.stack([np.cos(a), np.sin(a)], -1); u = np.arange(n) * f / n; i = u.astype(int); t = u - i; w = t * t * t * (t * (t * 6 - 15) + 10)
    X, Y = np.meshgrid(i, i); tx, ty = np.meshgrid(t, t); wx, wy = np.meshgrid(w, w); d = lambda ox, oy: (g[(Y + oy) % f, (X + ox) % f] * np.stack([tx - ox, ty - oy], -1)).sum(-1)
    return (d(0, 0) * (1 - wx) + d(1, 0) * wx) * (1 - wy) + (d(0, 1) * (1 - wx) + d(1, 1) * wx) * wy
def fbm(n, f, o, rng, ridge=False): s = sum((lambda q: (1 - np.abs(q) * 2.6) if ridge else q)(grad(n, f * 2**k, rng)) * 0.55**k for k in range(o)); return s
def cell(n, f, rng):
    p = rng.random((f, f, 2)); u = np.arange(n) * f / n; X, Y = np.meshgrid(u, u); D = []
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1): ix, iy = X.astype(int) + ox, Y.astype(int) + oy; q = p[iy % f, ix % f]; D.append(np.hypot(ix + q[..., 0] - X, iy + q[..., 1] - Y))
    D = np.sort(np.stack(D), 0); return D[1] - D[0]
eq = lambda x: (np.argsort(np.argsort(x.ravel())) / (x.size - 1)).reshape(x.shape)  # ratakan histogram
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: B = np.stack(list(ex.map(vac, range(4))), -1)
    Image.fromarray((B * 255.99).astype('u1'), 'RGBA').save(f'{O}/bn.png'); r = np.random.default_rng(5); n = 256
    A = np.stack([eq(fbm(n, 4, 6, r)), eq(fbm(n, 8, 5, r)), np.clip(cell(n, 14, r) * 2.2, 0, 1), eq(fbm(n, 32, 3, r))], -1); Image.fromarray((A * 255.99).astype('u1'), 'RGBA').save(f'{O}/nz.png'); print('ok')
