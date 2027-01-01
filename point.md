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

## 2026-12-30: Addon Ekskavator EX-200 (Minecraft Bedrock 1.26)

**Permintaan:** addon ekskavator 1.26, SFX dan tekstur dari web, realistis, kontrol enak, bisa menggali, tidak menembus objek, bisa bikin jalan.

**Status:** versi 1.0.0 jadi. File siap pasang: `dist/Excavator_EX200_1.26.mcaddon`. Branch: `claude/friendly-faraday-ax9f9w`.

**Keputusan**
- "Addon 1.26" diartikan Bedrock Edition. API stabil `@minecraft/server` 2.5.0 dan `server-ui` 2.0.0, tanpa eksperimen.
- Suara: rekaman ekskavator asli dari Freesound (hanya CC0 dan CC BY). Tekstur: material foto CC0 dari MatSynth. Kredit ada di `addon/CREDITS.md`.
- Model, animasi, dan ikon buatan sendiri (`tools/rig.py`, `tools/build_model.py`, `tools/build_packs.py`).
- Skrip utama: `addon/Excavator_BP/scripts/machine.js` (gerak, lengan IK, gali, jalan) dan `main.js` (kontrol, hotbar, panel).
- Mode Jalan dan Ratakan tidak membongkar bangunan pemain kecuali diizinkan di Panel.

**Pelajaran teknis**
- Jangan pakai `lock_rider_rotation` di kursi: kamera pemain jadi ikut berputar bersama kabin.
- `getMovementVector()`: kiri = x positif.

**Sudah diuji** di server Bedrock resmi (pemain simulasi, input stik/lompat disuntik): gali, timbun, ratakan, jalan datar/menanjak/diagonal, tabrakan dinding, tangga, peti aman, hotbar kembali. Hasil: 0 kali tembus. Versi 1.26.71 lengkap; 1.26.3 (gali, jalan) dan 1.26.13 (timbun) sebagian.

**Belum diuji** (butuh game asli di HP/PC): tampilan, suara, partikel, tombol sentuh, dan menu Panel.

**Langkah berikutnya**
1. Pasang di game, cek tampilan, suara, dan kontrol; laporkan yang kurang pas.
2. Ide lanjutan: dump truck untuk angkut tanah, bahan bakar solar, lampu kerja yang benar-benar menerangi.

## 2026-12-30: Addon Senso (gergaji mesin) Sulawesi Selatan

**Permintaan:** addon gergaji mesin Sulawesi Selatan, bisa potong kayu, kayunya bisa tumbang, realistis.

**Status:** versi 1.0.0 jadi. File siap pasang: `dist/Senso_Sulsel_1.26.mcaddon` (terpisah dari ekskavator). Branch: `claude/friendly-faraday-ax9f9w`.

**Keputusan**
- Nama "Senso" (sebutan pasaran chainsaw). Ciri Sulsel: bar panjang bertulis "Sulawesi Selatan", aksara Lontara, motif sulapa eppa.
- Dua item: `ilham:senso` (mati) dan `ilham:senso_on` (hidup). Bensin = bar durabilitas, diisi dengan `ilham:jerigen`.
- Pohon rebah = entitas `ilham:pohon` (potongan 6x6x6 sel) yang berputar di engsel tunggul, lalu diganti blok kayu asli di tanah.
- Hanya pohon bertajuk alami yang tumbang. Tiang rumah kayu cuma terpotong 1 blok.
- Semua suara CC0 dari Freesound. Tekstur pohon memakai tekstur bawaan game.

**Kode:** `addon/Senso_BP/scripts/pohon.js` (pindai, rebah, tabrakan), `main.js` (kontrol, bensin, suara), generator di `tools/senso/`. `pose.py` menghitung posisi senso di tangan, dikalibrasi dengan trisula dan perisai vanilla.

**Sudah diuji** di server Bedrock resmi 1.26.71 dengan pemain simulasi: 15 jenis/bentuk pohon, 4 arah rebah, tetangga tidak ikut tumbang, bangunan dan peti aman, jatuh ke air dan jurang, papan, bensin, mode kreatif dan petualang. Jumlah kayu selalu utuh. 1.26.3 dan 1.26.13 diuji sebagian dan lolos (1.26.13 memunculkan peringatan versi blok, tapi tunggul tetap terpasang).

