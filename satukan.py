#!/usr/bin/env python3
"""python3 satukan.py membuat dua berkas:
- orang/model.js: tiga model orang (.glb) sebagai skrip, karena sebagian tempat tidak mau mengirim .glb
- traktor-bugis.html: seluruh permainan dalam satu berkas, bisa dimainkan tanpa internet"""
import base64, json, pathlib, re
A = pathlib.Path(__file__).parent
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
orang = {f'orang/{p.name}': b64(p) for p in sorted((A / 'orang').glob('*.glb'))}
(A / 'orang/model.js').write_text('// Dibuat oleh satukan.py dari berkas .glb di folder ini\nwindow.ASET = Object.assign(window.ASET || {}, ' + json.dumps(orang, indent=0) + ');\n')
h = (A / 'index.html').read_text()
h = re.sub(r'url\((font/[^)]+)\)', lambda m: f"url(data:font/woff2;base64,{b64(A / m[1])})", h)
aset = {str(p.relative_to(A)): b64(p) for d in ('tex', 'sfx') for p in sorted((A / d).iterdir())}
skrip = lambda m: '<script>\n' + (A / m[1]).read_text().replace('</script', '<\\/script') + '\n</script>'
h = re.sub(r'<script src="([^"]+)"></script>', skrip, h)
h = h.replace('<div id="tirai"></div>', '<div id="tirai"></div>\n<script>window.ASET=' + json.dumps(aset) + '</script>', 1)
(A / 'traktor-bugis.html').write_text(h)
print(f"traktor-bugis.html {len(h) / 1e6:.1f} MB")
