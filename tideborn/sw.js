const prefix="tideborn-"+self.registration.scope+"-", version=prefix+"41a240a42d3c6a"
const files = ["art/boat.webp","art/cove.webp","art/f0.webp","art/f1.webp","art/f10.webp","art/f11.webp","art/f12.webp","art/f2.webp","art/f3.webp","art/f4.webp","art/f5.webp","art/f6.webp","art/f7.webp","art/f8.webp","art/f9.webp","art/i0.webp","art/i1.webp","art/i10.webp","art/i11.webp","art/i2.webp","art/i3.webp","art/i4.webp","art/i5.webp","art/i6.webp","art/i7.webp","art/i8.webp","art/i9.webp","art/kelp.webp","art/logo.webp","art/map.webp","art/port.webp","art/ruins.webp","assets/almendra-latin-700-normal-CcSzIg09.woff2","assets/almendra-latin-700-normal-Kc8Sb4gi.woff","assets/cinzel-latin-800-normal-69OYDlL6.woff","assets/cinzel-latin-800-normal-CwkMVn6z.woff2","assets/index-BIqPpzY5.js","assets/index-bjPaMJqk.css","assets/nunito-sans-latin-700-normal-CICRJDmU.woff2","assets/nunito-sans-latin-700-normal-CLVG92B9.woff","assets/nunito-sans-latin-900-normal-BhewUpNa.woff2","assets/nunito-sans-latin-900-normal-CVRJ8ULY.woff","assets/phaser-DFK5Ua9d.js","icon-180.png","icon-192.png","icon-512.png","index.html","licenses/almendra.txt","licenses/cinzel.txt","licenses/lucide.txt","licenses/nunito-sans.txt","licenses/phaser.txt","manifest.webmanifest"]
self.addEventListener("install",e=>e.waitUntil(caches.open(version)
 .then(c=>c.addAll(files.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks
 .filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener("fetch",e=>{
 const r=e.request
 if(r.method!=="GET"||!r.url.startsWith(self.registration.scope))return
 const url=new URL(r.url)
 if(url.href.split('?')[0]===self.registration.scope)url.pathname+="index.html"
 e.respondWith(caches.open(version).then(c=>c.match(url.href,{ignoreSearch:true})).then(hit=>hit||fetch(r)))
})