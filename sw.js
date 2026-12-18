
const key='fogwindow-742ec6d8b6767e',paths=["./","APACHE.txt","CEDAR-NOTICE.txt","LICENSE.txt","about.html","app.js","app.webmanifest","cedar_wasm.js","cedar_wasm_bg.wasm","dawn.svg","engine.js","index.html","mark.svg","style.css","winter.json"]
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(paths)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('fogwindow-')&&k!==key)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith(caches.open(key).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
