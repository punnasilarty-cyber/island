// Ties crafting, creatures, animals, contests and errands to the main loop, the panel and the save file.
import {Camp,KINDS,UPS} from './camp.js';import {Foes} from './foes.js';import {Life,FISH} from './life.js';import {Games,GAMES} from './games.js';import {Tales} from './tales.js';import {U,height} from './core.js';import {CLOAKS} from './player.js';
const $=i=>document.getElementById(i),int=(v,a,b,d=0)=>Number.isInteger(v)?Math.min(b,Math.max(a,v)):d;
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!==undefined)e.textContent=s;return e};
export class Plus{
 constructor(c){Object.assign(this,c);this.hp=6;this.hurtT=0;this.safeT=0;this.eatT=0;this.tab=0;this.cool=0;this.x=this.blank()}
 blank(){return{wood:0,stone:0,fish:0,up:{},stat:{},chests:0,puz:0,wins:0,q:[0,0,0,0],track:0,book:{},best:[0,0],home:null,bd:[]}}
 async init(save){this.camp=new Camp(this);this.foes=new Foes(this);this.life=new Life(this);this.games=new Games(this);this.tales=new Tales(this);await Promise.all([this.life.init(),this.tales.init()]);this.load(save);
  this.pl.plus=this;this.hits.got=t=>{const s=t.s||1;let w=0,k=0;if(t.kind==='tree')w=4;else if(t.kind==='rock')k=s>1.4?4:s>.5?2:1;else if(t.kind==='crate'||t.kind==='barrel')w=2;this.bag.wood+=w;this.bag.stone+=k;if(w||k)this.changed()};
  $('btalk').onclick=()=>this.shut();document.querySelectorAll('#tabs button').forEach((b,i)=>b.onclick=()=>{this.tab=i;this.panel()});this.changed()}
 load(s){const x=this.x=this.blank();if(s&&typeof s==='object'){for(const k of['wood','stone','fish'])x[k]=int(s[k],0,99999);x.chests=int(s.chests,0,(1<<17)-1);x.puz=int(s.puz,0,7);x.wins=int(s.wins,0,127);x.track=int(s.track,0,3);for(const u of UPS)if(s.up?.[u.id])x.up[u.id]=1;for(const k of['fire','tent','deck','tower','torch','wall','fish','chest','puz','boss'])x.stat[k]=int(s.stat?.[k],0,99999);x.q=x.q.map((_,i)=>int(s.q?.[i],0,3));if(s.book)for(const k in s.book)if(/^(f[0-7]|deer|fox|horse)$/.test(k))x.book[k]=int(s.book[k],0,999);x.best=[0,1].map(i=>int(s.best?.[i],0,3000));if(Array.isArray(s.home)&&s.home.length===2&&s.home.every(v=>Number.isFinite(v)&&Math.abs(v)<1000))x.home=s.home;x.bd=s.bd}
  this.bag=x;this.camp.load(x.bd);this.apply();this.hp=this.max()}
 save(){return{...this.x,bd:this.camp.pack()}}
 apply(){const u=this.x.up;this.hits.pow=u.mallet?2:1;this.pl.sail=u.sail?.72:1;this.pl.boot=u.boot?1.14:1;const b=$('csw').children;b[6].hidden=!u.gold;b[7].hidden=!u.black}
 max(){return this.x.up.heart?8:6}
 calm(){return!this.S.foes}wins(){return this.x.wins}friends(){const c=this.coop();return c?[...c.f.values()]:[]}name(){return this.S.name||'คุณ'}key(){return this.coop().k}
 stat(k,n=1){this.x.stat[k]=(this.x.stat[k]||0)+n}count(k){return k==='kinds'?Object.keys(this.x.book).filter(b=>b[0]==='f'&&b!=='fox').length:this.x.stat[k]||0}
 coin(n){this.hits.coins+=n;this.snd.play('coin');this.goals()}
 spot(k){if(!this.x.book[k]){this.x.book[k]=1;this.say(`พบ${{deer:'กวาง',fox:'จิ้งจอก',horse:'ม้าป่า'}[k]} บันทึกลงสมุดแล้ว`,3);this.changed()}}
 caught(i,cm){const k='f'+i,o=this.x.book[k];this.x.fish++;this.stat('fish');this.x.book[k]=Math.max(o||0,cm);this.announce(FISH[i].name,`${cm} ซม.${!o?'  ชนิดใหม่':cm>o?'  ตัวใหญ่สุดของคุณ':''}`,3.5);this.snd.play('mote');this.changed()}
 slain(f){const c=f.k?25:3;this.coin(c);this.bag.stone+=f.k?8:1;if(f.k){this.stat('boss');if(f.b!==undefined)this.x.wins|=1<<f.b;this.announce('ล้มยักษ์ศิลาได้แล้ว',`ได้ ${c} เหรียญ`,5)}this.changed()}
 hurt(n){const L=this.pl;if(this.hurtT>0||L.state==='roll'||L.state==='down'||this.paused()||this.calm())return;if(L.state==='fish')this.life.stop();if(L.state==='ride')this.life.dismount();this.hp-=n;this.hurtT=1;this.safeT=0;this.hits.shake=1;this.snd.play('hurt');$('ouch').classList.remove('on');void $('ouch').offsetWidth;$('ouch').classList.add('on');if(!this.told){this.told=1;this.say(this.touch?'กดปุ่ม หลบ ตอนมันง้างแขน':'กด Q ตอนมันง้างแขนเพื่อหลบ',5)}
  if(this.hp<=0){this.hp=0;L.down();const k=Math.min(10,this.hits.coins);this.hits.coins-=k;this.announce('หมดแรง',k?`เสีย ${k} เหรียญ`:'',3);setTimeout(()=>{const h=this.x.home,s=this.places.fire;h?this.travel(h[0]+1.8,h[1]+1.8):this.travel(s.x+2,s.z-1.5);this.hp=this.max();this.hearts();this.goals()},2600)}this.hearts()}
 sleep(b){this.hp=this.max();this.x.home=[Math.round(b.x*10)/10,Math.round(b.z*10)/10];this.fade();if(this.coop().isLead()){this.S.time=6.4;this.say('หลับสบาย ถึงเช้าแล้ว ที่นี่เป็นจุดเกิดใหม่ของคุณ',4)}else this.say('พักจนหายดี ที่นี่เป็นจุดเกิดใหม่ของคุณ',4);this.snd.play('mote');this.changed()}
 eat(){if(this.x.fish<1||this.hp>=this.max())return;this.x.fish--;this.hp=Math.min(this.max(),this.hp+3);this.pl.act();this.snd.play('sizzle');this.say('ย่างปลากิน พลังเพิ่มขึ้น',2.5);this.changed()}
 talk(w,t){$('tw').textContent=w;$('tt').textContent=t;$('talk').hidden=false;this.talking=[this.pl.p.x,this.pl.p.z]}shut(){$('talk').hidden=true;this.talking=null}
 big(t){if(this.bt!==t){this.bt=t;$('big').textContent=t}}dark(v){if(this.dk!==v){this.dk=v;$('dark').hidden=!v}}
 jumped(){this.pl.wk=0}
 changed(){this.hearts();$('mat').textContent=`ไม้ ${this.x.wood}  หิน ${this.x.stone}${this.x.fish?`  ปลา ${this.x.fish}`:''}`;this.goals();if(!$('bag').hidden)this.panel();this.persist()}
 hearts(){const h=$('hp');h.hidden=this.calm();const n=this.max()/2;while(h.children.length<n){const i=document.createElement('i');h.append(i)}while(h.children.length>n)h.lastChild.remove();[...h.children].forEach((e,i)=>e.style.setProperty('--v',Math.max(0,Math.min(2,this.hp-i*2))*50+'%'))}
 // ---- panel
 panel(){document.querySelectorAll('#tabs button').forEach((b,i)=>b.setAttribute('aria-selected',i===this.tab));const o=$('list');o.replaceChildren();const row=(a,b,btn,fn,off)=>{const r=el('div','it'),d=el('div');d.append(el('b','',a),el('span','',b));r.append(d);if(btn){const k=el('button','ghost',btn);k.disabled=!!off;k.onclick=fn;r.append(k)}o.append(r)};
  $('have').textContent=`เหรียญ ${this.hits.coins}   ไม้ ${this.x.wood}   หิน ${this.x.stone}   ปลา ${this.x.fish}`;
  if(this.tab===0)KINDS.forEach((k,i)=>row(k.name,`${k.info}  ใช้ไม้ ${k.wood}${k.stone?` หิน ${k.stone}`:''}`,'สร้าง',()=>{this.close();this.camp.begin(i);this.say(this.touch?'หันหาที่ว่าง แล้วแตะ วาง':'หันหาที่ว่าง คลิกหรือกด F เพื่อวาง  X เพื่อเลิก',5)},!this.camp.can(k)));
  if(this.tab===1)UPS.forEach(u=>{const w=u.wood||0,s=u.stone||0;row(u.name,`${u.info}  ${u.coin} เหรียญ${s?` หิน ${s}`:''}${w?` ไม้ ${w}`:''}`,this.x.up[u.id]?'มีแล้ว':'แลก',()=>{this.hits.coins-=u.coin;this.x.stone-=s;this.x.wood-=w;this.x.up[u.id]=1;this.apply();if(u.id==='heart')this.hp=this.max();this.snd.play('lit');this.changed()},this.x.up[u.id]||this.hits.coins<u.coin||this.x.stone<s||this.x.wood<w)});
  if(this.tab===2)GAMES.forEach((g,i)=>row(g.name,g.info+(i<2&&this.x.best[i]?`  สถิติ ${this.games.show(this.x.best[i],i)}`:''),'เริ่ม',()=>{this.close();this.games.start(i)},!!this.games.g||i===2&&!this.friends().length));
  if(this.tab===3){FISH.forEach((f,i)=>{const v=this.x.book['f'+i];row(v?f.name:'ยังไม่พบ',v?`ใหญ่สุด ${v} ซม.`:`${f.lake?'ทะเลสาบ':'ทะเล'}${f.night?' ตอนกลางคืน':''}`)});for(const[k,a]of[['deer','กวาง'],['fox','จิ้งจอก'],['horse','ม้าป่า']])row(this.x.book[k]?a:'ยังไม่พบ',this.x.book[k]?'พบแล้ว':'สัตว์บนเกาะ')}}
 // ---- input
 /** Runs before the player moves. */
 input(i){const L=this.pl;if(this.games.frozen()||L.state==='down'){i.x=i.y=0;i.jump=i.hit=i.act=i.roll=false}if(L.state==='fish'&&(Math.hypot(i.x,i.y)>.4||i.jump)){this.life.stop();i.jump=false}if(i.roll&&L.state==='ground')L.roll(Math.hypot(i.x,i.y)>.1?Math.atan2(-i.x,i.y)+i.camYaw:L.yaw);i.roll=false;if(L.state==='ride')i.jump=false}
 /** The hit button, when something other than a swing should happen. */
 hitKey(){if(this.camp.place>=0){this.camp.put();return true}if(this.pl.state==='fish'){this.life.reel();return true}return this.pl.state==='ride'}
 strike(){const L=this.pl,P=L.p,d=this.hits.pow;this.foes.strike(P,L.yaw,d);this.games.strike(P,L.yaw);if(!this.tales.strike(P,L.yaw))this.camp.strike(P,L.yaw)}
 offer(){const P=this.pl.p,L=this.pl;if(L.state==='down')return null;if(this.talking)return{label:'ปิด',fn:()=>this.shut()};if(this.camp.place>=0)return{label:'เลิกสร้าง',fn:()=>this.camp.stop()};if(L.state==='fish')return{label:'ดึง',fn:()=>this.life.reel()};const g=this.games.offer();if(g)return g;if(L.state==='ride')return this.life.offer(P);if(L.state!=='ground')return null;let b=null;const t=o=>{if(o&&(!b||o.d<b.d))b=o};t(this.tales.offer(P));t(this.camp.offer(P));t(this.life.offer(P));
  if(this.x.fish&&this.hp<this.max()){const f=this.places.fire,d=Math.min(Math.hypot(f.x-P.x,f.z-P.z),...this.camp.fires().filter(o=>o.b.k===0).map(o=>o.d));if(d<2.6)t({d,label:'ย่างปลา',fn:()=>this.eat()})}return b}
 floor(P,r){this.tales.collide(P,r);return this.camp.floor(P,r)}
 solid(f,x,y,z){return this.tales.solid(f,x,y,z)}
 marks(){const o=this.tales.marks(),h=this.x.home;if(h)o.push({x:h[0],z:h[1],c:'#9fe07a',t:'เต็นท์',m:1});const g=this.games.g;if(g?.on&&g.k===0&&this.games.goal)return[{...this.games.goal,c:'#ffb35c',t:''}];return o}
 net(slow){return{...this.games.net(),m:this.coop().isLead()?this.foes.pack():0,mh:this.foes.log,...(slow?{bd:this.camp.pack()}:{})}}
 update(dt){const L=this.pl,P=L.p,co=this.coop(),lead=co.isLead(),fr=this.friends();if(this.paused()&&!fr.length)dt=0;const who=[{p:P,up:L.state!=='down'&&L.state!=='glide'&&!this.games.g?.on},...fr.map(f=>({p:f.p,up:f.net!=='down'&&f.net!=='glide'}))];
  if(!lead){const l=co.leader();if(l?.d_)this.foes.take(l.d_.m)}for(const f of fr){const h=f.d_?.mh;if(Array.isArray(h))for(let i=0;i+2<h.length&&i<12;i+=3)if(Number.isInteger(h[i])&&h[i]>(f.mhs??-1)){if(lead&&f.mhs!==undefined)this.foes.damage(h[i+1],h[i+2]===2?2:1,f.p);f.mhs=h[i]}f.mhs??=0;this.games.hear(f);f.hide=this.games.hidden()}
  this.camp.update(dt);this.foes.update(dt,lead,who);this.life.update(dt);this.games.update(dt);this.tales.update(dt);
  this.hurtT-=dt;this.safeT+=dt;const f=this.places.fire,fire=Math.min(Math.hypot(f.x-P.x,f.z-P.z),...this.camp.fires().filter(o=>o.b.k===0).map(o=>o.d));if(this.hp<this.max()&&this.hp>0&&this.safeT>(fire<6?2.5:14)){this.safeT=fire<6?0:6;this.hp++;this.hearts()}
  if(this.talking&&Math.hypot(P.x-this.talking[0],P.z-this.talking[1])>4)this.shut();if((this.cool-=dt)<0){this.cool=.25;$('tq').hidden=!this.foes.near(P,16)||this.calm();$('th').textContent=this.camp.place>=0?'วาง':L.state==='fish'?'ดึง':'ตี';const t=this.tales.text();if($('g4').textContent!==t)$('g4').textContent=t}}
}
