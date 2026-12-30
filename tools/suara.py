"""Membuat semua suara tokoh dengan Supertonic 3 (open source, OpenRAIL-M) di CPU.
python tools/suara.py naskah.json model/ keluar/ [bagian/jumlah] -> keluar/<kunci>.wav + data durasi"""
import json, re, subprocess, sys, os, zlib
import numpy as np, soundfile as sf
from supertonic import TTS
naskah, model, out = sys.argv[1:4]; part, nparts = map(int, (sys.argv[4] if len(sys.argv) > 4 else '0/1').split('/')); only = set(sys.argv[5].split(',')) if len(sys.argv) > 5 else None
SEED = int(os.environ.get('SEED', '0')); os.makedirs(out, exist_ok=True)
# tokoh: campuran suara dasar, geser (k = ukuran tubuh + nada, p = nada saja dalam semiton), laju
VO = {
 'narator': ({'F2': .55, 'F4': .45}, 1.07, .4, 1.06), 'ham': ({'M4': .8, 'M1': .2}, 1.0, 0, 1.0), 'hin': ({'F4': .6, 'F2': .4}, 1.045, 0, 1.0),
 'ronan': ({'M2': .55, 'M1': .45}, .98, 0, 1.08), 'kenji': ({'M1': .75, 'M4': .25}, 1.0, -.3, 1.03), 'miyu': ({'F5': .7, 'F3': .3}, 1.03, 0, .97), 'kaito': ({'M1': 1}, 1.05, .3, 1.08),
 'sota': ({'M1': .6, 'M3': .4}, 1.02, .4, 1.05), 'takeshi': ({'M4': .5, 'M2': .5}, .97, 0, 1.0), 'nana': ({'F1': 1}, 1.02, .2, 1.07), 'sakura': ({'F2': .5, 'F1': .5}, 1.0, 0, 1.0), 'hina': ({'F2': .8, 'F4': .2}, 1.08, .4, .98),
 'mei': ({'F4': .5, 'F1': .5}, 1.05, 0, 1.0), 'aiko': ({'F1': .6, 'F5': .4}, 1.03, 0, 1.03), 'yuki': ({'F2': .6, 'F3': .4}, 1.05, .3, 1.05), 'zosen': ({'M3': .7, 'M5': .3}, 1.0, .3, 1.03),
 'ryo': ({'M3': .65, 'M1': .35}, 1.02, .5, 1.05), 'shizuka': ({'F3': .7, 'F5': .3}, 1.0, 0, 1.0), 'hayato': ({'M4': .6, 'M5': .4}, 1.0, .3, 1.0), 'airi': ({'F5': .5, 'F4': .5}, 1.02, .2, .98), 'toma': ({'M3': .8, 'M2': .2}, .98, -.5, .97),
 'kurogane': ({'M5': 1}, .97, 0, 1.0), 'aoi': ({'F3': 1}, 1.0, 0, 1.0), 'runuzo': ({'M2': .6, 'M4': .4}, .97, -.3, 1.0), 'kepsek': ({'M5': .8, 'M2': .2}, .91, -.6, .95), 'alarm': ({'F1': .5, 'F3': .5}, 1.0, 0, 1.02), 'monster': ({'M5': 1}, .74, -1.5, .92) }
