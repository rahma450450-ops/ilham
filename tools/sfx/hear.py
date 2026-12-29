"""Dengar hasil render dengan model pendengar earshot. python hear.py <folder_wav> <keluaran.json> nama=deskripsi ..."""
import sys, os, json
from earshot import api
W, out, res = sys.argv[1], sys.argv[2], {}
for a in sys.argv[3:]:
    n, d = a.split('=', 1); f = os.path.join(W, n + '.wav')
    try:
        r = api.match(f, d); res[n] = {k: r.get(k) for k in ('z', 'verdict', 'score') if k in r} | {'q': d}
    except Exception as e: res[n] = {'err': str(e)[:200]}
    print(n, res[n], flush=True)
json.dump(res, open(out, 'w'))
