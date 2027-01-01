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
