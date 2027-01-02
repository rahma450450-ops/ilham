// Material anime: bayangan bertingkat, cahaya tepi, garis luar, kain bergoyang.
import * as T from '../vendor/three.js';
T.ColorManagement.enabled=false; // semua warna langsung sRGB, tanpa konversi
export const clock={value:0};
export const light={dir:{value:new T.Vector3(.45,.8,.4).normalize()},sun:{value:new T.Color('#fff4e0')},shade:{value:new T.Color('#5a5a8c')},rim:{value:new T.Color('#9fc8ff')}};
const sway=`
attribute float _sway; uniform float uT; uniform vec3 uVel;
vec3 doSway(vec3 w){ float p=w.y*3.1+w.x*2.3+w.z*1.7; float k=_sway;
  return w+k*vec3(.045*sin(uT*3.1+p),.02*sin(uT*4.3+p*1.3),.045*cos(uT*2.7+p))-k*uVel*.055; }`;
const wpos=`
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 wp=modelMatrix*vec4(transformed,1.); wp.xyz=doSway(wp.xyz);`;
export function toon(){
  const u={uT:clock,uVel:{value:new T.Vector3()},uFlash:{value:0},uFlashC:{value:new T.Color(1,1,1)},uTint:{value:new T.Color(1,1,1)},uGlow:{value:new T.Color(1,1,1)},uGlowK:{value:1},uAlpha:{value:1},uFade:{value:0},
    uL:light.dir,uSun:light.sun,uSh:light.shade,uRim:light.rim};
  const main=new T.ShaderMaterial({uniforms:u,vertexShader:`
#include <common>
#include <skinning_pars_vertex>
${sway}
attribute vec4 color; varying vec4 vC; varying vec3 vN,vW;
void main(){ vC=color;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
vN=normalize(mat3(modelMatrix)*objectNormal);
#include <begin_vertex>
#include <skinning_vertex>
vec4 wp=modelMatrix*vec4(transformed,1.); wp.xyz=doSway(wp.xyz); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
  fragmentShader:`
varying vec4 vC; varying vec3 vN,vW; uniform vec3 uL,uSun,uSh,uRim,uFlashC,uTint,uGlow; uniform float uFlash,uAlpha,uGlowK,uFade;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vW); if(uFade>0.&&h(floor(gl_FragCoord.xy*.5))<uFade) discard;
 vec3 b=(vC.rgb*.95+.05)*uTint; float d=dot(n,uL); float t=smoothstep(-.06,.02,d)*.72+smoothstep(.5,.58,d)*.28;
 vec3 c=b*mix(uSh,uSun,t); float r=pow(1.-max(dot(n,v),0.),3.); c+=uRim*smoothstep(.34,.44,r)*(.25+.45*smoothstep(-.2,.5,d))*.8;
 float s=max(dot(n,normalize(uL+v)),0.); c+=uSun*smoothstep(.955,.97,s)*.22;
 c=mix(c,vC.rgb*uGlow*(1.05+.25*uGlowK),vC.a); c=mix(c,uFlashC,uFlash); gl_FragColor=vec4(c,uAlpha);
 #include <colorspace_fragment>
}`});
  // warna vertex sudah sRGB: lewati konversi
  main.fragmentShader=main.fragmentShader.replace('#include <colorspace_fragment>','');
  const line=new T.ShaderMaterial({side:T.BackSide,uniforms:{...u,uW:{value:.0026},uLine:{value:new T.Color('#0b0810')}},vertexShader:`
#include <common>
#include <skinning_pars_vertex>
${sway}
attribute vec4 _on; uniform float uW;
void main(){ vec3 objectNormal=_on.xyz;
#include <skinbase_vertex>
#include <skinnormal_vertex>
vec3 n=normalize(mat3(modelMatrix)*objectNormal);
#include <begin_vertex>
#include <skinning_vertex>
vec4 wp=modelMatrix*vec4(transformed,1.); wp.xyz=doSway(wp.xyz); float d=distance(cameraPosition,wp.xyz);
wp.xyz+=n*uW*clamp(d,1.,14.)*.85; gl_Position=projectionMatrix*viewMatrix*wp; }`,fragmentShader:`uniform vec3 uLine,uFlashC; uniform float uFlash,uAlpha,uFade; float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} void main(){ if(uFade>0.&&h(floor(gl_FragCoord.xy*.5))<uFade) discard; gl_FragColor=vec4(mix(uLine,uFlashC*.6,uFlash),uAlpha); }`});
  return {main,line,u};
}
