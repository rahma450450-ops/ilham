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

## 2026-12-26: Game "Kios Kartu Semesta"

**Permintaan:** game jualan kartu karakter fiksi, kostum bisa dirakit, bikin kartu gratis, NPC punya emosi dan dialog, NPC bertanding dengan NPC, kotak nomor acak 200 ribu, grafik bagus, waktu 15 menit.

**Cara main:** buka `index.html` di browser (letakkan `art.js`, `npc.js`, `game.js` di folder yang sama).

**File**
- `index.html`: halaman dan gaya tampilan
- `art.js`: gambar karakter, latar tier, daftar pilihan kostum (`OPT`), tier dan harga (`TIER`), stat kostum (`STAT`)
- `npc.js`: 12 warga (uang, gaji, `iq` pilih nomor, `sabar`, `panas` = gampang marah) dan semua dialognya
- `game.js`: jual beli, emosi, obrolan ketik bebas (`obrol`), kotak nomor, arena, simpan otomatis

**Tier dan harga dasar**
| Alam | Tier | Nama | Harga | Maks cetak |
|---|---|---|---|---|
| Bumi | E | Penakut | 5 rb | 10 |
| Bumi | D | Berani | 20 rb | 10 |
| Bumi | C | Kuat | 60 rb | 10 |
| Bumi | B | Manusia Super | 150 rb | 8 |
| Bumi | A | Superhero Benua | 400 rb | 6 |
| Kosmik | S | Penghancur Bulan | 1,2 jt | 4 |
| Kosmik | SS | Pemakan Bintang | 3,5 jt | 3 |
| Kosmik | X | Dewa | 9 jt | 2 |
| Kosmik | XX | Realitas Eksklusif | 25 jt | 1 |

**Keputusan yang diambil (boleh diubah)**
- "Kartu ditaruh" diartikan dua cara: ditaruh di kotak nomor, dan dipertaruhkan di arena (yang menang mengambil kartu lawan).
- Kotak nomor: 48 nomor, Rp25 rb per nomor, 200 ribu = 8 tebakan, petunjuk panas (sebelah hadiah) atau dingin.
- Kartu gratis dibuat, tapi harga turun kalau tier yang sama terlalu sering terjual hari itu.
- NPC ingat janji, kekalahan, dan perlakuan pemain. Bohong "tidak ada" padahal ada di etalase bikin mereka curiga.
- Dialog memakai kata kunci, bukan AI, jadi bisa dimainkan offline.

**Uji:** 7.000 klik acak dan simulasi 25 hari tanpa error; NPC menang kotak nomor 15 dari 37 kali.

**Ide lanjutan:** suara karakter, lebih banyak kostum, turnamen mingguan, dialog NPC pakai AI, simpanan yang bisa dipindah antar perangkat.
