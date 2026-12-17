// The build injects the asset list and a content hash. Never cache imported books.
const prefix='acik-editor-'+self.registration.scope+'-'
const cacheName=prefix+VERSION
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(FILES)))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return
  const url=new URL(event.request.url)
  if(url.pathname===new URL(self.registration.scope).pathname)url.pathname+='index.html'
  event.respondWith(caches.open(cacheName).then(async cache=>
    await cache.match(url.href,{ignoreSearch:true}) || fetch(event.request)))
})
