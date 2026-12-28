// Ground: chunked level-of-detail mesh with blended photo textures.
import * as T from 'three';
import {U,W,N,SZ,patch,pixels} from './core.js';
const CH=64,LOD=[1,2,4,8,16];
export const TEX={};
export async function loadLayers(res,tick,aniso){const L=['grass','moss','gravel','rock','sand'];
 const mk=async(suf,srgb)=>{const d=new Uint8Array(res*res*4*L.length);const c=document.createElement('canvas');c.width=c.height=res;const g=c.getContext('2d',{willReadFrequently:true});
  const im=await Promise.all(L.map(async n=>{const b=await(await fetch(`assets/${n}_${suf}.webp`)).blob();tick();return createImageBitmap(b,{colorSpaceConversion:'none'})}));
  im.forEach((b,k)=>{g.drawImage(b,0,0,res,res);d.set(g.getImageData(0,0,res,res).data,k*res*res*4)});
  const t=new T.DataArrayTexture(d,res,res,L.length);t.format=T.RGBAFormat;if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;return t};
 [TEX.c,TEX.n]=await Promise.all([mk('c',true),mk('n',false)])}
const LAY=`precision highp sampler2DArray;uniform sampler2DArray uC,uNm;vec3 gN;float gR;
void lay(float l,vec2 uv,vec2 dx,vec2 dy,out vec3 c,out vec3 n){c=textureGrad(uC,vec3(uv,l),dx,dy).rgb;n=textureGrad(uNm,vec3(uv,l),dx,dy).rgb;n.xy=n.xy*2.-1.;}
void rockT(vec3 p,vec3 N,float s,out vec3 c,out vec3 nn){vec3 b=pow(abs(N),vec3(5.));b/=b.x+b.y+b.z;vec3 q=p*s,dx=dFdx(q),dy=dFdy(q),c1,n1;c=vec3(0);nn=vec3(0);
 lay(3.,q.zy,dx.zy,dy.zy,c1,n1);c+=c1*b.x;nn+=vec3(0,n1.y,n1.x)*b.x;lay(3.,q.xy,dx.xy,dy.xy,c1,n1);c+=c1*b.z;nn+=vec3(n1.x,n1.y,0)*b.z;lay(3.,q.xz,dx.xz,dy.xz,c1,n1);c+=c1*b.y;nn+=vec3(n1.x,0,n1.y)*b.y;}`;
export function rockMaterial(tint='vec3(1.)',scale='.22',extra=''){return patch(new T.MeshStandardMaterial({roughness:.92}),{key:'rock'+tint+scale+extra,uniforms:{uC:{value:TEX.c},uNm:{value:TEX.n}},
 vHead:'varying vec3 vWN;',vEnd:`vec3 on_=objectNormal;
 #ifdef USE_INSTANCING
 on_=mat3(instanceMatrix)*on_;
 #endif
 vWN=normalize(mat3(modelMatrix)*on_);`,
 fHead:'varying vec3 vWN;\n'+LAY,
 fColor:`vec3 rn,rc,rw=normalize(vWN);rockT(vWP,rw,${scale},rc,rn);gN=normalize(rw+rn*.85);float ms=smoothstep(.45,.85,rw.y+fb3(vWP.xz*1.3)*.5-.25)*.75;rc=rc*1.5*${tint};rc=mix(rc,vec3(.085,.105,.035),ms*(1.-smoothstep(150.,220.,vWP.y)));diffuseColor.rgb=rc;${extra}`,
 fNormal:'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);'})}
