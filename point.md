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

## 2027-01-01: Game Traktor Bugis

> Sebagian keputusan di bagian ini sudah diganti. Lihat "Revisi 2" di bawah.

### Permintaan

- Simulasi traktor tangan khas Bugis, 3D, kamera orang pertama ("pff" dibaca sebagai FPP), serealistis mungkin.
- Dua tuas kopling belok kiri dan kanan yang harus ditarik untuk belok dan terasa berat, plus kopling utama, tuas, dan tombol.
- Ada salaga (garu) dan rakkala (bajak), bisa diangkat. Salaga dulu, baru rakkala. Gigi 1–8.
- Sawah sempit, kena batu mengurangi kondisi rakkala.
- Traktor mulai dari rumah, perjalanan jauh ke sawah, ada tanjakan.
- Suara dicari di web.
- Ana' bisa disuruh mengangkat salaga dan rakkala.
- Ibu (Indo') bisa tinggal di rumah, atau membawa bekal ke sawah dan menggali pakai bingkung.
- Lima foto rujukan: sawah bertingkat, pondok atap seng, salaga, bapak berbaju biru, traktor merah-biru.

### Keputusan

- "Pasang no 1-8" diartikan sebagai gigi 1 sampai 8, ditambah N dan R.
- Permainan di browser (three.js) supaya langsung bisa dibuka di HP.
- Ganti gigi hanya bisa saat kopling utama ditahan. Kalau tidak, gigi berbunyi kasar dan menolak masuk.
- Tanjakan paling curam sekitar 16%. Gigi 3–5 kuat, gigi 6 ke atas mogok.
- Petak dianggap beres pada 80% untuk salaga dan 75% untuk rakkala. Di layar ditulis 0–100%.
- Rakkala di tanah yang belum disalaga hanya menggemburkan, jadi harus diulang.
- Tiap kena batu, kondisi rakkala turun sekitar 20%. Di 0% alat tidak bisa diturunkan sampai Ana' memperbaiki.
- Tenaga Ambo' berkurang saat mengangkat alat, belok dengan alat di tanah, menanjak, dan berlari di gigi tinggi. Pulih pelan, atau penuh dengan makan bekal.
- Indo' selama satu menit menggali kira-kira 9 m² di pinggir petak.
- Musim berikutnya: batu makin banyak.

### Yang sudah diuji (browser di komputer, bukan HP sungguhan)

- Alur penuh: pasang alat, engkol, jalan ke sawah (sekitar 6 menit), salaga, ganti alat, rakkala, hasil panen.
- Tanjakan per gigi, kena batu, perbaikan, makan bekal, simpan dan lanjutkan, Indo' tinggal atau ikut.
- Sentuhan layar mendatar, tata letak tegak, dan versi satu berkas tanpa internet.

### Yang belum diuji

- Kelancaran di HP sungguhan. Kalau berat: tombol jeda, lalu Gambar: ringan.
- Suara hanya diperiksa lewat pengukuran, belum didengar langsung.
- Ungkapan Bugis perlu dicek penutur asli. Semuanya ada di `js/main.js`, cari `kata(`.

### Berkas

- Cara main, kendali, dan isi folder: `README.md`. Asal suara dan gambar: `SUMBER.md`.
- `traktor-bugis.html` adalah versi satu berkas. Buat ulang dengan `python3 satukan.py` setelah mengubah kode.
- Branch: `claude/peaceful-curie-eu8s88`.
- Halaman main di Claude (pribadi, hanya akun pembuat sampai dibagikan): https://claude.ai/artifact/FVKeKST8PdtfuTBgNExNdG
- Untuk lanjut di akun lain: unduh `point.md` dan `traktor-bugis.html`, atau buka repo GitHub-nya, lalu minta Claude membaca `point.md` dulu.

### Ide lanjutan

- Kerbau, hujan, dan waktu sore.
- Tanam padi dan panen setelah tanah siap.
- Koreksi dialek Bugis.

---

## 2027-01-01: Revisi 2 Traktor Bugis

### Koreksi dari pemilik

- Bentuk rakkala harus seperti foto: satu singkal, batang besi hitam melengkung, pelat dua baut, engkol penyetel di belakang.
- Traktor tangan tidak punya gigi.
- Belok terlalu susah. Setang dan tuas harus persis foto Quick G1000.
- Yang dimaksud adalah dua joystick yang digerakkan. Dua-duanya ditarik ke belakang berarti mundur.
- Sawah harus banyak: ada di bukit, ada yang sempit, ada yang luas.
- "Pasang no 1–6" adalah lubang pasang rakkala (hanya rakkala): 1 paling kiri, 3 di tengah, 6 paling kanan. Jadi bukan gigi.
- Hasil bajakan harus bagus kelihatan, dan bebas membajak di mana saja.

### Yang diubah

- Gigi dihapus. Kecepatan hanya dari gas. Tuas jalan (kopling utama, kenop hitam) membuat traktor jalan sendiri.
- Joystick kiri dan kanan mengatur roda masing-masing. Tarik penuh: belok sekitar 50 derajat per detik. Saat rakkala di tanah, belok lebih lambat.
- Rakkala dibuat ulang dari ukuran di foto. Setang bercabang, palang pelindung, kait tuas di bawah pegangan, dan roda sangkar hitam mengikuti foto traktor.
- Palang bernomor 1–6 di belakang roda, jarak antarlubang 12 cm. Nomor hanya bisa diganti saat rakkala terangkat.
- 18 petak: 10 di lembah, 8 di bukit, dari 106 m² sampai 757 m². Tidak ada urutan wajib. Menyalaga dulu membuat rakkala lebih ringan.
- Alur bajak digambar di tekstur 6 cm: parit, gulungan tanah ke kanan, bongkahan, dan jerami yang tertimbun. Kamera menunduk saat rakkala turun.
- Petak dianggap selesai pada 70% bagian yang terbajak (di layar ditulis 100%). Upah per petak menurut luasnya. Hari ditutup dari menu jeda.
- Simpanan permainan versi lama tidak dipakai lagi.

### Diuji (browser komputer)

- Dua jari di dua joystick, belok, mundur, putar di tempat, nomor 1, 3, dan 6 menggeser jalur, kena batu (rakkala 100% jadi 77%).
- Jalan dari dekat rumah ke sawah bukit (sekitar 3 menit) lalu ke sawah lembah (hampir 5 menit total), tanpa mesin mati.
- Ana' memasang dan mengganti alat, Indo' menggali di sawah bukit, simpan dan lanjutkan.

### Belum diuji

- Kelancaran di HP sungguhan. Gambarnya lebih berat dari versi pertama (sekitar 460 ribu segitiga di sawah bukit).
