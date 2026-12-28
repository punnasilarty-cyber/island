// Atmosphere, volumetric clouds (spread over many frames), stars, aurora, large-scale shadows.
import * as T from 'three';
import {U,GLSL,Pass,rt,pixels,clamp,smooth} from './core.js';
const B=[5.8e-6,13.5e-6,33.1e-6],Bm=9e-6;
const SCAT=`
const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6);const float BM=8e-6,RE=6371e3,RA=6431e3;
vec2 sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
vec3 scat(vec3 d,vec3 s){vec3 o=vec3(0,RE+120.,0);vec2 a=sph(o,d,RA),g=sph(o,d,RE-600.);float t1=a.y;if(g.x>0.)t1=min(t1,g.x);
 float ds=t1/14.,t=0.;vec3 R=vec3(0),M=vec3(0);float oR=0.,oM=0.,mu=dot(d,s);
 float pR=.0597*(1.+mu*mu),pM=.1194*(1.-.62)*(1.+mu*mu)/((2.+.62)*pow(1.+.62-2.*.787*mu,1.5));
 for(int i=0;i<14;i++){vec3 p=o+d*(t+ds*.5);float h=length(p)-RE,hr=exp(-h/8000.)*ds,hm=exp(-max(h,0.)/1200.)*ds;oR+=hr;oM+=hm;
  float l1=sph(p,s,RA).y,dl=l1/6.,tl=0.,lR=0.,lM=0.;bool ok=true;for(int j=0;j<6;j++){float hl=length(p+s*(tl+dl*.5))-RE;if(hl<-3000.){ok=false;break;}lR+=exp(-hl/8000.)*dl;lM+=exp(-hl/1200.)*dl;tl+=dl;}
  if(ok){vec3 a2=exp(-(BR*(oR+lR)+BM*1.1*(oM+lM)+vec3(.65,1.88,.085)*1e-6*lR*1.4));R+=a2*hr;M+=a2*hm;}t+=ds;}
 vec3 c=(R*BR*pR+M*BM*pM)*17.;c+=(R*BR)*.22;float el=max(s.y,0.)+.09;vec3 st=exp(-(BR*8000.+vec3(.65,1.88,.085)*1e-6*8000.)/el*.75)*smoothstep(-.12,.10,s.y);c+=(1.-exp(-(BR*oR+BM*oM)*.8))*st*mix(vec3(1.),vec3(.78,1.,1.38),smoothstep(.12,.5,s.y))*.46;return c;}`;
