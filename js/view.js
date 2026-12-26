// Renderer, post-processing, adaptive quality and the anime cut-in strip.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
const V = () => new THREE.Vector3();
export class View {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .88; r.info.autoReset = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(70, 1, .06, 220); this.scene.add(this.cam); this.level = 1; this.mobile = matchMedia('(pointer:coarse)').matches; this.auto = true; this.ft = []; this.resize(); addEventListener('resize', () => this.resize());
    // cut-in strip
    this.cutCam = new THREE.PerspectiveCamera(24, 3, .1, 30); this.cutCam.layers.set(2); this.cutScene = new THREE.Scene(); this.cutO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.cu = { t: { value: null }, k: { value: 0 }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, time: { value: 0 }, asp: { value: 1 }, y: { value: .42 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.cu, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float k, time, asp, y; uniform vec3 c1, c2;
      float h(float n){ return fract(sin(n * 91.7) * 4375.5); }
      void main(){ float s = v.x * .10, d = v.y - y - s, H = .30 * smoothstep(0., 1., k); float e = abs(d) - H; if (e > .022) discard; if (e > 0.) { gl_FragColor = vec4(1., .98, .94, 1.); return; }
        vec2 q = vec2(v.x * .5 + .5, d / .60 + .5); float row = floor(q.y * 46.); float l = step(.62, h(row)) * step(fract(q.x * .6 + time * (1.4 + h(row + 3.) * 2.) + h(row + 7.)), .55 + .4 * h(row + 1.)); vec3 bg = mix(c1, c2, q.x * .8 + .1) * .9; bg = mix(bg, vec3(1.), l * .42); vec4 p = texture2D(t, q); gl_FragColor = vec4(mix(bg, p.rgb / max(p.a, .001), p.a), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; this.cutScene.add(q); this.cut = null;
  }
  setQuality(q) { this.auto = q === 'auto'; this.level = this.auto ? (this.mobile ? 1 : 2) : +q; this.apply(); }
  apply() {
    const l = this.level, sun = this.sun; this.comp?.dispose(); this.comp = null; if (this.gt) { this.gt.dispose(); this.gt = null; } if (sun) { const s = l >= 2 ? 2048 : l === 1 ? 1536 : 1024; if (sun.shadow.mapSize.x !== s) { sun.shadow.mapSize.set(s, s); sun.shadow.map?.dispose(); sun.shadow.map = null; } }
    this.resize(); if (l >= 2) { const w = this.w, h = this.h, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); const c = this.comp = new EffectComposer(this.r, rt); c.setPixelRatio(this.pr); c.setSize(w, h); c.addPass(new RenderPass(this.scene, this.cam)); if (l >= 3) { const g = this.gt = new GTAOPass(this.scene, this.cam, w, h); g.updateGtaoMaterial({ radius: .35, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12 }); g.blendIntensity = .8; c.addPass(g); } c.addPass(new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .12, .5, 1.05)); c.addPass(new OutputPass()); }
  }
  resize() { const w = this.w = innerWidth || 800, h = this.h = innerHeight || 450; const cap = [1, 1.35, 1.6, 2][this.level]; this.pr = Math.min(devicePixelRatio || 1, cap) * (this.level === 0 ? .85 : 1); this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.comp) { this.comp.setPixelRatio(this.pr); this.comp.setSize(w, h); } }
  /** drop one level when the frame rate stays low */
  measure(dt) { if (!this.auto || document.hidden) return; if (this.skipN > 0) { this.skipN--; return; } this.ft.push(dt); this.ftT = (this.ftT || 0) + dt; if (this.ft.length < 12 || this.ftT < 2.2) return; const a = this.ft.slice().sort((x, y) => x - y)[Math.floor(this.ft.length * .7)]; this.ft.length = 0; this.ftT = 0; if (a > 1 / 38 && this.level > 0) { this.level = Math.max(0, this.level - (a > 1 / 18 ? 2 : 1)); this.skipN = 6; this.apply(); this.onLevel?.(this.level); } }
  startCut(pl, c1, c2, dur = .8) { this.cut = { pl, t: 0, dur }; this.cu.c1.value.set(c1); this.cu.c2.value.set(c2); pl.av.root.traverse(o => o.layers.enable(2)); }
  endCut() { if (this.cut) { this.cut.pl.lookAt = null; this.cut.pl.av.root.traverse(o => o.layers.disable(2)); this.cut = null; } }
  render(dt) {
    const r = this.r; if (this.comp) this.comp.render(dt); else r.render(this.scene, this.cam); const c = this.cut; if (!c) return; c.t += dt; if (c.t > c.dur) return this.endCut();
    const k = Math.min(1, c.t / .10, (c.dur - c.t) / .12), a = this.w / this.h; const H = Math.round(Math.min(560, this.h * this.pr * .5)), W = Math.round(Math.min(1400, H * a / .30 * .5)); if (!this.crt || this.crt.width !== W || this.crt.height !== H) { this.crt?.dispose(); this.crt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); this.cu.t.value = this.crt.texture; }
    const b = c.pl.av.b.head, p = b.getWorldPosition(V()), f = V().set(Math.sin(c.pl.yaw), 0, Math.cos(c.pl.yaw)), s = V().set(f.z, 0, -f.x); p.y += .07; c.pl.av.setLod(false); const C = this.cutCam; C.aspect = W / H; C.fov = 20; C.updateProjectionMatrix(); C.position.copy(p).addScaledVector(f, 1.35 - c.t * .12).addScaledVector(s, .42); C.position.y -= .12; (c.pl.lookAt ||= V()).copy(C.position); C.lookAt(p.addScaledVector(s, -.18 + c.t * .06));
    const su = r.shadowMap.autoUpdate, col = new THREE.Color(); r.getClearColor(col); const al = r.getClearAlpha(); r.shadowMap.autoUpdate = false; const hide = c.pl.hidden; if (hide) c.pl.showHead(true); r.setRenderTarget(this.crt); r.setClearColor(0, 0); r.clear(); r.render(this.scene, C); r.setRenderTarget(null); r.setClearColor(col, al); r.shadowMap.autoUpdate = su; if (hide) c.pl.showHead(false);
    this.cu.k.value = Math.max(0, k); this.cu.time.value += dt; const ac = r.autoClear; r.autoClear = false; r.render(this.cutScene, this.cutO); r.autoClear = ac;
  }
}
