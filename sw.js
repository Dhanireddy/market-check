// The app opens from the phone's copy at once. Claude's data file always comes from the internet first.
const C='market-check-2';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.json','icon.png'])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('market-check')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const data=u.pathname.endsWith('/data.enc'),key=e.request.mode==='navigate'?'./':data?'data.enc':e.request;
  const net=fetch(e.request).then(async r=>{if(r.ok)await (await caches.open(C)).put(key,r.clone());return r});
  e.waitUntil(net.catch(()=>{}));
  const kept=()=>caches.open(C).then(c=>c.match(key));
  e.respondWith(data?net.catch(async()=>await kept()||Response.error()):kept().then(r=>r||net));
});
