// Playing together: shows friends, shares what they break and light, keeps one clock.
import * as T from 'three';
import {Net,inClaude} from './net.js';import {Friend,CLOAKS} from './player.js';
import {clamp} from './core.js';
const $=i=>document.getElementById(i),ST=['ground','air','glide','swim','act','hit','roll','ride','fish','down','climb'],v=new T.Vector3(),AB='abcdefghjkmnpqrstuvwxyz23456789';
const num=(x,a,b,d=0)=>typeof x==='number'&&isFinite(x)?clamp(x,a,b):d;const ints=(a,n)=>Array.isArray(a)?a.slice(0,n).filter(x=>Number.isInteger(x)&&x>=0):[];
export class Coop{
 constructor(c){this.c=c;this.f=new Map();this.k=Math.random();this.lit=0;this.t=0;this.state='off';this.net=new Net(s=>this.status(s));
  const S=c.S;$('cname').value=S.name||'';$('cname').oninput=e=>S.name=e.target.value.slice(0,16);
  CLOAKS.forEach((q,i)=>{const b=document.createElement('button');b.type='button';b.className='sw';b.style.background=q.css;b.setAttribute('aria-label','ผ้าคลุม'+q.name);b.onclick=()=>{S.cloak=i;this.sw();c.pl.recolor?.(i)};$('csw').append(b)});this.sw();
  $('crand').onclick=()=>{$('ccode').value=Array.from({length:5},()=>AB[Math.random()*AB.length|0]).join('').toUpperCase()};$('cjoin').onclick=()=>this.join();$('ccode').onkeydown=e=>{if(e.key==='Enter')this.join()};$('cleave').onclick=()=>{this.net.leave();this.code=''};
  $('ccopy').onclick=async()=>{const t=inClaude()?this.code.toUpperCase():this.link();try{await navigator.clipboard.writeText(t);$('ccopy').textContent='คัดลอกแล้ว'}catch{$('ccopy').textContent=t}setTimeout(()=>$('ccopy').textContent=inClaude()?'คัดลอกรหัส':'คัดลอกลิงก์ชวนเพื่อน',2500)};$('ccopy').textContent=inClaude()?'คัดลอกรหัส':'คัดลอกลิงก์ชวนเพื่อน';
  $('chow').textContent=inClaude()?'เพื่อนต้องล็อกอิน claude.ai และได้รับเชิญให้เปิดหน้านี้ก่อน แล้วใส่รหัสเดียวกัน':'ส่งลิงก์ให้เพื่อน หรือให้เพื่อนใส่รหัสเดียวกัน เล่นได้สูงสุด 8 คน';
  let q='';try{q=new URLSearchParams(location.search).get('room')||''}catch{}q=q.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,12);if(q)$('ccode').value=q.toUpperCase();this.invited=!!q;setInterval(()=>{if(document.hidden)this.send()},1000)}
 sw(){[...$('csw').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===(this.c.S.cloak||0)))}
 link(){return location.origin+location.pathname+'?room='+this.code}
 join(){const code=$('ccode').value.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,12);if(code.length<3){$('cst').textContent='ใส่รหัสอย่างน้อย 3 ตัว (ภาษาอังกฤษหรือตัวเลข) หรือกดสุ่มรหัส';return}this.code=code;this.lit=0;this.c.S.name=($('cname').value.trim()||'นักเดินทาง').slice(0,16);$('cname').value=this.c.S.name;this.net.join(code)}
 status(s){this.state=s;for(const[id]of this.f)if(s==='off'||s==='failed')this.drop(id,true);const on=s==='on'||s==='connecting';$('cform').hidden=on;$('croom').hidden=!on;$('cbig').textContent=(this.code||'').toUpperCase();
  $('cst').textContent=s==='connecting'?'กำลังเชื่อมต่อ':s==='failed'?(inClaude()?'เข้าห้องไม่ได้ บัญชีนี้อาจไม่มีสิทธิ์ใช้ห้องของหน้านี้ ให้เจ้าของเชิญผ่านปุ่มแชร์ก่อน':'เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง บางเครือข่ายปิดการเชื่อมต่อแบบนี้ไว้'):'';this.list()}
 list(){const u=$('clist');u.replaceChildren();if(this.state!=='on')return;const add=(n,c)=>{const li=document.createElement('li'),i=document.createElement('i');i.style.background=CLOAKS[c].css;li.append(i,document.createTextNode(n));u.append(li)};add((this.c.S.name||'นักเดินทาง')+' (คุณ)',this.c.S.cloak||0);for(const f of this.f.values())add(f.name,f.col);if(!this.f.size)$('cst').textContent='เข้าห้องแล้ว รอเพื่อนเข้ามา';else $('cst').textContent=`อยู่ด้วยกัน ${this.f.size+1} คน`}
 didLight(i){this.sl=0;this.lit|=1<<i}
 send(){if(this.state!=='on'||!this.c.playing())return;const tn=performance.now(),slow=tn-(this.sl||0)>900;if(slow)this.sl=tn;const{pl,S,hits}=this.c,r=x=>Math.round(x*100)/100;this.net.send({n:S.name||'นักเดินทาง',c:S.cloak||0,k:this.k,q:(this.q=(this.q||0)+1),p:[r(pl.p.x),r(pl.p.y),r(pl.p.z)],v:[r(pl.v.x),r(pl.v.y),r(pl.v.z)],y:r(pl.yaw),s:Math.max(0,ST.indexOf(pl.state)),u:r(pl.turn||0),g:r(pl.gl||0),a:pl.swings||0,h:hits.log,t:r(S.time),...(slow?{b:hits.mine(),l:this.lit}:{}),...this.c.plus.net(slow)})}
 /** The player with the lowest key runs the clock and the night creatures. */
 leader(){let o=null;for(const f of this.f.values())if(typeof f.d_?.k==='number'&&f.d_.k<this.k&&(!o||f.d_.k<o.d_.k))o=f;return o}isLead(){return this.state!=='on'||!this.leader()}
 update(dt){if(this.state==='off')return;this.t+=dt;if(this.t>.08){this.t=0;this.send()}const now=performance.now(),{S,cam,hits,places}=this.c;let lead=null;
  for(const[id,o]of this.net.peers){const d=o.d;if(now-o.t>20000){continue}if(!Array.isArray(d?.p))continue;let f=this.f.get(id);if(!f)f=this.add(id,d);if(f.raw!==d){f.raw=d;this.take(f,d)}f.age=(now-o.t)/1000;if(typeof d.k==='number'&&d.k<this.k&&(!lead||d.k<lead.k))lead=d}
  for(const[id]of this.f){const o=this.net.peers.get(id);if(!o||now-o.t>20000)this.drop(id)}
  if(lead){const t=num(lead.t,0,24,S.time);if(Math.abs(t-S.time)>.06&&Math.abs(t-S.time)<23.9)S.time=t}
  const w=innerWidth,h=innerHeight;for(const f of this.f.values()){f.follow(dt,cam.position);v.set(f.p.x,f.p.y+(f.state==='swim'?1.9:2.15),f.p.z);const d=v.distanceTo(cam.position);v.project(cam);const on=v.z<1&&Math.abs(v.x)<1.05&&Math.abs(v.y)<1.05&&this.c.playing();f.tag.hidden=!on||f.hide;if(on){f.tag.style.transform=`translate(-50%,-100%) translate(${((v.x*.5+.5)*w).toFixed(1)}px,${((-v.y*.5+.5)*h).toFixed(1)}px)`;const t=d>40?`${f.name}  ${Math.round(d)} ม.`:f.name;if(f.tt!==t)f.tag.textContent=f.tt=t}}}
 add(id,d){const f=new Friend();f.start(this.c.scene,this.c.pl,num(d.c,0,CLOAKS.length-1)|0);f.id=id;f.p.set(num(d.p[0],-1015,1015),num(d.p[1],-5,650),num(d.p[2],-1015,1015));f.to.copy(f.p);f.css=CLOAKS[f.col].css;f.first=true;f.sb=new Set();f.tag=document.createElement('div');f.tag.className='nt';$('names').append(f.tag);this.f.set(id,f);this.take(f,d);this.c.say(`${f.name} มาถึงเกาะแล้ว`,4);this.c.snd.play('ui');this.list();return f}
 drop(id,quiet){const f=this.f.get(id);if(!f)return;f.dispose();f.tag.remove();this.c.plus.camp.remote(id,null);this.f.delete(id);if(!quiet)this.c.say(`${f.name} ออกจากเกาะแล้ว`,4);this.list()}
 /** Everything a friend sends is untrusted: bound every number, keep names as text. */
 take(f,d){const n=(typeof d.n==='string'?d.n:'').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g,'').trim().slice(0,16)||'เพื่อน',c=num(d.c,0,CLOAKS.length-1)|0;if(f.name!==n||f.col!==c){f.name=n;if(f.col!==c)f.recolor(c);f.css=CLOAKS[c].css;if(!f.first)this.list()}
  f.to.set(num(d.p[0],-1015,1015),num(d.p[1],-5,650),num(d.p[2],-1015,1015));const V=Array.isArray(d.v)?d.v:[];f.v.set(num(V[0],-40,40),num(V[1],-60,40),num(V[2],-40,40));f.d_=d;if(d.bd!==undefined)this.c.plus.camp.remote(f.id,d.bd);f.ty=num(d.y,-1e4,1e4);f.net=ST[num(d.s,0,10)|0];f.tu=num(d.u,-3,3);f.tg=num(d.g,-1,1);
  const a=num(d.a,0,1e9)|0;if(!f.first&&a!==f.sw)f.swing();f.sw=a;const H=ints(d.h,8);for(let i=0;i+1<H.length;i+=2)if(H[i]>(f.hs??-1)){if(!f.first)this.c.hits.remoteHit(H[i+1],f.to);f.hs=H[i]}
  const B=ints(d.b,160),nw=new Set(B);if(d.b)for(const id of B)if(!f.sb.has(id))this.c.hits.remoteBreak(id,f.to,!f.gotB);if(d.b)f.gotB=1;f.sb=nw;const l=num(d.l,0,127)|0;this.c.places.b.forEach((b,i)=>{if(l>>i&1&&!b.lit)this.c.light(b,f.name)});f.first=false}
}
