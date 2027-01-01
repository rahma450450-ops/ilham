// Statistik tempur 2D. range = jarak serang (meter), rate = detik per serangan.
// atk: slash/punch/stomp/claw/bite = jarak dekat, gun = peluru, sisanya proyektil.
export const UNITS = {
  staf: { hp: 130, spd: 2.4, cost: 50, cool: 4, range: 0.9, dmg: 6, rate: 1.2, atk: 'punch', type: 'fisik' },

  renji: { hp: 430, spd: 2.7, range: 5.2, dmg: 46, rate: 1.1, atk: 'fireball', type: 'api', splash: 1.1, cool: 20 },
  qabu: { hp: 1000, spd: 2.9, range: 1.5, dmg: 110, rate: 1.25, atk: 'slash', type: 'pedang', splash: 1.7, cool: 22 },
  kaito: { hp: 430, spd: 2.7, range: 5.4, dmg: 34, rate: 1.0, atk: 'lance', type: 'es', cool: 16 },
  yuna: { hp: 380, spd: 3.1, range: 5.0, dmg: 28, rate: 0.95, atk: 'blade', type: 'angin', pierce: true, cool: 15 },
  genda: { hp: 1100, spd: 2.1, range: 1.6, dmg: 60, rate: 1.4, atk: 'stomp', type: 'tanah', splash: 1.8, cool: 18 },
  takeru: { hp: 480, spd: 2.4, range: 3.0, dmg: 34, rate: 1.15, atk: 'chain', type: 'logam', cool: 14 },
  rukno: { hp: 340, spd: 3.7, range: 4.2, dmg: 17, rate: 0.45, atk: 'kunai', type: 'fisik', crit: 0.2, cool: 11 },
  riku: { hp: 400, spd: 2.7, range: 3.6, dmg: 11, rate: 0.32, atk: 'bluefire', type: 'api_biru', cool: 12 },
  sora: { hp: 380, spd: 2.5, range: 4.4, dmg: 17, rate: 1.1, atk: 'mist', type: 'kabut', splash: 1.5, cool: 12 },
  kuro: { hp: 460, spd: 3.8, range: 1.3, dmg: 62, rate: 0.95, atk: 'claw', type: 'bayangan', cool: 13 },
  jiro: { hp: 540, spd: 2.8, range: 2.8, dmg: 24, rate: 1.0, atk: 'sonic', type: 'sonik', splash: 1.6, cool: 13 },
  iblis: { hp: 320, spd: 3.0, range: 3.4, dmg: 20, rate: 0.8, atk: 'demonfire', type: 'gelap', fly: 0.9, cool: 12 },
  prajurit: { hp: 260, spd: 2.5, range: 4.8, dmg: 10, rate: 0.45, atk: 'gun', type: 'fisik', cool: 5 },
  sato: { hp: 280, spd: 2.5, range: 5.4, dmg: 21, rate: 0.8, atk: 'gun', type: 'fisik', mark: true, cool: 9 },
  haruto: { hp: 340, spd: 2.9, range: 4.2, dmg: 14, rate: 0.9, atk: 'ball', type: 'fisik', knock: 2.5, cool: 8 },
  shiori: { hp: 240, spd: 2.5, range: 4.4, dmg: 7, rate: 0.9, atk: 'analyze', type: 'fisik', heal: 14, cool: 10 },

  // Ordo (hp dan kecepatan diambil dari data.js)
  agen: { range: 0.9, dmg: 12, rate: 1.0, atk: 'punch' },
  elit: { range: 1.3, dmg: 24, rate: 1.1, atk: 'slash' },
  serigala: { range: 0.8, dmg: 13, rate: 0.8, atk: 'bite' },
  raksasa: { range: 1.1, dmg: 55, rate: 1.8, atk: 'bite', splash: 1.2 },
  mantis: { range: 1.2, dmg: 24, rate: 0.9, atk: 'claw' },
  juggernaut: { range: 1.2, dmg: 80, rate: 2.2, atk: 'stomp', splash: 1.6 },
  tanpajiwa: { range: 1.3, dmg: 42, rate: 1.5, atk: 'claw', splash: 1 },
  pemburu: { range: 3.4, dmg: 34, rate: 1.4, atk: 'bolt' },
  larva: { range: 0.7, dmg: 10, rate: 0.8, atk: 'bite' },

  xriku: { range: 3.2, dmg: 46, rate: 1.1, atk: 'bluefire' },
  xsora: { range: 3.6, dmg: 40, rate: 1.2, atk: 'mist', splash: 1.5 },
  xkuro: { range: 1.3, dmg: 60, rate: 1.0, atk: 'claw' },
  xjiro: { range: 2.6, dmg: 44, rate: 1.2, atk: 'sonic', splash: 1.4 },

  abyssal: { range: 1.8, dmg: 80, rate: 2.0, atk: 'bite', splash: 1.8 },
  aoi: { range: 1.4, dmg: 48, rate: 0.9, atk: 'claw' },
  hayato: { range: 2.4, dmg: 70, rate: 1.6, atk: 'stomp', splash: 2 },
  ryoji: { range: 4.6, dmg: 85, rate: 1.8, atk: 'thunderbolt' },
  alpha: { range: 1.8, dmg: 110, rate: 2.2, atk: 'stomp', splash: 2 },
  jiwa: { range: 2.0, dmg: 95, rate: 1.8, atk: 'claw', splash: 1.6 },
  kapten: { range: 4.2, dmg: 80, rate: 1.4, atk: 'bolt', splash: 1.2 },
  hayato50: { range: 2.8, dmg: 120, rate: 1.6, atk: 'stomp', splash: 2.4 },
  mutan: { range: 2.2, dmg: 140, rate: 1.6, atk: 'claw', splash: 2.2 },
};

export const MELEE = new Set(['slash', 'punch', 'stomp', 'claw', 'bite']);
