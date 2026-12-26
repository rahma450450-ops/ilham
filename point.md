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

# Game voli "SKYBALL: Langit Lapangan"

## Permintaan awal (2026-12-26)
Game voli realistis, 5 servis (1 skyball 7–21 m), kamera FPP 3D, pemain banyak + libero, ekspresi marah/kaget/komedi, buat tim sendiri, ada story, SFX dari earshot, gaya smash & servis random, karakter anime dengan baju realistis, cinematic saat servis, lapangan di luar.

## Keputusan
- Three.js 0.184 disimpan di `vendor/`, tanpa bundler. Buka lewat server statis: `python3 -m http.server` lalu `http://localhost:8000`.
- "7m–21m" ditafsirkan sebagai **tinggi puncak skyball** (tahan tombol makin lama = makin tinggi). HUD menampilkan tinggi dan jarak.
- SFX: library **earshot** karya Leon Lin (MIT) diambil dari paket npm `@storytype/sounds-earshot`.
- Karakter: 10 model dari sampel VRoid CC0, baju/celana/sepatu dibuat sendiri lewat `tools/build_chars.py`.
- Latar: panorama HDR Poly Haven (CC0): kampung, taman, kota, stadion.
- Aturan: rally point, selisih 2, rotasi 6 posisi, libero otomatis ganti middle di baris belakang.
- Story 4 bab: Pasar Pagi, Elang Pesisir, Baja Utara, final Raja Langit.

## Peta berkas
- `js/match.js` otak reli dan AI, `js/ball.js` fisika bola, `js/anim.js` animasi, `js/avatar.js` karakter, `js/kit.js` jersey, `js/world.js` venue, `js/audio.js` suara, `js/fx.js` efek, `js/teams.js` data tim.
- Tes aturan tanpa grafik: `node --import ./tools/test/hooks.mjs tools/test/sim.mjs 20 skilled .6,.6`.
