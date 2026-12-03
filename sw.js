const CACHE = 'bustan-core-v2';
const CORE = [
  './','./index.html','./style.css','./app.js','./engine.js','./content.js','./quran.js',
  './activity.js','./icons.js','./handwriting.js','./media.js','./manifest.webmanifest',
  ...['orchard','mascot','reading','grammar','spelling','writing','expression','animals','rain','plants','sea','story'].map(x=>'./assets/'+x+'.webp'),
  ...['cairo-arabic','amiri','amiri-quran'].map(x=>'./assets/'+x+'.woff2'),
  './assets/icon-192.png','./assets/icon-512.png'
];

self.addEventListener('install', event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('bustan-core-')&&x!==CACHE).map(x=>caches.delete(x))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)) return;
  if(req.mode==='navigate') {
    event.respondWith(fetch(req).catch(()=>caches.match(new URL('./index.html',self.registration.scope))));
    return;
  }
  if(!CORE.some(file=>new URL(file,self.registration.scope).href===req.url)) return;
  event.respondWith(caches.match(req).then(found=>found||fetch(req)));
});
