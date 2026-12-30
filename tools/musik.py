#!/usr/bin/env python3
"""Musik latar SS+: dikomposisi dari kode (MIDI) lalu dirender FluidSynth + FluidR3 GM.
Pakai: python3 tools/musik.py <folder keluaran> [nama lagu ...]"""
import struct, sys, os, subprocess, random, re
from concurrent.futures import ThreadPoolExecutor
NOTE = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def pc(s): return (NOTE[s[0]] + s.count('#') - s[1:].count('b')) % 12
def nn(s): m = re.match(r'([A-G][#b]*)(-?\d)', s); return pc(m[1]) + 12 * (int(m[2]) + 1)
Q = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'M7': [0, 4, 7, 11], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7], 'add9': [0, 4, 7, 14], 'madd9': [0, 3, 7, 14], 'dim': [0, 3, 6], 'dim7': [0, 3, 6, 9], 'aug': [0, 4, 8], '5': [0, 7], 'm6': [0, 3, 7, 9], '6': [0, 4, 7, 9]}
def ch(s):
    b = None
    if '/' in s: s, b = s.split('/')
    m = re.match(r'([A-G][#b]?)(.*)', s); r = pc(m[1]); return r, [(r + i) for i in Q[m[2]]], pc(b) if b else r
class Song:
    def __init__(s, name, bpm, seed=1): s.name, s.bpm, s.ev, s.ins, s.r, s.end = name, bpm, [], {}, random.Random(seed), 0
    def inst(s, c, prog, vol=90, pan=64, rev=50, cho=0): s.ins[c] = (prog, vol, pan, rev, cho); return c
    def n(s, c, t, d, p, v, hum=1):
        v = int(max(1, min(127, v + s.r.randint(-5, 5) * hum))); t = max(0, t + s.r.uniform(-.008, .008) * hum); s.ev.append((t, 1, c, int(p), v)); s.ev.append((t + max(.05, d), 0, c, int(p), 0)); s.end = max(s.end, t + d)
    def voic(s, c, lo): # susunan nada rapat di atas lo
        r, ns, b = ch(c); return sorted(lo + (x - lo) % 12 for x in ns)
    def pad(s, c, t, chords, lo=55, v=60, bar=4, ov=.1, oct2=False):
        for i, x in enumerate(chords):
            for p in s.voic(x, lo):
                s.n(c, t + i * bar, bar + ov, p, v)
                if oct2: s.n(c, t + i * bar, bar + ov, p + 12, v - 14)
    def bass(s, c, t, chords, pat='x.......', lo=33, v=88, bar=4, oct_=None, leg=.9):
        st = bar / len(pat)
        for i, x in enumerate(chords):
            r, _, b = ch(x); p = lo + (b - lo) % 12
            for k, q in enumerate(pat):
                if q == '.': continue
                L = 1
                while k + L < len(pat) and pat[k + L] == '-': L += 1
                if q == '-': continue
                s.n(c, t + i * bar + k * st, st * L * leg, p + {'x': 0, 'o': 12, '5': 7, 'l': -12}.get(q, 0), v + (6 if k == 0 else 0))
    def arp(s, c, t, chords, pat, lo=60, v=66, bar=4, leg=1.0, acc=4):
        st = bar / len(pat)
        for i, x in enumerate(chords):
            V = s.voic(x, lo); V = V + [p + 12 for p in V] + [p + 24 for p in V]
            for k, q in enumerate(pat):
                if q == '.': continue
                s.n(c, t + i * bar + k * st, st * leg, V[int(q, 16)], v + (10 if k % acc == 0 else 0))
    def hit(s, c, t, chords, pat, lo=52, v=84, bar=4, leg=.7, pw=False):
        st = bar / len(pat)
        for i, x in enumerate(chords):
            r, _, b = ch(x); V = [lo + (r - lo) % 12] if pw else s.voic(x, lo); V = [V[0], V[0] + 7, V[0] + 12] if pw else V
            for k, q in enumerate(pat):
                if q in '.-': continue
                L = 1
                while k + L < len(pat) and pat[k + L] == '-': L += 1
                for j, p in enumerate(V): s.n(c, t + i * bar + k * st + (j * .012 if not pw else 0), st * (L if L > 1 else leg), p, v + (8 if q == 'X' else -12 if q == 'm' else 0))
    def mel(s, c, t, line, v=88, tr=0, leg=.96):
        for w in line.split():
            if w == '|': continue
            p, d = w.split(':'); d = float(d)
            if p != '-':
                for q in p.split('+'): s.n(c, t, d * leg, nn(q) + tr, v)
            t += d
        return t
    def dr(s, t, bars, v=92, bar=4, **k): # K=36 S=38 H=42 O=46 C=49 R=51 T=45 L=41 M=48 X=39 B=37 G=40
        m = dict(K=36, S=38, H=42, O=46, C=49, R=51, T=45, L=41, M=48, X=39, B=37, G=40, W=76, A=54, J=70)
        for b in range(bars):
            for n, pat in k.items():
                st = bar / len(pat)
                for i, q in enumerate(pat):
                    if q != '.': s.n(9, t + b * bar + i * st, .1, m[n], v + dict(x=0, X=16, o=-26, g=-44).get(q, 0) - (12 if n in 'HOR' else 0), .6)
    def timp(s, c, t, pat, p=38, v=95, st=.25):
        for i, q in enumerate(pat):
            if q != '.': s.n(c, t + i * st, st * 2, p + (7 if q == 'h' else 0), v if q in 'Xh' else v - 25)
    def roll(s, c, t, d, p, v0, v1, st=.125):
        n = int(d / st)
        for i in range(n): s.n(c, t + i * st, st * 1.5, p, v0 + (v1 - v0) * i / n)
    def midi(s, path):
        tpq = 480; tr = []; e = [(0, b'\xff\x51\x03' + struct.pack('>I', int(6e7 / s.bpm))[1:])]
        for c, (p, vol, pan, rev, cho) in s.ins.items(): e += [(0, bytes([0xC0 | c, p])), (0, bytes([0xB0 | c, 7, vol])), (0, bytes([0xB0 | c, 10, pan])), (0, bytes([0xB0 | c, 91, rev])), (0, bytes([0xB0 | c, 93, cho]))]
        for t, on, c, p, v in sorted(s.ev, key=lambda x: (x[0], x[1])): e.append((int(t * tpq), bytes([(0x90 if on else 0x80) | c, max(0, min(127, p)), v])))
        out, last = b'', 0
        for t, m in e:
            d = t - last; last = t; b = [d & 127]; d >>= 7
            while d: b.append(128 | (d & 127)); d >>= 7
            out += bytes(reversed(b)) + m
        out += b'\x00\xff\x2f\x00'; open(path, 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, tpq) + b'MTrk' + struct.pack('>I', len(out)) + out)
