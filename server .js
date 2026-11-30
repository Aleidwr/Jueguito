const path=require('path'),express=require('express'),http=require('http'),{Server}=require('socket.io'),QR=require('qrcode');
const app=express(),srv=http.createServer(app),io=new Server(srv);
app.set('trust proxy',1);app.use(express.static(path.join(__dirname,'public')));
app.get('/qr/:c.svg',async(q,r)=>{const u=`${q.protocol}://${q.get('host')}/?sala=${q.params.c.replace(/\D/g,'')}`;r.type('image/svg+xml').send(await QR.toString(u,{type:'svg',margin:1}))});

const R=a=>a[Math.random()*a.length|0],sh=a=>[...a].sort(()=>Math.random()-.5),pick=(a,n)=>sh(a).slice(0,n);
const fmt=v=>`${v/60|0}:${String(v%60).padStart(2,'0')}`;
const COL=['rojo','azul','amarillo','blanco','negro'],SC=['rojo','azul','verde','amarillo'],SYM=[...'Ωψ¶ж♠☾✦⌘∑Ξ¿ŧ♆☿⚲✂'];
const T=['Cables','Botón','Secuencia','Símbolos','Contraseña','Interruptores'];
const DIFF={
  facil:{n:'Fácil',time:480,max:4,mods:3,len:3,pen:0},
  normal:{n:'Normal',time:300,max:3,mods:5,len:4,pen:10},
  dificil:{n:'Difícil',time:240,max:3,mods:6,len:5,pen:20},
  experto:{n:'Experto',time:180,max:2,mods:6,len:6,pen:30}};
const K=c=>`<b class="k ${c}">${c}</b>`;

function makeGame(d){
  const on=pick([0,1,2,3,4,5],d.mods).sort(),DIG=[...'0123456789'];
  const serial=sh([...pick([...'ABCDEFGHJKLMNPRSTUVWXZ'],3),...pick(DIG,2)]).join('')+R(DIG),odd=serial.slice(-1)%2===1;
  // 0 Cables
  const A=R(COL),B=R(COL.filter(c=>c!==A)),n=R([2,3]);
  const wires=Array.from({length:4+Math.random()*3|0},()=>R(COL));
  const wire=wires.filter(c=>c===A).length>=2?wires.lastIndexOf(A):wires[wires.length-1]===B?0:odd?n-1:n;
  // 1 Botón
  const LB=['ABORTAR','PULSAR','DETENER','ARMAR'],BC=['rojo','azul','amarillo','blanco'];
  const tc=R(BC),tl=R(LB),bc=R(BC),bl=R(LB),sc=R(BC),dg=pick([1,2,3,4,5,6,7,8,9],4);
  const strip=Object.fromEntries(BC.map((c,i)=>[c,dg[i]])),tap=bc===tc||bl===tl;
  // 2 Secuencia
  const smap=[0,1,2].map(()=>{const p=sh(SC);return Object.fromEntries(SC.map((c,i)=>[c,p[i]]))});
  const seq=Array.from({length:d.len},()=>R(SC));
  // 3 Símbolos
  let cols,col,four;
  do{cols=[0,1,2].map(()=>pick(SYM,7));col=R(cols);four=pick(col,4)}while(cols.some(c=>c!==col&&four.every(s=>c.includes(s))));
  const order=col.filter(s=>four.includes(s));
  // 4 Contraseña
  const W=['PLAYA','NUBES','MUNDO','FUEGO','TIGRE','ROCAS','LUNAR','PIANO','VERDE','CARTA','SALTO','BARCO'],L=[...'ABCDEFGHIJLMNOPRSTUV'];
  let word,wheels;
  do{word=R(W);wheels=[...word].map(ch=>sh([ch,...pick(L.filter(x=>x!==ch),5)]))}while(W.filter(w=>[...w].every((ch,i)=>wheels[i].includes(ch))).length!==1);
  // 5 Interruptores
  const bits=()=>Array.from({length:5},()=>R('01')).join('');
  let tbl;do{tbl=Array.from({length:6},()=>[bits(),bits()])}while(new Set(tbl.map(t=>t[0])).size<6||tbl.some(t=>!t[1].includes('1')));
  const sw=R(tbl),f=(s,a,b)=>[...s].map(x=>x==1?a:b).join(' ');

  const man=[
    `<p>1. Si hay 2 o más cables ${K(A)}, corta el <b>último</b> de ese color.</p><p>2. Si no, y el último cable es ${K(B)}, corta el <b>primero</b>.</p><p>3. Si no, mira el <b>último dígito del número de serie</b> (está en la bomba): si es <b>impar</b>, corta el cable número <b>${n}</b>; si es <b>par</b>, el número <b>${n+1}</b>. Se cuenta desde arriba.</p>`,
    `<p>Si el botón es ${K(tc)} o dice <b>${tl}</b>: púlsalo y suéltalo rápido.</p><p>Si no: que lo mantenga pulsado. Se enciende una tira de color. Debe soltarlo cuando el temporizador tenga ese número en cualquier posición:</p><p>${BC.map(c=>`${K(c)} → <b>${strip[c]}</b>`).join('<br>')}</p>`,
    `<p>Cada color que parpadea se pulsa como otro, según los errores acumulados:</p>`+[0,1,2].map(e=>`<p><b>${e} error${e==1?'':'es'}${e==2?' o más':''}</b><br>${SC.map(c=>`${K(c)} → ${K(smap[e][c])}`).join('<br>')}</p>`).join(''),
    `<p>Busca la columna que contiene los 4 símbolos. Debe pulsarlos en el orden de esa columna, de izquierda a derecha.</p>`+cols.map((c,i)=>`<p><b>Columna ${i+1}:</b> <span style="font-size:1.4rem">${c.join(' ')}</span></p>`).join(''),
    `<p>Te dirá las 6 letras de cada columna. Solo una palabra encaja:</p><p>${W.join(' · ')}</p>`,
    `<p>● luz encendida, ○ apagada. ▲ arriba, ▼ abajo. Dile qué luces ve y qué interruptores subir:</p><p>${tbl.map(([a,b])=>`${f(a,'●','○')} → ${f(b,'▲','▼')}`).join('<br>')}</p>`
  ];
  const V=[{t:'wires',wires},{t:'button',color:bc,label:bl,strip:sc},{t:'simon',seq},{t:'symbols',syms:sh(four)},{t:'password',wheels},{t:'switches',lights:sw[0]}];
  return{on,serial,man,views:V.map((v,i)=>on.includes(i)?v:null),sol:{wire,tap,digit:strip[sc],smap,seq,order,word,sw:sw[1]}};
}

