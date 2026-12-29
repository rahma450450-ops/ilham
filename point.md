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

# 2026-12-29: Game 3D "Zombie Apocalypse" (branch `claude/optimistic-curie-nnp857`)

## Permintaan

- Game 3D kelas AAA: partikel GPU, tekstur PBR, pencahayaan + ray tracing, awan 3D volumetrik (bukan gambar tempelan).
- Zombie apocalypse "3+", map 5 km, ada cerita, pemain tinggal di apartemen.
- Gedung dan rumah detail HD, bisa dimasuki untuk mencari barang.
- SFX pakai **earshot**, ambient, dan SFX zombie.

## Keputusan

| Topik | Keputusan | Alasan |
|---|---|---|
| Platform | Game web (WebGL2 mentah, tanpa three.js saat jalan), desktop dan HP | Bisa langsung dimainkan tanpa instal; container ini tidak punya Unreal/GPU |
| earshot | Tool `Leonxlnx/earshot` di GitHub (MIT, hasil render bebas dipakai) | Itu SFX generator untuk coding agent |
| "3+" | Ditafsirkan: minimal 3 tipe zombie dan 3 bab, plus opsi "Mode 3+" (tanpa darah) | Kalimatnya ambigu, jadi semua tafsir dipenuhi |
| freesound.org | Tidak dipakai | robots.txt mereka melarang bot |

## Sumber aset (semua lisensi bebas pakai ulang)

- Tekstur PBR: Poly Haven CC0, lewat HF `hanshuo123i/polyhaven-textures-1k`.
- Manusia/zombie rigged: Microsoft Rocketbox MIT, lewat HF `codepawl/rocketbox-avatars-glb`.
- Mocap jalan zombie: 100STYLE CC BY 4.0 (gaya `Zombie`), lewat HF `codepawl/100style-glb`.
- Mobil, senjata, furnitur: Objaverse (hanya CC BY / CC0), lewat HF `allenai/objaverse`.
- Atribusi lengkap akan ada di `CREDITS.md`.

## Status aset (selesai)

- 22 karakter (18 manusia/zombie Rocketbox + ghoul, kurus, raksasa, penjerit), masing-masing 3 LOD: `assets/chars.*`, `assets/ch`.
- 37 klip animasi: `assets/clips.*`. 34 material PBR: `assets/mat`.
- 141 properti (mobil, perabot, barang, tanaman) 3 LOD: `assets/props.*`, `assets/pr`. Daftar di `tools/props.list.mjs`.
- 5 senjata orang pertama beranimasi (pistol, shotgun, karabin, AK, linggis) + golok dan kapak: `assets/fps.*`, `assets/fp`.
- 231 SFX earshot, dicek dengan model pendengar earshot: `assets/sfx` (8,6 MB MP3).
- Total aset ±39 MB. Kredit lengkap: `CREDITS.md`.

## Status kode (update 29 Des 2026, sesi 2)

- **Engine render selesai** (`src/gfx/`): G-buffer PBR, bayangan bertingkat, GI + pantulan ray tracing (BVH kotak), awan volumetrik, kabut volumetrik, partikel GPU, hujan, TAA, bloom, eksposur otomatis. Preset: rendah, sedang, tinggi, ultra.
- **Dunia 5 km selesai** (`src/world/`): 20.949 gedung, semua lantai semua gedung bisa dimasuki, pintu, tangga, loot, rak terisi, jalan, sungai, pantai, bukit, menara radio, stadion. Digenerate di Web Worker, dimuat per area.
- **Tabrakan + navigasi zombie bertingkat** (`src/world/collide.js`): lolos uji jalan dari unit 704 ke lobi, ke minimarket, atap, polisi, RSUD, menara.
- **Kalibrasi visual**: albedo semua material disamakan ke nilai nyata, plafon hitam sudah diperbaiki (pelat lantai atas 2 cm terlalu tebal), cahaya pantul dalam ruangan dinaikkan.
- Belum dicek di GPU asli (container ini hanya punya rasteriser CPU), jadi FPS nyata belum terukur.

## Cerita (rencana final)

