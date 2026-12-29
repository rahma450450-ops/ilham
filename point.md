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

## 2026-12-29: APK mahjong (contoh bahaya judi)

**Permintaan:** APK mahjong, tanpa uang, tanpa teks, semirip mungkin dengan mahjong, cocok jadi contoh bahaya judi.

**Tafsiran:** karena konteksnya judi, dibuat gaya *slot mahjong* (5 gulungan x 4 baris), bukan mahjong 4 pemain. Ubin digambar sendiri; tidak memakai logo atau gambar dari game komersial.

**Hasil:** `mahjong/mahjong.apk` (Android 7+, offline, tanpa izin internet). Branch: `claude/affectionate-feynman-5m9ldq`.

**Cara kerja:**
- Tanpa kata-kata; hanya angka, ikon, dan huruf yang memang ada di ubin mahjong. Poin berupa permata, bukan uang.
- Menang = simbol sama di 3+ gulungan berurutan dari kiri. Ubin menang pecah, ubin baru jatuh, pengali naik x1 x2 x3 x5 (putaran gratis x2 x4 x6 x10).
- Ubin emas yang menang berubah jadi liar (bunga). Tiga 胡 = 10 putaran gratis.
- 6 lentera = HP, motor, sekolah, rumah, keluarga, hati. Poin habis: tukar satu barang (tombol merah) atau berhenti (pintu hijau).
- Peluang sengaja diatur: gampang menang di awal, lalu makin pelit (`luck()` di `assets/logic.js`). Simulasi 1.500 permainan: poin median naik ke 2.300-an setelah 20 putaran, lalu semuanya habis (median 208 putaran).
- Akhir: semua hilang = kamar gelap + grafik; berhenti = matahari terbit, barang yang tersisa selamat.
- Tombol grafik: garis poin, dan jalur hijau ke merah = peluang yang diatur mesin.

**Status uji:** aturan, simulasi, dan semua adegan diuji di Chromium; tanda tangan APK valid. **Belum dicoba di HP Android asli.**

**Lanjutan:** ubah kode di `mahjong/assets/`, lalu jalankan `mahjong/build.sh`. Kunci tanda tangan tidak disimpan di repo, jadi APK hasil rakitan baru perlu hapus instalan versi lama dulu.
