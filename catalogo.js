// TMDB, plataformas, búsquedas, títulos y portadas.
//  Integración TMDB + Tráiler
let tmdbTimer = null, tmdbSelection = null;
const TMDB_API = 'https://kino.b25f5j6svy.workers.dev/3/';
// La disponibilidad cambia según el país y el día. No se guarda dentro de las
// fichas personales ni se sincroniza con Supabase.
const WATCH_REGION = 'ES';
const watchLabels = { flatrate: 'Suscripción', free: 'Gratis', ads: 'Con anuncios', rent: 'Alquiler', buy: 'Compra' };
const watchCache = new Map(), watchJobs = new Map(), tmdbMatches = new Map();
let watchRetryAt = 0;

const cataloguePending=new Map(), recentDetails=new Map();
function catalogueRequest(path, paced=false, fresh=false) {
  // Solo fichas públicas por ID. Excluir búsquedas, imágenes y disponibilidad.
  const ref=/^(?:movie|tv)\/([1-9]\d*)(?:\/external_ids|\?language=es-ES(?:&append_to_response=credits)?)$/.exec(path);
  if (fresh || paced) {
    recentDetails.delete(path);
    cataloguePending.delete(path);
    return fetchCatalogue(path,paced,fresh);
  }
  if (cataloguePending.has(path)) return cataloguePending.get(path);
  const old=recentDetails.get(path);
  if(old && old.until>Date.now())return Promise.resolve(JSON.parse(old.text));
  if(old)recentDetails.delete(path);
  let reusable=false;
  const job=fetchCatalogue(path,false,false,()=>{reusable=true}).then(data=>{
    if(reusable && ref && data?.id===Number(ref[1]) && cataloguePending.get(path)===job && !data.status_code){
      const text=JSON.stringify(data);
      if(text.length<80000){
        if(recentDetails.size>=24)recentDetails.delete(recentDetails.keys().next().value);
        recentDetails.set(path,{text,until:Date.now()+300000});
      }
    }
    return data;
  }).finally(()=>{
    if(cataloguePending.get(path)===job)cataloguePending.delete(path);
  });
  cataloguePending.set(path,job);
  return job;
}
async function fetchCatalogue(path, paced, fresh, onCacheable) {
  if (!navigator.onLine || Date.now() < watchRetryAt) return null;
  if (paced) await pacePlatformQuery();
  if (Date.now() < watchRetryAt) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5200);
  try {
    const response = await fetch(TMDB_API + path, {
      cache: fresh ? 'no-store' : 'default',
      signal: controller.signal, credentials: 'omit'
    });
    if (response.status === 429) {
      watchRetryAt = Date.now() + 1000 * (Number(response.headers.get('Retry-After')) || 30);
    }
    if(response.ok && onCacheable && !/no-store|private|no-cache/i.test(response.headers.get('Cache-Control')||''))onCacheable();
    return response.ok ? await response.json() : null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}

// Las versiones anteriores podían guardar solo título y año. La ficha y las
// carátulas comparten una única consulta. No se elige entre homónimos ambiguos.
async function matchTmdbTitle(item, paced = false, fresh = false) {
  const matches = await tmdbTitleMatches(item,paced,fresh);
  return matches?.length===1 ? matches[0] : null;
}

function tmdbTitleMatches(item, paced = false, fresh = false) {
  const type = item.type === 's' ? 'tv' : 'movie';
  const title = normalizeTrailerTitle(item.title);
  const year = String(item.year || '').trim();
  if (!title) return Promise.resolve(null);
  const key = JSON.stringify([type, title, year]);
  const prior = tmdbMatches.get(key);
  if (!fresh && prior && prior.until > Date.now()) return prior.value;
  const params = new URLSearchParams({ query: item.title, language: 'es-ES' });
  if (/^\d{4}$/.test(year)) params.set(type === 'tv' ? 'first_air_date_year' : 'primary_release_year', year);
  const value = catalogueRequest('search/' + type + '?' + params,paced,fresh).then(data => {
    if (!Array.isArray(data?.results)) { tmdbMatches.delete(key); return null; }
    const matches = data.results.filter(x => /^[1-9]\d*$/.test(x?.id) && (!x.media_type || x.media_type===type) &&
      [x.title, x.name, x.original_title, x.original_name].some(t => t && normalizeTrailerTitle(t) === title)
      && (!year || (x.release_date || x.first_air_date || '').slice(0, 4) === year));
    if (matches.length!==1) tmdbMatches.delete(key);
    return matches;
  });
  if (tmdbMatches.size >= 300) tmdbMatches.delete(tmdbMatches.keys().next().value);
  tmdbMatches.set(key, { value, until: Date.now() + 3600000 });
  return value;
}

// Excepciones temporales comprobadas en JustWatch España y en la plataforma.
// Un enlace de Wikidata o una oferta de otro país por sí solos no confirman disponibilidad.
const confirmedOffersES = {
  'movie/1457866': {
    title:'Las nuevas desventuras de Cliff Booth', year:'2026',
    brand:'netflix', kind:'flatrate', href:'https://www.netflix.com/es/title/82054606',
    source:'https://www.justwatch.com/es/pelicula/the-adventures-of-cliff-booth',
    checked:'2026-12-24', expires:Date.parse('2027-01-23T00:00:00+01:00')
  }
};

async function watchId(item, paced=false, refresh=false) {
  if (item.tmdbId) return item.tmdbId;
  // Fichas antiguas sin identificador. Exigir tipo, título completo y año.
  const type=item.type==='s' ? 'tv' : 'movie';
  for (const [ref,offer] of Object.entries(confirmedOffersES)) {
    if (ref.startsWith(type+'/') && String(item.year)===offer.year &&
        normalizeTrailerTitle(item.title)===normalizeTrailerTitle(offer.title)) return ref.split('/')[1];
  }
  return (await matchTmdbTitle(item,paced,refresh))?.id;
}

function confirmedOffer(type,id) {
  const offer=WATCH_REGION==='ES' && confirmedOffersES[type+'/'+id];
  return offer && Date.now()<offer.expires ? offer : null;
}

function watchKey(type, id) {
  return ['watch', WATCH_REGION, type, id].join(':');
}

function watchEntry(results) {
  if (!results || typeof results!=='object' || Array.isArray(results)) return null;
  const country=results[WATCH_REGION] || {};
  const groups={};
  for (const kind of Object.keys(watchLabels)) {
    const rows=Array.isArray(country[kind]) ? country[kind].filter(Boolean) : [];
    const unique=new Map();
    for (const row of rows.sort((a,b)=>(a.display_priority ?? 999)-(b.display_priority ?? 999))) {
      const name=String(row.provider_name || brandByCode.get(String(row.provider_id))?.name || '').trim();
      const code=String(row.provider_id || name.toLowerCase());
      if (!name || unique.has(code)) continue;
      const logo=/^\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(row.logo_path) ? row.logo_path : '';
      unique.set(code,{name,code,logo});
    }
    if (unique.size) groups[kind]=[...unique.values()];
  }
  const link=/^https:\/\/(?:www\.)?themoviedb\.org\//i.test(country.link) ? country.link : '';
  return {groups,link};
}

function supplementWatch(type,id,entry) {
  const offer=confirmedOffer(type,id);
  if (!offer) return entry;
  const groups={...entry?.groups};
  if (!watchServices(entry).some(s=>s.key===offer.brand)) {
    const brand=watchBrands.find(b=>b.key===offer.brand);
    groups[offer.kind]=[...(groups[offer.kind]||[]),{code:String(brand.codes[0]),name:brand.name,logo:brand.logo}];
  }
  // No mezclar esta confirmación con los datos originales guardados en IndexedDB.
  return {...entry,groups,source:offer.source,until:Math.min(offer.expires,entry?.until || Date.now()+60000)};
}

function rememberWatch(type,id,entry,scanned=false) {
  const key=watchKey(type,id);
  const supported=watchServices(entry).length>0;
  // Una respuesta sin plataformas de la lista solo se conserva cinco minutos.
  entry={...entry,checked:true,scanOnly:scanned && !supported,until:Date.now()+(supported ? 12*3600000 : 5*60000)};
  if (watchCache.size>=500) watchCache.delete(watchCache.keys().next().value);
  watchCache.set(key,entry);
  dbPut(key,entry).catch(()=>{});
  return supplementWatch(type,id,entry);
}

function currentWatch(type,id,entry) {
  if (!entry?.groups || !(entry.until>Date.now())) return null;
  // Ignorar los negativos de versiones anteriores incluso si incluían otras marcas.
  if (!entry.checked && !watchServices(entry).length) return null;
  return supplementWatch(type,id,entry);
}

async function watchFor(item, paced=false, refresh=false) {
  const type=item.type==='s' ? 'tv' : 'movie';
  const id=await watchId(item,paced,refresh);
  if (!/^\d+$/.test(id)) return null;
  const key=watchKey(type,id);
  if (watchJobs.has(key)) {
    const pending=await watchJobs.get(key);
    if (!paced && pending?.scanOnly && !watchServices(pending).length) return watchFor(item,false,true);
    return pending;
  }
  const work=(async()=>{
    if (!refresh) {
      const old=watchCache.get(key) || await dbGet(key).catch(()=>null);
      const cached=currentWatch(type,id,old);
      // Los filtros de una biblioteca grande solo hacen la primera consulta.
      // Al abrir una ficha sin ofertas aún queda comprobar el detalle.
      if (cached && (paced || !cached.scanOnly || watchServices(cached).length)) {
        if (watchCache.size>=500) watchCache.delete(watchCache.keys().next().value);
        watchCache.set(key,old);
        return cached;
      }
    }
    const path=type+'/'+id;
    const valid=data=>data && (data.id==null || String(data.id)===String(id));
    const data=await catalogueRequest(path+'/watch/providers',paced,true);
    let entry=valid(data) ? watchEntry(data.results) : null;
    // Si la respuesta específica no confirma nada, contrastar con la ficha.
    // Evitar duplicar las consultas masivas del filtro.
    if (!paced && !watchServices(entry).length && !confirmedOffer(type,id)) {
      const detail=await catalogueRequest(path+'?language=es-ES&append_to_response=watch/providers',false,true);
      const extra=detail?.['watch/providers'];
      const other=valid(detail) && valid(extra) && watchEntry(extra.results);
      if (other && (!entry || watchServices(other).length)) entry=other;
    }
    if (!entry) return supplementWatch(type,id,null);
    return rememberWatch(type,id,entry,paced);
  })().finally(()=>watchJobs.delete(key));
  watchJobs.set(key,work);
  return work;
}


