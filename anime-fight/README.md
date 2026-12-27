# ARKA × KALA: Benturan Terakhir

Animasi pertarungan 3D bergaya anime, 2 menit (1920×1080, 24 fps, 50 adegan), dibuat sepenuhnya dengan kode.

Video jadi: `ARKA-x-KALA.mp4` (63 MB).

- `src/`: film (Three.js + three-vrm). Koreografi, kamera, dan efek tiap adegan ada di `shots.js`.
- `tools/render.cjs`: render frame demi frame di Chromium headless. `tools/server.mjs`: server file statis.
- `tools/bvh2clip.py`: konversi mocap BVH menjadi klip gerakan. `tools/audio.py`: musik dan efek suara (disintesis, disinkronkan dari daftar kejadian film).

## Render ulang
`W` = folder kerja berisi `models/`, `clips/`, `fonts/`; `NPM` = folder dengan `three`, `@pixiv/three-vrm`, `esbuild`.
```
src/build.sh $NPM $W
node tools/server.mjs $W 8123 &
cd $W/..                                                  # jalur keluaran relatif terhadap folder ini
node <repo>/anime-fight/tools/render.cjs events w/events.json
node <repo>/anime-fight/tools/render.cjs seq w/frames 0 2880 1920 1080   # bisa dilanjutkan kalau terputus
python3 <repo>/anime-fight/tools/audio.py w/events.json w/score.wav
ffmpeg -i w/score.wav -af "bass=g=-3.5:f=110,treble=g=3.5:f=2500,volume=-1dB,aresample=192000,alimiter=limit=0.84:level=false:attack=3:release=60,aresample=48000" w/master.wav
ffmpeg -framerate 24 -i w/frames/%05d.jpg -i w/master.wav -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart film.mp4
```

## Sumber aset (tidak disertakan di repo ini)
- Model karakter VRM: `HairSample_Male` dan `Sakurada_Fumiriya` (VRoid, CC0) dari `madjin/vrm-samples`, diwarnai ulang.
- Gerakan dasar: CMU Graphics Lab Motion Capture Database (bebas dipakai), versi BVH dari `una-dinosauria/cmu-mocap`.
- Font: Anton dan Inter (SIL OFL). Musik dan efek suara: asli, disintesis oleh `audio.py`.
