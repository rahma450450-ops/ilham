// Default squads, opponents and saved custom team.
const S = ['#fff1e8', '#fbdcc6', '#f0c4a6', '#dba585', '#b9805f']; export const SKINS = S;
export const HAIRS = ['', '#2a1d18', '#5a3424', '#8c5a2e', '#d9a94e', '#e9e2d2', '#c23a2b', '#e87aa0', '#6d58c6', '#2f6fc4', '#2f9d8a', '#7fb24a'];
export const CHARS = [['shibu', 'Shibu', 0], ['shino', 'Shino', 0], ['vicky', 'Vicky', 0], ['vivi', 'Vivi', 0], ['neko', 'Neko', 0], ['rubi', 'Rubi', 0], ['raka', 'Raka', 1], ['fumi', 'Fumi', 1], ['vito', 'Vito', 1], ['bima', 'Bima', 1]];
export const POSN = { S: 'Setter', OH: 'Outside', MB: 'Middle', OPP: 'Opposite', L: 'Libero' };
const R = rows => rows.map(([name, num, pos, char, hair, skin, height, serve, atk, def], id) => ({ id, name, num, pos, char, hair, skin: S[skin], height, serve, atk, def }));
export const MY = {
  name: 'Garuda Muda', c1: '#e4422b', c2: '#14263f', c3: '#ffd34d', pattern: 2, user: 1, roster: R([
    ['Sasa', 7, 'S', 'shino', '#3a2a5c', 1, 1.68, 1, .4, .6], ['Raka', 10, 'OH', 'raka', '#2a1d18', 2, 1.78, 3, .8, .6], ['Vivi', 3, 'OH', 'vivi', '#e87aa0', 0, 1.70, 2, .7, .6],
    ['Bima', 15, 'MB', 'bima', '#5a3424', 3, 1.90, 0, .7, .3], ['Vito', 12, 'MB', 'vito', '#e9e2d2', 1, 1.86, 1, .6, .4], ['Rubi', 9, 'OPP', 'rubi', '#c23a2b', 1, 1.74, 4, .9, .3], ['Neko', 1, 'L', 'neko', '#8c5a2e', 1, 1.56, 0, .1, 1]])
};
export const OPP = {
  pasar: { name: 'Anak Pasar Pagi', c1: '#3f9b57', c2: '#f3ead2', c3: '#d8432e', shorts: '#2b2f36', pattern: 1, roster: R([['Ucup', 8, 'S', 'fumi', '#2a1d18', 3, 1.66, 0, .3, .4], ['Tono', 5, 'OH', 'vito', '#2a1d18', 3, 1.76, 0, .5, .4], ['Siska', 2, 'OH', 'vicky', '#5a3424', 2, 1.66, 1, .5, .4], ['Gembul', 20, 'MB', 'bima', '#2a1d18', 3, 1.82, 0, .6, .2], ['Jaka', 14, 'MB', 'raka', '#5a3424', 2, 1.80, 1, .4, .3], ['Mpok Yem', 11, 'OPP', 'shibu', '#2a1d18', 2, 1.68, 0, .6, .4], ['Tuyul', 6, 'L', 'fumi', '#d9a94e', 2, 1.54, 0, .1, .7]]) },
  elang: { name: 'Elang Pesisir', c1: '#1d8fc4', c2: '#0e2f4e', c3: '#f6f2e6', pattern: 3, roster: R([['Laut', 4, 'S', 'fumi', '#2f6fc4', 3, 1.76, 1, .4, .6], ['Karang', 13, 'OH', 'raka', '#d9a94e', 3, 1.84, 3, .8, .5], ['Ombak', 7, 'OH', 'vito', '#2f9d8a', 2, 1.82, 2, .7, .6], ['Camar', 9, 'MB', 'shibu', '#e9e2d2', 2, 1.82, 1, .6, .4], ['Paus', 18, 'MB', 'bima', '#2f6fc4', 3, 1.92, 0, .7, .3], ['Mutiara', 1, 'OPP', 'vicky', '#6d58c6', 1, 1.76, 2, .8, .4], ['Rena', 3, 'L', 'shino', '#2f9d8a', 2, 1.60, 0, .1, .9]]) },
  baja: { name: 'Baja Utara', c1: '#2b2f38', c2: '#e88a1c', c3: '#c9ced6', pattern: 4, roster: R([['Kawat', 2, 'S', 'vito', '#8c5a2e', 1, 1.80, 2, .4, .6], ['Godam', 10, 'OH', 'bima', '#c23a2b', 2, 1.90, 3, .9, .5], ['Bara', 17, 'OH', 'rubi', '#e87aa0', 1, 1.80, 3, .8, .5], ['Menara', 21, 'MB', 'raka', '#e9e2d2', 1, 1.98, 0, .8, .3], ['Beton', 16, 'MB', 'bima', '#2a1d18', 3, 1.96, 0, .7, .3], ['Las', 6, 'OPP', 'fumi', '#c23a2b', 2, 1.86, 4, .9, .4], ['Mur', 5, 'L', 'vivi', '#7fb24a', 1, 1.58, 0, .1, .95]]) },
  raja: { name: 'Raja Langit', c1: '#f2efe6', c2: '#3b2a78', c3: '#d6a532', pattern: 6, roster: R([['Nara', 8, 'S', 'shibu', '#6d58c6', 0, 1.80, 2, .6, .7], ['Arka', 1, 'OH', 'fumi', '#e9e2d2', 1, 1.90, 4, 1, .7], ['Selene', 11, 'OH', 'vicky', '#d9a94e', 0, 1.82, 3, .9, .7], ['Titan', 19, 'MB', 'bima', '#6d58c6', 2, 2.00, 0, .8, .4], ['Orion', 14, 'MB', 'vito', '#2f6fc4', 1, 1.97, 3, .8, .4], ['Vega', 7, 'OPP', 'rubi', '#6d58c6', 0, 1.84, 3, 1, .5], ['Komet', 4, 'L', 'neko', '#e9e2d2', 0, 1.60, 0, .1, 1]]) }
};
const KEY = 'skyball.v1'; export const clone = o => JSON.parse(JSON.stringify(o));
export const save = { team: null, story: 0, set: { quality: 'auto', assist: 1, cine: 2, vol: .9, mus: .5, sens: 1, diff: 1, view: 1, pDragon: 1, pHammer: 1, pFist: 1 }, stat: { win: 0, lose: 0, sky: 0 }, seen: 0, nick: '', xp: 0 };
/** the player's own level, 1 to 10 */
export const level = () => Math.min(10, 1 + Math.floor(Math.sqrt((save.xp || 0) / 60)));
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { Object.assign(save.set, d.set); Object.assign(save.stat, d.stat); save.team = d.team; save.story = d.story | 0; save.seen = d.seen; save.xp = Math.max(0, +d.xp || 0); save.nick = typeof d.nick === 'string' ? d.nick : ''; } } catch { }
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } }
export const myTeam = () => save.team || (save.team = clone(MY));
export const liberoKit = t => { const same = t.c1.toLowerCase() === t.c2.toLowerCase(); return { ...t, c1: same ? t.c3 : t.c2, c2: t.c1, shorts: t.shorts || t.c2, pattern: t.pattern === 0 ? 1 : t.pattern, ink: null }; };
