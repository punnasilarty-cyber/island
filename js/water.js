import * as T from 'three';
import {U,GLSL} from './core.js';
export function makeWater(tex){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
 const g=new T.BufferGeometry(),p=[0,0,0],ix=[];const R=[];let r=1.5;while(r<9000){R.push(r);r*=1.13}const S=72;
 R.forEach((q,a)=>{for(let k=0;k<S;k++){const t=k/S*6.28318;p.push(Math.cos(t)*q,0,Math.sin(t)*q);const n=(k+1)%S;if(!a)ix.push(0,1+n,1+k);else{const i=1+(a-1)*S,o=1+a*S;ix.push(i+k,i+n,o+k,i+n,o+n,o+k)}}});
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
 const m=new T.ShaderMaterial({uniforms:{...U,uW:{value:tex},uRef:{value:1}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`varying vec3 vWP;${GLSL}void main(){vec3 p=position;p.xz+=floor(cameraPosition.xz*.5)*2.;float d=length(p.xz-cameraPosition.xz);float dp=clamp(-hgt(p.xz)/9.,0.,1.);float a=dp*(1.-smoothstep(60.,260.,d));
   p.y+=a*(sin(p.x*.21+uT*.9)*.10+sin(p.z*.17-uT*.75+p.x*.09)*.12+sin((p.x+p.z)*.45+uT*1.6)*.05+sin(p.x*.083-p.z*.06+uT*.62)*.22);vWP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 vWP;uniform sampler2D uW;uniform float uRef;${GLSL}
  vec2 wn(vec2 u){return texture2D(uW,u).rg*2.-1.;}
  void main(){vec3 V=cameraPosition-vWP;float d=length(V);V/=d;vec2 p=vWP.xz;float gd=hgt(p),dp=vWP.y-gd;if(dp<-.02)discard;
   float lake=step(max(abs(p.x-280.),abs(p.y-90.)),210.);
   vec2 n=wn(p*.047+uT*vec2(.011,.008))*.5+wn(p*.121-uT*vec2(.018,-.012))*.35+wn(p*.41+uT*vec2(.03,.041))*.3*(1.-smoothstep(20.,120.,d));n+=wn(p*.0083+uT*.0016)*.4;n+=wn(p*1.35-uT*vec2(.06,-.05))*.16*(1.-smoothstep(6.,38.,d));
   float amp=mix(.30,.10,lake)*mix(1.,.42,smoothstep(30.,700.,d))*smoothstep(-.2,1.2,dp);vec3 Nn=normalize(vec3(n.x*amp,1.,n.y*amp));
   float F=.02+.98*pow(1.-max(dot(Nn,V),0.),5.);F*=mix(1.,.62,smoothstep(200.,2500.,d));vec3 R=reflect(-V,Nn);R.y=abs(R.y)+.004;R=normalize(R);
   vec3 sk=skyAt(R);vec4 cl=cloudAt(R);vec3 rf=sk*cl.a+cl.rgb;float sh=farSh(vWP);
   if(uRef>.5&&R.y<.55){vec3 q=vWP;float st=6.;for(int i=0;i<16;i++){q+=R*st;st*=1.32;float h=hgt(q.xz)+texture2D(uM,wuv(q.xz)).b*9.;if(h>0.&&q.y<h){vec3 gn=tnor(q.xz);vec3 c=mix(vec3(.05,.07,.022),vec3(.16,.15,.135),smoothstep(.16,.3,1.-gn.y));c*=uSunC*.32*max(dot(gn,uSun),0.)*farSh(q)+skyAt(vec3(0,1,0))*1.6;rf=fogged(c,q);break;}}}
   vec3 hv=normalize(V+uSun);float sp=pow(max(dot(Nn,hv),0.),mix(900.,260.,smoothstep(20.,800.,d)));vec3 gl=uSunC*sp*mix(5.,1.6,smoothstep(20.,800.,d))*sh;
   float th=dp/max(V.y,.22);vec3 Tm=exp(-vec3(.42,.115,.085)*th*mix(1.,1.7,lake));vec3 amb=skyAt(vec3(0,1,0))+.25*skyAt(normalize(vec3(-V.x,.3,-V.z)));
   vec3 sc=mix(vec3(.012,.082,.095),vec3(.018,.058,.045),lake)*(uSunC*.26*sh*max(uSun.y,.1)+amb*1.5);
   float T1=dot(Tm,vec3(.33));vec3 body=sc*(1.-Tm);
   // shoreline foam rolling in
   float w=vno(p*.35)*2.6+vno(p*1.7)*.9,ph=dp*2.1+uT*.62+w;float fo=smoothstep(.55,1.,sin(ph)*.5+.5)*smoothstep(1.5,.15,dp)*(1.-lake);fo+=smoothstep(.26,.03,dp+(vno(p*2.3+uT*.25)-.5)*.22)*.8;
   float ft=smoothstep(.38,.78,vno(p*3.1+uT*.35)*.5+vno(p*8.3-uT*.4)*.32+.24*fo+.05);fo*=ft;vec3 fc=(uSunC*.27*max(uSun.y+.15,.12)*sh+amb*1.1)*.85;
   float A=1.-(1.-F)*T1;vec3 c=rf*F+body*(1.-F)+gl;c=mix(c,fc,clamp(fo,0.,.92));A=mix(A,1.,clamp(fo,0.,.92));A*=smoothstep(-.02,.06,dp);c*=smoothstep(-.02,.06,dp);
   {float cg=1.-abs(vno(p*1.15+n*1.4+uT*.33)*2.-1.),c2=1.-abs(vno(p*1.9-n*1.2-uT*.41)*2.-1.);float cs=pow(cg*c2,5.)*smoothstep(.15,.7,dp)*smoothstep(4.5,1.,dp)*(1.-smoothstep(18.,60.,d));c+=uSunC*cs*.10*sh*Tm*(1.-F)*max(uSun.y,0.);}
   vec3 fg=fogged(c/max(A,.001),vWP);gl_FragColor=vec4(fg*A,A);}`});
 const w=new T.Mesh(g,m);w.frustumCulled=false;w.renderOrder=10;return w}
