(()=>{
const T=window.THREE;let ok=!!T;
if(ok){try{const c=document.createElement('canvas');ok=!!(c.getContext('webgl')||c.getContext('experimental-webgl'))}catch(e){ok=false}}
if(!ok){window.B3={ok:false};return}
const V=T.Vector3,PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const CC={rojo:0xe5383b,azul:0x3a86ff,amarillo:0xffd60a,blanco:0xf4f4f0,negro:0x2a2a2e,verde:0x2fbf71};
const mat=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.45,metalness:.3},o||{}));
const GH={transparent:true,opacity:0,depthWrite:false};
const add=(p,m,x,y,z)=>{m.position.set(x||0,y||0,z||0);p.add(m);return m};
const box=(p,w,h,d,c,x,y,z,o)=>add(p,new T.Mesh(new T.BoxGeometry(w,h,d),mat(c,o)),x,y,z);
const cyl=(p,r,h,c,x,y,z,o)=>{const m=add(p,new T.Mesh(new T.CylinderGeometry(r,r,h,24),mat(c,o)),x,y,z);m.rotation.x=PI/2;return m};
const ball=(p,r,c,x,y,z,o)=>add(p,new T.Mesh(new T.SphereGeometry(r,12,10),mat(c,o)),x,y,z);
const cnv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),t=new T.CanvasTexture(c);
  const o={t,draw(fn){g.clearRect(0,0,w,h);fn(g,w,h);t.needsUpdate=true}};o.draw(f);return o};
const plane=(p,w,h,x,y,z,cw,ch,f)=>{const o=cnv(cw,ch,f);o.m=add(p,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:o.t,transparent:true})),x,y,z);return o};
const text=(g,s,x,y,size,col,al)=>{g.fillStyle=col;g.font=`700 ${size}px "Chakra Petch",sans-serif`;g.textAlign=al||'center';g.textBaseline='middle';g.fillText(s,x,y)};
const rod=(x1,y1,x2,y2,c)=>{const L=Math.hypot(x2-x1,y2-y1),m=new T.Mesh(new T.CylinderGeometry(.025,.025,L,10),mat(c));
  m.position.set((x1+x2)/2,(y1+y2)/2,.1);m.rotation.z=Math.atan2(y2-y1,x2-x1)-PI/2;return m};
const slot=i=>[(i%3-1)*1.35,i<3?.45:-.95];

let R,S,C,bomb,cv,stage,run=false,raf=0,hits=[],panels=[],mods=[],ups=[],hands=[],view,tgt,disp,act,grab=false,bs=null,distOv=8,distFoc=2,bound=false;
const ray=new T.Raycaster(),nd=new T.Vector2();
const tn=(f,d,t,v)=>window.tone&&window.tone(f,d,t,v);

const MK=[];
MK[0]=(m,v,H)=>{const n=v.wires.length;m.w=[];
  v.wires.forEach((c,i)=>{const y=.36-i*.72/(n-1),col=CC[c],gl=new T.Group(),gr=new T.Group();
    m.g.add(gl,gr);gl.add(rod(-.4,y,-.06,y+.03,col));gr.add(rod(.06,y-.03,.4,y,col));
    [-.42,.42].forEach(x=>ball(m.g,.04,0x8e99a3,x,y,.1));
    const sp=ball(m.g,.05,0xffd60a,0,y,.13,{transparent:true,opacity:0,emissive:0xffd60a});
    H(box(m.g,.9,Math.min(.15,.66/n),.1,0,0,y,.11,GH),'cut',{i});
    const w={cut:false,k:0,t:0};m.w[i]=w;
    ups.push(dt=>{w.k+=((w.cut?1:0)-w.k)*Math.min(1,dt*12);gl.position.set(-.06*w.k,.05*w.k,0);gr.position.set(.06*w.k,-.05*w.k,0);
      if(w.t>0){w.t-=dt;sp.material.opacity=Math.max(0,w.t/.3);sp.scale.setScalar(1+(.3-w.t)*12)}})})};
MK[1]=(m,v,H)=>{const bg=new T.Group();m.g.add(bg);bg.position.set(-.12,.05,.08);m.bg=bg;m.sc=CC[v.strip];
  cyl(bg,.27,.06,0x0c0f11,0,0,0);const cap=cyl(bg,.21,.12,CC[v.color],0,0,.06,{emissive:CC[v.color],emissiveIntensity:.12});
  plane(bg,.34,.12,0,0,.125,256,90,g=>text(g,v.label,128,45,44,'#111'));H(cap,'btn');
  m.st=box(m.g,.1,.62,.05,0x222222,.43,.05,.1);
  ups.push(dt=>{bg.position.z+=((m.bp?.02:.08)-bg.position.z)*Math.min(1,dt*20)})};