# Tema utama SS+: motif naik A-C-E lalu turun, dipakai ulang di banyak lagu
TEMA = 'E5:1 A5:1.5 G5:.5 E5:1 | D5:.5 E5:.5 G5:1 E5:2 | C5:1 E5:1.5 D5:.5 C5:1 | B4:.5 C5:.5 D5:1 B4:2 | E5:1 A5:1.5 G5:.5 E5:1 | G5:.5 A5:.5 B5:1 C6:2 | B5:1 A5:1 G5:.5 A5:.5 E5:1 | A5:4'
TEMA_P = 'E5:2 A5:2 | G5:1 E5:3 | C5:2 E5:2 | D5:1 B4:3 | E5:2 A5:2 | B5:1 C6:3 | B5:1.5 A5:.5 G5:1 E5:1 | A4:4'
S = {}
def lagu(f): S[f.__name__] = f; return f
@lagu
def op():
    s = Song('op', 148.148, 3); P = s.inst(0, 0, 96, 60, 70); St = s.inst(1, 48, 78, 74, 80); G = s.inst(2, 30, 70, 30, 30); G2 = s.inst(3, 29, 66, 98, 30); Bs = s.inst(4, 34, 100, 64, 20); L = s.inst(5, 56, 92, 64, 60); Br = s.inst(6, 61, 84, 50, 60); Gl = s.inst(7, 9, 70, 80, 80); Vi = s.inst(8, 48, 86, 88, 70); s.inst(9, 0, 110, 64, 30)
    a = ['FM7', 'G', 'Em7', 'Am', 'FM7', 'G', 'Am', 'Am', 'F', 'G']; s.arp(P, 0, a, '0123421. '.strip().replace('.', '3'), 57, 58, leg=2); s.pad(St, 8, a[2:], 60, 46); s.mel(P, 0, 'A5:2 C6:2 | B5:1 G5:3 | G5:2 B5:2 | A5:1 E5:3 | A5:2 C6:2 | D6:1 B5:3 | C6:2 B5:1 G5:1 | A5:4', 70); s.mel(Gl, 32, 'C6:.5 A5:.5 F5:.5 A5:.5 C6:1 A5:1 | D6:.5 B5:.5 G5:.5 B5:.5 D6:1 G6:1', 60); s.roll(9, 36, 4, 38, 20, 110, .25); s.dr(36, 1, C='...............x', K='x...x...x.x.x.x.')
    t = 40; b = ['F', 'G', 'Em', 'Am', 'F', 'G', 'Am', 'C/G', 'F', 'G']; s.hit(G, t, b, 'X-mmX-mmX-mmX-X-', 40, 88, pw=True, leg=.5); s.hit(G2, t, b, 'X-------X---X---', 52, 74); s.bass(Bs, t, b, 'xxxxxxxxxxxxxxox', 28, 98, leg=.8); s.mel(L, t, 'A5:.75 A5:.75 C6:1.5 B5:.5 A5:.5 | B5:1.5 G5:.5 D5:1 G5:1 | G5:.75 G5:.75 B5:1.5 A5:.5 G5:.5 | A5:1.5 E5:.5 C5:1 E5:1 | F5:.75 A5:.75 C6:1 D6:.5 C6:1 | D6:1.5 B5:.5 G5:1 B5:1 | C6:1 B5:.5 A5:.5 E5:1 A5:1 | G5:1 A5:.5 B5:.5 C6:2 | A5:.5 C6:.5 F6:1 E6:.5 D6:.5 C6:1 | D6:1 B5:1 D6:1 E6:1', 100); s.mel(Vi, t, 'C5:4 D5:4 B4:4 C5:4 A4:4 B4:4 C5:4 E5:4 F5:4 G5:2 A5:1 B5:1', 78, 12); s.dr(t, 9, K='x..x..x.x..x..x.', S='....X.......X..o', H='x.x.x.x.x.x.x.x.'); s.dr(t, 1, C='X...............'); s.dr(t + 16, 1, C='X...............'); s.dr(t + 32, 1, C='X...............'); s.dr(t + 36, 1, K='x...x...x...x...', S='X.X.X.XXXXXXXXXX', T='........x.x.....', L='............x.x.')
    t = 80; s.pad(St, t, ['A'], 57, 100, 8, 0, True); s.pad(Br, t, ['A'], 57, 108, 7, 0); s.bass(Bs, t, ['A'], 'x-------', 28, 110, 8); s.hit(G, t, ['A'], 'X---------------', 45, 100, 8, pw=True); s.dr(t, 1, C='X.......', K='X.......', S='X.......'); s.timp(s.inst(10, 47, 110, 64, 70), t, 'X.......', 45, 115); s.arp(Gl, t, ['A', 'A'], '0123456787654321', 69, 70); return s, 92
