// Procedural animation: poses are flat arrays, arms and legs are solved with two-bone IK so hands really meet the ball
// and shoes stay on the ground.
import * as THREE from 'three';
const I = { hy: 0, hx: 1, hz: 2, hr: 3, sp: 6, hd: 9, la: 12, ra: 15, le: 18, re: 21, lf: 24, rf: 29, lc: 34, rc: 35, lw: 36, rw: 37, rp: 38, rr: 39, lie: 40, ry: 41, up: 42 };
export const N = 43;
const D = new Float32Array(N);
D.set([.14, -.97, .06], I.la); D.set([.14, -.97, .06], I.ra); D.set([.35, 0, -1], I.le); D.set([.35, 0, -1], I.re); D.set([.05, 0, .02, 0, .15], I.lf); D.set([.05, 0, -.02, 0, .15], I.rf); D[0] = .015; D[I.lc] = D[I.rc] = .35;
/** pose({key:value}, base). `m` mirrors left/right */
export function pose(o, base = D) { const p = new Float32Array(base); for (const k in o) { const v = o[k]; if (typeof v === 'number') p[I[k]] = v; else p.set(v, I[k]); } return p; }
export function mirror(p) {
  const q = new Float32Array(p), sw = (a, b, n) => { for (let i = 0; i < n; i++) { q[a + i] = p[b + i]; q[b + i] = p[a + i]; } };
  sw(I.la, I.ra, 3); sw(I.le, I.re, 3); sw(I.lf, I.rf, 5); sw(I.lc, I.rc, 1); sw(I.lw, I.rw, 1);
  for (const k of [I.hx, I.hr + 1, I.hr + 2, I.sp + 1, I.sp + 2, I.hd + 1, I.hd + 2, I.rr, I.ry]) q[k] = -p[k]; return q;
}
const ease = t => t * t * (3 - 2 * t);

// ---------- pose library ----------
export const P = {};
P.stand = pose({});
P.ready = pose({ hy: .17, hr: [.30, 0, 0], sp: [.28, 0, 0], hd: [-.42, 0, 0], la: [-.02, -.52, .62], ra: [-.02, -.52, .62], le: [.7, -.6, -.4], re: [.7, -.6, -.4], lf: [.17, 0, .07, 0, .25], rf: [.17, 0, -.05, 0, .25], lc: .2, rc: .2 });
P.net = pose({ hy: .08, hr: [.08, 0, 0], sp: [.06, 0, 0], la: [-.02, .22, .55], ra: [-.02, .22, .55], le: [.8, -.7, -.2], re: [.8, -.7, -.2], lf: [.12, 0, .03, 0, .1], rf: [.12, 0, -.03, 0, .1], lc: .05, rc: .05, lw: .3, rw: .3 });
P.serveWait = pose({ hy: .04, la: [-.12, -.42, .55], ra: [-.02, -.5, .5], le: [.6, -.8, -.4], re: [.6, -.8, -.4], lf: [.05, 0, .13, 0, .1], rf: [.08, 0, -.12, 0, .35], hd: [.12, 0, 0], lw: .5 });
const plat = -.33;
P.bumpA = pose({ hy: .36, hr: [.42, 0, 0], sp: [.36, 0, 0], hd: [-.62, 0, 0], la: [plat, -.62, .70], ra: [plat, -.62, .70], le: [.2, -1, 0], re: [.2, -1, 0], lf: [.24, 0, .12, 0, .3], rf: [.22, 0, -.14, .1, .3], lc: .75, rc: .75, lw: -.5, rw: -.5 });
P.bumpB = pose({ hy: .17, hr: [.24, 0, 0], sp: [.16, 0, 0], hd: [-.55, 0, 0], la: [plat, -.12, .95], ra: [plat, -.12, .95] }, P.bumpA);
P.setA = pose({ hy: .20, hr: [.05, 0, 0], sp: [-.05, 0, 0], hd: [-.55, 0, 0], la: [-.14, .56, .44], ra: [-.14, .56, .44], le: [1, -.35, .35], re: [1, -.35, .35], lf: [.10, 0, .1, 0, .15], rf: [.10, 0, -.08, 0, .15], lc: .22, rc: .22, lw: .95, rw: .95 });
P.setB = pose({ hy: -.045, sp: [-.10, 0, 0], hd: [-.6, 0, 0], la: [-.12, .93, .30], ra: [-.12, .93, .30], lf: [.08, .05, .06, .5, .1], rf: [.08, .05, -.06, .5, .1], lw: .1, rw: .1, lc: .08, rc: .08 }, P.setA);
P.blockA = pose({ hy: .30, hr: [.18, 0, 0], sp: [.05, 0, 0], hd: [-.3, 0, 0], la: [.05, .32, .5], ra: [.05, .32, .5], le: [.9, -.5, 0], re: [.9, -.5, 0], lf: [.14, 0, .04, 0, .1], rf: [.14, 0, 0, 0, .1], lc: 0, rc: 0 });
P.blockB = pose({ hy: -.02, sp: [.10, 0, 0], hd: [-.05, 0, 0], la: [.02, .96, .24], ra: [.02, .96, .24], lf: [.06, .05, -.06, .7, .05], rf: [.06, .05, -.10, .7, .05], lw: -.25, rw: -.25, lc: -.05, rc: -.05 });
P.gather = pose({ hy: .34, hr: [.42, .15, 0], sp: [.34, .2, 0], hd: [-.6, 0, 0], la: [.12, -.58, -.70], ra: [.12, -.58, -.70], le: [.5, 0, -1], re: [.5, 0, -1], lf: [.08, 0, .20, 0, .1], rf: [.10, 0, -.12, .1, .3] });
P.air = pose({ hy: 0, hr: [-.10, -.35, 0], sp: [-.34, -.40, 0], hd: [-.18, .5, 0], la: [.06, .78, .50], ra: [.40, .26, -.30], le: [.7, -.4, .1], re: [1, .55, -.35], lf: [.05, .22, -.16, .9, .1], rf: [.06, .42, -.34, 1.1, .1], rw: .7, lc: .1, rc: .15 });
P.hit = pose({ hy: 0, hr: [.12, .22, 0], sp: [.26, .34, .14], hd: [-.1, -.35, 0], la: [.12, -.18, .42], ra: [-.02, .97, .20], le: [.7, -.5, -.3], re: [1, 0, .2], lf: [.05, .10, .10, .6, .1], rf: [.05, .14, .05, .8, .1], rw: -.35, rc: .02 });
P.follow = pose({ hy: .12, hr: [.34, .30, 0], sp: [.52, .36, .1], hd: [-.4, -.3, 0], la: [.30, -.45, -.30], ra: [-.36, -.46, .66], le: [.6, 0, -.8], re: [.7, -.3, -.2], lf: [.10, .06, .12, .1, .1], rf: [.10, .08, -.04, .3, .1], rw: -.6 });
P.land = pose({ hy: .27, hr: [.38, 0, 0], sp: [.30, 0, 0], hd: [-.4, 0, 0], la: [.30, -.60, .35], ra: [.18, -.55, .50], lf: [.17, 0, .08, 0, .2], rf: [.17, 0, -.02, 0, .2] });

