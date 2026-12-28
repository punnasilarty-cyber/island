// One small interface over two ways of reaching friends.
//  - inside claude.ai: the page's own live room
//  - anywhere else (GitHub Pages, a local server): WebRTC through PeerJS
// Players only ever send their complete current state, so a lost message or a late arrival heals itself.
const LIB='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',MAX=8;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const load=u=>new Promise((ok,no)=>{if(window.Peer)return ok();const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('lib'));document.head.append(s)});
export const inClaude=()=>typeof window.claude?.use==='function';
export class Net{
 constructor(onStatus){this.peers=new Map();this.st=onStatus;this.run=0}
 set(id,d){const o=this.peers.get(id);if(o){o.d={...o.d,...d};o.t=performance.now()}else if(this.peers.size<MAX)this.peers.set(id,{d,t:performance.now()})}
 async join(code){this.leave();const run=++this.run;this.st('connecting');if(inClaude())return this.claude(code,run);try{await load(LIB)}catch{if(run===this.run)this.st('failed');return}if(run===this.run)this.rtc('sevenlights-'+code,run)}
 leave(){this.run++;this.peers.clear();this.room?.leave?.().catch(()=>{});this.room=null;this.peer?.destroy();this.peer=null;this.conns=null;this.up=null;this.st('off')}
 send(d){if(this.room){this.room.presence(d).catch(()=>{});return}if(this.conns){for(const c of this.conns.values())if(c.open)c.send({i:this.me,d})}else if(this.up?.open)this.up.send({d})}
 async claude(code,run){try{const room=await Promise.race([window.claude.use('room'),wait(15000).then(()=>null)]);if(!room)throw 0;const r=await room.join('isle-'+code);if(run!==this.run){r.leave().catch(()=>{});return}this.room=r;
   const err=()=>{if(run===this.run){this.leave();this.st('failed')}};r.onPeers(({peers})=>{const live=new Set();for(const p of peers){if(p.sameTab||p.kind!=='viewer')continue;live.add(p.peer);if(this.last?.get(p.peer)!==p.presence)this.set(p.peer,p.presence);(this.last??=new Map()).set(p.peer,p.presence)}for(const k of this.peers.keys())if(!live.has(k))this.peers.delete(k)},err);r.onConnection(ok=>{if(run===this.run)this.st(ok?'on':'connecting')},err)}
  catch{if(run===this.run)this.st('failed')}}
 // The first to arrive holds the room's id and relays. If they leave, whoever claims the id next takes over.
 async rtc(id,run){let tries=0;while(run===this.run){const how=await this.host(id,run)||await this.guest(id,run);if(run!==this.run)return;if(how==='lost')tries=0;else if(how==='net'&&++tries>3){this.leave();this.st('failed');return}this.peers.clear();this.st('connecting');await wait(300+Math.random()*1500)}}
 mk(id){const o=window.__peerOpts||{};return id?new window.Peer(id,o):new window.Peer(o)}
 host(id,run){return new Promise(done=>{const p=this.mk(id);let open=false;p.on('open',()=>{if(run!==this.run)return p.destroy();open=true;this.peer=p;this.me='host';this.conns=new Map();this.st('on');const hb=setInterval(()=>{if(p.destroyed||run!==this.run)return clearInterval(hb);for(const c of this.conns.values())if(c.open)c.send({z:1})},2000)});
   p.on('connection',c=>{c.on('open',()=>{if(this.conns.size>=MAX-1)return c.close();this.conns.set(c.peer,c)});c.on('data',m=>{if(!m||typeof m.d!=='object'||!this.conns?.has(c.peer))return;this.set(c.peer,m.d);for(const[k,o]of this.conns)if(k!==c.peer&&o.open)o.send({i:c.peer,d:m.d})});const bye=()=>{if(!this.conns?.delete(c.peer))return;this.peers.delete(c.peer);for(const o of this.conns.values())if(o.open)o.send({x:c.peer})};c.on('close',bye);c.on('error',bye);c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed'){bye();c.close()}})});
   p.on('disconnected',()=>{if(open&&run===this.run&&!p.destroyed)setTimeout(()=>{if(!p.destroyed&&p.disconnected)p.reconnect()},1500)});p.on('close',()=>open&&done('lost'));
   p.on('error',e=>{if(open)return;p.destroy();done(e.type==='unavailable-id'?null:'net')})})}
 guest(id,run){return new Promise(done=>{const p=this.mk();let end=false,got=0;const fin=r=>{if(end)return;end=true;clearInterval(iv);if(this.up)this.up=null;p.destroy();done(r)};const t0=performance.now();const iv=setInterval(()=>{if(run!==this.run)return fin('lost');const n=performance.now();if(got?n-got>7000:n-t0>14000)fin(got?'lost':'net')},500);
   p.on('error',()=>fin(got?'lost':'net'));p.on('open',()=>{const c=p.connect(id,{serialization:'json',reliable:true});c.on('open',()=>{if(run!==this.run)return fin('lost');got=performance.now();this.peer=p;this.up=c;this.st('on')});c.on('data',m=>{got=performance.now();if(!m)return;if(m.x)this.peers.delete(m.x);else if(typeof m.i==='string'&&typeof m.d==='object')this.set(m.i,m.d)});c.on('close',()=>fin('lost'));c.on('error',()=>fin('lost'))})})}
}
