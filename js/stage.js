// Panggung: renderer, cahaya, langit, dan efek akhir (bloom, fokus lensa, warna, radial blur, impact frame).
import * as THREE from 'three';
import { U } from './toon.js';
import { MOOD } from './mood.js';
import { sky } from './env.js';
import { lerp } from './geo.js';
const FS = 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}', C = c => new THREE.Color(c);
export class Stage {
  constructor(canvas, { shadow = 2048, samples = 4 } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = shadow > 0; r.shadowMap.type = THREE.PCFSoftShadowMap; r.autoClear = false; r.info.autoReset = false; this.samples = samples;
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(35, 16 / 9, .08, 220); s.add(this.cam); s.fog = new THREE.Fog(0xffffff, 20, 90); this.sky = sky(); s.add(this.sky);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5); this.sun.castShadow = true; const sh = this.sun.shadow; sh.mapSize.set(shadow || 512, shadow || 512); Object.assign(sh.camera, { left: -8, right: 8, top: 8, bottom: -8, near: .5, far: 42 }); sh.bias = -.0006; sh.normalBias = .035; sh.radius = 3; s.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.5); s.add(this.hemi); this.pl = [0, 1].map(() => { const p = new THREE.PointLight(0xffffff, 0, 11, 1.6); s.add(p); return p; });
    const q = new THREE.PlaneGeometry(2, 2); this.qs = new THREE.Scene(); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.qm = new THREE.Mesh(q); this.qm.frustumCulled = false; this.qs.add(this.qm); const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
    this.mDown = mk('varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){vec3 c=vec3(0.); for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2)c+=min(texture2D(t,v+vec2(i,j)*px).rgb,vec3(6.)); gl_FragColor=vec4(c*.25,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mBlur = mk('varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){vec3 c=texture2D(t,v).rgb*.1964; c+=(texture2D(t,v+px*1.411).rgb+texture2D(t,v-px*1.411).rgb)*.2969; c+=(texture2D(t,v+px*3.294).rgb+texture2D(t,v-px*3.294).rgb)*.0945; c+=(texture2D(t,v+px*5.176).rgb+texture2D(t,v-px*5.176).rgb)*.0104; gl_FragColor=vec4(c,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.P = { t: { value: null }, a: { value: null }, b: { value: null }, d: { value: null }, nf: { value: new THREE.Vector2(.08, 220) }, dof: { value: new THREE.Vector4(3, 0, 0, 0) }, lift: { value: C(0) }, tint: { value: C(0xffffff) }, sc: { value: new THREE.Vector2(1.1, 1.05) }, bloom: { value: .4 }, vig: { value: .32 }, rad: { value: new THREE.Vector3(0, .5, .5) }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, inv: { value: 0 }, cold: { value: 0 }, soft: { value: 0 }, ca: { value: 0 }, time: U.time, asp: { value: 1.78 } };
    this.mPost = mk(`varying vec2 v; uniform sampler2D t,a,b,d; uniform vec2 nf,sc; uniform vec4 dof,flash; uniform vec3 lift,tint,rad; uniform float bloom,vig,inv,cold,soft,ca,time,asp;
      float lin(float z){float n=z*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-n*(nf.y-nf.x));} float hh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      vec3 pick(vec2 u){vec3 c=texture2D(t,u).rgb; if(dof.y>0.){float z=lin(texture2D(d,u).r); float k=smoothstep(0.,1.,(z-dof.x-dof.z)/dof.w)*dof.y; k*=.82; k=max(k,smoothstep(.55,.2,z/dof.x)*dof.y*.8); if(k>.01){vec3 s=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,smoothstep(.6,1.,k)*.6); c=mix(c,s,smoothstep(0.,.35,k));}} return c;}
      void main(){ vec2 u=v; vec3 c; if(rad.x>.001){ vec2 e=u-rad.yz; c=vec3(0.); float w=0.; float j=hh(gl_FragCoord.xy); for(int i=0;i<10;i++){float f=(float(i)+j)/10.; float k=1.-f*.6; c+=pick(u-e*f*rad.x)*k; w+=k;} c/=w; } else c=pick(u);
        if(ca>.001){vec2 e=(u-.5)*ca; c.r=pick(u-e).r; c.b=pick(u+e).b;}
        vec3 B=max(texture2D(a,u).rgb-.72,0.)*.55+max(texture2D(b,u).rgb-.62,0.)*.95; c+=B*bloom; c=mix(c,max(c,texture2D(b,u).rgb*1.06),soft);
        c*=tint; c=c+lift*(1.-clamp(c,0.,1.)); float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,sc.x); c=max(c,0.); c=(c-.18)*sc.y+.18; c=max(c,0.); c=mix(c,vec3(1.)-exp(-(c-.72)/.40)*.28*1. ,step(.72,c)*1.);
        c=mix(c,vec3(l*.72,l*.86,l*1.12)*.82,cold); vec2 q=(v-.5)*vec2(min(asp,1.9)*.62,1.05); c*=1.-vig*smoothstep(.28,.95,length(q)*1.25);
        c=pow(clamp(c,0.,1.),vec3(1./2.2)); c+=(hh(gl_FragCoord.xy+fract(time)*61.)-.5)*.012; c=mix(c,1.-c,inv); c=mix(c,flash.rgb,flash.a); gl_FragColor=vec4(c,1.); }`, this.P); this.set = null; this.size(1280, 720);
  }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); U.res.value.set(w, h); this.cam.aspect = w / h; this.P.asp.value = w / h; for (const k of ['rt', 'ra', 'ra2', 'rb', 'rb2']) this[k]?.dispose(); const H = THREE.HalfFloatType, o = { type: H, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: H, samples: this.samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); const W = Math.ceil(w / 4), I = Math.ceil(h / 4), X = Math.ceil(w / 12), Y = Math.ceil(h / 12); this.ra = new THREE.WebGLRenderTarget(W, I, o); this.ra2 = new THREE.WebGLRenderTarget(W, I, o); this.rb = new THREE.WebGLRenderTarget(X, Y, o); this.rb2 = new THREE.WebGLRenderTarget(X, Y, o);
  }
  mood(name, set) {
    const M = this.M = MOOD[name]; if (!M) throw new Error('suasana tidak ada: ' + name); const u = this.sky.userData.u; u.top.value.set(M.sky[0]); u.mid.value.set(M.sky[1]); u.hor.value.set(M.sky[2]); u.cl.value.set(M.cl); u.cs.value.set(M.cs); u.sun.value.set(...M.sunSky).normalize(); u.sunC.value.set(M.sunC); u.k.value.set(M.awan, M.bintang ?? 0, M.disc ?? 1.6, 0);
    this.sun.color.set(M.sunC); this.sunI = M.sunI; this.sun.intensity = M.sunI; this.dir = new THREE.Vector3(...M.sun).normalize(); if (M.sun[2] < 0) this.dir.z *= .35; this.hemi.color.set(M.hs); this.hemi.groundColor.set(M.hg); this.hemi.intensity = M.hi; this.scene.fog.color.set(M.fog[0]); this.scene.fog.near = M.fog[1]; this.scene.fog.far = M.fog[2]; U.rim.value.set(M.rim); U.rimK.value = M.rk; U.neu.value.set(...(M.ch ?? [.1, .1])); this.P.lift.value.set(M.g.l); this.P.tint.value.set(M.g.t); this.P.sc.value.set(M.g.s, M.g.c); this.P.bloom.value = M.bloom;
    this.lamps = M.lamp ? set?.lampu : null; this.pl.forEach((p, i) => { const L = this.lamps?.[i]; p.intensity = L ? M.lamp[1] : 0; if (L) { p.color.set(M.lamp[0]); p.position.set(...L); } }); set?.group.traverse(o => { if (o.userData.sorot) { o.material.color.set(M.beam); o.material.opacity = o.userData.sorot * M.bk * (o.userData.malam && !M.lamp ? 0 : 1); } });
  }
  use(set) { if (this.set === set) return; this.set?.group.removeFromParent(); this.set = set; if (set) this.scene.add(set.group); }
  focus(p, r = 8) { const c = this.sun.shadow.camera; if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); } const k = 2 * r / this.sun.shadow.mapSize.x * 4; const x = Math.round(p.x / k) * k, z = Math.round(p.z / k) * k; this.sun.target.position.set(x, .8, z); this.sun.position.set(x, .8, z).addScaledVector(this.dir, 18); }
  pass(m, rt) { this.qm.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  render() {
    const r = this.r; r.info.reset(); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); const D = this.mDown.uniforms, B = this.mBlur.uniforms, blur = (a, b) => { B.t.value = a.texture; B.px.value.set(1 / a.width, 0); this.pass(this.mBlur, b); B.t.value = b.texture; B.px.value.set(0, 1 / a.height); this.pass(this.mBlur, a); };
    D.t.value = this.rt.texture; D.px.value.set(1 / this.w, 1 / this.h); this.pass(this.mDown, this.ra); blur(this.ra, this.ra2); D.t.value = this.ra.texture; D.px.value.set(1 / this.ra.width, 1 / this.ra.height); this.pass(this.mDown, this.rb); blur(this.rb, this.rb2); const P = this.P; P.t.value = this.rt.texture; P.a.value = this.ra.texture; P.b.value = this.rb.texture; P.d.value = this.rt.depthTexture; this.pass(this.mPost, null);
  }
}