const K = (dur, contact, keys, o = {}) => ({ dur, contact, keys: keys.map(([t, p]) => [t, typeof p === 'string' ? P[p] : p]), ...o });
const A = (o, b) => pose(o, typeof b === 'string' ? P[b] : b);
export const C = {};
C.bump = K(.62, .24, [[0, 'bumpA'], [.14, 'bumpA'], [.24, 'bumpB'], [.36, 'bumpB'], [.62, 'ready']], { hands: 'both', stay: 1 });
C.set = K(.66, .26, [[0, 'setA'], [.17, 'setA'], [.26, A({ la: [-.13, .72, .40], ra: [-.13, .72, .40], hy: .08 }, 'setA')], [.36, 'setB'], [.66, 'ready']], { hands: 'both', stay: 1 });
C.block = K(.78, .36, [[0, 'blockA'], [.10, 'blockA'], [.26, 'blockB'], [.56, 'blockB'], [.78, 'land']], { jump: .10 });
// smash styles: contact at .46, take-off at .16
const S = (name, air, hit, fol, o = {}) => K(1.0, .46, [[0, 'gather'], [.12, 'gather'], [.22, A({ la: [.1, .5, .7], ra: [.1, .5, .7], hy: 0, sp: [-.05, 0, 0], lf: [.05, .05, -.05, .8, .1], rf: [.05, .05, -.08, .8, .1] }, 'gather')], [.38, air], [.46, hit], [.58, fol], [.80, 'land'], [1, 'ready']], { jump: .16, hands: o.left ? 'L' : 'R', name, ...o });
C.smash = [
  S('Smash Petir', P.air, P.hit, P.follow, { pow: 1.0 }),
  S('Smash Elang', A({ la: [.92, .35, -.12], ra: [.78, .42, -.36], sp: [-.52, 0, 0], hr: [-.22, 0, 0], lf: [.34, .40, -.30, 1.1, .3], rf: [.34, .46, -.32, 1.1, .3], hd: [-.1, 0, 0] }, 'air'), A({ sp: [.42, .1, 0], hr: [.2, 0, 0], la: [.7, -.1, -.3] }, 'hit'), A({ la: [.75, -.1, -.4] }, 'follow'), { pow: 1.05 }),
  S('Smash Sabit', A({ ra: [.86, .28, -.22], sp: [-.18, -.62, -.30], la: [.5, .55, .5], rf: [.10, .34, -.40, 1.1, .1] }, 'air'), A({ ra: [.34, .90, .14], sp: [.12, .45, .42] }, 'hit'), A({ sp: [.35, .7, .3] }, 'follow'), { pow: .95, curve: 1 }),
  S('Smash Kidal', mirror(P.air), mirror(P.hit), mirror(P.follow), { pow: .92, left: 1 }),
  S('Smash Gasing 360', A({ sp: [-.22, -.3, 0], lf: [.03, .36, -.20, 1, 0], rf: [.03, .46, -.30, 1, 0], la: [-.05, .5, .5] }, 'air'), P.hit, P.follow, { pow: 1.0, spin: Math.PI * 2 }),
  S('Smash Komet', A({ sp: [-.62, -.25, 0], hr: [-.34, -.2, 0], ra: [.30, .10, -.52], rf: [.08, .62, -.42, 1.3, .1], lf: [.06, .55, -.34, 1.3, .1] }, 'air'), A({ sp: [.55, .3, 0], hr: [.3, .2, 0], lf: [.05, .02, .30, .5, .1], rf: [.05, .06, .26, .5, .1] }, 'hit'), A({ sp: [.8, .3, 0] }, 'follow'), { pow: 1.12 }),
];
C.tip = K(1.0, .46, [[0, 'gather'], [.12, 'gather'], [.22, A({ hy: 0, la: [.1, .5, .7], ra: [.1, .5, .7] }, 'gather')], [.38, 'air'], [.46, A({ sp: [.05, .1, 0], rw: .25, ra: [.02, .88, .36] }, 'hit')], [.62, A({ sp: [.1, .1, 0], ra: [.05, .7, .55] }, 'hit')], [.82, 'land'], [1, 'ready']], { jump: .16, hands: 'R', name: 'Tip Halus' });
C.whiff = K(1.5, .46, [[0, 'gather'], [.12, 'gather'], [.38, 'air'], [.46, 'hit'], [.62, A({ sp: [.9, 1.2, .2], ra: [-.6, -.3, .2] }, 'follow')], [.95, A({ hy: .55, sp: [.7, .8, 0], lf: [.35, 0, .3, 0, .5], rf: [.3, 0, -.3, .4, .4] }, 'land')], [1.5, 'ready']], { jump: .16 });

