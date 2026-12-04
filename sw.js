/* HYROX Trainer service worker: lets the app open with no signal (e.g. in the gym).
   Network first: when online, users always get the newest index.html; the cached copy is only a fallback.
   It never touches saved workout data (that lives in localStorage, not in this cache). */
const CACHE='hyrox-trainer-v1';
const ASSETS=['./','./index.html','./manifest.json','./apple-touch-icon.png','./icon-512.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.all(ASSETS.map(a=>c.add(a).catch(()=>{})))));
  self.skipWaiting();
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('hyrox-trainer-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const net=fetch(req).then(res=>{if(res&&res.ok&&res.type==='basic')cache.put(req,res.clone());return res});
    net.catch(()=>{});
    try{
      const r=await Promise.race([net,new Promise(ok=>setTimeout(ok,4000))]);
      if(r)return r;
    }catch(err){}
    const hit=await cache.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await cache.match('./index.html'):null);
    return hit||net;
  })());
});
