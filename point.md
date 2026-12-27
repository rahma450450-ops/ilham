# Catatan Diskusi

> File ini dicatat terus supaya diskusi bisa dilanjutkan di akun lain. Unduh file ini, lalu buka repo `ilham` branch `claude/gracious-gauss-ob1ey1`.

## 2026-12-26/27: Game 3D "SMA Nusantara 1"

### Permintaan
- Game 3D sekolah SMA gaya "AAA", karakter anime.
- 80 siswa kelas 1–3, semua berbeda. Cara jalan dan duduk tidak kaku. Bisa belajar.
- Kamera bisa FPP (orang pertama) dan luar (orang ketiga).
- Guru dengan tubuh berbeda-beda, jadwal seperti sekolah nyata, apel, ekspresi siswa, pacaran antar siswa.
- Bos gangster: Bagas dan Tolla, keduanya kelas XII.
- Naik kelas dan kelulusan. 1 tahun ajaran = 8 jam dunia nyata.
- Pemain bisa bertarung, tapi lemah.
- Tiap kelas punya siswa Sangar, Baik, Cantik, Licik, Imut, Komedi.
- Lengkap, kontrol gampang, jangan ada bug.

### Keputusan
- Dibuat sebagai game web (Three.js r160), jalan di browser HP dan PC tanpa instal. Semua kode di `js/`, pustaka di `vendor/`.
- Gerakan manusia memakai data motion capture CMU (wajib dicantumkan di kredit).
- 1 hari sekolah = 12 menit nyata, 40 hari = 1 tahun ajaran = tepat 8 jam. Ada pilihan kecepatan 1x/2x/4x.
- 6 kelas: X-1, X-2, XI IPA, XI IPS, XII IPA, XII IPS. 12 guru mapel + kepsek, BK, satpam, ibu kantin, petugas UKS, penjaga.
- Bagas dan Tolla tidak lulus-lulus sampai pemain sampai di kelas XII.
- Pacaran dibuat polos: gandengan, duduk berdua, emote hati.
- KKM 70, kehadiran minimal 75%, poin pelanggaran di bawah 100 untuk naik kelas.

### Isi file
| File | Isi |
|---|---|
| `js/core.js` | fungsi bantu |
| `js/mocap.js` | 43 gerakan motion capture |
| `js/charmesh.js`, `js/charanim.js`, `js/looks.js` | tubuh, rambut, wajah, animasi, penampilan |
| `js/world.js` | gedung, lapangan, taman, navigasi, tabrakan |
| `js/data.js` | siswa, guru, jadwal, soal, dialog, misi |
| `js/npc.js` | perilaku siswa dan guru sesuai jadwal |
| `js/audio.js` | musik, bel, dan efek suara (dibuat langsung oleh browser) |
| `js/ui.js`, `css/game.css`, `index.html` | tampilan, menu, dialog, kuis, rapor |
| `js/fight.js` | pertarungan, hindar, bos, guru yang melerai |
| `js/game.js` | pemain, kamera, jam sekolah, nilai, naik kelas, wisuda, simpanan |

### Cara menjalankan
- Buka artifact https://claude.ai/artifact/Qr1YNiyYgpGY7gvYDFoGx3 (privat, hanya pemilik akun), atau jalankan server statis di folder repo (contoh `python3 -m http.server`) lalu buka `index.html`.
- Simpanan otomatis di browser tiap pergantian jam. Ada juga kode simpanan di menu Pengaturan untuk pindah perangkat atau akun.

### Kontrol
- HP: geser kiri jalan, geser kanan lihat, tombol kuning interaksi, Pukul/Tendang/Hindar, tombol Kamera ganti FPP/TPP, "Antar aku" jalan otomatis ke tujuan, "Percepat" mempercepat waktu.
- PC: WASD, Shift lari, E interaksi, klik/J pukul, K tendang, Spasi hindar, V kamera, F antar aku, M menu.

### Keseimbangan (hasil simulasi)
- Kekuatan awal 4. Bot asal pukul menang 1 dari 12 lawan satu anak geng; bot yang rajin menghindar menang 8 dari 10.
- Tolla mulai bisa dikalahkan di kekuatan sekitar 24, Bagas sekitar 36. Syarat menantang bos: kalahkan 3 anak buahnya.
- Kekuatan naik dari samsak, PJOK, push-up, makan, latihan bareng, dan menang bertarung.

### Status
- [x] Semua bagian permainan selesai.
- [x] Diuji otomatis: puluhan hari sekolah di kelas X, XI, XII, rapor semester, naik kelas, tinggal kelas, kelulusan dan wisuda, bos, kontrol sentuh, keyboard, simpan/muat. Tanpa error.
- [ ] Belum diuji di HP sungguhan (kelancaran gambar bisa berbeda). Kualitas gambar menyesuaikan otomatis, dan bisa diatur di Pengaturan.

### Bug yang sudah diperbaiki
- "Antar aku" macet di titik yang terhalang kursi dan tetap mengejar tujuan lama saat jam berganti.
- Pukulan samsak mengenai teman di sebelah.
- Kamera tertutup kepala siswa lain, pagar menghalangi kamera, dialog menutupi wajah di HP.

---

# Catatan lama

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