// ---------- serves: 5 techniques ----------
C.serve = {
  under: K(1.25, .86, [[0, 'serveWait'], [.35, A({ hy: .16, hr: [.25, -.25, 0], sp: [.22, -.2, 0], la: [-.18, -.50, .62], ra: [.12, -.72, -.62], lf: [.06, 0, .24, 0, .05], rf: [.08, 0, -.22, .2, .4] }, 'serveWait')], [.62, A({ hy: .22, hr: [.35, -.35, 0], sp: [.25, -.3, 0], la: [-.2, -.52, .60], ra: [.16, -.48, -.84], lf: [.06, 0, .26, 0, .05], rf: [.08, 0, -.22, .2, .4] }, 'serveWait')], [.86, A({ hy: .12, hr: [.18, .15, 0], sp: [.12, .1, 0], la: [.05, -.55, .45], ra: [-.16, -.70, .68], rw: .3, lf: [.06, 0, .2, 0, .05], rf: [.06, .05, -.2, .6, .2] }, 'serveWait')], [1.02, A({ hy: .02, sp: [-.05, .2, 0], ra: [-.2, .45, .85], rf: [.06, .08, -.16, .9, .2] }, 'serveWait')], [1.25, 'ready']], { hands: 'R', toss: .62, tossH: .15 }),
  float: K(1.35, .92, [[0, 'serveWait'], [.30, A({ hy: .08, la: [-.05, -.35, .75], ra: [.3, .2, .1], re: [1, .3, -.3] }, 'serveWait')], [.48, A({ la: [.0, .72, .62], ra: [.40, .34, -.18], re: [1, .5, -.3], sp: [-.16, -.35, 0], hr: [0, -.3, 0], hd: [-.5, .3, 0], lf: [.05, 0, .2, 0, .05], rf: [.08, 0, -.2, .1, .4] }, 'serveWait')], [.74, A({ la: [.02, .80, .55], ra: [.40, .36, -.32], re: [1, .55, -.35], sp: [-.24, -.45, 0], hr: [-.05, -.3, 0], hd: [-.55, .4, 0], rw: .6, lf: [.05, 0, .24, 0, .05], rf: [.08, 0, -.22, .2, .4] }, 'serveWait')], [.92, A({ hy: .0, la: [.15, -.1, .4], ra: [.0, .95, .28], sp: [.12, .25, .05], hr: [.08, .2, 0], hd: [-.2, -.2, 0], lf: [.05, 0, .2, 0, .05], rf: [.06, .06, -.24, .8, .2], rw: 0, rc: 0 }, 'serveWait')], [1.02, A({ la: [.15, -.3, .3], ra: [.0, .78, .60], sp: [.16, .25, .05], hr: [.08, .2, 0], lf: [.05, 0, .2, 0, .05], rf: [.06, .1, -.14, .8, .2] }, 'serveWait')], [1.35, 'ready']], { hands: 'R', toss: .46, tossH: .95 }),
  jumpFloat: K(1.55, 1.12, [[0, 'serveWait'], [.3, A({ hy: .12, hr: [.2, 0, 0], la: [-.1, -.3, .7], ra: [-.1, -.3, .7] }, 'serveWait')], [.62, A({ hy: .2, la: [-.02, .55, .72], ra: [-.02, .5, .72], hr: [.15, 0, 0], hd: [-.5, 0, 0], lf: [.06, 0, .2, 0, .05], rf: [.08, 0, -.1, .1, .3] }, 'serveWait')], [.80, A({ hy: .26, la: [.05, .3, .6], ra: [.3, 0, .1], hr: [.25, 0, 0], hd: [-.6, 0, 0], lf: [.08, 0, .12, 0, .05], rf: [.08, 0, -.05, 0, .2] }, 'serveWait')], [1.0, A({ sp: [-.12, -.35, 0], la: [.02, .8, .5] }, 'air')], [1.12, A({ sp: [.1, .2, 0], ra: [0, .95, .28], rw: 0 }, 'hit')], [1.22, A({ sp: [.12, .2, 0], ra: [0, .8, .55] }, 'hit')], [1.4, 'land'], [1.55, 'ready']], { hands: 'R', toss: .62, tossH: .7, jump: .82, run: 1.3 }),
  jumpTop: K(1.95, 1.50, [[0, 'serveWait'], [.35, A({ hy: .16, hr: [.25, 0, 0], ra: [.1, -.7, .4], la: [.1, -.7, .4] }, 'serveWait')], [.60, A({ hy: .02, ra: [.0, .62, .72], la: [.2, .1, .4], hd: [-.6, 0, 0], lf: [.05, 0, .24, 0, .05], rf: [.08, .1, -.24, .7, .2] }, 'serveWait')], [.98, A({ hy: .2, ra: [.2, -.5, -.6], la: [.2, -.5, -.6], sp: [.3, 0, 0], hd: [-.7, 0, 0], lf: [.05, .1, -.28, .8, 0], rf: [.05, 0, .28, 0, .1] }, 'gather')], [1.16, 'gather'], [1.24, A({ la: [.1, .5, .7], ra: [.1, .5, .7], hy: 0, sp: [-.05, 0, 0] }, 'gather')], [1.42, A({ sp: [-.5, -.45, 0], hr: [-.2, -.35, 0], rf: [.08, .55, -.42, 1.2, .1] }, 'air')], [1.50, 'hit'], [1.62, 'follow'], [1.8, 'land'], [1.95, 'ready']], { hands: 'R', toss: .58, tossH: 2.3, jump: 1.20, run: 2.6 }),
  sky: K(1.65, 1.08, [[0, 'serveWait'], [.4, A({ hr: [.05, -.9, 0], sp: [.05, -.35, 0], hd: [-.2, 1.1, 0], la: [.35, -.2, .72], ra: [.1, -.85, -.2], lf: [.16, 0, .12, 0, .5], rf: [.22, 0, -.14, 0, .9] }, 'serveWait')], [.78, A({ hy: .33, hr: [.30, -1.05, -.12], sp: [.30, -.45, 0], hd: [-.45, 1.2, 0], la: [.25, -.35, .70], ra: [.42, -.62, -.60], re: [.3, 0, -1], lf: [.22, 0, .18, 0, .5], rf: [.28, 0, -.16, 0, .9] }, 'serveWait')], [1.08, A({ hy: .10, hr: [.12, -.25, 0], sp: [-.05, .05, 0], hd: [-.5, .3, 0], la: [.45, -.2, .35], ra: [-.10, -.52, .80], rw: .35, rc: .1, lf: [.20, 0, .16, 0, .3], rf: [.18, .05, -.18, .5, .5] }, 'serveWait')], [1.22, A({ hy: -.03, hr: [-.12, .2, 0], sp: [-.38, .3, 0], hd: [-.75, 0, 0], la: [.55, .1, .1], ra: [-.02, .96, .22], lf: [.14, .02, .12, .2, .2], rf: [.10, .06, -.14, .9, .2] }, 'serveWait')], [1.45, A({ hd: [-.95, 0, 0], sp: [-.22, 0, 0], ra: [.2, .8, .2], la: [.3, -.7, .1] }, 'stand')], [1.65, 'ready']], { hands: 'R', toss: .80, tossH: .1 }),
};
// Rituals played while the serve title card shows
C.ritual = [
  K(1.4, 0, [[0, 'serveWait'], [.25, A({ hy: .1, sp: [.3, 0, 0], ra: [-.12, -.72, .45], hd: [.4, 0, 0] }, 'serveWait')], [.5, 'serveWait'], [.75, A({ hy: .1, sp: [.3, 0, 0], ra: [-.12, -.72, .45], hd: [.4, 0, 0] }, 'serveWait')], [1.0, 'serveWait'], [1.4, 'serveWait']], { name: 'dribble' }),
  K(1.4, 0, [[0, 'serveWait'], [.35, A({ ra: [.05, .15, .97], hd: [-.1, 0, 0], hr: [0, -.3, 0], rc: .1, la: [-.05, -.45, .45] }, 'serveWait')], [1.1, A({ ra: [.05, .15, .97], hd: [-.15, 0, 0], hr: [0, -.3, 0], la: [-.05, -.45, .45] }, 'serveWait')], [1.4, 'serveWait']], { name: 'tunjuk' }),
  K(1.4, 0, [[0, 'serveWait'], [.4, A({ hy: .02, sp: [-.2, 0, 0], hd: [-.35, 0, 0], ra: [.55, -.35, .1], la: [.55, -.35, .1] }, 'stand')], [.9, A({ sp: [.1, 0, 0], hd: [.28, 0, 0], la: [-.2, -.2, .45], ra: [-.2, -.2, .45] }, 'stand')], [1.4, 'serveWait']], { name: 'napas' }),
  K(1.4, 0, [[0, 'serveWait'], [.3, A({ ra: [-.02, .52, .5], re: [1, -.5, 0], hd: [-.2, 0, .12] }, 'serveWait')], [1.05, A({ ra: [.02, .56, .5], re: [1, -.5, 0], hd: [-.25, 0, -.12], hr: [0, 0, .06] }, 'serveWait')], [1.4, 'serveWait']], { name: 'putar' }),
];
// ---------- floor work ----------
C.dive = K(1.15, .34, [[0, A({ hy: .34, hr: [.7, 0, 0], sp: [.4, 0, 0], la: [-.2, 0, .9], ra: [-.2, 0, .9] }, 'ready')], [.34, A({ hy: .70, rp: 1.32, hr: [0, 0, 0], sp: [-.25, 0, 0], hd: [-.75, 0, 0], la: [-.18, .93, .18], ra: [-.18, .93, .18], lie: 1, lf: [.10, .04, -.08, 1.2, 0], rf: [.10, .12, -.22, 1.2, 0] }, 'stand')], [.62, A({ hy: .84, rp: 1.50, sp: [-.32, 0, 0], hd: [-.6, 0, 0], la: [.1, .8, .3], ra: [-.1, .93, .2], lie: 1, lf: [.12, .05, -.10, 1.2, 0], rf: [.12, .25, -.40, 1.2, 0] }, 'stand')], [.88, A({ hy: .52, rp: .5, hr: [.3, 0, 0], sp: [.4, 0, 0], la: [.1, -.5, .7], ra: [.1, -.5, .7], lie: .4, lf: [.2, 0, .1, 0, .2], rf: [.2, .1, -.3, 1, .2] }, 'ready')], [1.15, 'ready']], { hands: 'both' });
C.fall = K(2.3, .2, [[0, A({ sp: [-.5, 0, 0], hd: [-.7, 0, 0], la: [.6, .4, .2], ra: [.6, .4, .2] }, 'stand')], [.35, A({ hy: .5, rp: -.8, lie: .8, la: [.8, .4, .1], ra: [.8, .4, .1], lf: [.2, .3, .5, 0, .2], rf: [.2, .2, .6, 0, .2] }, 'stand')], [.55, A({ hy: .885, rp: -1.52, lie: 1, la: [.85, .3, .1], ra: [.85, .2, .1], lf: [.22, .02, .1, .5, .3], rf: [.22, .05, .16, .5, .3], hd: [.2, .3, 0] }, 'stand')], [1.6, A({ hy: .885, rp: -1.52, lie: 1, la: [.9, .1, .05], ra: [.8, .4, .05], lf: [.24, .02, .06, .5, .3], rf: [.2, .1, .2, .5, .3], hd: [.2, -.3, 0] }, 'stand')], [2.0, A({ hy: .55, hr: [.3, 0, 0], sp: [.5, 0, 0], la: [.2, -.7, -.2], lf: [.2, 0, .3, 0, .2], rf: [.2, 0, -.1, .3, .2] }, 'ready')], [2.3, 'ready']]);
C.faceHit = K(1.0, .06, [[0, A({ sp: [-.35, 0, 0], hd: [-.9, 0, .1], la: [.6, .1, .3], ra: [.6, .1, .3], hy: .05 }, 'stand')], [.12, A({ sp: [-.5, 0, 0], hd: [-1.0, .1, .15], la: [.7, .2, .2], ra: [.7, .2, .2], hz: -.1, rf: [.1, 0, -.25, 0, .2] }, 'stand')], [.45, A({ sp: [.1, 0, .2], hd: [.1, .3, .3], la: [.3, -.6, .2], ra: [.3, -.6, .2] }, 'stand')], [1.0, A({ sp: [0, 0, -.2], hd: [.1, -.3, -.3] }, 'stand')]]);

