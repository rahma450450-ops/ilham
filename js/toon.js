// Material cel-shading bergaya anime: bayangan dua nada, cahaya tepi, kilau rambut, garis tinta.
import * as THREE from 'three';

export const U = { // dipakai bersama semua material, diatur per adegan
  rim: { value: new THREE.Color(0xffffff) }, rimK: { value: .35 }, time: { value: 0 }, res: { value: new THREE.Vector2(1280, 720) },
  ink: { value: 1 }, crackK: { value: .2 }, neu: { value: new THREE.Vector2(.1, .1) }, inkCol: { value: new THREE.Color(0x140c1c) }, wind: { value: .5 }, flash: { value: 0 }, sil: { value: 0 }, silCol: { value: new THREE.Color(0x000000) }
};
const RAMP = `
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection ); float w = max( fwidth( d ), .015 );
  return vec3( smoothstep( TOON_T - w, TOON_T + w, d ) );
}`;
export function toon(opt = {}, { edge = .08, hair = false, crack = null, rim = 1, tag = '' } = {}) {
  const { crackScale, ...asli } = opt, m = new THREE.MeshToonMaterial({ vertexColors: true, ...asli });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRim: U.rim, uRimK: U.rimK, uTime: U.time, uSil: U.sil, uSilCol: U.silCol, uNeu: U.neu });
    if (crack) { s.uniforms.uCrack = { value: new THREE.Color(crack) }; s.uniforms.uCK = U.crackK; }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float ex; varying float vEx; varying vec3 vObj;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvEx=ex; vObj=position;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n#define TOON_T ${edge.toFixed(3)}\nuniform vec3 uRim,uSilCol; uniform float uRimK,uTime,uSil; uniform vec2 uNeu; varying float vEx; varying vec3 vObj;${crack ? `uniform vec3 uCrack; uniform float uCK;
        vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
        float vor(vec3 x){vec3 n=floor(x),f=fract(x);float a=8.,b=8.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 g=vec3(i,j,k);vec3 r=g+h3(n+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}` : ''}`)
      .replace('#include <gradientmap_pars_fragment>', RAMP)
      .replace('#include <opaque_fragment>', `
        vec3 dc=max(diffuseColor.rgb,vec3(.004)); vec3 Lc=outgoingLight/dc; Lc=mix(Lc,vec3(dot(Lc,vec3(.3,.59,.11))),uNeu.x); Lc+=uNeu.y*(1.-clamp(Lc,0.,1.)); outgoingLight=dc*Lc;
        vec3 vv=normalize(vViewPosition); float fr=1.-saturate(dot(normal,vv));
        float rm=smoothstep(.62,.72,fr)*smoothstep(-.25,.5,normal.y+normal.x*.35)*uRimK*${rim.toFixed(2)};
        outgoingLight+=uRim*rm*(.35+diffuseColor.rgb*.8);
        ${hair ? `float band=smoothstep(.045,.02,abs(vEx-.80-.05*normal.x*normal.x))*smoothstep(.35,.7,dot(normal,vv));
        outgoingLight+=(diffuseColor.rgb*.9+.12)*band*.55*saturate(dot(outgoingLight,vec3(.6))*2.+.25);` : ''}
        ${crack ? `float cr=vor(vObj*${(crackScale ?? 7).toFixed(1)}); vec3 mp=vObj*2.1; float mk=sin(mp.x*2.3+sin(mp.y*1.9+1.))*sin(mp.y*2.7+sin(mp.z*2.2))*sin(mp.z*2.1+1.3+mp.x); mk=smoothstep(-.12,.38,mk+uCK*.5-.12); float ln=smoothstep(.055*mk+.001,.012*mk,cr)*mk; float gl=smoothstep(.34,.0,cr)*mk;
        float pu=.75+.25*sin(uTime*3.+vObj.y*6.); outgoingLight=mix(outgoingLight,uCrack*1.6*pu,ln*vEx)+uCrack*gl*.16*pu*vEx;` : ''}
        outgoingLight=mix(outgoingLight,uSilCol,uSil);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => ['toon', edge, hair, !!crack, crackScale, rim, tag].join();
  return m;
}
const inkCache = new Map();
export function ink(width = 1) { // garis tepi: lambung terbalik, tebalnya tetap di layar
  if (inkCache.has(width)) return inkCache.get(width);
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uInk: U.ink, uInkCol: U.inkCol, uRes: U.res, uSil: U.sil, uSilCol: U.silCol });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ex; uniform float uInk; uniform vec2 uRes;')
      .replace('#include <beginnormal_vertex>', '').replace('#include <begin_vertex>', 'vec3 transformed=vec3(position);\n#ifndef USE_SKINNING\nvec3 objectNormal=normal;\n#endif')
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_SKINNING
          vec3 inkN=normalize((skinMatrix*vec4(normal,0.)).xyz);
        #else
          vec3 inkN=normal;
        #endif
        vec4 cn=projectionMatrix*vec4(normalize(normalMatrix*inkN),0.);
        vec2 dir=normalize(cn.xy+1e-6); float px=uInk*${width.toFixed(2)}*uRes.y/420.*clamp(1.9/gl_Position.w,.32,1.15)*min(ex,1.);
        gl_Position.xy+=dir*px*2./uRes*gl_Position.w; gl_Position.z+=.0006*gl_Position.w;`);
    // skinnormal butuh objectNormal; blok bawaan hanya aktif jika ada envmap, jadi matriks kulit dihitung di sini
    s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', `#ifdef USE_SKINNING
      mat4 bX=getBoneMatrix(skinIndex.x),bY=getBoneMatrix(skinIndex.y),bZ=getBoneMatrix(skinIndex.z),bW=getBoneMatrix(skinIndex.w);
      mat4 skinMatrix=bindMatrixInverse*(bX*skinWeight.x+bY*skinWeight.y+bZ*skinWeight.z+bW*skinWeight.w)*bindMatrix; transformed=(skinMatrix*vec4(transformed,1.)).xyz;
      #endif`).replace(/#if defined \( USE_ENVMAP \)[\s\S]*?#endif/, '');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uInkCol,uSilCol; uniform float uSil;').replace('#include <opaque_fragment>', 'outgoingLight=mix(mix(diffuseColor.rgb*.22,uInkCol,.45),uSilCol,uSil);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'ink' + width; inkCache.set(width, m); return m;
}
