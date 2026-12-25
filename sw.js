// Prefer the current site. Cache only a verified game response, never
// a redirect, a sign-in page or a request containing a query string.
const prefix='cookie-game-'+self.location.pathname+'-'
const version=prefix+'9d7e98015fc48d'
const icons=['./icon.png','./app.webmanifest'].map(path=>new URL(path,self.location).href)
const key=new URL('./',self.location).href
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await Promise.allSettled(icons.map(async url=>{
  const asset=await fetch(url)
  if(asset.ok&&!asset.redirected&&asset.url===url&&!asset.headers.get('Content-Type')?.includes('text/html'))await cache.put(url,asset)
 }))
 await self.clients.claim()
 const names=await caches.keys()
 await Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==version).map(n=>caches.delete(n)))
})()))
async function remember(response){
 if(!response.ok||response.redirected||response.url!==key)return
 const body=await response.clone().text()
 if(!body.includes('name="cookie-game" content="little-meadow"'))return
 const store=await caches.open(version)
 await store.put(key,response)
}
self.addEventListener('message',event=>{
 if(event.data==='prime')event.waitUntil((async()=>{
  if(!await caches.match(key,{cacheName:version}))await remember(await fetch(key))
 })())
})
self.addEventListener('fetch',event=>{
 const r=event.request
 if(r.method==='GET'&&icons.includes(r.url)){
  event.respondWith(caches.match(r.url,{cacheName:version}).then(cached=>cached||fetch(r)))
  return
 }
 if(r.method!=='GET'||r.mode!=='navigate'||r.url!==key)return
 const download=fetch(r)
 event.waitUntil(download.then(r=>remember(r.clone())).catch(()=>{}))
 event.respondWith(download.catch(async err=>{
  const offline=await caches.match(key,{cacheName:version})
  if(offline)return offline
  throw err
 }))
})
// Notes from Cookie. Safari can show them by itself; other browsers ask here.
self.addEventListener('push',event=>{
 let note={}
 try{note=event.data.json().notification||{}}catch{}
 event.waitUntil(self.registration.showNotification(note.title||'Cookie',{
  body:note.body||'She just thought of you.',icon:'./icon.png',badge:'./icon.png',vibrate:/thump/i.test(note.body||'')?[130,140,170]:[60],tag:'cookie',data:{url:key}
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const open=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).find(c=>c.url.startsWith(key))
  return open?open.focus():self.clients.openWindow(key)
 })())
})
