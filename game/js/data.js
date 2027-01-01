// Data game: kartu UPAE, musuh Ordo, peta, dan 20 level (alur Musim 1-2).

export const RARITY = {
  C: { color: '#9fb0c0', glow: '#d5e2ee', label: 'C', weight: 55, dupe: 20 },
  B: { color: '#35b8ff', glow: '#a5e2ff', label: 'B', weight: 30, dupe: 40 },
  A: { color: '#c46bff', glow: '#e9c4ff', label: 'A', weight: 12, dupe: 90 },
  S: { color: '#ffb52e', glow: '#ffe6a6', label: 'S', weight: 3, dupe: 200 },
};

export const ELEMENTS = {
  api: 'Api', es: 'Es', angin: 'Angin', tanah: 'Tanah', logam: 'Logam', api_biru: 'Api Biru',
  kabut: 'Kabut', bayangan: 'Bayangan', sonik: 'Sonik', pedang: 'Pedang', fisik: 'Fisik', gelap: 'Iblis',
};

// unlock = level yang harus diselesaikan agar kartu didapat dari cerita (0 = dari awal)
// gate   = level minimal sebelum kartu bisa muncul di Paket Kartu
export const HEROES = {
  renji: {
    name: 'Renji Kurosawa', short: 'Renji', title: 'Crimson Dragon', rarity: 'S', element: 'api', color: 0xff6a1a,
    cost: 150, range: 5.2, dmg: 34, rate: 1.05, atk: 'fireball', unlock: 0, gate: 0,
    atkName: 'Flame Burst', ult: 'True Dragon Fang', cd: 42,
    ultDesc: 'Naga api melesat menyusuri jalan dan membakar semua yang dilewati.',
    passive: 'Thermal Shock: x3 pada musuh beku. Saat HP kota di bawah 35%, jurusnya jadi LIMIT BREAKER.',
    quote: 'Hari ini aku tidak akan menyentuh Limit Breaker sedikit pun.',
    look: { hair: 'messy', hairColor: 0x1b1216, eye: 0xff8a2a, coat: 0x37402f, accent: 0xff6a1a, pants: 0x1c1e24, scale: 1.0 },
  },
  qabu: {
    name: 'Qabu Tenci', short: 'Qabu', title: 'Pedang Tanpa Elemen', rarity: 'S', element: 'pedang', color: 0xe8e4da,
    cost: 180, range: 3.6, dmg: 95, rate: 1.25, atk: 'slash', unlock: 8, gate: 0,
    atkName: 'Tebasan Baja Hitam', ult: 'Satu Tebasan', cd: 40,
    ultDesc: 'Satu tebasan raksasa membelah seluruh area di sekitarnya.',
    passive: 'Lv.0 tapi fisik di luar batas: kebal gravitasi dan setrum. Menembus zirah.',
    quote: 'Oi, bocah-bocah Sektor Nol! Jangan cuma melongo!',
    look: { hair: 'tied', hairColor: 0x17151a, eye: 0xd8c9a0, coat: 0x77736c, accent: 0x2a2626, pants: 0x2b2a2e, scale: 1.1, sword: true, lolli: true },
  },
  kaito: {
    name: 'Kaito Hoshino', short: 'Kaito', title: 'Frost Blade', rarity: 'A', element: 'es', color: 0x7fd4ff,
    cost: 120, range: 5.6, dmg: 24, rate: 0.95, atk: 'lance', unlock: 2, gate: 0,
    atkName: 'Ice Lance', ult: 'Glacial Prison', cd: 36,
    ultDesc: 'Membekukan kerumunan musuh di dalam penjara es.',
    passive: 'Serangan memperlambat musuh.',
    quote: 'Jangan mati konyol, bodoh!',
    look: { hair: 'shaggy', hairColor: 0xdfe8f2, eye: 0x4fc6ff, coat: 0x1f2c52, accent: 0x7fd4ff, pants: 0x171c30, scale: 1.02 },
  },
  yuna: {
    name: 'Yuna Mizuki', short: 'Yuna', title: 'Nona Angin', rarity: 'A', element: 'angin', color: 0x45e0a0,
    cost: 110, range: 5.2, dmg: 22, rate: 0.9, atk: 'blade', unlock: 4, gate: 0,
    atkName: 'Wind Cutter', ult: 'Sky Tornado', cd: 34,
    ultDesc: 'Tornado menyapu jalan dan menyeret musuh mundur.',
    passive: 'Sabit angin menembus barisan musuh.',
    quote: 'Terlambat! Wind Cutter!',
    look: { hair: 'pony', hairColor: 0xe6a23c, eye: 0x2fc98b, coat: 0x1d8486, accent: 0xeafff6, pants: 0x232a3c, scale: 0.95, female: true },
  },
  genda: {
    name: 'Kapten Daiki Genda', short: 'Genda', title: 'Gaia Rampart', rarity: 'A', element: 'tanah', color: 0xd3a35a,
    cost: 130, range: 4.4, dmg: 40, rate: 1.35, atk: 'rock', unlock: 3, gate: 0,
    atkName: 'Pilar Tanah', ult: "Tectonic Fortress: Gaia's Rampart", cd: 40,
    ultDesc: 'Benteng batu menutup jalan. Musuh harus menghancurkannya dulu.',
    passive: 'Pilar tanah menghantam area dan membuat musuh terhuyung.',
    quote: 'Kalian punya waktu tepat dua minggu di Sektor Nol ini.',
    look: { hair: 'buzz', hairColor: 0x211d1a, eye: 0x6b4a2a, coat: 0x4d5c33, accent: 0xc9a25a, pants: 0x35402a, scale: 1.15, scar: true, bulk: 1.22 },
  },
  takeru: {
    name: 'Takeru Shinohara', short: 'Takeru', title: 'Ahli Logam', rarity: 'B', element: 'logam', color: 0xc8d2e6,
    cost: 90, range: 4.8, dmg: 22, rate: 1.15, atk: 'chain', unlock: 6, gate: 0,
    atkName: 'Rantai Baja', ult: 'Kendali Logam', cd: 34,
    ultDesc: 'Mengangkat dan membanting semua logam di sekitarnya.',
    passive: 'Rantai menahan musuh sesaat.',
    quote: '...dan tanganmu itu terbuat dari logam.',
    look: { hair: 'slick', hairColor: 0x1d1b22, eye: 0x8aa0c0, coat: 0x5d6270, accent: 0xc8d2e6, pants: 0x2b2e38, scale: 1.04, glasses: true },
  },
  rukno: {
    name: 'Rukno', short: 'Rukno', title: 'Ninja Kecil', rarity: 'B', element: 'fisik', color: 0xff5a6a,
    cost: 70, range: 4.8, dmg: 14, rate: 0.42, atk: 'kunai', unlock: 13, gate: 0,
    atkName: 'Kunai', ult: 'Hujan Kunai', cd: 28,
    ultDesc: 'Kunai menghujani titik paling ramai.',
    passive: '20% peluang kritikal x2,5.',
    quote: 'Catatan: target tidak peka.',
    look: { hair: 'messy', hairColor: 0x14141c, eye: 0xb84050, coat: 0x1a1e30, accent: 0xd8303e, pants: 0x14161f, scale: 0.84, ninja: true },
  },
  riku: {
    name: 'Riku', short: 'Riku', title: 'Eks Ordo: Api Biru', rarity: 'B', element: 'api_biru', color: 0x3f7bff,
    cost: 80, range: 4.6, dmg: 9, rate: 0.32, atk: 'bluefire', unlock: 11, gate: 11,
    atkName: 'Azure Flame Stream', ult: 'Azure Flame Net', cd: 30,
    ultDesc: 'Jaring api biru di jalan: memperlambat dan membakar.',
    passive: 'Semburan cepat yang membakar.',
    quote: 'Demi makan siang yang bukan mi instan!!',
    look: { hair: 'spiky', hairColor: 0x2a55d9, eye: 0x58a0ff, coat: 0x1d2748, accent: 0x3f7bff, pants: 0x171c30, scale: 1.0 },
  },
  sora: {
    name: 'Sora', short: 'Sora', title: 'Eks Ordo: Kabut', rarity: 'B', element: 'kabut', color: 0xb48ce0,
    cost: 75, range: 4.4, dmg: 11, rate: 1.15, atk: 'mist', unlock: 11, gate: 11,
    atkName: 'Sleeping Mist', ult: 'Kabut Racun', cd: 30,
    ultDesc: 'Awan racun yang menetap di jalan.',
    passive: 'Kabut memperlambat satu kelompok musuh.',
    quote: 'Kabut sudah aktif! Maju, Riku!',
    look: { hair: 'shaggy', hairColor: 0x3caf50, eye: 0x9a6ad0, coat: 0x1d2748, accent: 0xb48ce0, pants: 0x171c30, scale: 1.0 },
  },
  kuro: {
    name: 'Kuro', short: 'Kuro', title: 'Eks Ordo: Bayangan', rarity: 'B', element: 'bayangan', color: 0x8a7dff,
    cost: 85, range: 5.4, dmg: 48, rate: 1.2, atk: 'shadow', unlock: 11, gate: 11,
    atkName: 'Bilah Bayangan', ult: 'Langkah Bayangan', cd: 30,
    ultDesc: 'Muncul dan menebas enam kali beruntun.',
    passive: 'Mengincar musuh terkuat.',
    quote: 'Sstt! Nanti ketahuan!',
    look: { hair: 'slick', hairColor: 0xe8e8f0, eye: 0x8a7dff, coat: 0x1a1a24, accent: 0x6a5acd, pants: 0x121218, scale: 1.02, mouthMask: true },
  },
  jiro: {
    name: 'Jiro', short: 'Jiro', title: 'Eks Ordo: Sonik', rarity: 'B', element: 'sonik', color: 0xffd84d,
    cost: 85, range: 4.4, dmg: 17, rate: 1.0, atk: 'sonic', unlock: 11, gate: 11,
    atkName: 'Sonic Stun', ult: 'Sonic Wave', cd: 34,
    ultDesc: 'Gelombang suara yang membuat semua musuh sekitar pingsan.',
    passive: 'Serangan area.',
    quote: 'Jangan lupakan aku, Nona Angin!',
    look: { hair: 'spiky', hairColor: 0x1c1a20, eye: 0xf0c030, coat: 0x1d2748, accent: 0xffd84d, pants: 0x171c30, scale: 1.03 },
  },
  iblis: {
    name: 'Iblis Kecil', short: 'Iblis', title: 'Papa Lengan Hitam!', rarity: 'B', element: 'gelap', color: 0xff6fae,
    cost: 70, range: 4.0, dmg: 16, rate: 0.85, atk: 'demonfire', unlock: 12, gate: 12,
    atkName: 'Sembur Iblis', ult: 'Lahap Beast Core', cd: 30,
    ultDesc: 'Melahap sampai 3 musuh kecil sekaligus dan jadi energi.',
    passive: 'Menghasilkan +3 energi per detik.',
    quote: 'Papa!',
    look: { imp: true, skin: 0xff9fc4, eye: 0xffd23a, scale: 0.62, hair: 'spiky', hairColor: 0x7a2050, coat: 0x6a2048, accent: 0xffd23a, pants: 0x401030 },
  },
  prajurit: {
    name: 'Prajurit UPAE', short: 'Prajurit', title: 'Pasukan Lapangan', rarity: 'C', element: 'fisik', color: 0x9fc06a,
    cost: 45, range: 4.6, dmg: 9, rate: 0.45, atk: 'bullet', unlock: 0, gate: 0, multi: true,
    atkName: 'Tembakan Senapan', ult: 'Granat', cd: 24,
    ultDesc: 'Melempar granat ke kerumunan.',
    passive: 'Bisa ditempatkan lebih dari satu.',
    quote: 'Siap, Kapten!',
    look: { hair: 'buzz', hairColor: 0x201c18, eye: 0x503820, coat: 0x556238, accent: 0x2c3420, pants: 0x3a442a, scale: 1.0, helmet: true, gun: 'rifle' },
  },
  sato: {
    name: 'Inspektur Kenji Sato', short: 'Sato', title: 'Detektif Curiga', rarity: 'C', element: 'fisik', color: 0xd8b878,
    cost: 55, range: 5.4, dmg: 18, rate: 0.75, atk: 'bullet', unlock: 0, gate: 0, mark: true,
    atkName: 'Pistol Dinas', ult: 'Tembakan Suar', cd: 28,
    ultDesc: 'Menandai dan mengagetkan semua musuh di sekitarnya.',
    passive: 'Sasarannya ditandai: menerima +25% damage.',
    quote: 'Detektif sepertiku selalu curiga, Kurosawa.',
    look: { hair: 'slick', hairColor: 0x1e1a18, eye: 0x4a3020, coat: 0x8d7a57, accent: 0x5a2a24, pants: 0x33302c, scale: 1.02, gun: 'pistol' },
  },
  haruto: {
    name: 'Haruto Takahashi', short: 'Haruto', title: 'Sahabat Renji', rarity: 'C', element: 'fisik', color: 0xff9a4d,
    cost: 40, range: 4.4, dmg: 10, rate: 0.85, atk: 'ball', unlock: 0, gate: 0,
    atkName: 'Lemparan Dodgeball', ult: 'Semangat!', cd: 30,
    ultDesc: 'Anggota sekitar menyerang jauh lebih cepat.',
    passive: 'Bola mendorong musuh mundur.',
    quote: 'Tapi itu Kurosawa! Renji Kurosawa!',
    look: { hair: 'spiky', hairColor: 0x7a4a22, eye: 0x8a5a2a, coat: 0x232c50, accent: 0xc23040, pants: 0x1a2038, scale: 0.98 },
  },
  shiori: {
    name: 'Shiori Fujimoto', short: 'Shiori', title: 'Analis Kelas', rarity: 'C', element: 'fisik', color: 0x9ad8ff,
    cost: 45, range: 5.2, dmg: 6, rate: 0.8, atk: 'analyze', unlock: 1, gate: 0,
    atkName: 'Analisis', ult: 'P3K Darurat', cd: 45,
    ultDesc: 'Memulihkan 3 HP kota dan menyadarkan anggota yang lumpuh.',
    passive: 'Analisisnya memperlambat musuh.',
    quote: 'Kurosawa-kun... kamu baik-baik saja?',
    look: { hair: 'twin', hairColor: 0x2c1f3d, eye: 0x7a5aa0, coat: 0x232c50, accent: 0xc23040, pants: 0x1a2038, scale: 0.92, female: true, glasses: true },
  },
};

