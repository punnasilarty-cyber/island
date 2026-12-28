// Grass, flowers, trees, bushes and rocks.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {U,W,GLSL,patch,rt,rng,height,normal,mask,clamp,smooth} from './core.js';
import {rockMaterial} from './terrain.js';
/** Models are stored as base64 inside JSON. */
export const model=async n=>{const j=await(await fetch(`assets/${n}.json`)).json();return new GLTFLoader().parseAsync(Uint8Array.from(atob(j.glb),c=>c.charCodeAt(0)).buffer,'')};
const TL=new T.TextureLoader();export const tex=(u,srgb,rep)=>TL.loadAsync('assets/'+u).then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t});
const GCOV=`float gcov(vec2 p,out float H){H=hgt(p);vec3 n=tnor(p);vec4 m=texture2D(uM,wuv(p));float s=1.-n.y;
 return smoothstep(2.6,4.6,H+vno(p*.3)*1.6)*(1.-smoothstep(.17,.27,s+(fb3(p*.043)-.5)*.1))*(1.-smoothstep(.2,.5,m.r))*(1.-smoothstep(200.,270.,H))*(1.-.55*smoothstep(.5,.95,m.b));}`;
function clump(blades,segs,spread,seed,w){const r=rng(seed),p=[],ix=[];for(let b=0;b<blades;b++){const a=r()*6.28,q=Math.sqrt(r())*spread,ox=Math.cos(a)*q,oz=Math.sin(a)*q,f=r()*6.28,k=p.length/4,hh=.6+r()*.7,ww=w*(.7+r()*.6);
  for(let i=0;i<=segs;i++){const t=i/segs,y=t*hh,wd=ww*(1-t*t*.92)*.5;const bend=.28*hh*t*t;const cx=ox+Math.sin(f)*bend,cz=oz+Math.cos(f)*bend;
   if(i<segs){p.push(cx+Math.cos(f)*wd,y,cz-Math.sin(f)*wd,f,cx-Math.cos(f)*wd,y,cz+Math.sin(f)*wd,f)}else p.push(cx,y,cz,f)}
  for(let i=0;i<segs-1;i++){const o=k+i*2;ix.push(o,o+1,o+2,o+1,o+3,o+2)}const o=k+(segs-1)*2;ix.push(o,o+1,o+2)}
 const g=new T.InstancedBufferGeometry(),P=new Float32Array(p.length/4*3),F=new Float32Array(p.length/4);for(let i=0;i<F.length;i++){P.set(p.slice(i*4,i*4+3),i*3);F[i]=p[i*4+3]}
 g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(P.slice(),3));g.setAttribute('aF',new T.BufferAttribute(F,1));g.setIndex(ix);return g}