// looking up at a sky ball, holding the platform for it, being bumped and shoving somebody out of the way
P.gaze = pose({ hy: .06, hr: [-.04, 0, 0], sp: [-.20, 0, 0], hd: [-.75, 0, 0], la: [.20, -.72, .30], ra: [-.10, .42, .42], re: [1, -.1, .1], rw: .3, rc: .05, lf: [.12, 0, .02, 0, .3], rf: [.12, 0, -.06, 0, .3] });
P.brace = pose({ hy: .40, hr: [.40, 0, 0], sp: [.30, 0, 0], hd: [-.75, 0, 0], la: [plat, -.42, .84], ra: [plat, -.42, .84], lf: [.27, 0, .12, 0, .35], rf: [.25, 0, -.16, .1, .35] }, P.bumpA);
C.stagger = K(.95, .04, [[0, A({ hr: [-.1, .2, 0], sp: [-.25, .25, .2], hd: [-.2, -.3, -.2], la: [.7, .25, .2], ra: [.75, .1, -.1], hy: .08 }, 'stand')], [.16, A({ hr: [-.2, .35, .1], sp: [-.32, .3, .32], hd: [-.1, -.4, -.3], la: [.85, .45, .1], ra: [.7, .2, -.3], hy: .16 }, 'stand')], [.42, A({ hr: [.22, -.1, -.08], sp: [.38, -.2, -.22], hd: [.1, .2, .25], la: [.75, .1, .4], ra: [.8, .25, .3], hy: .2 }, 'stand')], [.68, A({ sp: [.06, .08, .10], la: [.45, -.5, .3], ra: [.45, -.5, .3], hy: .1 }, 'stand')], [.95, 'ready']]);
C.push = K(.62, .18, [[0, A({ hy: .16, hr: [.2, 0, 0], la: [.05, -.12, .42], ra: [.05, -.12, .42], le: [.8, -.6, -.4], re: [.8, -.6, -.4], lw: .8, rw: .8, lc: 0, rc: 0 }, 'ready')], [.18, A({ hy: .14, hr: [.34, 0, 0], sp: [.22, 0, 0], la: [.0, .02, .98], ra: [.0, .02, .98], lw: .9, rw: .9, lc: 0, rc: 0 }, 'ready')], [.30, A({ hy: .14, hr: [.30, 0, 0], sp: [.2, 0, 0], la: [.02, .0, .94], ra: [.02, .0, .94], lw: .9, rw: .9, lc: 0, rc: 0 }, 'ready')], [.62, 'ready']]);

