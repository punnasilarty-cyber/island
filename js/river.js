// Mountain stream: pools, waterfalls and drifting spray.
import * as T from 'three';
import {U,W,GLSL} from './core.js';
export class River{
 constructor(scene,tex){const P=W.data.river,n=P.length,S=9,p=[],uv=[],ix=[],sl=[];let L=0;this.falls=[];this.p=P;
  for(let i=0;i<n;i++){const a=P[Math.max(i-1,0)],b=P[Math.min(i+1,n-1)],q=P[i];let dx=0,dz=0;for(let k=-3;k<3;k++){const u=P[Math.max(0,Math.min(n-1,i+k))],v=P[Math.max(0,Math.min(n-1,i+k+1))];dx+=v[0]-u[0];dz+=v[2]-u[2]}const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
   if(i)L+=Math.hypot(q[0]-P[i-1][0],q[1]-P[i-1][1],q[2]-P[i-1][2]);const h=Math.hypot(b[0]-a[0],b[2]-a[2])||.01,st=Math.min(1,Math.max(0,a[1]-b[1])/h/2.2);
   for(let j=0;j<=S;j++){const c=j/S*2-1,w=(3.9-st*.9)*c;p.push(q[0]-dz*w+dx*st*.45*(1-c*c),q[1]+.03+st*.12*Math.sin(j*2.1+i*.3),q[2]+dx*w+dz*st*.45*(1-c*c));uv.push(c,L);sl.push(st);if(i<n-1&&j<S){const k=i*(S+1)+j;ix.push(k,k+S+1,k+1,k+1,k+S+1,k+S+2)}}
   if(i>4&&i<n-1&&P[i-4][1]-q[1]>2.4&&q[1]-P[i+1][1]<.4&&(!this.falls.length||Math.hypot(this.falls.at(-1).x-q[0],this.falls.at(-1).z-q[2])>4))this.falls.push({x:q[0],y:q[1],z:q[2],h:P[i-4][1]-q[1]})}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('aS',new T.Float32BufferAttribute(sl,1));g.setIndex(ix);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...U,uW:{value:tex}},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:`attribute float aS;varying vec2 vU;varying float vS;varying vec3 vWP,vNn;${GLSL}void main(){vU=uv;vS=aS;vNn=normal;vWP=position;vWP.y+=clamp((length(cameraPosition-position)-50.)*.004,0.,1.2);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 vU;varying float vS;varying vec3 vWP,vNn;uniform sampler2D uW;${GLSL}
   void main(){vec3 V=normalize(cameraPosition-vWP);float gd=hgt(vWP.xz),dp=vWP.y-gd;float s=smoothstep(.12,.55,vS);if(s<.5&&dp<.0)discard;
    float t=vU.y-uT*mix(1.3,5.5,s);vec2 q=vec2(vU.x*3.,t);vec2 n=(texture2D(uW,q*vec2(.16,.11)).rg+texture2D(uW,q*vec2(.31,.23)+.4).rg-1.)*(.35+.4*s);
    vec3 N=normalize(vNn*sign(vNn.y+.001)+vec3(n.x,0.,n.y)*.9);float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y)+.05;R=normalize(R);vec3 rf=skyAt(R)*.8+cloudAt(R).rgb*.5;float sh=farSh(vWP);
    float st=vno(vec2(vU.x*17.,t*.55))*.55+vno(vec2(vU.x*38.+4.,t*1.1))*.3+vno(vec2(vU.x*6.,t*.28))*.35;
    float fo=s*smoothstep(.30,.80,st)+(1.-s)*(smoothstep(.62,.86,vno(q*vec2(1.6,.9))*.6+vno(q*vec2(4.,2.1))*.4)*.5+smoothstep(.22,.02,dp)*.45);fo=clamp(fo+smoothstep(.05,.3,vS)*(1.-s)*.7*st,0.,1.);
    vec3 amb=skyAt(vec3(0,1,0));vec3 body=vec3(.020,.052,.042)*(uSunC*.3*sh+amb*2.);float a=mix(.42+.4*clamp(dp,0.,1.),.55,s);vec3 fc=(uSunC*.23*(.35+.65*max(uSun.y,.1))*sh+amb*1.25)*.92;
    vec3 L=uFireP-vWP;fc+=uFireC*.25/(1.+dot(L,L)*.09);vec3 H=normalize(V+uSun);vec3 c=mix(body,rf,F)+uSunC*pow(max(dot(N,H),0.),240.)*2.*sh;float A=mix(a,1.,F);c=mix(c,fc,fo);A=mix(A,.97,fo);
    float e=smoothstep(1.,mix(.86,.72,s),abs(vU.x)+(st-.5)*.3*s);A*=e;gl_FragColor=vec4(fogged(c,vWP)*A,A);}`}));m.frustumCulled=false;m.renderOrder=11;scene.add(m);
  // spray
  const N=this.falls.length*26,a=new Float32Array(N*4),b=new Float32Array(N*2);for(let i=0;i<N;i++){const f=this.falls[i/26|0];a.set([f.x,f.y,f.z,Math.min(1.6,.35+f.h*.09)],i*4);b.set([Math.random(),Math.random()],i*2)}
  const k=new T.InstancedBufferGeometry();k.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));k.setIndex([0,1,2,0,2,3]);k.setAttribute('aP',new T.InstancedBufferAttribute(a,4));k.setAttribute('aR',new T.InstancedBufferAttribute(b,2));k.instanceCount=N;
  const s=new T.Mesh(k,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`attribute vec4 aP;attribute vec2 aR;varying vec2 v;varying float a;varying vec3 vWP;${GLSL}void main(){v=position.xy;float t=fract(aR.x+uT*(.16+.12*aR.y)),an=aR.y*40.;vec3 o=aP.xyz+vec3(cos(an)*2.6*t,t*3.4*aP.w,sin(an)*2.6*t)*aP.w+vec3(.8,0,.5)*t*1.4;vWP=o;vec4 e=viewMatrix*vec4(o,1.);e.xy+=position.xy*aP.w*(.7+2.1*t);a=sin(t*3.1416)*.13*smoothstep(1.,5.,-e.z)*(1.-smoothstep(260.,420.,-e.z));gl_Position=projectionMatrix*e;}`,
   fragmentShader:`varying vec2 v;varying float a;varying vec3 vWP;${GLSL}void main(){float r=length(v);float n=vno(v*2.3+vWP.xz+uT*.4);vec3 c=(uSunC*.17*farSh(vWP)+skyAt(vec3(0,1,0))*1.3);gl_FragColor=vec4(fogged(c,vWP),a*smoothstep(1.,.1,r)*(.5+n*.8));}`}));s.frustumCulled=false;s.renderOrder=17;scene.add(s);this.spray=s}
 near(p){let d=1e9;for(const q of this.p){const e=(q[0]-p.x)**2+(q[1]-p.y)**2+(q[2]-p.z)**2;if(e<d)d=e}return Math.sqrt(d)}
}