EXS = {'teriak': 1.10, 'marah': 1.07, 'berapi': 1.07, 'kaget': 1.08, 'takut': 1.03, 'sedih': .95, 'lemas': .92, 'tidur': .9, 'gelap': .96, 'datar': .97, 'nangis': .96, 'sakit': .95}
KATA = [(r'\b1C-07\b', 'satu Ce nol tujuh'), (r'\b3SS\+', 'tiga Es Es Plus'), (r'\bSS\+', 'Es Es Plus'), (r'\bWC\b', 'we ce'), (r'\bSD\b', 'es de'), (r'\b1-nya\b', 'satunya'), (r'\b2014\b', 'dua ribu empat belas'), (r'\b250\b', 'dua ratus lima puluh'), (r'\b500\b', 'lima ratus'), (r'\b120\b', 'seratus dua puluh'), (r'\b14\b', 'empat belas'), (r'\b10\b', 'sepuluh'),
 (r'\bLow\b', 'Lou'), (r'\bMedium\b', 'Midium'), (r'\bHigh\b', 'Hai'), (r'Power(…?) Trubes', r'Pawer\1 Trubes'), (r'\bOverlapping\b|\boverlapping\b', 'overleping'), (r'\bO+R+A+H+\b', 'Oraaaah'), (r'\bOrra+h+', 'Oraaaah'), (r'\bAAARGH\b', 'Aaaargh'), (r'\bRonan-kun\b', 'Ronan kun'), (r'\bnon-talent\b', 'non talen'), (r'\bdamage\b', 'demej'), (r'\bsupport\b', 'saport'), (r'\bskors\b', 'skors')]
ANGKA = dict(zip('0123456789', 'nol satu dua tiga empat lima enam tujuh delapan sembilan'.split())); HURUF = {'A': 'A', 'B': 'Be', 'C': 'Ce', 'D': 'De', 'E': 'E', 'F': 'Ef', 'G': 'Ge', 'J': 'Je', 'S': 'Es'}
def norm(t):
    for a, b in KATA: t = re.sub(a, b, t)
    t = re.sub(r'\b(\d)([ABCS])\b', lambda m: ANGKA[m[1]] + ' ' + HURUF[m[2]], t); t = re.sub(r'\b(\d)\b', lambda m: ANGKA[m[1]], t)
    t = re.sub(r'(?<=Kartu )([A-F])\b', lambda m: HURUF[m[1]], t); t = re.sub(r'(?<=Kelas )([A-C])\b|(?<=Peringkat )([A-F])\b', lambda m: HURUF[m[0]], t); t = re.sub(r'\b([B-HJ])\b(?=[ ,.;:!?]|$)', lambda m: HURUF.get(m[1], m[1]), t)
    t = t.replace('……', '…').replace('—', '…').replace('‘', '').replace('’', '').replace('~', ''); t = re.sub(r'^…', '', t.strip()); t = re.sub(r'([?!])\1+', r'\1', t).replace('?!', '?!'); return t.strip()
def f0(x, sr):
    x = x[::4]; s = sr // 4; r = []
    for i in range(0, len(x) - 1200, 900):
        w = x[i:i + 1200]
        if np.sqrt((w ** 2).mean()) < .03: continue
        w = w - w.mean(); a = np.correlate(w, w, 'full')[1199:]; lo, hi = s // 420, s // 65; k = lo + a[lo:hi].argmax()
        if a[k] > .4 * a[0]: r.append(s / k)
    return float(np.median(r)) if r else 0
def ff(x, sr, chain):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-af', chain, '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-'], input=x.astype('<f4').tobytes(), capture_output=True); assert p.returncode == 0, p.stderr; return np.frombuffer(p.stdout, '<f4').copy()
def trim(x, sr, th=.012, pre=.02, post=.09):
    e = np.convolve(np.abs(x), np.ones(441) / 441, 'same'); i = np.where(e > th * max(1e-3, e.max()) * 2)[0]
    return x[max(0, i[0] - int(pre * sr)):i[-1] + int(post * sr)] if len(i) else x
tts = TTS(model_dir=model, auto_download=False, intra_op_num_threads=1, inter_op_num_threads=1) if nparts > 1 else TTS(model_dir=model, auto_download=False, intra_op_num_threads=4)
base = {v: tts.get_voice_style(voice_name=v) for v in ['M1', 'M2', 'M3', 'M4', 'M5', 'F1', 'F2', 'F3', 'F4', 'F5']}
def style(mix):
    import copy; s = copy.copy(base[next(iter(mix))]); s.ttl = sum(base[v].ttl * w for v, w in mix.items()).astype(np.float32); s.dp = sum(base[v].dp * w for v, w in mix.items()).astype(np.float32); return s