// Lista común y orden de las plataformas de la ficha y los filtros.
// La clave se mantiene estable para los enlaces y los datos ya guardados.
const watchBrands = [
  {key:'netflix', name:'Netflix', codes:[8,1796], logo:'/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg'},
  {key:'disneyplus', name:'Disney+', codes:[337], logo:'/5eZ872CghnHFLB1j8grszbrx0dx.png'},
  {key:'hbomax', name:'HBO', codes:[1899,384,1825], aliases:['max'], logo:'/skypuy7SXuugIQeYg0IglmzoKaS.png'},
  {key:'movistarplus', name:'Movistar+', codes:[2241,149], logo:'/53JKjrhdG4z8DQ4pfdbHoAgPWeO.png'},
  {key:'appletv', name:'Apple TV', codes:[350,2,2243], aliases:['appletvplus','appletvstore'], logo:'/v9SnyvYt0U3KGgBH3Sbh3z4yODe.png'},
  {key:'primevideo', name:'Prime Video', codes:[119,9,2100,10], aliases:['amazonprimevideo','amazonvideo'], logo:'/gMZdpavHmxFNnLpMHwVxfqeux2g.png'},
  {key:'skyshowtime', name:'SkyShowtime', codes:[1773,2801], logo:'/ube1pVpP3FklRkeyQjlDkkC3tL2.png'}
];
const brandByCode = new Map(), brandByName = new Map();
const brandKey = s => String(s || '').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replace(/\+/g,' plus ')
  .replace(/[^a-z0-9]/g,'').replace(/plusplus$/,'plus');
for (const brand of watchBrands) {
  for (const id of brand.codes) brandByCode.set(String(id),brand);
  for (const key of [brand.key,brandKey(brand.name),...(brand.aliases || [])]) brandByName.set(key,brand);
}

function watchServices(entry) {
  const brands = new Map();
  for (const kind of Object.keys(watchLabels)) {
    for (const row of entry?.groups?.[kind] || []) {
      const code = String(row.code);
      // Si cambia un ID, aceptar solo nombres completos de la lista. Un canal
      // de otra marca dentro de Amazon no equivale a Prime Video.
      const plain = String(row.name || '').trim().replace(/ (?:Amazon channel|Apple TV channel)$/i,'')
        .replace(/ (?:(?:standard|basic) with ads|with ads|(?:estándar|básico) con anuncios|con anuncios|ficción total)$/i,'');
      const brand = brandByCode.get(code) || brandByName.get(brandKey(plain));
      if (!brand) continue;
      const {key,name} = brand;
      const service = brands.get(key) || {key,name,codes:[],kinds:[],logo:'',mainLogo:brand.logo,mainCode:brand.codes[0]};
      if (!service.kinds.includes(kind)) service.kinds.push(kind);
      if (!service.codes.includes(code)) service.codes.push(code);
      if (row.logo && (!service.logo || String(service.mainCode) === code)) service.logo = row.logo;
      brands.set(key,service);
    }
  }
  return watchBrands.map(brand => brands.get(brand.key)).filter(Boolean);
}


// Se comparte la consulta de Wikidata con el buscador de tráileres. El filtro
// nunca necesita estas peticiones extra ni transmite la biblioteca a terceros.
const watchWikiJobs = new Map(), watchIdJobs = new Map();
function shareWiki(map, key, read) {
  const job = map.get(key);
  if (job?.until > Date.now()) return job.promise;
  if (map.size >= 24) map.delete(map.keys().next().value);
  const promise = read().then(result => {
    if (!result && map.get(key)?.promise === promise) map.delete(key);
    return result;
  });
  map.set(key, {promise, until:Date.now()+60000});
  return promise;
}
function wikiClaims(qid) {
  return shareWiki(watchWikiJobs, qid, () => trailerJson('https://www.wikidata.org/w/api.php?' +
    new URLSearchParams({action:'wbgetclaims', entity:qid, format:'json', origin:'*'}), {}, 8500)
    .then(data => data?.claims || null));
}
function safeWatchUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url;
  } catch {}
  return null;
}
function linksFromClaims(claims, type, id) {
  const links = {};
  const series = type === 'tv';
  const values = prop => trValues(claims, prop).filter(s => typeof s === 'string');
  const related = values(series ? 'P4983' : 'P4947');
  if (related.length && !related.includes(String(id))) return links;
  const add = (brand, prop, pattern, start) => {
    const value = values(prop).find(v => pattern.test(v));
    if (value) links[brand] = start + value;
  };
  add('netflix','P1874',/^\d{5,12}$/,'https://www.netflix.com/es/title/');
  add('primevideo','P8055',/^[A-Z0-9]{10}$/,'https://www.primevideo.com/detail/');
  add('primevideo','P14440',/^[A-Z0-9]{26}$/,'https://www.primevideo.com/detail/');
  add('appletv',series ? 'P9751':'P9586',/^umc\.cmc\.[a-z0-9]+$/i,
      'https://tv.apple.com/es/' + (series ? 'show/' : 'movie/'));
  add('disneyplus',series ? 'P7596':'P7595',/^[a-z0-9_-]{6,45}$/i,
      'https://www.disneyplus.com/' + (series ? 'series/wp/' : 'movies/wd/'));
  add('disneyplus','P13902',/^(?:entity-)?[a-z0-9_-]{8,70}$/i,'https://www.disneyplus.com/browse/');
  add('hbomax','P8298',/^(?:series|feature|movie|show|movies|shows)\/[\w:-]+(?:\/[\w-]+)?$/i,'https://play.hbomax.com/');
  if (!series) add('mubi','P7299',/^\d+$/,'https://mubi.com/films/');
  // Web oficial de la obra. No dirigir al usuario a la portada del servicio.
  const official = [
    ['filmin','filmin.es',/^\/(?:pelicula|serie)\/[^/]+/],
    ['movistarplus','movistarplus.es',/^\/(?:cine|series)\/[^/]+\/ficha/],
    ['skyshowtime','skyshowtime.com',/\/(?:movies|series|peliculas)\/[^/]+/],
    ['atresplayer','atresplayer.com',/^\/(?:series|peliculas)\/[^/]+/],
    ['rtveplay','rtve.es',/^\/play\/videos\/[^/]+/],
    ['netflix','netflix.com',/\/title\/\d+/],
    ['primevideo','primevideo.com',/\/detail\/[^/]+/],
    ['disneyplus','disneyplus.com',/\/(?:browse|movies|series)\/[^/]+/],
    ['appletv','tv.apple.com',/\/(?:movie|show)\/[^/]+/],
    ['hbomax','hbomax.com',/\/(?:series|show|movie|movies|shows|feature)\/[^/]+/],
    ['rakutentv','rakuten.tv',/\/(?:movies|tv_shows)\/[^/]+/],
    ['crunchyroll','crunchyroll.com',/\/series\/[^/]+/],
    ['mubi','mubi.com',/\/films\/[^/]+/]
  ];
  for (const value of [...values('P856'),...values('P973')]) {
    const url = safeWatchUrl(value);
    if (!url) continue;
    const host = url.hostname.replace(/^(?:www|play)\./,'');
    for (const [key, domain, path] of official) {
      if (host === domain && path.test(url.pathname) && !links[key]) links[key] = url.href;
    }
  }
  return links;
}

async function watchDestinations(item, type, id) {
  const cacheKey = ['watch-links',WATCH_REGION,type,id].join(':');
  const old = await dbGet(cacheKey).catch(() => null);
  if (old?.until > Date.now()) return old.links;
  if (!navigator.onLine || !id) return {};
  let wiki = item.trWikiId;
  if (!wiki) {
    const external = await catalogueRequest(type + '/' + id + '/external_ids');
    wiki = external?.wikidata_id || item.trWikiId;
  }
  if (!wiki) wiki = await wikiFromTmdb(id, type === 'tv', {});
  if (!/^Q\d+$/.test(wiki)) return {};
  const claims = await wikiClaims(wiki);
  if (!claims) return {};
  const links = linksFromClaims(claims,type,id);
  if (Object.keys(links).length) dbPut(cacheKey, {links, until:Date.now()+7*86400000}).catch(()=>{});
  return links;
}

// Enlaces españoles verificados para títulos sin ID público o con una URL antigua.
// Se aplican solo si el catálogo español sigue ofreciendo el servicio.
const additionalWatchLinks = {
  'movie/27205': {
    primevideo:'https://www.primevideo.com/-/es/detail/0GC3IIE9DPTXLOZPRD3ACW1BZ5',
    movistarplus:'https://www.movistarplus.es/cine/origen/ficha?id=895828'
  },
  'movie/693134': {
    primevideo:'https://www.primevideo.com/-/es/detail/0NW4P371MNSJ4Q6JS5KVBIDW8Q',
    hbomax:'https://www.hbomax.com/es/es/movie/f0a4f239-0b57-47e2-a39a-54fb96925e61'
  },
  'tv/1396': {primevideo:'https://www.primevideo.com/-/es/detail/0K1LLWD1LLPP2PT5E6TIOB2UXB'},
  'tv/1399': {hbomax:'https://www.hbomax.com/es/es/show/4f6b4985-2dc9-4ab6-ac79-d60f0860b0ac'}
};