export const HERO_IDS = Object.keys(HEROES);

// ---------------------------------------------------------------- musuh
export const ENEMIES = {
  agen: { name: 'Agen Ordo', hp: 62, speed: 1.35, reward: 6, dmg: 1, model: 'agent' },
  elit: { name: 'Agen Elit Bertopeng', hp: 150, speed: 1.55, reward: 11, dmg: 1, model: 'elite' },
  serigala: { name: 'Serigala Besi', hp: 70, speed: 2.1, reward: 7, dmg: 1, model: 'wolf' },
  raksasa: { name: 'Serigala Raksasa', hp: 520, speed: 0.9, reward: 30, dmg: 4, model: 'wolf', size: 2.0, armor: 0.25 },
  mantis: { name: 'Venomous Razor Mantis', hp: 170, speed: 1.9, reward: 13, dmg: 2, model: 'mantis' },
  juggernaut: { name: 'Obsidian Juggernaut', hp: 760, speed: 0.72, reward: 40, dmg: 6, model: 'bear', armor: 0.6 },
  tanpajiwa: { name: 'Makhluk Tanpa Jiwa', hp: 330, speed: 0.95, reward: 22, dmg: 3, model: 'soulless', blink: 6 },
  pemburu: { name: 'Pemburu Putih', hp: 380, speed: 1.15, reward: 26, dmg: 3, model: 'hunter', absorb: true },
  larva: { name: 'Bayangan Telur Iblis', hp: 105, speed: 1.7, reward: 8, dmg: 1, model: 'larva' },

  // komandan (mini-boss)
  xriku: { name: 'Eksekutif Api Biru', hp: 900, speed: 0.95, reward: 90, dmg: 6, model: 'exec', tint: 0x3f7bff, boss: true, abil: ['burnout'], every: 8 },
  xsora: { name: 'Eksekutif Racun', hp: 900, speed: 0.9, reward: 90, dmg: 6, model: 'exec', tint: 0x9a50d0, boss: true, abil: ['heal'], every: 6 },
  xkuro: { name: 'Eksekutif Bayangan', hp: 800, speed: 0.95, reward: 90, dmg: 6, model: 'exec', tint: 0x38384c, boss: true, abil: ['dash'], every: 6 },
  xjiro: { name: 'Eksekutif Sonik', hp: 950, speed: 0.9, reward: 90, dmg: 6, model: 'exec', tint: 0xe0c040, boss: true, abil: ['stun'], every: 9 },

  // boss
  abyssal: { name: 'Abyssal Iron Wolf  Lv.100 SS', hp: 2300, speed: 0.62, reward: 200, dmg: 20, model: 'wolf', size: 2.9, tint: 0x140a10, glow: 0xff2a2a, boss: true, abil: ['roar'], every: 10 },
  aoi: { name: 'Aoi Kanzaki - Shadow Kinetic', hp: 1500, speed: 0.95, reward: 200, dmg: 14, model: 'aoi', boss: true, abil: ['dash', 'shield'], every: 7 },
  hayato: { name: 'Hayato Kurose Lv.26 - Gravitasi', hp: 2800, speed: 0.6, reward: 250, dmg: 20, model: 'hayato', boss: true, abil: ['gravity'], every: 9 },
  ryoji: { name: 'Ryoji Tachibana Lv.38 - Thunder Sovereign', hp: 5200, speed: 0.55, reward: 400, dmg: 20, model: 'ryoji', boss: true, abil: ['thunder', 'shield'], every: 8 },
  alpha: { name: 'Alpha Obsidian Juggernaut', hp: 4200, speed: 0.48, reward: 300, dmg: 20, model: 'bear', size: 1.7, armor: 0.6, boss: true, abil: ['roar'], every: 9 },
  jiwa: { name: 'Tanpa Jiwa: Utusan Tachibana', hp: 5200, speed: 0.55, reward: 350, dmg: 20, model: 'soulless', size: 1.6, boss: true, blink: 7, abil: ['heal', 'summon'], every: 8, minion: 'tanpajiwa' },
  kapten: { name: 'Komandan Pemburu Putih', hp: 5600, speed: 0.6, reward: 350, dmg: 20, model: 'hunter', size: 1.55, absorb: true, boss: true, abil: ['shield', 'summon'], every: 10, minion: 'pemburu' },
  hayato50: { name: 'Hayato Kurose Lv.50', hp: 9000, speed: 0.52, reward: 500, dmg: 20, model: 'hayato', size: 1.15, glow: 0xb05aff, boss: true, abil: ['gravity', 'shield'], every: 7 },
  mutan: { name: 'Wolf Super F - Mutan Obsidian SS Lv.100', hp: 17000, speed: 0.46, reward: 900, dmg: 20, model: 'mutant', size: 1.7, boss: true, armor: 0.2, abil: ['roar', 'dash', 'summon', 'enrage'], every: 7, minion: 'serigala' },
};