// ---------- emotes (loop) ----------
const L = (dur, keys, o) => K(dur, 0, keys, { loop: 1, ...o });
C.emo = {
  pump: L(.7, [[0, A({ hy: .12, ra: [.1, .1, .55], rc: 1, la: [.2, -.6, .3], lc: 1, sp: [.1, 0, 0] }, 'stand')], [.25, A({ hy: -.02, ra: [.1, .92, .2], rc: 1, la: [.2, -.5, .3], lc: 1, sp: [-.15, 0, 0], hd: [-.2, 0, 0] }, 'stand')], [.7, A({ hy: .12, ra: [.1, .1, .55], rc: 1, la: [.2, -.6, .3], lc: 1, sp: [.1, 0, 0] }, 'stand')]]),
  cheer: L(.62, [[0, A({ hy: .2, la: [.4, .4, .3], ra: [.4, .4, .3] }, 'stand')], [.31, A({ up: .22, hy: -.02, la: [.35, .9, .1], ra: [.35, .9, .1], lf: [.15, .1, -.2, .8, .2], rf: [.15, .16, -.25, .8, .2], sp: [-.2, 0, 0], hd: [-.25, 0, 0], lc: 0, rc: 0 }, 'stand')], [.62, A({ hy: .2, la: [.4, .4, .3], ra: [.4, .4, .3] }, 'stand')]]),
  spin: L(1.1, [[0, A({ la: [.9, .3, .1], ra: [.9, .3, .1], ry: 0, sp: [0, 0, .1] }, 'stand')], [1.1, A({ la: [.9, .3, .1], ra: [.9, .3, .1], ry: 6.283, sp: [0, 0, .1] }, 'stand')]]),
  dance: L(1.0, [[0, A({ hx: .07, hr: [0, .2, .12], sp: [0, -.2, -.2], la: [.1, .75, .3], ra: [.4, -.4, .1], hd: [0, 0, .15], hy: .1 }, 'stand')], [.5, A({ hx: -.07, hr: [0, -.2, -.12], sp: [0, .2, .2], ra: [.1, .75, .3], la: [.4, -.4, .1], hd: [0, 0, -.15], hy: .1 }, 'stand')], [1.0, A({ hx: .07, hr: [0, .2, .12], sp: [0, -.2, -.2], la: [.1, .75, .3], ra: [.4, -.4, .1], hd: [0, 0, .15], hy: .1 }, 'stand')]]),
  flex: L(1.4, [[0, A({ la: [.55, .30, .05], ra: [.55, .30, .05], le: [1, -.6, 0], re: [1, -.6, 0], lc: 1, rc: 1, hy: .06, lf: [.2, 0, 0, 0, .4], rf: [.2, 0, 0, 0, .4] }, 'stand')], [.6, A({ la: [.42, .34, .1], ra: [.42, .34, .1], le: [1, -.6, 0], re: [1, -.6, 0], lc: 1, rc: 1, hy: .1, sp: [-.15, .25, 0], hd: [0, .4, 0], lf: [.2, 0, 0, 0, .4], rf: [.2, 0, 0, 0, .4] }, 'stand')], [1.4, A({ la: [.55, .30, .05], ra: [.55, .30, .05], le: [1, -.6, 0], re: [1, -.6, 0], lc: 1, rc: 1, hy: .06, lf: [.2, 0, 0, 0, .4], rf: [.2, 0, 0, 0, .4] }, 'stand')]]),
  stomp: L(.55, [[0, A({ hy: .08, sp: [.25, 0, 0], la: [.3, -.7, -.1], ra: [.3, -.7, -.1], lc: 1, rc: 1, lf: [.12, .18, .1, 0, .2], hd: [.1, 0, 0] }, 'stand')], [.18, A({ hy: .12, sp: [.35, 0, 0], la: [.3, -.8, .1], ra: [.3, -.8, .1], lc: 1, rc: 1, lf: [.12, 0, .1, 0, .2], hd: [0, 0, 0] }, 'stand')], [.55, A({ hy: .08, sp: [.25, 0, 0], la: [.3, -.7, -.1], ra: [.3, -.7, -.1], lc: 1, rc: 1, lf: [.12, .18, .1, 0, .2], hd: [.1, 0, 0] }, 'stand')]]),
  scream: L(.4, [[0, A({ hy: .16, sp: [-.25, 0, .02], hd: [-.5, 0, .05], la: [.5, -.5, .2], ra: [.5, -.5, .2], lc: 1, rc: 1, lf: [.25, 0, 0, 0, .3], rf: [.25, 0, 0, 0, .3] }, 'stand')], [.2, A({ hy: .17, sp: [-.27, 0, -.02], hd: [-.52, 0, -.05], la: [.52, -.48, .2], ra: [.52, -.48, .2], lc: 1, rc: 1, lf: [.25, 0, 0, 0, .3], rf: [.25, 0, 0, 0, .3] }, 'stand')], [.4, A({ hy: .16, sp: [-.25, 0, .02], hd: [-.5, 0, .05], la: [.5, -.5, .2], ra: [.5, -.5, .2], lc: 1, rc: 1, lf: [.25, 0, 0, 0, .3], rf: [.25, 0, 0, 0, .3] }, 'stand')]]),
  cross: L(2.4, [[0, A({ la: [-.38, -.22, .42], ra: [-.36, -.28, .40], le: [.8, -.7, .1], re: [.8, -.7, .1], hd: [.1, .25, 0], lc: .7, rc: .7 }, 'stand')], [1.2, A({ la: [-.38, -.20, .42], ra: [-.36, -.26, .40], le: [.8, -.7, .1], re: [.8, -.7, .1], hd: [.12, -.2, .05], lc: .7, rc: .7, rf: [.08, 0, .06, 0, .3] }, 'stand')], [2.4, A({ la: [-.38, -.22, .42], ra: [-.36, -.28, .40], le: [.8, -.7, .1], re: [.8, -.7, .1], hd: [.1, .25, 0], lc: .7, rc: .7 }, 'stand')]]),
  shock: L(.3, [[0, A({ la: [-.10, .34, .30], ra: [-.10, .34, .30], le: [1, -.6, .2], re: [1, -.6, .2], hd: [-.1, 0, .02], sp: [-.12, 0, 0], lw: .2, rw: .2, lc: 0, rc: 0, lf: [.0, 0, .03, 0, -.2], rf: [.0, 0, 0, 0, -.2], hy: .06 }, 'stand')], [.15, A({ la: [-.10, .34, .30], ra: [-.10, .34, .30], le: [1, -.6, .2], re: [1, -.6, .2], hd: [-.1, 0, -.02], sp: [-.12, 0, 0], lw: .2, rw: .2, lc: 0, rc: 0, lf: [.0, 0, .03, 0, -.2], rf: [.0, 0, 0, 0, -.2], hy: .06 }, 'stand')], [.3, A({ la: [-.10, .34, .30], ra: [-.10, .34, .30], le: [1, -.6, .2], re: [1, -.6, .2], hd: [-.1, 0, .02], sp: [-.12, 0, 0], lw: .2, rw: .2, lc: 0, rc: 0, lf: [.0, 0, .03, 0, -.2], rf: [.0, 0, 0, 0, -.2], hy: .06 }, 'stand')]]),
  sad: L(2.6, [[0, A({ sp: [.45, 0, 0], hd: [.55, 0, 0], la: [.05, -.96, .22], ra: [.05, -.96, .22], hy: .05 }, 'stand')], [1.3, A({ sp: [.52, 0, .04], hd: [.62, .1, 0], la: [.05, -.96, .24], ra: [.05, -.96, .24], hy: .07 }, 'stand')], [2.6, A({ sp: [.45, 0, 0], hd: [.55, 0, 0], la: [.05, -.96, .22], ra: [.05, -.96, .22], hy: .05 }, 'stand')]]),
  kneel: L(2.6, [[0, A({ hy: .56, hr: [.55, 0, 0], sp: [.7, 0, 0], hd: [.4, 0, 0], la: [.05, -.5, .72], ra: [.05, -.5, .72], lf: [.10, .05, -.42, 1.3, 0], rf: [.10, .05, -.42, 1.3, 0] }, 'stand')], [1.3, A({ hy: .57, hr: [.6, 0, 0], sp: [.8, 0, 0], hd: [.5, 0, 0], la: [.05, -.46, .74], ra: [.05, -.46, .74], lf: [.10, .05, -.42, 1.3, 0], rf: [.10, .05, -.42, 1.3, 0] }, 'stand')], [2.6, A({ hy: .56, hr: [.55, 0, 0], sp: [.7, 0, 0], hd: [.4, 0, 0], la: [.05, -.5, .72], ra: [.05, -.5, .72], lf: [.10, .05, -.42, 1.3, 0], rf: [.10, .05, -.42, 1.3, 0] }, 'stand')]]),
  laugh: L(.36, [[0, A({ sp: [.35, 0, 0], hd: [-.2, 0, 0], la: [-.35, -.45, .38], ra: [.1, .02, .95], le: [1, -.3, -.2], hy: .06, rc: .4 }, 'stand')], [.18, A({ sp: [.45, 0, 0], hd: [-.25, 0, 0], la: [-.35, -.43, .38], ra: [.1, .06, .95], le: [1, -.3, -.2], hy: .09, rc: .4 }, 'stand')], [.36, A({ sp: [.35, 0, 0], hd: [-.2, 0, 0], la: [-.35, -.45, .38], ra: [.1, .02, .95], le: [1, -.3, -.2], hy: .06, rc: .4 }, 'stand')]]),
  dizzy: L(1.2, [[0, A({ sp: [.1, 0, .22], hd: [.1, .3, .35], hx: .06, la: [.35, -.7, .2], ra: [.35, -.7, .2], hy: .06 }, 'stand')], [.6, A({ sp: [.1, 0, -.22], hd: [.1, -.3, -.35], hx: -.06, la: [.35, -.7, .2], ra: [.35, -.7, .2], hy: .06 }, 'stand')], [1.2, A({ sp: [.1, 0, .22], hd: [.1, .3, .35], hx: .06, la: [.35, -.7, .2], ra: [.35, -.7, .2], hy: .06 }, 'stand')]]),
  bow: L(1.3, [[0, 'stand'], [.35, A({ hr: [.6, 0, 0], sp: [.7, 0, 0], hd: [.3, 0, 0], la: [-.25, .1, .8], ra: [-.25, .1, .8], hy: .03, hz: -.08 }, 'stand')], [1.0, A({ hr: [.6, 0, 0], sp: [.7, 0, 0], hd: [.3, 0, 0], la: [-.25, .1, .8], ra: [-.25, .1, .8], hy: .03, hz: -.08 }, 'stand')], [1.3, 'stand']]),
  facepalm: L(2.2, [[0, A({ ra: [-.24, .36, .34], re: [.8, -.8, .3], hd: [.35, 0, 0], sp: [.12, 0, 0], la: [-.3, -.4, .35], rw: 0, rc: 0 }, 'stand')], [1.1, A({ ra: [-.24, .36, .34], re: [.8, -.8, .3], hd: [.38, .2, 0], sp: [.14, 0, 0], la: [-.3, -.4, .35], rc: 0 }, 'stand')], [2.2, A({ ra: [-.24, .36, .34], re: [.8, -.8, .3], hd: [.35, 0, 0], sp: [.12, 0, 0], la: [-.3, -.4, .35], rc: 0 }, 'stand')]]),
  point: L(1.6, [[0, A({ ra: [.0, .12, .97], rc: .55, la: [.3, -.55, -.05], le: [1, 0, -.4], hr: [0, -.25, 0], hd: [0, .2, 0], lf: [.16, 0, .06, 0, .3], rf: [.16, 0, -.06, 0, .3] }, 'stand')], [.8, A({ ra: [.0, .15, .97], rc: .55, la: [.3, -.55, -.05], le: [1, 0, -.4], hr: [0, -.25, 0], hd: [-.05, .2, 0], lf: [.16, 0, .06, 0, .3], rf: [.16, 0, -.06, 0, .3] }, 'stand')], [1.6, A({ ra: [.0, .12, .97], rc: .55, la: [.3, -.55, -.05], le: [1, 0, -.4], hr: [0, -.25, 0], hd: [0, .2, 0], lf: [.16, 0, .06, 0, .3], rf: [.16, 0, -.06, 0, .3] }, 'stand')]]),
  talk: L(2.2, [[0, A({ ra: [.06, -.42, .5], re: [.8, -.7, -.3], la: [.12, -.94, .1], rc: .1 }, 'stand')], [.8, A({ ra: [.24, -.24, .55], re: [.8, -.7, -.3], hd: [-.05, .1, .05], rc: .05 }, 'stand')], [1.5, A({ ra: [.10, -.36, .58], re: [.8, -.7, -.3], hd: [.05, -.08, -.04], rc: .1 }, 'stand')], [2.2, A({ ra: [.06, -.42, .5], re: [.8, -.7, -.3], la: [.12, -.94, .1], rc: .1 }, 'stand')]]),
  hip: L(2.8, [[0, A({ ra: [.12, -.50, .05], la: [.12, -.50, .05], re: [1, 0, -.5], le: [1, 0, -.5], hr: [0, .12, .05], rc: .6, lc: .6 }, 'stand')], [1.4, A({ ra: [.12, -.50, .05], la: [.12, -.50, .05], re: [1, 0, -.5], le: [1, 0, -.5], hr: [0, .16, .06], sp: [-.05, 0, 0], rc: .6, lc: .6 }, 'stand')], [2.8, A({ ra: [.12, -.50, .05], la: [.12, -.50, .05], re: [1, 0, -.5], le: [1, 0, -.5], hr: [0, .12, .05], rc: .6, lc: .6 }, 'stand')]]),
  whistle: L(9, [[0, A({ ra: [-.22, .34, .36], re: [1, -.7, .2], rc: .8 }, 'stand')], [9, A({ ra: [-.22, .34, .36], re: [1, -.7, .2], rc: .8 }, 'stand')]]),
};
// Keys are joined with shape-preserving cubics, so limbs flow through a pose instead of stopping at each one.
// Hips and spine run slightly ahead of the hands, the way a real swing travels up the body.
const LEAD = [[0, 6, .035], [6, 9, .018], [9, 36, 0], [36, 38, -.02], [38, N, 0]];
function tangents(clip) {
  const k = clip.keys, n = k.length, T = k.map(() => new Float32Array(N)); const slope = (i, c) => (k[i + 1][1][c] - k[i][1][c]) / (k[i + 1][0] - k[i][0]);
  const mid = (d0, d1, h0, h1) => d0 * d1 <= 0 ? 0 : (h0 + h1) * 3 / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
  for (let c = 0; c < N; c++) { for (let i = 1; i < n - 1; i++) T[i][c] = mid(slope(i - 1, c), slope(i, c), k[i][0] - k[i - 1][0], k[i + 1][0] - k[i][0]); if (clip.loop && n > 2) T[0][c] = T[n - 1][c] = mid(slope(n - 2, c), slope(0, c), k[n - 1][0] - k[n - 2][0], k[1][0] - k[0][0]); else if (clip.loop) T[0][c] = T[n - 1][c] = slope(0, c); }
  return clip.tan = T;
}
export function sample(clip, t, out) {
  const k = clip.keys, T = clip.tan || tangents(clip), n = k.length, end = k[n - 1][0];
  for (const [a, b, lead] of LEAD) {
    let u = t + (clip.contact || clip.loop ? lead : 0); if (clip.loop) u = ((u % clip.dur) + clip.dur) % clip.dur; u = Math.min(Math.max(u, k[0][0]), end); let i = 1; while (i < n - 1 && u > k[i][0]) i++;
    const h = k[i][0] - k[i - 1][0], x = (u - k[i - 1][0]) / h, x2 = x * x, x3 = x2 * x, h1 = 3 * x2 - 2 * x3, h2 = (x3 - 2 * x2 + x) * h, h3 = (x3 - x2) * h, p = k[i - 1][1], q = k[i][1], m = T[i - 1], w = T[i];
    for (let c = a; c < b; c++) out[c] = p[c] + (q[c] - p[c]) * h1 + m[c] * h2 + w[c] * h3;
  }
  return out;
}

