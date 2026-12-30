// Reproducción, precarga y selección de fuentes de vídeo.
// Cada ficha conserva el estado de reproducción aparte de los datos que se sincronizan.
const trailerState = new WeakMap();
function trailerSession(item) {
  if (!trailerState.has(item)) trailerState.set(item, {
    lookup: null, retried: false, failed: new Set(), choice: '', muted: false
  });
  return trailerState.get(item);
}

// Avances del material promocional de cada película. Clave de cine + ID de TMDB.
const studioTrailers = {
  // https://www.barbie-themovie.com/toolkit/
  'm/346698': [
    'https://d2bu9v0mnky9ur.cloudfront.net/barbie/toolkit/barbie_trailer2.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/barbie/toolkit/barbie_trailer1.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/barbie/toolkit/barbie_trailer3.mp4',
  ],
  // https://www.beetlejuicemovie.com/toolkit/
  'm/917496': [
    'https://d2bu9v0mnky9ur.cloudfront.net/beetlejuicebeetlejuice/toolkit/BEETLEJUICE_BEETLEJUICE_Official_Trailer.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/beetlejuicebeetlejuice/toolkit/BEETLEJUICE_BEETLEJUICE_Official_Trailer_2.mp4',
  ],
  // https://www.f1themovie.com/toolkit/
  'm/911430': [
    'https://d2bu9v0mnky9ur.cloudfront.net/f1themovie/dom_trlr_3_no_gb_txtd_1080p_2398_f1_1080p_no_slate_MOV-rev-1.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/f1themovie/fml912_f1_dom_trlr_2_txtd_1920x1080_2398_20_st_prhq.mp4',
  ],
  // https://www.finaldestinationmovie.com/toolkit/
  'm/574475': [
    'https://d2bu9v0mnky9ur.cloudfront.net/finaldestinationbloodlines/toolkit/Final_Destination_Bloodlines_Official_Trailer.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/finaldestinationbloodlines/toolkit/Final_Destination_Bloodlines_Official_Teaser_Trailer.mp4',
  ],
  // https://www.godzillaxkongmovie.com/toolkit/
  'm/823464': [
    'https://d2bu9v0mnky9ur.cloudfront.net/godzillaxkongmovie/toolkit/dom_trlr_1a_online_no_gb_txtd_1080p_2398_gxktne_1080p.mp4',
  ],
  // https://www.lotrthewaroftherohirrim.com/toolkit/
  'm/839033': [
    'https://d2bu9v0mnky9ur.cloudfront.net/lotrthewaroftherohirrim/toolkit/LOTR_The_War_of_the_Rohirrim_Official_Trailer.mp4',
  ],
  // https://www.mortalkombatmovie.com/toolkit/
  'm/931285': [
    'https://d2bu9v0mnky9ur.cloudfront.net/mortalkombat2/toolkit/dom_trlr_2_txtd_1080p_2398_mortalkombat2_1080p_no_slate_MOV_rev_1.mp4',
  ],
  // https://www.onebattleafteranothermovie.com/toolkit/
  'm/1054867': [
    'https://d2bu9v0mnky9ur.cloudfront.net/onebattleafteranother/toolkit/official_Trailer2.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/onebattleafteranother/toolkit/Official_Trailer.mp4',
  ],
  // https://www.sinnersmovie.com/toolkit/
  'm/1233413': [
    'https://d2bu9v0mnky9ur.cloudfront.net/sinners/toolkit/trailer_2.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/sinners/toolkit/WRSR0168000D-DOM_TRLR_1_4K_UHD_159_UHD_no_slate-rev-1.mp4',
  ],
  // https://www.spacejam.com/toolkit/
  'm/379686': [
    'https://d2bu9v0mnky9ur.cloudfront.net/spacejam/toolkit/trailers/SJANL_Full-Wide_1080_Twitter.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/spacejam/toolkit/trailers/SJANL_Trailer-2_Twitter_Wide-1080p.mp4',
  ],
  // https://www.thebatman.com/toolkit/
  'm/414906': [
    'https://d2bu9v0mnky9ur.cloudfront.net/thebatman/toolkit/dom_trailer_1b_no_gb_txtd_1080p_2398_batman_1080p_no_slate_MOV-rev-1.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/thebatman/toolkit/TheBatman_Trailer2_Wide_Twitter-Instagram.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/thebatman/toolkit/TheBatman_BatAndCatTrailer.mp4',
  ],
  // https://www.whatisthematrix.com/toolkit/
  'm/624860': [
    'https://d2bu9v0mnky9ur.cloudfront.net/matrix/toolkit/TheMatrix_Facebook_Twitter_Wide_Full.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/matrix/toolkit/TheMatrix_Facebook-Wide_Full.mp4',
  ],
  // https://www.supermanmovie.com/toolkit/
  'm/1061474': [
    'https://d2bu9v0mnky9ur.cloudfront.net/superman/toolkit/dom_trlr_6a_no_gb_txtd_1080p_2398_superman_1080p_no_slate_MOV-rev-1.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/superman/toolkit/dom_online_trlr_2_no_gb_txtd_1080p_2398_superman_1080p_no_slate_MOV-rev-1.mp4',
  ],
  // https://www.dunemovie.com/toolkit/
  'm/1170608': [
    'https://d2bu9v0mnky9ur.cloudfront.net/dune3/toolkit/dne945_dune_3_dom_trlr_5_online_no_gb_1080.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/dune3/dom_trlr_1_no_gb_txtd_1080p_2398_dune3_1080p_no_slate_MOV-rev-1.mp4',
  ],
};

// Algunas distribuidoras ofrecen el propio vídeo en el campo «trailer» de
// su ficha pública. Leer solo datos estructurados y nunca ejecutar su HTML.
const studioDomains=[
  'warnerbros.com','warnerbros.es','universalpictures.com','universalpictures.es',
  'focusfeatures.com','sonypictures.com','sonypictures.es','sonyclassics.com',
  'paramountpictures.com','paramountpictures.es','paramount.com','lionsgate.com',
  'amazonmgmstudios.com','mgm.com','20thcenturystudios.com','20thcenturystudios.es',
  'searchlightpictures.com','disney.com','disney.es','pixar.com','marvel.com',
  'dreamworks.com','illumination.com','a24films.com','neonrated.com','hbo.com',
  'diamondfilms.es','filmax.com','deaplaneta.com','acontracorrientefilms.com'
];
function studioURL(value, asset=false) {
  try {
    const u=new URL(value);
    if(u.protocol!=='https:' || u.username || u.password || u.port || u.pathname==='/')return;
    const host=u.hostname.replace(/^www\./,'');
    if(studioDomains.includes(host) ||
        ['movies.disney.com','movies.disney.es','press.amazonmgmstudios.com'].includes(host) ||
        (asset && ['d2bu9v0mnky9ur.cloudfront.net','video.disney.com','media.disney.com',
          'assets.sonypictures.com','assets.universalpictures.com'].includes(host))) {
      if(!asset)u.search=u.hash='';
      return u.href;
    }
  } catch {}
}

function studioClips(html,item,page) {
  const names=[item.title,item.trOriginalTitle].filter(Boolean).map(movieTitleKey);
  const kind=item.type==='s'?'TVSeries':'Movie', year=parseInt(item.year,10);
  if(!year || !names.length)return [];
  const found=new Set();
  const array=value=>Array.isArray(value)?value:[value];
  const hasType=(obj,name)=>array(obj?.['@type']).some(t=>t===name || t==='https://schema.org/'+name);
  for (const script of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    try {
      const blocks=array(JSON.parse(script[1]));
      const nodes=blocks.flatMap(o=>o?.['@graph'] || o);
      const byId=new Map(nodes.filter(n=>n?.['@id']).map(n=>[n['@id'],n]));
      for(const row of nodes) {
        if(!hasType(row,kind) || !names.includes(movieTitleKey(row.name)) ||
            parseInt(row.datePublished || row.startDate,10)!==year)continue;
        for(const ref of array(row.trailer)) {
          const video=byId.get(ref?.['@id']) || ref;
          if(!hasType(video,'VideoObject') || !video.contentUrl || subtitledVersion(video.name))continue;
          const url=studioURL(new URL(video.contentUrl,page),true);
          if(url && playableTrailer(url))found.add(url);
        }
      }
    } catch {}
  }
  return [...found].slice(0,3);
}

