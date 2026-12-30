import { THREE, G, V, clamp, damp, lerp } from './core.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
export const QUAL = {
  low: { pr: 1, shadow: 1024, ao: false, msaa: 0, bloomK: .35, grass: .22, parts: 420, lamps: 2, fxl: 1, range: 42, draw: 260 },
  med: { pr: 1.3, shadow: 2048, ao: false, msaa: 4, bloomK: .5, grass: .55, parts: 900, lamps: 4, fxl: 2, range: 60, draw: 420 },
  high: { pr: 1.75, shadow: 4096, ao: true, msaa: 4, bloomK: .5, grass: 1, parts: 1600, lamps: 5, fxl: 3, range: 75, draw: 700 },
};
export const TOD = {
  siang: { el: 46, az: 40, sun: [1, .94, .84], si: 3.6, zen: [.09, .25, .6], hor: [.6, .74, .9], fog: 0xa9bfd2, fd: .0019, hemi: .55, env: .85, exp: .92, cloud: .5, star: 0 },
  senja: { el: 7.5, az: 62, sun: [1, .5, .22], si: 3.9, zen: [.1, .15, .36], hor: [1, .47, .24], fog: 0xa87860, fd: .0032, hemi: .7, env: 1.25, exp: 1.12, cloud: .62, star: .1 },
  malam: { el: 38, az: -50, sun: [.42, .56, 1], si: .55, zen: [.004, .008, .022], hor: [.016, .026, .055], fog: 0x0b1019, fd: .0075, hemi: .1, env: .55, exp: 1.25, cloud: .5, star: 1 },
  gelap: { el: 60, az: 0, sun: [0, 0, 0], si: 0, zen: [.006, .009, .011], hor: [.01, .013, .015], fog: 0x040506, fd: .045, hemi: .5, env: .9, exp: 1.45, cloud: 0, star: 0 },
};
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sd: { value: V(0, 1, 0) }, sc: { value: V(1, 1, 1) }, zen: { value: V() }, hor: { value: V() }, t: { value: 0 }, cl: { value: .5 }, st: { value: 0 }, si: { value: 1 }, disk: { value: 1 }, nuke: { value: 0 } },
  vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader: `varying vec3 d;uniform vec3 sd,sc,zen,hor;uniform float t,cl,st,si,disk,nuke;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.),mu=max(dot(v,sd),0.);
  vec3 c=mix(hor,zen,pow(y,.42));float low=exp(-y*5.);c+=sc*si*(.05*pow(mu,6.)+.16*pow(mu,48.))*(.4+low);
  if(st>0.){vec2 g=v.xz/(abs(v.y)+.35)*95.;vec2 c0=floor(g);float r=h(c0);vec2 o=fract(g)-.5;c+=st*step(.986,r)*smoothstep(.22,.0,length(o))*(.35+r*.9)*vec3(.8,.9,1.2)*smoothstep(.02,.3,y);}
  c+=disk*sc*si*mix(9.,2.2,st)*smoothstep(mix(.99965,.9994,st),mix(.99985,.9996,st),mu);
  if(y>.004&&cl>0.){vec2 p=v.xz/(v.y+.09)*.85+t*.006;float f=fb(p*1.35+fb(p*2.1)*.5);float a=smoothstep(1.-cl-.12,1.-cl+.34,f);float f2=fb((p+sd.xz*.16)*1.35+fb(p*2.1)*.5);float lit=clamp(.62+(f-f2)*2.6,0.,1.4);
   vec3 cc=mix(hor*.62+zen*.35,sc*si*.27+hor*.36,lit)+sc*si*.22*pow(mu,9.)*(1.-a*.6);c=mix(c,cc,a*smoothstep(.004,.15,y)*.94);}
  if(v.y<0.)c=mix(c,hor*.55,min(1.,-v.y*5.));
  c=mix(c,vec3(1.,.32,.09)*(.25+.8*low),nuke*.75);
  gl_FragColor=vec4(c,1.);}`
});
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, exp: { value: 1 }, flash: { value: 0 }, hurt: { value: 0 }, vig: { value: .32 }, sat: { value: 1.06 }, tint: { value: V(1, 1, 1) }, grain: { value: .025 }, ca: { value: 0 }, wob: { value: 0 }, water: { value: 0 }, stat: { value: 0 } },
  vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float t,exp,flash,hurt,vig,sat,grain,ca,wob,water,stat;uniform vec3 tint;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
  void main(){vec2 p=u,c=u-.5;float w=wob+water*.5;if(w>0.)p+=vec2(sin(p.y*28.+t*7.),cos(p.x*24.+t*6.))*.0035*w;
  if(stat>0.)p.x+=(h(vec2(floor(p.y*90.),floor(t*30.)))-.5)*.05*stat*step(.7,h(vec2(floor(p.y*24.),floor(t*14.))));
  float k=ca*.012+hurt*.004+stat*.01;vec3 x;if(k>.0001){x.r=texture2D(tDiffuse,p+c*k).r;x.g=texture2D(tDiffuse,p).g;x.b=texture2D(tDiffuse,p-c*k).b;}else x=texture2D(tDiffuse,p).rgb;
  x=aces(x*exp*tint*1.35);x=pow(x,vec3(1./2.2));float l=dot(x,vec3(.3,.59,.11));x=mix(vec3(l),x,sat);x=mix(x,x*x*(3.-2.*x),.16);
  float r=dot(c,c);x*=1.-vig*smoothstep(.12,.72,r);x=mix(x,vec3(.45,.01,.0),hurt*smoothstep(.05,.5,r)*.85);x=mix(x,vec3(.05,.22,.3),water*.45);
  float g=h(u*vec2(917.,611.)+fract(t)*13.)-.5;x+=g*(grain+stat*.35);x=mix(x,vec3(1.,.985,.94),clamp(flash,0.,1.));gl_FragColor=vec4(x,1.);}`
};
export function initGfx(canvas) {
  const r = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false; r.toneMapping = THREE.NoToneMapping;
  G.scene = new THREE.Scene(); G.camera = new THREE.PerspectiveCamera(G.opts.fov, 1, .04, 1600); G.scene.add(G.camera);
  let q = G.opts.quality; if (q === 'auto' || !QUAL[q]) { const gl = r.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info'), name = ex ? String(gl.getParameter(ex.UNMASKED_RENDERER_WEBGL)) : ''; q = G.touch ? 'low' : /swiftshader|llvmpipe|intel(?!.*arc)/i.test(name) ? 'low' : /rtx|radeon rx|apple m|geforce/i.test(name) ? 'high' : 'med'; }
  G.qname = q; G.q = { ...QUAL[q] };
  const sky = G.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 24), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; G.scene.add(sky);
  const s = G.sun = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.mapSize.setScalar(Math.min(G.q.shadow, r.capabilities.maxTextureSize)); s.shadow.bias = -.00025; s.shadow.normalBias = .045; const c = s.shadow.camera, R = G.q.range; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 420; G.scene.add(s, s.target);
  G.hemi = new THREE.HemisphereLight(0xbfd6ff, 0x5a5040, .5); G.scene.add(G.hemi);
  // kolam lampu tetap: jumlah lampu tak pernah berubah, jadi shader tak perlu dikompilasi ulang
  G.fxLights = [...Array(G.q.fxl)].map(() => { const l = new THREE.PointLight(0xffaa55, 0, 60, 1.8); G.scene.add(l); return l; });
  G.lampLights = [...Array(G.q.lamps)].map(() => { const l = new THREE.PointLight(0xffe2b0, 0, 16, 1.7); G.scene.add(l); return l; }); G.lamps = [];
  const f = G.flash = new THREE.SpotLight(0xfff1d8, 0, 48, .7, .95, 1.2); f.castShadow = G.qname !== 'low'; f.shadow.mapSize.setScalar(1024); f.shadow.bias = -.0006; f.shadow.camera.near = .25; f.shadow.camera.far = 40; f.position.set(.22, -.18, .1); f.target.position.set(0, -.02, -4); G.camera.add(f, f.target);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: G.q.msaa });
  const comp = G.comp = new EffectComposer(r, rt); comp.addPass(new RenderPass(G.scene, G.camera));
  if (G.q.ao) { const ao = G.ao = new GTAOPass(G.scene, G.camera, 4, 4); ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = .9; ao.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12 }); comp.addPass(ao); }
  G.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .32, .55, 1.15); comp.addPass(G.bloom);
  G.final = new ShaderPass(FinalShader); G.fu = G.final.uniforms; comp.addPass(G.final);
  G.shake = 0; G.whiteout = 0; G.dyn = 1; resize(); addEventListener('resize', resize);
}
export function resize() {
  const w = innerWidth || 1, h = innerHeight || 1, pr = Math.min(devicePixelRatio || 1, G.q.pr) * G.dyn; G.renderer.setPixelRatio(pr); G.renderer.setSize(w, h, false); G.comp.setPixelRatio(pr); G.comp.setSize(w, h);
  G.bloom.setSize(w * pr * G.q.bloomK * 2, h * pr * G.q.bloomK * 2); G.camera.aspect = w / h; G.camera.updateProjectionMatrix();
}
let pm; const envScene = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat); envScene.add(envSky);
export function setTime(name) {
  const c = TOD[name]; G.tod = name; G.todc = c; const el = c.el * Math.PI / 180, az = c.az * Math.PI / 180; G.sunDir = V(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  const u = skyMat.uniforms; u.sd.value.copy(G.sunDir); u.sc.value.set(...c.sun); u.zen.value.set(...c.zen); u.hor.value.set(...c.hor); u.cl.value = c.cloud; u.st.value = c.star; u.si.value = c.si;
  G.sun.color.setRGB(...c.sun); G.sun.intensity = c.si; G.hemi.intensity = c.hemi; G.hemi.color.setRGB(...c.zen).lerp(new THREE.Color(...c.hor), .5); G.hemi.groundColor.setRGB(...c.hor).multiplyScalar(.45);
  const F = G.map?.fog?.[name] ?? c.fd; G.scene.fog = new THREE.FogExp2(c.fog, F); G.fogBase = new THREE.Color(c.fog); G.fogDen = F; G.fu.exp.value = c.exp; G.fu.vig.value = name === 'gelap' ? .75 : name === 'malam' ? .5 : .3; G.fu.grain.value = name === 'gelap' ? .06 : name === 'malam' ? .04 : .02; G.fu.sat.value = name === 'gelap' ? .72 : 1.07;
  pm ||= new THREE.PMREMGenerator(G.renderer); u.disk.value = 0; const old = G.scene.environment; G.scene.environment = pm.fromScene(envScene, 0, .1, 100).texture; u.disk.value = 1; old?.dispose?.(); G.scene.environmentIntensity = c.env; G.renderer.shadowMap.needsUpdate = true;
}
const lp = V(), sx = V(), sy = V();
let acc = 0, cnt = 0;
export function renderFrame(dt) {
  const cam = G.camera, s = G.sun; skyMat.uniforms.t.value = G.time; G.sky.position.copy(cam.position);
  // bayangan matahari mengikuti pemain, dikunci ke texel supaya tidak bergetar
  const R = G.q.range, tx = 2 * R / s.shadow.mapSize.x; lp.copy(cam.position); sx.set(-cam.matrixWorld.elements[8], 0, -cam.matrixWorld.elements[10]).normalize(); lp.addScaledVector(sx, R * .55);
  sx.crossVectors(G.sunDir, Math.abs(G.sunDir.y) > .98 ? V(1, 0, 0) : V(0, 1, 0)).normalize(); sy.crossVectors(sx, G.sunDir); const a = Math.round(lp.dot(sx) / tx) * tx, b = Math.round(lp.dot(sy) / tx) * tx, d = lp.dot(G.sunDir);
  lp.set(0, 0, 0).addScaledVector(sx, a).addScaledVector(sy, b).addScaledVector(G.sunDir, d); s.target.position.copy(lp); s.position.copy(lp).addScaledVector(G.sunDir, 200); s.castShadow = G.todc.si > 0;
  const f = G.fu; f.t.value = G.time % 100; G.whiteout = damp(G.whiteout, 0, .75, dt); f.flash.value = G.whiteout; f.hurt.value = damp(f.hurt.value, 0, 1.6, dt); f.ca.value = damp(f.ca.value, 0, 1.2, dt); f.wob.value = damp(f.wob.value, 0, .5, dt); f.stat.value = damp(f.stat.value, 0, 3, dt); G.shake = damp(G.shake, 0, 2.2, dt);
  G.renderer.info.reset(); G.comp.render(dt);
  // resolusi dinamis agar tetap mulus
  acc += dt; cnt++; if (acc > 1.2) { const ms = acc / cnt * 1000; G.fps = 1000 / ms; acc = cnt = 0; if (!G.fixedRes) { const o = G.dyn; if (ms > 25) G.dyn = Math.max(.5, G.dyn - .12); else if (ms > 19) G.dyn = Math.max(.6, G.dyn - .05); else if (ms < 14.5 && G.dyn < 1) G.dyn = Math.min(1, G.dyn + .05); if (Math.abs(o - G.dyn) > .01) resize(); } }
}
export function lightFlash(pos, color, power, range = 60, life = .25) { const l = G.fxLights.reduce((a, b) => (a.userData.v || 0) < (b.userData.v || 0) ? a : b); l.position.copy(pos); l.color.set(color); l.distance = range; l.userData = { v: power, k: 1 / life }; l.intensity = power; }
export function updateLights(dt) {
  for (const l of G.fxLights) { const u = l.userData; if (u.v > .01) { u.v *= Math.exp(-dt * u.k * 3); l.intensity = u.v * (.85 + Math.random() * .3); } else l.intensity = 0; }
  if (!G.lamps.length) { for (const l of G.lampLights) l.intensity = 0; return; }
  const c = G.camera.position; for (const L of G.lamps) L.d = L.pos.distanceToSquared(c) - (L.boost || 0); G.lamps.sort((a, b) => a.d - b.d);
  G.lampLights.forEach((l, i) => { const L = G.lamps[i]; if (!L) { l.intensity = 0; return; } l.position.copy(L.pos); l.color.set(L.color); l.distance = L.range || 16; const fade = clamp(1.6 - Math.sqrt(Math.max(L.d, 0)) / 34, 0, 1); l.intensity = L.power * (L.lvl ?? 1) * fade; });
}
export const skyU = skyMat.uniforms;