// Enlaces por título que se pueden completar con URLs oficiales en KINO_WATCH_LINKS.
function watchTarget(service, item, entry, type, id, links) {
  const ref = type + '/' + id;
  const overrides = window.KINO_WATCH_LINKS?.[ref];
  const override = [service.mainCode,...service.codes].map(code => overrides?.[code]).find(value => safeWatchUrl(value));
  const confirmed=WATCH_REGION==='ES' && confirmedOffersES[ref];
  let exact = override || (confirmed?.brand===service.key && confirmed.href) ||
    additionalWatchLinks[ref]?.[service.key] || links[service.key];
  if (service.key === 'appletv' && !override && activeTrailer?.item===item) {
    const href=activeTrailer.publicSource?.page || item.trStoreLinks?.[activeTrailer.key];
    if (appleStorePage(href) && new URL(href).pathname.startsWith('/es/')) exact=href;
  }
  if (!exact && service.key === 'appletv' && type === 'movie') {
    exact = Object.values(item.trStoreLinks || {}).find(h => /^https:\/\/(?:itunes|tv)\.apple\.com\/es\/movie\//i.test(h));
  }
  if (safeWatchUrl(exact)) return {href:exact, kind:'direct', action:'Abrir en ' + service.name};
  const query = encodeURIComponent(item.title.trim());
  const search = {
    primevideo:'https://www.primevideo.com/search?phrase=',
    netflix:'https://www.netflix.com/search?q=',
    appletv:'https://tv.apple.com/es/search?term=',
    filmin:'https://www.filmin.es/buscar?q=',
    mubi:'https://mubi.com/es/search/films?query=',
    crunchyroll:'https://www.crunchyroll.com/es-es/search?q=',
    rakutentv:'https://www.rakuten.tv/es/search?q=',
    youtube:'https://www.youtube.com/results?search_query='
  };
  if (Object.hasOwn(search,service.key)) return {href:search[service.key]+query,
    kind:'search', action:'Buscar el título en ' + service.name};
  return {href:entry.link || 'https://www.themoviedb.org/' + type + '/' + id + '/watch?locale=ES',
    kind:'offers', action:'Ver opciones de ' + service.name + ' en TMDB'};
}

function renderWatch(target, item, entry, type, id, services, links) {
  if (!target.isConnected) return;
  const lookup='https://www.justwatch.com/es/buscar?q='+encodeURIComponent(item.title.trim());
  const via=entry?.source || (services.length && entry?.link) || lookup;
  const label=via===lookup ? 'Buscar en JustWatch España' : entry?.source ? 'Ver ficha en JustWatch España' : 'Consultar JustWatch en TMDB';
  const message=entry ? 'Sin ofertas confirmadas en tus plataformas.' : 'No se ha podido comprobar la disponibilidad.';
  target.innerHTML='<div class="wp-head"><strong>Dónde ver · España</strong><a href="'+E(via)+'" target="_blank" rel="noopener noreferrer" aria-label="'+label+'">JustWatch '+shelfIcon('<path d="M5 19 19 5M6 5h13v13"/>',12)+'</a></div>'+
    (services.length ? '<div class="wp-list"></div>' :
      '<div class="wp-empty"><span>'+message+'</span><button type="button" class="wp-retry">'+(entry?'Actualizar':'Reintentar')+'</button></div>');
  const reader=target.classList.contains('kd-section');
  if (reader) target.querySelector('.wp-head strong').innerHTML='Dónde ver <span>España</span>';
  if (!services.length) {
    target.querySelector('.wp-retry').onclick=()=>showWatch(target,item,true);
    return;
  }
  const list = target.querySelector('.wp-list');
  for (const service of services) {
    const anchor = document.createElement('a');
    anchor.className = 'wp-service';
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.dataset.brand = service.key;
    anchor.dataset.initial = service.name[0];
    if (service.logo || service.mainLogo) {
      const img = document.createElement('img');
      img.alt = '';
      const base = 'https://image.tmdb.org/t/p/w92';
      const main = service.codes.includes(String(service.mainCode)) ? service.logo : service.mainLogo;
      const logos = [...new Set([main,service.mainLogo,service.logo].filter(Boolean))];
      img.onerror = () => {
        if (logos.length) img.src = base + logos.shift();
        else img.remove();
      };
      img.src = base + logos.shift();
      anchor.append(img);
    }
    if (reader) labelMovieService(anchor,service);
    list.append(anchor);
  }
  const update = data => {
    if (!list?.isConnected) return;
    lastLinks=data;
    services.forEach((service,i) => {
      const link = watchTarget(service,item,entry,type,id,data);
      const anchor = list.children[i];
      anchor.href = link.href;
      anchor.dataset.link = link.kind;
      anchor.title = link.action + ' · ' + service.kinds.map(k => watchLabels[k]).join(' / ');
      anchor.setAttribute('aria-label', anchor.title);
    });
  };
  let lastLinks={};
  if (item===ed) list.refreshApple=()=>update(lastLinks);
  update({});
  links?.then(update).catch(()=>{});
}

async function showWatch(target,item,refresh=false) {
  if (!target?.isConnected || !item?.title) return;
  target.innerHTML='<div class="wp-head"><strong>Dónde ver · España</strong><span>Consultando…</span></div>';
  const type=item.type==='s'?'tv':'movie';
  const id=await watchId(item,false,refresh);
  if (!target.isConnected) return;
  const valid=/^\d+$/.test(id);
  const known=valid && supplementWatch(type,id,null);
  if (known && !refresh) renderWatch(target,item,known,type,id,watchServices(known),null);
  const data=valid && await watchFor({...item,tmdbId:id},false,refresh).catch(()=>known || null);
  if (!target.isConnected) return;
  const services=watchServices(data);
  const links=services.some(s=>watchTarget(s,item,data,type,id,{}).kind!=='direct')
    ? watchDestinations(item,type,id) : null;
  renderWatch(target,item,data,type,id,services,links);
  // Una ficha actualizada también corrige el recuento y los filtros ya abiertos.
  if (!data) return;
  const keys=new Set([platformItemKey(item),platformItemKey({...item,tmdbId:id})]);
  for (const idx of platformIndexes.values()) {
    let changed=false;
    for (const key of keys) {
      const row=idx.rows.get(key);
      if (!row) continue;
      if (row.list.map(s=>s.key).join()!==services.map(s=>s.key).join()) changed=true;
      idx.rows.set(key,{list:services,until:data.until});
      idx.until=Math.min(idx.until,data.until);
    }
    if (changed) refreshPlatformView(idx,true);
  }
}


// La disponibilidad se calcula al activar una plataforma. Los resultados
// parciales de otra pestaña o perfil nunca sustituyen la colección actual.
const platformSelections=new Map(), platformIndexes=new Map();
let platformScan=null, repaintPlatforms=null;
const platformItemKey = item => JSON.stringify([item.type, item.tmdbId ? String(item.tmdbId) : null,
    item.tmdbId ? '' : item.title, item.tmdbId ? '' : item.year]);
function resetPlatforms() {
  platformScan=null;
  clearTimeout(repaintPlatforms);
  repaintPlatforms=null;
  platformSelections.clear();
  platformIndexes.clear();
}
function currentPlatform() {
  if (tab==='fp') return friendView && activeFriendList()?.platform;
  return platformSelections.get(tab);
}
function platformMatches(item) {
  const selected=currentPlatform();
  if (!selected) return true;
  const scope=tab==='fp'?activeFriendList():tab;
  const row=platformIndexes.get(scope)?.rows.get(platformItemKey(item));
  return !!row?.list.some(service=>service.key===selected.key);
}
function refreshPlatformView(idx,immediate=false) {
  if (repaintPlatforms && !immediate) return;
  clearTimeout(repaintPlatforms);
  const update=()=>{
    repaintPlatforms=null;
    const scope=shelfKey();
    if (!scope || platformIndexes.get(scope)!==idx || !currentPlatform()) return;
    if (tab==='fp') renderFriendGridOnly();
    else {
      paintOwnShelf();
      if (immediate) scheduleTrailerWarmup();
    }
  };
  if (immediate) update();
  else repaintPlatforms=setTimeout(update,230);
}
function retryAvailability() {
  ensurePlatformIndex(true);
  refreshShelfResults();
}
function ensurePlatformIndex(retry=false) {
  const scope=shelfKey();
  if (!scope || !currentPlatform()) {
    platformScan=null;
    return;
  }
  const items=shelfItems(scope);
  const keys = items.map(platformItemKey);
  const signature = JSON.stringify(keys);
  const prior = platformIndexes.get(scope);
  if (prior && !retry && prior.signature === signature && prior.until > Date.now() &&
      (prior.done === items.length || platformScan?.index === prior)) {
    if (platformScan?.index !== prior) platformScan = null;
    return;
  }
  clearTimeout(repaintPlatforms);
  repaintPlatforms = null;
  const idx = {signature, rows:new Map(), total:items.length, failures:0,
    done:0, until:Date.now()+12*3600000};
  platformIndexes.set(scope,idx);
  const queue = [];
  function record(key, row) {
    idx.done++;
    if (!row) {
      idx.failures++;
      idx.until = Math.min(idx.until,Date.now()+60000);
      return;
    }
    idx.rows.set(key,row);
    idx.until = Math.min(idx.until,row.until);
  }
  items.forEach((item,i) => {
    const key = keys[i];
    const old = prior?.rows.get(key);
    const type=item.type==='s'?'tv':'movie';
    const cached=currentWatch(type,item.tmdbId,watchCache.get(watchKey(type,item.tmdbId)));
    if (cached?.until > Date.now()) record(key, {list:watchServices(cached),until:cached.until});
    else if (old?.until > Date.now()) record(key,old);
    else queue.push({item,key});
  });
  const scan = {scope,index:idx};
  platformScan = queue.length ? scan : null;
  if (!queue.length) return;
  // Leer la caché local de forma ágil, limitando la frecuencia de peticiones
  // a TMDB independientemente del número de títulos o del estado del menú.
  let cursor = 0;
  async function worker() {
    while (cursor < queue.length && scan === platformScan) {
      const {item,key} = queue[cursor++];
      const data = await watchFor(item, true).catch(()=>null);
      if (scan !== platformScan) return;
      record(key, data ? {list:watchServices(data),until:data.until} : null);
      refreshPlatformView(idx);
    }
  }
  Promise.all([worker(),worker(),worker()]).then(() => {
    if (scan !== platformScan) return;
    platformScan = null;
    refreshPlatformView(idx,true);
  });
}
let nextPlatformQuery = 0;
async function pacePlatformQuery() {
  const slot = Math.max(nextPlatformQuery,Date.now());
  nextPlatformQuery = slot + 100;
  const delay = slot-Date.now();
  if (delay > 0) await new Promise(resolve => setTimeout(resolve,delay));
}


function prioritizeGenres(list) {
  let mapped = list.map(g => g.toLowerCase() === 'música' ? 'Musical' : g);
  let seen = new Set();
  let unique = mapped.filter(g => {
    let k = g.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const isMain = g => MAIN_GENRES.some(m => m.toLowerCase() === g.toLowerCase());
  let mains = unique.filter(isMain);
  let subs = unique.filter(g => !isMain(g));
  let arr = [...mains, ...subs];

  const promote = target => {
    let idx = arr.findIndex(g => g.toLowerCase() === target);
    if (idx > 0) arr.unshift(arr.splice(idx, 1)[0]);
  };
  const has = target => arr.some(g => g.toLowerCase() === target);
  if (has('terror') && has('comedia')) promote('comedia');
  if (has('anime')) promote('anime');
  if (has('animación')) promote('animación');
  if (has('documental')) promote('documental');
  return arr;
}

// No escoger una versión VOSE cuando se puede usar un avance sin texto.
function subtitledVersion(name) {
  const words = normalizeTrailerTitle(name);
  return /\b(?:subtitulad[oa]s?|subtitulos?|subtitles?|subtitled|v o s(?: e)?|vose?|eng subs?|english subs?|con subs?|sub espanol|sub esp)\b/.test(words);
}

function pickTrailers(videos, title = '', origTitle = '', site = 'YouTube') {
  const matches = (videos || []).filter(v => v && v.site === site && v.key && !subtitledVersion(v.name) &&
    /^(trailer|teaser)$/i.test(v.type) && (site !== 'Vimeo' || /^\d{1,12}$/.test(v.key)));
  if (!matches.length) return [];

  const normWords = s => String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  let refText = normWords(title + ' ' + origTitle);
  const sequelMarkers = ['maverick', 'part 2', 'parte 2', 'part ii', 'chapter 2', 'capitulo 2', 'resurrections', 'reload', 'revolutions', 'fury road', 'furiosa', '2049', 'forever', 'legacy', 'awakens', 'revenge', 'returns'];

  const rank = v => {
    let t = (v.type || '').toLowerCase();
    let lang = (v.iso_639_1 || '').toLowerCase();
    let vName = normWords(v.name || '');
    let typeScore = t === 'trailer' ? 30 : t === 'teaser' ? 20 : 10;
    let langScore = lang === 'es' ? 6 : lang === 'en' ? 3 : 0;
    if (lang === 'es' && v.iso_3166_1 === 'ES') langScore += 2;
    // Entre avances de la misma obra, preferir los oficiales y de alta definición.
    let offScore = (v.official ? 16 : 0) + (v.size>=2160 ? 5 : v.size>=1080 ? 4 : 0);

    let sequelPenalty = 0;
    for (let marker of sequelMarkers) {
      if (vName.includes(marker) && !refText.includes(marker)) {
        sequelPenalty = -60;
        break;
      }
    }
    return typeScore + langScore + offScore + sequelPenalty;
  };

  matches.sort((a, b) => rank(b) - rank(a));
  return [...new Set(matches.map(v => String(v.key)))].slice(0, 6);
}

const normalizeTrailerTitle = text => String(text || '')
  .toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/&/g, ' and ').replace(/[^a-z0-9\u00c0-\uffff]+/g, ' ').trim();

async function trailerJson(url, headers = {}, timeout = 5000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { headers, signal: controller.signal, credentials: 'omit' });
    return response.ok ? await response.json() : null;
  } catch (e) {
    return null;
  } finally { clearTimeout(timer); }
}