MK[2]=(m,v,H)=>{m.pads={};
  [['rojo',-1,1],['azul',1,1],['verde',-1,-1],['amarillo',1,-1]].forEach(([c,sx,sy])=>{
    const p=cyl(m.g,.17,.08,CC[c],sx*.21,sy*.21+.08,.12,{emissive:CC[c],emissiveIntensity:.05});p.material.color.multiplyScalar(.45);H(p,'pad',{c});m.pads[c]=p});
  m.dots=v.seq.map((_,j)=>ball(m.g,.035,0x444444,(j-(v.seq.length-1)/2)*.12,-.5,.1));
  m.flash=c=>{const p=m.pads[c];p.material.emissiveIntensity=1.4;p.material.color.setHex(CC[c]);
    setTimeout(()=>{p.material.emissiveIntensity=.05;p.material.color.setHex(CC[c]).multiplyScalar(.45)},420)}};
MK[3]=(m,v,H)=>{m.p3=0;m.keys=v.syms.map((s,j)=>{const k=box(m.g,.38,.38,.1,0x2c3338,(j%2*2-1)*.21,(j<2?1:-1)*.21+.02,.12);
    plane(k,.3,.3,0,0,.055,128,128,g=>text(g,s,64,66,84,'#ffb627'));H(k,'sym',{s});return k});
  ups.push(dt=>m.keys.forEach(k=>{k.position.z+=((k.pr?.09:.12)-k.position.z)*Math.min(1,dt*20)}))};
MK[4]=(m,v,H)=>{m.W=v.wheels;m.ix=[0,0,0,0,0];m.ds=[];
  v.wheels.forEach((_,k)=>{const x=(k-2)*.21;
    add(m.g,new T.Mesh(new T.ConeGeometry(.07,.1,3),mat(0xffb627)),x,.36,.1);
    const dn=add(m.g,new T.Mesh(new T.ConeGeometry(.07,.1,3),mat(0xffb627)),x,-.22,.1);dn.rotation.z=PI;
    H(box(m.g,.2,.16,.1,0,x,.36,.11,GH),'up',{k});H(box(m.g,.2,.16,.1,0,x,-.22,.11,GH),'dn',{k});
    m.ds[k]=plane(m.g,.18,.26,x,.07,.09,96,144,()=>{})});
  m.set=k=>m.ds[k].draw((g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);text(g,m.W[k][m.ix[k]],w/2,h/2+4,96,'#ffb627')});
  m.W.forEach((_,k)=>m.set(k));H(box(m.g,.7,.14,.08,0xb3261e,0,-.46,.12),'send')};
MK[5]=(m,v,H)=>{[...v.lights].forEach((b,j)=>ball(m.g,.05,b==1?0xffb627:0x333333,(j-2)*.2,.45,.1,{emissive:b==1?0xffb627:0,emissiveIntensity:1}));
  m.sw=[0,1,2,3,4].map(j=>{const x=(j-2)*.2;box(m.g,.12,.5,.04,0x050607,x,.02,.1);
    const kn=box(m.g,.1,.16,.08,0xaab0b8,x,-.12,.14);H(box(m.g,.18,.55,.05,0,x,.02,.12,GH),'sw',{k:j});return{kn,on:0}});
  H(box(m.g,.7,.14,.08,0xb3261e,0,-.46,.12),'ok');
  ups.push(dt=>m.sw.forEach(s=>{s.kn.position.y+=((s.on?.14:-.12)-s.kn.position.y)*Math.min(1,dt*18)}))};

function setSolved(m,v){if(m.done===v)return;m.done=v;m.lamp.material.color.setHex(v?0x35e08a:0x3a1212);m.lamp.material.emissive.setHex(v?0x35e08a:0)}
const lit=(m,on)=>{const s=m.st.material;s.color.setHex(on?m.sc:0x222222);s.emissive.setHex(on?m.sc:0);s.emissiveIntensity=on?1.3:0};

