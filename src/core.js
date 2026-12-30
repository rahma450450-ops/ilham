// State bersama + fungsi kecil yang dipakai semua modul
import * as THREE from 'three';
export { THREE };
export const G = {
  time: 0, dt: 0, slow: 1, ents: new Set(), byBody: new Map(), npcs: new Set(), ragdolls: new Set(), cars: new Set(),
  stepFns: [], frameFns: [], constraints: [], undo: [], input: { keys: {}, mv: { x: 0, y: 0 }, look: { x: 0, y: 0 } },
  touch: false, playing: false, map: null, opts: { sens: 1, vol: .8, quality: 'auto', fov: 78, god: false, blood: true },
};
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Q = () => new THREE.Quaternion();
export const UP = V(0, 1, 0);
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const bus = { m: {}, on(k, f) { (this.m[k] ||= []).push(f); }, emit(k, ...a) { for (const f of this.m[k] || []) f(...a); } };
// Kelompok tabrakan (bit): 1 statis, 2 prop, 4 pemain, 8 npc, 16 ragdoll, 32 puing
export const GRP = { STATIC: 1, PROP: 2, PLAYER: 4, NPC: 8, RAG: 16, DEBRIS: 32 };
export const grp = (m, f) => (m << 16 | f) >>> 0;
const noiseP = new Uint8Array(512); { const r = rng(7), p = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) noiseP[i] = p[i & 255]; }
export function noise2(x, y) { const X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y; const h = (a, b) => noiseP[noiseP[(X + a) & 255] + ((Y + b) & 255)] / 255, u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y); return lerp(lerp(h(0, 0), h(1, 0), u), lerp(h(0, 1), h(1, 1), u), v) * 2 - 1; }
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
