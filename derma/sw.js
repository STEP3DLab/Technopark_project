'use strict';
const root=self.registration.scope,prefix='derma-rgsu:'+root+':',version='18a3395374932a',name=prefix+version;
const files=new Set(['assets/portrait.avif','assets/portrait-s.avif','assets/hero.webp','assets/projects.avif','assets/products.webp','assets/scan.avif','assets/scalp.webp','assets/three.min.js','assets/head.js','models.js?v=4'].map(f=>new URL(f,root).href));
const normalized=new Set([root,new URL('index.html',root).href]);
async function remember(url,cache,mode){
 const cached=await cache.match(url);
 if(cached)return cached;
 const response=await fetch(url,{cache:mode,credentials:'same-origin'});
 if(response.ok&&response.type==='basic'&&!response.redirected){
   try{await cache.put(url,response.clone())}catch(e){}
 }
 return response
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(name);
 // Use the browser's page cache on first install. Never store a different revision.
 let r=await fetch(root,{cache:'force-cache'});
 if(!r.ok||!(await r.clone().text()).includes('data-build="'+version+'"'))r=await fetch(root,{cache:'reload'});
 if(!r.ok||!(await r.clone().text()).includes('data-build="'+version+'"'))throw Error('incomplete release');
 await cache.put(root,r);await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 await Promise.all((await caches.keys()).filter(x=>x.startsWith(prefix)&&x!==name).map(x=>caches.delete(x)))
})()));
self.addEventListener('message',e=>{
 if(e.data?.type!=='seen'||!Array.isArray(e.data.urls))return;
 const seen=[...new Set(e.data.urls)].filter(x=>files.has(x));
 e.waitUntil(caches.open(name).then(c=>Promise.allSettled(seen.map(url=>remember(url,c,'force-cache')))))
});
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||r.headers.has('range'))return;
 if(r.mode==='navigate'&&normalized.has(r.url)){
  e.respondWith((async()=>{
   if(r.cache==='reload'||r.cache==='no-cache')try{const fresh=await fetch(r);if(fresh.ok)return fresh}catch(err){}
   return (await caches.match(root,{cacheName:name}))||fetch(r)
  })());
 }else if(files.has(r.url)){
  e.respondWith(caches.open(name).then(c=>remember(r.url,c,'default')))
 }
});