def say(who, text, ex, whisper, key):
    mix, k, p, rate = VO[who]; sp = 1.06 * rate * EXS.get(ex, 1) * (.95 if whisper else 1); sr = tts.sample_rate; np.random.seed((zlib.crc32(key.encode()) + SEED * 7919) & 0xffffffff)
    parts = re.split(r'(“[^”]+”)', text); xs = []
    for q in parts:
        if not q.strip(): continue
        en = q.startswith('“'); w, _ = tts.synthesize(q.strip('“”') if en else norm(q), voice_style=style(mix), lang='en' if en else 'id', speed=(sp * .95 if en else sp) / k, total_steps=12, silence_duration=.22); xs += [trim(np.asarray(w).squeeze(), sr), np.zeros(int(.22 * sr))]
    x = np.concatenate(xs[:-1]).astype(np.float32); ch = []
    if k != 1: ch.append(f'asetrate={int(sr * k)},aresample={sr}')
    if p: ch.append(f'rubberband=pitch={2 ** (p / 12):.5f}:formant=preserved')
    ch.append('highpass=f=70'); ch.append('equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3200:t=q:w=1:g=2')
    if ex in ('teriak', 'marah') and who not in ('monster', 'kepsek'): ch.append('equalizer=f=1800:t=q:w=.9:g=3.5,acompressor=threshold=-20dB:ratio=4:attack=4:release=80:makeup=2')
    else: ch.append('acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120')
    if whisper: ch.append('highpass=f=220,equalizer=f=5000:t=q:w=.8:g=4')
    if who == 'monster': ch.append('chorus=.7:.9:45|60:.4|.32:.25|.4:2|1.3,acrusher=level_in=1:level_out=1:bits=9:mode=log:mix=.18,bass=g=7:f=110,aecho=.8:.6:60|140:.3|.2')
    if who == 'alarm': ch.append('highpass=f=420,lowpass=f=3400,acrusher=bits=10:mix=.15,aecho=.8:.7:120|260:.35|.2')
    if who == 'kepsek': ch.append('bass=g=3:f=130,aecho=.9:.5:38|70:.14|.08')
    x = ff(x, sr, ','.join(ch)); x = trim(x, sr, post=.3 if who in ('monster', 'alarm', 'kepsek') else .09)
    act = np.abs(x) > .02 * np.abs(x).max(); rms = np.sqrt((x[act] ** 2).mean()); tgt = {'teriak': .16, 'marah': .14}.get(ex, .115) * (.62 if whisper else 1); x = x * tgt / rms; pk = np.abs(x).max(); x = np.tanh(x / .95) * .95 if pk > .9 else x
    n = int(.008 * sr); x[:n] *= np.linspace(0, 1, n); x[-n * 4:] *= np.linspace(1, 0, n * 4); return x.astype(np.float32), sr
if __name__ == '__main__':
    L = json.load(open(naskah)); info = {}
    for i, l in enumerate(L):
        if i % nparts != part or (only and l['k'] not in only): continue
        who = 'narator' if l['who'] == 'narator' else l['who']
        if who == 'hamhin':
            a, sr = say('ham', l['text'], l['ex'], 0, l['k']); b, _ = say('hin', l['text'], l['ex'], 0, l['k'] + 'b'); n = max(len(a), len(b)); x = np.zeros(n, np.float32); x[:len(a)] += a * .7; x[:len(b)] += b * .7
        else: x, sr = say(who, l['text'], l['ex'], l['whisper'], l['k'])
        sf.write(f"{out}/{l['k']}.wav", x, sr, subtype='PCM_16'); info[l['k']] = dict(d=round(len(x) / sr, 3), f0=round(f0(x, sr)), n=norm(l['text']))
    json.dump(info, open(f'{out}/info_{part}_{SEED}.json', 'w'), ensure_ascii=False)
    print(part, len(info), 'baris', round(sum(v['d'] for v in info.values()), 1), 'detik')