@lagu
def tenang():
    s = Song('tenang', 84, 5); P = s.inst(0, 0, 88, 58, 75); St = s.inst(1, 49, 70, 72, 90); F = s.inst(2, 73, 74, 46, 80); B = s.inst(3, 32, 80, 64, 40); H = s.inst(4, 46, 66, 88, 80); G = s.inst(5, 24, 62, 36, 60); a = ['CM7', 'G/B', 'Am7', 'Em7', 'FM7', 'C/E', 'Dm7', 'Gsus4']; s.arp(P, 0, a * 3, '02431243', 55, 54, leg=2.2); s.pad(St, 0, a * 3, 60, 42); s.bass(B, 32, a * 2, 'x---..5-', 31, 62); s.mel(F, 32, 'G5:1.5 E5:.5 G5:1 B5:1 | D6:2 B5:2 | C6:1.5 B5:.5 A5:1 E5:1 | G5:4 | A5:1.5 G5:.5 F5:1 A5:1 | G5:2 E5:2 | F5:1 E5:1 D5:1 F5:1 | G5:4', 66); s.mel(P, 64, TEMA_P.replace('A4:4', 'G4:4'), 62, 0); s.arp(H, 64, a, '01234567', 60, 48, leg=2); s.arp(G, 32, a * 2, '0.2.1.3.', 52, 48, leg=2); return s, 96
@lagu
def misteri():
    s = Song('misteri', 72, 7); St = s.inst(0, 44, 72, 40, 90); C = s.inst(1, 42, 80, 80, 70); Ce = s.inst(2, 8, 74, 90, 100); Ch = s.inst(3, 52, 62, 64, 100); Pz = s.inst(4, 45, 70, 40, 80); T = s.inst(5, 47, 88, 64, 80); a = ['Am', 'Am', 'Fm', 'Fm', 'Dm6', 'Dm6', 'E', 'E']; s.pad(St, 0, a * 2, 57, 44); s.bass(C, 0, a * 2, 'x-------', 33, 66); s.arp(Ce, 0, a * 2, '0.5.3.1.4.2.....', 72, 50, leg=2); s.pad(Ch, 32, a, 60, 44); s.arp(Pz, 32, a, '0...1...2...1.0.', 52, 54); s.mel(C, 32, 'A3:3 B3:1 | C4:4 | C4:3 G#3:1 | F3:4 | D4:3 F4:1 | B3:4 | G#3:2 B3:2 | E3:4', 74, 12); [s.timp(T, i * 16, 'X...o...........', 33, 62) for i in range(4)]; return s, 64