export class Sky{
 async init(r,tick){this.r=r;const im=await pixels('assets/cloud.png');tick();const d=new Uint8Array(64**3*2);for(let k=0;k<64;k++)for(let y=0;y<64;y++)for(let x=0;x<64;x++){const s=((k>>3)*64+y)*512+(k&7)*64+x,o=(k*4096+y*64+x)*2;d[o]=im.data[s*4];d[o+1]=im.data[s*4+1]}
  const n=this.noise=new T.Data3DTexture(d,64,64,64);n.format=T.RGFormat;n.minFilter=n.magFilter=T.LinearFilter;n.wrapS=n.wrapT=n.wrapR=T.RepeatWrapping;n.needsUpdate=true;
  this.lut=rt(256,128,{wrapS:T.RepeatWrapping});U.uSky.value=this.lut.texture;
  this.pLut=new Pass(`uniform vec3 uRealSun,uMoon;uniform float uNight;${SCAT}
   void main(){float v=(vUv.y-.5)*2.,e=sign(v)*v*v*1.5707963,a=(vUv.x-.5)*6.2831853;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));if(d.y<0.)d=normalize(vec3(d.x,d.y*.12,d.z));
   vec3 c=scat(d,uRealSun)+scat(d,uMoon)*.010*uNight;c+=vec3(.0028,.0050,.0105)*(1.-.55*clamp(d.y,0.,1.))*uNight;gl_FragColor=vec4(c,1.);}`,{uRealSun:U.uRealSun,uMoon:{value:new T.Vector3(0,1,0)},uNight:U.uNight});
  this.CW=2048;this.CH=640;const o={wrapS:T.RepeatWrapping};this.ca=[rt(this.CW,this.CH,o),rt(this.CW,this.CH,o)];this.cm=rt(this.CW,this.CH,o);U.uCloud.value=this.cm.texture;
  const cu=this.cu={uNo:{value:n},uCT:{value:0},uCov:{value:.5},uAmb:{value:new T.Color()},uSC:{value:new T.Color()},uL:{value:new T.Vector3()},uSky:U.uSky};
  const DENS=`precision highp sampler3D;uniform sampler3D uNo;uniform float uCT,uCov;
   float cden(vec3 p,bool fine){float h=(p.y-750.)/1050.;if(h<0.||h>1.)return 0.;vec3 q=p+vec3(uCT*11.,0,uCT*5.);
    float cv=texture(uNo,vec3(q.xz*.000042,.31)).r*.62+texture(uNo,vec3(q.xz*.000105,.77)).r*.38;cv=smoothstep(.72-uCov*.62,1.02-uCov*.42,cv*1.25);
    float b=texture(uNo,q*vec3(.00023,.00034,.00023)).r;float pr=smoothstep(0.,.07,h)*smoothstep(1.,.22+.5*cv,h);float d=b*1.15*pr-(1.-cv*.92);if(d<=0.)return 0.;
    if(fine){float dt_=texture(uNo,q*.0013+vec3(0,uCT*.004,0)).g*.62+texture(uNo,q*.0047).g*.38;dt_=mix(dt_,1.-abs(dt_*2.-1.),.35);d-=dt_*.60*(1.-d*.8)*(1.-.35*h);}return clamp(d*4.2,0.,1.);}`;
  this.pCloud=new Pass(`${DENS}uniform vec3 uAmb,uSC,uL;uniform sampler2D uSky;
   float ph(float m,float g){return(1.-g*g)/pow(1.+g*g-2.*g*m,1.5)*.0796;}
   float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){float e=vUv.y*vUv.y*1.5707963,a=(vUv.x-.5)*6.2831853;vec3 d=vec3(cos(e)*cos(a),sin(e),cos(e)*sin(a));
    float R=120000.,sy=d.y*R;float t0=-sy+sqrt(sy*sy+2.*R*750.+750.*750.),t1=-sy+sqrt(sy*sy+2.*R*1800.+1800.*1800.);t1=min(t1,t0+7000.);
    float n=36.,st=(t1-t0)/n,t=t0+st*h1(gl_FragCoord.xy),tr=1.;vec3 c=vec3(0);float m=dot(d,uL),P=mix(ph(m,.72),ph(m,-.18),.35)*9.+.35;
    for(float i=0.;i<n;i++){vec3 p=d*t;p.y+=dot(p.xz,p.xz)/(2.*R);float de=cden(p,true);if(de>.002){float l=0.,s=70.;vec3 q=p;for(int j=0;j<4;j++){q+=uL*s;l+=cden(q,false)*s;s*=1.9;}
      float od=de*st*.0105,hh=clamp((p.y-750.)/1050.,0.,1.);float be=exp(-l*.0085)*.72+exp(-l*.0017)*.30;vec3 S=uSC*P*be*(1.-.5*exp(-de*5.))+uAmb*(.45+.75*hh);float k=exp(-od);c+=tr*(1.-k)*S;tr*=k;if(tr<.01)break;}t+=st;}
    float f=exp(-t0*.000045);vec3 hz=textureLod(uSky,vec2(vUv.x,.5+.5*max(vUv.y,.12)),0.).rgb;c=mix(hz*(1.-tr),c,f);tr=mix(1.,tr,smoothstep(0.,.10,d.y)*.85+.15*step(.02,d.y));c*=smoothstep(0.,.10,d.y)*.85+.15*step(.02,d.y);gl_FragColor=vec4(c,tr);}`,cu);
  this.pMix=new Pass('uniform sampler2D a,b;uniform float k;void main(){gl_FragColor=mix(texture2D(a,vUv),texture2D(b,vUv),k);}',{a:{value:null},b:{value:null},k:{value:0}});
  this.sh=rt(512,512);U.uSh.value=this.sh.texture;
  // red: height below which the point is shaded by terrain; green: cloud light
  this.pSh=new Pass(`${GLSL}${DENS.replace('precision highp sampler3D;','')}uniform vec3 uL;
   void main(){vec2 p=(vUv-.5)*2048.;vec2 dr=normalize(uL.xz+1e-5);float k=uL.y/max(length(uL.xz),1e-3),m=-40.,t=5.;for(int i=0;i<44;i++){m=max(m,hgt(p+dr*t)-k*t);t*=1.105;}
    vec3 w=vec3(p.x,0,p.y);float s=(1100.)/max(uL.y,.12);float c=cden(w+uL*s,false)+cden(w+uL*s*1.25,false)+cden(w+uL*s*.8,false);gl_FragColor=vec4((m+40.)/500.,exp(-c*1.5),0,1);}`,{uH:U.uH,...cu,uT:U.uT});
  this.pSh.m.fragmentShader='precision highp sampler3D;\n'+this.pSh.m.fragmentShader;
  const g=new T.SphereGeometry(1,32,20);
  this.dome=new T.Mesh(g,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...U,uMoon:this.pLut.u.uMoon},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 vD;uniform vec3 uMoon;${GLSL}
   vec3 aur(vec3 d){vec3 c=vec3(0);if(d.y<.05)return c;float jt=hash2(gl_FragCoord.xy);for(float i=jt*.5;i<14.;i+=.5){float h=.8+i*.055;vec2 p=d.xz/(d.y+.25)*h;float n=vno(p*1.6+vec2(uT*.03,i*.01))-.5;float r=abs(sin(p.x*2.1+n*4.+uT*.05)+n*.8);float b=exp(-r*7.)*smoothstep(0.,.4,vno(p*vec2(7.,1.)+uT*.12));c+=b*mix(vec3(.08,1.,.45),vec3(.55,.15,.9),i/14.)*exp(-i*.13);}return c*.033*smoothstep(.05,.3,d.y);}
   void main(){vec3 d=normalize(vD);vec3 c=skyAt(d);float m=dot(d,uRealSun);vec3 ex=exp(-vec3(.06,.13,.32)*1./max(d.y+.06,.03));
    c+=ex*(smoothstep(.99996,.99999,m)*60.+pow(max(m,0.),1800.)*1.6)*step(-.02,d.y);
    if(uNight>.01&&d.y>0.){vec3 q=d*190.;vec3 i=floor(q);float h=hash2(i.xy+i.z*37.);vec3 f=fract(q)-.5;float s=smoothstep(.35,.0,length(f))*step(.9935,h);c+=s*(.25+.75*fract(h*917.))*.55*uNight*mix(vec3(1.,.85,.7),vec3(.75,.88,1.),fract(h*331.))*(.7+.3*sin(uT*3.+h*900.))*smoothstep(0.,.2,d.y);
     float mw=exp(-pow(dot(d,normalize(vec3(.5,.4,-.75)))*3.2,2.));c+=mw*fb3(d.xz*7.+d.y*5.)*vec3(.011,.012,.019)*uNight;
     float mm=dot(d,uMoon);float md=smoothstep(.99985,.99992,mm);c+=md*vec3(1.05,1.,.9)*(.55+.45*fb3(d.xy*260.))*1.1*uNight+pow(max(mm,0.),900.)*vec3(.10,.12,.17)*uNight;
     c+=aur(d)*uAurora*uNight;}
    if(d.y>.02){vec2 ci=d.xz/(d.y+.12);float a1=fb3(ci*vec2(.55,1.9)+uT*.0012),a2=fb3(ci*vec2(2.3,8.)+a1*3.+uT*.002),pt=smoothstep(.42,.75,vno(ci*.6+4.)*.6+a1*.5);float cd=smoothstep(.42,.86,a1*.55+a2*.55)*pt*smoothstep(.02,.25,d.y)*.55;float mm2=max(dot(d,uSun),0.);c=mix(c,uSunC*(.075+.20*pow(mm2,8.))*(.35+.65*smoothstep(-.1,.3,uSun.y))+c*.72,cd);}
    vec4 k=cloudAt(d);c=c*k.a+k.rgb;gl_FragColor=vec4(c,1.);}`}));this.dome.frustumCulled=false;this.dome.renderOrder=5;
  this.i=0;this.cur=0;this.f=0;this.blend=1}
 /** t: hour of day 0..24 */
 setTime(t,cov){const a=(t-6)/12*Math.PI,s=U.uRealSun.value;s.set(Math.cos(a)*.86,Math.sin(a)*.94-.05,Math.sin(a)*-.42+.16).normalize();
  const moon=this.pLut.u.uMoon.value.set(-s.x*.8,Math.abs(s.y)*.55+.42,.46).normalize();const n=U.uNight.value=smooth(.02,-.16,s.y);
  const isMoon=s.y<-.055,L=U.uSun.value.copy(isMoon?moon:s);if(!isMoon&&L.y<.035){L.y=.035;L.normalize()}
  const y=Math.max(s.y,-.02),am=1/(y+.15*Math.pow(93.885-Math.acos(y)*57.3,-1.253)||1),tr=b=>Math.exp(-(b*8000*.95+Bm*1.1*1200)*Math.min(am,17));
  const c=U.uSunC.value;if(isMoon)c.setRGB(.34,.46,.75).multiplyScalar(.15*smooth(-.055,-.17,s.y));else c.setRGB(tr(B[0]),tr(B[1]),tr(B[2])).multiplyScalar(5.5*smooth(-.055,.03,s.y));
  const k=Math.max(0,s.y),d=smooth(-.12,.25,s.y);this.amb={sky:new T.Color(.45,.56,.80).lerp(new T.Color(.56,.50,.66),1-smooth(.05,.4,s.y)).multiplyScalar(1.05*d+.0).add(new T.Color(.012,.02,.042)),ground:new T.Color(.30,.25,.17).multiplyScalar(.75*d).add(new T.Color(.006,.008,.014))};
  this.cu.uL.value.copy(L);this.cu.uSC.value.copy(c).multiplyScalar(.5);this.cu.uAmb.value.copy(this.amb.sky).multiplyScalar(.50).lerp(new T.Color(1,1,1).multiplyScalar(.33*d+.008),.5);this.cu.uCov.value=cov}
 update(all){const r=this.r,auto=r.autoClear;r.autoClear=false;this.cu.uCT.value=U.uT.value;if(all||this.f%3==0)this.pLut.render(r,this.lut);
  const SL=all?1:44;const t=this.ca[1-this.cur];const w=Math.ceil(this.CW/SL);t.scissorTest=!all;t.scissor.set(this.i*w,0,w,this.CH);this.pCloud.render(r,t);t.scissorTest=false;
  if(++this.i>=SL){this.i=0;this.cur=1-this.cur;this.blend=0}
  // while the hidden buffer refills, fade from the previous image to the finished one
  const u=this.pMix.u;this.blend=all?1:Math.min(1,this.blend+1/SL);if(all){u.a.value=u.b.value=this.ca[this.cur].texture;u.k.value=1;this.pMix.render(r,this.cm);this.hold=null}
  else{u.a.value=this.ca[this.cur].texture;u.k.value=0;if(this.blend<=1/SL+1e-6){}if(!this.fade){this.fade=rt(this.CW,this.CH,{wrapS:T.RepeatWrapping})}
   u.a.value=this.cm.texture;u.b.value=this.ca[this.cur].texture;u.k.value=.06;this.pMix.render(r,this.fade);const x=this.cm;this.cm=this.fade;this.fade=x;U.uCloud.value=this.cm.texture}
  const q=all?1:8,h=512/q,j=this.f%q;this.sh.scissorTest=!all;this.sh.scissor.set(0,j*h,512,h);this.pSh.render(r,this.sh);this.sh.scissorTest=false;
  this.f++;r.setRenderTarget(null);r.autoClear=auto}
}
