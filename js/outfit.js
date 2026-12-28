// Tailors the traveller's clothes around the rigged body at load time.
import * as T from 'three';
import {smooth,clamp,lerp} from './core.js';
const C={tunic:[.050,.062,.052],trim:[.36,.22,.07],pants:[.045,.034,.026],boot:[.060,.030,.016],leather:[.085,.042,.020],red:[.235,.034,.022],skin:[.56,.34,.23],hair:[.035,.020,.013],scarf:[.055,.045,.040]};
export function dress(o,mat,cloth){const ms=[];o.traverse(m=>{if(m.isSkinnedMesh)ms.push(m)});const base=ms[0],sk=base.skeleton;
 const V=[];for(const m of ms){const p=m.geometry.attributes.position,i=m.geometry.attributes.skinIndex,w=m.geometry.attributes.skinWeight;for(let k=0;k<p.count;k++)V.push({x:p.getX(k),y:p.getY(k),z:p.getZ(k),b:[i.getX(k),i.getY(k),i.getZ(k),i.getW(k)],w:[w.getX(k),w.getY(k),w.getZ(k),w.getW(k)]})}
 // spatial buckets for nearest-vertex lookups
 const G=new Map(),q=.06,key=(x,y,z)=>Math.floor(x/q)*73856093^Math.floor(y/q)*19349663^Math.floor(z/q)*83492791;for(const v of V){const k=key(v.x,v.y,v.z);(G.get(k)||G.set(k,[]).get(k)).push(v)}
 const nearest=(x,y,z)=>{for(let r=1;r<6;r++){let b=null,d=1e9;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){const c=G.get(key(x+i*q,y+j*q,z+k*q));if(c)for(const v of c){const e=(v.x-x)**2+(v.y-y)**2+(v.z-z)**2;if(e<d){d=e;b=v}}}if(b)return b}return V[0]};
 const slice=(ax,v,f,t=.022)=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of V){if(Math.abs(p[ax]-v)>t||!f(p))continue;const u=ax==='y'?p.x:p.y;a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,p.z);d=Math.max(d,p.z)}return b<a?null:[(a+b)/2,(c+d)/2,(b-a)/2,(d-c)/2]};
 const pel=sk.bones.findIndex(b=>b.name==='pelvis');
 /** rings: {c:[x,y,z],r:[a,b],axis:'y'|'x',col,pel} */
 const loft=(rings,seg,opt={})=>{const n=rings.length,pos=[],col=[],ix=[],W=[];rings.forEach((R,i)=>{for(let k=0;k<seg;k++){const a=k/seg*6.28318,c=Math.cos(a),s=Math.sin(a);let e=1;if(opt.fold)e+=opt.fold(i/(n-1),a);const sq=R.sq||0,f=1+sq*(Math.abs(c*s)*2)*.12;const x=c*R.r[0]*e*f,z=s*R.r[1]*e*f;
   const P=R.bk&&s<0?[R.c[0]+x,R.c[1]+R.dy(a),R.c[2]+z*(1+R.bk*7)]:R.axis==='x'?[R.c[0],R.c[1]+x,R.c[2]+z]:[R.c[0]+x,R.c[1]+(R.dy?R.dy(a):0),R.c[2]+z];pos.push(...P);col.push(...(typeof R.col==='function'?R.col(a):R.col));const v=nearest(P[0],R.wy??P[1],P[2]);const m=new Map();v.b.forEach((b,j)=>m.set(b,(m.get(b)||0)+v.w[j]*(1-(R.pel||0))));if(R.pel)m.set(pel,(m.get(pel)||0)+R.pel);W.push(m)}
   if(i<n-1)for(let k=0;k<seg;k++){const a=i*seg+k,b=i*seg+(k+1)%seg;opt.flip?ix.push(a,b,a+seg,b,b+seg,a+seg):ix.push(a,a+seg,b,b,a+seg,b+seg)}});
  // soften the rig weights so sleeves and knees bend instead of hinge
  const S=opt.soft??2,si=[],sw=[];for(let i=0;i<n;i++)for(let k=0;k<seg;k++){const m=new Map();for(let d=-S;d<=S;d++)for(let e=-1;e<=1;e++){const j=clamp(i+d,0,n-1),g=1/(1+Math.abs(d))/(1+Math.abs(e));for(const[b,w]of W[j*seg+(k+e+seg)%seg])m.set(b,(m.get(b)||0)+w*g)}const t=[...m].sort((a,b)=>b[1]-a[1]).slice(0,4);let s=0;t.forEach(a=>s+=a[1]);for(let j=0;j<4;j++){si.push(t[j]?t[j][0]:0);sw.push(t[j]?t[j][1]/s:0)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));g.setIndex(ix);g.computeVertexNormals();
  const m=new T.SkinnedMesh(g,opt.mat||mat);m.bind(sk,base.bindMatrix);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;base.parent.add(m);return m};
 const wr=(f,a)=>(t,q)=>a*(Math.sin(t*f+Math.sin(q*2+t*9)*1.7)*.6+Math.sin(q*5+t*f*.6)*.4);
 // torso
 const T0=[];for(let i=0;i<=20;i++){const y=lerp(1.0,1.49,i/20),s=slice('y',y,p=>Math.abs(p.x)<lerp(.20,.165,i/20))||[0,0,.15,.1];const k=smooth(1.42,1.49,y);T0.push({c:[0,y,s[1]],r:[Math.min(s[2],.19)*lerp(1.05,.95,k)+.018,s[3]*.98+.022],col:i===10&&0?C.trim:C.tunic,sq:.6})}loft(T0,36,{fold:wr(30,.018),soft:3,flip:1});
 // skirt of the tunic, open at the front
 const hip=slice('y',.96,p=>Math.abs(p.x)<.24)||[0,0,.17,.12],K=[];for(let i=0;i<=11;i++){const t=i/11,y=lerp(1.03,.60,t);K.push({c:[0,y,hip[1]-.01*t],r:[hip[2]+.022+t*.065,hip[3]+.026+t*.075],dy:a=>-.03*t*Math.sin(a*3)-(1-Math.min(1,Math.abs(Math.sin((a-1.5708)/2))*5))*-.05*t,col:t>.86?C.trim:C.tunic,pel:lerp(.95,.42,t)})}loft(K,48,{fold:(t,a)=>t*(.055*Math.sin(a*9)+.03*Math.sin(a*14+2)),soft:2,mat:cloth(mat)});
 // belt
 const bl=(y,g,h,c)=>loft([[-1,0],[-1,g],[1,g],[1,0]].map(([a,b])=>({c:[0,y+a*h,hip[1]],r:[hip[2]+.024+b,hip[3]+.028+b],col:c,pel:.7})),36,{soft:0,flip:1});bl(1.005,.012,.024,C.leather);
 for(const s of[-1,1]){
  // sleeve, then bracer
  const A=[];for(let i=0;i<=22;i++){const t=i/22,x=lerp(.13,.555,t),q=slice('x',s*x,p=>p.y>1.25&&p.y<1.62,.018)||A.at(-1)?.s||[1.42,0,.05,.05];const b=.012+.020*Math.sin(Math.min(1,t*1.15)*Math.PI);A.push({s:q,axis:'x',c:[s*x,q[0],q[1]],r:[Math.min(q[2],.085)+b,Math.min(q[3],.085)+b],col:t>.955?C.trim:C.tunic})}{const e=A.at(-1);A.push({...e,r:[e.r[0]*.45,e.r[1]*.45],col:C.tunic})}loft(A,20,{fold:wr(46,.055),soft:3,flip:s<0});
  const B=[];for(let i=0;i<=8;i++){const t=i/8,x=lerp(.50,.665,t),q=slice('x',s*x,p=>p.y>1.25&&p.y<1.62,.018)||[1.42,0,.035,.035];const e=i===0?-.026:i===8?0:.006;B.push({axis:'x',c:[s*x,q[0],q[1]],r:[q[2]+.017+e+(1-t)*.010,q[3]+.017+e+(1-t)*.010],col:i%4===2?C.trim.map(v=>v*.45):C.leather})}loft(B,18,{soft:1,flip:s<0});
  // trouser leg, boot
  const L=[];for(let i=0;i<=22;i++){const t=i/22,y=lerp(.93,.30,t),q=slice('y',y,p=>p.x*s>.0&&Math.abs(p.x)<.26)||[s*.1,0,.07,.07];const b=.010+.020*smooth(.2,.8,t);L.push({c:[q[0],y,q[1]],r:[q[2]+b,q[3]+b],col:C.pants})}loft(L,22,{fold:wr(40,.045),soft:3});
  const F=[];for(let i=0;i<=12;i++){const t=i/12,y=lerp(.455,.085,t),q=slice('y',y,p=>p.x*s>0&&p.z<.09)||[s*.1,0,.05,.05];const e=i===0?.004:i<3?.040-.004*i:.020+.012*Math.abs(Math.sin(t*9));F.push({c:[q[0],y,q[1]],r:[q[2]+e,q[3]+e],col:i<3?C.leather:C.boot})}loft(F,22,{fold:wr(26,.03),soft:2});
 }
 // shoulder mantle
 const M=[],top=slice('y',1.53,p=>Math.abs(p.x)<.09)||[0,0,.06,.06];for(let i=0;i<=14;i++){const t=i/14,e=Math.sin(t*1.5708);const x=lerp(.085,.268,Math.pow(e,.8)),z=lerp(.092,.185,e);M.push({c:[0,1.575-.045*t-.155*t*t*t-.04*t,top[1]-.004],r:[x,z],bk:.05*t,col:t>.9?C.trim:C.red,dy:a=>t*.004*Math.sin(a*7)+(t>.5?-.05*t*Math.pow(Math.abs(Math.sin(a)),3):0)})}loft(M,44,{fold:(t,a)=>t*(.03*Math.sin(a*8)+.02*Math.sin(a*13+1)),soft:3,mat:cloth(mat)});
 // strip body parts that are now hidden and tint the rest
 for(const m of ms){const g=m.geometry,p=g.attributes.position,c=new Float32Array(p.count*3),ix=g.index?[...g.index.array]:[...Array(p.count).keys()],kp=[];const see=i=>{const x=Math.abs(p.getX(i)),y=p.getY(i);return y>1.505&&x<.13||x>.36||y<.13};for(let i=0;i<ix.length;i+=3)if(see(ix[i])||see(ix[i+1])||see(ix[i+2]))kp.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(kp);
  for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);const k=x>.72?C.leather:x>.47?C.leather:y<.5?C.boot:y>1.5?(y<1.695?C.scarf:y>1.755||z<.02?C.hair:C.skin):C.tunic;c.set(k,i*3)}g.setAttribute('color',new T.BufferAttribute(c,3))}
}
/** Draped hood with a soft point at the back; built in head-centred coordinates. */
export function hood(){const nu=36,nv=22,p=[],uv=[],ix=[];for(let j=0;j<=nv;j++){const v=1-Math.pow(1-j/nv,1.7);const z=lerp(.128,-.215,Math.pow(v,.92)),sh=Math.sqrt(Math.max(0,1-Math.pow(v,2.6)));const rx=lerp(.112,.158,Math.sin(Math.min(1,v*2.4)*1.5708))*sh,top=lerp(.176,.205,Math.sin(Math.min(1,v*2.2)*1.5708))*sh-.050*v*v,bot=lerp(-.150,-.175,v)+.05*Math.pow(v,3);
  for(let i=0;i<=nu;i++){const u=i/nu*2-1,a=u*lerp(2.62,3.1416,smooth(.2,.55,v));const sx=Math.sin(a),cy=Math.cos(a);let x=sx*rx,y=cy>0?cy*top:lerp(0,bot,Math.min(1,-cy/.867));const f=.006*Math.sin(v*22+Math.abs(u)*6)*Math.abs(u)*(v>.08?1:0);x*=1+.10*Math.abs(u)*v;p.push(x+Math.sign(x)*f,y+(v<.04?.004:0),z-.018*Math.abs(cy<0?cy:0)+(1-Math.abs(u))*.018*(1-v));uv.push(.12+.76*(i/nu),v<.09?0:.4);if(i<nu&&j<nv){const k=j*(nu+1)+i;ix.push(k,k+1,k+nu+1,k+1,k+nu+2,k+nu+1)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