async function studioLookup(item,homepage,job) {
  const url=studioURL(homepage);
  if(!url || job.outdated() || job.hasSource() || navigator.connection?.saveData)return;
  // Una única ficha oficial por obra, con límite de tiempo y de tamaño.
  if(job.studio)return job.studio;
  job.studio=(async()=>{
    const control=new AbortController();
    const timer=setTimeout(()=>control.abort(),1300);
    try {
      const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',
        redirect:'error',signal:control.signal});
      const limit=650000;
      if(!response.ok || !response.headers.get('content-type')?.includes('text/html') ||
          Number(response.headers.get('content-length'))>limit || !response.body?.getReader)return;
      const reader=response.body.getReader(),decoder=new TextDecoder();
      let size=0,html='';
      while(!job.outdated() && !job.hasSource()){
        const {done,value}=await reader.read();
        if(done){
          const urls=studioClips(html+decoder.decode(),item,url)
            .filter(u=>!job.failed.has(u) && !failedRecently(item,u));
          if(urls.length && !job.outdated() && !job.hasSource())job.publish({mp4Trailers:urls});
          return;
        }
        if((size+=value.byteLength)>limit)return;
        html+=decoder.decode(value,{stream:true});
      }
    } catch {} finally {clearTimeout(timer);control.abort();}
  })();
  return job.studio;
}


function trailerUrls(item) {
  const urls = [...(Array.isArray(item.mp4Trailers) ? item.mp4Trailers : []), item.mp4Trailer];
  return [...new Set(urls.filter(u => typeof u === 'string' && /^https?:\/\//i.test(u))
    .map(u => u.replace(/^http:/i, 'https:')).filter(u => {
      try {
        const url = new URL(u);
        return !url.username && !url.password &&
          !/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be|vimeo\.com)\.?$/i.test(url.hostname);
      } catch { return false; }
    }))];
}

