# Catatan Diskusi

## 2026-12-26: Instalasi plugin `claude-code-setup`

- Perintah `/plugin install claude-code-setup@claude-plugins-official` **gagal**: `/plugin` tidak tersedia di sesi cloud.
- Hasil cek: plugin **belum terinstal**.
- Plugin yang sudah aktif di sesi: `muapi-ai-fight-scene`, `ponytail`, `anime-pixel-hemat`, `unreal-engine-skills-for-claude-code`.
- `claude-code-setup` (buatan Anthropic, v1.0.1) ada di katalog Anthropic Directory. Fungsinya: menganalisis codebase lalu merekomendasikan hooks, skills, MCP server, dan subagent.
- Kartu instal sudah ditampilkan di chat.
- File `point.md` ini disimpan di branch `claude/determined-keller-hsztbh`.

## Langkah berikutnya

1. Klik instal di kartu tersebut.
2. Mulai sesi baru kalau plugin belum muncul di sesi ini.
3. Repo `ilham` masih kosong (hanya `README.md`), jadi rekomendasi plugin baru berguna setelah ada kode.

---

# Proyek Anime Web "SS+" (mulai 2026-12-30)

## Permintaan
- Anime animasi di web, grafik bagus, gerakan & pose pertarungan bagus, tanpa bug.
- Dialog diganti suara pakai TTS gratis open source.
- Gaya 2D/3D ditentukan Claude. Durasi 24 menit. Naskah: Epi 1, 2, 4, 5, 6, 7 + sistem kartu monster (**Epi 3 tidak ada di naskah**).
- Koreksi user: jangan pakai model jadi, tokohnya harus dibuat dari kode.

## Keputusan
- **Gaya: 3D cel-shaded (3D rasa anime)**, digambar langsung di browser (three.js, ES module, tanpa build).
- **Tokoh, monster, latar, efek: 100% dari kode** (24 tokoh, 2 jenis monster, 13 latar).
- **Gerakan**: data gerak `open-vrma` (Quaternius & KayKit CC0, CMU mocap) + pose kunci buatan sendiri. Hanya gerakan, bukan model.
- **Suara**: Supertonic 3 (OpenRAIL-M), 266 dialog, tiap tokoh suaranya beda.
- **Musik**: 18 lagu dikomposisi dari kode (`tools/musik.py`) lalu FluidSynth + FluidR3 GM. **Efek bunyi**: disintesis dari nol (`tools/bunyi.py`).
- Durasi tepat 1440 detik (24:00), 360 shot. Posisi "Epi 3" diisi pelajaran sistem kartu Pak Runuzo.
- Hin didesain sebagai cewek (naskah hanya bilang "adik"), bisa diganti di `js/cast.js`.
- Koreografi pertarungan Episode 7 ditambah 8 shot supaya aksinya lebih ramai.

## Susunan file
- `index.html` + `js/main.js`: halaman dan pemutar (putar, geser, episode, subtitle, kualitas otomatis, layar penuh).
- `data/story1.js`, `data/story2.js`: naskah + arahan kamera/pose/efek tiap shot. **Ubah cerita di sini.**
- `js/film.js`: menyusun garis waktu. `js/show.js`: menggambar film pada detik t.
- `js/chara.js`, `cast.js`, `face.js`: tokoh. `js/monster.js`: monster. `js/sets.js`: latar. `js/acts.js`: pose.
- `audio/*.mp3`: suara jadi per bab. `img/`: poster dan potret (dibuat `tools/potret.mjs`).

## Cara membuat ulang audio (kalau naskah berubah)
1. `node tools/naskah.mjs` -> naskah.json, lalu `tools/suara.py` (TTS) -> folder wav.
2. `tools/paket_suara.py` -> `data/suara.json`.
3. `node tools/waktu.mjs > waktu.json`, `python3 tools/musik.py mus`.
4. `python3 tools/campur.py waktu.json <wav> mus audio`.

## Cara cek
- `node tools/valid.mjs` (nama & durasi), `bash tools/cek.sh` (sintaks), `node tools/uji.mjs <folder> desktop|hp|lompat|jam` (pemutar).
- Coba lokal: `python3 -m http.server` di folder repo lalu buka `http://localhost:8000`.

## Status
- [x] Cerita, tokoh, latar, monster, efek, kamera, suara, musik, campuran audio, halaman pemutar.
- [x] Tes: lompat waktu, sambungan antarbab, jeda, layar penuh HP, dialog terdengar jelas di campuran.
- [x] Cek akhir: 360 shot tergambar tanpa error, urutan pertarungan dicek per frame.
- [x] Halaman jadi, link privat: https://claude.ai/artifact/HPYZhgZY6h5JUKTJCErEwQ (slug 84b8088c-79f3-4ff5-96dc-341ff8469fbf).

## MP4 (permintaan terbaru: "gua suruh lu mp4")
- Hasil akhir harus berkas MP4, bukan cuma halaman web. 1280x720, 24 fps, subtitle menempel di gambar, suara AAC.
- Rekam: `H=720 SH=1024 CRF=19 node tools/rekam.mjs <folder> x 4` (sekitar 1,5 jam tanpa kartu grafis, bisa dilanjutkan bila terputus karena disimpan per shot).
- Gabung: `python3 tools/gabung.py <folder> <batas.json> <keluar.mp4> <bab|semua> [kbps]`.
- [x] Pembuka jadi MP4. [ ] Episode 1 sampai penutup. [ ] Satu berkas utuh 24 menit.

## Lanjutan kalau mau
- Permintaan awal dan pesan "Jgan pake Gitu lu bikin karakter nya aja pake kode" terkirim dua kali dengan isi sama; sudah dikerjakan (semua tokoh dibentuk dari kode, bukan model jadi). Kalau maksudnya justru tokoh dari kode itu jelek, langkah berikutnya: ganti ke model jadi yang lisensinya bebas.
- Belum dites di HP/kartu grafis sungguhan; kualitas gambar turun otomatis kalau berat.
- Kirim naskah Epi 3 asli untuk mengisi celah antara Epi 2 dan 4.
- Naskah Epi 8 (Episode 7 berhenti menggantung).
- Ganti desain Hin atau suara tokoh bila tidak cocok.

Branch kerja: `claude/inspiring-gates-19emzg`.
