/* keeps the listener's engine on the device, so listening also works without internet. The apps register it only after the listener was downloaded */
const C='ear-engine-1',FILES=['ear.js','ort/ort.wasm.min.js','ort/ort-wasm-simd-threaded.mjs','ort/ort-wasm-simd-threaded.wasm'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ear-engine-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!/^\/ear\/(ear\.js|ort\/)/.test(u.pathname))return;
  // the engine from here; ear.js from the website first, because it is improved now and then
  e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(e.request,{ignoreSearch:true});if(old&&u.pathname.startsWith('/ear/ort/'))return old;
    try{const r=await fetch(e.request);if(r.ok&&u.pathname==='/ear/ear.js')await c.put('ear.js',r.clone());return r}catch(x){if(old)return old;throw x}})())});