const rooms={},clean=n=>String(n||'').trim().slice(0,12)||'Jugador',newTok=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
const push=c=>{const r=rooms[c];if(r)io.to(c).emit('room',{code:c,host:r.host,diff:r.diff,D:DIFF,players:r.players.map(p=>({n:p.name,off:!p.id}))})};
const sendInit=(r,p)=>{const g=r.g;if(!g||!p.id)return;io.to(p.id).emit('init',{...g.pay[p.tok],endsAt:g.endsAt,now:Date.now(),state:{strikes:g.strikes,solved:g.solved,p2:g.p2,p3:g.p3,cut:g.cut}})};
function end(code,g,won,reason){const r=rooms[code];if(!r||r.g!==g)return;clearTimeout(g.t);r.g=null;
  io.to(code).emit('over',{won,reason,left:Math.max(0,Math.round((g.endsAt-Date.now())/1000)),strikes:g.strikes});push(code)}
function drop(code,p){const r=rooms[code];if(!r)return;r.players=r.players.filter(x=>x!==p);
  if(!r.players.length){r.g&&clearTimeout(r.g.t);delete rooms[code];return}
  if(r.host===p.tok)r.host=r.players[0].tok;
  if(r.g)end(code,r.g,false,`${p.name} no volvió a la partida`);else push(code)}

