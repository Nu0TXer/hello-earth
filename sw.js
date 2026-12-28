'use strict';
const cacheName='hello-earth-ab02933f',files=['index.html','manifest.webmanifest','earth-192.png','earth-512.png'];
const local=file=>new URL(file,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(files.map(f=>new Request(local(f),{cache:'reload'})));await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('hello-earth-')&&key!==cacheName)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==self.location.origin)return;
 u.search='';if(u.href===self.registration.scope)u.pathname+='index.html';
 if(!files.some(f=>local(f)===u.href))return;
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  try{const res=await fetch(e.request);if(res.ok)return res}catch{}
  return await cache.match(u.href)||Response.error();
 })());
});