export class Terrain{
 constructor(scene){this.g=new T.Group();scene.add(this.g);this.idx=LOD.map(s=>this.index(CH/s));
  this.mat=patch(new T.MeshStandardMaterial({roughness:1}),{key:'terrain',tree:1,uniforms:{uC:{value:TEX.c},uNm:{value:TEX.n}},
   fHead:LAY,
   fColor:`vec2 p=vWP.xz;vec3 tn=tnor(p);vec4 ms=texture2D(uM,wuv(p));float dist=length(vWP-cameraPosition),far=smoothstep(25.,170.,dist);
   float n1=fb3(p*.043),n2=vno(p*.21),n3=vno(p*.9);float sl=1.-tn.y,H=vWP.y;
   vec2 dx=dFdx(p),dy=dFdy(p);vec3 c0,n0,c1,m1,c2,m2;
   lay(0.,p*.31,dx*.31,dy*.31,c0,n0);lay(1.,p*.17,dx*.17,dy*.17,c1,m1);lay(1.,p*.021,dx*.021,dy*.021,c2,m2);
   vec3 gt=gTint(p);vec3 grass=gt*mix(c0/vec3(.110,.142,.035),c1/vec3(.28,.30,.09),.45+.4*n1);grass=mix(grass,gt*c2/vec3(.28,.30,.09),far*.6);vec3 nn=mix(n0,m1,.5);
   vec3 alb=grass;float rgh=.95;
   // forest floor and trails
   float fo=smoothstep(.45,.95,ms.b+n2*.4-.2);vec3 cg,ng;lay(2.,p*.23,dx*.23,dy*.23,cg,ng);
   vec3 litter=cg*vec3(1.05,.86,.62)*1.05;alb=mix(alb,mix(litter,alb*.62,.35+.4*n1),fo*.8);nn=mix(nn,ng,fo*.7);
   float pa=smoothstep(.18,.62,ms.r+(n3-.5)*.38+(n2-.5)*.2);alb=mix(alb,cg*vec3(1.75,1.5,1.18),pa*.92);nn=mix(nn,ng,pa);
   // scree, rock, sand, snow
   float ro=smoothstep(.21,.32,sl+(n1-.5)*.12+(n3-.5)*.03+smoothstep(140.,260.,H)*.07);
   float sc=smoothstep(.15,.22,sl+(n1-.5)*.1+smoothstep(90.,230.,H)*.09)*(1.-ro);alb=mix(alb,cg*vec3(1.35,1.25,1.1),sc*.75);nn=mix(nn,ng,sc*.8);
   vec3 rn=vec3(0);if(ro>.01){vec3 rc,rf,rm;rockT(vWP,tn,.115,rc,rn);rockT(vWP,tn,.021,rf,rm);rc=mix(rc,rf,.35+.35*far)*1.45*vec3(1.03,1.,.95);rn=rn*(1.-far*.4)+rm*1.5;float st=vno(vec2(H*.16+n1*3.,n1*2.));rc*=.78+.44*st;float cr=vno(vec2(p.x+p.y,H*.55)*.23),cr2=vno(vec2(p.x-p.y,H*.9)*.09+5.);rc*=.70+.36*smoothstep(.2,.55,cr)+.22*cr2;rc=mix(rc,rc*vec3(1.16,.93,.74),smoothstep(.5,.8,cr2)*.6);rn+=vec3(cr-.5,(cr2-.5)*.8,.5-cr)*.55;rc=mix(rc,gt*.8,smoothstep(.55,.8,tn.y+n2*.16-.06)*.55*(1.-smoothstep(150.,240.,H)));alb=mix(alb,rc,ro);nn.xy*=1.-ro;rgh=.88;}
   float sa=smoothstep(3.6,1.7,H+(n1-.5)*2.6+(n3-.5)*.5)*(1.-ro);vec3 cs,ns;lay(4.,p*.14,dx*.14,dy*.14,cs,ns);float wet=smoothstep(.75,.05,H+sin(uT*.55+n1*9.)*.16+n2*.2);
   alb=mix(alb,cs*mix(vec3(1.02),vec3(.42,.40,.38),wet),sa);nn=mix(nn,ns,sa);rgh=mix(rgh,mix(.95,.32,wet),sa);
   float sn=smoothstep(205.,285.,H+(n1-.5)*70.+(n3-.5)*10.)*smoothstep(.40,.24,sl+(n2-.5)*.1);alb=mix(alb,vec3(.80,.84,.90),sn);nn.xy*=1.-sn*.85;rn*=1.-sn*.8;rgh=mix(rgh,.55,sn);
   alb*=mix(.62,1.,max(far,ro+pa+sa+sn+sc));float ao=ms.g;alb*=mix(1.,ao,.55+.4*ro);
   gN=normalize(tn+vec3(nn.x,0.,-nn.y)*.75*(1.-far*.6)+rn*ro*.95);gR=rgh;diffuseColor.rgb=alb;`,
   fNormal:'normal=normalize((viewMatrix*vec4(mix(tnor(vWP.xz),gN,uDet),0.)).xyz);',fRough:'roughnessFactor=mix(.95,gR,uDet);',
   fLight:'reflectedLight.indirectDiffuse*=mix(.5,1.,ms.g)*mix(1.,.72,fo);'});
  this.c=[];for(let j=0;j<16;j++)for(let i=0;i<16;i++){let mn=1e9,mx=-1e9;for(let b=0;b<=CH;b+=2)for(let a=0;a<=CH;a+=2){const h=W.h[Math.min(j*CH+b,N-1)*N+Math.min(i*CH+a,N-1)];mn=Math.min(mn,h);mx=Math.max(mx,h)}
   if(mx<-33.5)continue;const S=SZ/(N-1),m=new T.Mesh(new T.BufferGeometry(),this.mat);m.receiveShadow=true;m.matrixAutoUpdate=false;const cx=(i+.5)*CH*S-SZ/2,cz=(j+.5)*CH*S-SZ/2;
   m.userData={i,j,cx,cz,cy:(mn+mx)/2,geo:[],bs:new T.Sphere(new T.Vector3(cx,(mn+mx)/2,cz),Math.hypot(CH*S*.71,(mx-mn)/2+8))};this.c.push(m);this.g.add(m)}}
 index(n){const a=[],w=n+1;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*w+i;a.push(k,k+w,k+1,k+1,k+w,k+w+1)}
  let o=w*w;const e=[];for(let i=0;i<=n;i++)e.push(i);for(let j=1;j<=n;j++)e.push(j*w+n);for(let i=n-1;i>=0;i--)e.push(n*w+i);for(let j=n-1;j>=1;j--)e.push(j*w);
  const L=e.length;for(let k=0;k<L;k++){const q=(k+1)%L;a.push(e[k],e[q],o+k,e[q],o+q,o+k)}return{e,idx:new T.BufferAttribute(new Uint16Array(a),1)}}
 geo(m,l){const u=m.userData;if(u.geo[l])return u.geo[l];const s=LOD[l],n=CH/s,{e,idx}=this.idx[l],S=SZ/(N-1),p=new Float32Array(((n+1)**2+e.length)*3);let k=0;
  for(let b=0;b<=n;b++)for(let a=0;a<=n;a++){const x=Math.min(u.i*CH+a*s,N-1),z=Math.min(u.j*CH+b*s,N-1);p[k++]=x*S-SZ/2;p[k++]=W.h[z*N+x];p[k++]=z*S-SZ/2}
  for(const q of e){p[k++]=p[q*3];p[k++]=p[q*3+1]-3-s*1.6;p[k++]=p[q*3+2]}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const nn=new Int8Array(p.length);for(let q=1;q<nn.length;q+=3)nn[q]=127;g.setAttribute('normal',new T.BufferAttribute(nn,3,true));g.setIndex(idx);g.boundingSphere=u.bs;return u.geo[l]=g}
 update(c,k){for(const m of this.c){const u=m.userData,d=Math.hypot(c.x-u.cx,(c.y-u.cy)*.8,c.z-u.cz)/k;const l=d<150?0:d<300?1:d<620?2:d<1100?3:4;if(u.l!==l){u.l=l;m.geometry=this.geo(m,l)}}}
}
