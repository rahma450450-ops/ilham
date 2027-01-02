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

## 2027-01-01: Game RPG shounen 3D

### Permintaan
- Hero + rank: Paslacti (A), BigBom (B), Snc (S), Ghost Universal (SS), The Agoun (C), One Hit (A). Tiap hero punya kekuatan sendiri.
- Story dengan 5 bos utama, tiap bos punya kekuatan abstrak dan markas sendiri. Inti permainan: menghindar.
- SFX dicari di web, gerakan realistis dari referensi/animasi di web.

### Hasil vote
- Gaya: **3D Blender**
- Perangkat: **HP saja**
- Mabar: **lokal offline lewat hotspot/WiFi**
- Bahasa teks: **Indonesia netral** (tanpa slang/istilah lokal)

### Keputusan desain (judul: **Hukum Kelima**)
- "Kekuatan abstrak dan low" diartikan: tiap bos punya 3 serangan **abstrak** (Hukum) dan 2 serangan **dasar/low**.
- 5 bos + markas: Gravor (Berat, Benteng Jangkar), Silentia (Sunyi, Katedral Tanpa Suara), Chronex (Waktu, Pabrik Jam Abadi), Specula (Cermin, Istana Seribu Pantulan), Nihil (Hampa, Singgasana yang Terhapus).
- Tiap stage: halaman markas (gelombang 1), jembatan, ruang utama (gelombang 2), lalu bos.
- RPG: level 1-30, 4 stat per hero (kuat, tahan, fokus, gesit), 5 Inti dari bos.
- Mabar: satu HP Android jadi tuan rumah (APK berisi server kecil), teman masuk lewat aplikasi atau browser di hotspot yang sama. Maksimal 4 pemain.

### Hero
| Hero | Rank | Kekuatan | Jurus 1 / Jurus 2 / Ultimate |
|---|---|---|---|
| The Agoun | C | Pembalik Luka | Hantaman Rantai / Tahan Sakit / TITIK BALIK |
| BigBom | B | Ledakan | Bom Lempar / Lompat Roket / LEDAKAN INTI |
| Paslacti | A | Plastis | Tinju Karet / Cetak Perisai / TANGAN RAKSASA |
| Snc | S | Kecepatan Suara | Tebasan Sonik / Gelombang Suara / MACH SEPULUH |
| Ghost Universal | SS | Hantu Kosmik | Sabit Nebula / Fase Hantu / SEMESTA RUNTUH |
| One Hit | A | Serangan Tunggal | Tarik Pedang / Baca Arah / SATU TEBASAN |

### Bos
| Bos | Hukum | Markas | 3 serangan abstrak | 2 serangan dasar |
|---|---|---|---|---|
| Gravor | Berat | Benteng Jangkar | Hujan Beban,Tarikan Inti,Gelombang Berat | Ayunan Jangkar,Hantaman Tanah |
| Silentia | Sunyi | Katedral Tanpa Suara | Hening Total,Segel Sunyi,Nada Terakhir | Tebasan Garpu Tala,Serpihan Es |
| Chronex | Waktu | Pabrik Jam Abadi | Jarum Jam,Gema Masa Lalu,Detik Membeku | Dua Jarum,Terjangan Detik |
| Specula | Cermin | Istana Seribu Pantulan | Seribu Aku,Cahaya Memantul,Arah Terbalik | Tusukan Kaca,Hujan Serpihan |
| Nihil | Hampa | Singgasana yang Terhapus | Penghapusan,Lubang Tanpa Dasar,Semua Hukum | Pedang Kosong,Cakar Hampa |

### Teknis
- `game/` = game (three.js, tanpa proses build). `tools/` = skrip pembuat aset. `android/` = aplikasi + server mabar. `test/` = uji otomatis.
- Gerakan: motion capture asli CMU (orang sungguhan), dipotong jadi 29 klip oleh `tools/build_anims.py`.
- Model hero/bos dan markas dibuat di Blender lewat `tools/build_chars.py` dan `tools/build_arenas.py`, potret lewat `tools/portraits.js`.
- Suara: 42 berkas Freesound lisensi CC0, daftar di `CREDITS-SFX.md`.
- Mengubah angka (nyawa, kerusakan, cerita, nama jurus): `game/js/data.js`. Pola serangan bos: bagian "POLA BOS" di `game/js/game.js`.
- Membuat APK: `tools/build_apk.sh` (paket Ubuntu: aapt apksigner zipalign dalvik-exchange libandroid-23-java). Kunci `android/debug.keystore` jangan dihapus, supaya versi baru bisa dipasang di atas versi lama.

### Status 2027-01-02
- Selesai: 6 hero, 5 stage + bos, cerita, level/stat/Inti, kontrol sentuh, suara, mabar lokal, APK.
- Lulus uji otomatis: kelima stage ditamatkan bot, kontrol sentuh, simpanan, mabar 2 dan 4 pemain (termasuk teman keluar di tengah pertarungan).
- **Belum dicek:** APK di HP Android asli, mabar lewat hotspot sungguhan, dan kualitas suara dengan telinga.

### Cara memakai hasilnya
- Coba cepat (sendirian): https://claude.ai/artifact/FECHqMgExRx71dMg9bS6a2 (hanya bisa dibuka pemilik akun).
- Main penuh + mabar: pasang `HukumKelima.apk` (ada di branch `claude/optimistic-meitner-8fo0b7`).
- Lanjut di akun lain: buka repo ini di branch tersebut, lalu minta Claude membaca `point.md`.

### Ide lanjutan (belum diminta)
- Tingkat kesulitan, mode latihan, hero baru, kostum.

---

## 2027-01-02: Masukan untuk versi 1, jadi rombak total (versi 2)

### Keluhan
- Kekuatan bos dan semua VFX jelek, suara itu-itu saja, tidak terasa "main game".
- Semua monster seukuran manusia. Maunya **12 m sampai 80 m**, dan bentuknya beda-beda.
- Gravor harus **raksasa**, bukan seperti manusia. Mengangkat kapak harus **berat dan ada getaran**.
- Setiap bos punya kekuatan abstrak sendiri, **jangan sama semua**.
- RPG yang dimaksud **mirip Genshin Impact** (dunia terbuka, ganti hero, elemen), bukan pilih stage.
- Gerakan seperti orang santai. Maunya **seperti God of War**.
- Setiap bos juga **terlihat di langit, ukuran 100.000 km**.
- VFX harus pakai **partikel GPU**.

### Rencana versi 2
- Dunia terbuka: 5 wilayah, lari cepat, lompat, melayang, peti, titik teleport, kamp monster, peta.
- Tim 4 hero yang bisa diganti saat bertarung, 6 elemen dan reaksi antar elemen.
- Bos: Specula 12 m, Silentia 24 m, Gravor 40 m, Chronex 60 m, Nihil 80 m. Bentuk tubuh, cara gerak, dan kekuatan semuanya berbeda.
- Wujud asli kelima bos terlihat di langit dari mana saja.
- Mesin efek baru: partikel GPU, bloom, distorsi, retakan tanah, puing, jeda saat pukulan kena, getaran kamera.
- Mabar lokal dan APK tetap ada.
