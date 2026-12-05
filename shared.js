(function(){
const ROOT=document.documentElement.dataset.root||'./';
const FILE=location.protocol==='file:';
const dir=p=>FILE?p+'index.html':p;
// old name 'ludo' -> 'ludo-star'
try{['cfg_liked','cfg_disliked','cfg_saved'].forEach(k=>{const a=JSON.parse(localStorage.getItem(k)||'null');if(a&&a.includes('ludo')){localStorage.setItem(k,JSON.stringify(a.map(x=>x==='ludo'?'ludo-star':x)))}});
const h=JSON.parse(localStorage.getItem('cfg_history')||'null');if(h&&h.some(x=>x.f==='ludo'))localStorage.setItem('cfg_history',JSON.stringify(h.map(x=>x.f==='ludo'?{...x,f:'ludo-star'}:x)))}catch(e){}
const K={h:'cfg_history',l:'cfg_liked',d:'cfg_disliked',s:'cfg_saved'};
const rd=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const has=(k,f)=>rd(K[k],[]).includes(f);
function flip(k,f,on){const a=rd(K[k],[]).filter(x=>x!==f);if(on)a.unshift(f);wr(K[k],a)}
const fmt=n=>{const s=v=>v.toFixed(1).replace(/\.0$/,'');return n>=1e6?s(n/1e6)+'M':n>=1000?s(n/1000)+'K':String(n)};

let tt;
function toast(msg){
  let t=document.getElementById('toast');
  if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t)}
  t.textContent=msg;t.className='show';clearTimeout(tt);tt=setTimeout(()=>t.className='',2200);
}
async function share(g){
  const url=new URL(dir(ROOT+g.folder+'/'),location.href).href;
  const data={title:g.name+' – Crazy Fun Games',text:'Play '+g.name+' on Crazy Fun Games!',url};
  try{if(navigator.share){await navigator.share(data);return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);toast('Link copied!')}catch(e){prompt('Copy this link:',url)}
}
function makeCard(g,onChange){
  const art=document.createElement('article');art.className='card';art.style.setProperty('--c',g.color||'#8a3dff');
  const a=document.createElement('a');a.className='link';a.href=dir(ROOT+g.folder+'/');
  const i=document.createElement('img');i.src=ROOT+g.folder+'/favicon.svg';i.alt='';
  const h=document.createElement('h3');h.textContent=g.name;
  const p=document.createElement('p');p.textContent=g.desc;
  const b=document.createElement('span');b.textContent='▶ Play now';
  a.append(i,h,p,b);
  const bar=document.createElement('div');bar.className='acts';
  const mk=(label,fn)=>{const x=document.createElement('button');x.type='button';x.setAttribute('aria-label',label);x.onclick=fn;return x};
  const like=mk('Like',()=>{const on=!has('l',g.folder);flip('l',g.folder,on);if(on)flip('d',g.folder,false);paint();onChange&&onChange()});
  const dis=mk('Dislike',()=>{const on=!has('d',g.folder);flip('d',g.folder,on);if(on)flip('l',g.folder,false);paint();onChange&&onChange()});
  const save=mk('Save',()=>{const on=!has('s',g.folder);flip('s',g.folder,on);paint();toast(on?'Saved to My Games':'Removed from saved');onChange&&onChange()});
  const sh=mk('Share',()=>share(g));
  function paint(){
    const l=has('l',g.folder),d=has('d',g.folder),s=has('s',g.folder);
    like.className='act'+(l?' on':'');like.textContent='👍 '+fmt((g.likes||0)+(l?1:0));
    dis.className='act'+(d?' on':'');dis.textContent='👎';
    save.className='act'+(s?' on':'');save.textContent=s?'🔖 Saved':'🔖 Save';
    sh.className='act';sh.textContent='🔗 Share';
  }
  paint();bar.append(like,dis,save,sh);art.append(a,bar);return art;
}

// app install
let dp=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e});
addEventListener('appinstalled',()=>{dp=null;document.querySelectorAll('[data-install]').forEach(b=>b.hidden=true);toast('App installed!')});
function bindInstall(btn){
  if(!btn)return;
  if(matchMedia('(display-mode: standalone)').matches||navigator.standalone){btn.hidden=true;return}
  btn.onclick=async()=>{
    if(dp){dp.prompt();try{await dp.userChoice}catch(e){}dp=null;return}
    if(/iphone|ipad|ipod/i.test(navigator.userAgent))alert('To install: tap the Share button, then "Add to Home Screen".');
    else alert('To install: open your browser menu and choose "Install app" or "Add to Home screen".');
  };
}
if(FILE)document.querySelectorAll('a[data-dir]').forEach(a=>a.setAttribute('href',a.getAttribute('href')+'index.html'));
if(!FILE&&'serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register(ROOT+'sw.js').catch(()=>{}));
window.CFG={makeCard,bindInstall,rd,K,toast,dir,ROOT};
})();