// Solo referencias de catálogo. Los archivos de vídeo se reproducen desde su origen.
const mediaProbe=document.createElement('video');
function supportedMedia(url) {
  const path=url.split(/[?#]/,1)[0];
  if (/\.m3u8$/i.test(path))return !!(mediaProbe.canPlayType('application/vnd.apple.mpegurl') ||
    mediaProbe.canPlayType('application/x-mpegURL'));
  if (/\.webm$/i.test(path))return !!mediaProbe.canPlayType('video/webm');
  return true;
}
function playableTrailer(url) {
  return /\.(?:mp4|mov|m4v|webm|m3u8)$/i.test(new URL(url).pathname) && supportedMedia(url);
}
const badSources=new Map(), checkedSources=new Map();
let visibleMovies=[];
function failedRecently(item,url) {
  if (!badSources.size)return false;
  const key=trailerKey(item)+'\n'+url;
  if (badSources.get(key)>Date.now())return true;
  badSources.delete(key);
  return false;
}
function forgetBadSource(item,url) {
  const key=trailerKey(item);
  if (navigator.onLine!==false) {
    if (badSources.size>=48)badSources.delete(badSources.keys().next().value);
    badSources.set(key+'\n'+url,Date.now()+90000);
  }
  trailerMemo.delete(key);
  checkedSources.delete(key);
  dbDel(key).catch(()=>{});
  if (catalogKey(item))dbDel(previousTrailerKey(item)).catch(()=>{});
}
function keepDirectReference(item,source) {
  const urls=trailerUrls(source).filter(u=>!failedRecently(item,u) && supportedMedia(u));
  if (!urls.length || !catalogKey(item))return;
  const key=trailerKey(item);
  const links=Object.fromEntries(urls.filter(u=>appleStorePage(source.trStoreLinks?.[u])).map(u=>[u,source.trStoreLinks[u]]));
  const copy={mp4Trailers:urls,trStoreLinks:links,tmdbId:item.tmdbId,
    _trv:TR_VER,_trSources:75,_trChecked:Date.now()};
  const old=trailerMemo.get(key);
  if (freshTrailers(old) && old.mp4Trailers?.[0]===urls[0] && old.mp4Trailers.length>=urls.length)return;
  if (trailerMemo.size>=72)trailerMemo.delete(trailerMemo.keys().next().value);
  trailerMemo.set(key,copy);
  dbPut(key,copy).catch(()=>{});
}
function availableTrailer(item) {
  const cached=trailerMemo.get(trailerKey(item));
  if (freshTrailers(cached) && trailerUrls(cached).some(u=>!failedRecently(item,u) && supportedMedia(u)))return cached;
  return readyMovieSources(item,trailerSession(item).failed);
}

// Leer de una vez las referencias positivas de las fichas visibles, sin cargar diez vídeos.
async function warmReferences(items,owner) {
  const keys=items.map(trailerKey).filter(key=>!trailerMemo.has(key) && !(checkedSources.get(key)>Date.now()));
  if (!keys.length)return;
  try {
    const db=await dbp;
    const store=db.transaction('kv').objectStore('kv');
    await Promise.all(keys.map(key=>new Promise(resolve=>{
      const r=store.get(key);
      r.onerror=()=>resolve();
      r.onsuccess=()=>{
        if (curUser?.id===owner) {
          if (checkedSources.size>120)checkedSources.delete(checkedSources.keys().next().value);
          checkedSources.set(key,Date.now()+60000);
          if (!trailerMemo.has(key) && freshTrailers(r.result) && trailerUrls(r.result).length) {
            if (trailerMemo.size>=72)trailerMemo.delete(trailerMemo.keys().next().value);
            trailerMemo.set(key,r.result);
          }
        }
        resolve();
      };
    })));
  } catch {}
}

function directTrailers(item) {
  let id = item.tmdbId;
  // Las fichas anteriores a la integración de TMDB a veces solo tienen título y año.
  if (!id && item.type === 'm' && String(item.year) === '2026' &&
      /^dune (?:parte tres|part three|(?:parte? )?3)$/.test(normalizeTrailerTitle(item.title))) id = 1170608;
  // Una distribuidora puede facilitar un archivo para una ficha concreta.
  // Se configura por tipo e ID de TMDB para no confundir títulos homónimos.
  const key = (item.type === 's' ? 'tv/' : 'movie/') + id;
  const source = /^\d+$/.test(id) ? window.KINO_TRAILERS?.[key] : null;
  const custom = trailerUrls({mp4Trailers: Array.isArray(source) ? source : [source]})
    .filter(playableTrailer);
  const studio = [...(studioTrailers[item.type + '/' + id] || [])];
  // En conexiones limitadas, prioriza el avance de menor tasa de bits.
  if (studio.length > 1 && (navigator.connection?.saveData || /[23]g/.test(navigator.connection?.effectiveType || ''))) {
    if ([1170608,1061474,574475].includes(Number(id))) studio.reverse();
    if (Number(id) === 346698) studio.unshift(studio.pop());
  }
  const failed = trailerSession(item).failed;
  return [...new Set([...custom, ...studio, ...trailerUrls(item)])].filter(url => !failed.has(url) && !failedRecently(item,url) && supportedMedia(url));
}

function trailerVideo(url, preload) {
  const vid = document.createElement('video');
  vid.playsInline = vid.loop = true;
  vid.defaultMuted = vid.muted = true;
  vid.setAttribute('playsinline','');
  vid.textTracks?.addEventListener('addtrack', () => disableNativeCaptions(vid));
  vid.textTracks?.addEventListener('change', () => disableNativeCaptions(vid));
  vid.setAttribute('webkit-playsinline', '');
  vid.setAttribute('disablepictureinpicture', '');
  vid.setAttribute('disableremoteplayback', '');
  vid.preload = preload;
  vid.controls=false;
  vid.src = url;
  return vid;
}

function discardVideo(vid) {
  if (!vid) return;
  vid.onloadedmetadata = vid.onresize = vid.onerror = vid.onloadeddata = vid.onplaying = vid.onclick = vid.onkeydown = null;
  vid.ontouchstart = vid.ontouchend = null;
  vid.pause();
  vid.remove();
  vid.removeAttribute('src');
  vid.load();
}

function stopTrailer() {
  const run = activeTrailer;
  activeTrailer = null;
  if (run) {
    clearTimeout(run.timer);
    delete run.host.dataset.ready;
    discardVideo(run.vid);
    trailerControl(null);
  }
  refreshAppleLink();
}

function parkTrailerHost() {
  stopInlineTrailer();
  stopTrailer();
  $('#trw-host')?.remove();
}

// Intenta aprovechar el gesto de abrir la ficha. Solo se silencia si el navegador
// rechaza el inicio con audio o si el usuario ha elegido silenciar este avance.
function trailerControl(mode, click) {
  const button = $('#tr-sound');
  if (!button) return;
  button.hidden = !mode;
  button.onclick = click || null;
  if (!mode) return;
  const label = mode === 'play' ? 'Reproducir el tráiler' : mode === 'off' ? 'Activar sonido' : 'Silenciar';
  button.title = label;
  button.setAttribute('aria-label',label);
  const icon = mode === 'play' ? '<path fill="currentColor" d="M7 4.5 19 12 7 19.5Z"/>' :
    '<path d="M11 4.5 6 9H3v6h3l5 4.5Z"/>' +
    (mode === 'off' ? '<path d="m16 9 6 6m0-6-6 6"/>' :
    '<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>');
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">' + icon + '</svg>';
}

function trailerRatio(cvr,width,height) {
  if (!cvr) return;
  const ratio = Number(width)/Number(height);
  if (!Number.isFinite(ratio) || ratio < 0.4 || ratio > 4) {
    cvr.style.removeProperty('--tr-ratio');
    cvr.closest('.kd-hero')?.style.removeProperty('--hero-ratio');
    return;
  }
  cvr.style.setProperty('--tr-ratio',String(ratio));
  cvr.closest('.kd-hero')?.style.setProperty('--hero-ratio',String(ratio));
}

function disableNativeCaptions(vid) {
  for (const track of Array.from(vid.textTracks || [])) {
    if ((track.kind === 'captions' || track.kind === 'subtitles') && track.mode !== 'disabled') track.mode = 'disabled';
  }
}

function syncNativeControl(run, blocked = run.blocked || false) {
  if (run !== activeTrailer) return;
  const {vid,state} = run;
  run.blocked=blocked;
  // En ahorro de batería el navegador puede aplazar incluso los metadatos
  // hasta que se pulse reproducir. No tratar esa pausa como un enlace roto.
  if (blocked)clearTimeout(run.timer);
  trailerControl(blocked ? 'play' : vid.muted ? 'off' : 'on', () => {
    if (run !== activeTrailer) return;
    if (blocked) {
      state.muted = vid.muted = false;
      startTrailerPlayback(run);
    } else vid.click();
  });
}

function startTrailerPlayback(run) {
  if (run !== activeTrailer) return;
  const {vid,state} = run;
  const attempt = run.attempt = (run.attempt || 0) + 1;
  if (vid.readyState<2 && run.blocked)run.watchStart?.();
  syncNativeControl(run,false);
  vid.play().then(() => syncNativeControl(run)).catch(err => {
    if (run !== activeTrailer || run.attempt !== attempt || err.name === 'AbortError') return;
    if (err.name === 'NotSupportedError') return trailerFailed(run);
    if (!vid.muted) {
      state.muted = vid.muted = true;
      return startTrailerPlayback(run);
    }
    syncNativeControl(run,true);
  });
}


function trailerFailed(run) {
  if (run !== activeTrailer || ed !== run.item) return;
  run.state.failed.add(run.key);
  forgetBadSource(run.item,run.key);
  run.state.choice = '';
  stopTrailer();
  if (!directTrailers(ed).length && !run.state.retried && !run.state.lookup) {
    tmdbAutoTrailer(ed, null, true);
  }
  // El fallo de un enlace no invalida otros orígenes que se estén consultando.
  if (!run.state.lookup && !directTrailers(ed).length) run.state.allowInline=true;
  mountTrailerSlot(ed);
}

function bindTrailer(run) {
  const { vid, state, item } = run;
  const cycle = step => {
    const list = directTrailers(item);
    if (list.length < 2 || run !== activeTrailer) return;
    state.choice = list[(list.indexOf(run.key) + step + list.length) % list.length];
    mountTrailerSlot(item);
  };
  vid.tabIndex = 0;
  vid.setAttribute('aria-label', 'Tráiler de ' + item.title +
    '. Toca para cambiar el sonido. Espacio para pausar o continuar. Flechas para cambiar de tráiler.');
  vid.onclick = () => {
    if (run !== activeTrailer) return;
    state.muted = vid.muted = vid.paused ? false : !vid.muted;
    syncNativeControl(run);
    if (vid.paused) startTrailerPlayback(run);
  };
  vid.onkeydown = e => {
    if (![' ', 'Enter', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Enter') vid.click();
    else if (e.key === ' ') vid.paused ? startTrailerPlayback(run) : vid.pause();
    else cycle(e.key === 'ArrowRight' ? 1 : -1);
  };
  let touch;
  vid.ontouchstart = e => { touch = e.touches.length === 1 ? e.touches[0] : null; };
  vid.ontouchend = e => {
    if (!touch || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 2) cycle(dx < 0 ? 1 : -1);
  };
  const ready = () => {
    if (run !== activeTrailer) return;
    clearTimeout(run.timer);
    run.host.dataset.ready = '1';
    refreshAppleLink();
  };
  const adapt = () => {
    if (run !== activeTrailer) return;
    disableNativeCaptions(vid);
    trailerRatio($('#m .cvr'),vid.videoWidth,vid.videoHeight);
  };
  vid.onloadedmetadata = vid.onresize = adapt;
  if (vid.readyState >= 1) adapt();
  vid.onloadeddata = ready;
  vid.onplaying = () => {
    ready();
    syncNativeControl(run,false);
  };
  vid.onerror = () => { if (vid.error) trailerFailed(run); };
  vid.muted = state.muted;
  if (vid.readyState >= 2) ready();
  else {
    // Si ni siquiera llegan los metadatos, probar otra fuente. Dar tiempo
    // al búfer cuando sí hay progreso, sobre todo con ahorro de datos.
    const limited=navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '');
    const check=()=>{
      if(run!==activeTrailer)return;
      if(vid.readyState>=2)return ready();
      const elapsed=performance.now()-start;
      const next=directTrailers(item).length>1 || inlineChoices(item).some(c=>!c.clip);
      if((next && !vid.readyState) || elapsed>=8500)return trailerFailed(run);
      run.timer=setTimeout(check,Math.max(300,9000-elapsed));
    };
    let start;
    run.watchStart=()=>{
      clearTimeout(run.timer);
      start=performance.now();
      run.timer=setTimeout(check,limited?7000:3600);
    };
    run.watchStart();
  }
  startTrailerPlayback(run);
}

// Solo se prepara un elemento. El mismo vídeo pasa de la tarjeta a la ficha.
let warmTrailer = null, warmIntent, warmIdle;
function clearTrailerWarmup() {
  clearTimeout(warmIdle);
  clearTimeout(warmIntent);
  if (warmTrailer) {
    clearTimeout(warmTrailer.timer);
    discardVideo(warmTrailer.vid);
    warmTrailer = null;
  }
}

function allowWarmup() {
  if (typeof isDemo!=='undefined' && isDemo)return false;
  return !ed && curUser && ownTab() && !document.hidden && !$('#kx') && navigator.onLine &&
    !navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType || '');
}

// En móvil, distinguir un toque de un desplazamiento. El click sigue
// abriendo la ficha aunque la preparación no haya terminado.
function touchTrailer(event,id) {
  if(event.pointerType!=='touch')return prewarmTrailer(id);
  if(!event.isPrimary || !allowWarmup())return;
  clearTimeout(warmIntent);
  const x=D.find(row=>row.id==id);
  if(x && (directTrailers(x).length || availableTrailer(x))) {
    prewarmTrailer(id,true,true);
    return;
  }
  warmIntent=setTimeout(()=>prewarmTrailer(id,true,true),45);
}

function prewarmTrailer(id,intent=true,touch=false) {
  if (!allowWarmup())return;
  clearTimeout(warmIntent);
  clearTimeout(warmIdle);
  const item=D.find(x=>x.id==id);
  if (!item?.title)return;
  const key=trailerKey(item);
  if (warmTrailer?.key!==key) {
    clearTrailerWarmup();
    warmTrailer={key,intent,item:{...item}};
    warmTrailer.timer=setTimeout(clearTrailerWarmup,20000);
  }
  const warm=warmTrailer;
  warm.intent ||= intent;
  if (warm.vid && !warm.vid.error) {
    if (intent)warm.vid.preload='auto';
    return;
  }
  const prepare=()=>{
    if (warm!==warmTrailer || !allowWarmup())return;
    if (warm.vid?.error) {
      if(navigator.onLine && warm.vid.error.code===4)forgetBadSource(warm.item,warm.vid.src);
      discardVideo(warm.vid);
      warm.vid=null;
    }
    if (warm.vid)return;
    const source=availableTrailer(item);
    if(source)applyTrailers(warm.item,source);
    const url=directTrailers(warm.item)[0];
    if(!url)return;
    warm.vid=trailerVideo(url,warm.intent?'auto':'metadata');
    warm.vid.onloadeddata=()=>{if(warm.vid)warm.vid.preload='metadata';};
  };
  prepare();
  if (warm.vid || !intent)return;
  // Evitar incluso la conexión al reproductor externo antes de agotar los directos.
  if (warm.pending)return;
  warm.pending=true;
  warmReferences([item],curUser.id).then(prepare);
  if (item.type!=='m')return;
  // Si el dedo sigue sobre la tarjeta, consultar solo sus IDs. El trabajo
  // en primer plano reutiliza la misma promesa aunque se abra antes la ficha.
  (movieStoreIds(item).length ? Promise.resolve() : readMovieIndex()).then(async()=>{
    if (warm!==warmTrailer || !allowWarmup() || warm.vid || !movieStoreIds(item).length)return;
    await lookupMovieRows([item],recentMovie(item)?.market || 'es',true);
    prepare();
  }).catch(()=>{});
}


function leaveTrailer() {
  clearTimeout(warmIntent);
  if (!warmTrailer) return;
  warmTrailer.intent = false;
  if (warmTrailer.vid) warmTrailer.vid.preload = 'metadata';
}

function hoverTrailer(id) {
  clearTimeout(warmIdle);
  clearTimeout(warmIntent);
  warmIntent = setTimeout(() => prewarmTrailer(id), 130);
}

function scheduleTrailerWarmup() {
  clearTimeout(warmIdle);
  if (!allowWarmup()) return;
  warmIdle = setTimeout(() => {
    if (!allowWarmup() || warmTrailer?.intent) return;
    // Preparar referencias de hasta diez películas visibles, pero solo un reproductor.
    const visible = [];
    for (const card of document.querySelectorAll('#v [data-tr-id]')) {
      const box = card.getBoundingClientRect();
      if (box.top >= innerHeight || visible.length >= 10) break;
      if (box.bottom > 40 && box.width) visible.push(card.dataset.trId);
    }
    if (!visible.length) return;
    prewarmTrailer(visible[0],false);
    prepareMovieLinks(visible.map(id=>D.find(x=>x.id==id)).filter(Boolean)).catch(()=>{});
  }, 190);
}

window.addEventListener('scroll', scheduleTrailerWarmup, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearTrailerWarmup();
  else scheduleTrailerWarmup();
});


// Las búsquedas de Apple se hacen a demanda y se comparten entre fichas repetidas.
const appleRequests = new Map(), appleTimes = [];
function appleCount() {
  const cutoff=Date.now()-60000;
  while(appleTimes.length && appleTimes[0]<=cutoff)appleTimes.shift();
  return appleTimes.length;
}
function appleSearch(url, background = false) {
  const now = Date.now();
  for (const [key, request] of appleRequests) {
    if (now - request.at >= 300000) appleRequests.delete(key);
  }
  if (appleRequests.has(url)) return appleRequests.get(url).promise;
  if (appleCount() >= (background ? 6 : 20)) return Promise.resolve(null);
  appleTimes.push(now);
  const promise = new Promise(resolve => {
    const cb = '_itcb_' + now + '_' + Math.random().toString(36).slice(2, 9);
    const script = document.createElement('script');
    const timer = setTimeout(() => finish(null, true), 3800);
    function finish(data, timedOut = false) {
      clearTimeout(timer);
      script.remove();
      if (timedOut) {
        // Un script retirado aún puede ejecutarse si ya estaba en tránsito.
        window[cb] = () => {};
        setTimeout(() => { delete window[cb]; }, 60000);
      } else delete window[cb];
      resolve(data);
    }
    window[cb] = finish;
    script.onerror = () => finish(null);
    script.referrerPolicy='no-referrer';
    script.src = url + '&callback=' + cb;
    document.head.appendChild(script);
  });
  appleRequests.set(url, { promise, at: now });
  promise.then(data => { if (!data) appleRequests.delete(url); });
  return promise;
}

// Cine. El índice local solo contiene identificadores públicos de Wikidata
// (P4947 → P6398). Las direcciones de vídeo proceden siempre del proveedor.
let movieIndex, movieIndexTask;
const movieRows = new Map(), movieCharts = new Map();
const movieMarkets = ['es','us','mx','gb','ca','au'];
const appleGenre = {
  'accion':4401,'aventura':4401,'animacion':4410,'anime':4402,'comedia':4404,'documental':4405,
  'drama':4406,'familia':4410,'terror':4408,'romance':4412,
  'ciencia ficcion':4413,'fantasia':4413,'suspense':4416,
  'musica':4411,'western':4418,'pelicula de tv':4421, 'intriga':4416
};

function readMovieIndex() {
  if (!movieIndexTask) {
    movieIndexTask = trailerJson('kino-trailers.json?v=75', {}, 3500).then(index => {
      movieIndex = index || {};
      if (!index) setTimeout(() => { movieIndexTask = null; }, 60000);
    });
  }
  return movieIndexTask;
}

// Referencias más recientes que el índice local. Permiten consultar el catálogo
// con su identificador de tienda sin esperar la descarga del índice completo.
// https://tv.apple.com/us/movie/i-play-rocky/umc.cmc.1dh4ec9fzf2c4eny88xwhq29i?playableId=tvs.sbd.9001%3A6828031084
const recentStoreMovies={
  1286656:{id:6828031084,market:'us',original:'I Play Rocky'}
};
const recentMovie=item=>item.type==='m' && validTmdbId(item.tmdbId) ? recentStoreMovies[item.tmdbId] : null;

function movieStoreIds(item) {
  if(item.type!=='m')return [];
  const keys=movieIndex?.[item.tmdbId];
  const ids=Array.isArray(keys)?keys.filter(id=>Number.isSafeInteger(id) && id>0):[];
  const known=recentMovie(item);
  return known ? [...new Set([known.id,...ids])] : ids;
}

// Compartir la misma consulta entre portadas. No se descargan sus vídeos.
async function lookupMovieRows(items, country, background) {
  const keys = new Set(), waiting = new Set(), missing = [];
  const focus = background ? null : new Set(movieStoreIds(items[0]));
  const now = Date.now();
  for (const [k,v] of movieRows) if (now >= v.until) movieRows.delete(k);
  for (const item of items) {
    for (const id of movieStoreIds(item)) {
      if (keys.has(id)) continue;
      keys.add(id);
      const old = movieRows.get(country + id);
      if (old) {
        if(!focus || focus.has(id))waiting.add(old.promise);
      }
      else if (missing.length < 80) missing.push(id);
    }
  }
  if (missing.length && (!focus || missing.some(id=>focus.has(id)))) {
    const url = 'https://itunes.apple.com/lookup?id=' + missing.join(',') + '&country=' + country + '&limit=100';
    const promise = appleSearch(url, background).then(data => {
      const results = new Map();
      for (const row of data?.results || []) {
        if (row.kind === 'feature-movie') results.set(Number(row.trackId),row);
      }
      for (const id of missing) {
        const key = country + id;
        const entry = movieRows.get(key);
        if (entry?.promise !== promise) continue;
        if (!data) movieRows.delete(key);
        else entry.row = results.get(id);
      }
    });
    for (const id of missing) movieRows.set(country + id, {promise, until:now+300000});
    waiting.add(promise);
  }
  await Promise.all(waiting);
}

function movieTitleKey(title) {
  return normalizeTrailerTitle(String(title || '').replace(/\s*\((?:19\d\d|20\d\d|doblada|dubbed)\)\s*$/i,''));
}

function applePreview(url) {
  try {
    const u=new URL(url);
    return u.protocol==='https:' && !u.username && !u.password && !u.port &&
      /(^|\.)(apple\.com|mzstatic\.com)$/i.test(u.hostname) && playableTrailer(url);
  } catch {return false;}
}
function appleMovieSource(row, item, exact) {
  if (!row || subtitledVersion(row.trackName)) return;
  const recent=recentMovie(item);
  if (recent && Number(row.trackId)===recent.id && ![item.title,item.trOriginalTitle,recent.original]
      .filter(Boolean).map(movieTitleKey).includes(movieTitleKey(row.trackName)))return;
  const url = String(row.previewUrl||'').replace(/^http:/i,'https:'), link = row.trackViewUrl;
  if (!applePreview(url) || (!exact && !appleStorePage(link)))return;
  const date = parseInt(row.releaseDate,10), year = parseInt(item.year,10);
  if (!exact && (!date || date !== year)) return;
  if (date && year && (date < year - 1 || date > year + 2))return;
  return {url,link:appleStorePage(link)?link:undefined};
}

// Los estrenos pueden llegar a las listas de Apple antes de figurar en Wikidata.
// Una lista es común a toda la sesión. No incluye datos del usuario en la petición.
async function loadMovieChart(country, genre = '') {
  const key = country + genre;
  const old = movieCharts.get(key);
  if (old && old.until > Date.now()) return old.promise;
  if (genre && (movieCharts.size >= 8 || navigator.connection?.saveData)) return;
  const chart = {until:Date.now()+1800000, rows:new Map()};
  movieCharts.set(key,chart);
  const url = 'https://itunes.apple.com/' + country + '/rss/topmovies/limit=100/' +
    (genre ? 'genre=' + genre + '/' : '') + 'json';
  chart.promise = trailerJson(url,{},3800).then(data => {
    if (!Array.isArray(data?.feed?.entry)) { chart.until = Date.now()+60000; return; }
    for (const entry of data.feed.entry) {
      const links = Array.isArray(entry.link) ? entry.link : [];
      const clip = links.find(l => l.attributes?.rel === 'enclosure' &&
        l.attributes['im:assetType'] === 'preview' && /^video\//.test(l.attributes.type));
      const title = entry['im:name']?.label, date = entry['im:releaseDate']?.label;
      const duration = Number(clip?.['im:duration']?.label);
      if (!title || !date || !clip || !(duration >= 10000 && duration <= 360000)) continue;
      const key = movieTitleKey(title) + '/' + date.slice(0,4);
      // Descartar homónimos del mismo año.
      chart.rows.set(key,chart.rows.has(key) ? null : {
        trackName:title, releaseDate:date, previewUrl:clip.attributes.href,
        trackViewUrl:links.find(l => l.attributes?.rel === 'alternate')?.attributes.href
      });
    }
  });
  return chart.promise;
}

function movieCategory(item) {
  return appleGenre[normalizeTrailerTitle(String(item.genre || '').split(',')[0])];
}

function readyMovieSources(item, failed) {
  if (item.type !== 'm') return;
  const ids = movieStoreIds(item), sources = new Map();
  const names = [item.title,item.trOriginalTitle].filter(Boolean).map(movieTitleKey);
  const add = (row, exact) => {
    const hit = appleMovieSource(row,item,exact);
    if (hit && !failed?.has(hit.url) && !failedRecently(item,hit.url) && !sources.has(hit.url)) sources.set(hit.url,hit.link);
  };
  for (const country of movieMarkets) {
    for (const id of ids) {
      const found = movieRows.get(country + id);
      if (found && found.until > Date.now()) add(found.row,true);
    }
    for (const key of [country, country + movieCategory(item)]) {
      const chart = movieCharts.get(key);
      if (!chart || chart.until <= Date.now()) continue;
      for (const name of names) add(chart.rows.get(name+'/'+item.year),false);
    }
  }
  if (!sources.size) return;
  return {mp4Trailers:[...sources.keys()],trStoreLinks:Object.fromEntries(sources)};
}

// En Explorar se preparan solo identificadores de las primeras portadas.
// Nada de vídeo, títulos escritos ni iframes al desplazarse o teclear.
function prepareDiscoveryLinks(list,valid) {
  const owner=curUser?.id;
  const canLoad=()=>valid() && curUser?.id===owner && !document.hidden && navigator.onLine &&
    !navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType||'');
  if(!canLoad())return;
  setTimeout(()=>{
    if(canLoad())prepareMovieLinks(list.slice(0,6),canLoad).catch(()=>{});
  },260);
}

async function prepareMovieLinks(items,discovery=null) {
  const owner=curUser?.id;
  visibleMovies=items.filter(item=>item.type==='m' && catalogKey(item) && !directTrailers(item).length);
  const remaining=items.filter(x=>catalogKey(x) && !directTrailers(x).length && !availableTrailer(x));
  if(!remaining.length)return;
  const visible=discovery || (()=>curUser?.id===owner && allowWarmup() && items.some(x=>x.id==warmTrailer?.item.id));
  const refresh=()=>{
    if(discovery || !visible())return;
    const current=warmTrailer;
    if(current && !current.vid && availableTrailer(current.item))prewarmTrailer(current.item.id,current.intent);
  };
  const cached=warmReferences(remaining,owner).then(refresh);
  const movies=remaining.filter(x=>x.type==='m');
  if(!movies.length)return;
  await Promise.all([cached,movies.every(x=>movieStoreIds(x).length)?null:readMovieIndex()]);
  if(!visible())return;
  const linked=movies.filter(x=>movieStoreIds(x).length && !availableTrailer(x));
  if(!linked.length)return;
  for (const country of (linked.some(recentMovie)?['us','es']:['es','us'])) {
    if (!visible())return;
    const missing=linked.filter(x=>!availableTrailer(x));
    if (!missing.length)return;
    await lookupMovieRows(missing,country,true);
    if(curUser?.id!==owner)return;
    for(const movie of missing){
      const hit=readyMovieSources(movie);
      if(hit)keepDirectReference(movie,hit);
    }
    refresh();
  }
}


async function fastMovieTrailer(item, job) {
  if (!item.tmdbId) {
    const film = await matchTmdbTitle(item);
    if (job.outdated()) return false;
    if (film?.id) {
      item.tmdbId = film.id;
      item.trOriginalTitle ||= film.original_title;
      job.publish({tmdbId:film.id});
      const studio=directTrailers(item).filter(url=>!job.failed.has(url));
      if(studio.length) {
        job.publish({mp4Trailers:studio});
        return true;
      }
    }
  }
  const recent=recentMovie(item);
  if(recent)item.trOriginalTitle ||= recent.original;
  if(!movieStoreIds(item).length)await readMovieIndex();
  if (job.outdated()) return false;
  // Las consultas de identificación exacta se comparten con las demás
  // portadas visibles de esa misma biblioteca. Solo se carga el vídeo abierto.
  const check=()=>{
    if (job.outdated() || job.hasSource())return true;
    const hit=readyMovieSources(item,job.failed);
    if(!hit)return false;
    job.publish(hit);
    return true;
  };
  if(check())return true;
  const linked=movieStoreIds(item).length>0;
  const group=[item];
  if (linked && visibleMovies.some(x=>x.tmdbId==item.tmdbId)) {
    for(const other of visibleMovies) {
      if(other.tmdbId!=item.tmdbId && !availableTrailer(other))group.push(other);
    }
  }
  const byMarket=async country=>{
    if (linked) {
      await lookupMovieRows(group,country,false);
      check();
      return;
    }
    if (!item.year || check() || navigator.connection?.saveData)return;
    await loadMovieChart(country);
    if(check())return;
    const genre=movieCategory(item);
    if (genre && movieCharts.get(country)?.rows.size) {await loadMovieChart(country,genre);check();}
  };
  // Lanzar la segunda tienda si la primera sigue pendiente. No solicitar
  // otros cuatro mercados ni búsquedas de texto mientras responde el par principal.
  const firstCountry=recent?.market || 'es';
  const first=byMarket(firstCountry);
  await Promise.race([first,waitForTrailer(145)]);
  if(check())return true;
  const second=byMarket(firstCountry==='es'?'us':'es');
  const primary=job.primary=Promise.allSettled([first,second]);
  await Promise.race([primary,waitForTrailer(1320)]);
  if(check())return true;
  if (linked && !recent && !navigator.connection?.saveData) {
    for(const country of movieMarkets.slice(2)){
      if(check() || appleCount()>=((country==='ca'||country==='au')?12:15))break;
      await byMarket(country);
    }
  }
  await primary;
  return check();
}

function waitForTrailer(ms) {
  return new Promise(resolve=>setTimeout(resolve,ms));
}


async function fetchAppleTrailers(item, original, ids, job, onResult, early = false) {
  const english = job.english || '';
  const series = item.type === 's';
  const titles = [...new Set([item.title, original, item.trOriginalTitle, english].filter(Boolean))];
  const clean = value => normalizeTrailerTitle(String(value || '').replace(
    /\s*[([](?:doblada|subtitulada|vo|vose|dubbed|subtitled|versi[oó]n original|\d{4})[)\]]/gi, ''
  ));
  const targets = titles.map(clean).filter(Boolean);
  if (!targets.length) return { urls: [], links: {} };
  const year = parseInt(item.year, 10);
  const en = english || original || item.trOriginalTitle || item.title;
  const hits = new Map(), links = {};
  const seasons = new Set();
  const seriesName = row => clean(row.collectionName || row.artistName || row.trackName)
    .replace(/\s+(?:(?:the )?complete series|(?:season|series|temporada|vol|volume|part|parte)\s*\d+.*)$/, '');
  const started = Date.now();
  // No encadenes esperas completas si un proveedor tarda en responder.
  const keepLooking = () => !hits.size && !job.hasSource() && !job.outdated() && Date.now()-started<3500;
  const countryScore = { es: 12, mx: 8, us: 6, gb: 4, ca: 3, au: 2 };
  const lookup = async (term, country, entity = series ? 'tvSeason' : 'movie', byId = false, lookupIds = ids) => {
    const url = byId
      ? 'https://itunes.apple.com/lookup?id=' + lookupIds.join(',') + '&country=' + country + (series ? '&entity=tvEpisode&limit=100' : '')
      : 'https://itunes.apple.com/search?' + new URLSearchParams({
          term, country, media: series ? 'tvShow' : 'movie', entity, limit: 25
        });
    if (job.outdated() || job.hasSource())return;
    if (!series && !byId && !early && movieStoreIds(item).length && appleCount()>=15)return;
    const data = await appleSearch(url,false);
    if (!data) { job.incomplete = true; return; }
    if (job.outdated()) return;
    for (const row of data?.results || []) {
      // La búsqueda de temporadas suele devolver el ID sin una URL de vídeo.
      if (series && !byId && /^\d{4,13}$/.test(row.collectionId) &&
          (targets.includes(seriesName(row)) || targets.includes(clean(row.artistName))) &&
          !ids.includes(String(row.collectionId))) seasons.add(String(row.collectionId));
      const src = String(row.previewUrl || '').replace(/^http:/i, 'https:');
      if (!/^https:\/\//i.test(src) || /\.(m4a|mp3|aac)(\?|$)/i.test(src)) continue;
      if (job.failed.has(src) || failedRecently(item,src) || !applePreview(src)) continue;
      if (row.kind && row.kind!==(series?'tv-episode':'feature-movie'))continue;
      if (!appleStorePage(row.trackViewUrl) && !appleStorePage(row.collectionViewUrl) &&
          !(byId && !series && lookupIds.includes(String(row.trackId))))continue;
      if (subtitledVersion(row.trackName) || (series && subtitledVersion(row.collectionName))) continue;
      const title = clean(row.trackName);
      let label = title;
      if (series) {
        // Solo material promocional. Descarta los episodios, resúmenes y avances de capítulos.
        const promo = /\b(trailer|teaser|avance)\b/.test(title) ||
          /^(?:season|series|temporada) \d+ (?:preview|adelanto)$/.test(title);
        if (!promo || /\b(episode|episodio|chapter|capitulo|recap|resumen|reaction|reaccion|breakdown|sneak peek)\b/.test(title)) continue;
        label = seriesName(row);
      }
      const exactId = byId && lookupIds.includes(String(series ? row.collectionId : row.trackId));
      if (!exactId && !targets.includes(label) && !(series && targets.includes(clean(row.artistName)))) continue;
      const release = parseInt(row.releaseDate, 10);
      const delta = year && release ? release - year : null;
      if (delta !== null && (delta < -1 || delta > (series ? 15 : 2))) continue;
      if (!exactId && !series && delta!==0)continue;
      if (!exactId && series && (delta===null || Math.abs(delta)>1))continue;
      const season = series ? Number((title + ' ' + clean(row.collectionName)).match(/\b(?:season|series|temporada) (\d+)/)?.[1] || 0) : 0;
      const score = (season > 1 ? -Math.min(50, season + 10) : 0) + (countryScore[country] || 0) + (delta === 0 ? 6 : delta !== null ? 3 : 0)
        + (exactId ? 5 : 0) + (label === clean(item.title) ? 2 : 0);
      if ((hits.get(src) ?? -Infinity) < score) {
        hits.set(src, score);
        const link = appleStorePage(row.trackViewUrl)?row.trackViewUrl:row.collectionViewUrl;
        if (/^https:\/\/(?:itunes|tv)\.apple\.com\//i.test(link)) links[src] = link;
      }
    }
    if (hits.size) {
      const urls = [...hits.keys()].sort((a,b) => hits.get(b) - hits.get(a)).slice(0, 5);
      onResult({ urls, links: Object.fromEntries(urls.filter(u => links[u]).map(u => [u, links[u]])) });
    }
  };

  if (early) {
    if(series){
      // La búsqueda de temporadas suele carecer de previewUrl. Preguntar por
      // material promocional explícito en paralelo, nunca reproducir episodios.
      const term=original || en;
      await Promise.all([lookup(term+' trailer','us','tvEpisode'),lookup(item.title+' trailer','es','tvEpisode')]);
    } else {
      const first=lookup(item.title,'es');
      await Promise.race([first,waitForTrailer(85)]);
      if (keepLooking() && appleCount()<18)await lookup(recentMovie(item)?.original || item.trOriginalTitle || job.english || en,'us');
      await first;
    }
    return;
  }
  // La tienda española tiene una pequeña ventaja. Una respuesta lenta no detiene las demás.
  const markets = async byId => {
    const es = lookup(item.title, 'es', undefined, byId);
    await Promise.race([es, new Promise(resolve => setTimeout(resolve, 150))]);
    if (keepLooking())await lookup(en,'us',undefined,byId);
    await es;
  };
  if (ids.length && keepLooking()) {
    await markets(true);
    if (keepLooking() && appleCount() < 16 && !series) {
      await Promise.all(['mx','gb'].map(country => lookup('', country, undefined, true)));
    }
  }
  if (keepLooking() && (!ids.length || appleTimes.length<12))await markets(false);
  if (series && seasons.size && keepLooking() && appleCount() < 16) {
    await lookup('', 'us', 'tvEpisode', true, [...seasons].slice(0, 8));
  }
  if (keepLooking() && !ids.length && !movieStoreIds(item).length && appleCount() < 12) {
    if (series)await Promise.all([lookup(en+' trailer','us','tvEpisode'),lookup(item.title+' trailer','es','tvEpisode')]);
    else await Promise.all([lookup(item.title,'mx'),lookup(en,'gb')]);
  }
}

function appleStorePage(url) {
  return typeof url==='string' && /^https:\/\/(?:itunes|tv)\.apple\.com\/[a-z]{2}\/(?:movie|tv-season|tv-episode|show|episode)\//i.test(url);
}

// Actualiza el destino de Apple TV únicamente si figura en la oferta de España.
function refreshAppleLink() {
  const list=$('#m .wp-box .wp-list');
  if (list?.querySelector('[data-brand="appletv"]')) list.refreshApple?.();
}

// Cada cuenta elige cómo proceder si no se encuentra un vídeo directo.
// Ninguno de estos modos envía al usuario a la página del reproductor.
const modeKey = () => 'kino:player:' + (curUser?.id || 'local');
function trailerMode() {
  try {
    const mode = localStorage.getItem(modeKey());
    if (['tap', 'auto', 'direct'].includes(mode)) return mode;
  } catch {}
  return 'auto';
}

function saveTrailerMode(select) {
  try {
    localStorage.setItem(modeKey(), select.value);
    const label = $('#ap-trailer-label');
    if (label) label.textContent = trailerLabels[select.value];
    toast('Preferencia guardada en este dispositivo');
  } catch {
    select.value = trailerMode();
    toast('No se pudo guardar la preferencia');
  }
}

function inlineChoices(item) {
  if (trailerMode() === 'direct') return [];
  const vimeo = (Array.isArray(item.vimeoTrailers) ? item.vimeoTrailers : []).filter(k => /^\d{1,12}$/.test(k));
  const yt = [...(Array.isArray(item.trailers) ? item.trailers : []), item.trailer].filter(k => /^[\w-]{11}$/.test(k));
  const state = trailerSession(item);
  const clips = !state.lookup && Array.isArray(item.trClips) ? item.trClips.filter(c =>
    c && typeof c.key === 'string' && (c.site === 'Vimeo' ? /^\d{1,12}$/.test(c.key) :
    c.site === 'YouTube' && /^[\w-]{11}$/.test(c.key))) : [];
  return [
    ...[...new Set(vimeo)].slice(0, 2).map(key => ({ site: 'Vimeo', key })),
    ...[...new Set(yt)].slice(0, 3).map(key => ({ site: 'YouTube', key })),
    ...clips.slice(0, 2).map(({site, key}) => ({ site, key, clip:true }))
  ].filter(x => !state.tried?.has(x.site + '/' + x.key) &&
    !state.excluded?.has(x.site + '/' + x.key) && !state.unavailable?.has(x.site));
}

let inlineRun = null;
const playerLoads = new Map();
function playerLibrary(site) {
  const youtube = site === 'YouTube';
  const player = () => youtube ? window.YT?.Player : window.Vimeo?.Player;
  if (player()) return Promise.resolve(player());
  if (playerLoads.has(site)) return playerLoads.get(site);
  const pending = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    // La imagen ya está cargando. El límite solo protege de un script que no responde.
    script.fetchPriority = 'high';
    const timer = setTimeout(fail, 10500);
    function fail() {
      clearTimeout(timer);
      script.remove();
      reject(new Error('Reproductor no disponible'));
    }
    const ready = () => {
      clearTimeout(timer);
      player() ? resolve(player()) : fail();
    };
    if (youtube) window.onYouTubeIframeAPIReady = ready;
    else script.onload = ready;
    script.async = true;
    script.onerror = fail;
    script.src = youtube ? 'https://www.youtube.com/iframe_api' : 'https://player.vimeo.com/api/player.js';
    document.head.appendChild(script);
  });
  playerLoads.set(site, pending);
  pending.catch(() => playerLoads.delete(site));
  return pending;
}

function stopInlineTrailer() {
  const run = inlineRun;
  inlineRun = null;
  if (run) {
    clearTimeout(run.timer);
    try { Promise.resolve(run.player?.destroy?.()).catch(() => {}); } catch {}
    clearTimeout(run.retry);
    trailerControl(null);
    run.frame.remove();
    run.host.remove();
  }
  disconnectTrailerVisibility();
  $('#m .cvr')?.classList.remove('online');
  trailerRatio($('#m .cvr'),0,0);
  $('#tr-note')?.remove();
}

function trailerNote(cvr, text, action, fn) {
  let note = $('#tr-note');
  if (!note) {
    note = document.createElement('div');
    note.id = 'tr-note';
    note.className = 'tr-note';
    attachTrailerInfo(cvr,note);
  }
  note.textContent = text;
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action;
    button.onclick = fn;
    note.append(button);
  }
}