function field(scene,g,n,L,o){const r=rng(L*7|0),a=new Float32Array(n*4);for(let i=0;i<n;i++){a[i*4]=r()*L;a[i*4+1]=r()*L;a[i*4+2]=r();a[i*4+3]=r()}g.setAttribute('aI',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;
 const wrap=`vec2 cc=cameraPosition.xz+uCf*${(L*.36).toFixed(2)};vec2 q=aI.xy+floor((cc-aI.xy)/${L.toFixed(1)}+.5)*${L.toFixed(1)};float gd=length(q-cameraPosition.xz);float hY,cv=gcov(q,hY);float nc=smoothstep(.7,2.4,length(vec2(gd,max(0.,cameraPosition.y-hY-.6))));`;
 const m=patch(new T.MeshLambertMaterial({side:T.DoubleSide}),{key:'g'+L+o.flower,tree:1,vHead:'attribute float aF;attribute vec4 aI;varying float vT;varying vec4 vI;'+GCOV,
  vNormal:'vec3 objectNormal=normalize(tnor(aI.xy)+vec3(0.,1.,0.));',
  vBegin:o.flower?`${wrap}float fl=smoothstep(.48,.60,vno(q*.035+31.))*step(aI.z,.85);float s=step(.5,cv)*fl*(1.-smoothstep(${(L*.36).toFixed(1)},${(L*.48).toFixed(1)},length(q-cc)));
    float ca=cos(aI.w*6.28),sa=sin(aI.w*6.28);vec3 b=position*s*nc*(.8+.5*aI.z);b.xz=mat2(ca,sa,-sa,ca)*b.xz;float gu=vno(q*.07-uT*vec2(.9,.6));b.xz+=vec2(.8,.5)*gu*.12*position.y;
    vec3 transformed=vec3(q.x+b.x,hY+b.y-.02,q.y+b.z);objectNormal=vec3(0,1,0);vNormal=normalMatrix*objectNormal;vT=aF;vI=aI;`
  :`${wrap}float keep=step(aI.z,cv*1.02);float s=keep*(1.-smoothstep(${(L*.40).toFixed(1)},${(L*.5).toFixed(1)},length(q-cc)))*${o.near?`smoothstep(${o.near-6}.,${o.near}.,gd)`:'1.'};
    float hv=mix(.36,.84,vno(q*.055+3.))*mix(1.,.42,smoothstep(.35,.8,texture2D(uM,wuv(q)).b))*mix(.7,1.25,aI.w)*mix(1.,.55,smoothstep(100.,220.,hY))*mix(.45,1.,smoothstep(3.,8.,hY))*(1.+smoothstep(.62,.8,vno(q*.021+50.))*.7);
    float ca=cos(aI.w*47.),sa=sin(aI.w*47.);vec3 b=position*vec3(1.,hv,1.);b.xz=mat2(ca,sa,-sa,ca)*b.xz;float t=clamp(position.y,0.,1.3);
    float gu=vno(q*.045-uT*vec2(.85,.55)),gs=vno(q*.6-uT*vec2(1.9,1.3));vec2 wd=normalize(vec2(.85,.55));b.xz+=wd*(gu*gu*.62+gs*.13-.05)*t*t*hv;b.y-=gu*gu*.16*t*hv;
    vec2 pd=q+b.xz-uPl.xz;float pl=1.-smoothstep(.15,.85,length(pd));pl*=step(abs(hY-uPl.y),1.);b.xz+=normalize(pd+1e-4)*pl*.42*t;b.y*=1.-pl*.62;
    b*=s*nc;vec3 transformed=vec3(q.x+b.x,hY+b.y-.03,q.y+b.z);vec3 tn=tnor(q);objectNormal=normalize(tn+vec3(sin(aF+aI.w*47.),0.,cos(aF+aI.w*47.))*.33);vNormal=normalMatrix*objectNormal;vT=t;vI=aI;`,
  fHead:'varying float vT;varying vec4 vI;',
  fColor:o.flower?`vec3 fc=vI.w<.36?vec3(.86,.84,.78):vI.w<.62?vec3(.80,.55,.06):vI.w<.84?vec3(.42,.24,.72):vec3(.72,.12,.10);diffuseColor.rgb=vT<.5?vec3(.09,.15,.03):vT<1.5?fc:vec3(.65,.42,.05);`
   :`vec3 gc=gTint(vWP.xz)*mix(vec3(.88,.95,.9),vec3(1.18,1.08,.85),vI.w);gc=mix(gc,vec3(.36,.31,.13),step(.90,vI.z*1.02+vI.w*.05)*.6);diffuseColor.rgb=gc*mix(${o.near?'.62':'.36'},1.42,clamp(vT,0.,1.));`,
  fNormal:`normal=normalize(vNormal);`,
  fLight:`{vec3 vd=normalize(vWP-cameraPosition);float bl=pow(max(dot(vd,uSun),0.),5.)*.9+.10;float ss_=farSh(vWP);float lit=clamp(dot(reflectedLight.directDiffuse,vec3(.4))/max(dot(diffuseColor.rgb*uSunC*uSss,vec3(.13)),1e-4),0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.15,.55)*uSunC*uSss*bl*ss_*lit*.5*clamp(vT,0.,1.);reflectedLight.indirectDiffuse*=mix(.55,1.05,clamp(vT,0.,1.));}`});
 const x=new T.Mesh(g,m);x.frustumCulled=false;x.receiveShadow=true;x.userData.max=n;scene.add(x);return x}
function flowerGeo(){const p=[],f=[],ix=[];const add=(a,k)=>{const o=p.length/3;for(const v of a){p.push(...v);f.push(k)}for(let i=1;i<a.length-1;i++)ix.push(o,o+i,o+i+1)};
 const r=rng(5);for(let b=0;b<5;b++){const x=(r()-.5)*.5,z=(r()-.5)*.5,h=.34+r()*.26,s=.034+r()*.018;add([[x-.006,0,z],[x+.006,0,z],[x,h,z]],0);for(let k=0;k<6;k++){const a=k/6*6.28,c=Math.cos,q=Math.sin;add([[x,h,z],[x+c(a-.42)*s*.8,h+.012,z+q(a-.42)*s*.8],[x+c(a)*s*1.25,h+.018,z+q(a)*s*1.25],[x+c(a+.42)*s*.8,h+.012,z+q(a+.42)*s*.8]],1)}
  add([0,1,2,3,4].map(k=>[x+Math.cos(k*1.256)*s*.33,h+.014,z+Math.sin(k*1.256)*s*.33]),2)}
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));g.setAttribute('aF',new T.Float32BufferAttribute(f,1));g.setIndex(ix);return g}

