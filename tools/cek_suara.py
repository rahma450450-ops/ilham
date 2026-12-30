"""Cek kejelasan suara dengan pengenal ucapan (faster-whisper): python cek_suara.py model/ folder/ bagian/jumlah"""
import sys, json, glob, re, difflib, subprocess, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[1], device='cpu', compute_type='int8', cpu_threads=1); d = sys.argv[2]; a, b = map(int, sys.argv[3].split('/')); only = set(sys.argv[4].split(',')) if len(sys.argv) > 4 else None
N = {}; [N.update({k: v['n'] for k, v in json.load(open(f)).items()}) for f in sorted(glob.glob(d + '/info_*.json'))]; out = {}
A = dict(zip('0123456789', 'nol satu dua tiga empat lima enam tujuh delapan sembilan'.split()))
def cl(s): s = re.sub(r'\d', lambda x: ' ' + A[x[0]] + ' ', s.lower()); return re.sub(r'(.)\1+', r'\1', re.sub(r'[^a-z]', '', s))
for i, k in enumerate(sorted(N)):
    if i % b != a or (only and k not in only): continue
    s, _ = m.transcribe(np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/{k}.wav', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout, '<f4'), language='en' if k == 'ep4_8' else 'id', beam_size=2, condition_on_previous_text=False, without_timestamps=True); h = ' '.join(x.text for x in s); out[k] = [round(difflib.SequenceMatcher(None, cl(N[k]), cl(h), autojunk=False).ratio(), 2), h.strip()]
json.dump(out, open(f'{d}/asr_{a}.json', 'w'), ensure_ascii=False)
