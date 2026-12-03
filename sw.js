importScripts('./audio-catalog.js');

const CACHE = 'bustan-core-v10';
const CORE = [
  './','./index.html','./style.css','./app.js','./engine.js','./content.js','./quran.js',
  './activity.js','./icons.js','./handwriting.js','./media.js','./audio-catalog.js','./recitation.js','./manifest.webmanifest',
  ...['orchard','orchard-map','mascot','reading','grammar','spelling','writing','expression','animals','rain','plants','sea','story'].map(x=>'./assets/'+x+'.webp'),
  ...['cairo-arabic','amiri','amiri-quran'].map(x=>'./assets/'+x+'.woff2'),
  './assets/brand-192.png','./assets/brand-512.png',...Object.values(self.bustanRecordings)
];
const coreUrls = new Set(CORE.map(file=>new URL(file,self.registration.scope).href));

async function mediaRange(response, range) {
  const bytes = await response.arrayBuffer();
  const length = bytes.byteLength;
  const bounds = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = bounds?.[1]?Number(bounds[1]):Math.max(0,length-Number(bounds?.[2]));
  const end = bounds?.[1]&&bounds[2]?Math.min(Number(bounds[2]),length-1):length-1;
  if (!bounds || (!bounds[1]&&!bounds[2]) || !Number.isSafeInteger(start) || start<0 || start>end) {
    return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
  }
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
    'Accept-Ranges':'bytes',
    'Content-Range':`bytes ${start}-${end}/${length}`,
    'Content-Length':String(end-start+1),
    'Content-Type':response.headers.get('Content-Type')??'audio/mpeg'
  }});
}

self.addEventListener('install', event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(CORE.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(x=>x.startsWith('bustan-core-')&&x!==CACHE).map(x=>caches.delete(x))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)) return;
  if(req.mode==='navigate') {
    event.respondWith(caches.open(CACHE).then(async cache=>{
      const index = await cache.match(new URL('./index.html',self.registration.scope));
      return index ?? fetch(req);
    }));
    return;
  }
  if(!coreUrls.has(req.url)) return;
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const found = await cache.match(req.url);
    if(!found) return fetch(req);
    const range = req.headers.get('Range');
    return range&&req.url.endsWith('.mp3')?mediaRange(found,range):found;
  }));
});
