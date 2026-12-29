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
| Platform | Game web (WebGL2 + three.js), desktop dan HP | Bisa langsung dimainkan tanpa instal; container ini tidak punya Unreal/GPU |
| earshot | Tool `Leonxlnx/earshot` di GitHub (MIT, hasil render bebas dipakai) | Itu SFX generator untuk coding agent |
| "3+" | Ditafsirkan: minimal 3 tipe zombie dan 3 bab, plus opsi "Mode 3+" (tanpa darah) | Kalimatnya ambigu, jadi semua tafsir dipenuhi |
| freesound.org | Tidak dipakai | robots.txt mereka melarang bot |

## Sumber aset (semua lisensi bebas pakai ulang)

- Tekstur PBR: Poly Haven CC0, lewat HF `hanshuo123i/polyhaven-textures-1k`.
- Manusia/zombie rigged: Microsoft Rocketbox MIT, lewat HF `codepawl/rocketbox-avatars-glb`.
- Mocap jalan zombie: 100STYLE CC BY 4.0 (gaya `Zombie`), lewat HF `codepawl/100style-glb`.
- Mobil, senjata, furnitur: Objaverse (hanya CC BY / CC0), lewat HF `allenai/objaverse`.
- Atribusi lengkap akan ada di `CREDITS.md`.