Judul **LANTAI 7**, "Nusapura, hari kesembilan". Pemain tinggal di unit 704. Tokoh: Pak Harun (706), Dinda (adik), dr. Ratna, Sersan Bagas.
1. Unit 704: bangun, radio, linggis, Pak Harun, turun 7 lantai.
2. Minimarket 24: makanan, obat, Bagas menjawab di radio.
3. Polres: kunci gudang senjata, pistol + shotgun, tahan serangan.
4. RSUD: genset, Dinda + dr. Ratna, bos Raksasa, sampel serum.
5. Menara Radio: jeriken bensin, nyalakan generator, siarkan panggilan, gerombolan.
6. Stadion: suar, bertahan 3 menit, bos, pilihan akhir.

## Update sesi 3: gameplay, cerita, antarmuka sudah tersambung

- **Game sudah jalan di browser** lewat `index.html` + `src/main.js`: layar judul (pemandangan fajar dari balkon 704), mulai cerita, lanjutkan simpanan, jeda, tas, peta, catatan, pengaturan, kontrol sentuh.
- **Gameplay** (`src/game/`): pemain (jalan, lari, jongkok, lompat, memanjat, lapar/haus), 7 senjata + lempar, 6 tipe zombie (jalan, lari, merangkak, penjerit, kurus, raksasa), loot di semua gedung, racik barang, mobil, cuaca dan siang/malam, simpan otomatis.
- **Cerita** (`src/game/story.js`): 6 bab, 30 langkah misi, dialog, catatan, misi sampingan obat jantung Pak Harun, 2 ending.
- **UI**: gaya rambu "Jalur Evakuasi". Ikon barang dirender dari model 3D: `assets/ic/icons.webp`.
- Sudah dicoba di browser: boot, judul, intro, radio, ambil linggis dan tas, Pak Harun, lawan zombie pertama. Sisa langkah cerita sedang diuji.

### Cara menguji cepat

```
export NODE_PATH=$(npm root -g)
node test/repl.cjs 9333 "uji&q=rendah&s=0.4&mt=256&dyn=0" 960 540 &   # sesi browser tetap hidup
bash test/w.sh 9333            # tunggu siap
bash test/e.sh 9333 'await import("/test/bantu.js"); return await fast(8)'   # percepat 8 detik permainan
curl -s localhost:9333/shot -d /tmp/a.jpg
```

## Update sesi 4: cerita tamat teruji, halaman sudah dibuat

- **Link main**: https://claude.ai/artifact/T9UhxNoBiEefVf5mPGvFeq (privat, dibagikan lewat tombol Share di claude.ai). Slug `d3bca13b-ed40-44c1-8b70-af3bb49fd582`.
- **Semua 30 langkah cerita sudah dimainkan sampai tamat**, termasuk kedua akhir cerita, layar statistik, dan mode bebas setelah tamat (bangun lagi di unit 704).
- Halaman claude.ai menolak file `.bin`, jadi paket model disimpan sebagai teks base64 (`assets/*.txt`) dan suara jadi satu `assets/sfx/sfx.mp3`. Sudah dicek: game sampai ke layar judul di sana.
- Perbaikan: mobil lebih kuat dan bisa dipakai di mana saja, lampu mobil dan stadion, asap dan api tanpa tepi keras, zombie tidak lagi nyangkut di sudut tembok, sudut trotoar yang bolong ditutup.
- **HP**: tata letak tegak dan mendatar dirapikan, tombol muncul sesuai keadaan (isi peluru hanya saat pegang senjata api, dan seterusnya).
- Menyebarkan versi baru: `bash tools/terbit.sh <folder>` lalu unggah file yang berubah ke artifact yang sama.

## Update sesi 5: poles visual, kampung, dan uji akhir