@lagu
def sedih():
    s = Song('sedih', 66, 9); P = s.inst(0, 0, 92, 58, 85); V = s.inst(1, 40, 80, 80, 95); C = s.inst(2, 42, 74, 44, 80); St = s.inst(3, 49, 70, 64, 95); a = ['Am', 'F', 'C', 'G/B', 'Am', 'Dm7', 'Esus4', 'E']; s.arp(P, 0, a * 2, '02452542', 48, 54, leg=2.5); s.mel(P, 0, TEMA_P, 66); s.pad(St, 16, a[4:] + a, 57, 44); s.mel(V, 32, TEMA_P.replace('A4:4', 'G#5:2 A5:2'), 76); s.bass(C, 16, a[4:] + a, 'x-------', 33, 60); return s, 64
@lagu
def tegang():
    s = Song('tegang', 116, 11); O = s.inst(0, 48, 84, 44, 55); C = s.inst(1, 42, 92, 80, 50); T = s.inst(2, 47, 100, 64, 70); H = s.inst(3, 60, 78, 50, 80); Tr = s.inst(4, 44, 66, 90, 80); Pz = s.inst(5, 45, 76, 36, 60); Ta = s.inst(6, 116, 100, 64, 60); s.inst(9, 0, 84, 64, 40); a = ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E']; ost = '0.001.002.001.0.'; s.arp(C, 0, a * 4, ost, 45, 74, leg=.5); s.arp(O, 32, a * 3, ost.replace('1', '2').replace('0', '1'), 57, 62, leg=.5); s.bass(C, 0, a * 4, 'x---....', 33, 72)
    for i in range(16): s.timp(T, i * 8, 'X......o....X.o.X...............'[:32], 33 if i % 4 < 3 else 40, 82)
    s.mel(H, 32, 'A4:3 C5:1 | E5:4 | F5:3 E5:1 | C5:4 | D5:3 F5:1 | A5:4 | G#5:2 B5:2 | E5:4', 72); s.pad(Tr, 64, a * 2, 69, 48); s.arp(Pz, 64, a * 2, '4...3...2...3...', 60, 62); s.mel(H, 96, 'E5:2 A5:2 | G5:1 E5:3 | F5:2 A5:2 | C6:4 | A5:2 F5:2 | D5:4 | E5:2 G#5:2 | B5:4', 82); s.dr(64, 16, H='o.o.o.o.o.o.o.o.', B='....o.......o...'); [s.timp(Ta, 64 + i * 4, 'X.....X...X.....', 45, 84) for i in range(16)]; return s, 128
@lagu
def tarung1():
    s = Song('tarung1', 152, 13); G = s.inst(0, 30, 74, 34, 25); B = s.inst(1, 34, 100, 64, 15); O = s.inst(2, 48, 88, 84, 50); Br = s.inst(3, 61, 88, 54, 55); T = s.inst(4, 47, 100, 64, 60); G2 = s.inst(5, 30, 62, 94, 25); s.inst(9, 0, 112, 64, 25); a = ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'Dm', 'E']; s.hit(G, 0, a * 3, 'XmmXmmX-XmmXmmXm', 40, 84, pw=True, leg=.4); s.hit(G2, 32, a * 2, 'X-------X-------', 45, 74, pw=True); s.bass(B, 0, a * 3, 'xxxxxxxxxxxxxxox', 28, 96, leg=.6); s.arp(O, 0, a * 3, '2121343221213454', 60, 72, leg=.6); s.mel(Br, 32, 'A4:1.5 C5:1.5 E5:1 | D5:1.5 C5:1.5 A4:1 | C5:1.5 F5:1.5 A5:1 | G5:1.5 D5:1.5 B4:1 | A4:1.5 E5:1.5 A5:1 | G5:1 E5:1 C5:1 A4:1 | F5:1.5 A5:1.5 D5:1 | E5:1 G#5:1 B5:2', 92); s.mel(Br, 64, TEMA, 94); s.dr(0, 24, K='x..x..x.x.x..x..', S='....X.......X..o', H='x.x.x.x.x.x.x.x.'); [s.dr(i * 16, 1, C='X...............') for i in range(6)]; [s.timp(T, i * 16 + 12, 'X.X.XXXXX.X.XXXX', 45, 88) for i in range(6)]; return s, 96
