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

# Game voli "Volleyball: Langit Lapangan" (dulu bernama SKYBALL)

## Permintaan awal (2026-12-26)
Game voli realistis, 5 servis (1 skyball 7–21 m), kamera FPP 3D, pemain banyak + libero, ekspresi marah/kaget/komedi, buat tim sendiri, ada story, SFX dari earshot, gaya smash & servis random, karakter anime dengan baju realistis, cinematic saat servis, lapangan di luar.

## Keputusan
- Three.js 0.184 disimpan di `vendor/`, tanpa bundler. Buka lewat server statis: `python3 -m http.server` lalu `http://localhost:8000`.
- Tinggi puncak skyball sekarang **5–12 m** (awalnya 7–21 m, diganti 2026-12-29). HUD menampilkan tinggi dan jarak.
- SFX: library **earshot** karya Leon Lin (MIT) diambil dari paket npm `@storytype/sounds-earshot`.
- Karakter: 10 model dari sampel VRoid CC0, baju/celana/sepatu dibuat sendiri lewat `tools/build_chars.py`.
- Latar: panorama HDR Poly Haven (CC0): kampung, taman, kota, stadion.
- Aturan: rally point, selisih 2, rotasi 6 posisi, libero otomatis ganti middle di baris belakang.
- Story 4 bab: Pasar Pagi, Elang Pesisir, Baja Utara, final Raja Langit.

## Status (2026-12-26): bisa dimainkan
Sudah jadi dan diuji:
- Laga penuh sampai skor akhir di 4 lapangan luar: kampung, taman, kota, stadion.
- 5 servis: Bawah, Float, Jump Float, Jump Topspin, Skyball (5-12 m), plus tombol Acak.
- Gaya smash acak tiap pukulan, jurus saat bar Semangat penuh, cut-in wajah, tayangan ulang.
- Sinematik servis, perkenalan tim, reaksi marah/kaget/nangis/komedi, balon kata.
- Mode cerita 4 bab dengan dialog, cabang menang/kalah, dan tamat.
- Tim Sendiri: nama, warna, 8 motif, 7 pemain (nama, nomor, posisi, karakter, rambut, kulit), pilih pemain yang dikendalikan. Tersimpan di browser.
- Kontrol keyboard/mouse dan sentuh. Kualitas grafik otomatis turun kalau perangkat pelan.

Batasan uji: hanya di Chromium tanpa GPU. Belum dicoba di HP asli, Safari, atau GPU sungguhan; rasa main dan tingkat kesulitan belum dinilai manusia.

## Perombakan gerak dan Skyball (2026-12-29)
Permintaan: gerakan jangan kaku, skyball realistis 5–12 m, servis harus pas (tangan lurus ke depan, miring sedikit belok keluar), bola skyball bisa terpental jadi harus ditahan, pemain pusing/didorong/ketabrak, hapus NPC.
- **Gerak**: pose disambung kurva mulus, pergantian animasi meneruskan momentum, kaki menapak di tempat (tidak meluncur), badan condong saat mulai lari dan mengerem. Terukur: langkah yang meluncur 57% -> 14%, sentakan tangan ekstrem turun sekitar 3x.
- **Servis**: jarum arah tangan setelah meteran tenaga; lingkaran bidik ikut bergeser (hijau = lurus, kuning = belok, merah = keluar). Angka per servis ada di `SERVES` (`tol`, `sway`, `zone`, `veer`) di `js/match.js`.
- **Skyball turun**: tahan tombol 0,4-1,7 detik sebelum bola tiba. Lebih lama dari itu tangan lelah. Fungsi: `firm()`, `popChance()`, `ricochet()`.
- **Pusing**: tim penerima yang lihat ke atas makin pusing, 1-2 teman berdiri menghalangi. Bisa tertabrak (kadang jatuh) atau didorong. Fungsi: `lookers()`, `gazeUp()`, `bump()`, `shove()`.
- **NPC**: ditafsirkan sebagai penonton dan wasit. Keduanya dihapus beserta tribun dan suara penonton. Pemain, cadangan, dan tokoh cerita tetap ada. Peluit tetap bunyi sebagai tanda.
- Tantangan Bab 3 jadi "Skyball di atas 10 meter".