function showInlineChoice(item, host, cvr, options) {
  const state = trailerSession(item);
  const choice = options[0];
  const start = () => {
    if (!host.isConnected || item !== ed || activeTrailer || inlineRun) return;
    state.requested = true;
    state.clipRequested = !!choice?.clip;
    mountTrailerSlot(item);
  };
  if (!choice) {
    if (state.tried?.size && !state.lookup) {
      trailerNote(cvr, 'No se pudo reproducir el vídeo.', 'Reintentar', () => {
        state.tried.clear();
        state.unavailable?.clear();
        start();
      });
    }
    return;
  }
  // Un fragmento puede revelar la trama. Se ofrece aparte y siempre requiere un toque.
  const auto = !choice.clip && trailerMode() === 'auto';
  const requested = state.requested && (!choice.clip || state.clipRequested);
  const rect = host.getBoundingClientRect();
  const visible = Math.min(innerHeight,rect.bottom) - Math.max(0,rect.top);
  if (requested || (auto && !document.hidden && visible > rect.height/2)) {
    startInlineTrailer(item, host, cvr, choice);
    return;
  }
  if (auto && 'IntersectionObserver' in window) {
    disconnectTrailerVisibility();
    const check = () => {
      if (host.isConnected && ed === item && !document.hidden && !inlineRun && !activeTrailer) {
        const r = host.getBoundingClientRect();
        if (Math.min(innerHeight,r.bottom)-Math.max(0,r.top) > r.height/2) start();
      }
    };
    const observer = new IntersectionObserver(check, {threshold:[0.5,0.51,1]});
    observer.observe(host);
    document.addEventListener('visibilitychange',check);
    releaseTrailerVisibility = () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange',check);
    };
  }
  host.dataset.tap = '1';
  host.dataset.caption = choice.clip ? 'Clip oficial' : 'Tráiler';
  host.tabIndex = 0;
  host.setAttribute('role','button');
  host.setAttribute('aria-label','Reproducir ' + host.dataset.caption.toLowerCase() + ' de ' + item.title + ' en esta ficha con ' + choice.site);
  host.onclick = start;
  host.onkeydown = e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); }
  };
  trailerNote(cvr, (choice.clip ? 'Toca para ver un clip oficial · ' : 'Toca la imagen para ver el tráiler · ') + choice.site);
}