const KIND=['pineA','pineB','oak','aspen'],LEAF={pineA:'pine',pineB:'pine',oak:'oak',aspen:'aspen',bush:'ash'},BARK={pineA:'pine',pineB:'pine',oak:'oak',aspen:'birch',bush:'oak'};
const TINT={pineA:[.62,.60,.62],pineB:[.55,.55,.62],oak:[.66,.56,.52],aspen:[.82,.74,.62],bush:[.60,.54,.50]};
const SIZE={pineA:[9,14],pineB:[11,21],oak:[13,12],aspen:[11,13]};
export class Plants{
 /** Hide or restore a felled tree in the distant batch. */
 setCut(t,c){const a=this.imp.geometry.attributes.aP;a.setW(t.id,c?0:t.s);a.needsUpdate=true}
 async init(scene,r,tick){this.scene=scene;const gl=await model('trees');tick();const names=['pine','oak','aspen','ash'],bk=['pine','oak','birch'];
  const L={},B={};await Promise.all([...names.map(n=>tex(`leaf_${n}.webp`,true).then(t=>{L[n]=t;tick()})),...bk.map(n=>Promise.all([tex(`bark_${n}_c.webp`,true,true),tex(`bark_${n}_n.webp`,false,true)]).then(t=>{B[n]=t;tick()}))]);
  const geo=n=>{let g;gl.scene.traverse(o=>{if(o.name===n&&o.geometry)g=o.geometry});return g};
  this.near={};const sway=(k,amt)=>`vec3 transformed=position;{vec3 ip=vec3(instanceMatrix[3]);float ph=ip.x*.13+ip.z*.17;float hh=max(position.y,0.);float g=vno(ip.xz*.02-uT*vec2(.35,.22));float w=(sin(uT*1.15+ph)*.5+.6)*g*hh*hh*${amt};transformed.x+=w*.85;transformed.z+=w*.5;${k?'transformed+=vec3(sin(uT*3.1+position.x*2.+ph),sin(uT*2.7+position.z*2.3+ph)*.6,cos(uT*2.9+position.y*1.7))*.035*(.4+g*1.5);':''}}`;
  for(const k of[...KIND,'bush']){const c=TINT[k],cap=k==='bush'?420:260,am=k==='bush'?.03:.0011;
   const wm=patch(new T.MeshLambertMaterial({map:B[BARK[k]][0]}),{key:'wood'+(k==='bush'),vBegin:sway(0,am),fColor:'float cd_=length(vWP.xz-cameraPosition.xz);if(cd_<2.4&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(.9,2.4,cd_))discard;diffuseColor.rgb*=.85;'});
   const lm=patch(new T.MeshLambertMaterial({map:L[LEAF[k]],alphaTest:.42,side:T.DoubleSide,color:new T.Color(...c)}),{key:'leaf'+k,vBegin:sway(1,am),vHead:'varying float vR,vHt;',vEnd:`vR=hash2(vec2(instanceMatrix[3].x,instanceMatrix[3].z));vHt=clamp(length(position.xz)/${((SIZE[k]||[2.6])[0]*.36).toFixed(2)}*.75+position.y/${(SIZE[k]||[0,2])[1].toFixed(1)}*.45,0.,1.);`,fHead:'varying float vR,vHt;',
    fColor:`float cd_=length(vWP-cameraPosition);if(cd_<3.2&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(1.2,3.2,cd_))discard;diffuseColor.rgb*=mix(vec3(.80,.88,.85),vec3(1.22,1.10,.88),vR);`,fNormal:'normal=normalize(vNormal);',
    fLight:`{vec3 vd=normalize(vWP-cameraPosition);float bl=pow(max(dot(vd,uSun),0.),3.)*.85+.22;float lit=clamp(dot(reflectedLight.directDiffuse,vec3(.4))/max(dot(diffuseColor.rgb*uSunC*uSss,vec3(.13)),1e-4),0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.1,.6)*uSunC*uSss*bl*farSh(vWP)*.30*(.2+.8*lit);float ca_=mix(.30,1.08,smoothstep(.15,.9,vHt));reflectedLight.indirectDiffuse*=ca_;reflectedLight.directDiffuse*=mix(.6,1.05,ca_);}`});
   const mk=(n,m)=>{const x=new T.InstancedMesh(geo(k+'_'+n),m,cap);x.count=0;x.castShadow=x.receiveShadow=true;x.frustumCulled=false;x.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(x);return x};
   this.near[k]={wood:mk('wood',wm),leaf:mk('leaf',lm),cap}}
  this.trees=W.data.trees.map(t=>({x:t[0],z:t[1],k:t[2],s:t[3],r:t[4],y:height(t[0],t[1])-.12}));this.grid(this.trees,'tg');
  this.impostors(r,geo,L,B);this.scatter();
  this.grass=[field(scene,clump(10,2,.40,3,.026),34000,46,{}),field(scene,clump(5,2,.85,8,.085),32000,168,{near:19})];this.flowers=field(scene,flowerGeo(),7000,60,{flower:1});
  this.ferns(scene);this.last=new T.Vector3(1e9,0,0);this.R=78}
 /** Woodland floor: arching ferns, drawn in the shade of the trees. */
 ferns(scene){const c=document.createElement('canvas');c.width=128;c.height=512;const g=c.getContext('2d');g.fillStyle='rgb(60,92,28)';g.strokeStyle='rgb(70,84,34)';g.lineWidth=5;g.beginPath();g.moveTo(64,512);g.lineTo(64,6);g.stroke();for(let i=0;i<34;i++){const y=500-i*14.6,t=i/34,l=58*Math.sin(Math.min(1,t*3.2+.25)*1.5708)*(1-t*.93);for(const s of[-1,1]){g.fillStyle=`rgb(${52+t*36+(i%3)*7},${88+t*44+(i%2)*10},${24+t*14})`;g.beginPath();g.moveTo(64,y);g.quadraticCurveTo(64+s*l*.5,y-16,64+s*l,y-9);g.quadraticCurveTo(64+s*l*.5,y+7,64,y+5);g.fill()}}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const p=[],u=[],n=[],ix=[],r=rng(12);for(let f=0;f<8;f++){const a=f/8*6.283+r()*.5,L=.75+r()*.4,h=.55+r()*.3;for(let i=0;i<=5;i++){const q=i/5,d=q*L,y=h*(1.9*q-1.55*q*q),w=.125*(1-.2*q);for(const s of[-1,1]){p.push(Math.cos(a)*d-Math.sin(a)*w*s,y-Math.abs(s)*.0+.02,Math.sin(a)*d+Math.cos(a)*w*s);u.push(s*.5+.5,q);n.push(Math.cos(a)*.4,1,Math.sin(a)*.4)}if(i<5){const o=p.length/3-2;ix.push(o,o+1,o+2,o+1,o+3,o+2)}}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(n,3));G.setAttribute('uv',new T.Float32BufferAttribute(u,2));G.setIndex(ix);
  const m=patch(new T.MeshLambertMaterial({map:t,alphaTest:.45,side:T.DoubleSide}),{key:'fern',tree:1,vBegin:'vec3 transformed=position;{vec3 ip=vec3(instanceMatrix[3]);float hh=length(position.xz);transformed.y+=sin(uT*1.7+ip.x*3.+position.x*3.)*.035*hh;transformed.x+=vno(ip.xz*.05-uT*.5)*.10*position.y;}',fNormal:'normal=normalize(vNormal);',fLight:'reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.1,.5)*uSunC*uSss*(.08+.3*pow(max(dot(normalize(vWP-cameraPosition),uSun),0.),3.))*farSh(vWP);'});
  const x=this.ferns_=new T.InstancedMesh(G,m,900);x.count=0;x.receiveShadow=true;x.frustumCulled=false;x.count_=1;scene.add(x);
  const R=rng(77),o=[],nn=new T.Vector3();for(let i=0;i<60000&&o.length<15000;i++){const X=(R()-.5)*1700,Z=(R()-.5)*1700,y=height(X,Z);if(y<4||y>190||mask(X,Z,0)>.22)continue;const d=mask(X,Z,2);if(R()>smooth(.30,.85,d)+.02)continue;normal(X,Z,nn);if(nn.y<.8)continue;o.push({x:X,z:Z,y,s:.6+R()*.75,r:R()})}this.grid(o,'fg')}
 grid(a,n){const g=this[n]=new Map();for(const t of a){const k=(Math.floor(t.x/32)+50)*200+Math.floor(t.z/32)+50;(g.get(k)||g.set(k,[]).get(k)).push(t)}}
 around(n,x,z,r,f){const g=this[n];for(let i=Math.floor((x-r)/32);i<=Math.floor((x+r)/32);i++)for(let j=Math.floor((z-r)/32);j<=Math.floor((z+r)/32);j++){const c=g.get((i+50)*200+j+50);if(c)for(const t of c)f(t)}}
 impostors(r,geo,L,B){const C=8,Q=256,o={type:T.UnsignedByteType,depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4};const at=rt(C*Q,4*Q,o),an=rt(C*Q,4*Q,o);
  const s=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,100),pc=r.getClearColor(new T.Color()).clone(),pa=r.getClearAlpha();
  const mat=(t,c,n,leaf)=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:t},c:{value:new T.Color(...c)}},vertexShader:'varying vec2 u;varying vec3 n;void main(){u=uv;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D t;uniform vec3 c;varying vec2 u;varying vec3 n;void main(){vec4 q=texture2D(t,u);${leaf?'if(q.a<.4)discard;':''}gl_FragColor=${n?'vec4(normalize(n)*.5+.5,1.)':'vec4(sqrt(q.rgb*c),1.)'};}`});
  for(const[target,n]of[[at,0],[an,1]]){r.setRenderTarget(target);r.setClearColor(n?0x80ff80:0x2a3416,0);r.clear();const ac=r.autoClear;r.autoClear=false;
   KIND.forEach((k,row)=>{const[w,h]=SIZE[k];const a=new T.Mesh(geo(k+'_wood'),mat(B[BARK[k]][0],[.85,.85,.85],n,0)),b=new T.Mesh(geo(k+'_leaf'),mat(L[LEAF[k]],TINT[k],n,1));s.clear();s.add(a,b);cam.left=-w/2;cam.right=w/2;cam.bottom=0;cam.top=h;cam.updateProjectionMatrix();
    for(let i=0;i<C;i++){const t=i/C*6.28318;cam.position.set(Math.cos(t)*40,0,Math.sin(t)*40);cam.lookAt(0,0,0);target.viewport.set(i*Q,row*Q,Q,Q);target.scissor.set(i*Q,row*Q,Q,Q);target.scissorTest=true;r.setRenderTarget(target);r.render(s,cam)}});r.autoClear=ac}
  r.setRenderTarget(null);r.setClearColor(pc,pa);
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const n=this.trees.length,A=new Float32Array(n*4),D=new Float32Array(n*3);this.trees.forEach((t,i)=>{A.set([t.x,t.y,t.z,t.s],i*4);D.set([t.k,t.r,0],i*3)});g.setAttribute('aP',new T.InstancedBufferAttribute(A,4));g.setAttribute('aD',new T.InstancedBufferAttribute(D,3));g.instanceCount=n;
  this.uR={value:78};
  const m=patch(new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.3}),{key:'imp',uniforms:{uA:{value:at.texture},uB:{value:an.texture},uR:this.uR},
   vHead:'attribute vec4 aP;attribute vec3 aD;varying vec2 vU;varying float vR,vFd;varying vec2 vRt;uniform float uR;',
   vBegin:`vec2 sz=aD.x<.5?vec2(9.,14.):aD.x<1.5?vec2(11.,21.):aD.x<2.5?vec2(13.,12.):vec2(11.,13.);vec3 tc=cameraPosition-aP.xyz;float dd=length(tc.xz);vec2 f2=tc.xz/max(dd,.01);vec3 rt_=vec3(f2.y,0.,-f2.x);
    vec3 up=normalize(vec3(0,1,0)-vec3(f2.x,0.,f2.y)*clamp(tc.y/max(dd,1.),0.,.9)*.75);vFd=smoothstep(uR-9.,uR+3.,dd);float vis=step(uR-10.,dd);
    vec3 transformed=aP.xyz+(rt_*position.x*sz.x+up*position.y*sz.y)*aP.w*vis;float ro=aD.y*6.28318;float an_=atan(f2.y,f2.x)+ro;float fr=floor(mod(an_/6.28318*8.+.5,8.));vU=vec2((fr+position.x*.98+.5)/8.,(aD.x+position.y*.985+.006)/4.);vR=hash2(aP.xz);vRt=vec2(cos(ro),sin(ro));`,
   fHead:'uniform sampler2D uA,uB;varying vec2 vU;varying float vR,vFd;varying vec2 vRt;vec3 iN;',
   fColor:`float dz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(vFd<=dz)discard;vec4 ic=texture2D(uA,vU);float md=length(fwidth(vU*vec2(2048.,1024.)));float al=ic.a*(1.+max(0.,log2(max(md,1.)))*.32);if(al<.42)discard;
    diffuseColor.rgb=ic.rgb/max(ic.a,.35);diffuseColor.rgb*=diffuseColor.rgb;diffuseColor.rgb*=mix(vec3(.80,.88,.85),vec3(1.22,1.10,.88),vR)*.86;vec3 b_=texture2D(uB,vU).rgb*2.-1.;iN=normalize(vec3(b_.x*vRt.x+b_.z*vRt.y,b_.y+.25,-b_.x*vRt.y+b_.z*vRt.x));`,
   fNormal:'normal=normalize((viewMatrix*vec4(iN,0.)).xyz);',
   fLight:`{vec3 vd=normalize(vWP-cameraPosition);float bl=pow(max(dot(vd,uSun),0.),3.)*.8+.2;reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.1,.6)*uSunC*uSss*bl*farSh(vWP)*.2;reflectedLight.indirectDiffuse*=.55+.5*fract(vU.y*4.);}`});
  const x=this.imp=new T.Mesh(g,m);x.frustumCulled=false;this.scene.add(x)}
 scatter(){const r=rng(99),near=(x,z)=>[...W.data.beacons.map(b=>[b[1],b[2]]),W.data.start].some(b=>Math.hypot(b[0]-x,b[1]-z)<17),n=new T.Vector3();
  this.bushes=[];for(let i=0;i<9000&&this.bushes.length<3600;i++){const x=(r()-.5)*1800,z=(r()-.5)*1800,y=height(x,z);if(y<4.5||y>200||near(x,z)||mask(x,z,0)>.15)continue;normal(x,z,n);if(n.y<.86||r()>.25+mask(x,z,2)*1.1)continue;this.bushes.push({x,z,y:y-.1,s:.6+r()*.95,r:r()})}
  this.grid(this.bushes,'bg');
  this.rocks=[];for(let i=0;i<30000&&this.rocks.length<3000;i++){const x=(r()-.5)*1900,z=(r()-.5)*1900,y=height(x,z);if(y<-1.5||near(x,z)||mask(x,z,0)>.12)continue;normal(x,z,n);const want=(y<4?.30:.05)+smooth(.93,.72,n.y)*.8+smooth(130,220,y)*.3;if(n.y<.6||r()>want)continue;const big=r();const s=big>.93?1.6+r()*2.6:big>.55?.5+r()*.8:.16+r()*.3;this.rocks.push({x,z,y:y-s*.22,s,r:r(),v:r()*3|0,t:r()})}
  this.grid(this.rocks,'rg');this.rm=[];const mt=rockMaterial('vec3(1.)','.42');
  for(let v=0;v<3;v++){const g=new T.IcosahedronGeometry(1,5),p=g.attributes.position,q=new T.Vector3(),R=rng(v+40),pl=[];for(let k=0;k<13;k++)pl.push([new T.Vector3(R()-.5,(R()-.5)*.9,R()-.5).normalize(),.55+R()*.35]);
   for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);let d=1;for(const[a,b]of pl){const c=q.dot(a);if(c>.05)d=Math.min(d,b/c)}d*=1+.05*Math.sin(q.x*9+v)*Math.sin(q.y*11)*Math.sin(q.z*10+v*2)+.02*Math.sin(q.x*27)*Math.sin(q.z*23+q.y*19);q.multiplyScalar(d);p.setXYZ(i,q.x*1.15,q.y*.8,q.z)}
   g.computeVertexNormals();const x=new T.InstancedMesh(g,mt,240);x.count=0;x.castShadow=x.receiveShadow=true;x.frustumCulled=false;this.scene.add(x);this.rm.push(x)}}
 quality(q){const n=[.32,.62,1,1][q];this.ferns_.count_=[.4,.7,1,1][q];this.grass[0].geometry.instanceCount=this.grass[0].userData.max*n|0;this.grass[1].geometry.instanceCount=this.grass[1].userData.max*n|0;this.flowers.geometry.instanceCount=7000*n|0;this.R=[46,62,80,104][q];this.uR.value=this.R;this.last.x=1e9}
 update(c,f){if(Math.hypot(c.x-this.last.x,c.z-this.last.z)<4)return;this.last.copy(c);const m=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),p=new T.Vector3(),s=new T.Vector3();
  const put=(set,t)=>{const n=set.wood.count;if(n>=set.cap)return;m.compose(p.set(t.x,t.y,t.z),q.setFromAxisAngle(Y,t.r*6.28318),s.setScalar(t.s));set.wood.setMatrixAt(n,m);set.leaf.setMatrixAt(n,m);set.wood.count=set.leaf.count=n+1};
  for(const k in this.near)this.near[k].wood.count=this.near[k].leaf.count=0;const R=this.R+4;
  this.around('tg',c.x,c.z,R,t=>{if(!t.cut&&(t.x-c.x)**2+(t.z-c.z)**2<R*R)put(this.near[KIND[t.k]],t)});
  this.around('bg',c.x,c.z,R*1.1,t=>{if(!t.cut&&(t.x-c.x)**2+(t.z-c.z)**2<R*R*1.2)put(this.near.bush,t)});
  for(const k in this.near)this.near[k].wood.instanceMatrix.needsUpdate=this.near[k].leaf.instanceMatrix.needsUpdate=true;
  {const x=this.ferns_;x.count=0;const RF=44;this.around('fg',c.x,c.z,RF,t=>{if(x.count>=900||t.r>x.count_||(t.x-c.x)**2+(t.z-c.z)**2>RF*RF)return;m.compose(p.set(t.x,t.y-.03,t.z),q.setFromAxisAngle(Y,t.r*40),s.setScalar(t.s));x.setMatrixAt(x.count++,m)});x.instanceMatrix.needsUpdate=true}
  for(const x of this.rm)x.count=0;const e=new T.Euler();this.around('rg',c.x,c.z,150,t=>{const x=this.rm[t.v],d=Math.hypot(t.x-c.x,t.z-c.z);if(t.cut||x.count>=240||d>30+t.s*70)return;m.compose(p.set(t.x,t.y,t.z),q.setFromEuler(e.set((t.t-.5)*.7,t.r*6.28,(t.r-.5)*.6)),s.set(t.s,t.s*(.7+t.t*.6),t.s*(.8+t.r*.4)));x.setMatrixAt(x.count++,m)});for(const x of this.rm)x.instanceMatrix.needsUpdate=true}
 /** Push a circle out of trunks and big rocks; returns standing height bonus. */
 collide(p,r){let top=-1e9;this.around('tg',p.x,p.z,3,t=>{if(t.cut)return;const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz),m=r+.28*t.s;if(d<m&&p.y<t.y+8&&d>1e-4){p.x=t.x+dx/d*m;p.z=t.z+dz/d*m}});
  this.around('rg',p.x,p.z,6,t=>{if(t.cut||t.s<.7)return;const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz),R=t.s*.92;if(d>R+r)return;const h=t.y+t.s*(.7+t.t*.6)*.66*Math.sqrt(Math.max(0,1-(d/(R+r))**2));if(p.y>h-.45)top=Math.max(top,h);else if(d>1e-4){p.x=t.x+dx/d*(R+r);p.z=t.z+dz/d*(R+r)}});return top}
}
