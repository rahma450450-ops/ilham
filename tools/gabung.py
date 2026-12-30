"""Gabung potongan rekaman + suara jadi MP4: python3 tools/gabung.py <folder rekam> <batas.json> <keluar.mp4> <bab,bab,...|semua> [kbps video]
Tanpa kbps: video disalin apa adanya. Dengan kbps: disandikan ulang dua tahap supaya ukuran berkas pas."""
import json, os, subprocess, sys
D, B, OUT, BAB = sys.argv[1:5]; K = sys.argv[5] if len(sys.argv) > 5 else None
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = json.load(open(B)); P, E = J['potongan'], J['bab']
ids = [e['id'] for e in E] if BAB == 'semua' else BAB.split(','); pakai = [e for e in E if e['id'] in ids]; fps = J['fps']
import math; r = lambda x: math.ceil(x * fps - 1e-6); seg = [i for i, (a, b) in enumerate(P) if any(r(e['t0']) <= a and b <= r(e['t1']) for e in pakai)]
n = sum(P[i][1] - P[i][0] for i in seg); assert n == sum(r(e['t1']) - r(e['t0']) for e in pakai), 'potongan tidak pas dengan bab'
L = OUT + '.daftar.txt'; open(L, 'w').write(''.join(f"file '{os.path.abspath(D)}/{i:04d}.mp4'\n" for i in seg))
wav = OUT + '.wav'; a = ['ffmpeg', '-v', 'error', '-y']
for e in pakai: a += ['-i', f"{root}/audio/{e['id']}.mp3"]
f = ''.join(f"[{i}]aresample=48000,apad,atrim=0:{e['t1'] - e['t0']:.5f},asetpts=PTS-STARTPTS[a{i}];" for i, e in enumerate(pakai)) + ''.join(f'[a{i}]' for i in range(len(pakai))) + f'concat=n={len(pakai)}:v=0:a=1[o]'
subprocess.run(a + ['-filter_complex', f, '-map', '[o]', wav], check=True)
IN = ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', L]; X = ['-c:v', 'copy']
if K:
    X = ['-c:v', 'libx264', '-preset', os.environ.get('PRESET', 'medium'), '-tune', 'animation', '-b:v', K + 'k', '-maxrate', str(int(K) * 4) + 'k', '-bufsize', str(int(K) * 8) + 'k', '-pix_fmt', 'yuv420p', '-passlogfile', OUT + '.log']
    if os.environ.get('TINGGI'): X += ['-vf', f"scale=-2:{os.environ['TINGGI']}:flags=lanczos"]
    subprocess.run(IN + X + ['-pass', '1', '-an', '-f', 'null', '-'], check=True); X += ['-pass', '2']
subprocess.run(IN + ['-i', wav, '-map', '0:v', '-map', '1:a'] + X + ['-c:a', 'aac', '-b:a', os.environ.get('AUDIO', '128k'), '-movflags', '+faststart', '-metadata', 'title=SS+', OUT], check=True)
for x in os.listdir(os.path.dirname(os.path.abspath(OUT))):
    if x.startswith(os.path.basename(OUT) + '.'): os.remove(os.path.join(os.path.dirname(os.path.abspath(OUT)), x))
print(OUT, n, 'frame', round(os.path.getsize(OUT) / 1048576, 1), 'MB')