let releaseTrailerVisibility = null;
function disconnectTrailerVisibility() {
  releaseTrailerVisibility?.();
  releaseTrailerVisibility = null;
}
function clearTrailerChoice(host) {
  disconnectTrailerVisibility();
  host.removeAttribute('role');
  host.removeAttribute('aria-label');
  host.removeAttribute('tabindex');
  delete host.dataset.tap;
  delete host.dataset.caption;
  host.onclick = host.onkeydown = null;
  $('#tr-note')?.remove();
}

// Respeta las capacidades publicadas por cada versión del reproductor.
function disableYouTubeCaptions(player) {
  try {
    const options = player.getOptions?.('captions') || [];
    if (!options.includes('track')) return;
    const track = player.getOption?.('captions','track');
    if (track && Object.keys(track).length) player.setOption('captions','track',{});
  } catch {}
}

async function startInlineTrailer(item, host, cvr, choice) {
  const { site, key } = choice;
  const state = trailerSession(item);
  const youtube = site === 'YouTube';
  const frame = document.createElement('iframe');
  if (!state.requested && matchMedia('(pointer:coarse)').matches) state.muted=true;
  const run = inlineRun = {item,host,frame,site,key,muted:state.muted,started:false};
  const valid = () => inlineRun === run && ed === item && host.isConnected;
  const failed = wholeSite => {
    if (!valid()) return;
    (state.tried ||= new Set()).add(site + '/' + key);
    if (wholeSite) (state.unavailable ||= new Set()).add(site);
    stopInlineTrailer();
    mountTrailerSlot(item);
  };
  const display = (muted, blocked = false) => {
    if (!valid()) return;
    state.muted = run.muted = !!muted;
    trailerControl(blocked ? 'play' : muted ? 'off' : 'on', () => {
      if (!valid() || !run.player) return;
      const next = blocked ? false : !muted;
      clearTimeout(run.retry);
      run.retried = false;
      if (youtube) {
        next ? run.player.mute() : run.player.unMute();
        if (!next) run.player.playVideo();
        display(next);
      } else {
        const change = run.player.setMuted(next);
        if (!next) playVimeo();
        change.then(() => display(next)).catch(() => display(muted));
      }
    });
  };
  const retryMuted = player => {
    if (!valid()) return;
    clearTimeout(run.retry);
    if (run.started) return;
    if (run.retried) return display(true,true);
    run.retried = true;
    player.mute();
    display(true);
    player.playVideo();
    run.retry=setTimeout(()=>{
      if(valid() && !run.started && [-1,5,2].includes(player.getPlayerState?.()))display(true,true);
    },1000);
  };
  async function playVimeo() {
    try { await run.player.play(); }
    catch (err) {
      if (!valid()) return;
      if (err.name !== 'NotAllowedError') return failed(false);
      if (run.muted) return display(true,true);
      try {
        await run.player.setMuted(true);
        if (!valid()) return;
        display(true);
        await run.player.play();
      } catch { display(true,true); }
    }
  }
  clearTrailerChoice(host);
  cvr.classList.add('online');
  trailerRatio(cvr,16,9);
  host.replaceChildren();
  frame.title = (choice.clip ? 'Clip oficial de ' : 'Tráiler de ') + item.title + ' · ' + site;
  frame.id = 'kino-trailer-player';
  frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  frame.allowFullscreen = true;
  frame.loading='eager';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  const params = new URLSearchParams({autoplay:'1',playsinline:'1',controls:'0'});
  if (youtube) {
    params.set('rel','0');
    params.set('enablejsapi','1');
    params.set('origin',location.origin);
    // Nunca se fuerza la carga de subtítulos con cc_load_policy=1.
    params.set('cc_load_policy','0');
    if (state.muted) params.set('mute','1');
  } else {
    params.set('dnt','1');
    params.set('muted',state.muted ? '1' : '0');
    params.set('title','0');
    params.set('byline','0');
    params.set('portrait','0');
  }
  frame.src = (youtube ? 'https://www.youtube-nocookie.com/embed/' : 'https://player.vimeo.com/video/') + key + '?' + params;
  frame.onerror = () => failed(false);
  host.append(frame);
  run.timer = setTimeout(() => failed(true),12000);
  try {
    const Player = await playerLibrary(site);
    if (!valid()) return;
    if (youtube) {
      run.player = new Player(frame, { events: {
        onReady: ({target:p}) => {
          if (!valid()) return;
          clearTimeout(run.timer);
          disableYouTubeCaptions(p);
          if (run.muted) p.mute();
          else if (p.isMuted?.()) p.unMute();
          display(run.muted);
          if (p.getPlayerState?.() !== 1) p.playVideo();
          // Algunos navegadores dejan el vídeo preparado sin emitir el aviso.
          // No reiniciar una pausa elegida por el usuario ni interrumpir el búfer.
          run.retry = setTimeout(() => {
            if (valid() && !run.started && !document.hidden &&
                [-1,5].includes(p.getPlayerState?.())) retryMuted(p);
          },650);
        },
        onApiChange: event => { if (valid()) disableYouTubeCaptions(event.target); },
        onStateChange: ({target:p,data}) => {
          if (!valid() || data !== 1) return;
          clearTimeout(run.retry);
          run.started = true;
          disableYouTubeCaptions(p);
          display(p.isMuted?.() ?? run.muted);
        },
        onAutoplayBlocked: event => retryMuted(event.target),
        onError: event => failed(event.data === 153)
      }});
    } else {
      const player = run.player = new Player(frame);
      player.on('playing', () => { if (valid()) run.started = true; });
      player.on('error', e => {
        if (e?.name !== 'NotAllowedError' && (!e?.method || ['play','loadVideo'].includes(e.method))) failed(false);
      });
      await player.ready();
      if (!valid()) return;
      clearTimeout(run.timer);
      display(run.muted);
      player.disableTextTrack?.().catch(()=>{});
      player.on('texttrackchange', track => {
        if (valid() && track?.language) player.disableTextTrack?.().catch(()=>{});
      });
      if (player.getVideoWidth && player.getVideoHeight) {
        Promise.all([player.getVideoWidth(),player.getVideoHeight()]).then(([width,height]) => {
          if (valid()) trailerRatio(cvr,width,height);
        }).catch(()=>{});
      }
      playVimeo();
    }
  } catch { failed(true); }
}