// ---------------------------------------------------------------- peta
// jalan = daftar titik [x,z]; ujung jalan = Markas UPAE; pad = tempat menaruh kartu
export const MAPS = {
  sakuragi: {
    name: 'Distrik Sakuragi',
    paths: [[[-15, -6], [-6, -6], [-6, 2], [2, 2], [2, -5], [9, -5], [9, 4], [12, 4]]],
    hq: [13.6, 4],
    pads: [[-9.5, -3.8], [-8.6, -8.2], [-3.8, -3.8], [-8.4, 0.4], [-4, 0], [-3.5, 4.2], [0, -0.2], [0.2, 4.2], [4.2, -0.5], [4.3, -2.9], [6.8, -2.8], [6.8, 1.5], [11.3, -2], [11, 6.4]],
  },
  shibuya: {
    name: 'Persimpangan Shibuya',
    paths: [
      [[-15, -6], [-5, -6], [-5, 0], [5, 0], [5, 5], [12, 5]],
      [[-15, 7], [-9, 7], [-9, 0], [5, 0], [5, 5], [12, 5]],
    ],
    hq: [13.6, 5],
    pads: [[-11.3, -3.8], [-7.2, -3.8], [-11.4, 2.4], [-7, 2.4], [-6.8, 5], [-2.8, -2.2], [-2.8, 2.2], [1.5, -2.2], [1.5, 2.2], [7.2, -1.4], [7.3, 2.8], [2.8, 5.2], [9, 7.3], [9, 2.8]],
  },
  pelabuhan: {
    name: 'Dermaga dan Okutama',
    paths: [
      [[-2, -11], [-2, -6], [-10, -6], [-10, 2], [0, 2], [0, -3], [8, -3], [8, 5], [12, 5]],
      [[-15, 7], [-4, 7], [-4, 2], [0, 2], [0, -3], [8, -3], [8, 5], [12, 5]],
    ],
    hq: [13.6, 5],
    pads: [[-4.4, -8.4], [-6.8, -3.6], [-12.4, -2], [-7.6, -0.3], [-3, -0.4], [-6.5, 4.6], [-1.6, 4.4], [2.3, 0.2], [-2.3, -2.8], [2.5, -5.3], [5.8, -0.7], [10.3, -1], [6, 3], [10.4, 2.7]],
  },
  tokyo: {
    name: 'Jantung Tokyo - Sungai Sumida',
    paths: [
      [[-15, -7], [-7, -7], [-7, -3], [4, -3], [4, 0], [12, 0]],
      [[-15, 0], [-10, 0], [-10, 3], [-3, 3], [-3, 0], [12, 0]],
      [[-15, 8], [-4, 8], [-4, 6], [7, 6], [7, 0], [12, 0]],
    ],
    hq: [13.6, 0],
    pads: [[-9.3, -4.6], [-4.4, -5.2], [-1, -5.2], [-4.8, -0.9], [-0.6, -1.1], [6.2, -2.2], [9.2, -2.2], [9.4, 2.3], [4.8, 2.4], [1.8, 2.3], [-0.4, 4], [-7.2, 5.3], [-12.4, 2.4], [4.8, 8.2], [-1.4, 8.3]],
  },
};