@lagu
def keren():
    s = Song('keren', 104, 15); B = s.inst(0, 38, 98, 64, 20); G = s.inst(1, 28, 78, 36, 40); Br = s.inst(2, 61, 88, 74, 50); St = s.inst(3, 48, 70, 90, 60); G2 = s.inst(4, 30, 60, 50, 30); E = s.inst(5, 4, 66, 90, 60); s.inst(9, 0, 108, 64, 30); a = ['Am', 'Am', 'Dm7', 'E7'] * 2; s.bass(B, 0, a * 3, 'x..x..o.x.x..o5.', 33, 96, leg=.7); s.hit(G, 0, a * 3, '..X.m.X..mX.X.m.', 57, 70, leg=.4); s.hit(E, 0, a * 3, 'X-----..X-----..', 60, 52); s.mel(Br, 16, '-:1.5 A4:.5 C5:.5 D5:.5 E5:1 | G5:.5 E5:.5 D5:.5 C5:.5 A4:2 | -:1.5 D5:.5 F5:.5 G5:.5 A5:1 | G#5:.5 E5:.5 D5:.5 B4:.5 E5:2 | -:1.5 A4:.5 C5:.5 D5:.5 E5:1 | A5:.5 G5:.5 E5:.5 G5:.5 A5:2 | F5:1 E5:1 D5:1 C5:1 | B4:2 E4:2', 88); s.pad(St, 32, a * 2, 64, 54); s.mel(Br, 64, TEMA, 86); s.hit(G2, 48, a[4:] + a, 'X-------X--X----', 40, 74, pw=True); s.dr(0, 24, K='x..x..x...x..x..', S='....X..o.o..X...', H='xoxoxoxoxoxoxoxo'); return s, 96
@lagu
def mimpi():
    s = Song('mimpi', 60, 17); P = s.inst(0, 89, 80, 64, 110); Ch = s.inst(1, 91, 74, 50, 120); M = s.inst(2, 10, 80, 84, 110); H = s.inst(3, 46, 66, 40, 110); V = s.inst(4, 53, 70, 70, 120); B = s.inst(5, 43, 78, 64, 80); a = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'F', 'Gm', 'Asus4']; s.pad(P, 0, a * 2, 50, 58); s.pad(Ch, 0, a * 2, 62, 46); s.arp(M, 0, a * 2, '0.3.5.4.2.6.4.1.', 74, 50, leg=3); s.arp(H, 32, a, '01234543', 57, 46, leg=3); s.mel(V, 32, 'D5:3 F5:1 | D5:4 | Bb4:3 D5:1 | C#5:4 | A5:3 G5:1 | F5:4 | G5:2 Bb5:2 | A5:4', 72); s.bass(B, 0, a * 2, 'x-------', 26, 66); return s, 64
@lagu
def ceria():
    s = Song('ceria', 122, 19); Pz = s.inst(0, 45, 88, 40, 50); F = s.inst(1, 73, 82, 80, 60); Cl = s.inst(2, 71, 72, 50, 50); B = s.inst(3, 32, 88, 64, 30); X = s.inst(4, 13, 74, 92, 50); U = s.inst(5, 24, 70, 34, 40); s.inst(9, 0, 82, 64, 30); a = ['C', 'Am', 'F', 'G', 'C', 'A7', 'Dm', 'G']; s.hit(U, 0, a * 2, '..X...X...X...X.', 57, 60, leg=.5); s.bass(B, 0, a * 2, 'x...5...', 31, 78, leg=.6); s.arp(Pz, 0, a * 2, '0.2.1.2.3.2.1.2.', 60, 62, leg=.4); s.mel(F, 0, 'E5:.75 G5:.25 C6:.5 B5:.5 G5:1 E5:1 | A5:.75 C6:.25 E6:.5 D6:.5 C6:2 | A5:.5 C6:.5 A5:.5 F5:.5 A5:1 C6:1 | B5:.5 G5:.5 A5:.5 B5:.5 G5:2 | E5:.75 G5:.25 C6:.5 B5:.5 C6:1 G5:1 | C#6:.5 A5:.5 E5:.5 G5:.5 A5:2 | F5:.5 A5:.5 D6:1 C6:.5 B5:.5 A5:1 | G5:.5 A5:.5 B5:.5 D6:.5 C6:1 -:1', 78, 0, .8); s.mel(X, 32, 'C6:.5 -:.5 G5:.5 E5:.5 C6:.5 -:.5 E6:1 | C6:.5 -:.5 A5:.5 E5:.5 C6:2 | A5:.5 -:.5 C6:.5 F6:.5 E6:1 C6:1 | D6:.5 B5:.5 G5:.5 B5:.5 D6:2 | E6:.5 -:.5 C6:.5 G5:.5 E6:1 C6:1 | C#6:.5 -:.5 E6:.5 G6:.5 E6:2 | F6:.5 D6:.5 A5:.5 D6:.5 F6:1 D6:1 | B5:.5 D6:.5 G6:.5 B5:.5 C6:2', 74, 0, .6); s.arp(Cl, 32, a, '2...1...', 55, 54); s.dr(0, 16, K='x.......x.......', B='....x.......x..o', J='o.o.o.o.o.o.o.o.'); return s, 64
