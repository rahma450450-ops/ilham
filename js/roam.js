// Spectator: walk around the court like a bystander, or fly, with a free 360 degree view.
import * as THREE from 'three';
import { NET } from './world.js';
import { sfx } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const EYE = 1.62, LIM = [15, 21, 14];
/** stands in for Match.user when nobody is playing: off court, never touched by the rules */
export const ghost = () => ({ info: { id: 'npc', pos: '-', name: 'Penonton', num: 0 }, team: 0, slot: -1, in: false, x: 99, y: 0, z: 99, tx: 99, tz: 99, vx: 0, vz: 0, h: 1.7, spd: 0, reach: 0, jump: null, woo: 0, busy: 0, dizzy: 0, gaze: 0, hidden: false, st: { pts: 0, ace: 0, blk: 0, dig: 0, err: 0 }, an: { woo: 0, brace: 0, wind: 0, point: null, shift() { }, play() { } }, showHead() { }, showTorso() { } });
export class Roam {
  constructor(g) { Object.assign(this, { g, p: V(6.6, EYE, 5.2), v: V(), fly: false, follow: true, yaw: 0, pitch: 0, zoom: 66, bob: 0, up: 0, keys: {} }); const b = V(0, 1.2, 0).sub(this.p); this.yaw = Math.atan2(b.x, b.z); this.label(); }
  label() { this.g.hud.watch(true, this); }
  toggleFly() { this.fly = !this.fly; if (!this.fly) this.v.y = 0; this.label(); sfx.play('move'); this.g.hud.toast(this.fly ? 'Kamera terbang' : 'Jalan kaki', this.fly ? 'Bergerak ke arah pandangan' : 'Jadi penonton di pinggir lapangan', 'mini'); }
  toggleFollow() { this.follow = !this.follow; this.label(); sfx.play('move'); this.g.hud.toast(this.follow ? 'Ikuti bola' : 'Kamera bebas 360°', this.follow ? 'Geser pandangan untuk melepas' : 'Lihat ke mana saja', 'mini'); }
  /** button held: climb when flying, hop when walking */
  lift(on) { this.up = on ? 1 : 0; if (on && !this.fly && this.p.y <= EYE + .01) this.v.y = 4.2; }
  wheel(d) { this.zoom = clamp(this.zoom * Math.exp(d * .0012), 18, 88); }
  update(dt) {
    const g = this.g, I = g.inp, K = this.keys, cam = g.view.cam, p = this.p, v = this.v, b = g.ball.p;
    // look: no yaw limit
    const kx = (K.ArrowRight ? 1 : 0) - (K.ArrowLeft ? 1 : 0), ky = (K.ArrowUp ? 1 : 0) - (K.ArrowDown ? 1 : 0), z = this.zoom / 66; if ((I.lx || I.ly || kx || ky) && this.follow) { this.follow = false; this.label(); }
    this.yaw = wrap(this.yaw - I.lx * 1.4 * z - kx * dt * 1.9 * z); this.pitch = clamp(this.pitch - I.ly * 1.4 * z + ky * dt * 1.4 * z, -1.54, 1.54); I.lx = I.ly = 0;
    if (this.follow) { const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-dt * 5); if (d > .3) this.yaw = wrap(this.yaw + wrap(Math.atan2(dx, dz) - this.yaw) * k); this.pitch += (clamp(Math.atan2(b.y - p.y, Math.max(.4, d)), -1.2, 1.3) - this.pitch) * k; }
    // move
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), mx = I.mx0 || 0, mz = I.mz0 || 0, fast = K.ShiftLeft || K.ShiftRight ? 1.9 : 1, sp = (this.fly ? 7 : 3.6) * fast, cp = this.fly ? Math.cos(this.pitch) : 1, k = 1 - Math.exp(-dt * 9);
    const wx = (s * cp * mz - c * mx) * sp, wz = (c * cp * mz + s * mx) * sp; v.x += (wx - v.x) * k; v.z += (wz - v.z) * k;
    if (this.fly) { const wy = ((this.up || K.Space || K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0)) * 5 + Math.sin(this.pitch) * mz * sp; v.y += (clamp(wy, -9, 9) - v.y) * k; } else v.y -= 11 * dt;
    const oz = p.z; p.addScaledVector(v, dt); p.x = clamp(p.x, -LIM[0], LIM[0]); p.z = clamp(p.z, -LIM[1], LIM[1]); p.y = Math.min(p.y, LIM[2]);
    const sd = oz >= 0 ? 1 : -1; if (p.z * sd < .35 && Math.abs(p.x) < 5.2 && p.y < NET + .2) { p.z = .35 * sd; v.z = 0; } // the net is solid
    for (const q of g.players) { const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (q.in && p.y < (q.y || 0) + q.h + .3 && d < .6 && d > .001) { p.x = q.x + dx / d * .6; p.z = q.z + dz / d * .6; } } // step aside, never through a player
    const low = this.fly ? .3 : EYE; if (p.y <= low) { p.y = low; if (v.y < 0) v.y = 0; } const run = Math.hypot(v.x, v.z), walk = !this.fly && p.y <= EYE + .01 && run > .4; if (walk) { const o = this.bob; this.bob += dt * (3.4 + run * 1.3); if (Math.floor(this.bob / Math.PI) !== Math.floor(o / Math.PI)) sfx.play('step', { v: .5 }); }
    cam.position.copy(p); if (walk && !g.calm) cam.position.y += Math.abs(Math.sin(this.bob)) * .035 - .02; cam.rotation.set(this.pitch, this.yaw + Math.PI, 0, 'YXZ'); g.fov(this.zoom * (g.view.w < g.view.h ? 1.25 : 1), dt * 9); g.world.fillFrom(cam, .25); g.hud.letter(false);
    for (const q of g.players) q.av.root.visible = true;
  }
}
