# Catatan Diskusi

File ini merangkum semua poin supaya diskusi bisa dilanjutkan di akun lain.

## 2026-12-26: Game "Smartphone Brand 2010–2025"

### Permintaan
- Bikin merek HP sendiri, lalu jual di toko official.
- NPC anak kecil dan dewasa, dialognya realistis dan jawabannya bisa ditekan. Contoh: bocil tanya HP gaming, pilihan: 1 ada, 2 tidak ada tapi dicarikan, 3 panggil orang tua dulu.
- Ada ibu memarahi anaknya, cewek mau HP bagus sampai jadi masalah.
- NPC bisa menyebut merek, misalnya menanyakan HP yang baru diluncurkan.

### Yang sudah jadi (`index.html`, satu file, branch `claude/blissful-goldberg-emtb6r`)
- Buat merek: nama, warna, logo, panggilan (Kak/Mas/Mbak/Bang).
- Rancang HP: 6 komponen mengikuti tahun aslinya, warna, kualitas, harga, jumlah produksi. Bentuk HP berubah sesuai zaman.
- 1 giliran = 1 kuartal, total 64 kuartal (Jan 2010 sampai Des 2025).
- Toko: 4–5 pelanggan per kuartal, 24 cerita utama dan 13 cerita lanjutan (pelanggan balik lagi karena keputusan pemain).
- Tipe NPC: bocil, anak SMA, cewek, cowok, ibu, bapak, nenek, kakek, ojol. 9 ekspresi wajah, suara, dan masker saat pandemi.
- NPC menyebut merek pemain dan HP pesaing asli sesuai tahun rilisnya (iPhone 4, Galaxy S II, Redmi Note 4, dst.).
- Bisnis: iklan, naik kelas toko (ruko sampai flagship), toko online, riset, pinjaman bank, peringkat merek.
- Simpan otomatis + kode simpanan untuk pindah HP atau akun.

### Keputusan
- Bentuk 2D bergambar di browser, supaya ringan di HP.
- Angka pangsa pasar pesaing adalah rekaan untuk permainan.

### Cara menambah dialog
Semua cerita ada di objek `D` di `index.html`. Baris ditulis `"siapa:raut:teks"`, pilihan ditulis `[teks, tujuan, efek]`.

### Ide lanjutan (belum dibuat)
- Suara orang asli untuk NPC, toko cabang kota lain, karyawan dengan sifat sendiri, acara peluncuran HP.

## 2026-12-26: Instalasi plugin `claude-code-setup`
- `/plugin install` tidak tersedia di sesi cloud, plugin belum terinstal. Kartu instal sudah ditampilkan di chat.
- Catatan lama juga ada di branch `claude/determined-keller-hsztbh`.