function build(d){
  bomb=new T.Group();S.add(bomb);mods=[];hits=[];panels=[];ups=[];
  box(bomb,4.3,3.6,1,0x2e353c,0,0,0);box(bomb,4.5,3.8,.9,0x14181b,0,0,-.02);
  [-1,1].forEach(sx=>[-1,1].forEach(sy=>cyl(bomb,.06,.06,0x9aa4ad,sx*2.05,sy*1.7,.51)));
  box(bomb,4.1,.6,.04,0x050607,0,1.42,.51);disp=plane(bomb,4,.5,0,1.42,.535,512,64,()=>{});
  const sp=plane(bomb,1.6,.5,0,.2,-.505,512,160,g=>{g.fillStyle='#d9d3bd';g.fillRect(0,0,512,160);text(g,'N.º SERIE',256,40,36,'#555');text(g,d.serial,256,108,76,'#111')});
  sp.m.rotation.y=PI;[-1,0,1].forEach(x=>box(bomb,.5,.9,.08,0x6b5d2e,x*.8,-.95,-.54));
  for(let i=0;i<6;i++){const on=d.on.includes(i),g=new T.Group(),[x,y]=slot(i);g.position.set(x,y,.5);bomb.add(g);
    const base=box(g,1.2,1.2,.08,on?0x1d2328:0x2a3036,0,0,.04);
    [[-.54,-.54],[.54,-.54],[-.54,.54],[.54,.54]].forEach(([a,b])=>cyl(g,.03,.02,0x8e99a3,a,b,.085));
    if(!on)continue;
    base.userData={mod:i};panels.push(base);
    const m={i,g,x0:x,shake:0,done:false};mods[i]=m;
    plane(g,.8,.12,-.2,.52,.085,256,40,c=>text(c,d.titles[i].toUpperCase(),6,20,26,'#9aa4ad','left'));
    m.lamp=ball(g,.04,0x3a1212,.5,.52,.09,{emissive:0x000000});
    const H=(o,a,u)=>{o.userData=Object.assign({a,mod:i},u||{});hits.push(o);return o};
    MK[i](m,d.views[i],H);
    ups.push(dt=>{if(m.shake>0){m.shake-=dt;g.position.x=x+Math.sin(m.shake*70)*.04*(m.shake/.35)}else g.position.x=x});
  }
}

function mkHand(side){
  const g=new T.Group(),gm=mat(0x20262c,{roughness:.8,metalness:.1}),acc=mat(0xff7a1a,{roughness:.6});
  box(g,.16,.06,.16,0x20262c,0,0,.08);box(g,.17,.07,.05,0xff7a1a,0,0,-.01);
  const fs=[-.06,-.02,.02,.06].map(x=>{const p=new T.Group(),f=new T.Mesh(new T.CylinderGeometry(.018,.016,.1,8),gm);
    p.position.set(x,0,.16);f.rotation.x=PI/2;f.position.z=.05;p.add(f);g.add(p);return p});
  const th=new T.Group(),tm=new T.Mesh(new T.CylinderGeometry(.02,.017,.08,8),gm);
  th.position.set(-side*.09,0,.06);th.rotation.y=-side*.7;tm.rotation.x=PI/2;tm.position.z=.04;th.add(tm);g.add(th);
  const arm=new T.Mesh(new T.CylinderGeometry(.05,.07,1,10),mat(0x3b4a2f,{roughness:.9}));
  S.add(g,arm);return{g,arm,fs,side,ix:side>0?0:3,k:0,pT:0,press:0,tgt:null,w:null,hold:false,cl:0}}
function updHand(h,dt,t){
  const hs=view.dist/2.4,q=1-Math.exp(-dt*12);
  h.press+=(h.pT-h.press)*Math.min(1,dt*18);
  const rest=C.localToWorld(new V(h.side*.34*hs,(-.42+Math.sin(t*1.3+h.side)*.012)*hs,-1*hs)),sh=C.localToWorld(new V(h.side*.32*hs,-.75*hs,.2*hs));
  const want=h.tgt||(grab?bomb.localToWorld(new V(h.side*2.4,-.2,.3)):null);
  h.k+=((want?1:0)-h.k)*q;if(want)h.w=want.clone();
  const hover=(h.w||rest).clone();if(h.tgt)hover.z+=.16*hs*(1-h.press);
  const tip=rest.clone().lerp(hover,h.k),dir=tip.clone().sub(sh).normalize();
  h.g.scale.setScalar(hs);h.g.position.copy(tip).addScaledVector(dir,-.26*hs);h.g.lookAt(h.g.position.clone().add(dir));
  const d2=h.g.position.clone().sub(sh);
  h.arm.position.copy(sh).add(h.g.position).multiplyScalar(.5);h.arm.scale.set(hs,d2.length(),hs);h.arm.quaternion.setFromUnitVectors(new V(0,1,0),d2.normalize());
  h.fs.forEach((f,i)=>{const w=h.tgt?(i===h.ix?0:1.45):grab?1.1:(i===h.ix?.25:.8);f.rotation.x+=(w-f.rotation.x)*q});
}
function touch(pt,fn,hold){
  const h=hands[pt.clone().project(C).x<-.15?0:1];clearTimeout(h.cl);h.tgt=pt.clone();h.hold=!!hold;
  setTimeout(()=>{h.pT=1;fn&&fn()},170);
  if(!hold){setTimeout(()=>{h.pT=0},420);h.cl=setTimeout(()=>{if(!h.hold)h.tgt=null},800)}
  return h}