@lagu
def kepsek():
    s = Song('kepsek', 68, 21); O = s.inst(0, 19, 72, 64, 90); Ch = s.inst(1, 52, 84, 60, 100); C = s.inst(2, 43, 96, 64, 60); T = s.inst(3, 47, 110, 64, 90); Bl = s.inst(4, 14, 74, 84, 110); Br = s.inst(5, 57, 78, 40, 80); Tr = s.inst(6, 44, 62, 90, 90); a = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', 'Edim', 'A']; s.bass(C, 0, a * 3, 'x-----x-', 26, 84); s.pad(Ch, 0, a * 3, 53, 60); s.pad(O, 32, a * 2, 50, 48); [s.timp(T, i * 4, 'X..............o', 38, 88) for i in range(24)]; s.mel(Bl, 0, 'D4:8 A3:8 D4:8 A3:8', 70); s.mel(Br, 32, 'D3:3 E3:1 | F3:4 | Bb3:3 A3:1 | A3:4 | D3:2 F3:2 | G3:2 Bb3:2 | E3:2 G3:2 | A3:4', 78); s.pad(Tr, 64, a, 69, 46); return s, 96
@lagu
def konyol():
    s = Song('konyol', 108, 23); Fg = s.inst(0, 70, 92, 56, 40); Tu = s.inst(1, 58, 84, 64, 35); Pz = s.inst(2, 45, 84, 40, 50); Cl = s.inst(3, 71, 78, 84, 50); X = s.inst(4, 13, 66, 90, 50); s.inst(9, 0, 80, 64, 30); a = ['Am', 'E7', 'Am', 'Am', 'Dm', 'Am', 'B7', 'E7']; s.bass(Tu, 0, a * 2, 'x...5...', 31, 78, leg=.5); s.hit(Pz, 0, a * 2, '..x...x.', 57, 62, leg=.4); s.mel(Fg, 0, 'A3:.5 -:.5 C4:.5 -:.5 E4:.5 D#4:.5 E4:1 | D4:.5 -:.5 B3:.5 -:.5 G#3:1 E3:1 | A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 -:.5 A3:.5 -:.5 | C4:.5 B3:.5 A3:1 -:2 | D4:.5 -:.5 F4:.5 -:.5 A4:.5 G#4:.5 A4:1 | E4:.5 -:.5 C4:.5 -:.5 A3:1 E4:1 | D#4:.5 F#4:.5 A4:.5 F#4:.5 D#4:1 B3:1 | E4:.5 F4:.5 E4:.5 D4:.5 B3:.5 G#3:.5 E3:1', 86, 0, .7); s.mel(Cl, 32, 'E5:.5 -:.5 A5:.5 -:.5 C6:.5 B5:.5 A5:1 | G#5:.5 B5:.5 D6:.5 B5:.5 G#5:1 E5:1 | A5:.5 -:.5 E5:.5 -:.5 C5:.5 E5:.5 A5:1 | -:2 E5:.5 D#5:.5 E5:1 | F5:.5 -:.5 A5:.5 -:.5 D6:1 A5:1 | C6:.5 B5:.5 A5:.5 G5:.5 E5:1 C5:1 | D#5:.5 F#5:.5 B5:1 A5:1 F#5:1 | G#5:1 B5:.5 G#5:.5 E5:2', 76, 0, .7); s.arp(X, 32, a, '4.......2.......', 69, 56); s.dr(0, 16, W='x.....o.x...o...', J='..o...o...o...o.', K='x.......x.......'); return s, 64
@lagu
def tarung2():
    s = Song('tarung2', 164, 25); G = s.inst(0, 30, 78, 32, 20); G2 = s.inst(1, 30, 70, 96, 20); B = s.inst(2, 34, 102, 64, 10); L = s.inst(3, 81, 66, 70, 50); O = s.inst(4, 48, 74, 84, 50); s.inst(9, 0, 114, 64, 20); a = ['Em', 'Em', 'C', 'D', 'Em', 'G', 'Am', 'B']; s.hit(G, 0, a * 3, 'XmXmmXmmXmXmmXmX', 40, 88, pw=True, leg=.4); s.hit(G2, 0, a * 3, 'X-----X---X-----', 40, 78, pw=True); s.bass(B, 0, a * 3, 'xxxxxxxxxxxxxxxx', 28, 98, leg=.6); s.mel(L, 32, 'E5:.5 G5:.5 B5:1 A5:.5 G5:.5 E5:1 | D5:.5 E5:.5 G5:1 E5:2 | E5:.5 G5:.5 C6:1 B5:.5 G5:.5 E5:1 | F#5:1 A5:1 D6:2 | B5:.5 A5:.5 G5:1 E5:1 G5:1 | B5:1 D6:1 G5:2 | C6:.5 B5:.5 A5:1 E5:1 A5:1 | B5:1 D#6:1 F#6:2', 86); s.arp(O, 64, a, '2343234323432343', 64, 72, leg=.6); s.dr(0, 24, K='x.x..x.xx.x..x..', S='....X.......X...', H='x.x.x.x.x.x.x.x.'); [s.dr(i * 16, 1, C='X.......X.......') for i in range(6)]; return s, 96