- **Kampung di tengah blok ruko**: 118 blok yang tengahnya kosong kini berisi 2.436 rumah yang bisa dimasuki, dengan gang, pagar, pohon, dan jemuran. Total **23.385 gedung**. Nomor gedung lama tidak berubah, jadi simpanan lama tetap cocok.
- **Rak minimarket** berisi barang berlabel (sereal, tepung, minyak, susu kaleng) lewat `src/world/goods.js`.
- **Jalan aspal ke menara radio** akhirnya tampil (dulu segitiganya terbalik). Bot sudah menyetir dari kota sampai puncak.
- **Malam hujan** tidak lagi hitam total, **senter** menjangkau lebih jauh, kain basah tidak lagi seperti logam.
- **Lereng bukit, genangan, dan cakrawala hujan** dirapikan. Bercak gelap dari ray tracing di lereng hilang.
- **Patah-patah 140 ms** saat mendekati rumah tertentu hilang, memori yang ditahan turun dari 341 MB ke 33 MB.
- **Resolusi dinamis** ditulis ulang: hanya turun kalau memang membantu.
- **Hasil uji**: 30 langkah cerita dimuat tanpa galat, bab 1 dan 2 dimainkan ulang dengan kontrol sungguhan, 181 denah tanpa ruangan buntu, 7 rute jalan lulus, preset sedang/tinggi/ultra jalan. Beban CPU median 3,8 ms per bingkai.
- **Adegan pembuka** bisa dilewati dengan Enter, atau di HP dengan mengetuk teks percakapan. Adegan bangun tidur sekarang berakhir menghadap jendela kamar (dulu ke tembok kosong).
- **Halaman main sudah diperbarui** ke versi ini: https://claude.ai/artifact/T9UhxNoBiEefVf5mPGvFeq (privat). Setelah itu preset rendah, sedang, tinggi, dan ultra dicek ulang tanpa galat, juga layar catatan di ukuran HP.
- Permintaan game yang sama dikirim tiga kali; semuanya merujuk ke game ini, tidak ada permintaan baru di dalamnya.
- `README.md` (dengan foto di `docs/gambar/`) dan `docs/ARSITEKTUR.md` sudah sesuai kode terbaru.

## Update sesi 6: gagal dimuat di HP Android, sudah diperbaiki

- **Laporan**: di HP muncul "shader deferred: The number of fragment samplers (17) is greater than the maximum number allowed (16)".
- **Sebab**: shader cahaya memakai 17 tekstur, GPU HP (dan banyak PC Windows) hanya mengizinkan 16. Browser tes mengizinkan 32, jadi tidak ketahuan.
- **Perbaikan**: AO dititipkan di alfa tekstur pantulan, dan tekstur yang tidak dipakai preset dibuang. Sekarang 15 di preset rendah, paling banyak 16 di preset lain. Gambar tetap sama.
- **Tes baru** `node test/batas.cjs <preset|auto> [hp|pc] [foto.png]` meniru batas GPU HP. Jalankan setiap kali shader berubah.
- Bilah nyawa tidak lagi tertimpa tombol senter di layar selebar 360 px.
- Belum diketahui: FPS di HP itu.

## Update sesi 7: diringankan untuk HP dan jadi APK

- **Permintaan**: "Lag Bng gua mau grafik bagus tapi tidak lag. Dan langsung jadikan APK Lantai 7".
- **Beban per bingkai turun sekitar separuh** di preset HP (resolusi sama, gambar praktis sama): perintah gambar 444-707 jadi 227-289, segitiga 0,9-1,2 juta jadi 0,41-0,71 juta, waktu render di komputer tes turun 27-31%.
- **Yang dipangkas**: atap hanya digambar untuk gedung beratap miring, bukit jauh digabung (380 perintah jadi puluhan), bayangan jauh tidak dihitung tiap bingkai, efek layar penuh versi hemat (`hemat: 1` di `src/gfx/renderer.js`, `RINGAN` di shader).
- **Pengatur kelancaran HP** (`laju()` di `src/main.js`): mengunci 60 atau 30 FPS yang rata, lalu memilih 1 dari 8 tingkat detail yang sanggup dijalankan HP itu. Pilihannya diingat. Setelan: Pengaturan > Gambar > "Laju gambar di HP".
- **APK**: `Lantai-7.apk` (43,5 MB, Android 7 ke atas, main tanpa internet). Dirakit dengan `tools/apk/buat.sh`, petunjuk ada di kepala berkas itu.
- **Kunci tanda tangan** (`kunci-lantai7.zip`) dikirim lewat chat dan sengaja TIDAK ada di repo. Simpan: tanpa kunci yang sama, versi baru tidak bisa menimpa versi lama dan simpanan hilang. Naikkan `versionCode` di `tools/apk/AndroidManifest.xml` setiap versi.
- **Tes baru**: `test/ukur.cjs` (beban per tempat), `test/tahap.cjs` (beban per tahap), `test/laju.cjs` (pengatur kelancaran dengan HP tiruan), `test/apk.cjs <apk>` (menjalankan isi APK seperti di WebView).
- **Belum diuji**: APK dan FPS di HP sungguhan. Container ini tidak punya GPU maupun emulator Android. Yang sudah lulus: isi APK dijalankan di Chromium dengan alamat dan aturan yang sama, tanda tangan sah, tombol kembali, dan simpanan.
- Halaman main di claude.ai juga sudah diperbarui ke versi ringan.