// Si TMDB no envía el identificador de Wikidata, buscamos la relación inversa
// por ID, separada para cine y televisión. Nunca se emparejan obras solo por nombre.
async function wikiFromTmdb(id, series, job) {
  if (!/^\d+$/.test(id)) return '';
  const data = await shareWiki(watchIdJobs,(series?'tv/':'movie/')+id, () =>
    trailerJson('https://www.wikidata.org/w/api.php?' + new URLSearchParams({
    action: 'query', list: 'search', srsearch: 'haswbstatement:' + (series ? 'P4983' : 'P4947') + '=' + id,
    srnamespace: 0, srlimit: 2, srprop: '', format: 'json', origin: '*'
  }), {}, 4000));
  if (!data?.query) job.incomplete = true;
  const hits = data?.query?.search || [];
  return hits.length === 1 && /^Q\d+$/.test(hits[0].title) ? hits[0].title : '';
}

const trValues = (claims, key) => (claims?.[key] || [])
  .filter(c => c.rank !== 'deprecated').map(c => c.mainsnak?.datavalue?.value).filter(Boolean);

async function trailerReferences(wikidataId, series, job, tmdbId) {
  if (!/^Q\d+$/.test(wikidataId)) return { ids: [], videos: [] };
  const url = 'https://www.wikidata.org/w/api.php?';
  const found = await wikiClaims(wikidataId);
  if (!found) job.incomplete = true;
  const claims = found || {};
  const related = trValues(claims, series ? 'P4983' : 'P4947');
  if (related.length && tmdbId && !related.includes(String(tmdbId))) return { ids: [], videos: [] };
  const ids = trValues(claims, series ? 'P6381' : 'P6398');
  const videos = [...(claims.P10 || [])];
  if (series && !job.outdated()) {
    // P6381 suele estar en la temporada. Una sola consulta para el conjunto.
    const all = [...new Set(trValues(claims, 'P527').map(v => v.id).filter(k => /^Q\d+$/.test(k)))];
    const seasons = all.length > 12 ? [...all.slice(0, 6), ...all.slice(-6)] : all;
    if (seasons.length) {
      const result = await trailerJson(url + new URLSearchParams({
        action: 'wbgetentities', ids: seasons.join('|'), props: 'claims', format: 'json', origin: '*'
      }), {}, 5500);
      if (!result?.entities) job.incomplete = true;
      for (const id of seasons) {
        const c = result?.entities?.[id]?.claims;
        if (!trValues(c, 'P31').some(v => v.id === 'Q3464665') ||
            !trValues(c, 'P179').some(v => v.id === wikidataId)) continue;
        ids.push(...trValues(c, 'P6381'));
        videos.push(...(c.P10 || []));
      }
    }
  }
  return {
    ids: [...new Set(ids.filter(id => /^\d{4,13}$/.test(id)).map(String))].slice(0, series ? 12 : 40),
    homepage:trValues(claims,'P856').find(v=>studioURL(v)),
    videos, imdb: trValues(claims, 'P345').find(id => /^tt\d+$/.test(id))
  };
}

// Las búsquedas abiertas deben distinguir remakes, secuelas y títulos homónimos.
function trailerNameMatches(value, title, year, requireYear) {
  const name = normalizeTrailerTitle(String(value || '').replace(/^File:/i, '').replace(/\.(webm|mp4|ogv|mov)$/i, ''));
  const base = normalizeTrailerTitle(title);
  if (!base || !name.startsWith(base + ' ')) return false;
  const rest = name.slice(base.length + 1);
  const date = rest.match(/\b(?:18|19|20)\d{2}\b/)?.[0];
  if ((date || requireYear) && date !== year) return false;
  return /\b(?:trailer|teaser|avance)\b/.test(rest) &&
    !rest.replace(/\b(?:18\d\d|19\d\d|20\d\d|trailer|teaser|avance|theatrical|original|official|oficial|re release|hd|4k|[1-5])\b/g, '').trim();
}

