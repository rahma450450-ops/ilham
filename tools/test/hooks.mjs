import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url);
registerHooks({ resolve(s, c, n) { if (s === 'three') return n(new URL('vendor/three.module.min.js', root).href, c); if (s.startsWith('three/addons/')) return n(new URL('vendor/addons/' + s.slice(13), root).href, c); return n(s, c); } });