// ---------- solver ----------
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
const eu = new THREE.Euler(), m3 = new THREE.Matrix4(), X = v(), Y = v(), Z = v();
const qH = q(), qS = q(), qC = q(), qU = q(), qN = q(), qHd = q(), qT = q(), qI = q(), qA = q(), qB = q(), qR = q(), pH = v(), pS = v(), pC = v(), pU = v(), pN = v();
const d = v(), dir = v(), pole = v(), perp = v(), el = v(), u = v(), f = v(), n = v(), T = v(), Sh = v(), off = v();
const FING = ['Index', 'Middle', 'Ring', 'Little'];
function basis(out, ax, ay) { X.copy(ax); Y.copy(ay); Z.crossVectors(X, Y).normalize(); Y.crossVectors(Z, X).normalize(); return out.setFromRotationMatrix(m3.makeBasis(X, Y, Z)); }
function eul(o, x, y, z) { return o.setFromEuler(eu.set(x, y, z, 'YXZ')); }

export class Animator {
  constructor(av) {
    this.av = av; const r = {}; av.asset.meta.bones.forEach((b, i) => { if (i < 52 + 10) r[b] = av.rest[i]; }); this.r = r;
    const L = (a, b) => r[a].distanceTo(r[b]); this.a1 = L('leftUpperArm', 'leftLowerArm'); this.a2 = L('leftLowerArm', 'leftHand'); this.l1 = L('leftUpperLeg', 'leftLowerLeg'); this.l2 = L('leftLowerLeg', 'leftFoot'); this.arm = this.a1 + this.a2; this.leg = this.l1 + this.l2;
    this.base = av.asset.meta.base; // sole height
    this.p = new Float32Array(D); this.t0 = new Float32Array(N); this.last = new Float32Array(D); this.vel = new Float32Array(N); this.off = new Float32Array(N); this.offV = new Float32Array(N); this.fade = 0; this.half = .05;
    this.clip = null; this.ct = 0; this.idle = P.stand; this.phase = Math.random(); this.move = 0; this.mx = 0; this.mz = 0; this.ax = 0; this.az = 0; this.look = null; this.lookW = 0; this.lookYaw = 0; this.lookPitch = 0; this.time = Math.random() * 10; this.seed = Math.random() * 6.28;
    this.ik = null; this.ikW = 0; this.handPos = { L: v(), R: v() }; this.headPos = v(); this.rate = 1; this.airborne = 0; this.stepped = false;
    this.ft = [{ x: 0, z: 0, y: 0, u: -1 }, { x: 0, z: 0, y: 0, u: -1 }]; this.fw = 0; this.gait = false;
    this.point = null; this.wind = 0; this.woo = 0; this.brace = 0; // aiming arm, serve wind-up, dizziness, bracing for a falling ball
  }
  /** Change of target: remember where the body is and how fast it moves, the offset then melts away (inertialisation). */
  shift(fade) { this.fade = Math.max(.02, fade); }
  play(clip, { at = 0, fade = .1, rate = 1 } = {}) { this.shift(fade); this.clip = clip; this.ct = at; this.rate = rate; this.done = false; }
  stop(fade = .18) { if (!this.clip) return; this.shift(fade); this.clip = null; }
  setIdle(p, fade = .2) { if (this.idle === p) return; if (!this.clip) this.shift(fade); this.idle = p; }
  /** vel: local-space velocity (x right-ish, z forward) in m/s */
  update(dt, vel) {
    dt = Math.max(dt, 1e-5); this.time += dt; const cur = this.t0, t = this.time;
    if (this.clip) { this.ct += dt * this.rate; if (!this.clip.loop && this.ct >= this.clip.dur) { this.shift(.2); this.clip = null; this.done = true; } }
    if (this.clip) sample(this.clip, this.ct, cur); else {
      cur.set(this.idle); const b = Math.sin(t * 2.1 + this.seed), sway = Math.sin(t * .9 + this.seed) + .5 * Math.sin(t * 1.7 + this.seed * 2); cur[I.sp] += b * .018; cur[0] += b * .006; cur[I.la + 1] += b * .012; cur[I.ra + 1] += b * .012; cur[I.hx] += sway * .022; cur[I.hr + 2] -= sway * .018; cur[I.sp + 2] += sway * .022; cur[I.sp + 1] += Math.sin(t * .6 + this.seed) * .04;
      if (this.idle === P.ready) { const k = t * 5.6 + this.seed; cur[I.hx] += Math.sin(k * .5) * .022; cur[0] += (1 - Math.cos(k)) * .011; cur[I.la] += Math.sin(this.seed) * .05; cur[I.ra + 1] += Math.cos(this.seed) * .05; }
    }
    this.extras(cur, t); this.trunk(cur, dt, vel);
    // inertialised blend
    if (this.fade) { this.half = this.fade * .42; for (let i = 0; i < N; i++) { let o = this.p[i] - cur[i]; if (i === I.ry) o = Math.atan2(Math.sin(o), Math.cos(o)); this.off[i] = o; const m = i < 12 ? 5 : 11; this.offV[i] = Math.max(-m, Math.min(m, this.vel[i])); } this.fade = 0; }
    const y = 1.6783 / this.half, e = Math.exp(-y * dt); for (let i = 0; i < N; i++) { const j = this.offV[i] + this.off[i] * y; this.off[i] = e * (this.off[i] + j * dt); this.offV[i] = e * (this.offV[i] - j * y * dt); this.p[i] = cur[i] + this.off[i]; }
    this.feet(this.p, dt, vel);
    for (let i = 0; i < N; i++) { this.vel[i] += ((this.p[i] - this.last[i]) / dt - this.vel[i]) * .6; this.last[i] = this.p[i]; }
    this.solve(this.p, dt);
  }
  extras(cur, t) {
    const mix = (o, a, k) => { for (let i = 0; i < a.length; i++) cur[o + i] += (a[i] - cur[o + i]) * k; };
    if (!this.clip && this.wind > 0) { const k = Math.min(1, this.wind * 2); mix(I.ra, [.22, -.72, .1 - .75 * this.wind], k); mix(I.re, [.4, 0, -1], k); cur[0] += .16 * this.wind; cur[I.hr] += .16 * this.wind; cur[I.sp + 1] -= .3 * this.wind; }
    if (!this.clip && this.point !== null) { const d = this.point; mix(I.ra, [d * .62, .02, .97], 1); mix(I.re, [.5, -1, -.1], 1); cur[I.sp + 1] -= d * .22; cur[I.hr + 1] -= d * .16; cur[I.rc] = .1; cur[I.rw] = 0; cur[I.sp] += .04; }
    if (this.brace > 0) { const n = Math.sin(t * 47) * .012 * this.brace; cur[I.la + 1] += n; cur[I.ra + 1] += n; cur[I.sp] += n; }
    if (this.woo > .02) { const w = this.woo, a = t * 2.6 + this.seed; cur[I.sp + 2] += Math.sin(a) * .26 * w; cur[I.sp] += Math.cos(a * .8) * .12 * w; cur[I.hd + 2] += Math.sin(a + .8) * .38 * w; cur[I.hx] += Math.sin(a - .5) * .07 * w; cur[I.la] += .22 * w; cur[I.ra] += .22 * w; }
  }
  /** pelvis, spine and arm part of walking and running */
  trunk(cur, dt, vel) {
    const spd = Math.hypot(vel.x, vel.z), q = Math.min(1, dt * 14); this.move += ((this.airborne ? 0 : Math.min(1, spd / 1.3)) - this.move) * Math.min(1, dt * 9);
    const ox = this.mx, oz = this.mz; this.mx += (vel.x - ox) * q; this.mz += (vel.z - oz) * q; const k = Math.min(1, dt * 7), lim = a => Math.max(-14, Math.min(14, a)); this.ax += (lim((this.mx - ox) / dt) - this.ax) * k; this.az += (lim((this.mz - oz) / dt) - this.az) * k;
    const w = this.move, run = THREE.MathUtils.smoothstep(spd, 2.2, 4.6), nx = this.mx / (spd + .4), nz = this.mz / (spd + .4);
    if (!this.airborne) { const g = this.clip ? .5 : 1; cur[I.hr] += this.az * .013 * g; cur[I.hr + 2] -= this.ax * .012 * g; cur[I.sp] += this.az * .006 * g; } // lean into every start and stop
    if (w < .01) return; const a = this.phase * Math.PI * 2, L = Math.cos(a - .25), b2 = Math.cos(a * 2 - .9), full = this.clip ? .35 : 1;
    cur[0] += (.028 + .03 * run + (.018 + .035 * run) * b2) * w; cur[I.hx] += Math.sin(a) * .035 * (1 - run * .5) * w; cur[I.hr] += (.07 * nz + .13 * run * Math.max(0, nz)) * w; cur[I.hr + 2] -= (nx * .07 + Math.sin(a) * .045) * w; cur[I.hr + 1] -= L * .16 * nz * w; cur[I.sp + 1] += L * .27 * nz * w * full; cur[I.sp + 2] += Math.sin(a) * .05 * w; cur[I.sp] += b2 * .03 * run * w; cur[I.hd + 1] -= L * .1 * nz * w * full;
    if (this.clip || this.point !== null) return; const r = Math.max(run, .35 * w * Math.max(0, nz)) * w, sw = (o, sg) => { const s = L * sg; cur[o] = THREE.MathUtils.lerp(cur[o], .10 - .10 * Math.max(0, s), r); cur[o + 1] = THREE.MathUtils.lerp(cur[o + 1], -.60 + .26 * Math.max(0, s) + .06 * Math.max(0, -s), r); cur[o + 2] = THREE.MathUtils.lerp(cur[o + 2], .10 + s * (s > 0 ? .42 : .46), r); };
    sw(I.la, -1); sw(I.ra, 1); cur[I.lc] = THREE.MathUtils.lerp(cur[I.lc], .65, r); cur[I.rc] = THREE.MathUtils.lerp(cur[I.rc], .65, r);
  }
  /** Planted feet: a shoe that touches the ground stays on its spot until the next step. */
  feet(p, dt, vel) {
    this.stepped = false; const av = this.av, R = av.root, sc = av.scale, yaw = R.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), px = R.position.x, pz = R.position.z, L = this.leg, F = this.ft, r = this.r, clip = this.clip;
    const spd = Math.hypot(vel.x, vel.z), vx = vel.x * c + vel.z * s, vz = -vel.x * s + vel.z * c; const own = this.airborne || p[I.lie] > .02 || p[I.up] > .02 || Math.abs(p[I.ry]) > .02 || clip && clip.free;
    this.fw += ((own ? 0 : 1) - this.fw) * Math.min(1, dt * (own ? 22 : 16)); if (own && this.fw < .03) this.fw = 0;
    const lat = Math.abs(vel.x) / (spd + .01), run = THREE.MathUtils.smoothstep(spd, 1.5, 4.5), f = Math.min(2.9, (1 + .3 * spd) * (1 + .45 * lat)), duty = .62 - .24 * run, was = this.gait; this.gait = !own && spd > (was ? .35 : .55);
    const home = [];
    for (let i = 0; i < 2; i++) { const o = i ? I.rf : I.lf, sg = i ? -1 : 1, fr = r[i ? 'rightFoot' : 'leftFoot'], lx = fr.x + sg * p[o] * L * (1 - .35 * run) + p[I.hx] * L * .35, lz = fr.z + p[o + 2] * L * (this.gait ? .3 : 1) + p[I.hz] * L * .3; const H = home[i] = { x: px + (lx * c + lz * s) * sc, z: pz + (-lx * s + lz * c) * sc }; const q = F[i]; if (this.fw === 0 || q.n === undefined || (q.x - H.x) ** 2 + (q.z - H.z) ** 2 > 1.7) { q.x = H.x; q.z = H.z; q.y = yaw; q.u = -1; q.n = 1; } }
    if (this.gait) {
      if (!was) { const b = i => (F[i].x - home[i].x) * vx + (F[i].z - home[i].z) * vz, i = F[0].u >= 0 ? 0 : F[1].u >= 0 ? 1 : b(0) < b(1) ? 0 : 1; this.phase = (duty + .01 + (i ? .5 : 0)) % 1; }
      this.phase = (this.phase + dt * f) % 1;
      for (let i = 0; i < 2; i++) { const q = F[i], ph = (this.phase + i * .5) % 1; if (ph >= duty) { const u = (ph - duty) / (1 - duty); if (q.u < 0) { q.fx = q.x; q.fz = q.z; q.fy = q.y; q.u0 = Math.min(.8, u); } q.u = u; const rem = (1 - u) * (1 - duty) / f + duty / f * .5, k = ease(Math.max(0, (u - q.u0) / (1 - q.u0))); q.x = q.fx + (home[i].x + vx * rem - q.fx) * k; q.z = q.fz + (home[i].z + vz * rem - q.fz) * k; q.y = q.fy + Math.atan2(Math.sin(yaw - q.fy), Math.cos(yaw - q.fy)) * k; q.h = .055 + .17 * run; } else if (q.u >= 0) { q.u = -1; this.stepped = spd > 1; } }
    } else {
      const off = [0, 1].map(i => Math.hypot(F[i].x - home[i].x, F[i].z - home[i].z) / sc + Math.abs(Math.atan2(Math.sin(yaw - F[i].y), Math.cos(yaw - F[i].y))) * .28);
      for (let i = 0; i < 2; i++) { const q = F[i], o = F[1 - i]; if (q.u < 0 && o.u < 0 && off[i] >= off[1 - i] && off[i] > .10) { q.u = 0; q.u0 = 0; q.fx = q.x; q.fz = q.z; q.fy = q.y; q.h = .05 + Math.min(.05, off[i] * .12); } if (q.u >= 0) { q.u = Math.min(1, q.u + dt / .21); const k = ease(Math.min(1, Math.max(0, (q.u - (q.u0 || 0)) / (1 - (q.u0 || 0))))); q.x = q.fx + (home[i].x - q.fx) * k; q.z = q.fz + (home[i].z - q.fz) * k; q.y = q.fy + Math.atan2(Math.sin(yaw - q.fy), Math.cos(yaw - q.fy)) * k; if (q.u >= 1) q.u = -1; } }
    }
    if (!this.fw) return; const w = this.fw;
    for (let i = 0; i < 2; i++) {
      const q = F[i], o = i ? I.rf : I.lf, sg = i ? -1 : 1, fr = r[i ? 'rightFoot' : 'leftFoot'], dx = (q.x - px) / sc, dz = (q.z - pz) / sc; let lx = dx * c - dz * s, lz = dx * s + dz * c; const hx = fr.x + p[I.hx] * L * .35, d = Math.hypot(lx - fr.x, lz - fr.z), m = L * .66; if (d > m) { lx = fr.x + (lx - fr.x) * m / d; lz = fr.z + (lz - fr.z) * m / d; q.x = px + (lx * c + lz * s) * sc; q.z = pz + (-lx * s + lz * c) * sc; }
      p[o] += (sg * (lx - hx) / L - p[o]) * w; p[o + 2] += ((lz - fr.z - p[I.hz] * L * .3) / L - p[o + 2]) * w; p[o + 4] += sg * Math.max(-.7, Math.min(.7, Math.atan2(Math.sin(q.y - yaw), Math.cos(q.y - yaw)))) * w;
      const fwd = Math.max(0, vel.z / (spd + .3)); if (q.u >= 0) { const u = q.u; p[o + 1] += Math.sin(Math.PI * Math.min(1, u * 1.06)) * (q.h || .06) * w; p[o + 3] += (Math.sin(Math.PI * Math.min(1, u * 1.35)) * (.35 + .75 * run) * fwd - Math.max(0, u - .72) * .9 * fwd * (1 - run * .6)) * w; } else if (this.gait) { const k = ((this.phase + i * .5) % 1) / duty; p[o + 3] += THREE.MathUtils.smoothstep(k, .62, 1) * (.35 + .35 * run) * fwd * w; }
    }
  }
  solve(p, dt) {
    const av = this.av, b = av.b, r = this.r, L = this.leg, arm = this.arm;
    // trunk
    eul(qR, p[I.rp], 0, p[I.rr]); eul(qT, p[I.hr], p[I.hr + 1] + p[I.ry], p[I.hr + 2]); qH.copy(qR).multiply(qT);
    pH.copy(r.hips); pH.x += p[I.hx] * L; pH.y += (p[I.up] - p[I.hy]) * L; pH.z += p[I.hz] * L; b.hips.position.copy(pH); b.hips.quaternion.copy(qH);
    const s = [p[I.sp], p[I.sp + 1] + this.lookYaw * this.lookW * .22, p[I.sp + 2]]; const seg = (bn, k, qp, qo) => { eul(qT, s[0] * k, s[1] * k, s[2] * k); b[bn].quaternion.copy(qT); return qo.copy(qp).multiply(qT); };
    const at = (o, par, pp, qp, bn) => o.copy(r[bn]).sub(r[par]).applyQuaternion(qp).add(pp);
    at(pS, 'hips', pH, qH, 'spine'); seg('spine', .3, qH, qS); at(pC, 'spine', pS, qS, 'chest'); seg('chest', .35, qS, qC); at(pU, 'chest', pC, qC, 'upperChest'); seg('upperChest', .35, qC, qU); at(pN, 'upperChest', pU, qU, 'neck');
    // head: pose + look at
    let hx = p[I.hd], hy = p[I.hd + 1]; if (this.look && this.lookW > 0) {
      T.copy(this.look); av.root.worldToLocal(T); T.sub(pN); T.y -= .1; qI.copy(qU).invert(); T.applyQuaternion(qI); const yaw = THREE.MathUtils.clamp(Math.atan2(T.x, T.z), -1.15, 1.15), pit = THREE.MathUtils.clamp(-Math.atan2(T.y, Math.hypot(T.x, T.z)), -1.0, .6);
      const k = 1 - Math.exp(-dt * 11); this.lookYaw += (yaw - this.lookYaw) * k; this.lookPitch += (pit - this.lookPitch) * k; hy = hy * (1 - this.lookW) + this.lookYaw * this.lookW; hx = hx * (1 - this.lookW) + this.lookPitch * this.lookW;
    }
    eul(qT, hx * .4, hy * .4, p[I.hd + 2] * .4); b.neck.quaternion.copy(qT); qN.copy(qU).multiply(qT); eul(qT, hx * .6, hy * .6, p[I.hd + 2] * .6); b.head.quaternion.copy(qT); qHd.copy(qN).multiply(qT); at(this.headPos, 'neck', pN, qN, 'head');
    // arms
    for (const [S, sg, a, e, c, w] of [['left', 1, I.la, I.le, I.lc, I.lw], ['right', -1, I.ra, I.re, I.rc, I.rw]]) {
      const raise = THREE.MathUtils.smoothstep(p[a + 1], .1, 1) * .42, fw = Math.max(0, p[a + 2]) * .18; eul(qT, 0, -sg * fw, sg * raise); b[S + 'Shoulder'].quaternion.copy(qT); qA.copy(qU).multiply(qT);
      at(d, 'upperChest', pU, qU, S + 'Shoulder'); at(Sh, S + 'Shoulder', d, qA, S + 'UpperArm');
      T.set(p[a] * sg, p[a + 1], p[a + 2]).multiplyScalar(arm).applyQuaternion(qU).add(Sh);
      const ik = this.ik && this.ik[S[0] === 'l' ? 'L' : 'R']; if (ik && this.ikW > 0) { d.copy(ik); av.root.worldToLocal(d); T.lerp(d, this.ikW); }
      dir.copy(T).sub(Sh); let dist = dir.length(); dist = THREE.MathUtils.clamp(dist, arm * .22, arm * .997); dir.normalize();
      pole.set(p[e] * sg, p[e + 1], p[e + 2]).applyQuaternion(qU); perp.copy(pole).addScaledVector(dir, -pole.dot(dir)); if (perp.lengthSq() < 1e-5) perp.set(0, 0, -1).addScaledVector(dir, dir.z); perp.normalize();
      const cs = THREE.MathUtils.clamp((this.a1 ** 2 + dist * dist - this.a2 ** 2) / (2 * this.a1 * dist), -1, 1), sn = Math.sqrt(1 - cs * cs);
      u.copy(dir).multiplyScalar(cs).addScaledVector(perp, sn); el.copy(Sh).addScaledVector(u, this.a1); f.copy(Sh).addScaledVector(dir, dist).sub(el).normalize(); n.crossVectors(perp, dir).normalize();
      if (sg > 0) n.negate(); else u.negate(); off.copy(f); if (sg < 0) off.negate();
      basis(qB, u, n); b[S + 'UpperArm'].quaternion.copy(qA).invert().multiply(qB); basis(qT, off, n); b[S + 'LowerArm'].quaternion.copy(qB).invert().multiply(qT);
      eul(qI, 0, 0, sg * p[w]); b[S + 'Hand'].quaternion.copy(qI); this.handPos[S[0] === 'l' ? 'L' : 'R'].copy(el).addScaledVector(f, this.a2 * 1.28);
      const cu = p[c]; for (let i = 0; i < 4; i++) { const k = -sg * cu * (1.05 + i * .06), F = FING[i]; b[S + F + 'Proximal'].rotation.set(0, sg * (1.5 - i) * .07 * (1 - cu), k); b[S + F + 'Intermediate'].rotation.z = k * 1.15; b[S + F + 'Distal'].rotation.z = k * .8; }
      b[S + 'ThumbProximal'].rotation.set(0, -sg * (.25 + cu * .35), -sg * cu * .3); b[S + 'ThumbIntermediate'].rotation.set(0, -sg * cu * .7, 0);
    }
    // legs
    const lie = p[I.lie], hipYaw = p[I.hr + 1] + p[I.ry];
    for (const [S, sg, o] of [['left', 1, I.lf], ['right', -1, I.rf]]) {
      at(Sh, 'hips', pH, qH, S + 'UpperLeg'); const fr = r[S + 'Foot'], hr = r[S + 'UpperLeg'];
      const cy = Math.cos(p[I.ry]), sy = Math.sin(p[I.ry]), lx = hr.x + (fr.x - hr.x) + sg * p[o] * L + p[I.hx] * L * .35, lz = fr.z + p[o + 2] * L + p[I.hz] * L * .3;
      T.set(lx * cy + lz * sy, fr.y + (p[o + 1] + p[I.up]) * L + Math.max(0, Math.sin(p[o + 3])) * .5 * Math.abs(r[S + 'Toes'].z - fr.z), -lx * sy + lz * cy);
      if (lie > 0) { d.set(sg * p[o] * L, -(1 - p[o + 1]) * L, p[o + 2] * L).applyQuaternion(qH).add(Sh); T.lerp(d, lie); }
      dir.copy(T).sub(Sh); let dist = dir.length(); dist = THREE.MathUtils.clamp(dist, L * .3, L * .998); dir.normalize();
      const fy = sg * p[o + 4]; pole.set(Math.sin(fy * .7), .0, 1).applyQuaternion(qH); perp.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
      const cs = THREE.MathUtils.clamp((this.l1 ** 2 + dist * dist - this.l2 ** 2) / (2 * this.l1 * dist), -1, 1), sn = Math.sqrt(1 - cs * cs);
      u.copy(dir).multiplyScalar(cs).addScaledVector(perp, sn); el.copy(Sh).addScaledVector(u, this.l1); f.copy(Sh).addScaledVector(dir, dist).sub(el).normalize(); n.crossVectors(perp, dir).normalize();
      // thigh: -Y along u, X = hinge
      Y.copy(u).negate(); X.copy(n); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); qB.setFromRotationMatrix(m3.makeBasis(X, Y, Z)); b[S + 'UpperLeg'].quaternion.copy(qH).invert().multiply(qB);
      Y.copy(f).negate(); X.copy(n); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); qT.setFromRotationMatrix(m3.makeBasis(X, Y, Z)); b[S + 'LowerLeg'].quaternion.copy(qB).invert().multiply(qT);
      eul(qI, p[o + 3], fy + hipYaw * .6 + p[I.ry] * .4, 0); if (lie > 0) { eul(qA, p[o + 3] * .8, 0, 0); qB.copy(qT).multiply(qA); qI.slerp(qB, lie); }
      b[S + 'Foot'].quaternion.copy(qT).invert().multiply(qI); b[S + 'Toes'].rotation.x = -Math.min(.6, Math.max(0, p[o + 3]) * .55) * (1 - lie);
    }
  }
}
export { I };