function mountTrailerSlot(item) {
  try { return populateTrailerSlot(item); }
  finally { if (readingTitle()) movieMediaLayout(); }
}
function populateTrailerSlot(item) {
  const cvr = $('#m .cvr');
  if (!cvr || !item || ed !== item) return;
  if (inlineRun?.item === item && inlineRun.host.isConnected) {
    // Solo sustituir un reproductor que aún no ha arrancado, sin interrumpir al usuario.
    if (inlineRun.started || trailerSession(item).requested || !directTrailers(item).length) return;
  }
  if (inlineRun) stopInlineTrailer();
  const state = trailerSession(item);
  const list = directTrailers(item);
  const current = activeTrailer?.state === state && list.includes(activeTrailer.key);
  const key = list.includes(state.choice) ? state.choice : current ? activeTrailer.key : list[0];
  if (activeTrailer && (!current || activeTrailer.key !== key)) parkTrailerHost();
  const hold = state.lookup && !state.allowInline && !state.requested;
  const options = !key && !hold ? inlineChoices(item) : [];
  const image = /^\/[\w.-]+$/.test(item.trBackdrop || '') ?
    'https://image.tmdb.org/t/p/w780' + item.trBackdrop : '';
  if (!key && !options.length && !image && !state.tried?.size && !state.lookup) {
    $('#trw-host')?.remove();
    $('#tr-note')?.remove();
    return;
  }
  const host = activeTrailer?.host || $('#trw-host') || document.createElement('div');
  host.id = 'trw-host';
  host.className = 'trw';
  const moved = host.parentNode !== cvr;
  if (moved) cvr.appendChild(host);
  if (readingTitle()) cvr.parentElement.classList.add('kd-wide');
  if (!host.dataset.ready && (image || item.cover)) {
    const still = host.querySelector('img') || document.createElement('img');
    still.alt = '';
    still.className = image ? '' : 'tr-soft';
    still.onerror = () => {
      if (still.getAttribute('src') !== item.cover && item.cover) {
        still.className = 'tr-soft';
        still.src = item.cover;
      } else { still.remove(); if (readingTitle()) movieMediaLayout(); }
    };
    if (still.getAttribute('src') !== (image || item.cover)) still.src = image || item.cover;
    if (!still.parentNode) host.prepend(still);
  }
  clearTrailerChoice(host);
  if (!key) return showInlineChoice(item, host, cvr, options);
  if (activeTrailer) {
    if (host.dataset.ready) refreshAppleLink();
    trailerRatio(cvr,activeTrailer.vid.videoWidth,activeTrailer.vid.videoHeight);
    syncNativeControl(activeTrailer);
    if (moved && activeTrailer.resume) startTrailerPlayback(activeTrailer);
    return;
  }
  let vid;
  if (warmTrailer?.vid?.src === key && !warmTrailer.vid.error) {
    vid = warmTrailer.vid;
    warmTrailer.vid = null;
    vid.preload = 'auto';
  } else vid = trailerVideo(key, 'auto');
  vid.id = 'tr-vid';
  vid.defaultMuted = vid.muted = state.muted;
  vid.autoplay = true;
  host.append(vid);
  const run = activeTrailer = { item, state, host, key, vid };
  bindTrailer(run);
}

document.currentScript.dataset.ready='1';
