// Gambar karakter, latar tier, dan kartu. Semua digambar dengan SVG, tanpa file gambar.
const OUT = '#1d1512';
const dark = (hex, k) => { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))).toString(16).padStart(2, '0')).join(''); };
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" ${x}/>`;
const PS = (d, f) => P(d, f) + `<path d="${d}" fill="url(#gs)"/>`;
const LN = (d, c, w = 2.5, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const limb = (d, w, c) => LN(d, OUT, w + 5) + LN(d, c, w) + LN(d, '#fff', w * .25, `opacity=".22" transform="translate(${-w * .2} 0)"`);
const star = (x, y, r, c, x2 = '') => { let p = ''; for (let i = 0; i < 10; i++) { const a = Math.PI * i / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; p += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return `<path d="${p}Z" fill="${c}" ${x2}/>`; };

const OPT = {
  badan: { ramping: 'Ramping', tegap: 'Tegap', raksasa: 'Raksasa' },
  rambut: { jabrik: 'Jabrik', pendek: 'Pendek', panjang: 'Panjang', bob: 'Bob', kuncir: 'Kuncir', mohawk: 'Mohawk', sanggul: 'Sanggul', kerudung: 'Kerudung', botak: 'Botak' },
  kepala: { kosong: 'Tanpa', topi: 'Topi', tanduk: 'Tanduk', mahkota: 'Mahkota', helm: 'Helm perang', tudung: 'Tudung' },
  muka: { kosong: 'Tanpa', topeng: 'Topeng mata', visor: 'Visor', oni: 'Topeng oni', kacamata: 'Kacamata', masker: 'Masker ninja' },
  baju: { kaos: 'Kaos', jaket: 'Jaket', heroik: 'Setelan hero', zirah: 'Zirah', gi: 'Baju silat', jubah: 'Jubah panjang', kosmik: 'Tubuh kosmik' },
  punggung: { kosong: 'Tanpa', kain: 'Kain hero', malaikat: 'Sayap malaikat', naga: 'Sayap naga', tentakel: 'Tentakel', roda: 'Roda dewa' },
  senjata: { kosong: 'Tanpa', katana: 'Katana', tongkat: 'Tongkat sihir', palu: 'Palu', sabit: 'Sabit', tombak: 'Tombak', perisai: 'Perisai' },
  aura: { kosong: 'Tanpa', api: 'Api', petir: 'Petir', bintang: 'Bintang', es: 'Es', retak: 'Retakan realitas' },
  lambang: { kosong: 'Tanpa', petir: 'Petir', bintang: 'Bintang', bulan: 'Bulan', mata: 'Mata' },
  emo: { netral: 'Tenang', senang: 'Percaya diri', marah: 'Garang', takut: 'Takut', sedih: 'Sedih', curiga: 'Dingin' }
};
const SKIN = ['#f6cfa8', '#dda273', '#a86a42', '#6d4128', '#7fc7d9', '#8ccf7e', '#d9dde8', '#3a3447'];
const COLS = ['#d6322f', '#ff7a2f', '#ffc93c', '#3f9b57', '#1f8f8a', '#2f6fd0', '#7a4bc2', '#e0588f', '#f4efe6', '#8a5a36', '#59636e', '#23242b'];

const TIER = {
  E: { nama: 'Penakut', harga: 5e3, c: '#8f988f', alam: 'Bumi', cetak: 10 },
  D: { nama: 'Berani', harga: 2e4, c: '#6fa84f', alam: 'Bumi', cetak: 10 },
  C: { nama: 'Kuat', harga: 6e4, c: '#3d8fd1', alam: 'Bumi', cetak: 10 },
  B: { nama: 'Manusia Super', harga: 15e4, c: '#12a594', alam: 'Bumi', cetak: 8 },
  A: { nama: 'Superhero Benua', harga: 4e5, c: '#f2762e', alam: 'Bumi', cetak: 6 },
  S: { nama: 'Penghancur Bulan', harga: 12e5, c: '#b9c8ee', alam: 'Kosmik', cetak: 4 },
  SS: { nama: 'Pemakan Bintang', harga: 35e5, c: '#e5324b', alam: 'Kosmik', cetak: 3 },
  X: { nama: 'Dewa', harga: 9e6, c: '#ffc93c', alam: 'Kosmik', cetak: 2 },
  XX: { nama: 'Realitas Eksklusif', harga: 25e6, c: '#ff8fd0', alam: 'Kosmik', cetak: 1 }
};
const TK = Object.keys(TIER);

function face(e, eye) {
  const brow = { netral: 'M97 78Q105 74 113 78M127 78Q135 74 143 78', senang: 'M96 76Q105 69 113 75M127 75Q135 69 144 76', marah: 'M96 73L114 82M144 73L126 82', takut: 'M97 80Q104 71 113 72M143 80Q136 71 127 72', sedih: 'M96 82Q104 75 113 74M144 82Q136 75 127 74', curiga: 'M97 80L114 80M127 74Q135 69 144 75', kaget: 'M97 70Q105 64 113 70M127 70Q135 64 143 70' }[e];
  const ry = { senang: 8, marah: 7, curiga: 5, takut: 10, sedih: 8, kaget: 11 }[e] || 8.5, ir = e === 'takut' || e === 'kaget' ? .55 : 1;
  const E = x => `<ellipse cx="${x}" cy="93" rx="7.6" ry="${ry}" fill="#fff"/><ellipse cx="${x}" cy="94" rx="${5.4 * ir}" ry="${Math.min(ry, 7.6) * ir}" fill="${eye}"/><ellipse cx="${x}" cy="95" rx="${2.7 * ir}" ry="${4 * ir}" fill="#120c0a"/><circle cx="${x + 2}" cy="90" r="2.1" fill="#fff"/>` + LN(`M${x - 8} ${94 - ry * .75}Q${x} ${91 - ry} ${x + 8} ${94 - ry * .75}`, OUT, 3.4);
  const mouth = { netral: LN('M114 112Q120 115 127 112', OUT), senang: P('M110 108Q120 112 131 108Q129 121 120 121Q112 121 110 108Z', '#9c2f33') + '<path d="M112 110Q120 113 129 110L128 113Q120 115 113 113Z" fill="#fff"/>', marah: P('M110 116Q120 107 131 116L129 119Q120 114 112 119Z', '#fff'), takut: LN('M109 114Q113 109 117 114T125 114T132 113', OUT), sedih: LN('M112 117Q120 109 129 117', OUT, 3), curiga: LN('M113 114L128 111', OUT, 3), kaget: `<ellipse cx="120" cy="114" rx="5" ry="7" fill="#7c2529" stroke="${OUT}" stroke-width="2.4"/>` }[e];
  const extra = { senang: '<ellipse cx="97" cy="105" rx="6" ry="3" fill="#ff6a5a" opacity=".4"/><ellipse cx="143" cy="105" rx="6" ry="3" fill="#ff6a5a" opacity=".4"/>', takut: '<path d="M152 70Q159 82 153 86Q146 84 152 70Z" fill="#a9e4f5" stroke="#1d1512" stroke-width="1.6"/>', sedih: '<path class="tear" d="M100 104Q105 113 100 116Q94 114 100 104Z" fill="#8fdcf5" stroke="#1d1512" stroke-width="1.4"/>', marah: '<ellipse cx="120" cy="100" rx="30" ry="14" fill="#e02d1f" opacity=".16"/>' }[e] || '';
  return `<g class="blink">${E(105)}${E(135)}</g>` + LN(brow, OUT, 3.6) + LN('M119 101L122 104', OUT, 1.8, 'opacity=".55"') + mouth + extra;
}

// L: pilihan kostum. e: emosi pengganti (dipakai NPC).
function chr(L, e = L.emo || 'netral') {
  const s = { ramping: .84, tegap: 1, raksasa: 1.26 }[L.badan] || 1, sw = 34 * s, wa = 21 * s, l = 120 - sw, r = 120 + sw, c1 = L.c1, c2 = L.c2, k = L.kulit, kos = L.baju === 'kosmik';
  const body = kos ? '#1c2347' : c1, aw = 13 * (.6 + s * .4), hx = r + 17, hy = 190;
  let o = '';
  // aura
  if (L.aura === 'api') o += `<g class="aura"><path d="M120 6Q138 44 172 38Q168 70 204 84Q186 112 216 150Q190 178 206 226Q180 250 176 306L64 306Q60 250 34 226Q50 178 24 150Q54 112 36 84Q72 70 68 38Q102 44 120 6Z" fill="#ff5a1f" opacity=".8"/><path d="M120 34Q132 64 158 66Q158 92 184 108Q170 136 190 166Q170 196 178 232Q164 258 160 306L80 306Q76 258 62 232Q70 196 50 166Q70 136 56 108Q82 92 82 66Q108 64 120 34Z" fill="#ffc93c" opacity=".85"/></g>`;
  if (L.aura === 'petir') o += `<g class="aura">${['M40 30L66 84L46 88L78 150L52 154L70 214', 'M204 24L178 78L198 84L168 146L192 152L174 220', 'M22 180L44 206L32 212L54 260', 'M218 176L196 206L210 212L188 258'].map(d => LN(d, '#5fd4ff', 9, 'opacity=".45"') + LN(d, '#f2fdff', 3.5)).join('')}</g>`;
  if (L.aura === 'bintang') o += `<g class="aura"><circle cx="120" cy="150" r="106" fill="#ffe9a0" opacity=".22"/>${[[34, 60, 11], [204, 74, 14], [22, 170, 8], [216, 188, 10], [60, 22, 8], [178, 20, 10], [44, 250, 12], [198, 262, 8]].map(q => star(...q, '#fff3b8')).join('')}</g>`;
  if (L.aura === 'es') o += `<g class="aura">${[[30, 210, 40], [58, 236, 54], [186, 236, 58], [212, 214, 42]].map(([x, y, h]) => `<path d="M${x - 13} 304L${x - 9} ${y}L${x} ${y - h}L${x + 9} ${y}L${x + 13} 304Z" fill="#a6e9f7" stroke="#fff" stroke-width="2" opacity=".88"/>`).join('')}</g>`;
  if (L.aura === 'retak') o += `<g class="aura">${[['M120 150L18 34L62 16Z', '#ff5fae'], ['M120 150L196 10L226 62Z', '#48e0d0'], ['M120 150L10 188L16 122Z', '#ffd84a'], ['M120 150L232 140L228 214Z', '#ff7a2f'], ['M120 150L40 296L88 306Z', '#5a8cff'], ['M120 150L168 306L212 284Z', '#f4f4f4']].map(([d, c]) => `<path d="${d}" fill="${c}" opacity=".72" stroke="#fff" stroke-width="1.6"/>`).join('')}</g>`;
  // punggung
  const w2 = d => P(d, c2) + `<g transform="translate(240 0) scale(-1 1)">${P(d, c2)}</g>`, mir = q => q + `<g transform="translate(240 0) scale(-1 1)">${q}</g>`;
  if (L.punggung === 'kain') o += PS(`M${l + 6} 138Q${l - 34} 220 ${l - 30} 288Q${l - 6} 276 104 290Q120 278 138 290Q${r + 8} 276 ${r + 32} 288Q${r + 34} 220 ${r - 6} 138Z`, c2);
  if (L.punggung === 'malaikat') o += mir(P('M108 152Q70 96 14 62Q10 96 26 118Q12 122 16 142Q28 156 40 158Q32 170 44 184Q76 196 108 178Z', '#fbf7ee') + LN('M26 118Q54 130 84 146M40 158Q62 160 86 162', '#b9b3a6', 2.2));
  if (L.punggung === 'naga') o += mir(PS('M108 150Q76 88 18 48Q24 82 8 108Q32 108 34 142Q54 132 62 170Q82 156 108 184Z', c2) + LN('M104 150Q70 100 22 56M96 154Q60 130 38 138M94 160Q76 154 64 164', dark(c2, .5), 2.6));
  if (L.punggung === 'tentakel') o += mir(['M112 170Q60 150 40 100Q30 66 52 60', 'M112 180Q50 190 24 160Q10 136 26 130', 'M112 190Q60 226 30 220Q8 214 14 238', 'M112 196Q80 250 52 262Q32 270 40 288'].map(d => limb(d, 9, c2)).join(''));
  if (L.punggung === 'roda') o += `<g class="spin" style="transform-origin:120px 110px"><circle cx="120" cy="110" r="80" fill="none" stroke="${OUT}" stroke-width="12"/><circle cx="120" cy="110" r="80" fill="none" stroke="#ffc93c" stroke-width="7"/>${[...Array(12)].map((_, i) => `<path d="M112 32L120 8L128 32Z" fill="#ffc93c" stroke="${OUT}" stroke-width="2.4" transform="rotate(${i * 30} 120 110)"/>`).join('')}</g>`;
  // rambut belakang
  const hc = L.rc;
  if (L.rambut === 'panjang') o += PS('M80 84Q74 42 120 40Q166 42 160 84L170 176Q150 188 142 156L98 156Q90 188 70 176Z', dark(hc, .82));
  if (L.rambut === 'bob') o += PS('M76 114Q68 40 120 38Q172 40 164 114Q154 122 146 116L94 116Q86 122 76 114Z', dark(hc, .82));
  if (L.rambut === 'kuncir') o += PS('M146 54Q196 46 198 96Q200 128 184 150Q182 116 168 98Q156 80 146 74Z', dark(hc, .82));
  // kaki
  const kaki = kos ? body : L.baju === 'heroik' ? c1 : L.baju === 'zirah' ? dark(c1, .7) : L.baju === 'gi' ? c1 : dark(c2, .62);
  if (L.baju !== 'jubah') {
    const a = `M${120 - wa} 200L119 200L113 286L${120 - wa - 5} 286Z`, b = `M${120 + wa} 200L121 200L127 286L${120 + wa + 5} 286Z`;
    o += PS(a, kaki) + PS(b, kaki);
    const bt = kos ? '#2d3a78' : L.baju === 'heroik' || L.baju === 'zirah' ? c2 : dark(c2, .4), top = L.baju === 'heroik' || L.baju === 'zirah' ? 258 : 280;
    o += PS(`M${120 - wa - 6} ${top}L115 ${top}L114 302L${120 - wa - 15} 302Q${120 - wa - 14} 292 ${120 - wa - 6} 288Z`, bt) + PS(`M${120 + wa + 6} ${top}L125 ${top}L126 302L${120 + wa + 15} 302Q${120 + wa + 14} 292 ${120 + wa + 6} 288Z`, bt);
  }
  // senjata di belakang lengan
  const W = {
    katana: P(`M${hx - 3} ${hy - 12}Q${hx - 6} 110 ${hx + 14} 56Q${hx + 14} 112 ${hx + 5} ${hy - 12}Z`, '#eef3f6') + LN(`M${hx} ${hy - 20}Q${hx} 120 ${hx + 10} 74`, '#9fb0bb', 1.6) + P(`M${hx - 11} ${hy - 13}L${hx + 13} ${hy - 13}L${hx + 13} ${hy - 7}L${hx - 11} ${hy - 7}Z`, '#ffc93c') + limb(`M${hx} ${hy - 4}L${hx - 2} ${hy + 22}`, 6, '#8f2430'),
    tongkat: limb(`M${hx} 82L${hx} 290`, 6, '#8a5a36') + `<circle cx="${hx}" cy="66" r="24" fill="${c2}" opacity=".3"/>` + P(`M${hx - 16} 84Q${hx - 22} 58 ${hx} 46Q${hx + 22} 58 ${hx + 16} 84Q${hx} 92 ${hx - 16} 84Z`, '#8a5a36') + `<circle cx="${hx}" cy="68" r="12" fill="${c2}" stroke="${OUT}" stroke-width="2.4"/><circle cx="${hx - 4}" cy="63" r="4" fill="#fff"/>`,
    palu: limb(`M${hx} 96L${hx} 262`, 7, '#8a5a36') + PS(`M${hx - 27} 62L${hx + 25} 62L${hx + 25} 104L${hx - 27} 104Z`, '#9aa7b1') + P(`M${hx - 27} 76L${hx + 25} 76L${hx + 25} 89L${hx - 27} 89Z`, c2),
    sabit: limb(`M${hx} 60L${hx} 288`, 6, '#4b3527') + PS(`M${hx + 8} 56Q${hx - 40} 30 ${hx - 78} 80Q${hx - 36} 62 ${hx + 8} 76Z`, '#e4ebef'),
    tombak: limb(`M${hx} 70L${hx} 292`, 6, '#8a5a36') + PS(`M${hx} 18L${hx + 13} 58L${hx} 76L${hx - 13} 58Z`, '#eef3f6') + P(`M${hx - 12} 76L${hx + 12} 76L${hx + 7} 92L${hx - 7} 92Z`, c2)
  }[L.senjata];
  if (W) o += W;
  // lengan
  const sl = kos ? body : L.baju === 'kaos' ? k : body, tg = L.baju === 'heroik' || L.baju === 'zirah' ? c2 : kos ? '#3d4fa0' : k;
  const la = `M${l + 5} 147L${l - 9} 176L${l - 5} 200`, ra = `M${r - 5} 147L${r + 9} 172L${hx} ${hy}`;
  o += limb(la, aw, sl) + limb(ra, aw, sl);
  if (L.baju === 'kaos') o += limb(`M${l + 5} 147L${l - 2} 161`, aw + 3, c1) + limb(`M${r - 5} 147L${r + 2} 161`, aw + 3, c1);
  if (L.baju === 'zirah' || L.baju === 'heroik') o += limb(`M${l - 8} 182L${l - 5} 198`, aw + 1, c2) + limb(`M${r + 12} 179L${hx} ${hy - 2}`, aw + 1, c2);
  o += `<circle cx="${l - 5}" cy="204" r="${8.5 * (.7 + s * .3)}" fill="${tg}" stroke="${OUT}" stroke-width="2.6"/><circle cx="${hx}" cy="${hy + 2}" r="${8.5 * (.7 + s * .3)}" fill="${tg}" stroke="${OUT}" stroke-width="2.6"/>`;
  // badan
  o += P('M110 114L130 114L131 138L109 138Z', dark(k, .84));
  const T = `M${l} 146Q${l + 3} 133 107 131L133 131Q${r - 3} 133 ${r} 146L${120 + wa + 1} 206L${120 - wa - 1} 206Z`;
  if (L.baju === 'jubah') {
    const J = `M${l} 146Q${l + 3} 133 107 131L133 131Q${r - 3} 133 ${r} 146L${120 + wa} 194L${r + 14} 300Q120 312 ${l - 14} 300L${120 - wa} 194Z`;
    o += PS(J, c1) + P(`M112 131L128 131L134 304L106 304Z`, c2) + P(`M${120 - wa - 2} 190L${120 + wa + 2} 190L${120 + wa + 3} 202L${120 - wa - 3} 202Z`, dark(c2, .6)) + LN(`M${l + 4} 280L98 214M${r - 4} 280L142 214`, dark(c1, .6), 2.4);
  } else o += PS(T, body);
  if (L.baju === 'kaos') o += P('M106 131Q120 146 134 131L130 131Q120 139 110 131Z', dark(c1, .7));
  if (L.baju === 'jaket') o += P(`M108 131L132 131L132 205L108 205Z`, '#f4efe6') + LN(`M108 132L108 205M132 132L132 205`, OUT) + P(`M107 131L96 137L108 164ZM133 131L144 137L132 164Z`, c2) + LN(`M${120 - wa + 3} 186L104 184M${120 + wa - 3} 186L136 184`, dark(c1, .55));
  if (L.baju === 'heroik') o += P(`M${l + 3} 140L120 176L${r - 3} 140L133 131L120 146L107 131Z`, c2) + P(`M${120 - wa - 2} 198L${120 + wa + 2} 198L${120 + wa} 212L124 226L116 226L${120 - wa} 212Z`, c2) + P('M111 198L129 198L129 209L111 209Z', '#ffc93c') + LN(`M${120 - wa + 5} 188Q120 180 ${120 + wa - 5} 188`, dark(c1, .65), 2);
  if (L.baju === 'zirah') o += PS(`M${l + 8} 144Q120 134 ${r - 8} 144L${120 + wa - 2} 176Q120 188 ${120 - wa + 2} 176Z`, dark(c1, 1.25)) + LN(`M120 140L120 182M${120 - wa} 192L${120 + wa} 192`, dark(c1, .5)) + PS(`M${l + 12} 134Q${l - 18} 128 ${l - 15} 160Q${l} 164 ${l + 14} 152Z`, c2) + PS(`M${r - 12} 134Q${r + 18} 128 ${r + 15} 160Q${r} 164 ${r - 14} 152Z`, c2) + P(`M${120 - wa - 3} 200L${120 + wa + 3} 200L${120 + wa + 8} 226L122 216L118 216L${120 - wa - 8} 226Z`, c2);
  if (L.baju === 'gi') o += P(`M107 131L133 131L126 158L120 164Z`, k) + LN('M107 131L132 184M133 131L118 162', dark(c1, .55), 4) + P(`M${120 - wa - 2} 188L${120 + wa + 2} 188L${120 + wa + 2} 199L${120 - wa - 2} 199Z`, c2) + P('M114 194L124 194L132 222L124 224L119 206L112 226L105 222Z', c2);
  if (kos) o += [[104, 150, 4], [134, 158, 5], [114, 178, 3], [130, 192, 3], [108, 226, 4], [134, 246, 4], [106, 262, 3], [l - 2, 168, 3]].map(q => star(...q, '#ffe9a0')).join('') + `<circle cx="120" cy="164" r="15" fill="${c2}" opacity=".55"/><circle cx="120" cy="164" r="7" fill="#fff"/>`;
  const ly = L.baju === 'jubah' ? 168 : 160;
  if (!kos && L.lambang && L.lambang !== 'kosong') o += `<circle cx="120" cy="${ly}" r="13" fill="#fff6dc" stroke="${OUT}" stroke-width="2.4"/>` + { petir: `<path d="M124 ${ly - 10}L112 ${ly + 2}L119 ${ly + 2}L115 ${ly + 10}L128 ${ly - 3}L121 ${ly - 3}Z" fill="#e8742a"/>`, bintang: star(120, ly, 10, '#e8742a'), bulan: `<path d="M124 ${ly - 9}A9.500 9.500 0 1 0 127 ${ly + 6}A8 8 0 0 1 124 ${ly - 9}Z" fill="#2f6fd0"/>`, mata: `<path d="M110 ${ly}Q120 ${ly - 10} 130 ${ly}Q120 ${ly + 10} 110 ${ly}Z" fill="#d6322f"/><circle cx="120" cy="${ly}" r="3.500" fill="#111"/>` }[L.lambang];
  if (L.punggung === 'kain') o += LN(`M${l + 8} 138Q120 150 ${r - 8} 138`, OUT, 9) + LN(`M${l + 8} 138Q120 150 ${r - 8} 138`, c2, 5);
  if (L.senjata === 'perisai') o += PS(`M${hx - 28} 164Q${hx} 152 ${hx + 28} 164Q${hx + 30} 208 ${hx} 236Q${hx - 30} 208 ${hx - 28} 164Z`, c2) + star(hx, 194, 15, '#fff6dc', `stroke="${OUT}" stroke-width="2"`);
  // kepala
  o += '<g class="head">';
  if (L.rambut !== 'kerudung') o += P('M87 86Q77 84 80 97Q83 107 90 103ZM153 86Q163 84 160 97Q157 107 150 103Z', dark(k, .9));
  o += PS('M86 84Q86 48 120 48Q154 48 154 84Q154 109 135 121Q120 130 105 121Q86 109 86 84Z', k);
  o += face(e, L.mata || (kos ? '#5fd4ff' : '#6b3e1e'));
  if (L.muka === 'topeng') o += `<path fill-rule="evenodd" d="M86 82Q104 76 120 86Q136 76 154 82Q154 104 138 106Q126 106 120 98Q114 106 102 106Q86 104 86 82ZM96 93A9 8.500 0 1 0 114 93A9 8.500 0 1 0 96 93ZM126 93A9 8.500 0 1 0 144 93A9 8.500 0 1 0 126 93Z" fill="${c2}" stroke="${OUT}" stroke-width="2.4"/>`;
  if (L.muka === 'visor') o += P('M82 84Q120 74 158 84L154 102Q120 110 86 102Z', '#1d2c3a') + LN('M90 91Q120 84 150 91', '#48e0d0', 5) + LN('M94 90Q106 87 114 87', '#fff', 2);
  if (L.muka === 'oni') o += PS('M88 98Q120 90 152 98Q152 116 134 126Q120 133 106 126Q88 116 88 98Z', c2) + P('M104 110L136 110L133 120L107 120Z', '#2a1111') + '<path d="M106 110L110 120L114 110ZM126 110L130 120L134 110Z" fill="#fff"/>';
  if (L.muka === 'kacamata') o += `<circle cx="105" cy="93" r="12" fill="#cfeef5" fill-opacity=".28" stroke="${OUT}" stroke-width="3"/><circle cx="135" cy="93" r="12" fill="#cfeef5" fill-opacity=".28" stroke="${OUT}" stroke-width="3"/>` + LN('M117 92L123 92', OUT, 3);
  if (L.muka === 'masker') o += PS('M86 98Q120 106 154 98Q152 113 135 123Q120 131 105 123Q88 113 86 98Z', c2);
  const pony = 'M82 90Q76 42 120 40Q164 42 158 90L150 74Q140 64 133 78Q120 58 107 80Q99 66 90 76Z', shine = LN('M98 56Q110 49 124 50', '#fff', 4, 'opacity=".3"');
  const H = {
    jabrik: PS('M82 90L74 62L87 64L82 38L102 47L112 22L125 43L146 26L147 47L167 43L157 64L168 72L157 90L151 72L141 82L134 66L122 82L113 66L102 81L94 70Z', hc) + shine,
    pendek: PS('M83 84Q78 42 120 40Q162 42 157 84L151 70Q138 72 126 62Q108 74 90 70Z', hc) + shine,
    panjang: PS(pony, hc) + shine, bob: PS(pony, hc) + shine,
    kuncir: PS('M83 86Q78 42 120 40Q162 42 157 86L150 70Q124 74 112 58Q104 74 90 74Z', hc) + shine,
    mohawk: PS('M108 62Q96 30 112 8Q124 2 134 12Q148 34 132 62Q120 54 108 62Z', hc),
    sanggul: `<circle cx="120" cy="32" r="16" fill="${hc}" stroke="${OUT}" stroke-width="2.6"/>` + PS('M83 88Q78 42 120 40Q162 42 157 88Q152 66 120 58Q88 66 83 88Z', hc) + shine,
    kerudung: `<path fill-rule="evenodd" d="M74 92Q70 36 120 34Q170 36 166 92Q170 130 ${r - 2} 150Q144 168 120 172Q96 168 ${l + 2} 150Q70 130 74 92ZM90 88Q92 116 106 121Q120 129 134 121Q148 116 150 88Q148 60 120 58Q92 60 90 88Z" fill="${hc}" stroke="${OUT}" stroke-width="2.6"/>` + LN('M92 128Q118 146 152 126M100 146Q124 156 146 142', dark(hc, .65), 2.4),
    botak: LN('M100 60Q108 53 118 53', '#fff', 5, 'opacity=".5"')
  };
  if (L.kepala !== 'helm' && L.kepala !== 'tudung') o += H[L.rambut] || '';
  if (L.kepala === 'topi') o += PS('M82 66Q82 30 120 30Q158 30 158 66Z', c1) + PS('M80 64Q120 54 160 64L184 74Q150 78 120 72Q96 70 80 72Z', c2);
  if (L.kepala === 'tanduk') o += mir(PS('M92 54Q66 44 62 10Q84 28 108 44Z', '#efe3cf') + LN('M74 34L84 30M82 44L94 38', '#a08a6a', 2));
  if (L.kepala === 'mahkota') o += PS('M86 56L80 18L101 36L120 10L139 36L160 18L154 56Q120 46 86 56Z', '#ffc93c') + `<circle cx="120" cy="38" r="5.500" fill="#d6322f" stroke="${OUT}" stroke-width="2"/><circle cx="98" cy="43" r="3.500" fill="#2f6fd0"/><circle cx="142" cy="43" r="3.500" fill="#2f6fd0"/>`;
  if (L.kepala === 'helm') o += PS('M80 100Q74 36 120 34Q166 36 160 100L150 114L148 82Q134 74 124 80L120 92L116 80Q106 74 92 82L90 114Z', c1) + PS('M114 38Q110 8 142 4Q170 6 178 40Q152 20 126 38Z', c2) + LN('M120 40L120 78', dark(c1, .55));
  if (L.kepala === 'tudung') o += `<path fill-rule="evenodd" d="M70 108Q62 26 120 22Q178 26 170 108Q160 134 120 138Q80 134 70 108ZM88 84Q90 112 106 121Q120 129 134 121Q150 112 152 84Q146 56 120 54Q94 56 88 84Z" fill="${c1}" stroke="${OUT}" stroke-width="2.6"/><path d="M88 84Q94 56 120 54Q146 56 152 84Q144 70 120 68Q96 70 88 84Z" fill="#000" opacity=".45"/>`;
  return o + '</g>';
}

const BG = {
  E: '<rect width="240" height="320" fill="#6d7a78"/><path d="M0 0H70V320H0ZM176 0H240V320H176Z" fill="#4c5654"/><path d="M14 40H40V70H14ZM196 60H222V92H196Z" fill="#8fa09c"/><path d="M0 270H240V320H0Z" fill="#3b4442"/>' + [...Array(16)].map((_, i) => `<path d="M${(i * 47) % 240} ${(i * 71) % 290}l-7 24" stroke="#c3d2cf" stroke-width="1.800" opacity=".6"/>`).join(''),
  D: '<rect width="240" height="320" fill="#a8d8e8"/><circle cx="190" cy="60" r="28" fill="#fff0b0"/><path d="M0 210Q60 160 120 200T240 180V320H0Z" fill="#7dbb63"/><path d="M16 214V176L42 154L68 176V214Z" fill="#f3d9b0"/><path d="M10 178L42 150L74 178Z" fill="#c9553c"/><path d="M0 262Q120 230 240 262V320H0Z" fill="#4e8f45"/>',
  C: '<rect width="240" height="320" fill="#6fb7e6"/><path d="M-20 250L70 70L130 190L180 100L270 250Z" fill="#3a6da0"/><path d="M70 70L48 116L68 106L84 120L93 116ZM180 100L160 138L178 130L198 136Z" fill="#fff"/><path d="M0 240L240 224V320H0Z" fill="#2a4d73"/>',
  B: '<rect width="240" height="320" fill="#0f7f78"/><circle cx="120" cy="120" r="84" fill="#8fe3c8"/><path d="M0 170H30V130H58V190H76V90H104V200H150V110H178V160H196V80H222V180H240V320H0Z" fill="#0a4a4a"/>' + [[82, 104], [92, 124], [84, 148], [158, 124], [166, 146], [202, 98], [210, 122], [36, 146], [46, 166]].map(([x, y]) => `<path d="M${x} ${y}h7v9h-7z" fill="#ffe08a"/>`).join('') + '<path d="M0 268H240V320H0Z" fill="#073636"/>',
  A: '<rect width="240" height="320" fill="#ff9a4a"/>' + [...Array(12)].map((_, i) => `<path d="M120 210L104 -120L136 -120Z" fill="#ffc37a" opacity=".7" transform="rotate(${i * 30} 120 210)"/>`).join('') + '<circle cx="120" cy="400" r="190" fill="#1f78b8" stroke="#bfe9ff" stroke-width="6"/><path d="M40 256Q80 232 112 246Q124 270 92 288Q50 290 40 256ZM146 238Q196 236 218 274Q196 300 160 282Q138 262 146 238Z" fill="#57b06a"/>',
  S: '<rect width="240" height="320" fill="#232c4e"/>' + [...Array(26)].map((_, i) => `<circle cx="${(i * 83) % 240}" cy="${(i * 59) % 320}" r="${1 + i % 3 * .6}" fill="#fff"/>`).join('') + '<path d="M36 126A84 84 0 0 1 128 24L112 74L134 106L104 134L116 176L92 194A84 84 0 0 1 36 126Z" fill="#e3e8f6"/><path d="M150 28A84 84 0 0 1 206 130L174 122L156 94L166 64ZM128 192L154 150L190 156A84 84 0 0 1 128 192Z" fill="#c5cee6"/><circle cx="70" cy="90" r="12" fill="#b3bdd8"/><circle cx="76" cy="140" r="8" fill="#b3bdd8"/><path d="M196 190l12-8l8 12l-12 8zM18 204l14-4l2 14l-12 4zM214 40l10 4l-6 10z" fill="#c5cee6"/>',
  SS: '<rect width="240" height="320" fill="#3a0713"/><ellipse cx="120" cy="120" rx="150" ry="46" fill="#ff5a2a" transform="rotate(-18 120 120)"/><ellipse cx="120" cy="120" rx="124" ry="32" fill="#ffd06a" transform="rotate(-18 120 120)"/><circle cx="120" cy="116" r="62" fill="#0b0205"/><circle cx="120" cy="116" r="62" fill="none" stroke="#ffb14a" stroke-width="5"/><path d="M226 24Q196 60 172 88" stroke="#fff1c0" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="222" cy="26" r="15" fill="#fff1c0"/>',
  X: '<rect width="240" height="320" fill="#ffb72e"/>' + [...Array(14)].map((_, i) => `<path d="M120 110L106 -160L134 -160Z" fill="#ffe9a0" opacity=".85" transform="rotate(${i * 25.7} 120 110)"/>`).join('') + '<circle cx="120" cy="110" r="72" fill="#fff6d2"/><path d="M10 130H36V320H10ZM204 130H230V320H204Z" fill="#fff4dc"/><path d="M2 116H44V132H2ZM196 116H238V132H196Z" fill="#e8c98a"/><path d="M0 286Q20 256 52 272Q76 246 108 270Q140 246 168 270Q200 250 240 280V320H0Z" fill="#fff"/>',
  XX: '<rect width="240" height="320" fill="#101014"/>' + [['M0 0H92L60 120Z', '#ff5fae'], ['M92 0H190L120 130L60 120Z', '#ffd84a'], ['M190 0H240V96L120 130Z', '#48e0d0'], ['M240 96V214L150 190L120 130Z', '#5a8cff'], ['M0 0L60 120L0 190Z', '#ff7a2f'], ['M0 190L60 120L120 130L92 220L0 290Z', '#2fbf7a'], ['M92 220L120 130L150 190L170 320H60Z', '#f4f1ff'], ['M150 190L240 214V320H170Z', '#e5324b'], ['M0 290L92 220L60 320H0Z', '#7a4bc2']].map(([d, c]) => `<path d="${d}" fill="${c}" stroke="#fff" stroke-width="3"/>`).join('') + '<circle cx="120" cy="140" r="70" fill="#fff" opacity=".55"/>'
};
const svg = (inner, cls = '', label = '') => `<svg class="${cls}" viewBox="${cls === 'zoom' ? '40 0 160 170' : '0 0 240 320'}" ${cls === 'kart' ? 'preserveAspectRatio="xMidYMid slice"' : ''} ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;

// kekuatan dari kostum rakitan (0-10)
const STAT = {
  s: { senjata: { kosong: 2, katana: 8, tongkat: 7, palu: 9, sabit: 8, tombak: 7, perisai: 3 }, aura: { kosong: 0, api: 2, petir: 1, retak: 2 } },
  t: { baju: { kaos: 2, jaket: 3, gi: 4, heroik: 6, jubah: 4, zirah: 8, kosmik: 7 }, badan: { ramping: 0, tegap: 1, raksasa: 2 }, senjata: { perisai: 2 }, aura: { es: 1 } },
  c: { punggung: { kosong: 3, kain: 5, malaikat: 7, naga: 6, tentakel: 4, roda: 6 }, badan: { ramping: 2, tegap: 1, raksasa: 0 }, aura: { petir: 2, bintang: 1 } }
};
const stat = L => Object.fromEntries(Object.entries(STAT).map(([k, m]) => [k, Math.min(10, Object.entries(m).reduce((a, [p, v]) => a + (v[L[p]] || 0), 0))]));
