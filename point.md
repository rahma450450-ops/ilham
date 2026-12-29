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

## Berikutnya

1. Uji: tidur, Mode 3+, semua senjata dan barang genggam, preset sedang/tinggi/ultra, suara.
2. Polesan: rak minimarket masih kotak polos, pola berulang di lereng bukit basah.
3. Perbarui `README.md`, `docs/ARSITEKTUR.md`, `CREDITS.md`, lalu commit dan perbarui halaman.
4. FPS nyata belum pernah diukur karena container ini tidak punya GPU.
