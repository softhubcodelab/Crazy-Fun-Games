const HOME=location.protocol==='file:'?'../index.html':'../';
try{const h=JSON.parse(localStorage.getItem('cfg_history')||'[]').filter(x=>x.f!=='ludo-star');h.unshift({f:'ludo-star',t:Date.now()});localStorage.setItem('cfg_history',JSON.stringify(h.slice(0,50)))}catch(e){}
if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});

const $=document.getElementById('app'),root=document.documentElement,$id=i=>document.getElementById(i);
const PAL={
 4:[{n:'Red',c:'#e53935',l:'#ffcdd2'},{n:'Green',c:'#43a047',l:'#c8e6c9'},{n:'Yellow',c:'#f5a400',l:'#ffecb3'},{n:'Blue',c:'#1e88e5',l:'#bbdefb'}],
};
const ORD={4:[0,2,1,3]};
const OFF=[[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]];
const BOTS=['Sam','Max','Zoe','Leo','Kai'];
const PLACE=['1st','2nd','3rd','4th'];
const MEDAL=['🥇','🥈','🥉','4th','5th','6th'],RANKTXT=['🥇 1st','🥈 2nd','🥉 3rd','4th','5th','6th'];
const aOf=()=>4;

// ---- board geometry: A arms (4 or 6), 13 track cells per arm, centered at (0,0) ----
function buildBoard(A){
  const d=1.5/Math.tan(Math.PI/A),R=Math.PI/180,N=13*A;
  const phi=Array.from({length:A},(_,a)=>(-90+a*360/A)*R);
  const pt=(a,x,y)=>{const u=[Math.sin(phi[a]),-Math.cos(phi[a])],v=[Math.cos(phi[a]),Math.sin(phi[a])];return[u[0]*y+v[0]*x,u[1]*y+v[1]*x]};
  const track=[],home=[],fin=[],yard=[];
  for(let a=0;a<A;a++){
    for(let i=0;i<6;i++)track.push(pt(a,-1,d+.5+i));
    track.push(pt(a,0,d+5.5));
    for(let j=0;j<6;j++)track.push(pt(a,1,d+5.5-j));
    home.push(Array.from({length:5},(_,k)=>pt(a,0,d+4.5-k)));
    fin.push(pt(a,0,d*.62));
  }
  const h=A===4?3:2.2,r=(h+1.5)/Math.sin(Math.PI/A);
  for(let a=0;a<A;a++){const th=phi[a]+Math.PI/A;yard.push([Math.sin(th)*r,-Math.cos(th)*r])}
  const start=Array.from({length:A},(_,a)=>13*a+8),safe=new Set();
  start.forEach(s=>{safe.add(s);safe.add((s+8)%N)});
  return{A,N,M:N-1,FIN:N+4,d,phi,track,home,fin,yard,h,start,safe,E:A===4?7.5:10.8};
}
const BOARDS={};const getBoard=A=>BOARDS[A]||(BOARDS[A]=buildBoard(A));

