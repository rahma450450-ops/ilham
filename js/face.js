// Wajah anime digambar dengan kode ke kanvas, lalu dipetakan ke kepala. Koordinat: satuan tinggi kepala, y=0 dagu.
export const FACE = { x0: -.42, w: .84, y0: -.02, h: .84 };
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const shade = (c, k) => { const a = hex(c); return `rgb(${a.map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join()})`; };
const rgba = (c, a) => `rgba(${hex(c).join()},${a})`;

// ekspresi: b=[sudut alis, tinggi alis], o=bukaan mata, m=mulut diam, plus efek kecil
export const EXPR = {
  netral: { b: [0, 0], o: 1, m: 'flat' }, datar: { b: [0, -.1], o: .72, m: 'flat' }, dingin: { b: [.12, -.15], o: .78, m: 'flat' },
  senyum: { b: [-.08, .12], o: .96, m: 'smile' }, senang: { b: [-.12, .3], o: 'happy', m: 'grin', blush: .5 }, bangga: { b: [.22, .02], o: .8, m: 'smirk' },
  sombong: { b: [.2, .12], o: .66, m: 'smirk' }, marah: { b: [.55, -.35], o: .9, m: 'teeth', vein: 1 }, kesal: { b: [.4, -.2], o: .82, m: 'frown' },
  tegas: { b: [.32, -.2], o: .9, m: 'flat' }, takut: { b: [-.45, .3], o: 1.12, m: 'wavy', iris: .82, sweat: 1 }, cemas: { b: [-.38, .15], o: .95, m: 'frown', sweat: .6 },
  sedih: { b: [-.42, .05], o: .74, m: 'frown', wet: 1 }, nangis: { b: [-.5, .1], o: .62, m: 'wavy', tears: 1, wet: 1, blush: .4 }, kaget: { b: [-.1, .55], o: 1.25, m: 'o', iris: .68 },
  sakit: { b: [.35, -.25], o: 'pain', m: 'teeth', sweat: 1 }, lemas: { b: [-.25, -.05], o: .45, m: 'open', sweat: .7 }, malu: { b: [-.35, .15], o: .7, m: 'wavy', blush: 1 },
  jijik: { b: [-.2, -.1], o: 'pain', m: 'wavy', sweat: .6, gloom: .7 }, berapi: { b: [.45, -.25], o: 1.1, m: 'grin' }, teriak: { b: [.55, -.3], o: 1.12, m: 'shout' }, tidur: { b: [-.1, 0], o: 0, m: 'flat' },
  gelap: { b: [.45, -.3], o: .8, m: 'flat', gloom: 1 }, pusing: { b: [-.2, 0], o: .3, m: 'open' }
};

