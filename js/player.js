// Traveller: movement, gliding, swimming, animation, cloth cape and glider.
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';import {model} from './plants.js';import {dress,hood} from './outfit.js';
import {U,height,normal,patch,clamp,lerp,damp,smooth} from './core.js';
const V=()=>new T.Vector3(),t1=V(),t2=V(),t3=V(),q1=new T.Quaternion();
const angl=(a,b,k)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*k};
export const CLOAKS=[['แดง',[.235,.034,.022],'#b8392c'],['น้ำเงิน',[.026,.075,.24],'#3a62b8'],['เขียว',[.030,.13,.050],'#3b8a52'],['ม่วง',[.115,.035,.19],'#8450ad'],['ส้ม',[.38,.13,.018],'#d9822b'],['ขาว',[.42,.39,.34],'#d6d0c4'],['ทอง',[.62,.36,.045],'#e0b040'],['รัตติกาล',[.018,.020,.030],'#2b3040']].map(([name,c,css])=>({name,c,css}));
const RED=CLOAKS[0].c;
const SEAT=.86;const GAIT=[['Walk_Loop',.057],['Jog_Fwd_Loop',-.109],['Sprint_Loop',-.085]];
export class Player{
 async init(scene,plants,places){this.plants=plants;this.places=places;this.p=V();this.v=V();this.yaw=0;this.state='ground';this.n=new T.Vector3(0,1,0);this.lean=this.turn=this.gl=0;this.gs=12;this.ev=[];
  const g=await model('traveler');const o=this.o=g.scene;this.g=new T.Group();this.g.add(o);scene.add(this.g);this.scene=scene;
  const wv='float wv=sin(vOb.y*620.)*sin((vOb.x+vOb.z)*620.);wv*=1.-smoothstep(.0007,.0022,length(fwidth(vOb)));diffuseColor.rgb*=.90+.08*wv+.34*(vno(vOb.xy*19.+vOb.z*13.)-.5);',ob={vHead:'varying vec3 vOb;',vEnd:'vOb=position;',fHead:'varying vec3 vOb;',fColor:wv};
  const mat=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.84}),{key:'body',...ob}),two=patch(new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide}),{key:'body2',...ob});
  o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.material=mat}});dress(o,mat,()=>two);
  this.clips=g.animations;this.anim();this.gear();this.cape();this.wing();this.pose('Idle_Loop',1);this.mix.update(.01)}
 anim(){const o=this.o;this.mix=new T.AnimationMixer(o);this.a={};for(const c of this.clips){const a=this.a[c.name]=this.mix.clipAction(c);a.play();a.setEffectiveWeight(0)}for(const n of['Jump_Start','Jump_Land','Interact','Roll','Sword_Attack','Death01','Hit_Chest']){this.a[n].setLoop(T.LoopOnce);this.a[n].clampWhenFinished=true}
  this.w={};const B={};this.bone=n=>B[n]??=o.getObjectByName(n)}
 /** Dye the hood, mantle and cape. */
 recolor(i){this.col=i;const c=CLOAKS[i].c;this.uCl.value.setRGB(...c);this.o.traverse(m=>{if(!m.isSkinnedMesh)return;let r=m.userData.red;if(!r){r=[];const a=m.geometry.attributes.color;for(let k=0;k<a.count;k++)if(Math.abs(a.getX(k)-RED[0])<.002&&Math.abs(a.getY(k)-RED[1])<.002)r.push(k);m.userData.red=r}if(!r.length)return;if(!m.userData.own){m.geometry=m.geometry.clone();m.userData.own=1}const a=m.geometry.attributes.color;for(const k of r)a.setXYZ(k,...c);a.needsUpdate=true})}
 cloth(){this.uCl={value:new T.Color(...RED)};return this.cl=
patch(new T.MeshStandardMaterial({color:0xffffff,roughness:.93,side:T.DoubleSide}),{key:'cl2',uniforms:{uCl:this.uCl},vHead:'varying vec2 vCu;',vEnd:'vCu=uv;',fHead:'varying vec2 vCu;uniform vec3 uCl;',
   fColor:`{vec2 e=vec2(min(vCu.x,1.-vCu.x)*.62,1.-vCu.y);float d=min(e.x,e.y);vec3 rd=uCl*(.80+.34*vno(vCu*vec2(26.,34.))+.08*sin(vCu.x*900.)*sin(vCu.y*1300.)*(1.-smoothstep(.0008,.0025,length(fwidth(vCu)))));float g=smoothstep(.006,.010,d)*(1.-smoothstep(.020,.024,d))+smoothstep(.052,.055,d)*(1.-smoothstep(.060,.063,d));
    float s=e.x<e.y?vCu.y*1.15:vCu.x*.62;float dm=abs(fract(s*16.)-.5)*.034+abs(d-.038)*.95;g+=1.-smoothstep(.0085,.0110,dm);diffuseColor.rgb=mix(rd,vec3(.46,.29,.085),clamp(g,0.,1.));}`,
   fLight:'reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*uSss*pow(max(dot(normalize(vWP-cameraPosition),uSun),0.),2.)*.10*farSh(vWP);'})}
 gear(){const leather=patch(new T.MeshStandardMaterial({color:0x5a3a22,roughness:.8}),{key:'std'}),cloth=this.cloth();
  const head=this.bone('Head'),sp=this.bone('spine_03'),pel=this.bone('pelvis');this.o.updateWorldMatrix(true,true);
  // Parts are placed in rest-pose world space and then attached to the bone.
  const at=(b,m,x,y,z)=>{m.position.set(x,y,z);m.updateMatrixWorld(true);b.attach(m);m.castShadow=m.receiveShadow=true;return m};const M=(g,mt)=>new T.Mesh(g,mt);const hw=head.getWorldPosition(V()),sw_=b=>b.getWorldPosition(V());
  at(head,M(hood(),cloth),0,hw.y+.085,hw.z+.012);
  const dark=new T.MeshStandardMaterial({color:0x0a0705,roughness:.25});for(const e of[-1,1])at(head,M(new T.SphereGeometry(.0085,12,8).scale(1.25,.62,.6),dark),e*.031,hw.y+.116,.1155);
  const br=new T.MeshStandardMaterial({color:0xb98a3a,roughness:.35,metalness:.9});at(sp,M(new T.TorusGeometry(.021,.006,8,18),br),0,1.475,sw_(sp).z+.125);at(pel,M(new T.BoxGeometry(.046,.04,.012),br),0,1.005,.135);
  at(pel,M(new T.CylinderGeometry(.035,.04,.11,8),new T.MeshBasicMaterial({color:new T.Color(3.2,1.8,.6)})),.225,.86,.05);for(const y of[.80,.92])at(pel,M(new T.CylinderGeometry(.048,.048,.018,8),leather),.225,y,.05);at(pel,M(new T.BoxGeometry(.13,.12,.075),leather),-.215,.91,-.03);
  // stone mallet, gripped in the right hand; the handle runs along the fist
  const hr=this.bone('hand_r'),hp=hr.getWorldPosition(V()),tg=new T.Group();const wd=new T.MeshStandardMaterial({color:0x6b4526,roughness:.75}),sn=new T.MeshStandardMaterial({color:0x77726a,roughness:.9}),ir=new T.MeshStandardMaterial({color:0x4a4540,roughness:.45,metalness:.8});
  const add=(g,m,z)=>{const x=M(g,m);x.position.z=z;x.castShadow=x.receiveShadow=true;tg.add(x)};add(new T.CylinderGeometry(.017,.021,.86,9).rotateX(Math.PI/2),wd,.27);add(new T.CylinderGeometry(.023,.023,.16,9).rotateX(Math.PI/2),leather,.0);add(new T.CylinderGeometry(.075,.075,.25,8,3).rotateY(.39),sn,.62);for(const y of[-.09,.09])add(new T.CylinderGeometry(.080,.080,.025,8).rotateY(.39).translate(0,y,0),ir,.62);tg.name='tool';tg.position.set(hp.x-.085,hp.y-.03,hp.z+.01);tg.updateMatrixWorld(true);hr.attach(tg);this.lamp=pel}
 cape(){const w=this.cw=13,h=this.ch=18,g=new T.BufferGeometry(),n=w*h;this.cp=new Float32Array(n*3);this.co=new Float32Array(n*3);const uv=[],ix=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++){uv.push(i/(w-1),j/(h-1));if(i<w-1&&j<h-1){const k=j*w+i;ix.push(k,k+w,k+1,k+1,k+w,k+w+1)}}
  this.cg=g;g.setAttribute('position',new T.BufferAttribute(this.cp,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=this.cm=new T.Mesh(g,this.cl);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.scene.add(m);this.ci=false}
 capeStep(dt){const w=this.cw,h=this.ch,P=this.cp,O=this.co,sp=this.bone('spine_03'),pl=this.bone('pelvis');const m=this.g.matrixWorld;const cl=this.bone('clavicle_l').getWorldPosition(t1),L=this.bone('upperarm_l').getWorldPosition(V()),R=this.bone('upperarm_r').getWorldPosition(V()),B=sp.getWorldPosition(V()),H=pl.getWorldPosition(V());
  const mid=L.clone().add(R).multiplyScalar(.5),side=L.clone().sub(R).normalize(),up=mid.clone().sub(H).normalize(),bk=side.clone().cross(up).normalize().negate();const fw=t2.set(Math.sin(this.yaw),0,Math.cos(this.yaw));if(bk.dot(fw)>0)bk.negate();
  const pin=(i,o)=>{const u=i/(w-1)*2-1;return o.copy(mid).addScaledVector(side,u*.235).addScaledVector(up,.035-.05*u*u).addScaledVector(bk,.150-.09*u*u)};const rest=.0665,q=V();
  if(this.ci&&!(Math.hypot(P[0]-mid.x,P[1]-mid.y,P[2]-mid.z)<4))this.ci=false; // teleported
  if(!this.ci){this.ci=true;for(let j=0;j<h;j++)for(let i=0;i<w;i++){pin(i,q);q.y-=j*rest;q.addScaledVector(bk,j*.012);const k=(j*w+i)*3;P[k]=O[k]=q.x;P[k+1]=O[k+1]=q.y;P[k+2]=O[k+2]=q.z}}
  const st=Math.min(dt,.033),T0=U.uT.value,wd=(.6+Math.sin(T0*.7)*.4+Math.sin(T0*2.3)*.25)*(this.state==='glide'?6:2.1),spd=this.v.length();const wide=rest*.735;
  for(let j=1;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*3;for(let c=0;c<3;c++){const v=(P[k+c]-O[k+c])*.955;O[k+c]=P[k+c];const f=c===1?-9.8+Math.sin(T0*5+i+j)*.8:(c===0?.85:.5)*wd+Math.sin(T0*6+j*.8+i*.7+c)*Math.min(4.5,.6+spd*.45);P[k+c]+=v+f*st*st}}
  const gy=height(this.p.x,this.p.z)+.05;
  for(let it=0;it<7;it++){for(let i=0;i<w;i++){pin(i,q);P[i*3]=q.x;P[i*3+1]=q.y;P[i*3+2]=q.z}
   const con=(a,b,r,pa)=>{const dx=P[b]-P[a],dy=P[b+1]-P[a+1],dz=P[b+2]-P[a+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-5,k=(d-r)/d*(pa?1:.5);P[b]-=dx*k;P[b+1]-=dy*k;P[b+2]-=dz*k;if(!pa){P[a]+=dx*k;P[a+1]+=dy*k;P[a+2]+=dz*k}};
   for(let j=1;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*3;con(k-w*3,k,rest,j===1);if(i)con(k-3,k,wide*(1+j*.032),false)}
   // body as two capsules
   for(let j=1;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*3;for(const[a,b,r]of[[mid,H,.17],[H,t3.copy(H).setY(H.y-.8),.225]]){const ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,l=ax*ax+ay*ay+az*az||1,s=clamp(((P[k]-a.x)*ax+(P[k+1]-a.y)*ay+(P[k+2]-a.z)*az)/l,0,1),x=P[k]-a.x-ax*s,y=P[k+1]-a.y-ay*s,z=P[k+2]-a.z-az*s,d=Math.sqrt(x*x+y*y+z*z)||1e-5;if(d<r){const e=(r-d)/d;P[k]+=x*e;P[k+1]+=y*e;P[k+2]+=z*e}}
    const bx=(P[k]-H.x)*bk.x+(P[k+1]-H.y)*bk.y+(P[k+2]-H.z)*bk.z;if(bx<.10){const e=(.10-bx)*.5;P[k]+=bk.x*e;P[k+1]+=bk.y*e;P[k+2]+=bk.z*e}if(P[k+1]<gy)P[k+1]=gy}}
  this.cg.attributes.position.needsUpdate=true;this.cg.computeVertexNormals()}
 wing(){const g=this.wg=new T.Group(),nx=28,nz=8,p=[],c=[],ix=[];const sh=(u,v)=>{const a=u*1.02,R=3.5;const ch=1.65*(1-.42*u*u);return[Math.sin(a)*R,Math.cos(a)*R-R+3.75+.20*Math.sin(Math.PI*Math.pow(v,.6)),(.38-v)*ch]};
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx*2-1;p.push(...sh(u,j/nz));const s=Math.abs(u);const k=s>.80?[.50,.09,.06]:s>.72?[.80,.72,.55]:(i%4<2?[.72,.62,.45]:[.76,.66,.49]);c.push(...k);if(i<nx&&j<nz){const o=j*(nx+1)+i;ix.push(o,o+nx+1,o+1,o+1,o+nx+1,o+nx+2)}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('color',new T.Float32BufferAttribute(c,3));G.setIndex(ix);G.computeVertexNormals();
  const m=new T.Mesh(G,patch(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8}),{key:'wing',vBegin:'vec3 transformed=position;transformed.y+=sin(position.x*3.+uT*7.)*.02+sin(position.z*5.-uT*11.)*.015;',fLight:'reflectedLight.directDiffuse+=diffuseColor.rgb*uSunC*uSss*.10*farSh(vWP);'}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;g.add(m);
  const l=[];for(const s of[-1,1])for(const u of[.15,.42,.7,.95])for(const v of[.12,.75])l.push(...sh(u*s,v),s*.27,1.62,.12);const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(l,3));const ls=new T.LineSegments(lg,new T.LineBasicMaterial({color:0x14110d,transparent:true,opacity:.6}));ls.frustumCulled=false;g.add(ls);this.g.add(g);g.visible=false;this.wk=0}
 pose(n,k){for(const i in this.a){this.w[i]=lerp(this.w[i]||0,i===n?1:0,k);this.a[i].setEffectiveWeight(this.w[i])}}
 /** Mix the gaits by speed. All share one step phase, so the feet of a walk and a jog land together. */
 blendMove(s,k){const W0=smooth(.1,.8,s),J=smooth(2.0,3.6,s),S=smooth(6.2,8.2,s);const t={Idle_Loop:1-W0,Walk_Loop:W0*(1-J),Jog_Fwd_Loop:J*(1-S),Sprint_Loop:S};for(const i in this.a){this.w[i]=lerp(this.w[i]||0,t[i]||0,k);this.a[i].setEffectiveWeight(this.w[i])}
  // metres per full cycle, then each clip's own offset of the left foot
  const L=1.45*Math.pow(4.4/1.45,J)*Math.pow(5.4/4.4,S);this.ph=((this.ph||0)+Math.max(s,.5)*(this.dt||0)/L)%1;for(const[n,o]of GAIT){const c=this.a[n];c.timeScale=0;c.time=((this.ph+o+1)%1)*c.getClip().duration}}
 floor(){let f=height(this.p.x,this.p.z);f=Math.max(f,this.places.collide(this.p,.32),this.plants.collide(this.p,.32));this.hits?.collide(this.p,.32);if(this.plus)f=Math.max(f,this.plus.floor(this.p,.32));return f}
 /** i: {x,y} stick, run, walk, jump (pressed), camYaw */
 update(dt,i){this.dt=dt;const p=this.p,v=this.v;const mag=Math.min(1,Math.hypot(i.x,i.y)),dir=Math.atan2(-i.x,i.y)+i.camYaw;const f=this.floor();normal(p.x,p.z,this.n);const onStruct=f>height(p.x,p.z)+.05;const ny=onStruct?1:this.n.y;let anim=null,k=1-Math.exp(-10*dt);this.tl=Math.max(0,(this.tl||0)-dt);this.air=(this.air||0)+dt;
  if(this.extra(dt,i,mag,dir,k));else if(this.state==='act'){v.x=damp(v.x,0,12,dt);v.z=damp(v.z,0,12,dt);this.pose('Interact',k);this.at-=dt;p.y=f;if(this.at<=0)this.state='ground'}
  else if(this.state==='hit'){const fw=this.at>.55?2.4:0;v.x=damp(v.x,Math.sin(this.yaw)*fw,10,dt);v.z=damp(v.z,Math.cos(this.yaw)*fw,10,dt);if(mag>.05)this.yaw=angl(this.yaw,dir,1-Math.exp(-4*dt));p.x+=v.x*dt;p.z+=v.z*dt;p.y=damp(p.y,this.floor(),24,dt);this.pose('Sword_Attack',1-Math.exp(-20*dt));this.at-=dt;if(!this.struck&&this.at<this.T_-this.TS){this.struck=true;this.ev.push('strike')}if(this.at<=0)this.state='ground'}
  else if(this.state==='ground'){this.air=0;// a light push walks, a firm one jogs; the band between them is short because no gait looks right there
   let sp=mag<.05?0:i.walk?1.6:mag<.5?lerp(.8,1.7,mag/.5):lerp(1.7,i.run?8.6:4.7,Math.min(1,(mag-.5)/.35));if(mag>.05)this.yaw=angl(this.yaw,dir,1-Math.exp(-11*dt));
   const up=-(Math.sin(this.yaw)*this.n.x+Math.cos(this.yaw)*this.n.z);sp*=this.boot||1;if(!onStruct)sp*=clamp(1-Math.max(0,up)*.72,.3,1);const depth=-f;if(depth>.3)sp*=.62;
   const ax=Math.sin(this.yaw)*sp,az=Math.cos(this.yaw)*sp;v.x=damp(v.x,ax,9,dt);v.z=damp(v.z,az,9,dt);
   if(ny<.60){const s=(.60-ny)*46;v.x+=this.n.x*s*dt*4;v.z+=this.n.z*s*dt*4}
   p.x+=v.x*dt;p.z+=v.z*dt;const g=this.floor();if(g<p.y-.62){this.state='air';v.y=-1}else p.y=g>p.y?damp(p.y,g,28,dt):damp(p.y,g,22,dt);
   if(i.jump&&ny>.5){this.state='air';v.y=6.6;this.a.Jump_Start.reset().play();this.js=.32;this.ev.push('jump')}
   if(p.y<-1.15&&g<-1.15){this.state='swim';this.ev.push('splash')}
   this.sp=Math.hypot(v.x,v.z);if(this.tl>0&&this.sp<1.5)this.pose('Jump_Land',k);else this.blendMove(this.sp,1-Math.exp(-8*dt));
   if(this.sp>.6){this.st=(this.st||0)+this.sp*dt;const L=this.sp>6?1.75:this.sp>3?1.25:.78;if(this.st>L){this.st=0;this.ev.push('step')}}}
  else if(this.state==='air'){v.y-=17*dt;if(mag>.05){this.yaw=angl(this.yaw,dir,1-Math.exp(-5*dt));v.x=damp(v.x,Math.sin(dir)*6*mag,1.8,dt);v.z=damp(v.z,Math.cos(dir)*6*mag,1.8,dt)}
   p.addScaledVector(v,dt);this.js=(this.js||0)-dt;this.pose(this.js>0?'Jump_Start':'Jump_Loop',1-Math.exp(-14*dt));const g=this.floor();
   if(i.jump&&this.air>.12&&p.y>g+1.1){this.state='glide';this.gs=Math.max(8,Math.hypot(v.x,v.z)+2);this.ev.push('open')}
   if(p.y<=g&&v.y<=0){p.y=g;const hard=v.y<-11;this.state='ground';this.tl=hard?.45:.2;this.a.Jump_Land.reset().play();v.y=0;this.ev.push('land')}
   if(p.y<-1.1&&g<-1.2){this.state='swim';v.y*=.2;this.ev.push('splash')}}
  else if(this.state==='glide'){const tx=mag>.05?i.x:0,ty=mag>.05?i.y:0;this.turn=damp(this.turn||0,-tx,3.2,dt);this.yaw+=this.turn*dt*1.15;if(mag<.05||Math.abs(tx)<.3){}
   const tgt=ty>.2?21:ty<-.2?8.2:12.8;this.gs=damp(this.gs,tgt,1.1,dt);let sink=ty>.2?-6.2:ty<-.2?-1.7:-1.75;this.gl=damp(this.gl||0,ty>.2?.42:ty<-.2?-.22:0,3,dt);
   this.lift=false;for(const t of this.places.th){const d=Math.hypot(p.x-t.x,p.z-t.z);if(d<t.r+4&&p.y<t.y+125){sink+=10.5*smooth(t.r+4,t.r*.4,d);this.lift=true}}for(const b of this.places.b)if(b.lit){const d=Math.hypot(p.x-b.x,p.z-b.z);if(d<13&&p.y<b.y+130){sink+=11*smooth(13,5,d);this.lift=true}}
   normal(p.x,p.z,this.n);const ab=p.y-Math.max(f,0);if(ab<38&&f>0)sink+=clamp(-(this.n.x*.85+this.n.z*.5),0,.5)*5.5*smooth(38,6,ab);
   if(sink<0)sink*=this.sail||1;v.y=damp(v.y,sink,2.2,dt);v.x=Math.sin(this.yaw)*this.gs;v.z=Math.cos(this.yaw)*this.gs;p.addScaledVector(v,dt);p.y=Math.min(p.y,640);const lim=1015;p.x=clamp(p.x,-lim,lim);p.z=clamp(p.z,-lim,lim);this.pose('Jump_Loop',k);const g=this.floor();
   if(i.jump){this.state='air';this.air=-.35}if(p.y<=g+.05){p.y=g;this.state='ground';this.tl=.3;this.a.Jump_Land.reset().play();v.multiplyScalar(.5);v.y=0;this.ev.push('land')}if(p.y<-.5&&g<-1){this.state='swim';v.multiplyScalar(.3);this.ev.push('splash')}}
  else{const sp=mag<.05?0:i.run?4.2:2.5;if(mag>.05)this.yaw=angl(this.yaw,dir,1-Math.exp(-4*dt));v.x=damp(v.x,Math.sin(this.yaw)*sp,2.5,dt);v.z=damp(v.z,Math.cos(this.yaw)*sp,2.5,dt);v.y=0;p.x+=v.x*dt;p.z+=v.z*dt;const l=1000;p.x=clamp(p.x,-l,l);p.z=clamp(p.z,-l,l);p.y=damp(p.y,-1.38+Math.sin(U.uT.value*1.4)*.05,4,dt);const m=Math.hypot(v.x,v.z);this.pose(m>.7?'Swim_Fwd_Loop':'Swim_Idle_Loop',1-Math.exp(-5*dt));if(this.floor()>-1.2){this.state='ground';p.y=this.floor()}this.st=(this.st||0)+dt*m;if(this.st>2.6){this.st=0;this.ev.push('stroke')}}
  this.present(dt);U.uPl.value.copy(p)}
 /** Orientation, animation and cloth; shared with friends. */
 present(dt){const p=this.p,gl=this.state==='glide';this.wk=damp(this.wk,gl?1:0,gl?7:12,dt);this.wg.visible=this.wk>.03;this.wg.scale.set(.15+.85*this.wk,.5+.5*this.wk,.3+.7*this.wk);
  this.lean=damp(this.lean,gl?(this.turn||0)*-.52:0,5,dt);this.g.position.copy(p);if(this.state==='ride')this.g.position.y+=SEAT+Math.abs(Math.sin(this.hp_||0))*.05;this.g.rotation.set(gl?this.gl:0,this.yaw,this.lean,'YXZ');
  this.tool??=this.o.getObjectByName('tool');this.tool.visible=this.wk<.3&&!['swim','act','ride','fish','down','climb'].includes(this.state);this.mix.update(dt);if(gl||this.wk>.3){for(const[s,n]of[[1,'l'],[-1,'r']]){const b=this.bone('upperarm_'+n),e=this.bone('lowerarm_'+n);this.aim(b,e,t1.set(.42*s,.95,.12),this.wk);this.aim(e,this.bone('hand_'+n),t1.set(-.12*s,1,.1),this.wk)}}
  if(this.state==='ride')for(const[s,n]of[[1,'l'],[-1,'r']]){this.aim(this.bone('thigh_'+n),this.bone('calf_'+n),t1.set(.62*s,-.55,.50),1);this.aim(this.bone('calf_'+n),this.bone('foot_'+n),t1.set(-.10*s,-1,-.18),1);this.aim(this.bone('upperarm_'+n),this.bone('lowerarm_'+n),t1.set(.22*s,-.9,.45),1);this.aim(this.bone('lowerarm_'+n),this.bone('hand_'+n),t1.set(-.25*s,-.12,1),1)}
  if(this.state==='fish'){this.aim(this.bone('upperarm_r'),this.bone('lowerarm_r'),t1.set(-.15,-.8,.6),1);this.aim(this.bone('lowerarm_r'),this.bone('hand_r'),t1.set(.05,.28,1),1)}
  if(this.state==='climb')for(const[s,n]of[[1,'l'],[-1,'r']]){const u=Math.sin(p.y*4)*s;this.aim(this.bone('upperarm_'+n),this.bone('lowerarm_'+n),t1.set(.2*s,.55+u*.5,.7),1);this.aim(this.bone('lowerarm_'+n),this.bone('hand_'+n),t1.set(-.1*s,.8,.5),1);this.aim(this.bone('thigh_'+n),this.bone('calf_'+n),t1.set(.1*s,-.6-u*.35,.6-u*.4),1);this.aim(this.bone('calf_'+n),this.bone('foot_'+n),t1.set(0,-1,-.35),1)}
  this.g.updateMatrixWorld(true);if(dt>0){const n=dt>.022?2:1;for(let a=0;a<n;a++)this.capeStep(dt/n)}
  if(this.friend)return;this.lamp.getWorldPosition(U.uLampP.value);U.uLampP.value.y+=.15;U.uLampP.value.x+=Math.sin(this.yaw)*.45;U.uLampP.value.z+=Math.cos(this.yaw)*.45;U.uLampC.value.setRGB(1.5,.82,.32).multiplyScalar(U.uNight.value*1.15)}
 aim(b,c,d,k){b.updateWorldMatrix(true,true);const o=b.getWorldPosition(V()),e=c.getWorldPosition(V()).sub(o).normalize(),w=d.clone().normalize().applyQuaternion(this.g.quaternion);q1.setFromUnitVectors(e,w);const pw=b.parent.getWorldQuaternion(new T.Quaternion()),bw=b.getWorldQuaternion(new T.Quaternion());const nw=q1.multiply(bw);const nl=pw.invert().multiply(nw);b.quaternion.slerp(nl,k)}
 /** Rolling, riding, fishing, climbing, falling down. */
 extra(dt,i,mag,dir,k){const p=this.p,v=this.v,S=this.state;if(S==='roll'){this.at-=dt;const s=this.at>.22?7.4:2.5;v.x=Math.sin(this.yaw)*s;v.z=Math.cos(this.yaw)*s;p.x+=v.x*dt;p.z+=v.z*dt;const g=this.floor();if(g<p.y-.8){this.state='air';v.y=-1}else p.y=damp(p.y,g,24,dt);this.pose('Roll',1-Math.exp(-26*dt));if(this.at<=0)this.state='ground';return true}
  if(S==='ride'){const tgt=mag<.05?0:(i.run?13.5:mag<.5?2.6:7.5)*mag;if(mag>.05)this.yaw=angl(this.yaw,dir,1-Math.exp(-(this.rs>8?2.1:3.4)*dt));const up=-(Math.sin(this.yaw)*this.n.x+Math.cos(this.yaw)*this.n.z);this.rs=damp(this.rs||0,tgt*clamp(1-Math.max(0,up)*.9,.25,1),tgt<(this.rs||0)?3.2:1.9,dt);const ox=p.x,oz=p.z;v.set(Math.sin(this.yaw)*this.rs,0,Math.cos(this.yaw)*this.rs);p.x+=v.x*dt;p.z+=v.z*dt;const g=this.floor();if(height(p.x,p.z)<-.7&&g<-.7||g-p.y>1.1||Math.abs(p.x)>1010||Math.abs(p.z)>1010){p.x=ox;p.z=oz;this.rs*=.5}else p.y=damp(p.y,g,p.y-g>.8?9:22,dt);this.sp=this.rs;this.pose('Sitting_Idle_Loop',k);if(this.rs>.6){this.st=(this.st||0)+this.rs*dt;if(this.st>(this.rs>4?1.5:1)){this.st=0;this.ev.push('step')}}return true}
  if(S==='fish'){v.set(0,0,0);this.sp=0;p.y=damp(p.y,this.floor(),20,dt);this.pose('Idle_Loop',k);return true}
  if(S==='climb'){v.set(0,0,0);p.x=damp(p.x,this.cl_.x,14,dt);p.z=damp(p.z,this.cl_.z,14,dt);this.yaw=angl(this.yaw,this.cl_.r,1-Math.exp(-12*dt));p.y+=3.6*dt;this.pose('Idle_Loop',k);if(p.y>=this.cl_.y){p.y=this.cl_.y;p.x+=Math.sin(this.cl_.r)*1.1;p.z+=Math.cos(this.cl_.r)*1.1;this.state='ground'}return true}
  if(S==='down'){v.set(0,0,0);p.y=damp(p.y,this.floor(),20,dt);this.pose('Death01',1-Math.exp(-14*dt));return true}return false}
 climb(x,z,y,r){this.state='climb';this.cl_={x,z,y,r}}
 roll(yaw){this.state='roll';this.yaw=yaw;this.at=.62;const a=this.a.Roll;a.timeScale=a.getClip().duration/.72;a.reset().play();this.ev.push('swing')}
 down(){this.state='down';this.a.Death01.reset().play()}
 act(){this.state='act';this.at=1.25;this.a.Interact.reset().play()}
 /** Swing the mallet. The blow lands TS seconds in. */
 hit(){if(this.state!=='ground')return false;this.state='hit';this.T_=.80;this.TS=.30;this.at=this.T_;this.struck=false;this.swings=(this.swings||0)+1;const a=this.a.Sword_Attack;a.timeScale=a.getClip().duration/.98;a.reset().play();this.ev.push('swing');return true}
}
/** Another player: same body and cloth, driven by what they send. */
export class Friend extends Player{
 start(scene,from,col){this.friend=true;this.scene=scene;this.p=V();this.v=V();this.to=V();this.yaw=this.ty=0;this.state=this.net='ground';this.lean=this.turn=this.gl=this.tu=this.tg=this.ht=0;this.clips=from.clips;const o=this.o=clone(from.o);const cl=this.cloth();o.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.userData={};if(m.material===from.cl)m.material=cl}});this.g=new T.Group();this.g.add(o);scene.add(this.g);this.anim();
  if(from.col){/* the copy carries the owner's dye: put the original red back before dyeing */const f=CLOAKS[from.col].c;o.traverse(m=>{if(!m.isSkinnedMesh)return;const a0=m.geometry.attributes.color;let hit=false;for(let k=0;k<a0.count&&!hit;k++)hit=Math.abs(a0.getX(k)-f[0])<.002&&Math.abs(a0.getY(k)-f[1])<.002;if(!hit)return;m.geometry=m.geometry.clone();m.userData.own=1;const a=m.geometry.attributes.color;for(let k=0;k<a.count;k++)if(Math.abs(a.getX(k)-f[0])<.002&&Math.abs(a.getY(k)-f[1])<.002)a.setXYZ(k,...RED)})}
  this.cape();this.wing();this.recolor(col);this.pose('Idle_Loop',1)}
 swing(){this.ht=.8;const a=this.a.Sword_Attack;a.timeScale=a.getClip().duration/.98;a.reset().play()}
 follow(dt,eye){this.dt=dt;const lag=Math.min(this.age||0,.3);t1.copy(this.to).addScaledVector(this.v,lag);if(this.age>1.2)this.v.multiplyScalar(Math.exp(-3*dt));if(this.p.distanceTo(t1)>14)this.p.copy(t1);else{const k=1-Math.exp(-11*dt);this.p.lerp(t1,k)}if(this.net==='ground'||this.net==='hit')this.p.y=Math.max(this.p.y,height(this.p.x,this.p.z)-.02);
  this.yaw=angl(this.yaw,this.ty,1-Math.exp(-12*dt));this.turn=damp(this.turn,this.tu,8,dt);this.gl=damp(this.gl,this.tg,6,dt);this.state=this.net;this.ht-=dt;const k=1-Math.exp(-10*dt),s=Math.hypot(this.v.x,this.v.z);
  const far=this.p.distanceTo(eye);this.g.visible=this.cm.visible=far<420;if(far>=420)return;
  if(this.ht>0)this.pose('Sword_Attack',1-Math.exp(-20*dt));else if(this.talk)this.pose('Idle_Talking_Loop',1-Math.exp(-4*dt));else if(this.net==='roll')this.pose('Roll',1-Math.exp(-26*dt));else if(this.net==='down')this.pose('Death01',k);else if(this.net==='ride')this.pose('Sitting_Idle_Loop',k);else if(this.net==='fish'||this.net==='climb')this.pose('Idle_Loop',k);else if(this.net==='ground'||this.net==='hit')this.blendMove(s,1-Math.exp(-8*dt));else if(this.net==='act')this.pose('Interact',k);else if(this.net==='swim')this.pose(s>.7?'Swim_Fwd_Loop':'Swim_Idle_Loop',k);else this.pose('Jump_Loop',k);
  if(this.net==='act'&&this.was!=='act')this.a.Interact.reset().play();if(this.net!==this.was&&(this.net==='roll'||this.net==='down')){const a=this.a[this.net==='roll'?'Roll':'Death01'];if(this.net==='roll')a.timeScale=a.getClip().duration/.72;a.reset().play()}this.was=this.net;this.present(dt)}
 dispose(){this.scene.remove(this.g,this.cm);this.cg.dispose();this.cl.dispose();this.mix.stopAllAction()}
}
