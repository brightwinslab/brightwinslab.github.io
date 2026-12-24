/* lets the app open without internet: it asks the website first, and uses the kept copy only when that fails or is very slow. The text, the recordings and the listener are kept by the app itself, and the code in the link never reaches this file */
const C='tanya-page-1',PAGE='/t-186172b9fd/',MINE=u=>u.origin===location.origin&&/^\/(t-186172b9fd|ear)\//.test(u.pathname),FONT=u=>/^fonts\.(googleapis|gstatic)\.com$/.test(u.host);
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll([PAGE,PAGE+'manifest.webmanifest',PAGE+'icon-192.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url),page=q.mode==='navigate'&&u.pathname===PAGE;if(q.method!=='GET'||!MINE(u)&&!FONT(u)||q.mode==='navigate'&&!page)return;
  const key=page?PAGE:q.url;
  e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(key);
    if(old&&FONT(u))return old;
    const net=(FONT(u)?fetch(q.url,{mode:'cors',credentials:'omit'}):fetch(q)).then(async r=>{if(r.ok)await c.put(key,r.clone()).catch(()=>{});return r});
    if(!old)return net;
    const slow=new Promise(y=>setTimeout(()=>y(old),5000));e.waitUntil(net.catch(()=>{}));
    return Promise.race([net.then(r=>r.ok?r:old),slow]).catch(()=>old)})())});
