// Materials, crafting, things you can build, and upgrades.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {U,height,normal,patch,clamp} from './core.js';
const V=()=>new T.Vector3(),n=V(),m4=new T.Matrix4(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0),p=V(),s=V();
export const KINDS=[
 {id:'fire',name:'กองไฟ',wood:4,stone:3,far:2.4,r:.9,info:'กันศัตรู ฟื้นพลัง และย่างปลา'},
 {id:'tent',name:'เต็นท์',wood:8,stone:0,far:3.4,r:2,info:'นอนข้ามคืน และเป็นจุดเกิดใหม่'},
 {id:'deck',name:'สะพาน',wood:5,stone:0,far:2.2,r:1.7,info:'ต่อกันเป็นทางข้ามน้ำหรือหุบเขาได้'},
 {id:'tower',name:'หอร่อน',wood:14,stone:4,far:3.6,r:2.2,info:'ปีนขึ้นไปแล้วกระโดดร่อนลงมา'},
 {id:'torch',name:'คบไฟ',wood:2,stone:0,far:1.7,r:.6,info:'ให้แสงตอนกลางคืน'},
 {id:'wall',name:'รั้วไม้',wood:4,stone:0,far:2.2,r:.9,info:'กั้นทาง'}];
export const UPS=[
 {id:'mallet',name:'ค้อนเหล็ก',coin:30,stone:8,info:'ตีแรงเป็นสองเท่า'},
 {id:'sail',name:'ร่มผ้าไหม',coin:40,wood:6,info:'ร่อนได้ไกลขึ้น'},
 {id:'boot',name:'รองเท้าหนังกวาง',coin:35,info:'เดินและวิ่งเร็วขึ้น'},
 {id:'heart',name:'หัวใจเพิ่ม',coin:45,info:'พลังชีวิตเพิ่มอีก 2 ดวง'},
 {id:'gold',name:'ผ้าคลุมสีทอง',coin:60,info:'เลือกใช้ได้ในหน้าเล่นกับเพื่อน'},
 {id:'black',name:'ผ้าคลุมสีรัตติกาล',coin:60,info:'เลือกใช้ได้ในหน้าเล่นกับเพื่อน'}];
