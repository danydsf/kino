// Solo recursos públicos de esta instalación de Kino. Sin datos personales ni llamadas de API.
const scopeURL = new URL(self.registration.scope);
const version = new URL(self.location.href).searchParams.get('v') || '97.1';
const prefix = 'kino-static-' + scopeURL.pathname + '-';
const cacheName = prefix + version;
const files = ['app','social','biblioteca','estadisticas','catalogo','trailers','fichas','compartir'];
const core = ['kino.css', ...files.map(name=>name+'.js')];
const fixed = ['styles.css?v=4','assets/logo-dark.png','assets/logo-light.png'];
const address = path => new URL(path,scopeURL).href;

self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    // El navegador ya ha solicitado estos ficheros al abrir la página.
    await cache.addAll(['./', ...fixed, ...core.map(file=>file+'?v='+version)].map(address));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(prefix) && k!==cacheName).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if (request.method!=='GET' || !request.url.startsWith(scopeURL.href)) return;
  const url=new URL(request.url);
  const name=url.pathname.slice(scopeURL.pathname.length);
  const html=name==='' || name==='index.html';
  const module=core.includes(name) || name==='qr.js';
  const asset=fixed.find(path=>path.split('?')[0]===name);
  // El índice se guarda solo al usarlo. Nunca instalar o cachear vídeos.
  const index=name==='kino-trailers.json' && url.search==='?v=75';
  if (!html && !module && !asset && !index) return;
  // Los recursos de otra versión nunca sustituyen a los de esta instalación.
  if (module && url.searchParams.get('v')!==version) return;
  const key=index?request.url:address(html?'./':asset || name+'?v='+version);
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if (!html && !url.searchParams.has('r')) {
      const match=await cache.match(key);
      if (match) return match;
    }
    try {
      const response=await fetch(request,{cache:'no-cache'});
      // El HTML sin parámetros queda asociado al conjunto instalado.
      if (response.ok && !html && (!index || response.headers.get('content-type')?.includes('application/json'))) await cache.put(key,response.clone()).catch(()=>{});
      if (response.ok || response.status<500) return response;
      return (await cache.match(key)) || response;
    } catch {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
