/* lets the app open without internet: it asks the website first, and uses the kept copy only when that fails or is very slow.
   The text, the recording and the listener are kept by the app itself, and the code in the link never reaches this file */
const C='maamar-page-1',PAGE='/m-c1df90d985/',MINE=u=>u.origin===location.origin&&u.pathname.startsWith(PAGE),FONT=u=>/^fonts\.(googleapis|gstatic)\.com$/.test(u.host);
const CSS='https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500;700;900&family=Heebo:wght@400;600;800&display=swap'; // the same address as in index.html
// the letters are nice to have, so a failure here doesn't stop the rest
async function fonts(c){const r=await fetch(CSS,{mode:'cors',credentials:'omit'});if(!r.ok)return;await c.put(CSS,r.clone());
  await Promise.all([...new Set((await r.text()).match(/https:\/\/fonts\.gstatic\.com\/[^)'"]+/g)||[])].map(async u=>{const f=await fetch(u,{mode:'cors',credentials:'omit'});if(f.ok)await c.put(u,f)}))}
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(async c=>{await c.addAll([PAGE,PAGE+'manifest.webmanifest',PAGE+'icon-192.png']);await fonts(c).catch(()=>{});await self.skipWaiting()})));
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