export const MAX=40,DECK_L=2,TOWER=10;
const local=(b,x,z)=>{const dx=x-b.x,dz=z-b.z,c=Math.cos(b.r),k=Math.sin(b.r);return[dx*c-dz*k,dx*k+dz*c]};
export class Camp{
 constructor(c){this.c=c;this.mine=[];this.others=new Map();this.place=-1;this.seq=1;this.meshes()}
 all(){const o=[...this.mine];for(const a of this.others.values())o.push(...a);return o}
 meshes(){const wood=this.c.hits.pm[1].material,scene=this.c.scene;const paint=(g,c)=>{const k=g.attributes.position.count,a=new Float32Array(k*3);for(let i=0;i<k;i++)a.set(c,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g.index?g.toNonIndexed():g};
  const box=(w,h,d,x,y,z,rx=0,ry=0,rz=0,c=[1,1,1])=>paint(new T.BoxGeometry(w,h,d).applyMatrix4(m4.compose(p.set(x,y,z),q.setFromEuler(new T.Euler(rx,ry,rz)),s.setScalar(1))),c),pole=(r,h,x,y,z,rx=0,rz=0,c=[.9,.86,.8])=>paint(new T.CylinderGeometry(r*.88,r,h,8).applyMatrix4(m4.compose(p.set(x,y,z),q.setFromEuler(new T.Euler(rx,0,rz)),s.setScalar(1))),c);
  const G={},P=[];
  for(let k=0;k<5;k++){const a=k*1.256;P.push(paint(new T.CylinderGeometry(.05,.06,.85,7).rotateX(1.05).rotateY(a).translate(0,.2,0),[.55,.45,.4]))}
  G.fire=mergeGeometries(P);const st=[];for(let k=0;k<10;k++){const a=k*.628,g=new T.IcosahedronGeometry(.17,1),o=g.attributes.position;for(let i=0;i<o.count;i++){const f=1+.18*Math.sin(o.getX(i)*31+k)*Math.sin(o.getZ(i)*27+k*2);o.setXYZ(i,o.getX(i)*f,o.getY(i)*f*.8,o.getZ(i)*f)}g.computeVertexNormals();st.push(paint(g.translate(Math.cos(a)*.58,.05,Math.sin(a)*.58),[.2,.19,.18]))}
  G.stones=mergeGeometries(st);
  {const v=[],ix=[],N=12;for(const g of[-1,1])for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const u=i/N,w=j/N,h=1.95-.16*Math.sin(w*Math.PI);v.push(g*u*1.5,h*(1-u)-.18*Math.sin(u*Math.PI)*Math.sin(w*Math.PI)+.03,(w-.5)*2.9*(1+.1*u))}for(let g=0;g<2;g++)for(let i=0;i<N;i++)for(let j=0;j<N;j++){const k=g*169+i*13+j;ix.push(k,k+1,k+13,k+1,k+14,k+13)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();G.cloth=paint(g,[1,1,1]);const w=[];for(const z of[-1.52,1.52])for(const k of[-1,1])w.push(pole(.045,2.5,k*.42,1.03,z,0,k*.38));w.push(pole(.03,3.3,0,1.97,0,Math.PI/2));G.tent=mergeGeometries(w)}
  {const w=[];for(let i=0;i<11;i++)w.push(box(2.2,.07,.33,0,-.035,-1.83+i*.366,0,(i*7%5-2)*.006,0,[.8+(i*5%7)*.035,.8+(i*5%7)*.03,.8]));for(const x of[-.85,.85])w.push(box(.13,.16,4,x,-.15,0,0,0,0,[.75,.7,.65]));for(const x of[-1.04,1.04]){w.push(box(.07,.07,4,x,.86,0));for(const z of[-1.8,0,1.8])w.push(box(.08,.95,.08,x,.40,z,0,0,0,[.85,.8,.75]))}G.deck=mergeGeometries(w)}
  {const w=[],H=TOWER;for(const x of[-1,1])for(const z of[-1,1])w.push(pole(.13,H+2.2,x*1.35,H/2-1.1,z*1.35,-z*.055,x*.055));for(let y=1.6;y<H-1;y+=2.7)for(const k of[-1,1]){const l=2.75;w.push(box(l,.09,.09,0,y,k*1.4),box(.09,.09,l,k*1.4,y,0));w.push(box(3.6,.07,.07,0,y+1.3,k*1.4,0,0,k*.75),box(.07,.07,3.6,k*1.4,y+1.3,0,k*.75,0,0))}
   for(let i=0;i<9;i++)w.push(box(2.9,.08,.31,0,H-.04,-1.3+i*.325,0,0,0,[.85+(i%3)*.05,.85,.8]));for(const k of[-1,1])w.push(box(.08,.08,2.9,k*1.4,H+.95,0),...[-1.4,0,1.4].map(z=>box(.09,1,.09,k*1.4,H+.48,z)));for(const x of[-.28,.28])w.push(box(.07,H+1.2,.07,x,H/2+.5,-1.72));for(let y=.35;y<H+.8;y+=.38)w.push(box(.6,.05,.05,0,y,-1.72,0,0,0,[.8,.75,.7]));G.tower=mergeGeometries(w)}
  G.torch=mergeGeometries([pole(.045,1.9,0,.75,0),paint(new T.CylinderGeometry(.10,.07,.24,9).translate(0,1.72,0),[.35,.3,.26])]);
  {const w=[];for(let i=0;i<7;i++)w.push(paint(new T.CylinderGeometry(.02,.15,1.62+(i*5%3)*.1,7).translate(-1.08+i*.36,.76,0),[.85+(i%3)*.06,.82,.78]));w.push(box(2.5,.12,.07,0,.45,.13),box(2.5,.12,.07,0,1.05,.13));G.wall=mergeGeometries(w)}
  const cloth=patch(new T.MeshStandardMaterial({color:0xb08a5a,roughness:.95,side:T.DoubleSide}),{key:'cloth2',fColor:'diffuseColor.rgb*=.8+.3*vno(vWP.xy*3.+vWP.z*2.);'}),stone=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),{key:'pstone',fColor:'diffuseColor.rgb*=.7+.6*vno(vWP.xz*9.+vWP.y*7.);'});
  const im=(g,m,c)=>{const x=new T.InstancedMesh(g,m,c);x.count=0;x.castShadow=x.receiveShadow=true;x.frustumCulled=false;scene.add(x);return x};
  this.im={fire:[im(G.fire,wood,80),im(G.stones,stone,80)],tent:[im(G.tent,wood,60),im(G.cloth,cloth,60)],deck:[im(G.deck,wood,300)],tower:[im(G.tower,wood,60)],torch:[im(G.torch,wood,120)],wall:[im(G.wall,wood,200)]};this.post=im(pole(.10,1,0,-.5,0),wood,1200);
  const gm=this.gm=new T.MeshBasicMaterial({color:0x66ff88,transparent:true,opacity:.42,depthWrite:false});this.ghost=KINDS.map(k=>{const g=new T.Group();for(const x of this.im[k.id])g.add(new T.Mesh(x.geometry,gm));g.visible=false;g.renderOrder=25;scene.add(g);return g});
  this.fl=[];for(let i=0;i<10;i++){const m=new T.Mesh(new T.PlaneGeometry(.95,1.35).translate(0,.62,0),this.c.places.fireMat(1));m.visible=false;m.frustumCulled=false;m.renderOrder=20;scene.add(m);this.fl.push(m)}this.small=new T.PlaneGeometry(.42,.62).translate(0,.24,0);this.big=this.fl[0].geometry}
 /** Rebuild the instance lists after anything is placed or removed. */
 sync(){for(const k in this.im)for(const x of this.im[k])x.count=0;this.post.count=0;for(const b of this.all()){const k=KINDS[b.k].id;m4.compose(p.set(b.x,b.y,b.z),q.setFromAxisAngle(Y,b.r),s.setScalar(1));for(const x of this.im[k])if(x.count<x.instanceMatrix.count)x.setMatrixAt(x.count++,m4);if(k==='deck')for(const x of[-.95,.95])for(const z of[-1.75,1.75]){const c=Math.cos(b.r),g=Math.sin(b.r),wx=b.x+x*c+z*g,wz=b.z-x*g+z*c,h=b.y-height(wx,wz)+.5;if(h>.25&&this.post.count<1200)this.post.setMatrixAt(this.post.count++,m4.compose(p.set(wx,b.y-.05,wz),q.identity(),s.set(1,h,1)))}}
  for(const k in this.im)for(const x of this.im[k])x.instanceMatrix.needsUpdate=true;this.post.instanceMatrix.needsUpdate=true}
 can(k){const b=this.c.bag;return b.wood>=k.wood&&b.stone>=k.stone}
 begin(i){this.place=i;this.ghost.forEach((g,j)=>g.visible=j===i)}
 stop(){this.place=-1;this.ghost.forEach(g=>g.visible=false)}
 spot(){const P=this.c.pl.p,k=KINDS[this.place],yaw=this.c.pl.yaw,o={k:this.place,r:yaw,x:P.x+Math.sin(yaw)*k.far,z:P.z+Math.cos(yaw)*k.far};o.y=height(o.x,o.z);if(k.id==='tent')o.r+=Math.PI/2;if(k.id==='tower')o.r=yaw;
  let bad='';if(k.id==='deck'){const on=this.under(P);o.y=Math.max(P.y+.02,.35);if(on){const a=Math.round((yaw-on.r)/(Math.PI/2))*Math.PI/2+on.r,side=Math.abs(Math.sin(a-on.r))>.5,d=side?3.1:4;o.r=a;o.x=on.x+Math.sin(a)*d;o.z=on.z+Math.cos(a)*d;o.y=on.y}if(o.y-height(o.x,o.z)>16)bad='สูงเกินไป'}
  else{normal(o.x,o.z,n);if(o.y<.3)bad='ต้องสร้างบนบก';else if(n.y<.80)bad='พื้นชันเกินไป'}
  for(const b of this.c.places.b)if(Math.hypot(b.x-o.x,b.z-o.z)<9)bad='ใกล้ประทีปเกินไป';for(const b of this.all())if(Math.abs(b.y-o.y)<3&&Math.hypot(b.x-o.x,b.z-o.z)<Math.max(k.id==='deck'&&KINDS[b.k].id==='deck'?1.8:0,Math.min(KINDS[b.k].r,k.r)))bad='มีของวางอยู่แล้ว';
  if(this.mine.length>=MAX)bad=`สร้างได้ไม่เกิน ${MAX} ชิ้น`;if(!this.can(k))bad='ไม้หรือหินไม่พอ';o.bad=bad;return o}
 put(){const o=this.spot(),k=KINDS[this.place];if(o.bad){this.c.say(o.bad,2);this.c.snd.play('no');return false}const b=this.c.bag;b.wood-=k.wood;b.stone-=k.stone;this.mine.push({id:this.seq++,k:o.k,x:o.x,y:o.y,z:o.z,r:o.r,hp:4});this.sync();this.c.snd.play('build');this.c.hits.puff(p.set(o.x,o.y+.2,o.z).clone(),[.5,.42,.3],5,.8);this.c.stat(k.id);if(k.id!=='deck'&&k.id!=='wall'&&k.id!=='torch'||!this.can(k))this.stop();this.c.changed();return true}
 under(P){for(const b of this.all())if(b.k===DECK_L){const[x,z]=local(b,P.x,P.z);if(Math.abs(x)<1.15&&Math.abs(z)<2.1&&P.y>b.y-.8&&P.y<b.y+1)return b}return null}
 floor(P,r){let f=-1e9;for(const b of this.near||[]){const k=KINDS[b.k].id;if(k==='deck'){const[x,z]=local(b,P.x,P.z);if(Math.abs(x)<1.12&&Math.abs(z)<2.06&&(P.y>b.y-1.05||P.y<-.4&&b.y<.7))f=Math.max(f,b.y)}else if(k==='tower'){const[x,z]=local(b,P.x,P.z);if(Math.abs(x)<1.5&&Math.abs(z)<1.55&&P.y>b.y+TOWER-.8)f=Math.max(f,b.y+TOWER)}
   else if(k==='wall'&&P.y<b.y+1.5){const[x,z]=local(b,P.x,P.z);if(Math.abs(x)<1.3+r&&Math.abs(z)<.16+r){const d=(z<0?-1:1)*(.16+r)-z;P.x+=Math.sin(b.r)*d;P.z+=Math.cos(b.r)*d}}else if(k==='torch'||k==='fire'){const dx=P.x-b.x,dz=P.z-b.z,d=Math.hypot(dx,dz),R=(k==='fire'?.55:.08)+r;if(d<R&&d>1e-3){P.x=b.x+dx/d*R;P.z=b.z+dz/d*R}}}return f}
 strike(P,yaw){for(const b of this.mine){const dx=b.x-P.x,dz=b.z-P.z,d=Math.hypot(dx,dz),k=KINDS[b.k];if(d>1.5+k.r*.6||Math.abs(b.y-P.y)>2.5||(dx*Math.sin(yaw)+dz*Math.cos(yaw))/(d||1)<.6||this.under(P)===b)continue;const at=p.set(b.x-dx*.3,P.y+.8,b.z-dz*.3).clone();this.c.hits.burst(at,[.26,.15,.075],8,.06,2.6,P);this.c.snd.play('knock');if(--b.hp<=0){this.mine.splice(this.mine.indexOf(b),1);this.c.bag.wood+=k.wood>>1;this.c.bag.stone+=k.stone>>1;this.c.snd.play('smash');this.c.say(`รื้อ${k.name}แล้ว ได้ของคืนครึ่งหนึ่ง`,2.5);this.sync();this.c.changed()}else if(b.hp===2)this.c.say(`ตีต่อเพื่อรื้อ${k.name}`,2);return true}return false}
 fires(){return this.lit||[]}
 offer(P){let best=null;for(const b of this.near||[]){const k=KINDS[b.k].id,d=Math.hypot(b.x-P.x,b.z-P.z);if(k==='tent'&&d<2.7)best={d,label:'นอนพัก',fn:()=>this.c.sleep(b)};if(k==='tower'&&P.y<b.y+2){const c=Math.cos(b.r),g=Math.sin(b.r),x=b.x-1.95*g,z=b.z-1.95*c,e=Math.hypot(x-P.x,z-P.z);if(e<1.9||d<2)best={d:Math.min(d,e),label:'ปีนหอ',fn:()=>{const L=this.c.pl;L.climb(b.x-2.05*g,b.z-2.05*c,b.y+TOWER+.02,b.r)}}}}return best}
 update(dt){const P=this.c.pl.p,A=this.all();this.near=A.filter(b=>Math.abs(b.x-P.x)<7&&Math.abs(b.z-P.z)<7);const L=this.lit=A.filter(b=>b.k===0||b.k===4).map(b=>({b,d:Math.hypot(b.x-P.x,b.z-P.z)})).filter(o=>o.d<120).sort((a,b)=>a.d-b.d);
  this.fl.forEach((m,i)=>{const o=L[i];m.visible=!!o;if(o){const t=o.b.k===4;m.geometry=t?this.small:this.big;m.position.set(o.b.x,o.b.y+(t?1.8:.08),o.b.z)}});const f=L[0],np=this.c.places,D=Math.min(Math.hypot(np.fire.x-P.x,np.fire.z-P.z),...np.b.filter(b=>b.lit).map(b=>Math.hypot(b.x-P.x,b.z-P.z)));
  if(f&&f.d<D){U.uFireP.value.set(f.b.x,f.b.y+(f.b.k===4?1.9:.7),f.b.z);const k=(.85+.1*Math.sin(U.uT.value*13)+.08*Math.sin(U.uT.value*7.3))*(f.b.k===4?.7:.9)*(.35+.65*U.uNight.value);U.uFireC.value.setRGB(1.9*k,.78*k,.22*k)}
  if(this.place>=0){const o=this.spot(),g=this.ghost[this.place];g.position.set(o.x,o.y+.01,o.z);g.rotation.y=o.r;this.gm.color.set(o.bad?0xff5544:0x66ff88);this.bad=o.bad}}
 // compact integers for friends and for the save file
 pack(){return this.mine.flatMap(b=>[b.id,b.k,Math.round(b.x*10),Math.round(b.y*20),Math.round(b.z*10),Math.round(((b.r%6.2832)+6.2832)%6.2832*100)])}
 unpack(a){const o=[];if(Array.isArray(a))for(let i=0;i+5<a.length&&o.length<MAX;i+=6){const v=a.slice(i,i+6);if(!v.every(x=>Number.isInteger(x))||v[1]<0||v[1]>=KINDS.length||Math.abs(v[2])>10200||Math.abs(v[4])>10200||v[3]<-100||v[3]>13000)continue;o.push({id:v[0],k:v[1],x:v[2]/10,y:v[3]/20,z:v[4]/10,r:v[5]/100,hp:4})}return o}
 remote(who,a){const key=a?JSON.stringify(a):'';const o=this.others.get(who);if((o?.key||'')===key)return;if(!a)this.others.delete(who);else{const l=this.unpack(a);l.key=key;this.others.set(who,l)}this.sync()}
 load(a){this.mine=this.unpack(a);this.seq=1+Math.max(0,...this.mine.map(b=>b.id));this.sync()}
}