## Mode Nonton dan Arena Skyball (2026-12-30)
Permintaan: bisa menonton jadi NPC dengan kamera bebas 360°, dan map servis skyball tanpa mengubah servis.
- **Nonton** (menu utama): kedua tim dimainkan komputer. Kamu jadi penonton di pinggir lapangan, bisa jalan ke mana saja, terbang, melihat 360 derajat, dan zoom.
  - Komputer: WASD jalan, seret mouse untuk melihat, roda untuk zoom, C terbang/jalan, F ikuti bola, Spasi lompat/naik, Q turun, Shift lebih cepat.
  - HP: jempol kiri jalan, geser sisi kanan untuk melihat, cubit untuk zoom, tombol kamera untuk terbang, tombol BOLA/BEBAS, tombol LOMPAT/NAIK.
  - Sinematik, cut-in, dan tayangan ulang mati di mode ini supaya kamera tidak direbut. Hasilnya tidak dihitung ke statistik menang/kalah.
  - Kode: `js/roam.js` (`Roam`, `ghost`), `cfg.watch` di `js/main.js`.
- **Arena Skyball** (pilihan Lapangan di Main Cepat dan Nonton): suasana senja, tiang ukur 5-12 m di kiri kanan net, lingkaran di tinggi 5 dan 12 m. Semua servis di sini Skyball. Cara servis, tenaga, dan arah tangan TIDAK diubah; lapangan lain tetap 5 servis. Kode: `VENUES.langit` dan `buildSky()` di `js/world.js`, `cfg.sky` di `js/match.js`.
- Tes: `SKY=1` dan `WATCH=1` di depan perintah `sim.mjs`.

## APK dan Mabar hotspot (2026-12-30)
Permintaan: "Buat jadi apk dan tambahkan mabar lokal dengan teman hotspot wifi offline".
- **APK**: `skyball.apk`, sekitar 15 MB, Android 7 ke atas, semua berkas ada di dalam, jalan tanpa internet. Paket `id.skyball.game`, versi 1.0.
- **Mabar**: sampai 6 orang lewat hotspot atau wifi yang sama. Bisa satu tim atau saling lawan, kursi kosong diisi komputer.
  1. Satu HP menyalakan hotspot, yang lain masuk ke wifi itu.
  2. Satu orang: Mabar > Buat ruang. Yang lain: Mabar > ketuk ruang yang muncul (atau ketik alamat manual).
  3. Pilih pemain, tuan rumah menekan Mulai main.
- **Aturan**: tuan rumah menjalankan pertandingan, HP lain menampilkan. Teman keluar = pemainnya diteruskan komputer. Tuan rumah keluar = ruang bubar. Hanya tuan rumah yang bisa menjeda. Tidak ada tayangan ulang di mabar. Libero dan middle satu tim tidak bisa dua-duanya dipegang orang, karena berbagi tempat di lapangan.
- Versi browser/artifact tidak bisa mabar, karena browser tidak boleh membuka sambungan langsung antar HP.
- **Kunci tanda tangan** (`skyball.jks` + sandi) dikirim ke pemilik sebagai `kunci-skyball.zip`, TIDAK ada di repo karena repo publik. Simpan baik-baik: APK pembaruan harus memakai kunci yang sama. Di sesi baru, unggah zip itu.
- **Kode**: `js/sync.js` (siaran gerakan 32x per detik, tim B melihat lapangan diputar 180 derajat), `js/room.js` (ruang dan lobi), `android/` (aplikasi, `LanNet.java` untuk jaringan, `build.sh`), pengendali per orang `control()` di `js/match.js`. Port 47777.
- **Sudah diuji**: 2 dan 3 pemain sampai skor akhir, satu tim dan lawan, teman keluar di tengah, jeda, tuan rumah keluar, jaringan tersendat (jeda 30-110 ms plus lonjakan 300 ms), kode jaringan Java asli tersambung ke game, kelas utama di simulasi Android 14 (Robolectric).
- **Belum diuji**: HP asli dan hotspot asli. Yang perlu dicoba dulu: APK terpasang, ruang muncul otomatis, kelancaran di HP tuan rumah.
- Tes aturan dengan 4 orang: `HUM=1` di depan perintah `sim.mjs`.

## Super Skyball 30-70 m dan petir (2026-12-31)
Permintaan: "Tambahin Skybal super 30m-70m, sfx petir".
- Servis ke-6 **SUPER SKYBALL**, puncak 30-70 m. Skyball biasa (5-12 m) tidak diubah. Tombol 6 atau ketuk namanya; di Arena Skyball bisa pilih keduanya. Komputer juga kadang memakainya.
- Zona hijau dan arah lurus lebih sempit, dan lebih gampang terpental saat diterima. Bola di udara sekitar 5-7,5 detik. Cara terima sama: tahan tombol 0,4-1,7 detik sebelum bola tiba.
- Petir dan kilat di tiga saat: bola dipukul, dekat puncak, dan saat turun. Suara `thunder-crack`, `thunder-roll`, `thunder-clap` dari earshot (MIT). Kode: `storm()` di `js/game.js`, `bolt()` di `js/fx.js`, `SUP_MIN/SUP_MAX` di `js/match.js`.
- APK versi 1.1. Untuk mabar semua HP harus memakai versi yang sama (`VER = 2` di `js/room.js`).

