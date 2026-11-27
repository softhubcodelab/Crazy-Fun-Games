const $=document.getElementById('app');
let coins=0;
try{coins=+localStorage.getItem('gtn_coins')||0}catch(e){}
function addCoins(n){coins+=n;try{localStorage.setItem('gtn_coins',coins)}catch(e){}}
let S;
function say(t){try{const u=new SpeechSynthesisUtterance(t);u.rate=1.1;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
function names(){return S.mode==='bot'?['You','Sam the bot']:['Player 1','Player 2']}
function topBar(){return `<div class="top"><span>🎓 Guess the Number</span><span class="coins">🪙 ${coins}</span></div>`}

function menu(){
  $.innerHTML=topBar()+`<h1>Guess the Number</h1>
  <div class="card"><div class="msg">Pick a secret number 1–100</div>
  <div class="sub">Take turns guessing your opponent’s number. After every guess you hear “Higher!” or “Lower!”. First to guess right wins!</div>
  <div class="menu"><button id="b1">🤖 Play vs Sam the bot</button><button class="alt" id="b2">👥 2 Players (same screen)</button></div></div>`;
  document.getElementById('b1').onclick=()=>start('bot');
  document.getElementById('b2').onclick=()=>start('2p');
}
function start(mode){
  S={mode,secret:[0,0],turn:0,phase:'pick',picker:0,sel:null,lo:[1,1],hi:[100,100],log:[[],[]],fb:null,cover:null};
  render();
}
function render(){
  const n=names();
  if(S.cover){
    $.innerHTML=topBar()+`<div class="card"><div class="msg">📱 Pass the device to ${S.cover.who}</div><div class="sub">${S.cover.note}</div><div class="menu"><button id="go">I’m ready</button></div></div>`;
    document.getElementById('go').onclick=()=>{S.cover=null;render()};return;
  }
  if(S.phase==='win'){
    $.innerHTML=topBar()+`<div class="card"><div class="dance">💃</div><div class="msg">${S.winner} won!</div><div class="sub">Secret numbers: ${n[0]} = ${S.secret[0]}, ${n[1]} = ${S.secret[1]}${S.reward?'<br>+'+S.reward+' coins 🪙':''}</div>
    <div class="menu"><button id="again">Play again</button><button class="ghost" id="home">Menu</button></div></div>`;
    document.getElementById('again').onclick=()=>start(S.mode);
    document.getElementById('home').onclick=menu;return;
  }
  let lo=1,hi=100,head,sub,btn;
  if(S.phase==='pick'){
    head=`${n[S.picker]}: choose your secret number`;sub=S.mode==='2p'?'Don’t let the other player see!':'Sam will try to find it.';btn='Lock in secret 🔒';
  }else{
    lo=S.lo[S.turn];hi=S.hi[S.turn];
    head=`${n[S.turn]}: guess ${S.mode==='bot'?'Sam’s':n[1-S.turn]+'’s'} number`;sub=`It’s between ${lo} and ${hi}`;btn='Guess! 🎯';
  }
  let g='';for(let i=1;i<=100;i++){g+=`<button data-n="${i}" class="${i<lo||i>hi?'off':''}${S.sel===i?' sel':''}">${i}</button>`}
  const lg=S.log[S.turn].map(x=>`<span>${x.g} ${x.h?'⬆':'⬇'}</span>`).join('');
  $.innerHTML=topBar()+`<div class="card"><div class="msg">${head}</div><div class="sub">${sub}</div>
  ${S.fb?`<div class="hl ${S.fb.up?'up':'down'}">${S.fb.t}</div><div class="sub">${S.fb.who} guessed ${S.fb.g}</div>`:''}</div>
  <div class="grid">${g}</div>
  <div class="log">${lg}</div>
  <button id="ok" ${S.sel?'':'disabled'}>${S.sel?btn+' ('+S.sel+')':btn}</button>`;
  $.querySelectorAll('.grid button').forEach(b=>b.onclick=()=>{S.sel=+b.dataset.n;render()});
  document.getElementById('ok').onclick=confirmPick;
}
function confirmPick(){
  if(!S.sel)return;
  if(S.phase==='pick'){
    S.secret[S.picker]=S.sel;S.sel=null;
    if(S.mode==='bot'){S.secret[1]=1+Math.floor(Math.random()*100);S.phase='play';S.turn=0;render();return}
    if(S.picker===0){S.picker=1;S.cover={who:'Player 2',note:'Pick your secret number.'};render();return}
    S.phase='play';S.turn=0;S.cover={who:'Player 1',note:'Time to guess Player 2’s number.'};render();return;
  }
  doGuess(S.sel);
}
function doGuess(g){
  const t=S.turn,sec=S.secret[1-t],who=names()[t];S.sel=null;
  if(g===sec){
    S.phase='win';S.winner=who;
    S.reward=(S.mode==='bot'&&t===0)||S.mode==='2p'?10:0;
    if(S.reward)addCoins(S.reward);say(who+' wins!');render();return;
  }
  const up=g<sec;
  if(up)S.lo[t]=g+1;else S.hi[t]=g-1;
  S.log[t].push({g,h:up});
  S.fb={t:up?'Higher!':'Lower!',up,g,who};say(S.fb.t);
  S.turn=1-t;
  if(S.mode==='bot'){
    if(S.turn===1){render();setTimeout(botMove,1300)}else render();
  }else{
    S.cover={who:names()[S.turn],note:`${who} heard: “${S.fb.t}” on ${g}.`};render();
  }
}
function botMove(){
  const lo=S.lo[1],hi=S.hi[1];
  const mid=Math.floor((lo+hi)/2),j=Math.floor((hi-lo)*0.15);
  let g=mid+Math.floor((Math.random()*2-1)*j);g=Math.max(lo,Math.min(hi,g));
  doGuess(g);
}
menu();