## Update sesi 8: mesin gambar baru khusus HP (hasil vote)

- **Laporan**: "Hp gua G99 LAG, RESO JUGA BURIK. Hilangkan yang membuat FPS turun 80% dan suruh aku vote". HP: Helio G99 (GPU Mali-G57 MC2), layar 720x1600.
- **Hasil vote**: buang bloom, kabut cahaya, dan AO; awan 3D dibuat hampir diam; kejar 60 FPS; jarak pandang 300 m. Bayangan jauh dan noda tempel TETAP ada.
- **Sebab burik**: pengatur kelancaran sesi 7 menurunkan resolusi sampai sekitar 430x190. Itu dibuang. Sekarang paling tinggi 720p asli dan tidak pernah di bawah sekitar 540p.
- **Mesin baru** `src/gfx/hp.js` (preset `hp`, otomatis di HP): benda langsung diterangi dan digambar ke layar dalam satu tahap, tepi dihaluskan MSAA 4x. Tidak ada G-buffer, TAA, bloom, AO, dan kabut volumetrik. Shader material sama; hanya `gOut` yang diganti lewat `DEFS.FWD`.
- **Awan** tetap bentuk 3D (raymarch), tapi disimpan di panorama dan digambar 1 dari 256 petak per bingkai.
- **Angka (komputer tes, per bingkai, lama jadi baru)**: tahap gambar 27 jadi 7, perintah gambar 226-283 jadi 103-194, segitiga 0,41-0,62 juta jadi 0,25-0,44 juta, perintah WebGL di jalan raya 2.616 jadi 1.381.
- **Pengatur kelancaran**: 5 tingkat, menurunkan jarak benda kecil dan resolusi sampai batas 540p sebelum menyerah ke 30 FPS. Kalau masih berat di tingkat terakhir, muat berikutnya tanpa MSAA (`noaa`).
- Setelan HP lama otomatis pindah ke mode "HP, ringan dan tajam". Mode lain masih bisa dipilih di Pengaturan > Gambar > Kualitas.
- **APK 1.1** (`versionCode` 2) memakai kunci yang sama, jadi bisa dipasang menimpa versi 1.0 dan simpanan tetap ada.
- **Tes baru**: `test/bagian.cjs` (biaya per lapisan di preset hp). `batas.cjs` lolos: hp memakai 10 tekstur (batas 16).
- **Belum diuji**: FPS di G99 sungguhan. Container tidak punya GPU HP.

## Berikutnya

1. **Minta foto layar G99 dengan FPS menyala** (Pengaturan > Gambar > Tampilkan FPS). Dari angka itu ketahuan apa yang masih perlu dipangkas.
2. Ide lanjutan: suara tokoh (sekarang teks), isi mal lebih beragam, tukar barang dengan penyintas.
3. Melanjutkan di akun lain: buka repo ini di branch `claude/optimistic-curie-nnp857`, lalu beri file ini ke Claude. Halaman mainnya privat di akun pembuatnya; di akun lain buat halaman baru dari hasil `bash tools/terbit.sh <folder>`.
