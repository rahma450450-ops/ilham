# python pack_sfx.py <folder wav> <keluaran assets/sfx>: pangkas, MP3, gabung jadi sfx.mp3 + sfx.json
import sys, json, subprocess, os, numpy as np, wave
from concurrent.futures import ThreadPoolExecutor
S, O = sys.argv[1], sys.argv[2]; L = json.load(open(f'{S}/list.json')); os.makedirs(O, exist_ok=True)
def rd(p):
    w = wave.open(p); n, c, sw, sr = w.getnframes(), w.getnchannels(), w.getsampwidth(), w.getframerate(); b = w.readframes(n)
    if sw == 2: x = np.frombuffer(b, '<i2').astype('f4') / 32768
    elif sw == 3: a = np.frombuffer(b, 'u1').reshape(-1, 3); x = ((a[:, 0].astype('i4') | a[:, 1].astype('i4') << 8 | a[:, 2].astype('i4') << 16) << 8 >> 8).astype('f4') / 8388608
    else: x = np.frombuffer(b, '<f4')
    return x.reshape(-1, c), sr
def job(it):
    name, kind = it; x, sr = rd(f'{S}/{name}.wav'); loop = name.startswith(('amb_', 'mus_')) or name in ('engine', 'generator', 'heli', 'radio_noise', 'horn')
    if not loop:
        e = np.abs(x).max(1); pk = e.max(); i = np.argmax(e > pk * 0.01); i = max(0, i - int(sr * 0.004)); k = len(e) - np.argmax(e[::-1] > pk * 0.0016); x = x[i:min(len(x), k + int(sr * 0.03))]; f = int(sr * 0.02); x = x.copy(); x[-f:] *= np.linspace(1, 0, f)[:, None]
    st = x.shape[1] == 2 and (loop or name in ('explosion', 'title') or name.startswith(('thunder', 'sting', 'z_horde')))
    if not st: x = x.mean(1, keepdims=True)
    br = '112k' if st else ('80k' if name.startswith(('st_', 'ui_', 'z_step')) else '96k')
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', str(x.shape[1]), '-i', '-', '-ar', '44100', '-codec:a', 'libmp3lame', '-b:a', br, '-f', 'mp3', '-'], input=x.astype('<f4').tobytes(), capture_output=True); assert p.returncode == 0, p.stderr
    return name, p.stdout, round(len(x) / sr, 3), int(loop)
items = [(k, v) for k, v in (L.items() if isinstance(L, dict) else L)]
with ThreadPoolExecutor(4) as ex: R = list(ex.map(job, items))
o, idx = 0, {}; f = open(f'{O}/sfx.mp3', 'wb')
for n, b, d, l in R: f.write(b); idx[n] = [o, len(b), d] + ([1] if l else []); o += len(b)
f.close(); json.dump(idx, open(f'{O}/sfx.json', 'w'), separators=(',', ':')); print(len(R), 'suara', round(o / 1e6, 2), 'MB'); print([ (n, round(len(b) / 1e3)) for n, b, d, l in sorted(R, key=lambda r: -len(r[1]))[:12]])
