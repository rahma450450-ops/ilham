// Lightweight 3D stage for menus, the team editor and dialogue scenes.
import * as THREE from 'three';
import { Animator, C, P } from './anim.js';
import { makeAvatar } from './game.js';
import { sfx } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = t => { t = THREE.MathUtils.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export class Stage {
  constructor(game) { this.g = game; this.a = {}; this.on = false; this.t = 0; this.off = 0; this.wind = V(); this.pos = V(0, 1.3, 5); this.tar = V(0, 1.2, 0); this.fovT = 34; }
  async put(k, info, team, { x = 0, z = 0, yaw = 0, lib, out } = {}) { const tok = (this.tok ||= {})[k] = {}; const av = await makeAvatar(info, team, lib); if (this.tok[k] !== tok) { av.dispose(); return null; } this.drop(k, 1); const an = new Animator(av), o = this.a[k] = { av, an, info, x, z, yaw, tx: x, tz: z, y: 0, c1: team.c1 }; av.root.position.set(x, 0, z); av.root.rotation.y = yaw; av.root.visible = !out; this.g.view.scene.add(av.root); return o; }
  drop(k, keep) { const o = this.a[k]; if (!o) return; this.g.fx.clearSyms(); o.av.jt?.dispose(); o.av.dispose(); delete this.a[k]; if (!keep && this.tok) delete this.tok[k]; }
  clear() { for (const k in this.a) this.drop(k); this.tok = {}; this.on = false; this.vn = false; }
  /** frame one character; ox shifts them sideways on screen (-1..1) */
  look(k, { d = 2.6, h = .86, fov = 30, ox = 0, side = .3, snap, up = 0 } = {}) { const o = this.a[k]; if (!o) return; const y = o.yaw + side, H = o.info.height; this.tar.set(o.x, H * h, o.z); this.pos.set(o.x + Math.sin(y) * d, H * h + up, o.z + Math.cos(y) * d); this.fovT = fov; this.ox = ox; this.fresh = snap; this.drift = 0; }
  emo(k, e, ex) { const o = this.a[k]; if (!o) return; if (e) o.an.play(C.emo[e], { fade: .15 }); else if (o.an.clip) o.an.stop(.2); o.av.baseExpr = ex || {}; o.av.setExpr(ex || {}); }
  update(dt) {
    if (!this.on) return; this.t += dt; this.drift = (this.drift || 0) + dt; const g = this.g, cam = g.view.cam; this.wind.copy(g.world.wind).multiplyScalar(1 + .8 * Math.sin(this.t * 1.3)); for (const k in this.a) { const o = this.a[k]; o.an.look = cam.position; o.an.lookW = o.an.clip ? .25 : (o.lw ?? .8); let e = Math.atan2(Math.sin(o.yaw - o.av.root.rotation.y), Math.cos(o.yaw - o.av.root.rotation.y)); o.av.root.rotation.y += e * Math.min(1, dt * 7); const dx = o.tx - o.x, dz = o.tz - o.z, d = Math.hypot(dx, dz); let vx = 0, vz = 0; if (d > .03) { const v = Math.min(2.4, d * 4); vx = dx / d * v; vz = dz / d * v; o.x += vx * dt; o.z += vz * dt; } o.av.root.position.set(o.x, 0, o.z); const c = Math.cos(o.av.root.rotation.y), s = Math.sin(o.av.root.rotation.y); o.an.update(dt, { x: vx * c - vz * s, z: vx * s + vz * c }); o.av.root.updateMatrixWorld(true); o.av.updateFace(dt); o.av.updateHair(dt, this.wind); }
    const q = this.fresh ? 1 : 1 - Math.exp(-dt * 5); this.fresh = false; (this.cp ||= this.pos.clone()).lerp(this.pos, q); (this.ct ||= this.tar.clone()).lerp(this.tar, q); cam.position.copy(this.cp); const w = Math.sin(this.t * .35) * .05; cam.position.x += w; cam.position.y += Math.sin(this.t * .5) * .015; cam.up.set(0, 1, 0); cam.lookAt(this.ct); const as = g.view.w / g.view.h, port = as < .85; const f = port ? this.fovT * 1.25 : this.fovT; cam.fov += (f - cam.fov) * q; const ox = port ? 0 : (this.ox || 0), oy = port ? (this.oy ?? .22) : this.vn ? (g.view.h < 460 ? .34 : .16) : 0; this.sx = (this.sx || 0) + (ox - (this.sx || 0)) * q; cam.setViewOffset(g.view.w, g.view.h, -this.sx * g.view.w * .5, oy * g.view.h * .5, g.view.w, g.view.h); cam.updateMatrixWorld(); g.world.fillFrom(cam, .85); g.fx.update(dt, cam, g.ball, false); g.world.update(dt);
  }
  leave() { this.clear(); this.g.view.cam.clearViewOffset(); this.cp = this.ct = null; }
}