function lift(h){h.pT=0;h.hold=false;h.cl=setTimeout(()=>{if(!h.hold)h.tgt=null},400)}

function ctl(o,hit){
  const u=o.userData,m=mods[u.mod],a=u.a,pt=hit.point;if(!m||m.done)return;
  if(a==='cut')touch(pt,()=>{const w=m.w[u.i];w.cut=true;w.t=.3;tn(900,.08,'square',.05);act(0,{i:u.i})});
  else if(a==='pad')touch(pt,()=>{m.flash(u.c);act(2,{c:u.c})});
  else if(a==='sym')touch(pt,()=>{m.last=o;o.pr=1;setTimeout(()=>{o.pr=0},160);tn(500,.06,'square',.04);act(3,{s:u.s})});
  else if(a==='up'||a==='dn')touch(pt,()=>{const L=m.W[u.k];m.ix[u.k]=(m.ix[u.k]+(a==='up'?1:L.length-1))%L.length;m.set(u.k);tn(520,.04,'square',.04)});
  else if(a==='send')touch(pt,()=>act(4,{w:m.ix.map((i,k)=>m.W[k][i]).join('')}));
  else if(a==='sw')touch(pt,()=>{const s=m.sw[u.k];s.on^=1;tn(s.on?700:450,.05,'square',.04)});
  else if(a==='ok')touch(pt,()=>act(5,{st:m.sw.map(s=>s.on).join('')}));
  else if(a==='btn'){const h=touch(pt,()=>{m.bp=1;tn(200,.06,'square',.05)},true);bs={m,h,t:Date.now(),to:setTimeout(()=>lit(m,true),500)}}
}
function btnUp(){if(!bs)return;const{m,h,t,to}=bs;bs=null;clearTimeout(to);const held=Date.now()-t>500;m.bp=0;lit(m,false);lift(h);act(1,{kind:held?'release':'tap'})}

function focus(i){
  view.focus=i;const ov=document.getElementById('ov');
  if(i<0){tgt.fx=0;tgt.fy=0;tgt.dist=distOv}
  else{const[x,y]=slot(i);tgt.fx=x;tgt.fy=y;tgt.dist=distFoc;tgt.yaw=Math.round(view.yaw/(2*PI))*2*PI;tgt.pitch=0;tgt.px=0;tgt.py=0}
  ov&&(ov.hidden=i<0)}
function flip(){focus(-1);tgt.yaw=Math.round(view.yaw/PI)*PI+PI;tgt.pitch=0;tgt.px=0;tgt.py=0}
function pick(e){const r=cv.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(nd,C);return ray.intersectObjects(hits.concat(panels),false)[0]}
function bindInput(){
  const P=new Map();let lastD=0,mv=0,down=null;
  const d2=()=>{const a=[...P.values()];return Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])};
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);mv=0;
    const tip=document.getElementById('tip');tip&&(tip.style.opacity=0);
    if(P.size===1){const h=pick(e);down={h,ctl:false};
      if(h&&h.object.userData.a&&view.focus===h.object.userData.mod){down.ctl=true;ctl(h.object,h)}}
    else lastD=d2()});
  cv.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;mv+=Math.abs(dx)+Math.abs(dy);
    if(P.size===2){const d=d2();if(lastD)tgt.dist=clamp(tgt.dist*lastD/d,2,15);lastD=d;
      if(view.focus<0){const k=view.dist*.0012;tgt.px=clamp(tgt.px+dx*k,-2.5,2.5);tgt.py=clamp(tgt.py-dy*k,-2,2)}}
    else if(P.size===1&&view.focus<0&&!(down&&down.ctl)&&mv>10){tgt.yaw+=dx*.009;tgt.pitch=clamp(tgt.pitch+dy*.007,-.5,.5);grab=true}});
  const end=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);grab=false;
    if(down&&down.ctl)btnUp();
    else if(P.size===0&&mv<10&&down){const u=down.h&&down.h.object.userData;if(u&&u.mod!=null){if(view.focus!==u.mod)focus(u.mod)}else if(view.focus>=0)focus(-1)}
    if(P.size===0)down=null};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
  addEventListener('resize',resize)}
