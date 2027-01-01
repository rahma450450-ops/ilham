# Ekskavator EX-200: addon Minecraft Bedrock 1.26+

![preview](docs/preview.jpg)

**Unduh:** [`dist/Excavator_EX200_1.26.mcaddon`](dist/Excavator_EX200_1.26.mcaddon)

## Pasang
1. Buka file `.mcaddon`, Minecraft mengimpor otomatis.
2. Buat / edit dunia, lalu aktifkan **Behavior Pack** dan **Resource Pack** "Ekskavator EX-200". Tidak perlu fitur eksperimental.
3. Ambil telur spawn "Ekskavator EX-200" (Kreatif) atau racik di meja kerja:
   `besi, piston, tuas / blok besi, tungku, blok besi / minecart, blok redstone, minecart`.

## Kontrol
| Aksi | Cara |
|---|---|
| Naik / turun | Interaksi / jongkok |
| Jalan | Stik atau WASD (mesin berjalan ke arah pandang) |
| Arahkan lengan | Lihat titik yang mau digarap: kotak hijau = terjangkau, merah = tidak |
| Bekerja | Tahan **Lompat**, atau pakai item di hotbar |
| Ganti mode | Pilih ikon hotbar: Gali, Timbun, Ratakan, Bikin Jalan, Panel |

- **Gali**: hasil masuk muatan mesin (54 slot), ambil lewat Panel.
- **Timbun**: menuang tanah/batu dari muatan.
- **Ratakan**: area 5x5 setinggi rantai.
- **Bikin Jalan**: nyalakan, lalu dorong maju. Bukit dipotong, lubang dan air diberi pondasi, aspal diberi marka. Lebar 3/5/7, datar/menanjak/menurun.
- **Panel**: ukuran bucket, kecepatan, gaya kemudi, klakson, ambil muatan, kemas mesin jadi item.

## Tidak menembus objek
Badan, rantai, bobot belakang, dan lengan dicek ke blok di sekitarnya setiap tick. Peti dan wadah lain, bedrock, obsidian, serta pijakan mesin tidak bisa digali. Mode Jalan dan Ratakan hanya memotong medan alami; bangunan pemain dilewati atau jalan berhenti, kecuali "Izinkan bongkar bangunan" dinyalakan.

## Bangun ulang
```
pip install pillow numpy scipy
python3 tools/build_model.py    # model + tekstur
python3 tools/build_packs.py    # JSON, blok, ikon, bahasa
python3 tools/build_sounds.py <folder mp3 Freesound, nama file = nomor id>
python3 tools/pack.py           # .mcaddon
```
Sumber suara dan tekstur: [`addon/CREDITS.md`](addon/CREDITS.md).

---

# Addon Senso (Gergaji Mesin) Sulawesi Selatan

File siap pasang: `dist/Senso_Sulsel_1.26.mcaddon` (Minecraft Bedrock 1.26+, tanpa fitur eksperimental). Terpisah dari addon ekskavator.

![Senso](docs/senso.jpg)
![Pohon tumbang](docs/senso_tumbang.jpg)

| Aksi | Cara |
|---|---|
| Hidupkan mesin | Pegang Senso, tekan **pakai** (tombol "Tarik Mesin" di HP) |
| Gas / potong | Tahan **pakai**, atau tahan tombol hancurkan |
| Tebang pohon | Arahkan ke batang; pohon rebah ke arah pandanganmu |
| Potong kayu rebah | Tahan gas pada batang: 1 blok kayu per potongan |
| Belah papan | **Jongkok** + gas pada kayu rebah: 5 papan |
| Matikan | Jongkok + pakai ke arah kosong, atau ganti item |
| Isi bensin | Pegang Jerigen Bensin, tekan pakai |

Resep Senso (`F` pemantik, `R` redstone, `P` piston, `I` besi, `C` batu bara): `__F` / `RPI` / `ICI`. Jerigen (2 buah): 1 besi di atas 2 batu bara atau arang.

Bangun ulang: `python3 tools/senso/build_model.py`, `build_packs.py`, `build_sounds.py <folder mp3>`, lalu `pack.py`. Ikon item dan ikon pack dibuat dari render model dan tidak ikut dibangun ulang.

---

# Shader Tanoa Vibrant

File siap pasang: `dist/Tanoa_Vibrant_1.26.mcpack` (Minecraft Bedrock 1.26+, tanpa MBLoader). Berjalan di atas **Vibrant Visuals**, mesin grafis bawaan Minecraft.

![Simulasi](docs/tanoa.jpg)

1. Buka file `.mcpack`, lalu aktifkan di **Pengaturan > Sumber Daya Global**.
2. **Pengaturan > Video > Mode Grafis > Vibrant Visuals**. Tanpa ini bayangan tidak muncul.
3. Pilih kualitas lewat ikon gerigi pack: Ultra, Ringan, Bayangan Kotak, atau Seimbang.

Bangun ulang: `python3 tools/tanoa/build.py <resource_pack bedrock-samples>`, lalu periksa dengan `check.py`.

---

# Shader Tanoa Non-Vibrant

File siap pasang: `dist/Tanoa_NonVibrant_1.26.mcaddon` (Minecraft Bedrock 1.26+). Jalan di mode grafis biasa: **tanpa Vibrant Visuals, tanpa MBLoader**, tanpa fitur eksperimental. Jangan dipakai bersamaan dengan Tanoa Vibrant.

![Simulasi](docs/tanoa_nonvibrant.jpg)

1. Buka file `.mcaddon`.
2. Di pengaturan dunia, aktifkan Behavior Pack **dan** Resource Pack "Tanoa Non-Vibrant".
3. Atur beban lewat chat: `/tanoa:bayangan mati`, `ringan`, `sedang` (bawaan), atau `tinggi`.

Bayangan dihitung skrip, jadi hanya muncul di dunia yang memasang Behavior Pack-nya. Di server orang lain hanya langit, air, dan kabut yang berubah.

Bangun ulang: `python3 tools/tanoa_nv/build.py <resource_pack bedrock-samples>`.
