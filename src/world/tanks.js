// Tandon air di atap datar: posisi sama untuk detail luar & lantai atap dekat.
import { hash, Rng, clamp } from '../m.js'; import { tint as T } from './mb.js';
export function tanks(b) { const R = new Rng(hash(b.id, 8, 8)), L = [], n = b.t === 'ruko' ? Math.round(b.W / 7) : clamp(Math.round(b.W * b.D / 200), 2, 6); for (let i = 0; i < n; i++) L.push([b.t === 'ruko' ? R.r(1.6, b.W - 1.6) : R.r(1.5, b.W * 0.4), R.r(b.D - 3.2, b.D - 1.4), R.r(0.55, 0.85), R.r(1.1, 1.7), R.pick([T(1.5, 0.5, 0.1), T(0.2, 0.35, 0.8), T(1.1, 1.1, 1.1), T(1.5, 0.5, 0.1)])]); return L; }