async function archiveTrailer(item, title, imdb, job) {
  const year = String(item.year || '');
  // Solo la colección de tráileres clásicos con marca explícita de dominio público o CC0.
  if (!/^(?:18|19)\d{2}$/.test(year) || +year >= 1978 || job.outdated()) return [];
  const query = 'collection:movie_trailers AND mediatype:movies AND title:("' +
    title.replace(/["\\]/g, ' ') + '" AND trailer) AND licenseurl:(*publicdomain*)';
  const params = new URLSearchParams({ q: query });
  for (const f of ['identifier', 'title', 'licenseurl', 'year']) params.append('fl[]', f);
  params.set('rows', 6);
  params.set('output', 'json');
  const licensed = url => /^https?:\/\/creativecommons\.org\/(?:publicdomain\/(?:mark|zero)\/1\.0|licenses\/publicdomain)\/?$/i.test(url);
  const data = await trailerJson('https://archive.org/advancedsearch.php?' + params, {}, 4800);
  const candidates = (data?.response?.docs || []).filter(r => /^[a-z0-9][\w.-]{0,150}$/i.test(r.identifier) &&
    licensed(r.licenseurl) && (!r.year || String(r.year) === year) && trailerNameMatches(r.title, title, year, false));
  const results = await Promise.all(candidates.slice(0, 2).map(async r => {
    if (job.outdated()) return;
    const doc = await trailerJson('https://archive.org/metadata/' + r.identifier, {}, 4800);
    const m = doc?.metadata;
    if (!m || m.identifier !== r.identifier || m.mediatype !== 'movies' || !licensed(m.licenseurl) ||
        ![m.collection].flat().includes('movie_trailers') || m['access-restricted-item'] === 'true' ||
        !trailerNameMatches(m.title, title, year, false)) return;
    const date = String(m.year || m.date || '').slice(0, 4);
    const ref = String(m.description || '').match(/imdb\.com\/title\/(tt\d+)/i)?.[1];
    if ((imdb && ref && ref !== imdb) || (date && date !== year)) return;
    if (date !== year && !(ref && ref === imdb) && !trailerNameMatches(m.title, title, year, true)) {
      // Sin año en la ficha, se necesitan dos personas del reparto o dirección.
      const people = [...(item.ca || item.act || []), ...(item.dr || []),
        ...String(item.cast || '').split(','), ...String(item.dir || '').split('/')];
      const tags = ' ' + normalizeTrailerTitle([m.creator, m.subject].join(' ')) + ' ';
      const matches = new Set(people.map(x => normalizeTrailerTitle(x?.n || x))
        .filter(n => n.includes(' ') && tags.includes(' ' + n + ' ')));
      if (matches.size < 2) return;
    }
    const best = (doc.files || []).filter(f => !f.private && /^[^/\\?#]+\.mp4$/i.test(f.name) &&
      /MPEG4|h\.264/i.test(f.format) && Number(f.length) >= 10 && Number(f.length) <= 360 &&
      Number(f.size) > 0 && Number(f.size) < 120000000).sort((a,b) => a.size - b.size)[0];
    if (best) return 'https://archive.org/download/' + r.identifier + '/' + encodeURIComponent(best.name);
  }));
  return results.filter(Boolean);
}

// P10 puede ser también una película completa. Solo se admiten tráileres.
async function commonsTrailers(videos, title, year) {
  const files = [];
  for (const claim of videos) {
    const name = claim.mainsnak?.datavalue?.value;
    if (claim.rank === 'deprecated' || typeof name !== 'string' || name.includes('|')) continue;
    const roles = (claim.qualifiers?.P3831 || []).map(x => x.datavalue?.value?.id);
    if (roles.includes('Q622550') || (!roles.length && /\b(trailer|teaser)\b/.test(normalizeTrailerTitle(name)))) {
      files.push('File:' + name);
    }
  }
  const lookup = title && /^\d{4}$/.test(year);
  if (!files.length && !lookup) return [];
  const selector = files.length ? { titles: files.slice(0, 4).join('|') } : {
    generator: 'search', gsrsearch: 'intitle:"' + title.replace(/["\\]/g, ' ') + '" intitle:trailer filetype:video',
    gsrnamespace: 6, gsrlimit: 5
  };
  const data = await trailerJson('https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', prop: 'videoinfo', ...selector,
    viprop: 'url|mime|derivatives|extmetadata', viextmetadatafilter: 'LicenseShortName|LicenseUrl',
    redirects: '1', format: 'json', formatversion: '2', origin: '*'
  }));
  const video = document.createElement('video');
  const urls = [];
  for (const page of data?.query?.pages || []) {
    if (!files.length && !trailerNameMatches(page.title, title, year, true)) continue;
    const info = page.videoinfo?.[0];
    const license = info?.extmetadata?.LicenseShortName?.value || '';
    if (!/^(public domain|cc0(?: 1\.0)?|pd)$/i.test(license.trim())) continue;
    const sources = [...(info.derivatives || []), { src: info.url, type: info.mime }];
    const best = sources.filter(s =>
      /^https:\/\/upload\.wikimedia\.org\//i.test(s.src) &&
      /^(video\/|application\/(?:vnd\.apple\.mpegurl|x-mpegurl))/i.test(s.type) &&
      video.canPlayType(s.type)
    ).sort((a, b) => Math.abs((a.height || 0) - 720) - Math.abs((b.height || 0) - 720))[0];
    if (best) urls.push(best.src);
  }
  return [...new Set(urls)];
}

function ITMDB() {
  if (!$('#tmdbst')) {
    let st = document.createElement('style');
    st.id = 'tmdbst';
    st.textContent = `
      .tmdb-w{position:relative}
      .tmdb-dd{position:absolute;left:0;right:0;top:calc(100% + 4px);background:var(--c);border:1px solid var(--l);border-radius:14px;box-shadow:0 12px 28px #0006;max-height:290px;overflow-y:auto;z-index:60;display:none}
      .tmdb-it{display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer;border-bottom:1px solid var(--l)}
      .tmdb-it:last-child{border-bottom:0}
      .tmdb-it:hover{background:var(--l)}
      .tmdb-it img,.tmdb-ph{width:36px;height:54px;border-radius:6px;object-fit:cover;flex:none;background:var(--l)}
      .tmdb-tx{min-width:0;flex:1}
      .tmdb-tx b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .tmdb-tx small{font-size:12px;color:var(--m)}
      #pv{display:block;appearance:none;border:0;padding:0;touch-action:manipulation}
      #pm button{cursor:pointer;min-height:44px}
      #pm button:hover,#pm button:focus-visible{background:var(--l)}
      #pv:focus-visible{outline:2px solid var(--t);outline-offset:2px}
      .gm .gm-it{max-width:100%;white-space:normal;overflow-wrap:anywhere}
      .tmdb-tx .tmdb-extra{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    `;
    document.head.appendChild(st);
  }
  if (!window._tmdbOut) {
    window._tmdbOut = 1;
    document.addEventListener('pointerdown', e => {
      let dd = $('#tmdb-dd');
      if (dd && !e.target.closest('.tmdb-w')) dd.style.display = 'none';
      if ($('#pm') && !e.target.closest('.pw')) showPosterMenu(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key==='Escape' && $('#pm')?.style.display==='block') {
        showPosterMenu(false);
        $('#pv').focus({preventScroll:true});
      }
    });
  }
}

// Solo la selección en Título y la recuperación verificada de fichas antiguas
// fijan la identidad. El ID local de Kino nunca se usa para consultar TMDB.
const validTmdbId = id => /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
const tmdbKind = item => item.type==='s' ? 'tv' : 'movie';
const catalogKey = item => validTmdbId(item?.tmdbId) ? tmdbKind(item)+'/'+item.tmdbId : '';
const scopedCatalog = item => !!TMDB_API || !!catalogKey(item);
const catalogOptions = new WeakMap();
const legacyLinks = new WeakMap();

function isCatalogDetail(data,type,id) {
  if (!data || !validTmdbId(id) || String(data.id)!==String(id)) return false;
  if (data.media_type && data.media_type!==type) return false;
  if (type==='movie' ? data.first_air_date || (data.name && !data.title)
                     : data.release_date || (data.title && !data.name)) return false;
  return [data.images,data.credits,data.external_ids].every(part=>
    (!part?.media_type || part.media_type===type) && (part?.id==null || String(part.id)===String(id)));
}

function titlePending(item) {
  return !!TMDB_API && (!item.id && !catalogKey(item) ||
    $('#ft').value.trim()!==String(item.title || '').trim());
}

function requestMainSelection() {
  const title = $('#ft');
  toast('Selecciona la película o serie en el campo Título.');
  title.focus();
  title.select();
}

function titleOptions(data,type,result) {
  const cast = Array.isArray(data.credits?.cast) ? data.credits.cast : [];
  return {
    key:type+'/'+data.id,
    g:prioritizeGenres(tmdbGenreNames(data,type,result).filter(n=>typeof n==='string' && n.trim())),
    a:[...new Set(cast.map(p=>p?.name?.trim()).filter(Boolean))],
    fullCast:Array.isArray(data.credits?.cast)
  };
}

async function catalogMenu(menu,kind) {
  const item=ed, key=catalogKey(item);
  if (!key || titlePending(item)) {
    gmClose();
    return requestMainSelection();
  }
  const current=()=>menu.isConnected && ed===item && key===catalogKey(item) && !tmdbSelection && !titlePending(item);
  let options=catalogOptions.get(item);
  const note=text=>{
    menu.innerHTML='<div class="gm-lb">'+E(text)+'</div>';
    gmPlace();
  };
  if (options?.key!==key || (kind==='a' && !options.fullCast) || !options[kind].length) {
    note('Cargando…');
    const data=await catalogueRequest(key+'?language=es-ES&append_to_response=credits');
    if (!current()) return;
    if (!isCatalogDetail(data,tmdbKind(item),item.tmdbId)) return note('No se pudo consultar la ficha de TMDB.');
    options=titleOptions(data,tmdbKind(item));
    catalogOptions.set(item,options);
  }
  const list=options[kind];
  if (!list.length) return note(kind==='g' ? 'Sin géneros en TMDB' : 'Sin reparto en TMDB');
  const tags=item[LK[kind]];
  menu.innerHTML='<div class="gm-lb">'+(kind==='g'?'Géneros':'Reparto')+' · '+E(item.title)+'</div><div class="gm-ls"></div>';
  const grid=menu.lastElementChild;
  for (const name of list) {
    const button=document.createElement('button');
    const index=tags.findIndex(tag=>tag.n.toLowerCase()===name.toLowerCase());
    button.type='button';
    button.className='gm-it'+(index>=0?' on':'');
    button.setAttribute('aria-pressed',String(index>=0));
    button.textContent=name;
    button.onclick=()=>{
      if (!current()) return;
      if (index<0) tags.push({n:name,r:''});
      else tags.splice(index,1);
      tg(kind);
      gmClose();
    };
    grid.appendChild(button);
  }
  gmPlace();
}

// Las fichas anteriores a la selección de TMDB pueden compartir título y año.
// Se exige evidencia adicional que identifique una sola obra. No se toca la
// biblioteca ni se envía la portada, la reseña o la nota al servidor.
async function identifyLegacyItem(item) {
  const title=item.title, type=tmdbKind(item);
  const current=()=>ed===item && !catalogKey(item) && !tmdbSelection && item.title===title &&
    (readingTitle() || $('#ft')?.value.trim()===title.trim()) && tmdbKind(item)===type;
  const cover=String(item.cover || '').match(/^https?:\/\/image\.tmdb\.org\/t\/p\/(?:w\d+|original)(\/[\w-]+\.(?:jpe?g|png|webp))(?:[?#].*)?$/i)?.[1];
  const wiki=/^Q\d+$/.test(item.trWikiId) ? item.trWikiId : '';
  const backdrop=item.trBackdrop;
  const names=str=>String(str||'').split(/[,/]/).map(normalizeTrailerTitle).filter(Boolean);
  const actors=names(item.cast || (Array.isArray(item.act) ? item.act.map(p=>p?.n).join(',') : ''));
  const directors=names(item.dir);
  if (!title || !/^\d{4}$/.test(item.year) || !(cover || backdrop || wiki || actors.length)) return;
  const matches=await tmdbTitleMatches(item);
  if (!current() || !matches?.length || matches.length>5) return;
  const rows=[...new Map(matches.map(row=>[String(row.id),row])).values()];
  const byImage=row=>(cover && posterPaths(row).includes(cover)) || (backdrop && backdrop===row.backdrop_path);
  const direct=rows.filter(byImage);
  let hit=direct.length===1 ? direct[0] : null;
  if (!hit) {
    const details=await Promise.all(rows.map(row=>catalogueRequest(type+'/'+row.id+'?language=es-ES&append_to_response=credits,images,external_ids&include_image_language=es,en,null')));
    if (!current() || !details.every((data,i)=>isCatalogDetail(data,type,rows[i].id))) return;
    const verified=details.filter(data=>{
      if (wiki && data.external_ids?.wikidata_id) return wiki===data.external_ids.wikidata_id;
      if (byImage(data)) return true;
      const crew=type==='movie' ? (data.credits?.crew || []).filter(p=>p.job==='Director') : (data.created_by || []);
      const cast=new Set((data.credits?.cast || []).map(p=>normalizeTrailerTitle(p.name)));
      const overlap=new Set(actors.filter(a=>cast.has(a))).size;
      return overlap>=2 || (overlap>=1 && crew.some(p=>directors.includes(normalizeTrailerTitle(p.name))));
    });
    if (verified.length!==1) return;
    hit=verified[0];
    catalogOptions.set(item,titleOptions(hit,type));
  }
  if (!current()) return;
  item.tmdbId=hit.id;
  // La ficha antigua se acaba de identificar sin ambigüedad. Reanudar
  // por ID sin sustituir el vídeo que el usuario ya esté viendo.
  if(activeTrailer?.item!==item) {
    const state=trailerSession(item);
    state.lookup=null;
    delete item._trChecked;
    tmdbAutoTrailer(item);
    mountTrailerSlot(item);
  }
  if (item.type==='s') fillMissingSeasons(item);
  if (readingTitle()) moviePortraits(item);
  else syncEditorType();
}

// Una ficha elegida en TMDB conserva su tipo. Otra búsqueda puede sustituirla.
function syncEditorType() {
  const share=$('#m .feature-head .ks-trigger');
  if (share) share.disabled=!!tmdbSelection || titlePending(ed);
  const loading = tmdbSelection?.item === ed;
  const type = loading ? tmdbSelection.type : ed.type;
  for (const button of document.querySelectorAll('#m .media-type button')) {
    const active = button.dataset.type === type;
    button.disabled = loading || (!!ed.tmdbId && !active);
  }
  const media=paneBars.get($('#m'))?.control;
  const index=type==='s'?1:0;
  if (media && media.getActiveIndex()!==index) media.setActive(index,{silent:true});
  $('#save-item').disabled = loading;
  $('#pv').disabled = loading;
}

function tmdbSearch(val) {
  const share=$('#m .feature-head .ks-trigger');
  if(share) share.disabled=titlePending(ed);
  clearTimeout(tmdbTimer);
  if (tmdbSelection) {
    tmdbSelection = null;
    syncEditorType();
  }
  const dd = $('#tmdb-dd');
  if (!dd) return;
  dd.style.display = 'none';
  dd.replaceChildren();
  const qTxt = val.trim();
  if (qTxt.length < 2) return;
  tmdbTimer = setTimeout(async () => {
    const current = () => dd.isConnected && $('#ft').value.trim() === qTxt && !tmdbSelection;
    if (!current()) return;
    dd.style.display = 'block';
    dd.innerHTML = '<div style="padding:12px;font-size:13px;color:var(--m)">Buscando…</div>';
    try {
      const res = await fetch(`${TMDB_API}search/multi?query=${encodeURIComponent(qTxt)}&language=es-ES`);
      if (!res.ok) throw 0;
      const data = await res.json();
      if (!current()) return;
      const items = (data.results || []).filter(x => validTmdbId(x?.id) &&
        (x.media_type === 'movie' || x.media_type === 'tv')).slice(0,8);
      if (!items.length) {
        dd.style.display = 'none';
        dd.innerHTML = '';
        return;
      }
      dd.innerHTML = items.map(it => {
        const title = it.title || it.name || '';
        const yr = (it.release_date || it.first_air_date || '').slice(0, 4);
        const tipo = it.media_type === 'tv' ? 'Serie' : 'Película';
        const img = it.poster_path
          ? `<img src="https://image.tmdb.org/t/p/w92${E(it.poster_path)}" alt="">`
          : '<div class="tmdb-ph"></div>';
        const duplicate=items.some(other=>other!==it && other.media_type===it.media_type &&
          normalizeTrailerTitle(other.title || other.name)===normalizeTrailerTitle(title) &&
          (other.release_date || other.first_air_date || '').slice(0,4)===yr);
        const info=duplicate && it.overview ? `<small class="tmdb-extra">${E(it.overview)}</small>` : '';
        return `<div class="tmdb-it">${img}<div class="tmdb-tx"><b>${E(title)}</b><small>${tipo}${yr ? ' · ' + E(yr) : ''}</small>${info}</div></div>`;
      }).join('');
      items.forEach((it,i) => {
        dd.children[i].onclick = () => tmdbPick(it.id, it.media_type, it);
      });
    } catch (e) {
      if (current()) dd.style.display = 'none';
    }
  }, 350);
}

async function tmdbPick(tmdbId, mediaType, result = null) {
  if (!ed || !validTmdbId(tmdbId) || !['tv','movie'].includes(mediaType)) return;
  if (result && (String(result.id)!==String(tmdbId) || result.media_type!==mediaType)) return;
  gmClose();
  tge=null;
  clearTimeout(tmdbTimer);
  const dd = $('#tmdb-dd');
  if (dd) dd.style.display = 'none';
  toast('Cargando ficha…');
  const selection = tmdbSelection = { item:ed, type:mediaType === 'tv' ? 's' : 'm' };
  const current = () => ed === selection.item && tmdbSelection === selection;
  syncEditorType();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    let f;
    try {
      const res = await fetch(`${TMDB_API}${mediaType}/${tmdbId}?language=es-ES&append_to_response=credits,images,videos,external_ids,watch/providers&include_image_language=es,en,null`, {signal:controller.signal});
      if (!res.ok) throw 0;
      f = await res.json();
      if (!isCatalogDetail(f,mediaType,tmdbId) || !(mediaType==='tv' ? f.name : f.title)) throw 0;
    } catch (e) {
      // Si falla el detalle al dar de alta, el resultado ya incluye el tipo y el título.
      if (!current() || ed.id || !result) throw e;
      f = result;
    }
    if (!current()) return;
    const sameItem = ed.type === selection.type && String(ed.tmdbId) === String(tmdbId);

    const sameLegacySeries = !catalogKey(ed) && ed.id && ed.type==='s' && selection.type==='s' &&
      normalizeTrailerTitle(ed.title)===normalizeTrailerTitle(f.name) && String(ed.year)===(f.first_air_date || '').slice(0,4);
    const options=titleOptions(f,mediaType,result);
    ed.rev = $('#fr')?.value ?? ed.rev;
    setEditorType(selection.type);
    ed.title = f.title || f.name || '';
    let origTitle = f.original_title || f.original_name || '';
    ed.year = (f.release_date || f.first_air_date || '').slice(0, 4);

    catalogOptions.set(ed,options);
    ed.gr = options.g.map(n => ({ n, r: '' }));
    ed.genre = ed.gr.map(g => g.n).join(', ');

    let dirs = mediaType === 'movie'
      ? (f.credits?.crew || []).filter(p => p.job === 'Director').map(p => p.name)
      : (f.created_by || []).map(p => p.name);
    ed.dr = [...new Set(dirs)].map(n => ({ n, r: '' }));

    ed.ca = options.a.slice(0,8).map(n => ({n}));
    ed.act=ed.ca;
    ed.cast=ed.ca.map(a=>a.n).join(', ');
    ed.dir=ed.dr.map(d=>d.n).join(' / ');

    parkTrailerHost();
    trailerState.delete(ed);
    ed.tmdbId = tmdbId;
    setInitialPoster(ed, f, sameItem);
    // Las ofertas anexas pueden venir incompletas. Si no contienen una de las
    // plataformas elegidas, dejar que la ficha consulte el endpoint específico.
    const offers=f['watch/providers'];
    if (offers && (offers.id==null || String(offers.id)===String(tmdbId))) {
      const entry=watchEntry(offers.results);
      if (watchServices(entry).length) rememberWatch(mediaType,tmdbId,entry);
    }
    ed.trOriginalTitle = origTitle;
    ed.trBackdrop = f.backdrop_path || '';
    ed.trWikiId = f.external_ids?.wikidata_id || '';
    ed.trStoreLinks = {};
    const videos = f.videos?.results || [];
    ed.trailers = pickTrailers(videos, ed.title, origTitle);
    ed.trailer = ed.trailers[0] || '';
    ed.trClips = [];
    ed.vimeoTrailers = pickTrailers(videos, ed.title, origTitle, 'Vimeo');
    ed.mp4Trailers = [];
    ed.mp4Trailer = '';
    delete ed._trv;
    delete ed._trChecked;
    delete ed._trSources;
    delete ed._trIdx;
    delete ed._badYt;
    delete ed._badMp4;

    ed.seasons = ed.type==='s' ? catalogSeasons(f, sameItem || sameLegacySeries ? ed.seasons : []) : [];

    tmdbAutoTrailer(ed, f);
    E2();
    toast(f === result ? 'Ficha básica cargada. Faltan detalles de TMDB.' : 'Datos cargados');
  } catch (e) {
    if (current()) toast('No se pudo cargar la ficha');
  } finally {
    clearTimeout(timer);
    if (current()) {
      tmdbSelection = null;
      syncEditorType();
    }
  }
}

// Comparte los resultados entre la precarga, la ficha abierta y las reaperturas.
// La caché guarda referencias. Los bytes del vídeo solo los gestiona el navegador.
const trailerJobs = new Map(), trailerMemo = new Map();
const previousTrailerKey = x => JSON.stringify(['trailers', TR_VER, curUser?.id, x.type, x.title, x.year, x.tmdbId || '']);
// Mismo título en biblioteca, buscador y enlaces, aunque cambie la traducción.
const trailerKey = x => catalogKey(x) ? JSON.stringify(['trailers',TR_VER,curUser?.id,catalogKey(x)]) : previousTrailerKey(x);

async function savedTrailer(item) {
  const keys=[...new Set([trailerKey(item),previousTrailerKey(item)])];
  const rows=await Promise.all(keys.map(key=>dbGet(key).catch(()=>null)));
  const index=rows.findIndex(row=>freshTrailers(row) && (!row.tmdbId || !catalogKey(item) ||
    String(row.tmdbId)===String(item.tmdbId)) && trailerUrls(row).some(url=>supportedMedia(url) && !failedRecently(item,url)));
  if(index>0)dbPut(keys[0],rows[index]).catch(()=>{});
  return rows[index];
}

function freshTrailers(data) {
  if (!data || data._trv !== TR_VER || !data._trChecked) return false;
  const age = Date.now() - data._trChecked;
  return age >= 0 && age < 7 * 86400000 && trailerUrls(data).length>0;
}

function applyTrailers(item, { excludedEditions, tmdbId, ...found }) {
  // Una sugerencia del reproductor no puede sustituir la selección de la ficha.
  if (tmdbId && catalogKey(item) && String(tmdbId)!==String(item.tmdbId)) return;
  // La ficha antigua puede conservar el ID de una versión VOSE, sin su nombre.
  // Al recibir el catálogo, retírala también de las referencias guardadas.
  const state = trailerSession(item);
  const { failed } = state;
  if (excludedEditions?.length) {
    state.excluded ||= new Set();
    for (const id of excludedEditions) state.excluded.add(id);
  }
  const urls = [...new Set([...trailerUrls(item), ...trailerUrls(found)])].filter(url => !failed.has(url) && !failedRecently(item,url) && supportedMedia(url));
  const keys = [...new Set([...(found.trailers || []), ...(item.trailers || []), item.trailer].filter(Boolean))];
  const vimeo = [...new Set([...(found.vimeoTrailers || []), ...(item.vimeoTrailers || [])])];
  Object.assign(item, found, {
    trStoreLinks: { ...item.trStoreLinks, ...found.trStoreLinks },
    mp4Trailers: urls, mp4Trailer: urls[0] || '',
    vimeoTrailers: vimeo.filter(key => !state.excluded?.has('Vimeo/' + key)),
    trailers: keys.filter(key => !state.excluded?.has('YouTube/' + key))
  });
  item.trailer = item.trailers[0] || '';
  if (inlineRun?.item === item && state.excluded?.has(inlineRun.site + '/' + inlineRun.key)) {
    stopInlineTrailer();
  }
}

async function getTrailerMatches(item, selected, job) {
  const { outdated, publish } = job;
  // Las consultas de texto no tienen que esperar a Wikidata. Las películas
  // con ID de tienda ya se están resolviendo en lote por esos identificadores.
  const done=()=>outdated() || job.hasSource();
  const emit=({urls,links})=>{
    if (!outdated() && urls.length) publish({mp4Trailers:urls,trStoreLinks:links});
  };
  const early=(async()=>{
    if(item.type==='m' && !movieIndex && movieIndexTask)await Promise.race([movieIndexTask,waitForTrailer(200)]);
    // Si la búsqueda exacta termina vacía, probar el nombre original sin esperar
    // a Wikidata. Las tiendas adicionales y la búsqueda por nombre comparten cuota.
    if(movieStoreIds(item).length) {
      await Promise.race([job.primary || job.quick,waitForTrailer(1410)]);
      if(appleCount()>=15)return;
    }
    if (done() || appleCount()>=18)return;
    await fetchAppleTrailers(item,selected?.original_title || selected?.original_name ||
        item.trOriginalTitle,[],job,emit,true);
  })().catch(()=>{job.incomplete=true;});

  const base = TMDB_API;
  const type = item.type === 's' ? 'tv' : 'movie';
  const fetchTmdb = path => trailerJson(base + path, {}, 3800);
  let id = selected?.id || item.tmdbId;
  let hit = selected;
  if (!id) {
    hit = await matchTmdbTitle(item);
    id = hit?.id;
  }
  if (outdated()) return;
  const path = /^\d+$/.test(id) ? `${type}/${id}` : '';
  if (path) publish({ tmdbId: Number(id), ...(hit?.backdrop_path ? { trBackdrop: hit.backdrop_path } : {}) });
  const knownWiki = selected?.external_ids?.wikidata_id || item.trWikiId;
  let original = hit?.original_title || hit?.original_name || item.trOriginalTitle || '';
  const videos = [];
  const usable = v => v && (v.site === 'YouTube' ? /^[\w-]{11}$/.test(v.key) :
    v.site === 'Vimeo' && /^\d{1,12}$/.test(v.key)) && !subtitledVersion(v.name);
  const hasTrailer = () => videos.some(v => usable(v) && /^(trailer|teaser)$/i.test(v.type));
  const record = data => {
    if (!data || outdated()) return;
    videos.push(...(data.videos?.results || data.results || []));
    const clips = new Map();
    for (const v of videos) {
      if (usable(v) && v.official === true && v.type === 'Clip') {
        clips.set(v.site + '/' + v.key, {site: v.site, key: String(v.key)});
      }
    }
    publish({
      ...(data.backdrop_path ? { trBackdrop: data.backdrop_path } : {}),
      ...(original ? { trOriginalTitle: original } : {}),
      excludedEditions: videos.filter(v => v?.key && subtitledVersion(v.name)).map(v => v.site + '/' + v.key),
      trailers: pickTrailers(videos, item.title, original),
      vimeoTrailers: pickTrailers(videos, item.title, original, 'Vimeo'),
      trClips: [...clips.values()].slice(0, 3)
    });
  };
  // Una sola ficha en español proporciona imagen, vídeos e identificadores.
  // Si ya tenemos el identificador de Wikidata no hay que esperar a TMDB.
  const detail = (selected ? Promise.resolve(selected)
    : path && (item._trSources!==75 || !knownWiki || !item.trBackdrop || !item.trailers?.length)
      ? fetchTmdb(path + '?language=es-ES&append_to_response=videos,external_ids')
      : Promise.resolve(null)).then(data => {
        if(data && !isCatalogDetail(data,type,id))return null;
        original ||= data?.original_title || data?.original_name || '';
        item.trOriginalTitle ||= original;
        record(data);
        return data;
      });
  const official=detail.then(data=>{
    if (path && !done() && data?.homepage) return studioLookup(item,data.homepage,job);
  }).catch(()=>{});
  const refs=(async()=>{
    const wiki=knownWiki || (await detail)?.external_ids?.wikidata_id ||
      (path && !done() ? await wikiFromTmdb(id,type==='tv',job) : '');
    if(done())return;
    if(wiki)publish({trWikiId:wiki});
    return trailerReferences(wiki,type==='tv',job,id);
  })().catch(()=>null);
  const alternatives = detail.then(async data => {
    if (done() || !path) return;
    const lang = data?.original_language || hit?.original_language;
    const foreign = /^[a-z]{2}$/.test(lang) && !['es','en'].includes(lang);
    const needTrailer = !hasTrailer();
    if (foreign) {
      const en = await fetchTmdb(path + '?language=en-US&append_to_response=videos');
      job.english = en?.title || en?.name;
      record(en);
      if (needTrailer && !outdated() && !hasTrailer()) record(await fetchTmdb(path + '/videos?language=' + lang));
    } else if (needTrailer) record(await fetchTmdb(path + '/videos?language=en-US'));
    if (outdated() || type !== 'tv' || hasTrailer()) return;
    // Algunas series solo publican un avance en la ficha de su primera temporada.
    record(await fetchTmdb(path + '/season/1/videos?language=es-ES&include_video_language=es,en,null'));
  });
  const { ids = [], videos: files = [], imdb, homepage } = await refs || {};
  if(done())return;
  const indexed=movieStoreIds(item);
  const extraIds=ids.filter(id=>!indexed.includes(Number(id)));
  if (outdated()) return;
  let apple = trailerUrls(job.found), commons = [], links = job.found.trStoreLinks || {};
  let archive = [];
  const update = () => publish({ mp4Trailers: [...new Set([...apple, ...commons, ...archive])], trStoreLinks: links });
  const title = String(original || item.title).trim().slice(0, 140);
  const year = String(item.year || '');
  const classic = type === 'movie' && /^(?:18|19)\d{2}$/.test(year) && +year < 1978;
  const openSources = async () => {
    commons = await commonsTrailers(files);
    if (commons.length) update();
    if (done() || !title) return;
    if (classic || (type === 'movie' && !ids.length && !movieStoreIds(item).length && /^\d{4}$/.test(year))) {
      const matches = await commonsTrailers([], title, year);
      if (matches.length) { commons = matches; update(); }
    }
  };
  // Cada respuesta válida puede iniciar la reproducción, aunque falten otras tiendas.
  await Promise.allSettled([
    (async()=>{
      // No duplicar la búsqueda de una película que ya se consulta por ID.
      if(item.type==='m' && !extraIds.length) {
        await early;
      }
      if(done())return;
      await fetchAppleTrailers(item, original, extraIds, job, result=>{
        apple=result.urls;
        links=result.links;
        update();
      });
    })(),
    openSources(),
    classic && title && !apple.length ? archiveTrailer(item, title, imdb, job).then(urls => {
      if (urls.length) { archive = urls; update(); }
    }) : null,
    alternatives, detail, early, official, path && homepage ? studioLookup(item,homepage,job) : null
  ]);
}

function tmdbAutoTrailer(item, selected = null, force = false) {
  if (!item?.title || (typeof isDemo!=='undefined' && isDemo))return;
  const state = trailerSession(item);
  if(!force && (state.publicHold || startPublicLookup(item,selected)))return;
  if (state.lookup || (!force && directTrailers(item).length)) return;
  // Los resultados de la portada se pueden usar dentro del propio toque.
  const prepared = !force && availableTrailer(item);
  if (prepared) { applyTrailers(item,prepared); keepDirectReference(item,prepared); return; }
  const key = trailerKey(item);
  const account = curUser?.id;
  const title = item.title, type = item.type;
  const identity=catalogKey(item);
  const valid = () => curUser?.id === account && trailerSession(item) === state &&
    item.title===title && item.type===type && ed===item && catalogKey(item)===identity;
  const notify = found => {
    if (!valid()) return;
    if (found) {
      applyTrailers(item,found);
      if(!state.publicKey && catalogKey(item))startPublicLookup(item,selected);
      // Persistir la referencia en cuanto se descubre: no esperar a que
      // se agoten las demás búsquedas ni a que el usuario guarde la ficha.
      if (found.mp4Trailers?.length && !found._trChecked)keepDirectReference(item,found);
    }
    mountTrailerSlot(item);
  };
  if (force) state.retried = true;
  let job = trailerJobs.get(key);
  if (!job || force || job.outdated()) {
    job = { listeners: new Map(), found: {}, failed: state.failed };
    trailerJobs.set(key, job);
    job.outdated = () => curUser?.id !== account || trailerJobs.get(key) !== job ||
      ![...job.listeners.values()].some(isActive => isActive());
    job.hasSource=()=>trailerUrls(job.found).some(u=>!job.failed.has(u) && !failedRecently(item,u) && supportedMedia(u));
    job.publish = patch => {
      if (job.outdated()) return;
      if (patch.mp4Trailers && job.found.mp4Trailers) {
        patch.mp4Trailers = [...new Set([...job.found.mp4Trailers, ...patch.mp4Trailers])];
        patch.trStoreLinks = {...job.found.trStoreLinks, ...patch.trStoreLinks};
      }
      Object.assign(job.found, patch);
      for (const fn of job.listeners.keys()) fn(job.found);
    };
    // Diferir el inicio permite suscribir al primer consumidor antes de publicar.
    const snapshot = { ...item };
    job.promise = Promise.resolve().then(async () => {
      const cached = !force && await Promise.race([savedTrailer(snapshot),waitForTrailer(65)]);
      if (job.outdated()) return;
      if (cached) job.publish(cached);
      else {
        if (!navigator.onLine) return;
        if (snapshot.type === 'm') {
          // Una resolución lenta no retrasa la búsqueda clásica ni el reproductor de reserva.
          const quick = job.quick = fastMovieTrailer(snapshot,job).catch(() => false);
          await Promise.race([quick,waitForTrailer(50)]);
          if (job.outdated()) return;
          if (!trailerUrls(job.found).length && !directTrailers(snapshot).some(u => !job.failed.has(u))) {
            await Promise.allSettled([quick, getTrailerMatches(snapshot,selected,job)]);
          } else await quick;
        } else await getTrailerMatches(snapshot,selected,job);
        // Una cuota agotada o un proveedor caído no equivalen a un catálogo vacío.
        if (job.outdated() || (job.incomplete && !job.hasSource())) return;
        // No perpetuar un resultado de YouTube por una caída temporal del catálogo.
        if(!job.hasSource())return;
        const playable=trailerUrls(job.found).filter(u=>!job.failed.has(u) && !failedRecently(item,u) && supportedMedia(u));
        if (trailerUrls(job.found).length && !playable.length)return;
        job.found.mp4Trailers=playable;
        job.publish({ _trv: TR_VER, _trSources: 75, _trChecked: Date.now() });
        dbPut(key, job.found).catch(() => {});
      }
      trailerMemo.set(key, job.found);
      if (trailerMemo.size > 48) trailerMemo.delete(trailerMemo.keys().next().value);
    }).catch(() => {}).finally(() => {
      if (trailerJobs.get(key) === job) trailerJobs.delete(key);
    });
  }
  let choiceTimer;
  {
    job.failed = state.failed;
    const mode = trailerMode();
    state.allowInline = false;
    // Si todas las consultas terminan antes, finally libera el reproductor al instante.
    // Una búsqueda directa en curso tiene margen incluso con red móvil.
    const limited=/2g|3g/.test(navigator.connection?.effectiveType || '');
    const deadline=state.publicPending ? (limited?3200:2500) : (limited?2350:1750);
    if (mode !== 'direct') {
      choiceTimer = setTimeout(() => {
        if (!valid() || activeTrailer) return;
        state.allowInline = true;
        state.publicDeadline = true;
        mountTrailerSlot(item);
      }, mode==='tap' ? 170 : deadline);
    }
  }
  job.listeners.set(notify, valid);
  const task = state.lookup = job.promise.finally(() => {
    clearTimeout(choiceTimer);
    job.listeners.delete(notify);
    if (state.lookup===task)state.lookup=null;
    if (!valid()) return;
    if (state.failed.size && !state.retried && !directTrailers(item).length) {
      tmdbAutoTrailer(item, null, true);
    }
    notify();
  });
  if (Object.keys(job.found).length) {
    applyTrailers(item, job.found);
  }
}

// Guardamos solo rutas devueltas por TMDB y solo durante la edición.
// Las alternativas no se copian a la biblioteca ni a Supabase.
const editorPosters = new WeakMap();
const posterUrl = (path, size='w500') => 'https://image.tmdb.org/t/p/'+size+path;
function posterPaths(data) {
  const valid = path => typeof path==='string' && /^\/[\w-]+\.(?:jpe?g|png|webp)$/i.test(path);
  const rows = Array.isArray(data?.images?.posters) ? data.images.posters : [];
  const paths = new Set();
  const add = path => { if (valid(path)) paths.add(path); };
  for (const p of rows) if (p?.iso_639_1==='es') add(p.file_path);
  add(data?.poster_path);
  for (const p of rows) add(p?.file_path);
  return [...paths];
}

function setInitialPoster(item, data, sameItem) {
  const paths = posterPaths(data);
  editorPosters.set(item, {id:String(item.tmdbId), type:item.type, paths});
  if (!sameItem || !item.cover) item.cover = paths.length ? posterUrl(paths[0]) : '';
}

function paintEditorPoster() {
  const preview = $('#pv');
  preview.setAttribute('aria-label',ed.cover ? 'Opciones de portada' : 'Elegir portada de TMDB');
  preview.innerHTML = ed.cover ? `<img src="${E(ed.cover)}" alt="">` : '<span class="plus">+</span>';
}
function showPosterMenu(open) {
  $('#pm').style.display = open ? 'block' : 'none';
  $('#pv').setAttribute('aria-expanded',String(!!open));
}
function togglePosterMenu() {
  if (!ed.cover) return openPosterPicker();
  showPosterMenu($('#pm').style.display!=='block');
}
function viewPoster() {
  showPosterMenu(false);
  $('#vw').innerHTML = `<img src="${E(ed.cover)}" alt="${E(ed.title)}">`;
}
function clearPoster() {
  ed.cover = '';
  paintEditorPoster();
  showPosterMenu(false);
  $('#pv').focus({preventScroll:true});
}

async function openPosterPicker() {
  const reader=readingTitle();
  if (!reader) showPosterMenu(false);
  const item=ed, trigger=reader?$('#kd-poster'):$('#pv');
  if (!item || !trigger || tmdbSelection || $('#poster-picker') || (reader && !canChangeTitle())) return;
  if (legacyLinks.has(item)) {
    toast('Comprobando la ficha…');
    await legacyLinks.get(item);
  }
  if (ed!==item || tmdbSelection || !trigger.isConnected || $('#poster-picker') || (reader && !canChangeTitle())) return;
  const getTitle=()=>reader?item.title:$('#ft').value.trim();
  const title=getTitle(), id=item.tmdbId, key=catalogKey(item);
  if (reader && !key) return toast('Esta ficha aún no tiene identificador de TMDB.');
  if (!reader && TMDB_API && (!key || titlePending(item))) return requestMainSelection();
  clearTimeout(tmdbTimer);
  if (!reader) $('#tmdb-dd').style.display = 'none';
  trigger.focus({preventScroll:true});
  const dialog = document.createElement('dialog');
  dialog.id = 'poster-picker';
  dialog.setAttribute('aria-labelledby','poster-title');
  dialog.innerHTML = `<header>
    <div><h2 id="poster-title">Portadas</h2><p>${E(title || item.title)}${item.year?' · '+E(item.year):''}</p></div>
    <button class="x" type="button" aria-label="Cerrar portadas" autofocus>${shelfIcon('<path d="M6 6l12 12M6 18 18 6"/>',19)}</button>
  </header>
  <div class="poster-list">
    <div class="poster-grid"></div>
    <button type="button" class="poster-more" hidden>Ver más portadas</button>
    <p class="poster-status" role="status"></p>
    <button class="poster-retry" type="button" hidden>Reintentar</button>
  </div>`;
  $('#m').appendChild(dialog);
  dialog.querySelector('.x').onclick = () => {if(!savingEditor)dialog.close()};
  dialog.onclick = event => {
    if (event.target!==dialog || savingEditor) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) dialog.close();
  };
  dialog.onclose = () => {
    dialog.remove();
    if (trigger.isConnected && ed===item)trigger.focus({preventScroll:true});
  };
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.oncancel=e=>{if(savingEditor)e.preventDefault()};
  dialog.showModal();
  const grid = dialog.querySelector('.poster-grid');
  const message = dialog.querySelector('.poster-status');
  const retry = dialog.querySelector('.poster-retry');
  const more = dialog.querySelector('.poster-more');
  const current = () => dialog.isConnected && dialog.open && ed===item && trigger.isConnected &&
    !tmdbSelection && key===catalogKey(item) && title===getTitle();
  const status = (text,again=false) => {
    message.textContent = text;
    retry.hidden = !again;
  };
  function display(paths) {
    grid.replaceChildren();
    more.hidden = true;
    if (!paths.length) return status('TMDB no tiene portadas disponibles para este título.');
    const active = paths.find(p=>item.cover===posterUrl(p));
    const ordered = active ? [active,...paths.filter(p=>p!==active)] : paths;
    let offset = 0;
    status(active && paths.length===1 ? 'Esta es la única portada disponible en TMDB.' : '');
    function addPage() {
      const first = offset;
      const start = grid.childElementCount;
      const end = Math.min(ordered.length, first+24);
      more.hidden = end===ordered.length;
      while (offset<end) {
        const path = ordered[offset++];
        const selected = path===active;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'poster-choice';
        button.setAttribute('aria-label',selected ? 'Portada actual' : 'Elegir portada '+offset);
        button.setAttribute('aria-pressed',String(selected));
        const img = new Image();
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.onerror = () => {
          if (!current() || !button.isConnected) return;
          button.remove();
          if (!grid.childElementCount) status('No se pudieron cargar las imágenes.',true);
        };
        img.width=185;
        img.height=278;
        img.src = posterUrl(path,'w185');
        button.appendChild(img);
        button.onclick = () => {
          if (!current()) return;
          if (reader) return changeReadPoster(dialog,posterUrl(path));
          item.cover = posterUrl(path);
          paintEditorPoster();
          dialog.close();
        };
        grid.appendChild(button);
      }
      if (first) grid.children[start]?.focus({preventScroll:true});
    }
    more.onclick = addPage;
    addPage();
  }
  // Solo se puede consultar el ID fijado por la ficha. Aquí nunca se busca
  // por texto ni se cambia el título o el vínculo de la obra.
  async function load(fresh=false) {
    if (!TMDB_API) return status('No está disponible el catálogo de TMDB para elegir una portada.');
    if (!key || !current()) return;
    status('Buscando portadas…');
    const cached=editorPosters.get(item);
    const prior=cached?.type===item.type && cached.id===String(id) ? cached : null;
    if (prior?.complete && !fresh) return display(prior.paths);
    const data=await catalogueRequest(key+'?append_to_response=images',false,fresh);
    if (!current()) return;
    const valid=isCatalogDetail(data,tmdbKind(item),id) &&
      (Array.isArray(data.images?.posters) || !!data.poster_path);
    const paths=[...new Set([...(prior?.paths || []), ...(valid ? posterPaths(data) : [])])];
    if (!valid && !paths.length) {
      if (!navigator.onLine) return status('Sin conexión. Comprueba tu conexión a internet e inténtalo de nuevo.',true);
      if (Date.now()<watchRetryAt) return status('TMDB ha limitado las consultas. Vuelve a intentarlo en unos segundos.',true);
      return status('No se pudieron cargar las portadas de esta ficha.',true);
    }
    editorPosters.set(item,{type:item.type,id:String(id),paths,complete:paths.length>0 && !!valid});
    display(paths);
    if (!valid) status('No se pudieron consultar todas las portadas.',true);
  }
  retry.onclick=()=>load(true);
  load();
}

//Fin integración TMDB + Tráiler

document.currentScript.dataset.ready='1';
