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

## 2026-12-31: Game horror APK "MALAM KARTEL '86"

### Permintaan
Game horror 18+, pilih map & mode, impostor yang membunuh player, bot pintar, maks 12 pemain, karakter humanoid, grafik horror kartel 1980-an, mabar lokal hotspot/WiFi offline, jumpscare, vote dengan hukuman potong kepala + peringatan "dia hantu / bukan hantu", SFX/musik dari web, gerakan tidak kaku, langsung jadi APK.

### Keputusan
- Engine: **Godot 4.4.1** (GDScript, renderer `gl_compatibility` supaya jalan di HP kelas bawah). Proyek ada di folder `game/`.
- Tafsir "kartel 1980an": latar kartel fiksi tahun 1986 + efek kaset VHS. Impostor = **HANTU** yang menyamar.
- Karakter: Microsoft Rocketbox (MIT), 12 orang dewasa + algojo + hantu buatan sendiri dari model itu.
- Gerakan: mocap asli (100STYLE CC-BY 4.0, CMU, Rocketbox) di-retarget ke kerangka yang sama.
- Suara: OpenGameArt CC0. freesound.org TIDAK dipakai karena robots.txt-nya melarang bot.
- Tekstur: Poly Haven CC0. Properti: Quaternius CC0.
- 4 map: Vila Don Moreno, Pelabuhan San Cuervo, Motel Neon 86, RS Santa Muerte.
- 4 mode: Klasik, Peran Khusus (Dukun + Penjaga), Buru, Wabah.
- LAN: ENet + UDP broadcast, host yang berkuasa, bot jalan di host.

### Status: SELESAI versi 1.0 (APK jadi)
- APK: `game/MalamKartel86.apk` (95 MB, Android 5.0+, arm64 dan arm 32-bit, bertanda tangan v1+v2).
- Kode: `game/scripts/`, shader VHS: `game/shaders/`, alat uji: `game/tools/`, kredit: `game/CREDITS.md`.

### Isi game
- 12 karakter, bot 0 sampai 11, 3 tingkat kecerdasan (Mudah, Normal, Jenius).
- Bot punya penglihatan dan ingatan sendiri, bersaksi, membela diri, berbohong kalau dia hantu, dan membaca chat pemain (sebut nama + "hantu", "curiga", "aman", "di mana").
- 8 mini-game tugas, sabotase (padam listrik, kutukan), lorong rahasia hantu, lonceng sidang.
- Hukuman: algojo memenggal di atas balok kayu, kepala menggelinding, lalu "DIA HANTU" atau "DIA BUKAN HANTU".
- Jumpscare saat dibunuh dan penampakan acak (bisa dimatikan di Pengaturan).

### Cara mabar offline
1. Satu HP menyalakan hotspot (atau semua di WiFi yang sama). Internet tidak perlu.
2. Host: Buat Room. Teman: Gabung Room, room muncul sendiri. Kalau tidak muncul, ketik IP yang tampil di lobi host.
3. Pemain yang keluar digantikan bot. Kalau host keluar, permainan berakhir untuk semua.

### Hasil uji
- 4 mode dimainkan otomatis sampai tamat dan kembali ke lobi.
- 16 dari 16 uji sentuh lulus: joystick + kamera bersamaan, semua mini-game, bunuh, lapor, vote.
- Mabar 3 proses di satu komputer: room ditemukan otomatis, posisi dan sidang sinkron, pemain keluar aman.
- Keseimbangan (simulasi, kecerdasan Normal): Klasik 12 orang warga menang 6 dari 8; Buru dan Wabah sekitar 50:50.
- BELUM diuji di HP asli: kelancaran (fps), hotspot antar-HP, dan suara (suara tidak bisa didengar dari sesi cloud).

### Bug yang ditemukan dan diperbaiki
- Panel listrik rusak sehingga mati lampu tidak bisa diperbaiki.
- Kepala terpenggal menghilang (mesh dipakai bersama tubuh bertulang, sekarang disalin).
- Keyboard HP menutupi kolom chat (layar sekarang naik).
- Jeda bunuh mode Wabah berbeda antara tampilan dan host.
- Buru 12 pemain berat sebelah (jumlah hantu dan syarat ritual disetel ulang).

### Kalau mau lanjut di akun lain
- Bangun APK: `bash game/tools/apk.sh keluaran.apk kunci.keystore`.
- Kunci tanda tangan tidak disimpan di repo karena repo ini publik. APK dari kunci baru: hapus dulu game lama di HP sebelum memasang.
- Ide berikutnya (menunggu masukan): hasil tes di HP asli, suara voice chat, map baru, bahasa lain.
