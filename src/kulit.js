import * as THREE from 'three';

const ALAT = /* glsl */ `
varying vec3 vAsal;
float hs(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ns(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec2 sel(vec3 p){ vec3 i=floor(p), f=fract(p); float a=9., b=9.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 g=vec3(x,y,z), q=i+g; vec3 r=g+vec3(hs(q),hs(q+17.3),hs(q+41.7))*.8+.1-f;
    float d=dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; }
  return sqrt(vec2(a,b)); }
`;

const BULU = `k *= .8 + .4*ns(q*vec3(14.,46.,46.)) ; k *= .92+.16*ns(q*5.);`;
const POLA = {
  bulu: BULU,
  belang: `
    float w = ns(q*3.2)*3.2 + abs(q.z)*2.5;
    float kaki = smoothstep(.82,.62,q.y);
    float g = mix(sin(q.x*21.+w), sin(q.y*30.+w*.7), kaki);
    float tebal = .42 + .4*ns(q*vec3(6.,2.5,6.)+9.);
    float terang = dot(k, vec3(.3,.6,.1));
    float b = smoothstep(tebal, tebal+.16, g) * (1.-smoothstep(.55,.8,terang)*.75) * step(q.x, 1.32);
    k = mix(k, vec3(.012,.009,.008), b*.95); ${BULU}`,
  tutul: `
    float kecil = max(smoothstep(.72,.55,q.y), smoothstep(.92,1.05,q.x));
    vec2 v = sel(q*mix(6.2,11.,step(.5,kecil))+ns(q*4.)*.35);
    float cincin = smoothstep(.2,.26,v.x)*smoothstep(.47,.4,v.x)*smoothstep(.28,.42,ns(q*13.));
    float penuh = smoothstep(.36,.29,v.x);
    float isi = smoothstep(.3,.2,v.x);
    float muka = 1.-smoothstep(1.28,1.38,q.x);
    k = mix(k, k*vec3(.62,.48,.36), isi*(1.-step(.5,kecil)));
    k = mix(k, vec3(.015,.01,.008), mix(cincin,penuh,step(.5,kecil))*.94*muka); ${BULU}`,
  sisik: `
    vec2 v = sel(q*vec3(15.,17.,15.));
    k *= mix(.42, 1.12, smoothstep(.02,.22,v.y-v.x)); k *= .7+.6*ns(q*4.5);`,
  sisikHalus: `
    vec2 v = sel(q*vec3(27.));
    k *= mix(.55, 1.1, smoothstep(.02,.25,v.y-v.x)); k *= .72+.56*ns(q*5.);`,
  kobra: `
    vec2 v = sel(q*vec3(24.));
    float depan = smoothstep(.02,.1,vArah.x)*step(.62,q.y)*step(q.y,1.86);
    float pita = smoothstep(-.1,.25,sin(q.y*36.));
    k = mix(k, mix(vec3(.62,.42,.14),vec3(.1,.055,.03),1.-pita), depan*step(abs(q.z),.2));
    float cin = smoothstep(.45,.75,sin(atan(q.z,q.x)*9.+q.y*3.))*step(q.y,.7);
    k = mix(k, vec3(.5,.33,.1), cin*.55);
    k *= mix(.6, 1.1, smoothstep(.02,.25,v.y-v.x));`,
  hiu: `
    float grs = q.y + ns(q*vec3(3.,5.,5.))*.09 + smoothstep(.5,1.3,q.x)*-.06;
    k = mix(vec3(.78,.82,.84), k, smoothstep(1.07,1.13,grs));
    float ins = smoothstep(.72,.95,sin((q.x+(q.y-1.2)*.22)*78.))*step(.3,q.x)*step(q.x,.63)*smoothstep(.18,.12,abs(q.y-1.2));
    k = mix(k, vec3(.04,.06,.08), ins*step(.2,abs(q.z))); k *= .9+.2*ns(q*9.);`,
  bulub: `
    vec2 v = sel(q*vec3(9.,16.,18.));
    k *= mix(.68, 1.18, smoothstep(.1,.6,v.x)); k *= .85+.3*ns(q*30.);`,
};

export function bahanKulit(pola) {
  const licin = { hiu: 0.42, sisik: 0.6, sisikHalus: 0.62, kobra: 0.4 }[pola] ?? 0.88;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: licin });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAsal; varying vec3 vArah;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAsal = position; vArah = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vArah;' + ALAT)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 q=vAsal; vec3 k=diffuseColor.rgb; ${POLA[pola]} diffuseColor.rgb=k; }`);
  };
  m.customProgramCacheKey = () => 'kulit-' + pola;
  return m;
}
