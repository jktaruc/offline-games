const cacheName="gg-9765c6ded61b-input2", files=["index.html", "art/00.webp", "art/01.webp", "art/02.webp", "art/03.webp", "art/04.webp", "art/05.webp", "art/06.webp", "art/07.webp", "art/08.webp", "art/09.webp", "art/10.webp", "art/11.webp", "art/12.webp", "art/13.webp", "art/14.webp", "art/15.webp", "art/16.webp", "art/17.webp"];
const root=self.registration.scope;
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||!url.href.startsWith(root))return;
  const path=url.pathname.slice(new URL(root).pathname.length)||'index.html';
  if(!files.includes(path))return;
  event.respondWith(caches.open(cacheName).then(c=>c.match(path)).then(hit=>hit||fetch(event.request)));
});
