// Shared world data, uniforms and shader helpers.
import * as T from 'three';
export const SZ=2048, N=1024;
export const U={uT:{value:0},uSss:{value:1},uDet:{value:1},uSun:{value:new T.Vector3(0,1,0)},uSunC:{value:new T.Color()},uRealSun:{value:new T.Vector3(0,1,0)},
 uSky:{value:null},uCloud:{value:null},uH:{value:null},uN:{value:null},uM:{value:null},uSh:{value:null},uFog:{value:.00021},uNight:{value:0},
 uLampP:{value:new T.Vector3()},uLampC:{value:new T.Color(0,0,0)},uFireP:{value:new T.Vector3(0,-999,0)},uFireC:{value:new T.Color(0,0,0)},
 uPl:{value:new T.Vector3()},uCf:{value:new T.Vector2()},uAurora:{value:0},uWet:{value:0}};
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

export const W={h:null,mask:null,data:null};
const px=async(url)=>{const b=await(await fetch(url)).blob();const im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return g.getImageData(0,0,im.width,im.height)};
export const pixels=px;
export async function loadWorld(tick){
 const [hi,ma,js]=await Promise.all([px('assets/height.png').then(tick),px('assets/masks.png').then(tick),fetch('assets/world.json').then(r=>r.json()).then(tick)]);
 W.data=js;const h=W.h=new Float32Array(N*N);for(let i=0;i<N*N;i++)h[i]=(hi.data[i*4]*256+hi.data[i*4+1])/65535*js.hrange+js.hmin;
 {const d=ma.data;for(let i=0;i<d.length;i+=4){const a=d[i];d[i]=d[i+1];d[i+1]=a}W.mask=d} // red: trail, green: ambient occlusion, blue: tree cover
 const n=new Uint8Array(N*N*4),st=2*SZ/(N-1);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=h[j*N+Math.max(i-1,0)],b=h[j*N+Math.min(i+1,N-1)],c=h[Math.max(j-1,0)*N+i],d=h[Math.min(j+1,N-1)*N+i];
  const x=a-b,z=c-d,l=Math.hypot(x,st,z),k=(j*N+i)*4;n[k]=(x/l*.5+.5)*255;n[k+1]=(z/l*.5+.5)*255;n[k+2]=clamp((h[j*N+i]+40)/2,0,255);n[k+3]=255}
 const H=new T.DataTexture(h,N,N,T.RedFormat,T.FloatType);H.needsUpdate=true;U.uH.value=H;
 const mk=d=>{const t=new T.DataTexture(d,N,N);t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
 U.uN.value=mk(n);U.uM.value=mk(new Uint8Array(ma.data.buffer.slice(0)));
}
export function height(x,z){const u=clamp((x/SZ+.5)*(N-1),0,N-1.001),v=clamp((z/SZ+.5)*(N-1),0,N-1.001),i=u|0,j=v|0,f=u-i,g=v-j,h=W.h,k=j*N+i;
 return (h[k]*(1-f)+h[k+1]*f)*(1-g)+(h[k+N]*(1-f)+h[k+N+1]*f)*g}
export function normal(x,z,o){const e=1.2;o.set(height(x-e,z)-height(x+e,z),2*e,height(x,z-e)-height(x,z+e));return o.normalize()}
export function mask(x,z,c){const i=clamp(Math.round((x/SZ+.5)*(N-1)),0,N-1),j=clamp(Math.round((z/SZ+.5)*(N-1)),0,N-1);return W.mask[(j*N+i)*4+c]/255}