export function drawFace(ctx, S, F, st) {
  // st: {ex, blink 0..1, gx, gy, vis, jaw, hurt}
  const E = EXPR[st.ex] ?? EXPR.netral, k = S / FACE.w;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = F.skin; ctx.fillRect(0, 0, S, S);
  ctx.setTransform(k, 0, 0, -k, -FACE.x0 * k, (FACE.y0 + FACE.h) * k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const sh = shade(F.skin, -.2), line = shade(F.skin, -.62), hairD = shade(F.brow ?? F.hair, -.35);
  // bayangan poni + pipi
  if (!F.bare) { const g0 = ctx.createLinearGradient(0, .84, 0, .60); g0.addColorStop(0, rgba(F.shadow ?? '#b77f8d', .75)); g0.addColorStop(.55, rgba(F.shadow ?? '#b77f8d', .38)); g0.addColorStop(1, rgba(F.shadow ?? '#b77f8d', 0)); ctx.fillStyle = g0; ctx.fillRect(-.42, .58, .84, .26); }
  const bl = Math.max(F.blush ?? .22, E.blush ?? 0);
  for (const s of [-1, 1]) { const g = ctx.createRadialGradient(s * .22, .285, 0, s * .22, .285, .085); g.addColorStop(0, `rgba(240,95,95,${.55 * bl})`); g.addColorStop(1, 'rgba(240,95,95,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s * .22, .285, .09, 0, TAU); ctx.fill(); }
  if ((E.blush ?? 0) > .8) { ctx.strokeStyle = 'rgba(215,70,80,.6)'; ctx.lineWidth = .005; for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { ctx.beginPath(); ctx.moveTo(s * .215 + i * .022 - .006, .27); ctx.lineTo(s * .215 + i * .022 + .008, .305); ctx.stroke(); } }
  if (E.gloom) { const g = ctx.createLinearGradient(0, .8, 0, .4); g.addColorStop(0, `rgba(45,40,90,${.75 * E.gloom})`); g.addColorStop(1, 'rgba(45,40,90,0)'); ctx.fillStyle = g; ctx.fillRect(-.42, .3, .84, .54); }
  // hidung
  ctx.save(); ctx.translate(0, -.028);
  ctx.fillStyle = sh; ctx.beginPath(); ctx.moveTo(.004, .352); ctx.quadraticCurveTo(.03, .325, .016, .312); ctx.quadraticCurveTo(0, .306, -.012, .313); ctx.quadraticCurveTo(.006, .325, .004, .352); ctx.fill();
  ctx.strokeStyle = line; ctx.lineWidth = .0045; ctx.beginPath(); ctx.moveTo(-.009, .312); ctx.quadraticCurveTo(.003, .305, .014, .312); ctx.stroke(); ctx.restore();
  if (F.old) { ctx.strokeStyle = rgba('#8a5a50', .7); ctx.lineWidth = .005; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * .055, .30); ctx.quadraticCurveTo(s * .095, .26, s * .1, .2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(s * .10, .395); ctx.quadraticCurveTo(s * .16, .375, s * .22, .385); ctx.stroke(); } }
  const open = typeof E.o === 'number' ? E.o * (1 - st.blink) : E.o;
  for (const s of [-1, 1]) eye(ctx, F, E, s, open, st, line, hairD);
  mouth(ctx, F, E, st, line);
  if (F.beard) { ctx.fillStyle = F.beard; ctx.beginPath(); if (F.beardFull) { ctx.moveTo(-.33, .36); ctx.quadraticCurveTo(-.27, .2, -.13, .235); ctx.quadraticCurveTo(0, .30, .13, .235); ctx.quadraticCurveTo(.27, .2, .33, .36); ctx.lineTo(.3, -.02); ctx.lineTo(-.3, -.02); ctx.closePath(); ctx.moveTo(-.075, .185); ctx.lineTo(.075, .185); ctx.lineTo(.075, .232); ctx.lineTo(-.075, .232); ctx.closePath(); ctx.fill('evenodd'); } else { ctx.moveTo(-.05, .125); ctx.quadraticCurveTo(0, .145, .05, .125); ctx.lineTo(.035, .0); ctx.lineTo(-.035, .0); ctx.fill(); ctx.beginPath(); ctx.moveTo(-.09, .238); ctx.quadraticCurveTo(-.03, .285, 0, .262); ctx.quadraticCurveTo(.03, .285, .09, .238); ctx.quadraticCurveTo(.03, .252, 0, .246); ctx.quadraticCurveTo(-.03, .252, -.09, .238); ctx.fill(); } }
  if (F.mask) { ctx.fillStyle = F.mask; ctx.beginPath(); ctx.moveTo(-.42, .37); ctx.quadraticCurveTo(-.2, .34, 0, .375); ctx.quadraticCurveTo(.2, .34, .42, .37); ctx.lineTo(.42, -.02); ctx.lineTo(-.42, -.02); ctx.fill(); ctx.strokeStyle = shade(F.mask, -.4); ctx.lineWidth = .006; for (const y of [.25, .16]) { ctx.beginPath(); ctx.moveTo(-.2, y + .015); ctx.quadraticCurveTo(0, y - .012, .2, y + .015); ctx.stroke(); } }
  if (F.scar) { ctx.strokeStyle = '#a4513f'; ctx.lineWidth = .011; ctx.beginPath(); ctx.moveTo(.225, .66); ctx.quadraticCurveTo(.17, .5, .2, .31); ctx.stroke(); ctx.strokeStyle = shade(F.skin, .25); ctx.lineWidth = .004; ctx.stroke(); }
  if (F.plester) { ctx.save(); ctx.translate(-.03, .335); ctx.rotate(.05); ctx.fillStyle = '#f3e2c0'; ctx.strokeStyle = '#b89a6a'; ctx.lineWidth = .004; ctx.beginPath(); ctx.roundRect(-.045, -.016, .15, .032, .014); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if (E.vein) { ctx.strokeStyle = '#c8323c'; ctx.lineWidth = .009; ctx.save(); ctx.translate(.24, .665); for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); ctx.beginPath(); ctx.moveTo(.008, .034); ctx.quadraticCurveTo(.01, .01, .034, .008); ctx.stroke(); } ctx.restore(); }
  if (E.sweat) { const drop = (x, y, r) => { ctx.fillStyle = 'rgba(190,228,255,.92)'; ctx.strokeStyle = 'rgba(70,120,180,.9)'; ctx.lineWidth = .004; ctx.beginPath(); ctx.moveTo(x, y + r * 2.2); ctx.quadraticCurveTo(x + r * 1.3, y, x, y - r); ctx.quadraticCurveTo(x - r * 1.3, y, x, y + r * 2.2); ctx.fill(); ctx.stroke(); }; drop(.295, .575, .021 * (.6 + E.sweat * .5)); if (E.sweat > .8) drop(-.29, .53, .015); }
  if (E.tears) for (const s of [-1, 1]) { ctx.fillStyle = 'rgba(180,225,255,.85)'; ctx.strokeStyle = 'rgba(80,140,200,.75)'; ctx.lineWidth = .004; ctx.beginPath(); ctx.moveTo(s * .13, .33); ctx.quadraticCurveTo(s * .12, .22, s * .15, .09); ctx.lineTo(s * .195, .10); ctx.quadraticCurveTo(s * .18, .24, s * .215, .33); ctx.fill(); ctx.stroke(); }
  if (st.hurt) { ctx.strokeStyle = '#a8242c'; ctx.fillStyle = '#b52a30'; ctx.lineWidth = .008; ctx.beginPath(); ctx.moveTo(-.055, .195); ctx.quadraticCurveTo(-.062, .15, -.058, .11); ctx.stroke(); if (st.hurt > 1) { ctx.beginPath(); ctx.moveTo(.20, .74); ctx.quadraticCurveTo(.155, .62, .25, .46); ctx.quadraticCurveTo(.27, .36, .255, .28); ctx.lineTo(.283, .3); ctx.quadraticCurveTo(.31, .45, .28, .6); ctx.quadraticCurveTo(.25, .68, .29, .74); ctx.fill(); } ctx.strokeStyle = 'rgba(150,60,60,.8)'; ctx.lineWidth = .005; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-.27 + i * .02, .37); ctx.lineTo(-.235 + i * .02, .32); ctx.stroke(); } }
}
function eye(ctx, F, E, s, open, st, line, hairD) {
  const e = F.eye, w = e.w * 1.13, h = e.h * 1.26, tilt = e.tilt ?? 0; ctx.save(); ctx.translate(s * (e.x + .006), e.y - .022); ctx.scale(s, 1);
  const lash = e.lash ?? .011, dark = e.lashCol ?? '#1b1420';
  const br = E.b[0], by = e.y + 0;
  if (open === 'happy' || open === 'pain') {
    ctx.strokeStyle = dark; ctx.lineWidth = lash * 1.7; ctx.beginPath();
    if (open === 'happy') { ctx.moveTo(-w, -h * .25); ctx.quadraticCurveTo(0, h * 1.35, w, -h * .2); ctx.stroke(); } else { ctx.moveTo(w * .95, h * .75); ctx.lineTo(-w * .75, 0); ctx.lineTo(w * .95, -h * .7); ctx.stroke(); }
  } else {
    const o = Math.max(0, open), up = q => mix(-h * .55, q, Math.min(1.18, o));
    const A = [-w, up(-h * .22)], C1 = [-w * .72, up(h * 1.02)], C2 = [w * .35, up(h * 1.28)], B = [w, up(h * .30 + tilt)];
    const L1 = [w * .62, -h * 1.08], L2 = [-w * .5, -h * 1.12];
    if (o > .12) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(...A); ctx.bezierCurveTo(...C1, ...C2, ...B); ctx.bezierCurveTo(w * .98, -h * .3, ...L1, w * .35, -h * .98); ctx.bezierCurveTo(...L2, -w * .8, -h * .8, ...A); ctx.closePath();
      ctx.fillStyle = '#fbf8f6'; ctx.fill(); ctx.clip();
      const ir = (E.iris ?? 1) * (e.iris ?? 1), rx = w * .60 * ir, ry = h * .99 * ir, cx = s * st.gx * w * .34 - w * .04, cy = st.gy * h * .3 + h * .02;
      const g = ctx.createLinearGradient(0, cy + ry, 0, cy - ry); g.addColorStop(0, shade(F.iris, -.72)); g.addColorStop(.42, shade(F.iris, -.3)); g.addColorStop(.75, F.iris); g.addColorStop(1, shade(F.iris, .5));
      ctx.fillStyle = shade(F.iris, -.78); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx * .87, ry * .9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = shade(F.iris, .62); ctx.globalAlpha = .55; ctx.beginPath(); ctx.ellipse(cx, cy - ry * .52, rx * .52, ry * .24, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = shade(F.iris, -.88); ctx.beginPath(); ctx.ellipse(cx, cy + ry * .06, rx * .36, ry * .42, 0, 0, TAU); ctx.fill();
      if (!e.dead) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx - s * rx * .34, cy + ry * .44, rx * .30, ry * .24, s * .4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(cx + s * rx * .38, cy - ry * .36, rx * .14, ry * .11, 0, 0, TAU); ctx.fill(); }
      if (E.wet) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(cx, cy - ry * .8, rx * .7, ry * .16, 0, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(70,60,110,.38)'; ctx.lineWidth = h * .42; ctx.beginPath(); ctx.moveTo(...A); ctx.bezierCurveTo(...C1, ...C2, ...B); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = rgba('#7a3a44', .85); ctx.lineWidth = .0055; ctx.beginPath(); ctx.moveTo(w * .95, -h * .42); ctx.quadraticCurveTo(w * .72, -h * 1.0, w * .1, -h * 1.0); ctx.stroke();
    }
    // bulu mata atas: bentuk terisi, menebal ke luar
    const t = lash * (1 + (1 - Math.min(1, o)) * .2); ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(A[0] - w * .04, A[1] - t * .3); ctx.bezierCurveTo(C1[0], C1[1] + t * .9, C2[0], C2[1] + t * 1.5, B[0] + t * 1.0, B[1] + t * 1.1 + tilt * .4);
    ctx.lineTo(B[0] + t * (e.wing ?? 1.2) * 1.6, B[1] + t * (e.wing ?? 1.2) * .5 + tilt * .5); ctx.lineTo(B[0] - t * .1, B[1] - t * 1.1); ctx.bezierCurveTo(C2[0], C2[1] - t * .3, C1[0], C1[1] - t * .1, ...A); ctx.fill();
    if (e.girl) { ctx.strokeStyle = dark; ctx.lineWidth = t * .55; for (const [a, b] of [[.72, .8], [1.0, .45]]) { ctx.beginPath(); ctx.moveTo(w * a, mix(C2[1], B[1], .62 + a * .3) - t * .1); ctx.lineTo(w * a + t * 1.9, mix(C2[1], B[1], .62 + a * .3) + t * 1.3 * b); ctx.stroke(); } }
    if (o > .5) { ctx.strokeStyle = rgba('#8a4a4a', .7); ctx.lineWidth = .0045; ctx.beginPath(); ctx.moveTo(-w * .55, up(h * .98)); ctx.quadraticCurveTo(w * .25, up(h * 1.62), w * .95, up(h * .72 + tilt)); ctx.stroke(); }
  }
  // alis
  const bw = e.brow ?? .013, yb = h * 1.5 + .008 + E.b[1] * .055 + (e.browY ?? 0), an = br * .055; ctx.fillStyle = hairD; ctx.beginPath();
  ctx.moveTo(-w * 1.0, yb - an - bw * .5); ctx.quadraticCurveTo(0, yb + .018 + bw * .5, w * 1.12, yb + an * .8 - .006); ctx.quadraticCurveTo(0, yb + .018 - bw * .9, -w * .98, yb - an - bw * 1.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function mouth(ctx, F, E, st, line) {
  const y = .180, W = (F.mw ?? .062); let m = E.m; const v = st.vis, J = st.jaw ?? 0; ctx.lineWidth = .0075; ctx.strokeStyle = line;
  const hole = (w, hT, hB, teeth = 0, tongue = 1, ang = 0) => {
    const mP = new Path2D(); mP.moveTo(-w, y + hT * .55 + ang); mP.quadraticCurveTo(-w * .5, y + hT, 0, y + hT * .94); mP.quadraticCurveTo(w * .5, y + hT, w, y + hT * .55 + ang); mP.bezierCurveTo(w * 1.02, y - hB * .8, w * .45, y - hB, 0, y - hB); mP.bezierCurveTo(-w * .45, y - hB, -w * 1.02, y - hB * .8, -w, y + hT * .55 + ang); mP.closePath();
    ctx.fillStyle = '#5a1620'; ctx.fill(mP); ctx.save(); ctx.clip(mP); if (tongue) { ctx.fillStyle = '#d8626a'; ctx.beginPath(); ctx.ellipse(0, y - hB, w * .62, hB * .62, 0, 0, TAU); ctx.fill(); } if (teeth) { ctx.fillStyle = '#fffdf8'; ctx.fillRect(-w, y + hT - teeth, w * 2, teeth * 1.4); if (teeth > .014) ctx.fillRect(-w, y - hB, w * 2, teeth * .7); } ctx.restore(); ctx.stroke(mP);
  };
  if (v && v !== '-') {
    const b = E.m === 'shout' || E.m === 'teeth' ? 1.45 : E.m === 'wavy' || E.m === 'frown' ? .85 : 1, a = (.55 + J * .75) * b, an = E.m === 'smirk' || E.m === 'smile' || E.m === 'grin' ? .012 : E.m === 'frown' || E.m === 'wavy' ? -.008 : 0;
    if (v === 'a') hole(W * .92 * Math.sqrt(b), .022, .052 * a, .011, 1, an); else if (v === 'i') hole(W * 1.02 * Math.sqrt(b), .014, .017 * a, .012, 0, an);
    else if (v === 'u') hole(W * .38, .016, .020 * a, 0, 0); else if (v === 'e') hole(W * .95 * Math.sqrt(b), .017, .032 * a, .011, 1, an); else if (v === 'o') hole(W * .56, .024, .042 * a, 0, 1); else { ctx.beginPath(); ctx.moveTo(-W * .55, y + .003); ctx.quadraticCurveTo(0, y - .006, W * .55, y + .003); ctx.stroke(); }
    return;
  }
  if (m === 'shout') return hole(W * 1.45, .040, .092, .018, 1, .012);
  if (m === 'o') return hole(W * .5, .02, .034, 0, 0);
  if (m === 'open') return hole(W * .7, .012, .022, .006, 0, -.004);
  if (m === 'grin') return hole(W * 1.25, .012, .040, .013, 1, .020);
  if (m === 'teeth') { const w = W * 1.12; ctx.beginPath(); ctx.moveTo(-w, y - .012); ctx.quadraticCurveTo(0, y + .034, w, y - .012); ctx.quadraticCurveTo(w * .9, y - .036, 0, y - .022); ctx.quadraticCurveTo(-w * .9, y - .036, -w, y - .012); ctx.fillStyle = '#fffdf8'; ctx.fill(); ctx.stroke(); ctx.lineWidth = .0035; for (let i = -2; i < 3; i++) { ctx.beginPath(); ctx.moveTo(i * w * .32, y + .012 - Math.abs(i) * .006); ctx.lineTo(i * w * .32, y - .024); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-w * .95, y - .017); ctx.quadraticCurveTo(0, y + .002, w * .95, y - .017); ctx.stroke(); return; }
  ctx.beginPath();
  if (m === 'smile') { ctx.moveTo(-W * .85, y + .012); ctx.quadraticCurveTo(0, y - .020, W * .85, y + .012); }
  else if (m === 'smirk') { ctx.moveTo(-W * .8, y - .002); ctx.quadraticCurveTo(W * .3, y - .016, W * 1.0, y + .022); }
  else if (m === 'frown') { ctx.moveTo(-W * .7, y - .010); ctx.quadraticCurveTo(0, y + .014, W * .7, y - .010); }
  else if (m === 'wavy') { ctx.moveTo(-W * .8, y); for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(-W * .8 + W * .4 * (i + .5), y + (i % 2 ? -.017 : .017), -W * .8 + W * .4 * (i + 1), y); }
  else { ctx.moveTo(-W * .62, y); ctx.quadraticCurveTo(0, y - .005, W * .62, y); }
  ctx.stroke();
}