@lagu
def bos():
    s = Song('bos', 88, 27); C = s.inst(0, 43, 100, 64, 50); Ch = s.inst(1, 52, 96, 60, 90); Br = s.inst(2, 57, 92, 44, 70); O = s.inst(3, 48, 82, 84, 60); T = s.inst(4, 47, 112, 64, 80); Ta = s.inst(5, 116, 112, 64, 60); H = s.inst(6, 60, 88, 80, 80); s.inst(9, 0, 96, 64, 50); a = ['Cm', 'Cm', 'Ab', 'G', 'Cm', 'Fm', 'Ddim', 'G']; s.arp(C, 0, a * 2, '0.00..0.0.00..1.', 36, 84, leg=.6); s.arp(O, 0, a * 2, '0121012101210121', 55, 62, leg=.6); s.pad(Ch, 0, a * 2, 60, 72); s.mel(Br, 0, 'C3:3 D3:1 | Eb3:4 | Ab3:3 G3:1 | G3:4 | C4:2 G3:2 | F3:2 Ab3:2 | D3:2 F3:2 | G3:4', 92); s.mel(H, 32, 'C5:3 D5:1 | Eb5:4 | C5:3 Eb5:1 | D5:4 | Eb5:2 G5:2 | Ab5:2 F5:2 | D5:2 Ab4:2 | G4:2 B4:2', 88); [s.timp(Ta, i * 4, 'X..X..X.X..XX.X.', 41, 98) for i in range(16)]; [s.timp(T, i * 8, 'X.......o.......X.......X.X.XXXX', 36, 96) for i in range(8)]; [s.dr(i * 16, 1, C='X...............') for i in range(4)]; return s, 64
@lagu
def bos2():
    s = Song('bos2', 156, 29); G = s.inst(0, 30, 74, 30, 25); B = s.inst(1, 34, 98, 64, 15); O = s.inst(2, 48, 88, 84, 55); Ch = s.inst(3, 52, 98, 60, 90); Br = s.inst(4, 61, 92, 50, 60); T = s.inst(5, 47, 108, 64, 70); Ta = s.inst(6, 116, 106, 64, 50); G2 = s.inst(7, 30, 66, 98, 25); s.inst(9, 0, 112, 64, 30); a = ['Cm', 'Cm', 'Ab', 'Bb', 'Cm', 'Eb', 'Fm', 'G']; s.hit(G, 0, a * 5, 'XmmXmmXmXmmXmmX-', 36, 86, pw=True, leg=.4); s.hit(G2, 32, a * 4, 'X-------X---X---', 43, 70, pw=True); s.bass(B, 0, a * 5, 'xxxxxxxxxxxxxxox', 28, 96, leg=.6); s.arp(O, 0, a * 5, '0121242101213454', 60, 74, leg=.6); s.pad(Ch, 0, a * 5, 60, 80); s.mel(Br, 32, 'C5:1.5 Eb5:1.5 G5:1 | F5:1 Eb5:1 D5:1 C5:1 | C5:1.5 Eb5:1.5 Ab5:1 | F5:1.5 D5:1.5 Bb4:1 | G5:1.5 Eb5:1.5 C5:1 | Bb5:2 G5:2 | Ab5:1.5 G5:.5 F5:1 Ab5:1 | G5:2 B5:2', 96); s.mel(Br, 96, TEMA, 98, 3); s.dr(0, 40, K='x..x..x.x.x..x..', S='....X.......X..o', H='x.x.x.x.x.x.x.x.'); [s.dr(i * 16, 1, C='X...............') for i in range(10)]; [s.timp(T, i * 16 + 12, 'X.X.XXXXX.X.XXXX', 36, 92) for i in range(10)]; [s.timp(Ta, i * 8, 'X..X..X.X.......X..X..X.X.X.X.X.', 43, 88) for i in range(20)]; return s, 160