export const GLSL=`
#define PI_ 3.14159265
uniform float uSss,uDet,uWet,uT,uFog,uNight,uAurora;uniform vec3 uSun,uSunC,uRealSun,uLampP,uLampC,uFireP,uFireC,uPl;uniform vec2 uCf;
uniform sampler2D uSky,uCloud,uN,uM,uSh;uniform highp sampler2D uH;
float hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vno(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float fb3(vec2 p){return vno(p)*.55+vno(p*2.13+7.)*.3+vno(p*4.41+3.)*.15;}
float hgt(vec2 p){vec2 u=clamp((p/2048.+.5)*1023.,0.,1022.99),i=floor(u),f=u-i;ivec2 a=ivec2(i);
 return mix(mix(texelFetch(uH,a,0).r,texelFetch(uH,a+ivec2(1,0),0).r,f.x),mix(texelFetch(uH,a+ivec2(0,1),0).r,texelFetch(uH,a+ivec2(1,1),0).r,f.x),f.y);}
vec2 wuv(vec2 p){return((p/2048.+.5)*1023.+.5)/1024.;}
vec3 tnor(vec2 p){vec2 n=texture2D(uN,wuv(p)).rg*2.-1.;return normalize(vec3(n.x,sqrt(max(.02,1.-dot(n,n))),n.y));}
vec2 skuv(vec3 d){float e=asin(clamp(d.y,-1.,1.))/(PI_*.5);return vec2(atan(d.z,d.x)/(2.*PI_)+.5,.5+.5*sign(e)*sqrt(abs(e)));}
vec3 skyAt(vec3 d){return textureLod(uSky,skuv(d),0.).rgb;}
vec4 cloudAt(vec3 d){if(d.y<.004)return vec4(0,0,0,1);float e=asin(d.y)/(PI_*.5);return textureLod(uCloud,vec2(atan(d.z,d.x)/(2.*PI_)+.5,sqrt(e)),0.);}
float farSh(vec3 p){vec2 s=texture2D(uSh,p.xz/2048.+.5).rg;float k=smoothstep(-7.,7.,p.y+4.-(s.r*500.-40.));return k*mix(.32,1.,s.g);}
float treeSh(vec3 p){float d=length(p-cameraPosition);vec2 o=uSun.xz/max(uSun.y,.22)*6.;float t=max(texture2D(uM,wuv(p.xz+o)).b,texture2D(uM,wuv(p.xz+o*.45)).b*.9);return 1.-.72*t*smoothstep(34.,62.,d);}
vec3 fogged(vec3 c,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);v/=d;float hh=max((wp.y+cameraPosition.y)*.5,0.);
 float f=1.-exp(-pow(d*uFog,1.12)*exp(-hh/420.));vec3 s=skyAt(normalize(vec3(v.x,max(v.y,.0)+.035,v.z)));c=mix(c,s,clamp(f,0.,1.));
 // low mist pooling in valleys and over water
 float b=.045,vy=abs(v.y)<.002?.002:v.y;float m=exp(-max(cameraPosition.y-2.,0.)*b)*(1.-exp(-clamp(d*vy*b,-30.,30.)))/(vy*b);m*=.55+.9*vno(wp.xz*.0085+uT*.012);float a=(1.-exp(-max(m,0.)*uWet))*.82;
 float g=pow(max(dot(v,uSun),0.),6.);return mix(c,s*.9+uSunC*(.035+.16*g),a);}
vec3 gTint(vec2 p){float a=vno(p*.011),b=vno(p*.047+9.),c=vno(p*.31);vec3 k=mix(vec3(.100,.150,.034),vec3(.215,.225,.066),smoothstep(.3,.85,a*.65+b*.35));return k*(.82+.36*c);}
`;
const pars='#include <common>';
/** Adds shared lighting (mountain and cloud shadows, lantern, fire) and sky-coloured haze to a three.js material. */
export function patch(m,o={}){
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.uniforms||{});
  let v=s.vertexShader,f=s.fragmentShader;
  v=v.replace(pars,pars+'\nvarying vec3 vWP;\n'+GLSL+(o.vHead||''));
  if(o.vNormal)v=v.replace('#include <beginnormal_vertex>',o.vNormal);
  if(o.vBegin)v=v.replace('#include <begin_vertex>',o.vBegin);
  v=v.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 wq_=vec4(transformed,1.);
   #ifdef USE_INSTANCING
   wq_=instanceMatrix*wq_;
   #endif
   vWP=(modelMatrix*wq_).xyz;`+(o.vEnd||''));
  f=f.replace(pars,pars+'\nvarying vec3 vWP;\n'+GLSL+(o.fHead||''));
  if(o.fColor)f=f.replace('#include <color_fragment>','#include <color_fragment>\n'+o.fColor);
  if(o.fNormal)f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+o.fNormal);
  if(o.fRough)f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+o.fRough);
  f=f.replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=farSh(vWP)'+(o.tree?'*treeSh(vWP)':'')+';'))
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    {vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz);vec3 L=uLampP-vWP;float d2=dot(L,L);reflectedLight.directDiffuse+=diffuseColor.rgb*uLampC*(max(dot(wn,normalize(L)),0.)*.75+.25)/(1.+d2*.55);
    L=uFireP-vWP;d2=dot(L,L);reflectedLight.directDiffuse+=diffuseColor.rgb*uFireC*(max(dot(wn,normalize(L)),0.)*.8+.2)/(1.+d2*.09);}`+(o.fLight||''))
   .replace('#include <opaque_fragment>',(o.fEnd||'')+'\n#include <opaque_fragment>\ngl_FragColor.rgb=fogged(gl_FragColor.rgb,vWP);');
  s.vertexShader=v;s.fragmentShader=f;m.userData.shader=s};
 const k=o.key||Math.random()+'';m.customProgramCacheKey=()=>k;return m}
/** Full-screen pass helper */
const tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const cam=new T.Camera();
export class Pass{constructor(frag,uniforms={},opt={}){this.m=new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;\n'+frag,depthTest:false,depthWrite:false,...opt});this.q=new T.Mesh(tri,this.m);this.q.frustumCulled=false;this.s=new T.Scene();this.s.add(this.q);this.u=uniforms}
 render(r,t){r.setRenderTarget(t);r.render(this.s,cam)}}
export const rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,...o});