**Belum diuji** (butuh game asli): tampilan dan animasi di tangan, suara, partikel, tombol sentuh, resep, getaran kamera.

**Langkah berikutnya**
1. Coba di game; laporkan posisi senso di tangan, volume suara, dan kelancaran saat pohon besar tumbang.
2. Ide lanjutan: helm dan sarung tangan, truk kayu, ekskavator mengangkut kayu.

## 2027-01-01: Shader Tanoa Vibrant

**Permintaan:** shader MCPE "Tanoa vibrant", ada shadow/RTX, tanpa MBLoader.

**Status:** versi 1.0.0 jadi: `dist/Tanoa_Vibrant_1.26.mcpack`. Branch: `claude/friendly-faraday-ax9f9w`.

**Keputusan**
- Shader bernama "Tanoa" tidak ditemukan di web, jadi ini buatan sendiri bergaya pulau tropis, bukan salinan.
- Tanpa MBLoader berarti memakai Vibrant Visuals resmi (kemampuan `pbr`). HP harus mendukung Vibrant Visuals.
- Ray tracing asli hanya ada di Windows dengan kartu RTX. Di HP efeknya mirip: bayangan real-time, pantulan, berkas cahaya.
- Setelan dipasang per bioma (90 berkas `biomes/`), karena sejak 1.21.90 setelan global kalah dari setelan bioma bawaan.
- Empat pilihan: Ultra, Ringan, Bayangan Kotak, Seimbang (bawaan).

**Kode:** `tools/tanoa/build.py` (semua angka warna, cahaya, air, kabut ada di sini) dan `check.py` (pemeriksa batas nilai resmi).

**Sudah diperiksa:** 401 berkas JSON sesuai batas dokumentasi; validator Mojang Creator Tools 0 peringatan. Satu-satunya keluhan: `local_lighting.json` belum dikenal validator, padahal ada di dokumentasi Microsoft.

**Belum diuji:** tampilan di game asli. Gambar di `docs/tanoa.jpg` adalah simulasi.

**Langkah berikutnya:** coba di HP, lalu laporkan terlalu terang/gelap, warna terlalu pekat, atau lag. Ubah `grade()` untuk warna, `light()` untuk cahaya, `water()` untuk ombak.

## 2027-01-01: Shader Tanoa Non-Vibrant

**Permintaan:** "Saya tidak mau Vibrant, gua mau shader no vibrant" (tetap ada bayangan, tanpa MBLoader).

**Status:** versi 1.0.0 jadi: `dist/Tanoa_NonVibrant_1.26.mcaddon`. Branch: `claude/friendly-faraday-ax9f9w`. Ini menggantikan Tanoa Vibrant.

**Keputusan**
- Shader `.material.bin` tidak terbaca di Minecraft Android asli tanpa MBLoader atau APK tambalan. Karena itu bayangan dihitung skrip Behavior Pack (garis dari tanah ke matahari) lalu digambar sebagai partikel rebah.
- Bayangan: pohon, rumah, blok, pemain, dan mob. Ikut arah matahari dan bulan, hilang saat hujan, kaca tembus cahaya, gua dilewati.
- Berkas entitas pemain tidak ditimpa karena isinya berbeda antarversi. Berkas `blocks.json` juga tidak disertakan.
- Empat tingkat lewat `/tanoa:bayangan`: mati, ringan, sedang, tinggi.

**Kode:** `addon/TanoaNV_BP/scripts/main.js` (mesin bayangan), `tools/tanoa_nv/build.py` (langit, air, kabut, partikel).

**Sudah diuji** di server Bedrock 1.26.71 dan 1.26.3: letak bayangan pagi, siang, sore cocok 880 dari 880 titik dengan perhitungan pembanding; malam cocok di luar ruangan; hujan, gua, Nether, dan pindah tempat aman. Beban mode sedang sekitar 1,2 milidetik per tick di server uji.

**Belum diuji:** tampilan dan kelancaran di HP. Gambar di `docs/tanoa_nonvibrant.jpg` adalah simulasi dari data server.

**Langkah berikutnya:** coba di HP, laporkan bayangan berkedip, terlalu gelap, salah arah, atau lag. Kepekatan ada di fungsi `langit()` (0.44 siang, 0.16 malam).
