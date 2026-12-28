// Generate a self-contained install set. App updates invalidate only this app's cache.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
function icon(n){
 const header=Buffer.alloc(13);header.writeUInt32BE(n,0);header.writeUInt32BE(n,4);header[8]=8;header[9]=2;
 function chunk(type,bytes){
   const b=Buffer.concat([Buffer.from(type),bytes]),out=Buffer.alloc(b.length+8);out.writeUInt32BE(bytes.length);b.copy(out,4);out.writeUInt32BE(zlib.crc32(b),4+b.length);return out;
 }
 const bytes=Buffer.alloc((n*3+1)*n);let i=0;
 for(let row=0;row<n;row++){
   i++;for(let col=0;col<n;col++){
    const x=col/n-.5,y=row/n-.5,r=Math.hypot(x,y),l=Math.hypot((x*.88-y*.475)/.44,(x*.475+y*.88)/.13);
    const sun=Math.max(0,.25-x*2.8-y*1.4),edge=Math.exp(-Math.abs(r-.309)*60),star=Math.hypot(x-.276,y+.262);
    let rgb=r<.31?[8+sun*44+edge*163,29+sun*90+edge*150,59+sun*115+edge*105]:[4+12*edge,12+54*edge,27+101*edge];
    if((Math.abs(l-1)<.047&&(r>.31||x*.475+y*.88>0))||star<.038)rgb=[255,217,156];
    for(const v of rgb)bytes[i++]=Math.min(255,v);
   }
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))]);
}
module.exports=function(dir,html){
 const write=(name,data)=>fs.writeFileSync(path.join(dir,name),data);
 const icons=[192,512].map(n=>{let src='earth-'+n+'.png';write(src,icon(n));return {src,sizes:n+'x'+n,type:'image/png'}});
 const manifest=JSON.stringify({name:'Hello, Earth · 初见地球',short_name:'Hello, Earth',start_url:'./',scope:'./',display:'standalone',background_color:'#030914',theme_color:'#081423',icons},null,2);
 write('manifest.webmanifest',manifest);
 const prefix='hello-earth-'+zlib.crc32(Buffer.from(html+manifest)).toString(16);
 write('sw.js',`'use strict';
const cacheName='${prefix}',files=['index.html','manifest.webmanifest','earth-192.png','earth-512.png'];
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
`);
};
