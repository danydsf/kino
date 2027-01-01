// Kino web. Solo archivos públicos de esta versión, miniaturas de TMDB y el índice de catálogo.
// Las sesiones, Supabase, el Worker, reproductores y peticiones Range quedan fuera.
const scope=new URL(self.registration.scope);
const version=new URL(self.location.href).searchParams.get('v') || '97.5';
const prefix='kino-static-'+scope.pathname+'-';
const current=prefix+version;
const artName='kino-covers-'+scope.pathname+'-1';
const url=path=>new URL(path,scope).href;
const main=url('./');
const changed=url('.__kino_update__');
const scripts=['app','social','biblioteca','estadisticas','catalogo','trailers','fichas','compartir'];
const modules=['kino.css',...scripts.map(k=>k+'.js')];
const fixed=['styles.css?v=4','kino-dark.webp','kino-light.webp'];
const required=[...fixed,...modules.map(k=>k+'?v='+version)];
const optionals=['qr.js?v='+version,'kino-hls.js?v='+version,'kino-trailers.json?v=75'];
const cachePaths=new Set([...required,...optionals]);
const valid=(res)=>res && res.status===200 && !res.redirected;
const readVersion=text=>text.match(/\bconst\s+kinoVersion\s*=\s*['"]([\w.-]+)['"]/)?.[1];

async function installSite(){
  // Si falta un módulo, mantener activa la última instalación completa.
  const cache=await caches.open(current);
  const responses=await Promise.all(['./',...required].map(async path=>{
    const res=await fetch(url(path),{cache:path==='./'?'no-cache':'default',credentials:'omit'});
    if(!valid(res))throw Error('Archivo incompleto');
    if(path==='./' && readVersion(await res.clone().text())!==version)throw Error('Publicación en curso');
    if(path.endsWith('.webp') && !res.headers.get('Content-Type')?.startsWith('image/'))throw Error('Imagen');
    if(path.includes('.css') && !res.headers.get('Content-Type')?.includes('text/css'))throw Error('Estilos');
    if(path.includes('.js?') && !(await res.clone().text()).includes('document.currentScript.dataset.ready'))throw Error('Módulo');
    return [url(path),res];
  }));
  await Promise.all(responses.map(([key,res])=>cache.put(key,res)));
  await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(installSite()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith(prefix)&&key!==current)await caches.delete(key);
  }
  await self.clients.claim();
})()));

// Entregar el HTML instalado sin esperar a Pages. Comprobar la versión limpia sin guardar
// los parámetros de las fichas compartidas. Una publicación nueva se abre en la siguiente visita.
let checking;
function checkDeployment(cache){
  if(!checking)checking=(async()=>{
    const res=await fetch(main,{cache:'no-cache',credentials:'omit'});
    if(!valid(res))return;
    const remote=readVersion(await res.text());
    if(remote && remote!==version)await cache.put(changed,new Response(remote));
  })().catch(()=>{}).finally(()=>{checking=null});
  return checking;
}
async function page(request,address,later){
  const cache=await caches.open(current);
  const [shell,pending]=await Promise.all([cache.match(main),cache.match(changed)]);
  const force=address.searchParams.has('kino_refresh') || request.cache==='reload';
  if(shell && !force && !pending){
    later(checkDeployment(cache));
    return shell;
  }
  try{
    const live=await fetch(request,{cache:'no-cache'});
    if(valid(live) && live.headers.get('Content-Type')?.includes('text/html'))return live;
    return shell||live;
  }catch{return shell||Response.error()}
}
async function staticFile(request,path,later){
  const cache=await caches.open(current);
  const found=await cache.match(request.url);
  if(found)return found;
  const res=await fetch(request);
  if(valid(res) && !res.headers.get('Cache-Control')?.includes('no-store') &&
    !res.headers.get('Content-Type')?.includes('text/html')){
    later(cache.put(request.url,res.clone()));
  }
  return res;
}

let writes=0,cleanup=Promise.resolve();
async function saveCover(cache,key,res){
  if(Number(res.headers.get('Content-Length'))>350000)return;
  // No guardar respuestas opacas. Limitar también las imágenes enviadas sin tamaño.
  const copy=res.clone();
  if((await res.blob()).size>350000)return;
  await cache.put(key,copy);
  if(writes++%10===0){
    cleanup=cleanup.catch(()=>{}).then(async()=>{
      const keys=await cache.keys();
      await Promise.all(keys.slice(0,Math.max(0,keys.length-110)).map(k=>cache.delete(k)));
    });
    await cleanup;
  }
}
async function poster(request,later){
  const cache=await caches.open(artName);
  const key=new Request(request.url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'});
  const cached=await cache.match(key);
  if(cached)return cached;
  try{
    const res=await fetch(key);
    if(valid(res) && res.type!=='opaque' && res.headers.get('Content-Type')?.startsWith('image/') &&
       !/no-store|private/i.test(res.headers.get('Cache-Control')||''))later(saveCover(cache,key,res.clone()));
    return res;
  }catch{return fetch(request)}
}

self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET'||r.headers.has('Range')||r.headers.has('Authorization')||r.cache==='no-store')return;
  const address=new URL(r.url);
  const art=r.destination==='image' && address.origin==='https://image.tmdb.org' &&
    !address.search && /^\/t\/p\/w(?:92|154|185|300|342|500)\/[\w.-]+\.(?:png|webp|jpe?g)$/i.test(address.pathname);
  const path=address.pathname.slice(scope.pathname.length)+address.search;
  const html=r.mode==='navigate' && (address.pathname===scope.pathname || address.pathname===scope.pathname+'index.html');
  if(!art && (address.origin!==scope.origin || !address.pathname.startsWith(scope.pathname) ||
     (!html && !cachePaths.has(path))))return;
  const jobs=[];
  const later=promise=>jobs.push(promise.catch(()=>{}));
  const result=(art?poster(r,later):html?page(r,address,later):staticFile(r,path,later)).catch(()=>fetch(r));
  event.respondWith(result);
  event.waitUntil(result.then(()=>Promise.all(jobs),()=>{}));
});
