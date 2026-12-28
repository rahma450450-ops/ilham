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

## 2026-12-28: Animasi 5 menit "DAHYAST: UNIVERSAL DESTRUCTION" (Garron Ti vs SFIGH)

- Permintaan: video anime battle 5 menit dari naskah 5 scene + 2 gambar karakter (Garron Ti = pria zirah hitam petir ungu, SFIGH = samurai oni berkepala tiga: biru, abu, merah).
- Format dipilih: 16:9, 1280x720, 24 fps, 300 detik, dialog bahasa Indonesia + subtitle.
- ElevenLabs: video AI butuh paket berbayar, jadi hanya dipakai untuk 10 kalimat suara Garron (suara "Ganesh", model eleven_v4).
- Gambar shot baru dibuat lokal: Animagine XL 4.0 + SDXL-Lightning 8 langkah (LoRA 0.8, CFG 1.8), 1344x768.
- Suara SFIGH dan suara misterius: Piper bahasa Indonesia, diturunkan nadanya dan dilapis.
- Gerakan: karakter dipotong per lapisan, kamera, mulut, petir, tebasan, pecahan layar, semuanya lewat skrip Python.
- Kode ada di folder `dahyast/` (`timeline.py` = daftar 65 shot, `scenes.py` = isi tiap shot, `render.py` + `final.sh` = render dan gabung). Gambar, suara, dan video tidak disimpan di sini karena repo ini publik; dikirim lewat chat.
- Gambar shot: 33 gambar baru selesai. Untuk shot aksi SFIGH dipakai gambar asli dari user (rig tiga kepala), karena hasil AI kurang mirip.
- Kredit ElevenLabs terpakai 230 dari 250 (angka 239 yang sempat disebut di chat salah).
- Lisensi: suara ElevenLabs paket gratis dan suara Piper Indonesia (dataset CC BY-NC-SA 4.0) tidak boleh untuk komersial. Kalau video mau dimonetisasi, ganti suaranya. Musik dan efek suara dibuat sendiri.
- Kelemahan yang diketahui: beberapa kalimat SFIGH kurang jelas didengar karena suaranya sangat berat; subtitle menutupinya.

- **Status: video selesai.** `dahyast.mp4` (184 MB) dan `dahyast_ringan.mp4` (51 MB): 300 detik, 7200 frame, 1280x720, audio -14,6 LUFS. Bagian hitam 3:18-3:26 disengaja (naskah: tidak ada suara, cahaya, dimensi).

### Cara melanjutkan di akun lain

1. Unduh `dahyast.mp4` dari chat, dan siapkan dua gambar karakter asli.
2. Berikan file ini + folder `dahyast/`. Ganti teks/durasi/suara di `timeline.py`, ganti gambar gerak di `scenes.py`.
3. Gambar AI (`gen/`) dan suara (`audio/`) harus dibuat ulang dengan `sdrun2.py` + `segall.py` dan `voices.py`, karena tidak ada di repo.
4. Render: `python3 render.py 4`, lalu `./final.sh`. Satu shot saja: `python3 render.py 1 nama_shot`.
5. Ide lanjutan: episode 2 (siapa suara misterius, apakah SFIGH benar-benar mati), versi 9:16 untuk TikTok/Shorts, suara SFIGH yang lebih jelas.

## 2026-12-28 (lanjutan): versi 2, animasi sungguhan

- User menolak versi 1 karena hanya gambar yang digerakkan kamera. Versi 2: tubuh karakter benar-benar bergerak.
- Mesin: model video terbuka Wan 2.2 TI2V-5B varian Turbo (4 langkah), jalan di CPU. Satu klip 49 frame 832x480 sekitar 3 menit; total 62 klip, sekitar 3 jam.
- Cara kerja: `kf.py` membuat gambar kunci (frame pertama), `mkjobs.py` berisi prompt gerak tiap klip, `prep.py` meng-encode, `vgen.py` membuat klip ke `vid/`, `anim.py` menyusun klip + efek + teks per shot, lalu `render.py` + `final.sh`.
- Uji awal bagus: SFIGH (gambar asli user) ketiga kepalanya bergerak, Garron berjalan dan memukul.
- **Status: ditolak user** ("jelek banget"). Jangan kembali ke video AI.

## 2026-12-28 (lanjutan): versi 3, animasi 3D anime lewat kode

- Permintaan user: buat pakai kode, cari pose supaya tidak kaku, waktu 30 menit, grafik harus bagus.
- Mesin: three.js + three-vrm (gaya cel-shading dengan garis tepi) di Chromium tanpa layar. Karakter 3D bergerak dengan pose hasil rekaman gerak (mocap): pukulan, tendangan, tebasan, menghindar, jatuh, berjalan.
- Garron: model VRoid AvatarSample_C diwarnai ulang (rambut hitam keunguan, mata ungu menyala) + zirah duri, lambang dada, dan jubah buatan kode.
- SFIGH: tubuh dari model yang sama, diperbesar; tiga kepala iblis (biru, abu, merah), zirah, kimono, dan katana semuanya bentuk 3D buatan kode. Rahang tiap kepala mengikuti suara.
- Jumlah shot tetap 65, durasi 300 detik, suara dan subtitle sama dengan versi 1.
- File: `dahyast/td/eng2.js` (mesin + karakter), `td/shots2.js` dan `td/shots3.js` (pose, kamera, latar tiap shot), `td/rend3.js` (render klip 3D), `anim3.py` (efek, teks, subtitle di atas klip), lalu `render.py` + `final.sh`.
- Shot 3D dirender 1280x720 asli (`RW`/`RH` untuk ukuran lain).
- **Status: selesai dan dikirim ke user**: `dahyast.mp4` (225 MB) dan `dahyast_ringan.mp4` (61 MB), 300 detik, 7200 frame, audio -14,6 LUFS. Menunggu tanggapan user.
- 11 shot tanpa karakter 3D (`prolog, galaxy, starsout, gate, cutuni, dark, kaboom, dust, m2, black, tbc`) masih memakai latar gambar, teks, dan efek dari versi 1.
- Sumber pose: KayKit dan Quaternius (CC0), dari repo publik `madjin/vrm-samples` (file VRMA).
- Lisensi model: metadata AvatarSample_C (VRoid) mengizinkan semua orang, adegan kekerasan, dan pemakaian komersial. Suara tetap tidak boleh komersial (lihat catatan di atas).
- Keterbatasan: karakter mirip konsep user, bukan salinan persis gambarnya.

### Cara melanjutkan versi 3

1. Ambil model `.vrm` dan pose `.vrma` dari `madjin/vrm-samples`, taruh di `td/m/` dan `td/an/`. Pasang `three`, `@pixiv/three-vrm`, `@pixiv/three-vrm-animation`, lalu bundel `main.js` menjadi `lib.js` dengan esbuild.
2. Klip 3D satu shot: `node rend3.js 8150 ../v3b vid nama_shot`. Pratinjau cepat: `./sheet2.sh hasil.jpg nama_shot:1.5`.
3. Tambah efek dan teks: `python3 render.py 4 nama_shot`, lalu `./final.sh`.
