const C='cfg-v11';
const FILES=['./','style.css','games.js','shared.js','favicon.svg','manifest.webmanifest','icon-192.png','icon-512.png','my-games/',
 'ludo-star/','ludo-star/style.css','ludo-star/script.js','ludo-star/favicon.svg',
 'number-guessing-game/','number-guessing-game/style.css','number-guessing-game/script.js','number-guessing-game/favicon.svg'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok&&!res.redirected){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})
    .catch(async()=>{
      const alt=new Request(new URL(r.url).pathname.replace(/index\.html$/,''));
      return (await caches.match(r,{ignoreSearch:true}))||(await caches.match(alt,{ignoreSearch:true}))||(await caches.match('./'))||Response.error();
    }));
});
