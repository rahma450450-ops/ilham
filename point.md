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

## Status (2026-12-26): bisa dimainkan
Sudah jadi dan diuji:
- Laga penuh sampai skor akhir di 4 lapangan luar: kampung, taman, kota, stadion.
- 5 servis: Bawah, Float, Jump Float, Jump Topspin, Skyball (7-21 m), plus tombol Acak.
- Gaya smash acak tiap pukulan, jurus saat bar Semangat penuh, cut-in wajah, tayangan ulang.
- Sinematik servis, perkenalan tim, reaksi marah/kaget/nangis/komedi, balon kata.
- Mode cerita 4 bab dengan dialog, cabang menang/kalah, dan tamat.
- Tim Sendiri: nama, warna, 8 motif, 7 pemain (nama, nomor, posisi, karakter, rambut, kulit), pilih pemain yang dikendalikan. Tersimpan di browser.
- Kontrol keyboard/mouse dan sentuh. Kualitas grafik otomatis turun kalau perangkat pelan.

Batasan uji: hanya di Chromium tanpa GPU. Belum dicoba di HP asli, Safari, atau GPU sungguhan; rasa main dan tingkat kesulitan belum dinilai manusia.

## Kamera (permintaan "Tambahin kamera orang ke 2")
- Tiga kamera: ke-1 (mata pemain), ke-2 (dari sisi lawan, menghadap pemain kita, ada panah kuning), ke-3 (dari belakang). Ke-3 adalah tambahan karena "orang ke-2" bisa berarti dua hal.
- Ganti: tombol C, tombol kamera kanan atas, atau Pengaturan > Kamera. Pilihan tersimpan.
- Gerak dan bidikan mengikuti arah layar di semua kamera. Kode: `outside()` di `js/game.js`.

## Link main
- Artifact: https://claude.ai/artifact/8kHD3hXCLqRBaFZ72yqUuE (privat, hanya akun pemilik).
- Berkas model `.bin` tidak dikirim ke pengunjung link publik, jadi game tidak akan jalan untuk mereka. Untuk dibagikan ke teman, pakai hosting statis seperti GitHub Pages dari repo ini.
- Kode: branch `claude/exciting-johnson-scr7nz`.

## Cara main
- Gerak WASD/panah atau jempol kiri. Aksi: Spasi/klik/tombol merah. Tipuan: F/tombol TIP. Pilih servis 1-5. Jeda: Esc.
- Servis: tahan lalu lepas di zona hijau. Skyball: makin lama ditahan makin tinggi.
- Smash: tekan sekali untuk lompat, sekali lagi saat cincin pas dengan bola.
- Kalau terlalu susah: Pengaturan > Bantuan "Penuh" dan Lawan "Santai".

## Ide lanjutan
- Suara karakter (teriakan) khusus, main berdua online, turnamen liga, model pemain tambahan.

## Peta berkas
- `js/match.js` otak reli dan AI, `js/ball.js` fisika bola, `js/anim.js` animasi, `js/avatar.js` karakter, `js/kit.js` jersey, `js/world.js` venue, `js/audio.js` suara, `js/fx.js` efek, `js/teams.js` data tim.
- Tes aturan tanpa grafik: `node --import ./tools/test/hooks.mjs tools/test/sim.mjs 20 skilled .6,.6`.