// ---------------------------------------------------------------- 20 level
// gelombang: "jenis*jumlah@jeda+tunda#jalur"
const L = (n, title, map, theme, decor, brief, waves) => ({ n, season: n <= 10 ? 1 : 2, title, map, theme, decor, brief, waves });

export const LEVELS = [
  L(1, 'Malam Jatuhnya Bintang Merah', 'sakuragi', 'merah', 'kota',
    [['Sistem', 'Peringatan! Makhluk tak dikenal muncul di sekitar meteor.'], ['Renji', 'Apa-apaan serigala besi ini...?!'], ['Sistem', 'Sinkronisasi selesai. Pemilik elemen: Api.']],
    ['serigala*5@1.5', 'serigala*8@1.1', 'serigala*11@0.9']),
  L(2, 'Serangan Kedua', 'sakuragi', 'malam', 'kota',
    [['Sato', 'Polisi datang. Semua warga menjauh!'], ['Renji', 'Mereka datang lagi, lebih banyak dari tadi.']],
    ['serigala*7@1.1', 'serigala*10@0.8', 'serigala*8@0.9 raksasa*1@1+6', 'serigala*16@0.6']),
  L(3, 'Tiga Bayangan Raksasa', 'sakuragi', 'siang', 'kota',
    [['Sistem', 'Terdeteksi tiga monster Kelas-B di sekitar sekolah.'], ['Kaito', 'Bau belerang dan abu... Aku ikut.']],
    ['serigala*10@0.8', 'serigala*8@0.8 raksasa*1@1+4', 'serigala*18@0.55', 'raksasa*3@4']),
  L(4, 'Reaksi Termal', 'sakuragi', 'senja', 'kota',
    [['Sato', 'Peluru tidak mempan pada zirahnya!'], ['Kaito', 'Bekukan dulu, baru panaskan.'], ['Renji', 'Thermal Shock. Ayo!']],
    ['serigala*14@0.7', 'raksasa*2@5 serigala*8@0.9', 'serigala*20@0.5', 'raksasa*3@3 serigala*10@0.6', 'raksasa*4@3']),
  L(5, 'Kekuatan Over Power', 'sakuragi', 'merah', 'kota',
    [['Sistem', 'Evolusi terdeteksi. Peluang hidup: 0,00%.'], ['Renji', 'Kalau begitu... akan kuubah angkanya.']],
    ['serigala*16@0.6', 'raksasa*3@3 serigala*10@0.6', 'serigala*24@0.45', 'abyssal*1 serigala*12@1.2+5']),
  L(6, 'Siswi Pindahan dari Bayangan', 'shibuya', 'senja', 'kota',
    [['Aoi', 'Sepertinya sekolah ini jauh lebih seru dari yang kubayangkan.'], ['Renji', 'Ordo Kurotsuki... di kota kami?!']],
    ['agen*8@1.1#0', 'agen*8@1#1', 'agen*10@0.9#0 agen*10@0.9#1', 'elit*6@1.2#0 serigala*10@0.7#1', 'agen*10@0.7#1 aoi*1+4#0']),
  L(7, 'Tekanan Gravitasi', 'shibuya', 'senja', 'kota',
    [['Genda', 'Sinyal diacak. Lindungi warga!'], ['Hayato', 'Tahan tekananku, bocah!']],
    ['agen*12@0.8#0 agen*12@0.8#1', 'elit*8@1#0 agen*10@0.8#1', 'serigala*18@0.5#1 elit*6@1.2#0', 'agen*18@0.5#0 raksasa*2@4#1', 'elit*8@1#1 hayato*1+5#0']),
  L(8, 'Di Bawah Langit yang Menghitam', 'shibuya', 'badai', 'kota',
    [['Yuna', 'Lima eksekutif di atap... ini jebakan!'], ['Sistem', 'LARI.'], ['Renji', 'Tidak. Kota ini di belakangku.']],
    ['elit*10@0.9#0 agen*14@0.7#1', 'xriku*1#0 agen*14@0.8#1', 'serigala*20@0.5#0 elit*10@0.9#1', 'xsora*1#1 elit*10@0.9#0', 'raksasa*3@3#0 agen*20@0.5#1']),
  L(9, 'Benteng Tanah dan Pedang', 'shibuya', 'badai', 'kota',
    [['Genda', "Anak-anak, mundur! Gaia's Rampart!"], ['Qabu', 'Oi, bocah-bocah! Jangan cuma melongo!']],
    ['elit*12@0.8#0 elit*8@0.9#1', 'xkuro*1#0 agen*20@0.5#1', 'raksasa*3@3#1 elit*10@0.8#0', 'xjiro*1#1 serigala*24@0.45#0', 'elit*14@0.7#0 hayato*1+6#1']),
  L(10, 'Akhir dari Langit Hitam', 'shibuya', 'badai', 'kota',
    [['Ryoji', 'Aku Ryoji Tachibana, pemimpin Ordo Kurotsuki.'], ['Renji', 'Seratus persen. Kita akhiri di sini!']],
    ['elit*14@0.7#0 elit*14@0.7#1', 'raksasa*4@2.5#0 serigala*24@0.4#1', 'xkuro*1#0 xsora*1+3#1 elit*10@0.8#0', 'aoi*1#1 agen*30@0.35#0', 'ryoji*1#0 elit*14@1.2+6#1']),
  L(11, 'Telur Bertanduk Iblis', 'pelabuhan', 'malam', 'hutan',
    [['Takeru', 'Suhunya 800 derajat. Telurnya... berdenyut.'], ['Riku', 'Kami melamar kerja! Gaji UMR pun tidak apa!'], ['Kaito', '...Kalian membangunkanku untuk ini?']],
    ['larva*10@0.9#0', 'larva*12@0.7#1 larva*8@0.9#0', 'elit*10@0.9#0 larva*14@0.6#1', 'juggernaut*1#1 larva*18@0.5#0', 'juggernaut*2@6#0 larva*24@0.4#1']),
  L(12, 'Monster Pelabuhan', 'pelabuhan', 'senja', 'pelabuhan',
    [['Kuroda', 'Razor Mantis mengamuk di dermaga. Segera ke sana.'], ['Yuna', 'Hati-hati, sabitnya beracun!']],
    ['mantis*6@1.2#0', 'mantis*8@1#1 larva*10@0.7#0', 'mantis*12@0.8#0 elit*8@1#1', 'juggernaut*2@5#1 mantis*8@1#0', 'mantis*14@0.6#1 mantis*14@0.6#0', 'juggernaut*3@4#0 larva*30@0.35#1']),
  L(13, 'Obsidian Juggernaut', 'pelabuhan', 'malam', 'pelabuhan',
    [['Sistem', 'Zirah obsidian: serangan biasa berkurang 60%.'], ['Renji', 'Beku lalu bakar. Sudah kuhafal.']],
    ['juggernaut*2@6#0 larva*12@0.7#1', 'mantis*14@0.7#1 larva*16@0.5#0', 'juggernaut*3@4#1 elit*10@0.9#0', 'mantis*20@0.5#0 juggernaut*2@5#1', 'alpha*1#0 mantis*14@0.9+4#1']),
  L(14, 'Cokelat dan Dendam Gravitasi', 'pelabuhan', 'malam', 'kota',
    [['Hayato', 'Selamat Valentine. Kukembalikan semua dendamku!'], ['Kuro', 'Kami sekarang karyawan UPAE. Ada asuransinya.']],
    ['elit*16@0.6#0 elit*10@0.8#1', 'mantis*18@0.5#1 raksasa*3@3#0', 'juggernaut*3@4#0 agen*30@0.35#1', 'elit*20@0.5#1 mantis*14@0.7#0', 'hayato*1#0 elit*14@1+4#1']),
  L(15, 'Api Tanpa Batas di Okutama', 'pelabuhan', 'badai', 'hutan',
    [['Ryoji', 'Naiklah ke puncak, Crimson Dragon.'], ['Renji', 'Kali ini kendaliku sempurna.']],
    ['elit*18@0.6#0 serigala*20@0.5#1', 'raksasa*4@3#0 mantis*16@0.6#1', 'juggernaut*3@4#1 elit*16@0.6#0', 'tanpajiwa*6@2#0 larva*30@0.35#1', 'aoi*1#1 elit*20@0.5#0', 'ryoji*1#0 raksasa*3@5+4#1']),
  L(16, 'Teror Makhluk Tanpa Jiwa', 'tokyo', 'merah', 'kota',
    [['Ryoji', 'Jangan lawan mereka dengan pukulan biasa.'], ['Sistem', 'Makhluk itu bisa berpindah tempat.']],
    ['tanpajiwa*6@2#0 elit*10@0.9#1', 'tanpajiwa*8@1.6#2 larva*20@0.4#1', 'juggernaut*3@4#0 tanpajiwa*6@2#2', 'mantis*18@0.5#1 tanpajiwa*8@1.5#0', 'raksasa*5@2.5#2 elit*20@0.5#1', 'jiwa*1#1 tanpajiwa*6@3+5#0']),
  L(17, 'Pemburu dari Balik Awan', 'tokyo', 'siang', 'kota',
    [['Takeru', 'Segitiga putih itu menyerap elemen!'], ['Sato', 'Kalau begitu pakai peluru dan pedang.']],
    ['pemburu*5@2#0 elit*12@0.8#2', 'pemburu*7@1.6#1 mantis*14@0.7#0', 'pemburu*8@1.4#2 tanpajiwa*6@2#1', 'juggernaut*4@3#0 pemburu*6@2#2', 'raksasa*5@2.5#1 elit*24@0.4#0', 'kapten*1#1 pemburu*8@2+5#2']),
  L(18, 'Langit yang Terbalik', 'tokyo', 'badai', 'kota',
    [['Hayato', 'Serahkan empat pengkhianat itu, atau kotamu kuangkat!'], ['Renji', 'Mereka teman kami sekarang.']],
    ['elit*20@0.5#0 pemburu*6@1.8#2', 'juggernaut*5@2.5#1 larva*30@0.3#0', 'tanpajiwa*10@1.4#2 mantis*20@0.5#1', 'raksasa*6@2#0 pemburu*8@1.5#1', 'xkuro*1#0 xjiro*1#1 xriku*1#2', 'hayato50*1#1 elit*30@0.5+4#0']),
  L(19, 'Bisikan Iblis di Langit Tokyo', 'tokyo', 'merah', 'kota',
    [['Sistem', 'Energi obsidian tak wajar terdeteksi.'], ['Genda', 'Semua unit bertahan. Ini belum puncaknya.']],
    ['pemburu*10@1.2#0 mantis*20@0.5#2', 'juggernaut*5@2.5#1 tanpajiwa*10@1.4#0', 'raksasa*7@1.8#2 serigala*40@0.25#1', 'aoi*1#0 hayato*1+6#2 elit*30@0.4#1', 'alpha*1#1 pemburu*10@1.4#0 larva*40@0.3#2', 'jiwa*1#0 kapten*1+8#2']),
  L(20, 'FINAL: Lima Ratus Persen', 'tokyo', 'merah', 'kota',
    [['Warga', 'Semangat, UPAE! Kami percaya pada kalian!'], ['Genda', 'Ini pertahanan terakhir Tokyo.'], ['Renji', 'Flame Drive... LIMA RATUS PERSEN!']],
    ['serigala*30@0.35#0 serigala*30@0.35#1 serigala*30@0.35#2', 'raksasa*6@2#1 elit*30@0.4#0', 'juggernaut*6@2#2 pemburu*10@1.2#1', 'tanpajiwa*14@1#0 mantis*30@0.35#2', 'alpha*1#0 jiwa*1+6#2 elit*30@0.4#1', 'mutan*1#1 serigala*20@1.5+8#0 serigala*20@1.5+8#2']),
];

export function parseWave(str, pathCount) {
  return str.trim().split(/\s+/).map(tok => {
    const m = tok.match(/^([a-z0-9]+?)\*(\d+)(?:@([\d.]+))?(?:\+([\d.]+))?(?:#(\d))?$/);
    if (!m) throw new Error('gelombang salah: ' + tok);
    return { type: m[1], count: +m[2], gap: +(m[3] || 1), delay: +(m[4] || 0), path: Math.min(+(m[5] || 0), pathCount - 1) };
  });
}

// Pengali HP musuh per level, disetel dengan simulasi bot (20 level).
[1.0, 1.3, 1.6, 2.0, 2.3, 1.9, 2.4, 2.8, 2.9, 1.85, 2.9, 3.2, 2.6, 3.4, 2.8, 1.85, 1.2, 1.6, 1.7, 1.28]
  .forEach((k, i) => { LEVELS[i].k = k; });
