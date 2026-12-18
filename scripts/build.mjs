import {cp,rm,writeFile,readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
await rm('dist',{recursive:true,force:true})
for(const dir of ['public','src'])await cp(dir,'dist',{recursive:true})
for(const f of ['cedar_wasm.js','cedar_wasm_bg.wasm'])await cp('node_modules/@cedar-policy/cedar-wasm/web/'+f,'dist/'+f)
const files=await readdir('dist')
const hash=createHash('sha256')
for(const f of files)hash.update(f).update(await readFile('dist/'+f))
const version='fogwindow-'+hash.digest('hex').slice(0,14)
await writeFile('dist/sw.js',`
const key='${version}',paths=${JSON.stringify(['./',...files])}
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(paths)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('fogwindow-')&&k!==key)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith(caches.open(key).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
`)