## Skin kekuatan servis, versi 1.3 (2026-12-31)
Permintaan: jump serve dengan naga yang melesat, Skyball basic dengan aura dan palu besar 100 m yang menghantam lapangan sampai layar bergetar, float serve dengan tangan raksasa seperti pukulan Saitama ke Genos.
- **Jump Serve**: naga merah melilit pemain lalu melesat membawa bola. **Jump Float**: naga biru.
- **Skyball**: palu 100 m jatuh, layar bergetar, lapangan retak (retaknya hilang sendiri). **Super Skyball** tetap petir.
- **Float Serve**: tinju raksasa berhenti di net dengan ledakan angin, rambut pemain ikut tertiup.
- Semua server dengan skin punya aura api. Menu baru **Skin Kekuatan** untuk menyalakan/mematikan tiap skin. Hanya tampilan, arah dan kencang bola tidak berubah. Lawan komputer kadang ikut memakai (22%).
- Kode: `js/powers.js` (model dan gerak), `powerOf()` di `js/match.js`, kamera `dragonShots/fistShot/hammerShot` di `js/game.js`, pengaturan `pDragon/pHammer/pFist` di `js/teams.js`. Mabar: semua HP harus versi 1.3 (`VER = 4`).

## Jadi game Volleyball biasa, versi 1.2 (2026-12-31)
Permintaan: game volleyball normal, tidak ada ukuran tinggi skyball, kata "skyball" hanya di servis, jump serve yang kencangnya bisa diatur dengan lompat dan pukul manual, pemain Lv1 bisa belok keluar, tiap servis punya aturan, smash bisa lompat tinggi, teks + suara KEREN / BAGUS / IMMORTAL BOS.
- **Nama**: Volleyball. Kata Skyball hanya ada di dua servis: SKYBALL dan SUPER SKYBALL. Angka tinggi, tiang ukur, dan tantangan tinggi dihapus. Arena Skyball jadi **Arena Senja**, semua servis bisa dipakai. Komputer lebih jarang memakai skyball.
- **Jump Serve dan Jump Float**: tahan lalu lepas untuk mengatur kencang (km/j, 61-112). Bola dilempar, tekan untuk LOMPAT (tahan = lebih tinggi dan lebih kencang), tekan lagi untuk PUKUL. Terlalu cepat/lambat = belok; tidak kena = poin lawan. Kode: `jumpServe()` di `js/match.js`.
- **Aturan servis**: tertulis di layar per servis (`rule` di `SERVES`). Lewat 8 detik = poin lawan (`tooLate()`, `fault()`).
- **Level 1-10**: dari XP (ace 25, poin 15, blok 10, receive 5, main 20, menang +60). Lv1 zona sempit dan bola gampang belok; Lv5 normal; Lv10 paling lurus. Kode: `tuned()` di `js/match.js`, `level()` di `js/teams.js`.
- **Smash**: tahan tombol saat lompat = lebih tinggi dan lebih kencang. BAGUS (pas-pasan), KEREN (sempurna), IMMORTAL BOS (sempurna + lompat tinggi, smash spesial, atau 2 smash masuk beruntun lalu smash lagi). Kode: `praise()` di `js/game.js`.
- Nama paket Android tetap `id.skyball.game` supaya bisa menimpa versi lama. Mabar: semua HP harus versi 1.2 (`VER = 3`).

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
- Servis dua langkah: (1) tahan lalu lepas di zona hijau, (2) tekan lagi saat tangan lurus ke depan. Miring = bola belok, bisa keluar.
- Terima Skyball: lari ke lingkaran, lalu tahan tombol sampai bola kena tangan. Kurang kuat = terpental acak.
- Dorong teman yang pusing: F / tombol DORONG.
- Smash: tekan sekali untuk lompat, sekali lagi saat cincin pas dengan bola.
- Kalau terlalu susah: Pengaturan > Bantuan "Penuh" dan Lawan "Santai".

## Ide lanjutan
- Suara karakter (teriakan) khusus, mabar lewat internet, turnamen liga, model pemain tambahan.

## Peta berkas
- `js/match.js` otak reli dan AI, `js/ball.js` fisika bola, `js/anim.js` animasi, `js/avatar.js` karakter, `js/kit.js` jersey, `js/world.js` venue, `js/audio.js` suara, `js/fx.js` efek, `js/teams.js` data tim.
- Tes aturan tanpa grafik: `node --import ./tools/test/hooks.mjs tools/test/sim.mjs 20 skilled .6,.6`.
