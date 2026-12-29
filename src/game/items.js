// Barang, tabel loot, resep rakitan, dan tas pemain.
import { Rng } from '../m.js';
// n nama, k model 3D, w berat (kg), c kelompok, d keterangan, use: efek saat dipakai
export const IT = {
  p9: { n: 'Peluru 9 mm', k: 'i_peluru', w: 0.012, c: 'amunisi', d: 'Untuk pistol.' },
  shell: { n: 'Peluru shotgun', k: 'i_shell', w: 0.04, c: 'amunisi', d: 'Kaliber 12.' },
  p556: { n: 'Peluru 5,56 mm', k: 'i_peluru', w: 0.012, c: 'amunisi', d: 'Untuk karabin.' },
  p762: { n: 'Peluru 7,62 mm', k: 'i_peluru', w: 0.017, c: 'amunisi', d: 'Untuk AK.' },
  air: { n: 'Air mineral', k: 'i_air', w: 0.5, c: 'makan', d: 'Haus berkurang banyak.', use: { water: 42 }, s: 'drink' },
  soda: { n: 'Minuman soda', k: 'i_soda', w: 0.35, c: 'makan', d: 'Haus berkurang, tenaga pulih.', use: { water: 22, stam: 60, food: 4 }, s: 'drink' },
  sarden: { n: 'Sarden kaleng', k: 'i_sarden', w: 0.25, c: 'makan', d: 'Mengenyangkan.', use: { food: 32 }, s: 'eat' },
  kaleng: { n: 'Makanan kaleng', k: 'i_kaleng', w: 0.4, c: 'makan', d: 'Mengenyangkan sekali.', use: { food: 40 }, s: 'eat' },
  mi: { n: 'Biskuit cokelat', k: 'i_mi', w: 0.12, c: 'makan', d: 'Camilan manis.', use: { food: 18 }, s: 'eat' },
  keripik: { n: 'Keripik', k: 'i_keripik', w: 0.08, c: 'makan', d: 'Asin. Bikin sedikit haus.', use: { food: 14, water: -4 }, s: 'eat' },
  perban: { n: 'Perban', k: 0, w: 0.08, c: 'medis', d: 'Hentikan pendarahan, luka ringan pulih.', use: { hp: 18, bleed: 1 }, s: 'bandage', t: 1.6 },
  obat: { n: 'Obat pereda nyeri', k: 'i_obat', w: 0.05, c: 'medis', d: 'Darah pulih perlahan.', use: { regen: 34 }, s: 'pills', t: 0.8 },
  medkit: { n: 'Kotak P3K', k: 'i_medkit', w: 0.8, c: 'medis', d: 'Pulihkan hampir semua luka.', use: { hp: 75, bleed: 1 }, s: 'bandage', t: 2.6 },
  kain: { n: 'Kain', k: 0, w: 0.1, c: 'bahan', d: 'Bahan perban dan sumbu molotov.' },
  lakban: { n: 'Lakban', k: 'i_lakban', w: 0.15, c: 'bahan', d: 'Bahan rakitan.' },
  botol: { n: 'Botol kaca', k: 'i_botol', w: 0.3, c: 'bahan', d: 'Bahan molotov. Bisa dilempar untuk mengalihkan zombie.' },
  bensin: { n: 'Bensin', k: 'i_jeriken', w: 0.8, c: 'bahan', d: 'Bahan bakar mobil dan molotov.' },
  besi: { n: 'Besi bekas', k: 0, w: 0.35, c: 'bahan', d: 'Paku, baut, potongan logam.' },
  mesiu: { n: 'Mesiu', k: 0, w: 0.05, c: 'bahan', d: 'Untuk membuat peluru dan bom.' },
  baterai: { n: 'Baterai senter', k: 0, w: 0.08, c: 'bahan', d: 'Dipakai otomatis saat senter habis.' },
  molotov: { n: 'Molotov', k: 'i_botol', w: 0.7, c: 'lempar', d: 'Membakar area.' },
  bom: { n: 'Bom rakitan', k: 'i_kaleng', w: 0.6, c: 'lempar', d: 'Meledak 2,5 detik setelah dilempar.' },
  linggis: { n: 'Linggis', k: 0, w: 2.2, c: 'senjata', d: 'Senjata dekat. Bisa membongkar pintu terkunci.' },
  golok: { n: 'Golok', k: 'w_golok', w: 0.9, c: 'senjata', d: 'Cepat dan tajam.' },
  kapak: { n: 'Kapak', k: 'w_kapak', w: 1.8, c: 'senjata', d: 'Lambat, tebasannya mematikan.' },
  pistol: { n: 'Pistol', k: 0, w: 0.9, c: 'senjata', d: 'Peluru 9 mm.' },
  shotgun: { n: 'Shotgun', k: 0, w: 3.2, c: 'senjata', d: 'Mematikan dari dekat.' },
  karabin: { n: 'Karabin', k: 0, w: 3.1, c: 'senjata', d: 'Otomatis, akurat. Peluru 5,56 mm.' },
  ak: { n: 'AK', k: 0, w: 3.6, c: 'senjata', d: 'Otomatis, tenaga besar. Peluru 7,62 mm.' },
  tas: { n: 'Tas gunung', k: 'i_tas', w: 0, c: 'penting', d: 'Daya angkut bertambah 14 kg.' },
  ht: { n: 'Radio HT', k: 'i_ht', w: 0.3, c: 'penting', d: 'Terhubung dengan Bagas dan Dinda.' },
  jantung: { n: 'Obat jantung Pak Harun', k: 'i_obat', w: 0.05, c: 'penting', d: 'Pak Harun butuh ini.' },
  kunci: { n: 'Kunci gudang senjata', k: 0, w: 0.05, c: 'penting', d: 'Milik Polres Nusapura.' },
  kuncimobil: { n: 'Kunci mobil patroli', k: 0, w: 0.05, c: 'penting', d: 'Mobil patroli di halaman Polres.' },
  serum: { n: 'Sampel serum', k: 'i_obat', w: 0.1, c: 'penting', d: 'Satu-satunya yang tersisa.' },
  suar: { n: 'Suar', k: 0, w: 0.2, c: 'penting', d: 'Tanda untuk helikopter.' },
  aki: { n: 'Aki', k: 'i_baterai', w: 4, c: 'penting', d: 'Sumber listrik radio.' },
};
export const KEL = { senjata: 'Senjata', lempar: 'Lempar', amunisi: 'Amunisi', medis: 'Medis', makan: 'Makanan', bahan: 'Bahan', penting: 'Penting' };
// barang yang tergeletak (k model) -> [id, jumlah min, maks]
export const PICK = { i_peluru: ['p9', 8, 18], i_shell: ['shell', 3, 7], i_kaleng: ['kaleng', 1, 1], i_jeriken: ['bensin', 2, 4], i_medkit: ['medkit', 1, 1], i_tas: ['tas', 1, 1], i_radio: ['baterai', 1, 2], i_ht: ['baterai', 1, 2], i_air: ['air', 1, 1], i_soda: ['soda', 1, 1], i_sarden: ['sarden', 1, 2], i_mi: ['mi', 1, 2], i_keripik: ['keripik', 1, 2], i_obat: ['obat', 1, 1], i_botol: ['botol', 1, 1], i_lakban: ['lakban', 1, 1], i_baterai: ['besi', 1, 3], i_buku: ['mesiu', 1, 1], w_golok: ['golok', 1, 1], w_kapak: ['kapak', 1, 1] };
// [barang, bobot, min, maks]; angka pertama = jumlah undian [min, maks], kedua = peluang kosong
const T = {
  lemari: [[1, 3], 0.12, ['kain', 7, 1, 3], ['perban', 2, 1, 1], ['baterai', 2, 1, 1], ['p9', 1.6, 4, 9], ['tas', 0.25, 1, 1], ['obat', 1, 1, 1], ['golok', 0.35, 1, 1]],
  laci: [[1, 2], 0.22, ['baterai', 4, 1, 2], ['lakban', 2.5, 1, 1], ['obat', 2, 1, 1], ['p9', 2, 3, 8], ['kain', 1.5, 1, 1], ['besi', 1.5, 1, 2], ['mi', 1, 1, 1], ['shell', 0.6, 2, 4]],
  kulkas: [[1, 3], 0.18, ['air', 5, 1, 2], ['soda', 4, 1, 2], ['kaleng', 2, 1, 1], ['sarden', 1.5, 1, 1]],
  dapur: [[1, 3], 0.18, ['sarden', 3, 1, 2], ['kaleng', 3, 1, 1], ['mi', 3, 1, 2], ['botol', 3, 1, 2], ['air', 2, 1, 1], ['golok', 0.6, 1, 1], ['keripik', 1.5, 1, 1]],
  kantor: [[1, 2], 0.32, ['baterai', 3, 1, 1], ['lakban', 3, 1, 1], ['mi', 2, 1, 1], ['obat', 1.4, 1, 1], ['soda', 1, 1, 1], ['p9', 0.7, 3, 7]],
  loker: [[1, 3], 0.16, ['p9', 3, 5, 12], ['kain', 3, 1, 2], ['perban', 2, 1, 1], ['shell', 1.4, 2, 5], ['mi', 1.5, 1, 1], ['baterai', 1.5, 1, 1], ['air', 1, 1, 1]],
  rak: [[1, 2], 0.25, ['besi', 4, 1, 3], ['lakban', 2, 1, 1], ['bensin', 1.4, 1, 2], ['botol', 2, 1, 2], ['mesiu', 1.4, 1, 1], ['kain', 1.5, 1, 1]],
  toko: [[1, 2], 0.3, ['mi', 4, 1, 3], ['keripik', 4, 1, 3], ['sarden', 3, 1, 2], ['air', 3, 1, 2], ['soda', 3, 1, 2], ['kaleng', 1.6, 1, 1], ['baterai', 1, 1, 1], ['perban', 0.8, 1, 1]],
  gudang: [[1, 3], 0.2, ['besi', 4, 1, 3], ['kain', 2, 1, 2], ['lakban', 2, 1, 1], ['botol', 2, 1, 2], ['bensin', 1.8, 1, 2], ['mesiu', 1.4, 1, 2], ['kapak', 0.3, 1, 1], ['kaleng', 1.5, 1, 2]],
  senjata: [[2, 4], 0, ['p9', 5, 12, 24], ['shell', 4, 5, 10], ['p556', 3, 15, 30], ['p762', 2.4, 15, 30], ['mesiu', 1.5, 2, 3], ['bom', 1, 1, 2], ['perban', 1, 1, 1], ['karabin', 0.35, 1, 1], ['ak', 0.45, 1, 1]],
  medis: [[1, 3], 0.08, ['perban', 5, 1, 2], ['obat', 4, 1, 2], ['medkit', 1.3, 1, 1], ['kain', 1, 1, 2]],
  sampah: [[1, 1], 0.5, ['botol', 4, 1, 2], ['kain', 3, 1, 1], ['besi', 2, 1, 1], ['keripik', 0.8, 1, 1]],
  buku: [[1, 1], 0.55, ['baterai', 2, 1, 1], ['mi', 1, 1, 1], ['obat', 1, 1, 1], ['p9', 0.6, 3, 6]],
  alat: [[1, 3], 0.12, ['besi', 4, 1, 3], ['lakban', 3, 1, 1], ['bensin', 2, 1, 2], ['kapak', 0.4, 1, 1], ['mesiu', 1.4, 1, 1]],
  mobil: [[1, 2], 0.3, ['bensin', 4, 1, 2], ['air', 1.5, 1, 1], ['kain', 2, 1, 1], ['besi', 2, 1, 2], ['perban', 1, 1, 1], ['p9', 0.9, 4, 8], ['mi', 1, 1, 1]],
  bensin: [[1, 1], 0, ['bensin', 1, 3, 5]],
  zombi: [[1, 2], 0.2, ['kain', 5, 1, 2], ['p9', 3, 3, 8], ['mi', 2, 1, 1], ['baterai', 2, 1, 1], ['obat', 1.2, 1, 1], ['air', 1.4, 1, 1], ['shell', 0.7, 1, 3], ['perban', 1.2, 1, 1]],
  minum: [[1, 2], 0.1, ['air', 3, 1, 2], ['soda', 4, 1, 3]],
};
export const sid = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
// isi sebuah tempat: [[id, jumlah], ...] (tetap untuk id yang sama)
export function roll(l, seed = 0) {
  const R = new Rng(sid(l.id) ^ seed); if (l.it) { const p = PICK[l.k]; if (!p) return []; let id = p[0]; if (l.k === 'i_peluru') id = R.pick(['p9', 'p9', 'p9', 'p556', 'p762']); return [[id, R.i(p[1], p[2])]]; }
  const t = T[l.tb] || T.laci, out = new Map(), [a, b] = t[0]; for (let n = R.i(a, b); n > 0; n--) { if (R.ok(t[1])) continue; let s = 0; for (let i = 2; i < t.length; i++) s += t[i][1]; let r = R.f() * s; for (let i = 2; i < t.length; i++) if ((r -= t[i][1]) <= 0) { const q = t[i]; out.set(q[0], (out.get(q[0]) || 0) + R.i(q[2], q[3])); break; } } return [...out];
}
export const NAMA = { i_jeriken: 'Jeriken bensin', lemari: 'Lemari', laci: 'Laci', laci2: 'Laci', bufet: 'Bufet', nakas: 'Nakas', nakas2: 'Nakas', kulkas: 'Kulkas', kulkas2: 'Kulkas', dapuratas: 'Lemari dapur', dapur: 'Dapur', bakcuci: 'Bak cuci', arsip: 'Lemari arsip', arsip2: 'Lemari arsip', loker: 'Loker', rakbesi: 'Rak besi', rak2: 'Rak', rak: 'Rak', rakgudang: 'Rak gudang', petiarmi: 'Peti amunisi', petikayu: 'Peti kayu', kotakp3k: 'Kotak P3K', troliobat: 'Troli obat', trolimedis: 'Troli medis', mejakerja: 'Meja kerja', mejakerja2: 'Meja kerja', dus2: 'Kardus', dus: 'Kardus', rakdus: 'Tumpukan dus', tempatsampah: 'Tempat sampah', rakbuku: 'Rak buku', mejabesi: 'Meja kerja', mejapacking: 'Meja packing', tongroda: 'Tong sampah', baksampah: 'Bak sampah', sampah: 'Sampah', sedan: 'Mobil', hatch: 'Mobil', sedan2: 'Mobil', pickup: 'Mobil bak', polisi: 'Mobil patroli', angkot: 'Angkot', truk: 'Truk', bus: 'Bus', rongsok: 'Bangkai mobil', motor: 'Motor', gerobak: 'Gerobak', karung: 'Karung', tenda: 'Tenda', drum: 'Drum', drum2: 'Drum', genset: 'Genset' };
// suara membuka tempat
export const BUKA = { lemari: 'cupboard', dapuratas: 'cupboard', bufet: 'drawer', laci: 'drawer', laci2: 'drawer', nakas: 'drawer', nakas2: 'drawer', kulkas: 'fridge_open', kulkas2: 'fridge_open', arsip: 'drawer', arsip2: 'drawer', loker: 'locker', petiarmi: 'crate', petikayu: 'crate', kotakp3k: 'zipper', mejakerja: 'drawer', mejakerja2: 'drawer', sedan: 'car_door', hatch: 'car_door', sedan2: 'car_door', pickup: 'car_door', polisi: 'car_door', angkot: 'car_door', truk: 'car_door', bus: 'car_door' };
export const RESEP = [
  { o: 'perban', n: 1, b: [['kain', 2]] },
  { o: 'medkit', n: 1, b: [['perban', 2], ['obat', 1], ['lakban', 1]] },
  { o: 'molotov', n: 1, b: [['botol', 1], ['kain', 1], ['bensin', 1]] },
  { o: 'bom', n: 1, b: [['besi', 2], ['mesiu', 2], ['lakban', 1]] },
  { o: 'p9', n: 10, b: [['mesiu', 1], ['besi', 1]] },
  { o: 'shell', n: 5, b: [['mesiu', 1], ['besi', 1], ['kain', 1]] },
];
export class Bag {
  constructor(d) { this.m = new Map(d || []); }
  n(id) { return this.m.get(id) || 0; }
  has(id, n = 1) { return this.n(id) >= n; }
  get cap() { return this.has('tas') ? 34 : 20; }
  get w() { let w = 0; for (const [k, n] of this.m) w += (IT[k]?.w || 0) * n; return w; }
  // berapa yang muat dari n buah
  fit(id, n) { const w = IT[id].w; return w <= 0 || IT[id].c === 'penting' ? n : Math.min(n, Math.max(0, Math.floor((this.cap - this.w + 1e-6) / w))); }
  add(id, n = 1) { this.m.set(id, this.n(id) + n); }
  del(id, n = 1) { const q = this.n(id) - n; if (q > 0) this.m.set(id, q); else this.m.delete(id); return q >= 0; }
  can(r) { return r.b.every(([k, n]) => this.has(k, n)); }
  make(r) { if (!this.can(r)) return false; for (const [k, n] of r.b) this.del(k, n); this.add(r.o, r.n); return true; }
  json() { return [...this.m]; }
}
