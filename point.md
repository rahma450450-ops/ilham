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

## 2026-12-29: APK mahjong dengan isi koin

- Permintaan: APK mahjong yang bisa isi uang dan uangnya masuk ke pemilik. Lalu diminta ada taruhan.
- Keputusan: **taruhan uang asli dan penarikan tidak dibuat** (judi online, melanggar hukum di Indonesia).
- Gantinya: mode "Taruhan Poin" dengan poin gratis yang tidak bisa dibeli atau diuangkan.
- Sudah dibuat di folder `mahjong/`, branch `claude/beautiful-heisenberg-shbghu`:
  - `MahjongSantai.apk` untuk pemain (3 tingkat, petunjuk, acak, urungkan, 3 tema, suara).
  - `AdminKoin-RAHASIA.apk` untuk pemilik (membuat kode koin setelah transfer masuk).
- Paket koin: 50 = Rp5.000, 120 = Rp10.000, 350 = Rp25.000.
- Diuji: permainan di Chromium, kode koin di Java, tanda tangan APK. **Belum diuji di HP asli.**
- `kunci-rahasia.zip` tidak ada di GitHub. Simpan sendiri; wajib untuk build ulang.

## Langkah berikutnya

1. Pasang kedua APK di HP dan coba satu kode koin dari awal sampai akhir.
2. Kirim data pembayaran (jenis e-wallet/bank, nomor, nama, nomor WhatsApp), lalu APK dibuat ulang.

## Melanjutkan di akun lain

Upload `point.md` dan `kunci-rahasia.zip`, hubungkan repo `rahma450450-ops/ilham`,
lalu minta: "lanjutkan proyek mahjong di branch claude/beautiful-heisenberg-shbghu".