@lagu
def tragis():
    s = Song('tragis', 58, 31); St = s.inst(0, 49, 86, 64, 100); Ch = s.inst(1, 53, 74, 56, 110); P = s.inst(2, 0, 88, 56, 95); V = s.inst(3, 40, 82, 82, 100); C = s.inst(4, 42, 84, 44, 90); a = ['Cm', 'Ab', 'Eb', 'Bb', 'Cm', 'Fm', 'G', 'G']; s.pad(St, 0, a * 2, 55, 58); s.pad(Ch, 16, a[4:] + a, 60, 50); s.arp(P, 0, a * 2, '0.2.4.2.', 48, 50, leg=3); s.mel(V, 0, TEMA_P, 78, 3); s.mel(C, 32, TEMA_P, 80, -9); s.mel(V, 32, 'G5:4 | C6:4 | Bb5:3 G5:1 | F5:4 | Eb5:3 G5:1 | Ab5:4 | G5:2 F5:2 | D5:2 B4:2', 74); return s, 64
@lagu
def ed():
    s = Song('ed', 100, 33); G = s.inst(0, 25, 82, 44, 60); P = s.inst(1, 0, 82, 78, 70); St = s.inst(2, 48, 72, 64, 80); B = s.inst(3, 33, 88, 64, 30); F = s.inst(4, 73, 80, 60, 80); Gl = s.inst(5, 9, 58, 88, 90); s.inst(9, 0, 82, 64, 40); a = ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C/B', 'F']; s.hit(G, 0, a, 'X--mX-mXX--mX-mX', 52, 62, leg=.9); s.mel(F, 0, TEMA, 78); s.pad(St, 0, a, 60, 52); s.bass(B, 0, a, 'x---..xx----x---', 28, 78); s.arp(P, 0, a, '0.2.3.2.4.3.2.3.', 60, 50, leg=2); s.dr(0, 9, K='x.....x.x.......', B='....x.......x...', H='o.o.o.o.o.o.o.o.'); s.pad(St, 36, ['C'], 60, 66, 5, 0, True); s.hit(G, 36, ['Cadd9'], 'X---------------', 48, 76, 5); s.arp(Gl, 36, ['C'], '01234567', 72, 60); s.bass(B, 36, ['C'], 'x---', 28, 84, 5); return s, 41
@lagu
def judul():
    s = Song('judul', 112, 35); Pz = s.inst(0, 45, 90, 44, 60); Gl = s.inst(1, 9, 72, 84, 80); B = s.inst(2, 32, 86, 64, 30); C = s.inst(3, 71, 76, 74, 60); St = s.inst(4, 48, 62, 60, 80); s.inst(9, 0, 78, 64, 40); a = ['F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C']; s.arp(Pz, 0, a, '0.2.3.2.1.2.3.2.', 57, 60, leg=.5); s.bass(B, 0, a, 'x...5...', 31, 74, leg=.6); s.mel(C, 0, 'A4:.5 C5:.5 F5:1 E5:.5 C5:.5 A4:1 | B4:.5 D5:.5 G5:1 D5:2 | E5:.5 G5:.5 C6:1 B5:.5 G5:.5 E5:1 | C5:1 E5:1 A4:2 | A4:.5 C5:.5 F5:1 A5:1 F5:1 | G5:.5 A5:.5 B5:1 G5:2 | C6:4 | -:4', 72, 0, .85); s.pad(St, 0, a, 60, 40); s.arp(Gl, 0, a, '4.......5.......', 72, 50, leg=2); s.dr(0, 7, B='....o.......o...', J='o.o.o.o.o.o.o.o.'); return s, 32
@lagu
def judul7():
    s = Song('judul7', 60, 37); P = s.inst(0, 0, 90, 60, 100); C = s.inst(1, 42, 86, 64, 90); Ch = s.inst(2, 52, 66, 64, 110); s.pad(Ch, 0, ['Cm', 'Ab', 'Fm', 'G'], 60, 46); s.mel(P, 0, 'G5:2 C6:2 | Bb5:1 G5:3 | Ab5:2 F5:2 | D5:4', 60); s.bass(C, 0, ['Cm', 'Ab', 'Fm', 'G'], 'x-------', 36, 62); return s, 16
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); L = sys.argv[2:] or list(S)
    def go(n):
        s, beats = S[n](); m = f'{out}/{n}.mid'; s.midi(m); subprocess.run(['fluidsynth', '-ni', '-g', '.55', '-r', '44100', '-o', 'synth.chorus.active=0', '-o', 'synth.reverb.room-size=.72', '-o', 'synth.reverb.level=.7', '-F', f'{out}/{n}.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', m], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); return n, round(beats * 60 / s.bpm, 4)
    with ThreadPoolExecutor(3) as ex: R = dict(ex.map(go, L))
    import json; p = f'{out}/panjang.json'; J = json.load(open(p)) if os.path.exists(p) else {}; J.update(R); json.dump(J, open(p, 'w')); print(J)