let P={name:'You',n:2,mute:false,lang:'en'};
try{Object.assign(P,JSON.parse(localStorage.getItem('ludo_prefs')||'{}'))}catch(e){}
P.n=Math.min(4,Math.max(2,+P.n||2));
const savePrefs=()=>{try{localStorage.setItem('ludo_prefs',JSON.stringify(P))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let screen='menu',H=[],G=null,S=null,mode='bot',raf=0,cv=null,hits=[],AC;

function theme(c){root.style.setProperty('--acc',c||'#e53935')}
function beep(f,d=.08,type='sine',v=.07){if(P.mute)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(AC.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.stop(AC.currentTime+d)}catch(e){}}
function hdr(){return `<div class="hdr"><button class="btn ghost" id="bk">← Back</button><span class="sp"></span><button class="btn ghost" id="mu">${P.mute?'🔇':'🔊'}</button><a class="btn ghost" href="${HOME}">🏠 Home</a></div>`}
function bindHdr(){
  $id('bk').onclick=back;
  $id('mu').onclick=()=>{P.mute=!P.mute;savePrefs();$id('mu').textContent=P.mute?'🔇':'🔊'};
}
function stopAll(){G=null;cancelAnimationFrame(raf);cv=null}
function nav(s){H.push(screen);screen=s;render()}
function back(){
  if(screen==='play'){if(!confirm('Leave this game?'))return;stopAll();H=[];screen='menu';return render()}
  if(screen==='win'){stopAll();H=[];screen='menu';return render()}
  if(H.length){screen=H.pop();return render()}
  location.href=HOME;
}
function render(){if(screen!=='play'&&screen!=='win')theme();({menu,setup,rules,play,win})[screen]();bindHdr()}

function menu(){
  $.innerHTML=hdr()+`<div class="title">Ludo Star</div><div class="card"><h2>Classic board game</h2><div class="sub">2 to 4 players. Roll the dice and bring all 4 pawns home!</div>
  <div class="menu"><button class="btn" id="m1">🤖 Play vs Computer</button><button class="btn" id="m2" style="background:#2f7bf5">👥 Play with Friends</button><button class="btn" id="m3" style="background:#e8a317">📖 How to play</button></div></div>`;
  $id('m1').onclick=()=>{mode='bot';newSetup();nav('setup')};
  $id('m2').onclick=()=>{mode='friends';newSetup();nav('setup')};
  $id('m3').onclick=()=>nav('rules');
}
const RULES=[
 'Each player has 4 pawns that start in their colored yard. Play with 2 to 4 players.',
 'Roll a <b>6</b> to bring a pawn onto your start square. Then move one pawn per roll, clockwise.',
 'After a full lap, your pawn enters your colored home column. You need the <b>exact number</b> to reach the center.',
 'Landing on a single opponent pawn sends it back to its yard.',
 'Pawns on a ★ square or a start square are <b>safe</b> and cannot be captured.',
 '<b>Double:</b> two of your pawns on the same square (outside ★ and start squares) cannot be captured. If an opponent lands on your double, the opponent’s pawn is sent back instead.',
 'You roll again after a <b>6</b>, a capture, or when a pawn reaches the center. Three 6s in a row lose your turn.',
 'When a player gets all 4 pawns home, they get a rank and leave the game. The others keep playing, and the last player left is the <b>loser</b>.'];
function rules(){
  $.innerHTML=hdr()+`<div class="card"><h2>How to play</h2><ol class="rules">${RULES.map(t=>`<li>${t}</li>`).join('')}</ol></div>`;
}
// ---- setup ----
function fixColors(){
  const A=aOf(S.n),used=new Set();
  S.pl.forEach(p=>{if(p.color>=0&&p.color<A&&!used.has(p.color))used.add(p.color);else p.color=-1});
  S.pl.forEach(p=>{if(p.color<0){const c=ORD[A].find(k=>!used.has(k));p.color=c;used.add(c)}});
}
function setN(n){
  const oldA=S.pl.length?aOf(S.pl.length):aOf(n);S.n=n;
  while(S.pl.length<n){const i=S.pl.length,bot=mode==='bot';S.pl.push({human:bot?i===0:true,name:bot?(i===0?(P.name||'You'):BOTS[(i-1)%5]):'Player '+(i+1),color:-1})}
  S.pl.length=n;if(oldA!==aOf(n))S.pl.forEach(p=>p.color=-1);fixColors();
}
function newSetup(){
  if(mode==='bot')S={n:2,pl:[{human:true,name:P.name||'You',color:Math.min(3,Math.max(0,+P.color||0))},{human:false,name:'Computer',color:-1}]};
  else{S={n:P.n,pl:[]};setN(P.n)}
}
function setupBot(){
  theme(PAL[4][S.pl[0].color].c);
  $.innerHTML=hdr()+`<div class="card"><h2>Play vs Computer</h2>
  <label>Your name</label><input id="nm" maxlength="12" value="${esc(S.pl[0].name)}" placeholder="Enter your name">
  <label>Your color</label><div class="cols">${PAL[4].map((c,k)=>`<button class="sw${k===S.pl[0].color?' on':''}" data-c="${k}" style="background:${c.c}">${c.n}</button>`).join('')}</div>
  <div class="sub" style="margin-top:12px">You play against Computer. It picks any other color.</div>
  <button class="btn" id="go">Start game ▶</button></div>`;
  document.querySelectorAll('.sw').forEach(b=>b.onclick=()=>{S.pl[0].color=+b.dataset.c;P.color=S.pl[0].color;savePrefs();setupBot();bindHdr()});
  $id('nm').oninput=e=>{S.pl[0].name=e.target.value;P.name=e.target.value;savePrefs()};
  $id('go').onclick=startGame;
}
function setup(){
  if(mode==='bot')return setupBot();
  theme();const A=aOf(S.n),pal=PAL[A],bot=mode==='bot';
  const old=document.querySelector('#app>.card'),keep=old?old.scrollTop:0;
  $.innerHTML=hdr()+`<div class="card"><h2>${bot?'Play vs Computer':'Play with Friends'}</h2>
  <label>Players</label><div class="seg">${[2,3,4].map(n=>`<button data-n="${n}" class="${n===S.n?'on':''}">${n}</button>`).join('')}</div>
  ${S.pl.map((p,i)=>`<div class="prow" style="--pc:${pal[p.color].c}"><button class="ty" data-i="${i}">${p.human?'🙂 Human':'🤖 Computer'}</button><input data-i="${i}" maxlength="12" value="${esc(p.name)}" placeholder="Player ${i+1} name"><div class="dots">${pal.map((c,k)=>`<button class="dot${k===p.color?' on':''}" data-i="${i}" data-c="${k}" style="background:${c.c}" aria-label="${c.n}"></button>`).join('')}</div></div>`).join('')}
  <div class="sub" style="margin-top:10px">Pick a color for each player. Mix humans and computers as you like.</div>
  <button class="btn" id="go">Start game ▶</button></div>`;
  const card=document.querySelector('#app>.card');if(card)card.scrollTop=keep;
  const again=()=>{setup();bindHdr()};
  document.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{P.n=+b.dataset.n;savePrefs();setN(P.n);again()});
  document.querySelectorAll('.ty').forEach(b=>b.onclick=()=>{const p=S.pl[+b.dataset.i];p.human=!p.human;again()});
  document.querySelectorAll('.dot').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i,k=+b.dataset.c,o=S.pl.findIndex(q=>q.color===k);
    if(o>=0&&o!==i)S.pl[o].color=S.pl[i].color;S.pl[i].color=k;again();
  });
  document.querySelectorAll('.prow input').forEach(inp=>inp.oninput=e=>{const i=+inp.dataset.i;S.pl[i].name=e.target.value;if(i===0&&bot){P.name=e.target.value;savePrefs()}});
  $id('go').onclick=startGame;
}
function startGame(){
  stopAll();const B=getBoard(aOf(S.n));
  if(mode==='bot'){const h=S.pl[0].color,rest=[0,1,2,3].filter(k=>k!==h);S.pl[1]={human:false,name:'Computer',color:rest[Math.floor(Math.random()*rest.length)]}}
  const players=S.pl.map((p,i)=>({color:p.color,name:(p.name||'').trim()||(p.human?(mode==='bot'?'You':'Player '+(i+1)):BOTS[i%5]),bot:!p.human})).sort((a,b)=>a.color-b.color);
  G={B,players,pos:players.map(()=>[-1,-1,-1,-1]),dv:players.map(()=>0),turn:Math.max(0,players.findIndex(p=>!p.bot)),phase:'roll',sixes:0,mv:[],msg:'',rank:[]};
  H=['menu','setup'];screen='play';render();
}
// ---- game screen ----
function play(){
  const B=G.B,pal=PAL[B.A];
  const info=G.players.map((p,i)=>{const th=B.phi[p.color]+Math.PI/B.A;return{i,up:Math.cos(th)>.01,x:Math.sin(th)}});
  const pan=o=>{const p=G.players[o.i],c=pal[p.color];return `<div class="pp" id="pp${o.i}" style="--pc:${c.c};--pl:${c.l}"><span class="av">${p.bot?'🤖':'🙂'}</span><div class="pn"><b>${esc(p.name)}</b><small id="rk${o.i}"></small></div><div class="dice" id="dice${o.i}"></div></div>`};
  const row=up=>info.filter(o=>o.up===up).sort((a,b)=>a.x-b.x).map(pan).join('');
  $.innerHTML=hdr()+`<div class="prow2">${row(true)}</div><div class="gw"><canvas class="cv" id="cv"></canvas></div><div class="prow2">${row(false)}</div><div class="bar"><div class="bmsg" id="msg"></div></div>`;
  cv=$id('cv');
  new ResizeObserver(paint).observe(cv.parentElement);
  cv.addEventListener('pointerdown',onTap);
  G.players.forEach((_,i)=>{setDice(i,0);$id('pp'+i).onclick=()=>{if(G&&G.phase==='roll'&&G.turn===i&&!G.players[i].bot)roll()}});
  startTurn();
}
const PIPS={0:[],1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function setDice(i,v){const el=$id('dice'+i);if(el)el.innerHTML=Array.from({length:9},(_,k)=>`<i${PIPS[v].includes(k)?' class="p"':''}></i>`).join('')}
function ui(){
  const pl=G.players[G.turn];theme(PAL[G.B.A][pl.color].c);
  G.players.forEach((p,i)=>{
    $id('pp'+i).classList.toggle('act',i===G.turn&&G.phase!=='over');
    const r=G.rank.indexOf(i);$id('rk'+i).textContent=r>=0?RANKTXT[r]:(p.bot?'Computer':'Human');
    $id('dice'+i).classList.toggle('me',i===G.turn&&G.phase==='roll'&&!p.bot);
  });
  $id('msg').textContent=G.msg;paint();
}
const later=(fn,ms)=>{const g=G;setTimeout(()=>{if(g===G&&screen==='play')fn()},ms)};
function startTurn(){
  const pl=G.players[G.turn];G.phase='roll';G.sixes=0;
  G.msg=pl.bot?`${pl.name} is rolling…`:`${pl.name}: tap your dice to roll.`;
  ui();if(pl.bot)later(roll,900);
}
function nextTurn(){const n=G.players.length;let k=G.turn;do{k=(k+1)%n}while(G.rank.includes(k));G.turn=k;startTurn()}
function roll(){
  if(!G||G.phase!=='roll')return;const g=G,i=g.turn;g.phase='rolling';
  const d=$id('dice'+i);d.classList.remove('me');d.classList.add('rolling');let k=0;
  const iv=setInterval(()=>{
    if(g!==G||screen!=='play'){clearInterval(iv);return}
    setDice(i,1+Math.floor(Math.random()*6));beep(300+k*25,.04,'square',.03);
    if(++k>=8){clearInterval(iv);d.classList.remove('rolling');afterRoll(1+Math.floor(Math.random()*6))}
  },80);
}
const trackIdx=(pi,t)=>{const B=G.B,p=G.pos[pi][t];return p>=0&&p<B.M?(B.start[G.players[pi].color]+p)%B.N:-1};
const movable=(pi,v)=>[0,1,2,3].filter(t=>{const p=G.pos[pi][t];return p<0?v===6:p+v<=G.B.FIN});
function afterRoll(v){
  const pi=G.turn,pl=G.players[pi];G.dv[pi]=v;setDice(pi,v);beep(600,.12);
  G.sixes=v===6?G.sixes+1:0;
  if(G.sixes>=3){G.msg='Three 6s in a row! Turn lost.';ui();later(nextTurn,1400);return}
  const mv=movable(pi,v);
  if(!mv.length){G.msg=`${pl.name} rolled ${v}. No move possible.`;ui();later(nextTurn,1200);return}
  if(pl.bot||mv.length===1){const t=pl.bot?botPick(pi,v,mv):mv[0];G.msg=`${pl.name} rolled ${v}.`;ui();later(()=>doMove(t),pl.bot?750:400);return}
  G.phase='pick';G.mv=mv;G.msg=`${pl.name} rolled ${v}. Tap a pawn to move.`;ui();startPulse();
}
function foesAt(pi,ti){return G.players.map((q,qi)=>qi===pi?[]:[0,1,2,3].filter(u=>trackIdx(qi,u)===ti))}
function enemyAt(pi,ti){return foesAt(pi,ti).some(a=>a.length)}
function threat(pi,ti){for(let k=1;k<=6;k++)if(enemyAt(pi,(ti-k+G.B.N)%G.B.N))return true;return false}
function botPick(pi,v,mv){
  const B=G.B,c=G.players[pi].color;let best=-1e9,bt=mv[0];
  mv.forEach(t=>{
    const p=G.pos[pi][t],np=p<0?0:p+v;let s=Math.random()*5+np*.3;
    if(p<0)s+=45;if(np===B.FIN)s+=90;if(np>=B.M)s+=15;
    if(np<B.M){const ti=(B.start[c]+np)%B.N;if(B.safe.has(ti))s+=25;else{const f=foesAt(pi,ti),mine=[0,1,2,3].filter(u=>u!==t&&trackIdx(pi,u)===ti).length;if(f.some(a=>a.length>=2))s-=90;else{if(f.some(a=>a.length===1))s+=80;if(mine>=1)s+=20;else if(threat(pi,ti))s-=30}}}
    if(p>=0&&p<B.M){const ci=(B.start[c]+p)%B.N,same=[0,1,2,3].filter(u=>trackIdx(pi,u)===ci).length;if(!B.safe.has(ci)&&same<2&&threat(pi,ci))s+=28}
    if(s>best){best=s;bt=t}
  });
  return bt;
}
async function doMove(t){
  const g=G,B=g.B,pi=g.turn,v=g.dice||g.dv[pi],pl=g.players[pi];
  if(g.phase==='anim')return;g.phase='anim';g.mv=[];cancelAnimationFrame(raf);
  const alive=()=>g===G&&screen==='play';
  let p=g.pos[pi][t];
  if(p<0){g.pos[pi][t]=0;beep(520,.1);paint();await sleep(320)}
  else for(let i=0;i<v;i++){g.pos[pi][t]=++p;beep(380+p*3,.05,'triangle');paint();await sleep(150);if(!alive())return}
  if(!alive())return;
  let extra=v===6,cap=false,blocked=false;const ti=trackIdx(pi,t);
  if(ti>=0&&!B.safe.has(ti)){
    const foes=foesAt(pi,ti);
    if(foes.some(a=>a.length>=2)){g.pos[pi][t]=-1;blocked=true;beep(200,.3,'sawtooth',.08)}
    else foes.forEach((a,qi)=>a.forEach(u=>{g.pos[qi][u]=-1;cap=true}));
  }
  const np=g.pos[pi][t];
  if(cap){beep(160,.3,'sawtooth',.08);extra=true}
  if(np===B.FIN){beep(880,.25);extra=true}
  paint();
  if(g.pos[pi].every(x=>x===B.FIN)){
    g.rank.push(pi);
    const left=g.players.map((_,i)=>i).filter(i=>!g.rank.includes(i));
    if(left.length<=1){if(left.length===1)g.rank.push(left[0]);over();return}
    beep(988,.3);g.msg=`${pl.name} finished in ${RANKTXT[g.rank.length-1]} place!`;ui();later(nextTurn,1500);return;
  }
  if(blocked&&!extra){g.msg=`${pl.name} landed on a double and the pawn went back to the yard.`;ui();later(nextTurn,1500);return}
  if(extra){g.phase='roll';g.msg=blocked?`${pl.name} landed on a double and went back. Rolled a 6, roll again.`:cap?`${pl.name} captured a pawn! Roll again.`:np===B.FIN?`${pl.name} reached home! Roll again.`:`${pl.name} got a 6. Roll again.`;ui();if(pl.bot)later(roll,900);return}
  nextTurn();
}
function over(){
  G.phase='over';const last=G.players[G.rank[G.rank.length-1]];
  G.msg=`Game over! ${last.name} lost.`;ui();
  [660,784,988,1318].forEach((f,i)=>setTimeout(()=>beep(f,.2),i*160));
  later(()=>{screen='win';render()},1500);
}
function win(){
  const pal=PAL[G.B.A],first=G.players[G.rank[0]];theme(pal[first.color].c);
  $.innerHTML=hdr()+`<div class="card"><div class="big dance">🏆</div><h2>${esc(first.name)} wins!</h2>
  <ul class="ranks">${G.rank.map((pi,k)=>{const p=G.players[pi],lost=k===G.rank.length-1&&G.rank.length>1;
    return `<li style="border-left:8px solid ${pal[p.color].c}"><span>${lost?'😢':MEDAL[k]}</span><span style="flex:1">${esc(p.name)}</span><small>${lost?'Lost':PLACE[k]}</small></li>`}).join('')}</ul>
  <button class="btn" id="pa">Play again</button><button class="btn" id="mn" style="background:#6b7280">Menu</button></div>`;
  $id('pa').onclick=startGame;$id('mn').onclick=()=>{stopAll();H=[];screen='menu';render()};
}
// ---- drawing ----
function xy(pi,t){
  const B=G.B,a=G.players[pi].color,p=G.pos[pi][t];
  if(p<0){const y=B.yard[a],s=B.A===4?1:B.h*.34,o=[[-s,-s],[s,-s],[-s,s],[s,s]][t];return[y[0]+o[0],y[1]+o[1]]}
  if(p<B.M)return B.track[(B.start[a]+p)%B.N];
  if(p<B.FIN)return B.home[a][p-B.M];
  const f=B.fin[a],o=OFF[t];return[f[0]+o[0],f[1]+o[1]];
}
function rr(x,X,Y,w,h,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()}
function star(x,cx,cy,r){x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r*.45:r;x.lineTo(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad)}x.closePath()}
function shade(hex,f){const n=parseInt(hex.slice(1),16),m=f>0?255:0,k=Math.abs(f),ch=s=>Math.round(((n>>s)&255)*(1-k)+m*k);return `rgb(${ch(16)},${ch(8)},${ch(0)})`}
function pawn(x,X,Y,r,c,lift){
  x.beginPath();x.ellipse(X+.03,Y+r*.9,r*.9,r*.3,0,0,7);x.fillStyle='rgba(0,0,0,.28)';x.fill();
  Y-=lift;
  const g=x.createLinearGradient(X-r,0,X+r,0);g.addColorStop(0,shade(c,.3));g.addColorStop(.45,c);g.addColorStop(1,shade(c,-.3));
  x.beginPath();x.moveTo(X-r*.9,Y+r*.9);x.bezierCurveTo(X-r*.9,Y+r*.55,X-r*.3,Y+r*.35,X-r*.28,Y-r*.2);x.lineTo(X+r*.28,Y-r*.2);x.bezierCurveTo(X+r*.3,Y+r*.35,X+r*.9,Y+r*.55,X+r*.9,Y+r*.9);x.closePath();
  x.fillStyle=g;x.fill();x.lineWidth=r*.16;x.strokeStyle='#fff';x.lineJoin='round';x.stroke();
  x.beginPath();x.arc(X,Y-r*.42,r*.56,0,7);x.fillStyle=c;x.fill();x.stroke();
  x.beginPath();x.arc(X-r*.18,Y-r*.6,r*.17,0,7);x.fillStyle='rgba(255,255,255,.65)';x.fill();
}
function paint(){
  if(!cv||!G)return;
  const B=G.B,E=B.E,pal=PAL[B.A],dpr=window.devicePixelRatio||1,s=cv.clientWidth;if(!s)return;
  const px=Math.round(s*dpr);if(cv.width!==px){cv.width=cv.height=px}
  const x=cv.getContext('2d');x.setTransform(px/(2*E),0,0,px/(2*E),px/2,px/2);x.clearRect(-E,-E,2*E,2*E);
  x.save();rr(x,-E,-E,2*E,2*E,.7*E/7.5);x.clip();x.fillStyle=B.A===4?'#fff':'#f6f1e7';x.fillRect(-E,-E,2*E,2*E);
  const active=new Set(G.players.map(p=>p.color));
  pal.forEach((c,a)=>{
    const [cx,cy]=B.yard[a];x.globalAlpha=active.has(a)?1:.25;x.fillStyle=c.c;
    if(B.A===4){x.fillRect(cx-3,cy-3,6,6);x.fillStyle='#fff';rr(x,cx-2,cy-2,4,4,.6);x.fill()}
    else{x.beginPath();x.arc(cx,cy,2.2,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,1.85,0,7);x.fill()}
    const q=B.A===4?1:B.h*.34;
    [[-q,-q],[q,-q],[-q,q],[q,q]].forEach(o=>{x.beginPath();x.arc(cx+o[0],cy+o[1],B.A===4?.75:.52,0,7);x.fillStyle=c.l;x.fill();x.lineWidth=.08;x.strokeStyle=c.c;x.stroke()});
    x.globalAlpha=1;
  });
  const cell=(p,rot,fill)=>{x.save();x.translate(p[0],p[1]);x.rotate(rot);x.fillStyle=fill;x.fillRect(-.5,-.5,1,1);x.strokeRect(-.5,-.5,1,1);x.restore()};
  x.lineWidth=.05;x.strokeStyle='#8f98a8';
  B.track.forEach((p,T)=>{
    const si=B.start.indexOf(T);cell(p,B.phi[Math.floor(T/13)],si>=0?pal[si].c:'#fff');
    if(si>=0){star(x,p[0],p[1],.3);x.fillStyle='rgba(255,255,255,.9)';x.fill()}
    else if(B.safe.has(T)){star(x,p[0],p[1],.36);x.fillStyle='#9aa3b2';x.fill()}
  });
  B.home.forEach((h,a)=>h.forEach(p=>cell(p,B.phi[a],pal[a].c)));
  const rad=B.d/Math.cos(Math.PI/B.A),cor=th=>[Math.sin(th)*rad,-Math.cos(th)*rad];
  pal.forEach((c,a)=>{const p1=cor(B.phi[a]-Math.PI/B.A),p2=cor(B.phi[a]+Math.PI/B.A);x.beginPath();x.moveTo(0,0);x.lineTo(p1[0],p1[1]);x.lineTo(p2[0],p2[1]);x.closePath();x.fillStyle=c.c;x.fill();x.strokeStyle='#fff';x.lineWidth=.05;x.stroke()});
  x.restore();
  // pawns
  const list=[];G.players.forEach((pl,pi)=>[0,1,2,3].forEach(t=>{const [X,Y]=xy(pi,t);list.push({pi,t,X,Y,p:G.pos[pi][t]})}));
  const grp={};list.forEach(o=>{if(o.p>=0&&o.p<B.FIN){const k=o.X.toFixed(2)+','+o.Y.toFixed(2);(grp[k]=grp[k]||[]).push(o)}});
  Object.values(grp).forEach(a=>{if(a.length>1){const of=[[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]];a.forEach((o,i)=>{o.X+=of[i%4][0];o.Y+=of[i%4][1];o.r=.27})}});
  list.sort((a,b)=>a.Y-b.Y);hits=[];
  const pu=(Math.sin(performance.now()/170)+1)/2;
  list.forEach(o=>{
    const c=pal[G.players[o.pi].color].c,r=o.r||(o.p===B.FIN?.25:o.p<0?(B.A===4?.5:.36):.4);
    const pick=G.phase==='pick'&&o.pi===G.turn&&G.mv.includes(o.t);
    if(pick){x.beginPath();x.ellipse(o.X,o.Y+r*.9,r*1.2+.1*pu,r*.45,0,0,7);x.lineWidth=.1;x.strokeStyle='#1f2430';x.stroke();hits.push({t:o.t,X:o.X,Y:o.Y,r:r+.3})}
    pawn(x,o.X,o.Y,r,c,pick?.12*pu:0);
  });
}
function startPulse(){cancelAnimationFrame(raf);const f=()=>{if(!G||G.phase!=='pick')return;paint();raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
function onTap(e){
  if(!G||G.phase!=='pick')return;
  const E=G.B.E,b=cv.getBoundingClientRect(),ux=((e.clientX-b.left)/b.width*2-1)*E,uy=((e.clientY-b.top)/b.height*2-1)*E;
  let best=null,bd=1e9;
  hits.forEach(h=>{const d=Math.hypot(h.X-ux,h.Y-uy);if(d<h.r&&d<bd){bd=d;best=h}});
  if(best)doMove(best.t);
}
render();