function resize(){
  if(!stage||stage.hidden||!R)return;const w=stage.clientWidth,h=stage.clientHeight,a=w/h,k=2*Math.tan(25*PI/180);
  R.setSize(w,h,false);C.aspect=a;C.updateProjectionMatrix();
  distOv=Math.max(4.7/(k*a),4/k);distFoc=Math.max(1.35/(k*a),1.4/k);
  if(view)tgt.dist=view.focus<0?distOv:distFoc}
let last=0;
function loop(now){
  if(!run)return;raf=requestAnimationFrame(loop);now=now||performance.now();const dt=Math.min(.05,(now-last)/1000);last=now;
  const q=1-Math.exp(-dt*7);['yaw','pitch','px','py','fx','fy','dist'].forEach(k=>{view[k]+=(tgt[k]-view[k])*q});
  bomb.rotation.set(view.pitch,view.yaw,0);bomb.position.set(view.px,view.py,0);
  C.position.set(view.fx,view.fy,view.dist);C.lookAt(view.fx,view.fy,0);S.updateMatrixWorld(true);
  ups.forEach(f=>f(dt));hands.forEach(h=>updHand(h,dt,now/1000));R.render(S,C)}

function start(d,a){
  act=a;stage=document.getElementById('stage');cv=document.getElementById('cv');stage.hidden=false;
  if(!R){R=new T.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(window.devicePixelRatio||1,2))}
  S=new T.Scene();S.background=new T.Color(0x0b0e11);S.fog=new T.Fog(0x0b0e11,12,30);
  C=new T.PerspectiveCamera(50,1,.05,60);S.add(C);
  S.add(new T.AmbientLight(0xffffff,.75));const dl=new T.DirectionalLight(0xffffff,.9);dl.position.set(2,3,5);S.add(dl);
  const pl=new T.PointLight(0xffb060,.7,20);pl.position.set(-4,2,4);S.add(pl);
  const table=new T.Mesh(new T.PlaneGeometry(60,60),mat(0x10151a,{roughness:.95,metalness:0}));table.rotation.x=-PI/2;table.position.y=-2.1;S.add(table);
  build(d);hands=[mkHand(-1),mkHand(1)];
  view={yaw:0,pitch:0,px:0,py:0,fx:0,fy:0,dist:8,focus:-1};tgt=Object.assign({},view);
  if(!bound){bindInput();bound=true}
  resize();view.dist=tgt.dist;document.getElementById('ov').hidden=true;
  cancelAnimationFrame(raf);run=true;last=performance.now();loop(last)}
function stop(){run=false;cancelAnimationFrame(raf);if(stage)stage.hidden=true;bs&&clearTimeout(bs.to);bs=null}
function status(s){
  s.solved.forEach((v,i)=>mods[i]&&setSolved(mods[i],v));
  const e=s.ev;if(e&&!e.good&&mods[e.mod])mods[e.mod].shake=.35;
  const m2=mods[2];if(m2)m2.dots.forEach((x,j)=>x.material.color.setHex(j<s.p2?0xffb627:0x444444));
  const m3=mods[3];if(m3){if(m3.last&&s.p3>m3.p3)m3.last.material.color.setHex(0x35e08a);if(s.p3===0)m3.keys.forEach(k=>k.material.color.setHex(0x2c3338));m3.p3=s.p3}}
function restore(st){
  if(mods[0])(st.cut||[]).forEach(i=>{const w=mods[0].w[i];if(w){w.cut=true;w.k=1}});
  status({solved:st.solved,p2:st.p2,p3:st.p3})}
function tick(str,strikes,max,low){
  if(!disp)return;const key=[str,strikes,max,low].join('|');if(key===disp.key)return;disp.key=key;
  disp.draw((g,w,h)=>{g.fillStyle='#050607';g.fillRect(0,0,w,h);g.font='700 50px "Share Tech Mono",monospace';g.fillStyle=low?'#ff4d4d':'#ffb627';g.textAlign='left';g.textBaseline='middle';g.fillText(str,16,h/2+2);
    for(let i=0;i<max;i++){g.beginPath();g.arc(w-30-i*38,h/2,12,0,PI*2);g.fillStyle=i<strikes?'#ff4d4d':'#3a1212';g.fill()}})}
function flashSeq(seq){const m=mods[2];if(!m||m.done)return;
  seq.forEach((c,i)=>setTimeout(()=>{m.flash(c);tn({rojo:262,azul:330,verde:392,amarillo:523}[c],.3,'triangle',.05)},i*700))}
window.B3={ok:true,start,stop,status,restore,tick,flashSeq,focus,flip,resize};
})();
