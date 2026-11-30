const HOME=location.protocol==='file:'?'../index.html':'../';
try{const h=JSON.parse(localStorage.getItem('cfg_history')||'[]').filter(x=>x.f!=='number-guessing-game');h.unshift({f:'number-guessing-game',t:Date.now()});localStorage.setItem('cfg_history',JSON.stringify(h.slice(0,50)))}catch(e){}
if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
const $=document.getElementById('app'),root=document.documentElement;
const COLORS=[{n:'Coral',c:'#e8553d'},{n:'Ocean',c:'#2f7bf5'},{n:'Emerald',c:'#14a06f'},{n:'Violet',c:'#8a5cf6'}];
const SHOP=[
{f:'👨',p:30,t:'Boys'},{f:'🧔',p:40,t:'Boys'},{f:'🎅',p:50,t:'Boys'},{f:'👷',p:60,t:'Boys'},{f:'🤴',p:80,t:'Boys'},
{f:'👩',p:30,t:'Girls'},{f:'👵',p:40,t:'Girls'},{f:'👰',p:50,t:'Girls'},{f:'🧕',p:60,t:'Girls'},{f:'👸',p:80,t:'Girls'},
{f:'🐱',p:40,t:'Cartoons'},{f:'🐶',p:40,t:'Cartoons'},{f:'🐼',p:50,t:'Cartoons'},{f:'🦊',p:50,t:'Cartoons'},{f:'🐸',p:60,t:'Cartoons'},
{f:'🐵',p:60,t:'Cartoons'},{f:'🦁',p:70,t:'Cartoons'},{f:'🦄',p:80,t:'Cartoons'},{f:'👽',p:90,t:'Cartoons'},{f:'🐲',p:100,t:'Cartoons'}];
let D={coins:0,owned:['👦','👧'],name:'',face:'👦',color:0,mute:false};
try{Object.assign(D,JSON.parse(localStorage.getItem('ngg_save')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('ngg_save',JSON.stringify(D))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let G={},screen='menu',H=[],T=null,tab='Boys',note='';

function theme(i){root.style.setProperty('--acc',i==null?'#12a4a4':COLORS[i].c)}
function say(t){if(D.mute)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';speechSynthesis.speak(u)}catch(e){}}
function nav(s){H.push(screen);screen=s;draw()}
function back(){
  clearTimeout(T);
  if(['play','lock','cover','vs','win'].includes(screen)){
    if(screen!=='win'&&screen!=='vs'&&!confirm('Leave this game?'))return;
    H=[];screen='menu';return draw();
  }
  if(screen==='setup'&&G.si===1){G.si=0;G.tmp={...G.p[0]};return draw()}
  if(H.length){screen=H.pop();return draw()}
  location.href=HOME;
}
function hdr(){
  return `<div class="hdr"><button class="btn ghost" id="bk">← Back</button><span class="sp"></span><span class="coin">💰 ${D.coins}</span><button class="btn ghost" id="mu">${D.mute?'🔇':'🔊'}</button><a class="btn ghost" href="${HOME}">🏠 Home</a></div>`;
}
function bindHdr(){
  document.getElementById('bk').onclick=back;
  document.getElementById('mu').onclick=()=>{D.mute=!D.mute;save();draw()};
}
const $id=i=>document.getElementById(i);
function grid(mode,g){
  let h='';
  for(let n=1;n<=100;n++){
    const x=mode==='play'&&G.x[g].has(n),s=G.sel===n;
    h+=`<button class="cell${x?' x':''}${s?' sel':''}" data-n="${n}">${x?'✖':n}</button>`;
  }
  return h;
}
function bindGrid(on){
  document.querySelectorAll('.cell').forEach(b=>b.onclick=()=>{
    if(!on||b.classList.contains('x'))return;G.sel=+b.dataset.n;draw();
  });
}
function draw(){
  ({menu,setup,vs,lock,cover,play,win,shop})[screen]();
  bindHdr();
}

function menu(){
  theme(null);
  $.innerHTML=hdr()+`<div class="title">Number Guessing Game</div>
  <div class="card"><h2>Lock a secret number (1–100)</h2><div class="sub">Guess your opponent’s number before they find yours!</div>
  <div class="menu"><button class="btn" id="m1">🤖 Play vs Bot</button><button class="btn" id="m2" style="background:#2f7bf5">👥 2 Players</button><button class="btn" id="m3" style="background:#e8a317">🛍️ Shop</button></div></div>`;
  $id('m1').onclick=()=>startMode('bot');$id('m2').onclick=()=>startMode('2p');$id('m3').onclick=()=>{note='';nav('shop')};
}
function startMode(m){
  const f=D.owned.includes(D.face)?D.face:'👦';
  G={mode:m,p:[null,null],si:0,tmp:{name:D.name,face:f,color:D.color}};nav('setup');
}
function setup(){
  const i=G.si,t=G.tmp,taken=i===1?G.p[0].color:-1;
  if(t.color===taken)t.color=COLORS.findIndex((c,k)=>k!==taken);
  theme(t.color);
  const title=G.mode==='bot'?'Your profile':`Player ${i+1} profile`;
  $.innerHTML=hdr()+`<div class="card"><h2>${title}</h2>
  <label>Name</label><input id="nm" maxlength="12" placeholder="Enter your name" value="${esc(t.name)}">
  <label>Face</label><div class="faces">${D.owned.map(f=>`<button class="face${f===t.face?' on':''}" data-f="${f}">${f}</button>`).join('')}</div>
  <label>Color</label><div class="cols">${COLORS.map((c,k)=>`<button class="sw${k===t.color?' on':''}" data-c="${k}" ${k===taken?'disabled':''} style="background:${c.c}">${c.n}</button>`).join('')}</div>
  <button class="btn" id="nx">Next ▶</button></div>`;
  $id('nm').oninput=e=>t.name=e.target.value;
  document.querySelectorAll('.face').forEach(b=>b.onclick=()=>{t.face=b.dataset.f;draw()});
  document.querySelectorAll('.sw').forEach(b=>b.onclick=()=>{t.color=+b.dataset.c;draw()});
  $id('nx').onclick=()=>{
    const name=t.name.trim()||(G.mode==='bot'?'Player':'Player '+(i+1));
    G.p[i]={name,face:t.face,color:t.color};
    if(i===0){D.name=name;D.face=t.face;D.color=t.color;save()}
    if(G.mode==='bot'){
      const rest=COLORS.map((c,k)=>k).filter(k=>k!==t.color);
      G.p[1]={name:'Sam',face:'🤖',color:rest[Math.floor(Math.random()*rest.length)],bot:true};nav('vs');
    }else if(i===0){
      G.si=1;G.tmp={name:'',face:D.owned.find(f=>f!==t.face)||t.face,color:COLORS.findIndex((c,k)=>k!==t.color)};draw();
    }else nav('vs');
  };
}
function vs(){
  const [a,b]=G.p;theme(a.color);
  const card=p=>`<div class="pc" style="--c:${COLORS[p.color].c}"><div class="av">${p.face}</div><b>${esc(p.name)}</b><small>${COLORS[p.color].n}</small></div>`;
  $.innerHTML=hdr()+`<div class="card"><h2>Get ready!</h2><div class="vs">${card(a)}<i>VS</i>${card(b)}</div><button class="btn" id="st">Start ▶</button></div>`;
  $id('st').onclick=()=>{initGame();nav('lock')};
}
function initGame(){
  G.secret=[0,0];G.x=[new Set(),new Set()];G.sel=null;G.fb=null;G.turn=0;G.li=0;G.busy=false;
  G.cand=Array.from({length:100},(_,k)=>k+1);
}
function lock(){
  const P=G.p[G.li];theme(P.color);
  $.innerHTML=hdr()+`<div class="who"><span class="av">${P.face}</span><div><b>${esc(P.name)}</b><small>Choose your secret number</small></div></div>
  <div class="card msgbox">${G.mode==='2p'?'Don’t let the other player see!':'Pick a number from 1 to 100'}</div>
  <div class="gw"><div class="grid">${grid('lock')}</div></div><button class="btn" id="ok" ${G.sel?'':'disabled'}>${G.sel?'Lock in '+G.sel+' 🔒':'Select a number'}</button>`;
  bindGrid(true);
  $id('ok').onclick=()=>{
    G.secret[G.li]=G.sel;G.sel=null;
    if(G.mode==='bot'){G.secret[1]=1+Math.floor(Math.random()*100);G.turn=0;screen='play';draw();return}
    if(G.li===0){G.li=1;toCover(1,'lock')}else{G.turn=0;toCover(0,'play')}
  };
}
function toCover(to,next){G.cv={to,next};screen='cover';draw()}
function cover(){
  const P=G.p[G.cv.to];theme(P.color);
  $.innerHTML=hdr()+`<div class="card"><div class="big">${P.face}</div><h2>Pass the device to ${esc(P.name)}</h2><div class="sub">Make sure the other player is not looking.</div><button class="btn" id="rd">I’m ready ▶</button></div>`;
  $id('rd').onclick=()=>{screen=G.cv.next;draw()};
}
function fbText(f){
  const P=G.p[f.g],O=G.p[1-f.g],s=P.bot?P.name:'You',be=P.bot?'is':'are';
  if(f.level===0)return `${s} guessed the wrong number.`;
  if(f.level===1)return `${s} ${be} close to the secret number of ${O.name}.`;
  return `${s} ${be} very close to the secret number of ${O.name}.`;
}
function play(){
  const g=G.turn,P=G.p[g],O=G.p[1-g],fb=G.fb;theme(P.color);
  const msg=fb?fbText(fb):(P.bot?`${P.name} is thinking…`:`Guess the secret number of ${O.name}`);
  const live=!P.bot&&!G.busy;
  let btn='';
  if(!P.bot){
    if(G.busy&&G.mode==='2p')btn=`<button class="btn" id="nx">Next ▶</button>`;
    else if(!G.busy)btn=`<button class="btn" id="ok" ${G.sel?'':'disabled'}>${G.sel?'Guess '+G.sel+' 🎯':'Select a number'}</button>`;
  }
  $.innerHTML=hdr()+`<div class="who"><span class="av">${P.face}</span><div><b>${esc(P.name)}</b><small>${P.bot?'Bot’s turn':'Your turn'}</small></div></div>
  <div class="card msgbox ${fb?(fb.level?'near':'bad'):''}">${esc(msg)}</div><div class="gw"><div class="grid">${grid('play',g)}</div></div>${btn}`;
  bindGrid(live);
  if($id('ok'))$id('ok').onclick=()=>doGuess(G.sel);
  if($id('nx'))$id('nx').onclick=()=>{const o=1-G.turn;G.turn=o;G.sel=null;G.fb=null;G.busy=false;toCover(o,'play')};
}
function doGuess(n){
  const g=G.turn,sec=G.secret[1-g];G.sel=n;G.busy=true;
  if(n===sec){
    G.winner=g;G.fb=null;draw();say(G.p[g].name+' found the number!');
    T=setTimeout(()=>{if(G.mode==='2p'||g===0){D.coins+=10;G.reward=10}else G.reward=0;save();screen='win';draw()},1300);return;
  }
  const diff=Math.abs(n-sec),level=diff<=5?2:diff<=10?1:0;
  G.x[g].add(n);G.fb={g,n,level};
  if(G.p[g].bot)G.cand=G.cand.filter(c=>{const d=Math.abs(c-n);return c!==n&&(level===2?d<=5:level===1?d>5&&d<=10:d>10)});
  const text=fbText(G.fb);say(text);draw();
  if(G.mode==='bot')T=setTimeout(()=>{
    G.turn=1-g;G.sel=null;G.fb=null;G.busy=false;
    if(G.turn===1)botTurn();else draw();
  },2800);
}
function botTurn(){
  G.busy=true;draw();
  T=setTimeout(()=>{
    const n=G.cand[Math.floor(Math.random()*G.cand.length)];G.sel=n;draw();
    T=setTimeout(()=>doGuess(n),900);
  },1400);
}
function win(){
  const P=G.p[G.winner],O=G.p[1-G.winner];theme(P.color);
  $.innerHTML=hdr()+`<div class="card"><div class="big dance">${P.face}</div><h2>${esc(P.name)} wins! 🎉</h2>
  <div class="sub">${esc(P.name)} found the secret number of ${esc(O.name)}: <b>${G.secret[1-G.winner]}</b></div>
  ${G.reward?`<p class="note">+${G.reward} coins 💰</p>`:''}
  <button class="btn" id="pa">Play again</button><button class="btn" id="mn" style="background:#6b7280">Menu</button></div>`;
  say(P.name+' wins!');
  $id('pa').onclick=()=>{initGame();H=['menu','vs'];screen='lock';draw()};
  $id('mn').onclick=()=>{H=[];screen='menu';draw()};
}
function shop(){
  theme(null);
  const items=SHOP.filter(i=>i.t===tab);
  $.innerHTML=hdr()+`<div class="card"><h2>🛍️ Face Shop</h2><div class="sub">Win games to earn coins. Coins and faces are saved on this device.</div>
  <div class="note">${esc(note)}</div>
  <div class="tabs">${['Boys','Girls','Cartoons'].map(t=>`<button class="btn${t===tab?'':' off'}" data-t="${t}">${t}</button>`).join('')}</div>
  <div class="shop">${items.map(i=>{const own=D.owned.includes(i.f);
    return `<div class="item"><div class="e">${i.f}</div>${own?'<button class="btn" disabled>Owned ✓</button>':`<button class="btn" data-b="${i.f}" ${D.coins<i.p?'disabled':''}>Buy 💰${i.p}</button>`}</div>`}).join('')}</div>
  <div class="sub" style="margin-top:12px">Free faces: 👦 👧</div></div>`;
  document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;note='';draw()});
  document.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{
    const it=SHOP.find(i=>i.f===b.dataset.b);
    if(D.coins>=it.p&&!D.owned.includes(it.f)){D.coins-=it.p;D.owned.push(it.f);save();note='Bought '+it.f+'! Use it in your profile.'}
    draw();
  });
}
draw();