io.on('connection',s=>{
  const enter=(code,name)=>{const p={tok:newTok(),id:s.id,name:clean(name)};rooms[code].players.push(p);s.join(code);s.code=code;s.tok=p.tok;push(code);return p};
  s.on('create',(name,cb)=>{let c;do c=String(100000+Math.random()*900000|0);while(rooms[c]);
    rooms[c]={players:[],host:null,g:null,diff:'normal'};const p=enter(c,name);rooms[c].host=p.tok;push(c);cb&&cb({code:c,tok:p.tok})});
  s.on('join',(code,name,cb)=>{code=String(code).trim();const r=rooms[code];
    if(!r)return cb({err:'No existe esa sala'});if(r.g)return cb({err:'La partida ya empezó'});if(r.players.length>=4)return cb({err:'Sala llena (máx. 4)'});
    const p=enter(code,name);cb({tok:p.tok})});
  s.on('resume',(tok,code,cb)=>{const r=rooms[code],p=r&&r.players.find(x=>x.tok===tok);if(!p)return cb({err:1});
    clearTimeout(p.t);p.id=s.id;s.tok=tok;s.code=code;s.join(code);push(code);sendInit(r,p);cb({ok:true})});
  s.on('diff',k=>{const r=rooms[s.code];if(r&&!r.g&&s.tok===r.host&&DIFF[k]){r.diff=k;push(s.code)}});
  s.on('start',()=>{const r=rooms[s.code];if(!r||r.g||s.tok!==r.host||r.players.length<2||!r.players.every(p=>p.id))return;
    const d=DIFF[r.diff],{on,serial,views,man,sol}=makeGame(d),def=R(r.players),ex=r.players.filter(p=>p!==def),code=s.code;
    const g=r.g={id:newTok(),def:def.tok,sol,strikes:0,max:d.max,pen:d.pen,cut:[],pay:{},solved:[0,1,2,3,4,5].map(i=>!on.includes(i)),p2:0,p3:0,endsAt:Date.now()+d.time*1000};
    g.t=setTimeout(()=>end(code,g,false,'Se acabó el tiempo'),d.time*1000);
    const hold=ex.map(()=>[]),holders=[];on.forEach((i,k)=>{hold[k%ex.length].push(i);holders[i]=ex[k%ex.length].name});
    const base={gid:g.id,titles:T,holders,defuser:def.name,max:d.max,diff:d.n,on};
    g.pay[def.tok]={...base,role:'defuser',views,serial};
    ex.forEach((p,k)=>{g.pay[p.tok]={...base,role:'expert',chapters:hold[k].map(i=>({i,title:T[i],html:man[i]}))}});
    r.players.forEach(p=>sendInit(r,p));
  });
  s.on('act',m=>{const r=rooms[s.code],g=r&&r.g;if(!g||s.tok!==g.def||g.solved[m.mod])return;
    const x=g.sol,code=s.code;let good=false,done=false;
    switch(m.mod){
      case 0:g.cut.push(m.i);good=done=m.i===x.wire;break;
      case 1:{const rem=Math.ceil((g.endsAt-Date.now())/1000);
        good=done=x.tap?m.kind==='tap':m.kind==='release'&&[rem,rem+1].some(v=>fmt(v).includes(String(x.digit)));break}
      case 2:good=m.c===x.smap[Math.min(g.strikes,2)][x.seq[g.p2]];if(good)done=++g.p2===x.seq.length;else g.p2=0;break;
      case 3:good=m.s===x.order[g.p3];if(good)done=++g.p3===4;else g.p3=0;break;
      case 4:good=done=m.w===x.word;break;
      case 5:good=done=m.st===x.sw;break;
      default:return;
    }
    if(!good){g.strikes++;if(g.pen){g.endsAt-=g.pen*1000;clearTimeout(g.t);g.t=setTimeout(()=>end(code,g,false,'Se acabó el tiempo'),Math.max(0,g.endsAt-Date.now()))}}
    if(done)g.solved[m.mod]=true;
    io.to(code).emit('status',{strikes:g.strikes,max:g.max,solved:g.solved,p2:g.p2,p3:g.p3,endsAt:g.endsAt,ev:{mod:m.mod,good,done}});
    if(g.strikes>=g.max)end(code,g,false,'Demasiados errores: la bomba explotó');
    else if(g.endsAt<=Date.now())end(code,g,false,'Se acabó el tiempo');
    else if(g.solved.every(Boolean))end(code,g,true,'Bomba desactivada');
  });
  s.on('disconnect',()=>{const r=rooms[s.code],p=r&&r.players.find(x=>x.id===s.id);if(!p)return;
    p.id=null;push(s.code);const code=s.code;p.t=setTimeout(()=>drop(code,p),r.g?90000:30000)});
});
srv.listen(process.env.PORT||3000,()=>console.log('Bomba coop lista'));
