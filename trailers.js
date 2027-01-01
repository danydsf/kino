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
    'https://d2bu9v0mnky9ur.cloudfront.net/mortalkombat2/toolkit/WRMO0408000D_DOM_TRAILER_2_UHD_224_UHD_no_slate_rev_1.mp4',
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
  // https://www.mickey17movie.com/toolkit/
  'm/696506': [
    'https://d2bu9v0mnky9ur.cloudfront.net/mickey17/toolkit/trailer2_yt.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/mickey17/toolkit/trailer_updated_v3.mp4',
  ],
  // https://www.joker.movie/toolkit/ (Joker: Folie à Deux)
  'm/889737': [
    'https://d2bu9v0mnky9ur.cloudfront.net/joker/toolkit/trailer2.mp4',
    'https://d2bu9v0mnky9ur.cloudfront.net/joker/toolkit/trailer1.mp4',
  ],
  // https://www.themeg.movie/toolkit/
  'm/615656': [
    'https://d2bu9v0mnky9ur.cloudfront.net/meg2/toolkit/dom_online_trailer_1_txtd_1080p_2398_meg2_1080p_no_slate_MOV-rev-1.mp4',
  ],
};

// Algunas distribuidoras ofrecen el propio vídeo en el campo «trailer» de
// su ficha pública. Leer solo datos estructurados y nunca ejecutar su HTML.
const studioDomains=[
  'warnerbros.com','warnerbros.es','universalpictures.com','universalpictures.es',
  'focusfeatures.com','sonypictures.com','sonypictures.es','sonyclassics.com',
  'paramountpictures.com','paramountpictures.es','paramount.com','lionsgate.com',
  'amazonmgmstudios.com','mgm.com','20thcenturystudios.com','20thcenturystudios.es',
  'searchlightpictures.com','disney.com','disney.es','pixar.com','marvel.com','starwars.com',
  'dreamworks.com','illumination.com','a24films.com','neonrated.com','hbo.com',
  'diamondfilms.es','filmax.com','deaplaneta.com','acontracorrientefilms.com',
  'bteam.es','tripictures.com','vertigofilms.es','universalpicturesinternational.com','fantasticbeasts.com'
];
function studioURL(value, asset=false) {
  try {
    const u=new URL(value);
    if(u.protocol!=='https:' || u.username || u.password || u.port || u.pathname==='/')return;
    const host=u.hostname.replace(/^www\./,'');
    if(studioDomains.includes(host) ||
        ['movies.disney.com','movies.disney.es','video.disney.com','press.amazonmgmstudios.com'].includes(host) ||
        (asset && ['d2bu9v0mnky9ur.cloudfront.net','media.disney.com',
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
// Referencias públicas en Cloudflare. El estado vive fuera de la ficha y de Supabase.
// Solo se consulta una obra al abrirla o cuando existe una intención de abrirla.
const kinoVideoBase=document.querySelector('meta[name="kino-trailers-base"]')?.content?.replace(/\/+$/,'');
const publicVideos=new Map(), videoRequests=new Map();
const nativeHLS=!!(mediaProbe.canPlayType('application/vnd.apple.mpegurl') ||
  mediaProbe.canPlayType('application/x-mpegURL'));
const canLoadHLS=!!window.MediaSource && !!window.MediaSource.isTypeSupported?.('video/mp4; codecs="avc1.42E01E"');
function publicClip(row,key){
  try{
    if(!row || typeof row.url!=='string'||row.url.length>900)return;
    const url=new URL(row.url);
    if(url.protocol!=='https:' ||url.username||url.password||url.port||url.hash)return;
    const hls=/\.m3u8$/i.test(url.pathname);
    if(hls && !nativeHLS && !canLoadHLS)return;
    let page;
    if(url.hostname==='play-edge.itunes.apple.com'){
      if(!/^\/WebObjects\/MZPlayLocal\.woa\/hls\/(?:subscription\/)?playlist\.m3u8$/.test(url.pathname))return;
      if(url.pathname.includes('subscription/') && url.searchParams.get('isExternal')!=='true')return;
      if(![...url.searchParams.keys()].every(k=>['a','id','l','cc','aec','brandId','svcId','isExternal'].includes(k)))return;
      if(!/^\d{5,15}$/.test(url.searchParams.get('a'))||!/^\d{5,15}$/.test(url.searchParams.get('id')))return;
      if(!appleStorePage(row.page) || !new URL(row.page).pathname.includes(key.startsWith('tv/')?'/show/':'/movie/'))return;
      page=row.page;
    }else if(!studioURL(url.href,true) || url.search || !/\.(?:m4v|mp4|webm|mov|m3u8)$/i.test(url.pathname))return;
    if(!hls && !supportedMedia(url.href))return;
    return {url:url.href,page,width:Number(row.width)||0,height:Number(row.height)||0,
      preview:row.kind==='preview',hls,lang:row.lang};
  }catch{}
}
function knownVideos(key){
  const found=publicVideos.get(key);
  if(found?.until>Date.now())return found.rows;
  if(found)publicVideos.delete(key);
}
// Referencias públicas de Apple TV ya comprobadas en el catálogo del Worker.
// Guardamos los identificadores, la resolución y la página pública. No hay segmentos ni claves.
const directIndex={
  "movie/696506":["/es/movie/mickey-17/umc.cmc.4sy8d2jaavdrnbbyh56dao7nf","cc=ES&a=1792699025&id=998363104&l=es-ES&aec=HD",1920,1036,"es-ES",0,0],
  "movie/889737":["/es/movie/joker-folie-a-deux/umc.cmc.22cryc7ylk2o3bd7jz8hhttbp","cc=ES&a=1765330069&id=904515866&l=es-ES&aec=HD",1920,1008,"es-ES",0,0],
  "movie/615656":["/es/movie/megalodon-2-la-fosa/umc.cmc.6zpoy25mtti4ykhr1sq8p26o3","cc=ES&a=1698279887&id=606086445&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/10020":["/es/movie/la-bella-y-la-bestia/umc.cmc.4m0m5cwqgetm1xtoyncr9m7d4","cc=ES&a=402475819&id=48629140&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/1003596":["/us/movie/avengers-doomsday/umc.cmc.70ebylrgczn3z1iuv866gu8te","cc=US&svcId=tvs.vds.1354396&a=6794416017&isExternal=true&brandId=tvs.sbd.1000634&id=1462952459&l=en-US&aec=HD",1920,810,"en",0,1],
  "movie/10138":["/es/movie/iron-man-2/umc.cmc.1y2bgb9s3j4an0b1bra6ekv3s","cc=ES&a=774364233&id=43676260&l=es-ES&aec=HD",1916,812,"es-ES",0,0],
  "movie/10144":["/es/movie/la-sirenita/umc.cmc.44zn5mij4tcnfk95hxexjm5x8","cc=ES&a=686390442&id=48070157&l=es-ES&aec=HD",1916,1076,"es-ES",0,0],
  "movie/10193":["/es/movie/toy-story-3/umc.cmc.5eyei47zjeao0u3wdwn5lv93c","cc=ES&a=403689230&id=48628609&l=es-ES&aec=HD",1912,1072,"es-ES",0,0],
  "movie/10198":["/es/movie/tiana-y-el-sapo/umc.cmc.3xn63ajjx99xf0wjde2y6sd7q","cc=ES&a=398417672&id=48633961&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/1022787":["/us/movie/elio/umc.cmc.2pwi96m6gp3ir1vvusjzyc0p4","cc=US&a=1829021601&id=1158531820&l=en-US&aec=HD",1920,802,"en",0,0],
  "movie/1022789":["/es/movie/del-reves-2/umc.cmc.1i9m3zsyxnwssydez7vjeax6l","cc=ES&a=1760145675&id=891641284&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/1022796":["/es/movie/wish-el-poder-de-los-deseos/umc.cmc.2ym9dda8exfouyv59cmmfxzuy","cc=ES&a=1725249823&id=740110456&l=es-ES&aec=HD",1920,752,"es-ES",1,0],
  "movie/10234":["/gb/movie/funny-games/umc.cmc.316xg0j226s8wkz4v7knhztrd","cc=GB&a=525935270&id=1152144914&l=en-GB&aec=HD",1914,1032,"und",0,0],
  "movie/102651":["/es/movie/malefica/umc.cmc.20rj042a7i2msdwww1c80pxoz","cc=ES&a=876761326&id=44595464&l=es-ES&aec=HD",1904,792,"es-ES",0,0],
  "movie/102899":["/es/movie/ant-man/umc.cmc.5v0c1mtw53zkyw8a0hf8xglwm","cc=ES&a=1012791308&id=44182975&l=es-ES&aec=HD",1916,1032,"es-ES",0,0],
  "movie/10340":["/es/movie/la-dama-y-el-vagabundo/umc.cmc.1zb2nq3r3yjbysv69c7nc2sue","cc=ES&a=484815304&id=48528107&l=es-ES&aec=HD",1916,1076,"es-ES",0,0],
  "movie/10466":["/us/movie/the-money-pit/umc.cmc.51kqbnv0825dreo9749yh8vrz","cc=US&a=772733884&id=43675776&l=en-US&aec=HD",1916,1036,"en-US",0,0],
  "movie/10545":["/es/movie/el-jorobado-de-notre-dame/umc.cmc.156bnrnzdegdl4ysr8y5ovse3","cc=ES&a=574958508&id=48340262&l=es-ES&aec=HD",1912,1032,"es-ES",0,0],
  "movie/10674":["/es/movie/mulan/umc.cmc.77brsbjadcf6s3i7g8cc6az36","cc=ES&a=472589778&id=180123884&l=es-ES&aec=HD",1912,1030,"es-ES",0,0],
  "movie/10693":["/es/movie/peter-pan/umc.cmc.6hxeen2bwkehiwgwprcaxgf7l","cc=ES&a=580575127&id=48327180&l=es-ES&aec=HD",1436,1076,"es-ES",0,0],
  "movie/1084242":["/es/movie/zootropolis-2/umc.cmc.6qp1q2seteiudk0w59ao7hk5t","cc=ES&a=1867765945&id=1248710912&l=es-ES&aec=HD",1920,800,"es-ES",0,0],
  "movie/1084244":["/es/movie/toy-story-5/umc.cmc.1kglq78ta10an5gbdv55t7myw","cc=ES&a=6795511180&id=1460924569&l=es-ES&aec=HD",1920,1036,"es-ES",0,0],
  "movie/10882":["/es/movie/la-bella-durmiente/umc.cmc.3ri98xki588ft79xbfgn3yrhh","cc=ES&a=903970828&id=44562353&l=es-ES&aec=HD",1916,748,"es-ES",1,0],
  "movie/1089":["/us/movie/point-break/umc.cmc.xmw67i1eh8yv86pkhougfr33","cc=US&a=1691619399&id=588277094&l=en-US&aec=HD",1912,804,"en-US",0,0],
  "movie/10898":["/es/movie/la-sirenita-2-regreso-al-mar/umc.cmc.3p5rb77jxhe5vzu7dbc0u3020","cc=ES&a=702631604&id=48042223&l=es-ES&aec=HD",1908,1072,"es-ES",0,0],
  "movie/109445":["/es/movie/frozen-el-reino-del-hielo/umc.cmc.4b17gber8k76h90rzlulvrbcl","cc=ES&a=942711805&id=44343726&l=es-ES&aec=HD",1916,852,"es-ES",0,0],
  "movie/10957":["/es/movie/taron-y-el-caldero-magico/umc.cmc.mz205l2skxm0u1j2zs9j1yse","cc=ES&a=350571369&id=1197281057&l=es-ES&aec=HD",3840,2160,"und",0,0],
  "movie/11":["/es/movie/star-wars-una-nueva-esperanza/umc.cmc.2o65qvudvwq1l1rqjlbyfszwn","cc=ES&a=978965566&id=44270509&l=es-ES&aec=HD",1912,812,"es-ES",0,0],
  "movie/11224":["/es/movie/la-cenicienta/umc.cmc.79wcks09an35qbglv7i1imbmc","cc=ES&a=552218265&id=42267305&l=es-ES&aec=HD",1452,1076,"es-ES",0,0],
  "movie/11360":["/es/movie/dumbo/umc.cmc.5l5te302410nyy0se0qlbc6m4","cc=ES&a=611730138&id=48223867&l=es-ES&aec=HD",1430,1072,"es-ES",0,0],
  "movie/118340":["/es/movie/guardianes-de-la-galaxia/umc.cmc.71igdwen6ko2dlhwaw12vbdh","cc=ES&a=900226030&id=44568797&l=es-ES&aec=HD",1916,796,"es-ES",0,0],
  "movie/11886":["/es/movie/robin-hood/umc.cmc.2f3jb9jb6cmlj6n7nhrgrqwc7","cc=ES&a=464040608&id=55598752&l=es-ES&aec=HD",1878,1072,"es-ES",0,0],
  "movie/12":["/es/movie/buscando-a-nemo/umc.cmc.6mbogy74hds0btkz7rj83hzhq","cc=ES&a=397690229&id=42249225&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/12092":["/es/movie/alicia-en-el-pais-de-las-maravillas/umc.cmc.60xt9qc8qcbh9vooo01ln8jtz","cc=ES&a=419264753&id=48620009&l=es-ES&aec=HD",1422,1080,"es-ES",0,0],
  "movie/12230":["/es/movie/101-dalmatas/umc.cmc.66qyx82pfnj2gf092d2ehrrqk","cc=ES&a=556314119&id=42287850&l=es-ES&aec=HD",1432,1072,"es-ES",0,0],
  "movie/1228710":["/es/movie/star-wars-the-mandalorian-and-grogu/umc.cmc.31m58rsmdk9f165zgt7vawkxk","cc=ES&a=6784284383&id=1422811992&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/1241982":["/es/movie/vaiana-2/umc.cmc.6a0vv8bp0aa4fij9rn6fak8lt","cc=ES&a=1790686239&id=982148587&l=es-ES&aec=HD",1920,958,"es-ES",0,0],
  "movie/1273221":["/es/movie/scary-movie/umc.cmc.2azf6utmnr12puijx4cgb9msz","cc=ES&a=1896778146&id=1404492449&l=es-ES&aec=HD",1914,798,"es-ES",0,0],
  "movie/1286656":["/us/movie/i-play-rocky/umc.cmc.1dh4ec9fzf2c4eny88xwhq29i","cc=US&a=6828031084&id=1539648732&l=en-US&aec=HD",1916,954,"en-US",0,0],
  "movie/1290821":["/es/movie/shelter-el-protector/umc.cmc.3rzdwa40sl1nan40g9loyd4c3","cc=ES&a=1887719240&id=1530161325&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/1317288":["/us/movie/marty-supreme/umc.cmc.2dzsje8605ufrvacjnxcr0gak","cc=US&a=1858074797&id=1241902873&l=en-US&aec=HD",3836,1600,"en-US",0,0],
  "movie/1325734":["/es/movie/el-drama/umc.cmc.800hz5l60pxczajvkkkdrttx","cc=ES&a=1894322862&id=1456138625&l=es-ES&aec=HD",1920,1036,"es-ES",0,0],
  "movie/1327819":["/es/movie/hoppers/umc.cmc.3134whtbg7mm804sgls7iosi3","cc=ES&a=1890647802&id=1321432501&l=es-ES&aec=HD",1920,1038,"es-ES",0,0],
  "movie/140607":["/es/movie/star-wars-el-despertar-de-la-fuerza/umc.cmc.61i3yveu7xby4chfkqved19ka","cc=ES&a=1064334572&id=48799573&l=es-ES&aec=HD",1916,796,"es-ES",0,0],
  "movie/14160":["/es/movie/up/umc.cmc.7hyl1e1p1ihe8aiij3fzjwwyc","cc=ES&a=392166920&id=48639486&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/14537":["/us/movie/harakiri/umc.cmc.dm5rxaoii0bot86ft54y4xvk","cc=US&a=895968268&id=43490166&l=en-US&aec=HD",1916,818,"ja-JP",0,0],
  "movie/149":["/us/movie/akira/umc.cmc.1qw1vvytz94vebdipefc4y3ey","cc=US&a=1808717064&id=1201564808&l=en-US&aec=HD",1916,1076,"ja-JP",1,0],
  "movie/150540":["/es/movie/del-reves/umc.cmc.e8rnwzv7klnnt9d5gq9m45nv","cc=ES&a=1015128362&id=44184453&l=es-ES&aec=HD",1916,1076,"es-ES",0,0],
  "movie/150689":["/es/movie/cenicienta/umc.cmc.2s4e3wlxcqs4eaeyy1zl4xoly","cc=ES&a=971358402&id=44289757&l=es-ES&aec=HD",1916,796,"es-ES",0,0],
  "movie/166426":["/es/movie/piratas-del-caribe-la-venganza-de-salazar/umc.cmc.37lq5ervii5a58xc47u2j304w","cc=ES&a=1234761223&id=45662045&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/1726":["/es/movie/iron-man/umc.cmc.219lnb4s678o8roez3o905h7r","cc=ES&a=389903124&id=48642601&l=es-ES&aec=HD",1916,812,"es-ES",0,0],
  "movie/1771":["/es/movie/capitan-america-el-primer-vengador/umc.cmc.621ts42h8b35wrzkmdlqiozsw","cc=ES&a=775713996&id=43675469&l=es-ES&aec=HD",1916,812,"es-ES",0,0],
  "movie/177572":["/es/movie/big-hero-6/umc.cmc.3x3ioa5prp4cjp9nnccadzdrx","cc=ES&a=932589457&id=44363004&l=es-ES&aec=HD",1916,800,"es-ES",0,0],
  "movie/181808":["/es/movie/star-wars-los-ultimos-jedi/umc.cmc.7f19yhpg0i8vk8of1ydhs7g1v","cc=ES&a=1316742816&id=49918725&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/181812":["/es/movie/star-wars-el-ascenso-de-skywalker/umc.cmc.71hlilqgd8utz8c4nlpl6ol7m","cc=ES&a=1490521180&id=776774047&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/1891":["/es/movie/star-wars-el-imperio-contraataca/umc.cmc.3vabzkcmuoxxm3r3ng9q4rgh9","cc=ES&a=975948289&id=63323274&l=es-ES&aec=HD",1916,812,"es-ES",0,0],
  "movie/1892":["/es/movie/star-wars-el-retorno-del-jedi/umc.cmc.3ggalukb7xb5pf1gfgdlwkcx","cc=ES&a=976106311&id=44270092&l=es-ES&aec=HD",1916,812,"es-ES",0,0],
  "movie/1893":["/es/movie/star-wars-la-amenaza-fantasma/umc.cmc.1x8mput5lh4l0u6vue0hbmhs3","cc=ES&a=975117786&id=63017929&l=es-ES&aec=HD",1912,812,"es-ES",0,0],
  "movie/1894":["/es/movie/star-wars-el-ataque-de-los-clones/umc.cmc.27tj6w4r4fpeziazh0cyza2bq","cc=ES&a=975771602&id=63018154&l=es-ES&aec=HD",1892,812,"es-ES",0,0],
  "movie/1895":["/es/movie/star-wars-episodio-iii---la-venganza-de-los-sith/umc.cmc.5nolvqgurfe17eln52s0b7j6j","cc=ES&a=975924314&id=44271909&l=es-ES&aec=HD",1912,812,"es-ES",0,0],
  "movie/20526":["/es/movie/tron-legacy/umc.cmc.7c2xmkse0zwi22uyxkm2shm73","cc=ES&a=423520907&id=48617061&l=es-ES&aec=HD",1920,796,"es-ES",0,0],
  "movie/2062":["/es/movie/ratatouille/umc.cmc.2i8p6l6cpu6zxmcpqao7bs147","cc=ES&a=469344102&id=1135883209&l=es-ES&aec=HD",3840,1606,"es-ES",0,0],
  "movie/22":["/es/movie/piratas-del-caribe-la-maldicion-de-la-perla-negra/umc.cmc.1wsvf8g54wi5yhum7spxmh470","cc=ES&a=398159503&id=48634558&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/241259":["/es/movie/alicia-a-traves-del-espejo/umc.cmc.4nyifvx14a7zp0m7mmd95u6fz","cc=ES&a=1113068581&id=44056339&l=es-ES&aec=HD",1920,1038,"es-ES",0,0],
  "movie/24428":["/es/movie/los-vengadores/umc.cmc.7i757ymuvffa02onn3uva0emx","cc=ES&a=543024443&id=42265580&l=es-ES&aec=HD",1916,1032,"es-ES",0,0],
  "movie/257088":["/es/movie/point-break-sin-limites/umc.cmc.671sfl395o2jfj78wrc21j4pk","cc=ES&a=1061908431&id=48797708&l=es-ES&aec=HD",1914,796,"es-ES",0,0],
  "movie/260513":["/es/movie/los-increibles-2/umc.cmc.uzvd8mpcpeyggo5ttxyeg58u","cc=ES&a=1408260258&id=55003997&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/260514":["/es/movie/cars-3/umc.cmc.roea6eprh8f5ggykla7lagne","cc=ES&a=1249595328&id=47798179&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/269149":["/es/movie/zootropolis/umc.cmc.24f3dqmqxdcw4bmcv1c9zw9gj","cc=ES&a=1082070470&id=48815780&l=es-ES&aec=HD",1916,800,"es-ES",0,0],
  "movie/271110":["/es/movie/capitan-america-civil-war/umc.cmc.6gq2ehunu5q6zvh9up3cw2i0d","cc=ES&a=1104012532&id=48837337&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/277834":["/es/movie/vaiana/umc.cmc.13yhzauh3b57obklyle10aepi","cc=ES&a=1176745562&id=43997970&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/278927":["/es/movie/el-libro-de-la-selva/umc.cmc.4givmnl788an88xihendpuqkc","cc=ES&a=1099361947&id=44059656&l=es-ES&aec=HD",1920,1036,"es-ES",0,0],
  "movie/283995":["/es/movie/guardianes-de-la-galaxia-vol-2/umc.cmc.7g0gtypmo4kimdjqo0x078kuk","cc=ES&a=1226201484&id=44289154&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/284052":["/es/movie/doctor-strange/umc.cmc.1pr69aixggljcme3mjh826zj6","cc=ES&a=1164767283&id=44009772&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/284053":["/es/movie/thor-ragnarok/umc.cmc.5f4fq6k3njmustywcg5jld7im","cc=ES&a=1296377014&id=49491646&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/284054":["/es/movie/black-panther/umc.cmc.53u1tdqk891nlpuvdh8ne00pb","cc=ES&a=1342077359&id=50717367&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/299534":["/es/movie/marvel-studios-vengadores-endgame/umc.cmc.4ao9tm6b6rz4sy7yj5v13ltf8","cc=ES&a=1459467748&id=59022319&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/299536":["/es/movie/vengadores-infinity-war/umc.cmc.2do0xuo1u4tjmqbfz1p42a0p9","cc=ES&a=1370714709&id=51956861&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/299537":["/es/movie/marvel-studios-capitana-marvel/umc.cmc.3o1o52plk3pxcpvhfhdrzrsun","cc=ES&a=1453943527&id=59527758&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/301528":["/es/movie/toy-story-4/umc.cmc.5jnai8irbqw4s2n64dgdwfzz9","cc=ES&a=1467481743&id=60245322&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/321612":["/es/movie/la-bella-y-la-bestia/umc.cmc.184cexy0s9jtbtz0939q2cn8a","cc=ES&a=1211011757&id=42272470&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/330457":["/es/movie/frozen-ii/umc.cmc.3mslhevzrxaaa9h6ybjwqvg27","cc=ES&a=1487022584&id=62812611&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/330459":["/es/movie/rogue-one-una-historia-de-star-wars/umc.cmc.5ydra856u0y2hc1ur13qd4xxx","cc=ES&a=1181245985&id=48891402&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/337401":["/es/movie/mulan/umc.cmc.6leemg5w51p0a3gnzskdsezfr","cc=ES&a=1502507171&id=251379928&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/337404":["/es/movie/cruella/umc.cmc.1drtc536o247flzx014jywrth","cc=ES&a=1570754570&id=349391589&l=es-ES&aec=HD",1920,1036,"es-ES",0,0],
  "movie/348350":["/es/movie/han-solo-una-historia-de-star-wars/umc.cmc.1skhjjrps93jxwc8w45mc4yyj","cc=ES&a=1383512298&id=53016873&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/354912":["/es/movie/coco/umc.cmc.5y1554je00oslx5xtkxv9uk7s","cc=ES&a=1314767731&id=49833645&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/363088":["/es/movie/ant-man-y-la-avispa/umc.cmc.14uirj9rqpjg8prk3joqzfaif","cc=ES&a=1400568862&id=54482032&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/36657":["/es/movie/x-men/umc.cmc.21mkhzmjkbq1jt1k83h1z98q1","cc=ES&a=399566082&id=50379742&l=es-ES&aec=HD",1920,814,"es-ES",0,0],
  "movie/38757":["/es/movie/enredados/umc.cmc.4bofe8sikofs0fnarn3pd6u5p","cc=ES&a=433121820&id=48605017&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/404368":["/es/movie/ralph-rompe-internet/umc.cmc.4zwfz519ttvahehhgkmaw4e8z","cc=ES&a=1442179518&id=56411009&l=es-ES&aec=HD",1908,804,"es-ES",0,0],
  "movie/408":["/es/movie/blancanieves-y-los-siete-enanitos/umc.cmc.5uuypkuso8d8hpir1y348k5n9","cc=ES&a=329159473&id=42440760&l=es-ES&aec=HD",1436,1076,"es-ES",0,0],
  "movie/411":["/es/movie/las-cronicas-de-narnia-el-leon-la-bruja-y-el-armario/umc.cmc.74ylmvjgg8c0uzugsay5hkkdj","cc=ES&a=454966000&id=1220649540&l=es-ES&aec=HD",3840,1632,"es-ES",0,0],
  "movie/420817":["/es/movie/aladdin/umc.cmc.9mlp4ix3fsrw57pa94oe8iy7","cc=ES&a=1463241692&id=59717097&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/420818":["/es/movie/el-rey-leon/umc.cmc.8u8dqncoixk0k00wbdlu0zsf","cc=ES&a=1471158118&id=63095943&l=es-ES&aec=HD",1920,1038,"en-US",0,0],
  "movie/433":["/es/movie/mary-poppins/umc.cmc.1zrtu7kymga7ucaqeolq5akpm","cc=ES&a=430337770&id=48610317&l=es-ES&aec=HD",1908,1068,"es-ES",0,0],
  "movie/467244":["/us/movie/the-zone-of-interest/umc.cmc.7kkyptyet8f8uon4ijegjj1di","cc=US&a=1725669686&id=751302749&l=en-US&aec=HD",1916,1076,"de",0,0],
  "movie/49013":["/es/movie/cars-2/umc.cmc.4qadx6arnfd0e5la03oodc4j1","cc=ES&a=463103030&id=48558744&l=es-ES&aec=HD",1916,796,"es-ES",0,0],
  "movie/497698":["/es/movie/viuda-negra/umc.cmc.3tfe3lm0qa0b29a6r84hc8jjy","cc=ES&a=1576800823&id=308580396&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/505642":["/es/movie/black-panther-wakanda-forever/umc.cmc.59vx3z5d5qah7pmcofi1tmss8","cc=ES&a=1664238601&id=535047063&l=es-ES&aec=HD",1920,800,"es-ES",0,0],
  "movie/508442":["/es/movie/soul/umc.cmc.6wle5itf2fkzl2gvlw9r14xcx","cc=ES&a=1555179834&id=232435593&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/508943":["/es/movie/luca/umc.cmc.4iiqngoc22wuohtan4eyl0qvq","cc=ES&a=1575528339&id=305725549&l=es-ES&aec=HD",1920,1036,"es-ES",0,0],
  "movie/508947":["/es/movie/red/umc.cmc.1q3ecu43mgs45qa6rasebsr05","cc=ES&a=1615758494&id=414257642&l=es-ES&aec=HD",1920,1038,"es-ES",0,0],
  "movie/510":["/us/movie/one-flew-over-the-cuckoos-nest/umc.cmc.4hu7kevesky7vaq64ldw3ebvs","cc=US&a=278291787&id=1305299009&l=en-US&aec=HD",3840,2160,"und",0,0],
  "movie/527774":["/es/movie/raya-y-el-ultimo-dragon/umc.cmc.13yhvlcnjgixwpl8hy62kuppp","cc=ES&a=1558270034&id=234545249&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/552524":["/es/movie/lilo-y-stitch/umc.cmc.3zbigg07xzhmyf3h7uvkdsaua","cc=ES&a=1821533546&id=1145654173&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/566525":["/es/movie/shang-chi-y-la-leyenda-de-los-diez-anillos/umc.cmc.1r6h2ku90p1e6jaznhnk0m5hd","cc=ES&a=1589882897&id=357589463&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/568124":["/es/movie/encanto/umc.cmc.3uji6fbqdcps9k4oxy1ikddrs","cc=ES&a=1599426420&id=368341029&l=es-ES&aec=HD",1920,1038,"es-ES",0,0],
  "movie/58":["/es/movie/piratas-del-caribe-el-cofre-del-hombre-muerto/umc.cmc.3gxb0lw0xnb3m11rm8jn7ls1t","cc=ES&a=393730938&id=55592100&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/585":["/es/movie/monstruos-sa/umc.cmc.3ilsdzy6ghi4adtg3tnwf6jcb","cc=ES&a=391284334&id=48640627&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/616037":["/es/movie/thor-love-and-thunder/umc.cmc.3pqhs9la0chxz6ap14b10gvul","cc=ES&a=1640404639&id=488111354&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/62177":["/es/movie/brave-indomable/umc.cmc.a5h7arztcvuj7vdz82lydg5b","cc=ES&a=570378728&id=43935285&l=es-ES&aec=HD",1920,800,"es-ES",0,0],
  "movie/62211":["/es/movie/monstruos-university/umc.cmc.6qbmsx49m4ktijncpsauf7vnb","cc=ES&a=690300430&id=48060148&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/640146":["/es/movie/ant-man-y-la-avispa-quantumania/umc.cmc.64gkwz80kz6wdkia7ihkg5h7h","cc=ES&a=1679465516&id=564068303&l=es-ES&aec=HD",1920,798,"es-ES",0,0],
  "movie/680493":["/es/movie/return-to-silent-hill/umc.cmc.689g6g9lflnp2pviar1why00a","cc=ES&a=1891969060&id=1328480148&l=es-ES&aec=HD",1916,798,"es-ES",0,0],
  "movie/718789":["/es/movie/lightyear/umc.cmc.5xveiilyr4awchk239ff6df2p","cc=ES&a=1635914223&id=477354972&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/753342":["/es/movie/napoleon/umc.cmc.25k80oxl3vo69c8rimk8v81s1","cc=ES&svcId=tvs.vds.4036&a=1695050469&isExternal=true&brandId=tvs.sbd.4000&id=602287217&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "movie/762509":["/es/movie/mufasa-el-rey-leon/umc.cmc.5oiz9m9hltzs543btzp04ll7k","cc=ES&a=1791968497&id=989993039&l=es-ES&aec=HD",1920,1036,"es-ES",0,0],
  "movie/78":["/es/movie/blade-runner/umc.cmc.31vu3b779lzce3c40rprt9qxx","cc=ES&a=273857038&id=1307716704&l=es-ES&aec=HD",1912,792,"und",0,0],
  "movie/812":["/es/movie/aladdin/umc.cmc.13229jkd134ryb4p2jhktwx31","cc=ES&a=489026284&id=43057832&l=es-ES&aec=HD",1904,1072,"es-ES",0,0],
  "movie/829":["/es/movie/chinatown/umc.cmc.2fu6smvsot08y0ebs5gatspfb","cc=ES&a=424976850&id=48616059&l=es-ES&aec=HD",1916,812,"es-ES",0,0],
  "movie/83533":["/es/movie/avatar-fuego-y-ceniza/umc.cmc.35prcxyp27datpeaiernpez2x","cc=ES&a=1886831919&id=1308346285&l=es-ES&aec=HD",1920,802,"es-ES",0,0],
  "movie/8461":["/es/movie/funny-games/umc.cmc.g5fbfd0e9f9c1daicxkrbyln","cc=ES&a=601619831&id=55623653&l=es-ES&aec=HD",1916,1076,"es-ES",0,0],
  "movie/8587":["/es/movie/el-rey-leon/umc.cmc.hzw12vgjjoz0tf0jn5m0x8i4","cc=ES&a=447986771&id=48581155&l=es-ES&aec=HD",1812,1076,"es-ES",0,0],
  "movie/862":["/es/movie/toy-story/umc.cmc.qrdx9s4xrk47f4taowt4tx82","cc=ES&a=429897164&id=42250137&l=es-ES&aec=HD",1916,1076,"es-ES",0,0],
  "movie/863":["/es/movie/toy-story-2-los-juguetes-vuelven-a-la-carga/umc.cmc.26fwluo98zc2e2d9i595455t2","cc=ES&a=429924285&id=48610715&l=es-ES&aec=HD",1916,1076,"es-ES",0,0],
  "movie/877269":["/es/movie/mundo-extrano/umc.cmc.3shrkgkhsjs1ypmfvag6fwmlw","cc=ES&a=1658219438&id=533896112&l=es-ES&aec=HD",1920,804,"es-ES",0,0],
  "movie/920":["/es/movie/cars/umc.cmc.6tkcbec7pfpemkufvlqkyxxyu","cc=ES&a=391317141&id=48640655&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/9325":["/es/movie/el-libro-de-la-selva/umc.cmc.5hv0dvpzmjgiqka0r66rn4cf4","cc=ES&a=694522573&id=48054853&l=es-ES&aec=HD",1428,1076,"es-ES",0,0],
  "movie/976573":["/us/movie/elemental/umc.cmc.2je90drtmn7zgb60k5yb487p8","cc=US&a=1698469400&id=603938571&l=en-US&aec=HD",1920,1036,"en",0,0],
  "movie/9806":["/es/movie/los-increibles/umc.cmc.3l02o7h3trocpynaslpu6epsv","cc=ES&a=400591765&id=48630708&l=es-ES&aec=HD",1920,1080,"es-ES",0,0],
  "movie/99861":["/es/movie/vengadores-la-era-de-ultron/umc.cmc.scq1juwtw6cfpo92aot2c5qx","cc=ES&a=984212442&id=44250331&l=es-ES&aec=HD",1916,792,"es-ES",0,0],
  "tv/117488":["/us/show/yellowjackets/umc.cmc.3r0gi7bohabc183116w6r7t0z","cc=US&svcId=tvs.vds.1000370&a=6831315448&isExternal=true&brandId=tvs.sbd.1000230&id=1542701868&l=en-US&aec=HD",1920,1080,"en",0,1],
  "tv/125988":["/es/show/silo/umc.cmc.3yksgc857px0k0rqe5zd4jice","cc=ES&svcId=tvs.vds.4036&a=1896701322&isExternal=true&brandId=tvs.sbd.4000&id=1530130272&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/130853":["/es/show/mono-malo/umc.cmc.2qoep59s6qukjonprttysfs8x","cc=ES&svcId=tvs.vds.4036&a=6826369019&isExternal=true&brandId=tvs.sbd.4000&id=1555100292&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/136311":["/es/show/terapia-sin-filtro/umc.cmc.apzybj6eqf6pzccd97kev7bs","cc=ES&svcId=tvs.vds.4036&a=1855667906&isExternal=true&brandId=tvs.sbd.4000&id=1477680007&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/153312":["/us/show/tulsa-king/umc.cmc.21009qwtuxt275lk04ai0okhl","cc=US&svcId=tvs.vds.1000370&a=6807582725&isExternal=true&brandId=tvs.sbd.1000230&id=1483542483&l=en-US&aec=HD",1920,1080,"en",0,1],
  "tv/218347":["/us/show/sweetpea/umc.cmc.5g7ykorsugyjbv8d7894lzwgb","cc=US&svcId=tvs.vds.1000309&a=6829011813&isExternal=true&brandId=tvs.sbd.1000231&id=1537534542&l=en-US&aec=HD",1920,1080,"en",0,1],
  "tv/225171":["/es/show/pluribus/umc.cmc.37axgovs2yozlyh3c2cmwzlza","cc=ES&svcId=tvs.vds.4036&a=1843222783&isExternal=true&brandId=tvs.sbd.4000&id=1486212539&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/247718":["/us/show/mobland/umc.cmc.6zjgmokttx7mvjc3x44kd5dqi","cc=US&svcId=tvs.vds.1000370&a=6800883375&isExternal=true&brandId=tvs.sbd.1000230&id=1470167256&l=en-US&aec=HD",1920,1080,"en",0,1],
  "tv/247767":["/es/show/the-studio/umc.cmc.7518algxc4lsoobtsx30dqb52","cc=ES&svcId=tvs.vds.4036&a=6836601146&isExternal=true&brandId=tvs.sbd.4000&id=1558492747&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/248830":["/es/show/sticks-cracks-del-golf/umc.cmc.52w04zy67tiv11p8xvbc57wmc","cc=ES&svcId=tvs.vds.4036&a=6815831407&isExternal=true&brandId=tvs.sbd.4000&id=1587859999&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/254630":["/es/show/12-12-12/umc.cmc.2xeasogpeiwbaegczytrdg1uh","cc=ES&svcId=tvs.vds.4036&a=6815817706&isExternal=true&brandId=tvs.sbd.4000&id=1590766812&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/82856":["/us/show/the-mandalorian/umc.cmc.29ma7mt4pkylvupky2kt7cbu3","cc=US&svcId=tvs.vds.1347530&a=1672157587&isExternal=true&brandId=tvs.sbd.3000&id=545153941&l=en-US&aec=HD",1920,1080,"en",0,1],
  "tv/90282":["/es/show/the-morning-show/umc.cmc.25tn3v8ku4b39tr6ccgb8nl6m","cc=ES&svcId=tvs.vds.4036&a=1834382890&isExternal=true&brandId=tvs.sbd.4000&id=1476010171&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/93740":["/es/show/fundacion/umc.cmc.5983fipzqbicvrve6jdfep4x3","cc=ES&svcId=tvs.vds.4036&a=1822650714&isExternal=true&brandId=tvs.sbd.4000&id=1475533544&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/95396":["/es/show/separacion/umc.cmc.1srk2goyh2q2zdxcx605w8vtx","cc=ES&svcId=tvs.vds.4036&a=1779318764&isExternal=true&brandId=tvs.sbd.4000&id=1555088263&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/95480":["/es/show/slow-horses/umc.cmc.2szz3fdt71tl1ulnbp8utgq5o","cc=ES&svcId=tvs.vds.4036&a=6796440078&isExternal=true&brandId=tvs.sbd.4000&id=1470205163&l=es-ES&aec=UHD",3840,2160,"und",1,1],
  "tv/97546":["/es/show/ted-lasso/umc.cmc.vtoh0mn0xn7t3c643xqonfzy","cc=ES&svcId=tvs.vds.4036&a=6789654568&isExternal=true&brandId=tvs.sbd.4000&id=1460337941&l=es-ES&aec=UHD",3840,2160,"und",1,1]
};
function indexedClip(key) {
  const x=directIndex[key];
  if(!x || (!nativeHLS && !canLoadHLS))return;
  const [page,params,width,height,lang,preview,sub]=x;
  const url='https://play-edge.itunes.apple.com/WebObjects/MZPlayLocal.woa/hls/'+
    (sub?'subscription/':'')+'playlist.m3u8?'+params;
  return publicClip({url,page:'https://tv.apple.com'+page,width,height,lang,kind:preview?'preview':'trailer'},key);
}
function decodeSources(data,key) {
  if(data?.key!==key || !Array.isArray(data.sources))return [];
  return data.sources.slice(0,6).map(row=>publicClip(row,key)).filter(Boolean);
}
function rememberPublic(key,rows,until){
  if(publicVideos.size>=128)publicVideos.delete(publicVideos.keys().next().value);
  publicVideos.set(key,{rows,until});
  return rows;
}

// Un índice acotado y compartido para metadatos públicos. No se guarda la ficha del usuario.
const referenceKey='kino-public-video-v1:'+kinoVideoBase;
const lifetime=12*3600000;
let readReferences;
function restoreReferences(){
  if(!readReferences)readReferences=dbGet(referenceKey).then(records=>{
    const now=Date.now();
    if(!Array.isArray(records))return;
    for(const entry of records.slice(-128)){
      const key=entry?.key;
      if(!/^(movie|tv)\/[1-9]\d{0,7}$/.test(key) || knownVideos(key) ||
         !(entry.until>now && entry.until<=now+lifetime))continue;
      const rows=decodeSources(entry,key);
      if(rows.length)rememberPublic(key,rows,entry.until);
    }
  }).catch(()=>{});
  return readReferences;
}
async function archiveReference(key,rows){
  try{
    const db=await dbp;
    const store=db.transaction('kv','readwrite').objectStore('kv');
    const req=store.get(referenceKey);
    req.onsuccess=()=>{
      const now=Date.now();
      const items=(Array.isArray(req.result)?req.result:[]).filter(x=>x?.key!==key && x?.until>now);
      if(rows?.length)items.push({key,until:now+lifetime,sources:rows.map(x=>({
        url:x.url,page:x.page,width:x.width,height:x.height,lang:x.lang,kind:x.preview?'preview':'trailer'
      }))});
      store.put(items.slice(-128),referenceKey);
    };
  }catch{}
}
function getPublicVideos(key){
  if(!kinoVideoBase || !/^(?:movie|tv)\/[1-9]\d{0,7}$/.test(key) || navigator.onLine===false ||
    (typeof isDemo!=='undefined' && isDemo))return Promise.resolve([]);
  const old=knownVideos(key);
  if(old)return Promise.resolve(old);
  if(videoRequests.has(key))return videoRequests.get(key);
  const task=(async()=>{
    // La apertura nunca depende de que IndexedDB responda.
    await Promise.race([restoreReferences(),new Promise(done=>setTimeout(done,30))]);
    const cached=knownVideos(key);
    if(cached)return cached;
    const control=new AbortController();
    const timer=setTimeout(()=>control.abort(),6100);
    try{
      const res=await fetch(kinoVideoBase+'/v1/'+key,{credentials:'omit',referrerPolicy:'no-referrer',
        redirect:'error',signal:control.signal});
      if(!res.ok || !res.headers.get('content-type')?.includes('application/json') ||
         Number(res.headers.get('content-length'))>20000)throw Error();
      const data=await res.json();
      if(data?.key!==key || !Array.isArray(data.sources))throw Error();
      const rows=decodeSources(data,key);
      if(rows.length && !/no-store|private/i.test(res.headers.get('Cache-Control')||''))archiveReference(key,rows);
      return rememberPublic(key,rows,Date.now()+(rows.length?lifetime:60000));
    }catch{return rememberPublic(key,[],Date.now()+8000)}
    finally{clearTimeout(timer)}
  })().finally(()=>videoRequests.delete(key));
  videoRequests.set(key,task);
  return task;
}

function quickPublic(item,state,key) {
  const cached=knownVideos(key);
  if(cached?.length){
    state.publicKey=key;
    attachPublicVideos(item,state,cached);
    return true;
  }
  if(studioTrailers[item.type+'/'+item.tmdbId])return false;
  const first=indexedClip(key);
  if(!first || failedRecently(item,first.url))return false;
  state.publicKey=key;
  attachPublicVideos(item,state,[first]);
  return true;
}

function attachPublicVideos(item,state,rows){
  const limited=navigator.connection?.saveData || /[23]g/.test(navigator.connection?.effectiveType||'');
  // La lista adaptativa se ajusta sola. Para archivos fijos evitar un 4K pesado en ahorro.
  const rank=x=>(x.preview?0:1e10)+(limited&&x.height>1080&&!x.hls?-1e9:0)+
    (x.height>=1080?1e8:0)+x.width*x.height+(x.lang==='es-ES'?1:0);
  state.publicRows=[...rows].sort((a,b)=>rank(b)-rank(a));
}
function startPublicLookup(item,selected){
  const key=catalogKey(item),state=trailerSession(item);
  if(!key||!kinoVideoBase||state.publicKey===key||navigator.onLine===false)return false;
  state.publicKey=key;
  state.publicRows=[];
  const quick=quickPublic(item,state,key);
  if(knownVideos(key))return false;
  const owner=curUser?.id,valid=()=>ed===item && curUser?.id===owner && trailerState.get(item)===state &&
    catalogKey(item)===key && state.publicKey===key;
  const studio=studioTrailers[item.type+'/'+item.tmdbId];
  const pending=state.publicPending=getPublicVideos(key);
  let release,limit;
  function showAfterWait(){
    state.publicHold=false;
    const wasWaiting=state.preparedVideo;
    if(!state.lookup && !state.publicFallback && !directTrailers(item).length && !state.retried && !inlineRun){
      state.publicFallback=true;
      tmdbAutoTrailer(item,selected);
    }
    mountTrailerSlot(item);
    if(wasWaiting && state.preparedVideo){
      discardVideo(wasWaiting);
      state.preparedVideo=null;
    }
  }
  // Las fuentes conocidas arrancan en el mismo toque. El Worker las valida en paralelo.
  const instant=quick || availableTrailer(item) || trailerUrls(item).some(s=>supportedMedia(s)&&!failedRecently(item,s));
  if(!instant && !studio?.length&&!window.KINO_TRAILERS?.[key]){
    state.publicHold=true;
    if(warmTrailer?.key===trailerKey(item) && warmTrailer.vid){
      state.preparedVideo=warmTrailer.vid;
      warmTrailer.vid=null;
    }
    state.publicDeadline=false;
    state.publicFallback=false;
    limit=setTimeout(()=>{
      if(!valid())return;
      state.publicDeadline=true;
      if(!state.lookup && !activeTrailer)mountTrailerSlot(item);
    },2800);
    // Dejar pasar las fuentes locales si el Worker tarda o no está configurado.
    release=setTimeout(()=>{
      if(valid())showAfterWait();
    },previewPaths(item).length ? 170 : 190);
  }
  pending.then(rows=>{
    clearTimeout(release);
    clearTimeout(limit);
    if(!valid()){
      if(state.preparedVideo)discardVideo(state.preparedVideo);
      state.preparedVideo=null;
      return;
    }
    state.publicPending=null;
    state.publicHold=false;
    if(rows.length){
      // Si cambia el catálogo durante la reproducción, no reiniciar el vídeo actual.
      const current=activeTrailer?.item===item && activeTrailer.publicSource;
      attachPublicVideos(item,state,rows);
      if(current && !rows.some(row=>row.url===current.url))state.publicRows.push(current);
    }
    showAfterWait();
  });
  return !!state.publicHold;
}
function chooseTrailerAudio(video){
  try{
    const audio=Array.from(video.audioTracks||[]);
    const prefer=audio.find(t=>/^es[-_]ES$/i.test(t.language)) || audio.find(t=>/^es$/i.test(t.language));
    if(prefer && !prefer.enabled)prefer.enabled=true;
  }catch{}
}
// Solo los navegadores sin HLS nativo cargan esta dependencia local, y solo al reproducir.
let desktopEngine;
function playAdaptive(run){
  if(!desktopEngine)desktopEngine=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=kinoResource('kino-hls.js');
    script.onload=()=>window.Hls?.isSupported()?resolve(window.Hls):reject();
    script.onerror=()=>reject();
    document.head.appendChild(script);
  }).catch(()=>{desktopEngine=null;throw Error('HLS');});
  desktopEngine.then(Engine=>{
    if(activeTrailer!==run)return;
    const hls=run.hls=new Engine({maxBufferLength:18,maxMaxBufferLength:35,backBufferLength:6,
      startLevel:-1,abrEwmaDefaultEstimate:navigator.connection?.saveData?700000:5500000,
      enableWebVTT:false,enableCEA708Captions:false,renderTextTracksNatively:false,
      audioPreference:{lang:'es-ES'}});
    hls.on(Engine.Events.ERROR,(_,error)=>{
      if(error.fatal && activeTrailer===run)trailerFailed(run,error.type===Engine.ErrorTypes.NETWORK_ERROR);
    });
    hls.on(Engine.Events.MANIFEST_PARSED,()=>{
      if(activeTrailer===run){
        run.watchStart?.();
        startTrailerPlayback(run);
      }
    });
    hls.loadSource(run.key);
    hls.attachMedia(run.vid);
  }).catch(()=>{if(activeTrailer===run)trailerFailed(run);});
}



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

// Referencias públicas de avances comprobadas en Apple el 30/12/2026.
// Cada fila corresponde a una película de TMDB. El primer avance es el de
// España si está disponible. Conservamos las rutas devueltas por la tienda.
// El reproductor recibe el vídeo desde el proveedor al abrir la ficha.
const moviePreviews={
  11:[1977,
    ["Video82/v4/ea/81/43/ea81432b-7805-e947-e1ca-8a56b3558955/mzvf_6356495236790475754.640x362.h264lc.U.p.m4v","/es/movie/star-wars-una-nueva-esperanza/id978965566?uo=4"]],
  12:[2003,
    ["Video114/v4/d2/a6/b7/d2a6b728-a36f-864e-3724-003143a55a6c/mzvf_8082671111689625245.640x480.h264lc.U.p.m4v","/es/movie/buscando-a-nemo/id397690229?uo=4"]],
  22:[2003,
    ["Video117/v4/c3/a2/69/c3a26964-aedc-3774-04fa-c853cc66ca23/mzvf_2157716244305756938.640x480.h264lc.U.p.m4v","/es/movie/piratas-del-caribe-la-maldici%C3%B3n-de-la-perla-negra/id398159503?uo=4"]],
  58:[2006,
    ["Video118/v4/da/6e/5e/da6e5e41-af27-efeb-601e-cd09537add2e/mzvf_2412174704255389562.640x480.h264lc.U.p.m4v","/es/movie/piratas-del-caribe-el-cofre-del-hombre-muerto/id393730938?uo=4"]],
  408:[1937,
    ["Video111/v4/31/d9/2e/31d92e69-9d1c-3f4b-632d-9977dabc6b5c/mzvf_3744387360831672981.640x480.h264lc.U.p.m4v","/es/movie/blancanieves-y-los-siete-enanitos/id329159473?uo=4"]],
  411:[2005,
    ["Video221/v4/88/04/ac/8804aca8-cfa2-2692-35f6-79d96a34c2e2/mzvf_17440520948711963879.640x362.h264lc.U.p.m4v","/es/movie/las-cr%C3%B3nicas-de-narnia-el-le%C3%B3n-la-bruja-y-el-armario/id454966000?uo=4"]],
  433:[1964,
    ["Video117/v4/88/8c/ea/888cea13-0433-9e54-14ff-563f171401cf/mzvf_7553613695125151623.640x476.h264lc.U.p.m4v","/es/movie/mary-poppins/id430337770?uo=4"]],
  585:[2001,
    ["Video117/v4/4d/ad/6c/4dad6c46-b37b-9998-526f-b6c577168410/mzvf_9030773918684262776.640x480.h264lc.U.p.m4v","/es/movie/monstruos-s-a/id391284334?uo=4"]],
  812:[1992,
    ["Video111/v4/a1/0c/78/a10c78a7-957a-3701-e5a9-fb0fc0c4829e/mzvf_3211023330302626082.640x480.h264lc.U.p.m4v","/es/movie/aladdin/id489026284?uo=4"]],
  862:[1995,
    ["Video124/v4/de/0c/d1/de0cd110-5665-5bdc-3e82-6771338a3516/mzvf_4559761613633703142.640x478.h264lc.U.p.m4v","/es/movie/toy-story-juguetes/id429897164?uo=4"]],
  863:[1999,
    ["Video127/v4/2a/c5/6d/2ac56d0e-0884-7191-cd1e-b7ea3d2e5474/mzvf_5598109147670487160.640x478.h264lc.U.p.m4v","/es/movie/toy-story-2/id429924285?uo=4"]],
  920:[2006,
    ["Video127/v4/87/b3/d7/87b3d74e-f8fd-1ba4-053a-f8e2ec184996/mzvf_975286664944932455.640x480.h264lc.U.p.m4v","/es/movie/cars/id391317141?uo=4"]],
  1726:[2008,
    ["Video117/v4/66/b7/ab/66b7ab1a-207d-2edd-fe57-114978bb2e94/mzvf_657867105508868066.640x362.h264lc.U.p.m4v","/es/movie/iron-man/id389903124?uo=4"]],
  1771:[2011,
    ["Video122/v4/8e/84/64/8e84642b-58e9-89d7-a655-9327aa3a0ccc/mzvf_92039152686888444.640x362.h264lc.U.p.m4v","/es/movie/capit%C3%A1n-am%C3%A9rica-el-primer-vengador/id775713996?uo=4"]],
  1891:[1980,
    ["Video123/v4/8d/f0/9a/8df09aa7-3308-53dd-06e6-4b1534c8fd62/mzvf_17458713663224883907.640x362.h264lc.U.p.m4v","/es/movie/star-wars-el-imperio-contraataca/id975948289?uo=4"]],
  1892:[1983,
    ["Video111/v4/4b/3c/7d/4b3c7d00-4a6c-c279-ee41-e3be45096f46/mzvf_7639720545136664099.640x362.h264lc.U.p.m4v","/es/movie/star-wars-el-retorno-del-jedi/id976106311?uo=4"]],
  1893:[1999,
    ["Video111/v4/a9/38/c3/a938c323-45de-f7a3-18f1-e0571f8ba4f8/mzvf_8781175096509929985.640x362.h264lc.U.p.m4v","/es/movie/star-wars-la-amenaza-fantasma/id975117786?uo=4"]],
  1894:[2002,
    ["Video111/v4/35/81/17/358117ad-94d6-32ec-8acf-deea3caaaebb/mzvf_6790447472757239148.640x366.h264lc.U.p.m4v","/es/movie/star-wars-el-ataque-de-los-clones/id975771602?uo=4"]],
  1895:[2005,
    ["Video111/v4/b3/ea/4d/b3ea4d71-39f0-8d59-5c7a-25185a3c1658/mzvf_9080254985892486594.640x362.h264lc.U.p.m4v","/es/movie/star-wars-la-venganza-de-los-sith/id975924314?uo=4"]],
  2062:[2007,
    ["Video211/v4/fe/9b/6e/fe9b6e13-e852-6ea8-2bec-fd0e7d6f1720/mzvf_15093898394389459305.640x356.h264lc.U.p.m4v","/es/movie/ratatouille/id469344102?uo=4"]],
  8587:[1994,
    ["Video127/v4/84/33/e3/8433e3c0-8780-8b91-8b17-049e1ee38612/mzvf_7825750086402246761.640x480.h264lc.U.p.m4v","/es/movie/el-rey-le%C3%B3n/id447986771?uo=4"]],
  9325:[1967,
    ["Video117/v4/78/e5/c8/78e5c8dc-2942-b999-693b-e0c154a8b14b/mzvf_1909731464941929170.640x480.h264lc.U.p.m4v","/es/movie/el-libro-de-la-selva-1967/id694522573?uo=4"]],
  9806:[2004,
    ["Video127/v4/93/c6/da/93c6da1c-8d20-1134-6993-22635e1c8862/mzvf_3313361596669200040.640x480.h264lc.U.p.m4v","/es/movie/los-incre%C3%ADbles/id400591765?uo=4"]],
  10020:[1991,
    ["Video127/v4/8c/15/63/8c1563d7-e5a6-bed9-a7b5-6f7f0be4939c/mzvf_3277036044800763136.640x480.h264lc.U.p.m4v","/es/movie/la-bella-y-la-bestia-1991/id402475819?uo=4"]],
  10138:[2010,
    ["Video111/v4/65/24/c2/6524c211-ed1f-fa3f-e6e9-c76467a29cc1/mzvf_818207230101681533.640x362.h264lc.U.p.m4v","/es/movie/iron-man-2/id774364233?uo=4"]],
  10140:[2010,
    ["Video118/v4/86/61/2c/86612c18-1dbd-0ea8-c721-400ae6b910a5/mzvf_3320806298892031072.640x480.h264lc.U.p.m4v","/es/movie/las-cr%C3%B3nicas-de-narnia-la-traves%C3%ADa-del-viajero-del-alba/id416286052?uo=4"]],
  10144:[1989,
    ["Video117/v4/ff/99/df/ff99df7b-8776-757b-88a0-9727eaf31f33/mzvf_2987875327226557475.640x478.h264lc.U.p.m4v","/es/movie/la-sirenita-1989/id686390442?uo=4"]],
  10193:[2010,
    ["Video117/v4/ba/07/fe/ba07fe5b-3996-be26-5811-555d29e8e743/mzvf_3203073274293704378.640x478.h264lc.U.p.m4v","/es/movie/toy-story-3/id403689230?uo=4"]],
  10198:[2009,
    ["Video127/v4/7c/a5/48/7ca54819-3d33-513e-f9af-2d340bcc411d/mzvf_2324977831216748087.640x480.h264lc.U.p.m4v","/es/movie/tiana-y-el-sapo/id398417672?uo=4"]],
  10340:[1955,
    ["Video127/v4/b1/c1/68/b1c16840-61b7-75a3-dfa6-ce9fd4458729/mzvf_3365030433572567786.640x478.h264lc.U.p.m4v","/es/movie/la-dama-y-el-vagabundo/id484815304?uo=4"]],
  10545:[1996,
    ["Video127/v4/0f/45/40/0f454045-7b74-f5cc-b7aa-9524a8300fb9/mzvf_2903733527491672735.640x460.h264lc.U.p.m4v","/es/movie/el-jorobado-de-notre-dame/id574958508?uo=4"]],
  10567:[2000,
    ["Video118/v4/85/e7/2e/85e72e2d-4a90-16f0-e2ef-75630f2e01a7/mzvf_8205381437897404935.640x466.h264lc.U.p.m4v","/es/movie/dinosaurio/id296353403?uo=4"]],
  10674:[1998,
    ["Video114/v4/f3/13/ad/f313ad5e-0dc9-ab7f-42de-2391b6073491/mzvf_8493493087377620044.640x460.h264lc.U.p.m4v","/es/movie/mulan/id472589778?uo=4"]],
  10693:[1953,
    ["Video117/v4/1a/c4/8c/1ac48cff-fc6d-5f95-288f-295e42b549a6/mzvf_1840904450029602905.640x480.h264lc.U.p.m4v","/es/movie/peter-pan/id580575127?uo=4"]],
  10882:[1959,
    ["Video111/v4/98/92/6a/98926a15-728b-9b6d-981e-8a98d316294e/mzvf_2592974470245015892.640x332.h264lc.U.p.m4v","/es/movie/la-bella-durmiente/id903970828?uo=4"]],
  10898:[2000,
    ["Video117/v4/38/8c/fc/388cfcd8-be5d-2f1b-b1c0-c136e4718bef/mzvf_8286661634364850969.640x478.h264lc.U.p.m4v","/es/movie/la-sirenita-2-regreso-al-mar/id702631604?uo=4"]],
  10957:[1985,
    ["Video211/v4/d3/0e/83/d30e831f-fef2-7ade-ed39-613c3e03a37b/mzvf_5419202451265941520.640x362.h264lc.U.p.m4v","/es/movie/el-caldero-m%C3%A1gico/id350571369?uo=4"]],
  11224:[1950,
    ["Video114/v4/23/c8/46/23c84626-eec5-8720-b0ff-a3779c07dcf4/mzvf_1605035571151345767.640x480.h264lc.U.p.m4v","/es/movie/la-cenicienta/id552218265?uo=4"]],
  11360:[1941,
    ["Video127/v4/a6/7b/5d/a67b5dab-1e43-d4e3-e939-4c2a43d44bd6/mzvf_4254626576755867864.640x480.h264lc.U.p.m4v","/es/movie/dumbo/id611730138?uo=4"]],
  11886:[1973,
    ["Video118/v4/72/89/f4/7289f4e7-5096-e0a1-ef1e-7e8e0ea768ca/mzvf_2855407602629887749.640x480.h264lc.U.p.m4v","/es/movie/robin-hood/id464040608?uo=4"]],
  12092:[1951,
    ["Video127/v4/76/c3/dd/76c3dd45-3a21-1d65-6ad6-ab8aa754cedd/mzvf_2516889091457406011.640x480.h264lc.U.p.m4v","/es/movie/alicia-en-el-pa%C3%ADs-de-las-maravillas-1951/id419264753?uo=4"]],
  12230:[1961,
    ["Video/7d/06/38/mzm.qckclnmd..640x480.h264lc.d2.p.m4v","/es/movie/101-d%C3%A1lmatas/id556314119?uo=4"]],
  14160:[2009,
    ["Video127/v4/3a/f5/82/3af58254-9ec1-194e-1e81-7e1725bed942/mzvf_7481615744885013749.640x480.h264lc.U.p.m4v","/es/movie/up-2009/id392166920?uo=4"]],
  20526:[2010,
    ["Video117/v4/72/54/63/72546308-9bec-21f8-e34b-5d928588526a/mzvf_5299187210044275706.640x354.h264lc.U.p.m4v","/es/movie/tron-legacy/id423520907?uo=4"]],
  24428:[2012,
    ["Video124/v4/e7/66/1f/e7661f5e-48b6-354b-9c44-1c2746718e8b/mzvf_4926062014291220405.640x458.h264lc.U.p.m4v","/es/movie/los-vengadores/id543024443?uo=4"]],
  36657:[2000,
    ["Video128/v4/cf/10/79/cf1079e0-5e91-8a0e-9d01-98e2143a9221/mzvf_8642356056760845080.640x362.h264lc.U.p.m4v","/es/movie/x-men/id399566082?uo=4"]],
  38757:[2010,
    ["Video127/v4/e2/58/d1/e258d1ab-0c93-0159-5529-54f3043f6652/mzvf_1413860130063182284.640x480.h264lc.U.p.m4v","/es/movie/enredados-2010/id433121820?uo=4"]],
  49013:[2011,
    ["Video127/v4/ae/01/b5/ae01b51b-7ef1-ced1-90a0-29cc2235d21b/mzvf_2996189554768440585.640x354.h264lc.U.p.m4v","/es/movie/cars-2/id463103030?uo=4"]],
  62177:[2012,
    ["Video111/v4/86/23/6f/86236ff1-eebe-1945-597d-cf0b4b60e0dd/mzvf_8889021686421464095.640x354.h264lc.U.p.m4v","/es/movie/brave-indomable/id570378728?uo=4"]],
  62211:[2013,
    ["Video127/v4/a0/a2/73/a0a27362-e757-11b6-176a-77cb30103606/mzvf_8440773877219339058.640x480.h264lc.U.p.m4v","/es/movie/monstruos-university/id690300430?uo=4"]],
  99861:[2015,
    ["Video111/v4/d5/da/8e/d5da8e10-902b-d311-35b6-7cebd73b331b/mzvf_2792075868834789136.640x352.h264lc.U.p.m4v","/es/movie/vengadores-la-era-de-ultr%C3%B3n/id984212442?uo=4"]],
  102651:[2014,
    ["Video117/v4/e8/36/ff/e836fff8-3dd3-542a-0b60-2e296cab47ab/mzvf_4650297475336747421.640x354.h264lc.U.p.m4v","/es/movie/mal%C3%A9fica/id876761326?uo=4"]],
  102899:[2015,
    ["Video122/v4/f2/fa/49/f2fa4936-3b92-b553-d5dd-48352e666505/mzvf_1179459021865599694.640x458.h264lc.U.p.m4v","/es/movie/ant-man/id1012791308?uo=4"]],
  109445:[2013,
    ["Video122/v4/b7/14/91/b71491e8-b5fe-adbb-d3b9-66df79a2901a/mzvf_4531731488613321904.640x378.h264lc.U.p.m4v","/es/movie/frozen-el-reino-del-hielo/id788315355?uo=4"]],
  118340:[2014,
    ["Video127/v4/00/07/1b/00071b21-f4a9-538c-c749-954444f6077f/mzvf_8573089229216317977.640x354.h264lc.U.p.m4v","/es/movie/guardianes-de-la-galaxia/id900226030?uo=4"]],
  140607:[2015,
    ["Video118/v4/c3/7f/63/c37f6387-7091-99a7-6442-0c67d6782528/mzvf_416975726776714706.640x354.h264lc.U.p.m4v","/es/movie/star-wars-el-despertar-de-la-fuerza/id1064334572?uo=4"]],
  150540:[2015,
    ["Video91/v4/3d/2d/de/3d2dde19-3441-e6da-bc5c-928aa747f792/mzvf_7858660806289911963.640x478.h264lc.U.p.m4v","/es/movie/del-rev%C3%A9s-inside-out/id1015128362?uo=4"]],
  150689:[2015,
    ["Video111/v4/86/dd/33/86dd3396-151a-2797-de30-74d8935463f6/mzvf_5838284522481879389.640x354.h264lc.U.p.m4v","/es/movie/cenicienta-2015/id971358402?uo=4"]],
  166426:[2017,
    ["Video117/v4/4b/66/ef/4b66ef28-5950-5422-53ae-7977b06de891/mzvf_4268426205794655326.640x356.h264lc.U.p.m4v","/es/movie/piratas-del-caribe-la-venganza-de-salazar/id1234761223?uo=4"]],
  177572:[2014,
    ["Video111/v4/4c/0c/a0/4c0ca010-f70a-58c6-9d62-4f834cee520f/mzvf_8202802885781592651.640x356.h264lc.U.p.m4v","/es/movie/big-hero-6/id932589457?uo=4"]],
  181808:[2017,
    ["Video118/v4/9c/46/f1/9c46f1b6-8880-9dd0-dc8e-4571954b0072/mzvf_2736318376415560633.640x356.h264lc.U.p.m4v","/es/movie/star-wars-los-%C3%BAltimos-jedi/id1316742816?uo=4"]],
  181812:[2019,
    ["Video126/v4/c6/a5/fd/c6a5fdf6-874c-7e35-afb9-e18c9d81ac4d/mzvf_11135504321939042184.640x356.h264lc.U.p.m4v","/es/movie/star-wars-el-ascenso-de-skywalker/id1490521180?uo=4"]],
  241259:[2016,
    ["Video122/v4/11/29/d8/1129d8d7-754e-5698-9bdc-f035252381c9/mzvf_6798243955483140923.640x460.h264lc.U.p.m4v","/es/movie/alicia-a-trav%C3%A9s-del-espejo-2016/id1113068581?uo=4"]],
  260513:[2018,
    ["Video125/v4/78/c4/50/78c450c0-dfbd-7986-cb24-4d6f373066f0/mzvf_9190414724685263115.640x356.h264lc.U.p.m4v","/es/movie/los-incre%C3%ADbles-2/id1408260258?uo=4"]],
  260514:[2017,
    ["Video127/v4/ed/34/45/ed34458e-d0ec-474a-900f-da8b660a76d6/mzvf_5557693648603323618.640x356.h264lc.U.p.m4v","/es/movie/cars-3/id1249595328?uo=4"]],
  269149:[2016,
    ["Video118/v4/0e/e1/1f/0ee11f17-4177-71f1-fade-506f0abfc001/mzvf_7993103451493559133.640x356.h264lc.U.p.m4v","/es/movie/zootr%C3%B3polis/id1082070470?uo=4"]],
  271110:[2016,
    ["Video128/v4/59/1e/d4/591ed485-ef5a-d476-249d-2d754c07bfe8/mzvf_1507914863370047120.640x354.h264lc.U.p.m4v","/es/movie/capit%C3%A1n-am%C3%A9rica-civil-war/id1104012532?uo=4"]],
  277834:[2016,
    ["Video122/v4/e5/dd/eb/e5ddebb8-3e43-b9d5-c6e5-7aed746a19e9/mzvf_5885523039607983595.640x356.h264lc.U.p.m4v","/es/movie/vaiana/id1176745562?uo=4"]],
  278927:[2016,
    ["Video111/v4/00/fe/a3/00fea31e-7a94-6603-c4e1-80c14336e4f3/mzvf_1784776853826529026.640x460.h264lc.U.p.m4v","/es/movie/el-libro-de-la-selva-the-jungle-book-2016/id1099361947?uo=4"]],
  283995:[2017,
    ["Video122/v4/86/57/e3/8657e356-d347-abc6-cd02-56652da69168/mzvf_5406897593515857346.640x354.h264lc.U.p.m4v","/es/movie/guardianes-de-la-galaxia-vol-2/id1226201484?uo=4"]],
  284052:[2016,
    ["Video111/v4/60/e8/ce/60e8ce8f-1745-e7ff-4ecd-0595df9d983e/mzvf_904175967592060672.640x354.h264lc.U.p.m4v","/es/movie/doctor-strange-doctor-extra%C3%B1o/id1164767283?uo=4"]],
  284053:[2017,
    ["Video128/v4/8f/4b/a3/8f4ba32d-2753-88e5-0eb6-01c5a9fea297/mzvf_1729931906412836558.640x354.h264lc.U.p.m4v","/es/movie/thor-ragnarok/id1296377014?uo=4"]],
  284054:[2018,
    ["Video118/v4/50/5b/1d/505b1de3-095f-5c0d-d841-7aa76650495f/mzvf_7817404457359592786.640x356.h264lc.U.p.m4v","/es/movie/black-panther-2018/id1342077359?uo=4"]],
  299534:[2019,
    ["Video123/v4/47/f8/9c/47f89c2b-2ff9-7266-8dce-d41b46455c7b/mzvf_1638738649977107834.640x354.h264lc.U.p.m4v","/es/movie/marvel-studios-vengadores-endgame/id1459467748?uo=4"]],
  299536:[2018,
    ["Video118/v4/2c/d8/85/2cd8850d-8d6e-8f5c-0ac3-4dacfc2b7c06/mzvf_3629800135001297926.640x354.h264lc.U.p.m4v","/es/movie/vengadores-infinity-war/id1370714709?uo=4"]],
  299537:[2019,
    ["Video114/v4/b2/f5/aa/b2f5aacc-0d60-58db-6615-51449dc5705d/mzvf_4813828428363812988.640x356.h264lc.U.p.m4v","/es/movie/marvel-studios-capitana-marvel/id1453943527?uo=4"]],
  301528:[2019,
    ["Video113/v4/3a/59/4e/3a594ea2-fda1-c570-567c-8fb7153a5709/mzvf_7063024959654548700.640x356.h264lc.U.p.m4v","/es/movie/toy-story-4/id1467481743?uo=4"]],
  321612:[2017,
    ["Video111/v4/f2/05/be/f205be29-cccb-04e5-4ce3-e5c8dd9bc2b0/mzvf_4892168244139866617.640x356.h264lc.U.p.m4v","/es/movie/la-bella-y-la-bestia-beauty-and-the-beast-2017/id1211011757?uo=4"]],
  330457:[2019,
    ["Video113/v4/4f/c6/4f/4fc64f74-4666-f3f1-156d-2e78ca5f84f5/mzvf_6436651834527933465.640x354.h264lc.U.p.m4v","/es/movie/frozen-ii/id1487022584?uo=4"]],
  330459:[2016,
    ["Video118/v4/d3/1a/9b/d31a9b16-1202-1f2c-88d2-25d3fdb60928/mzvf_5959062564949122435.640x356.h264lc.U.p.m4v","/es/movie/rogue-one-una-historia-de-star-wars/id1181245985?uo=4"]],
  337401:[2020,
    ["Video123/v4/78/2a/12/782a12cd-a377-02e3-27b0-6cdd62f59446/mzvf_4368327271453992754.640x354.h264lc.U.p.m4v","/es/movie/mul%C3%A1n-2020/id1502507171?uo=4"]],
  337404:[2021,
    ["Video115/v4/d1/a3/03/d1a303b5-4733-d73d-78f4-83acb4d1783a/mzvf_2142594631272944994.640x460.h264lc.U.p.m4v","/es/movie/cruella/id1570754570?uo=4"]],
  348350:[2018,
    ["Video128/v4/05/50/b6/0550b674-8ba6-1f2d-2bee-025eb99a2990/mzvf_5824426652358855006.640x356.h264lc.U.p.m4v","/es/movie/han-solo-una-historia-de-star-wars/id1383512298?uo=4"]],
  354912:[2017,
    ["Video118/v4/bb/15/e6/bb15e66f-1958-d1a4-f026-754efa2dad2c/mzvf_7469407364904788273.640x356.h264lc.U.p.m4v","/es/movie/coco-2017/id1314767731?uo=4"]],
  363088:[2018,
    ["Video115/v4/19/d1/8f/19d18f99-186a-1f82-b36a-eb6225c1c2fc/mzvf_3702232232123447858.640x354.h264lc.U.p.m4v","/es/movie/ant-man-y-la-avispa/id1400568862?uo=4"]],
  404368:[2018,
    ["Video128/v4/ad/da/3e/adda3ed5-027e-e2c0-01c1-ca4c592ceaeb/mzvf_1946888631120448145.640x358.h264lc.U.p.m4v","/es/movie/ralph-rompe-internet/id1442179518?uo=4"]],
  420809:[2019,
    ["Video113/v4/e0/bb/28/e0bb288c-e14b-2cd2-d627-0a214bced7e2/mzvf_2964033589302586584.640x354.h264lc.U.p.m4v","/es/movie/mal%C3%A9fica-maestra-del-mal/id1486719443?uo=4"]],
  420817:[2019,
    ["Video113/v4/d1/47/ca/d147ca4a-415e-0ac5-d41d-10f09c00f181/mzvf_7394437125465309870.640x356.h264lc.U.p.m4v","/es/movie/aladd%C3%ADn/id1463241692?uo=4"]],
  420818:[2019,
    ["Video123/v4/8a/56/5f/8a565fa4-d64d-a997-853c-bc960a1cdef6/mzvf_16685557450189116155.640x460.h264lc.U.p.m4v","/es/movie/el-rey-le%C3%B3n-2019/id1471158118?uo=4"]],
  497698:[2021,
    ["Video125/v4/1b/02/32/1b023277-04be-cf14-3ff6-292dda10eb9f/mzvf_9473104119630567039.640x356.h264lc.U.p.m4v","/es/movie/viuda-negra-2021/id1576800823?uo=4"]],
  505642:[2022,
    ["Video113/v4/4d/6e/f3/4d6ef330-f12c-d7a1-3238-8839bef538cd/mzvf_10724017879654400528.640x354.h264lc.U.p.m4v","/es/movie/black-panther-wakanda-forever/id1664238601?uo=4"]],
  508442:[2020,
    ["Video114/v4/7c/3a/c3/7c3ac3b2-04de-f6e9-1886-229758642c7e/mzvf_13671097989144393007.640x356.h264lc.U.p.m4v","/es/movie/soul-2020/id1555179834?uo=4"]],
  508943:[2021,
    ["Video125/v4/7b/b7/67/7bb767dd-823c-ce4f-7775-9b08d32037fc/mzvf_16441984233825412426.640x460.h264lc.U.p.m4v","/es/movie/luca/id1575528339?uo=4"],
    ["Video125/v4/89/98/48/899848ef-9736-035b-2566-ce851b66fc87/mzvf_11480184800567400802.640x460.h264lc.U.p.m4v","/us/movie/luca/id1573868033?uo=4"]],
  508947:[2022,
    ["Video122/v4/c3/f3/23/c3f32365-ed0d-dcd4-3e2c-6735b11eeb0d/mzvf_8465660022878316077.640x460.h264lc.U.p.m4v","/es/movie/red/id1615758494?uo=4"]],
  527774:[2021,
    ["Video114/v4/6e/ec/a4/6eeca414-de24-c0e2-f5c5-d1597555ea5f/mzvf_15489252796226656908.640x356.h264lc.U.p.m4v","/es/movie/raya-y-el-%C3%BAltimo-drag%C3%B3n/id1558270034?uo=4"]],
  552524:[2025,
    ["Video221/v4/72/c1/89/72c189a3-6155-aafa-fd2f-4111db5e5887/mzvf_7022833946971487180.640x356.h264lc.U.p.m4v","/es/movie/lilo-y-stitch-2025/id1821533546?uo=4"]],
  566525:[2021,
    ["Video125/v4/b2/e1/43/b2e1433a-47c6-8dcd-9950-70a3547dd926/mzvf_1123930579568285089.640x356.h264lc.U.p.m4v","/es/movie/shang-chi-y-la-leyenda-de-los-diez-anillos/id1589882897?uo=4"]],
  568124:[2021,
    ["Video116/v4/ff/bd/3b/ffbd3b95-5455-04c4-fb2b-408e99d15f70/mzvf_11355731316650660096.640x460.h264lc.U.p.m4v","/es/movie/encanto/id1599426420?uo=4"],
    ["Video116/v4/f7/03/97/f7039795-c984-8ae6-ad5d-e933153fdbd2/mzvf_3224810153368152706.640x460.h264lc.U.p.m4v","/us/movie/encanto/id1598277918?uo=4"]],
  616037:[2022,
    ["Video122/v4/6f/b1/12/6fb112ad-ea4f-923a-d124-cd1b4536b138/mzvf_5585590861113212758.640x354.h264lc.U.p.m4v","/es/movie/thor-love-and-thunder/id1640404639?uo=4"]],
  640146:[2023,
    ["Video116/v4/b9/05/df/b905df96-2ebf-dd0e-eba4-2cee6b796f15/mzvf_10444197965147293228.640x354.h264lc.U.p.m4v","/es/movie/ant-man-y-la-avispa-quantuman%C3%ADa/id1679465516?uo=4"]],
  718789:[2022,
    ["Video112/v4/a4/e7/28/a4e72853-ca7a-b5d5-5595-6da4959de5e1/mzvf_4961367762429238396.640x356.h264lc.U.p.m4v","/es/movie/lightyear/id1635914223?uo=4"],
    ["Video112/v4/30/62/e8/3062e8ba-d3a3-f545-4eca-45ba074b4ea1/mzvf_5023791881812592043.640x356.h264lc.U.p.m4v","/us/movie/lightyear/id1633248393?uo=4"]],
  762509:[2024,
    ["Video221/v4/4a/8d/51/4a8d51f4-5af6-3289-8fea-e420ac317068/mzvf_11876662388155262586.640x460.h264lc.U.p.m4v","/es/movie/mufasa-el-rey-le%C3%B3n/id1791968497?uo=4"],
    ["Video211/v4/85/61/d1/8561d133-343f-e773-9f10-0c87adf05beb/mzvf_12643801738112292300.640x460.h264lc.U.p.m4v","/us/movie/mufasa-the-lion-king/id1791898054?uo=4"]],
  877269:[2022,
    ["Video123/v4/fa/43/76/fa4376c7-e1ad-c541-f460-872c54493d47/mzvf_11076099501530185839.640x356.h264lc.U.p.m4v","/es/movie/mundo-extra%C3%B1o/id1658219438?uo=4"]],
  976573:[2023,
    ["Video116/v4/db/f7/a7/dbf7a728-79ae-da2b-025b-9e409cdf7e22/mzvf_2464299636235815866.640x460.h264lc.U.p.m4v","/us/movie/elemental-2023/id1698469400?uo=4"]],
  1022787:[2025,
    ["Video211/v4/9c/b3/77/9cb37713-f41b-4d30-3614-09898e581de3/mzvf_5383085106469314015.640x356.h264lc.U.p.m4v","/us/movie/elio/id1829021601?uo=4"]],
  1022789:[2024,
    ["Video211/v4/8f/c2/98/8fc29874-7aee-9fff-d201-973d247722fc/mzvf_7845241616432269394.640x356.h264lc.U.p.m4v","/es/movie/del-rev%C3%A9s-2-inside-out-2/id1760145675?uo=4"]],
  1022796:[2023,
    ["Video116/v4/90/a9/e3/90a9e386-4e05-b169-3b55-3c7a74e93d8c/mzvf_13981416374774493782.640x334.h264lc.U.p.m4v","/es/movie/wish-el-poder-de-los-deseos/id1725249823?uo=4"]],
  1084242:[2025,
    ["Video211/v4/32/09/c6/3209c616-61f1-ea50-7450-84a18d0ae472/mzvf_11683030789863370480.640x354.h264lc.U.p.m4v","/es/movie/zootr%C3%B3polis-2/id1867765945?uo=4"],
    ["Video211/v4/1f/0a/b1/1f0ab1e8-2fb0-b0b4-246e-f7c5ab74b3fd/mzvf_9393072777586339824.640x354.h264lc.U.p.m4v","/us/movie/zootopia-2/id1865454726?uo=4"]],
  1084244:[2026,
    ["Video211/v4/fc/34/a3/fc34a3e1-e657-c66d-af41-a24883f66146/mzvf_7405535049965917354.640x460.h264lc.U.p.m4v","/es/movie/toy-story-5/id6795511180?uo=4"],
    ["Video221/v4/ae/d5/74/aed57466-2407-4460-8254-4f6f67b749b4/mzvf_17611669161972179743.640x458.h264lc.U.p.m4v","/us/movie/toy-story-5/id6791110621?uo=4"]],
  1228710:[2026,
    ["Video211/v4/e6/91/c5/e691c591-e3b6-2f53-28bb-5e7d1fcac2f7/mzvf_1939424953798639794.640x356.h264lc.U.p.m4v","/es/movie/star-wars-the-mandalorian-and-grogu/id6784284383?uo=4"],
    ["Video211/v4/cd/6d/df/cd6ddfcb-f476-8ecd-de58-efb3668a082d/mzvf_6345837579945100686.640x356.h264lc.U.p.m4v","/us/movie/star-wars-the-mandalorian-and-grogu/id6783861554?uo=4"]],
  1241982:[2024,
    ["Video221/v4/37/02/a8/3702a8cf-8898-6e80-bf94-109c5492e9ee/mzvf_18293518987365215239.640x426.h264lc.U.p.m4v","/es/movie/vaiana-2/id1790686239?uo=4"],
    ["Video221/v4/ee/10/57/ee105713-3380-9bc4-a70d-324583fdd0cc/mzvf_9018770441764267861.640x426.h264lc.U.p.m4v","/us/movie/moana-2/id1787453816?uo=4"]],
  1327819:[2026,
    ["Video221/v4/28/ac/5e/28ac5e2f-f9b3-6388-1ea4-30e0ca543bc4/mzvf_441363603407039213.640x460.h264lc.U.p.m4v","/es/movie/hoppers/id1890647802?uo=4"],
    ["Video221/v4/f9/2a/01/f92a01e9-0333-19f0-b216-d6e946747c5b/mzvf_17191174843772804073.640x460.h264lc.U.p.m4v","/us/movie/hoppers/id1889443764?uo=4"]]
};
// Fichas antiguas sin identificador. Solo se elige el avance cuando coinciden
// el año completo y el título. Nunca se escribe el ID inferido en la biblioteca.
const legacyMoviePreview = new Map([
  [1084244, ['Toy Story 5']],
  [1228710, ['Star Wars: The Mandalorian and Grogu', 'Star Wars: The Mandalorian y Grogu',
             'The Mandalorian & Grogu', 'The Mandalorian y Grogu']],
  [109445, ['Frozen', 'Frozen: El reino del hielo', 'Frozen: Una aventura congelada']],
  [1241982, ['Vaiana 2', 'Moana 2']],
  [1022789, ['Del revés 2', 'Del revés 2 (Inside Out 2)', 'Inside Out 2', 'Intensa-Mente 2', 'Intensamente 2']],
  [863, ['Toy Story 2', 'Toy Story 2: Los juguetes vuelven a la carga']]
].flatMap(([id,names])=>names.map(name=>[moviePreviews[id][0]+'/'+movieTitleKey(name),id])));
function previewPaths(item) {
  if (item?.type!=='m') return [];
  let id=item.tmdbId;
  if (!id) id=legacyMoviePreview.get(String(item.year).trim()+'/'+movieTitleKey(item.title));
  if (!validTmdbId(id)) return [];
  const group=moviePreviews[id];
  const year=parseInt(item.year,10);
  if (!group || (year && Math.abs(year-group[0])>1))return [];
  return group.slice(1);
}
const previewAddress=path=>'https://video-ssl.itunes.apple.com/itunes-assets/'+path;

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
    if (Number(id) === 931285) studio.reverse();
  }
  const previews=previewPaths(item).map(([path])=>previewAddress(path));
  const state=trailerSession(item);
  const remote=state.publicKey===key ? state.publicRows||[] : [];
  const urls=remote.map(r=>r.url);
  // Mantener las alternativas directas locales al final. No persistir estas URL en la ficha.
  const choices=[...custom,...urls,...studio,...previews,...trailerUrls(item)];
  return [...new Set(choices)].filter(url=>!state.failed.has(url) && !failedRecently(item,url) &&
    (supportedMedia(url) || (canLoadHLS && urls.includes(url) && /\.m3u8(?:[?#]|$)/i.test(url))));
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
  if(!nativeHLS && /\.m3u8(?:[?#]|$)/i.test(url))vid.dataset.adaptive='1';
  else vid.src = url;
  return vid;
}

function discardVideo(vid) {
  if (!vid) return;
  vid.onloadedmetadata = vid.onresize = vid.onerror = vid.onloadeddata = vid.onplaying = vid.onclick = vid.onkeydown = null;
  vid.ontouchstart = vid.ontouchend = vid.onprogress = null;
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
    run.hls?.destroy();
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
    if (run !== activeTrailer || run.attempt !== attempt) return;
    if (err.name === 'AbortError') {
      // WebKit puede interrumpir play() al mover un vídeo precargado a la ficha.
      if (vid.paused && run.host.isConnected) syncNativeControl(run,true);
      return;
    }
    if (err.name === 'NotSupportedError') return trailerFailed(run,vid.error?.code===2);
    if (!vid.muted) {
      state.muted = vid.muted = true;
      return startTrailerPlayback(run);
    }
    syncNativeControl(run,true);
  });
}


function trailerFailed(run,temporary=false) {
  if (run !== activeTrailer || ed !== run.item) return;
  const {state,key,item}=run;
  if (temporary && run.linked && !state.restart?.has(key) && navigator.onLine!==false) {
    // Solo una reconexión por URL y ficha. Desechar también el elemento de vídeo.
    (state.restart ||= new Set()).add(key);
    state.choice=key;
    stopTrailer();
    mountTrailerSlot(item);
    return;
  }
  state.failed.add(key);
  // Un corte de red no debe impedir el siguiente intento al reabrir la ficha.
  if (!temporary && !run.linked) forgetBadSource(item,key);
  if (run.publicSource && !temporary) {
    publicVideos.delete(catalogKey(item));
    archiveReference(catalogKey(item),[]);
  }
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
  vid.onloadedmetadata = () => {chooseTrailerAudio(vid);adapt();};
  vid.onresize = adapt;
  if (vid.readyState >= 1) adapt();
  vid.onloadeddata = ready;
  vid.onplaying = () => {
    ready();
    syncNativeControl(run,false);
  };
  vid.onerror = () => { if (vid.error) trailerFailed(run,vid.error.code===2); };
  vid.muted = state.muted;
  if (vid.readyState >= 2) ready();
  else {
    const limited=navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '');
    // Si la lista HLS no responde, probar el archivo directo de esta misma ficha.
    const backup=run.publicSource?.hls && previewPaths(item).length;
    const timeout=limited?7000:run.linked?6000:backup?2600:3600;
    let start,progress;
    vid.onprogress=()=>{progress=performance.now();};
    const check=()=>{
      if(run!==activeTrailer || run.blocked)return;
      if(vid.readyState>=2)return ready();
      // iOS puede suspender el vídeo al apagar la pantalla o cambiar de app.
      if(document.hidden)return run.watchStart();
      const elapsed=performance.now()-start;
      const moving=performance.now()-progress<2500;
      const next=directTrailers(item).length>1 || inlineChoices(item).some(c=>!c.clip);
      if (elapsed>=14000 || (!moving && ((next && !vid.readyState) || elapsed>=8500))) {
        return trailerFailed(run,true);
      }
      run.timer=setTimeout(check,1000);
    };
    run.watchStart=()=>{
      clearTimeout(run.timer);
      start=progress=performance.now();
      run.timer=setTimeout(check,timeout);
    };
    run.watchStart();
  }
  if(vid.dataset.adaptive)playAdaptive(run);
  else startTrailerPlayback(run);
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
  return !window.kinoLaunch && !ed && curUser && ownTab() && !document.hidden && !$('#kx') && navigator.onLine &&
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
  if(intent && !warm.publicTask && catalogKey(item)){
    const ref=catalogKey(item);
    quickPublic(warm.item,trailerSession(warm.item),ref);
    warm.publicTask=getPublicVideos(ref).then(rows=>{
      if(warm!==warmTrailer || !allowWarmup() || catalogKey(warm.item)!==ref)return;
      const state=trailerSession(warm.item);
      state.publicKey=ref;
      if(rows.length){
        attachPublicVideos(warm.item,state,rows);
        if(warm.intent && !warm.vid)prepare();
      }
    });
  }
  if (warm.vid && !warm.vid.error) {
    if (intent)warm.vid.preload='auto';
    return;
  }
  const prepare=()=>{
    if (warm!==warmTrailer || !allowWarmup())return;
    if (warm.vid?.error) {
      // Un fallo de precarga en segundo plano no invalida el intento visible.
      discardVideo(warm.vid);
      warm.vid=null;
    }
    if (warm.vid)return;
    const source=availableTrailer(item);
    if(source)applyTrailers(warm.item,source);
    const url=directTrailers(warm.item)[0];
    const adaptive=/\.m3u8(?:[?#]|$)/i.test(url);
    if(!url || (adaptive && (!nativeHLS || !warm.intent)) ||
       (kinoVideoBase && catalogKey(item) && previewPaths(item).length && !studioTrailers[item.type+'/'+item.tmdbId] &&
        !adaptive && !knownVideos(catalogKey(item))))return;
    warm.vid=trailerVideo(url,warm.intent && !adaptive?'auto':'metadata');
    warm.vid.onloadeddata=()=>{if(warm.vid)warm.vid.preload='metadata';};
  };
  prepare();
  if (warm.vid || !intent || trailerSession(warm.item).publicRows?.length)return;
  // Evitar incluso la conexión al reproductor externo antes de agotar los directos.
  if (warm.pending)return;
  warm.pending=true;
  warmReferences([item],curUser.id).then(prepare);
  if (item.type!=='m')return;
  // Si el dedo sigue sobre la tarjeta, consultar solo sus IDs. El trabajo
  // en primer plano reutiliza la misma promesa aunque se abra antes la ficha.
  // Un toque breve no obliga a descargar el índice si el Worker ya ha contestado.
  setTimeout(()=>{
    if(warm!==warmTrailer || !allowWarmup() || !warm.intent || warm.vid || trailerSession(warm.item).publicRows?.length)return;
    (movieStoreIds(item).length ? Promise.resolve() : readMovieIndex()).then(async()=>{
    if (warm!==warmTrailer || !allowWarmup() || warm.vid || !movieStoreIds(item).length)return;
    await lookupMovieRows([item],recentMovie(item)?.market || 'es',true);
    prepare();
    }).catch(()=>{});
  },120);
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
    // Solo leer metadatos locales en reposo. No descargar vídeos al desplazarse.
    const visible = [];
    for (const card of document.querySelectorAll('#v [data-tr-id]')) {
      const box = card.getBoundingClientRect();
      if (box.top >= innerHeight || visible.length >= 10) break;
      if (box.bottom > 40 && box.width) visible.push(card.dataset.trId);
    }
    if (!visible.length) return;
    const ids=new Set(visible);
    const cards=D.filter(item=>ids.has(String(item.id)));
    visibleMovies=cards.filter(x=>x.type==='m' && catalogKey(x));
    restoreReferences();
    warmReferences(cards,curUser.id).catch(()=>{});
  }, 190);
}

window.addEventListener('scroll', scheduleTrailerWarmup, { passive: true });
window.addEventListener('kino:opened',scheduleTrailerWarmup,{once:true});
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
    const timer = setTimeout(() => finish(null, true), 8500);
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

// Lanzamientos con identificadores de tienda cotejados con la obra de TMDB.
// La primera referencia es la española cuando está disponible. Se incluyen
// las ediciones anteriores para que una apertura en frío no espere al índice.
// No se almacenan vídeos ni se construyen URL de vídeo a partir de estos ID.
const disneyEditions={
  12:{"year":2003,"original":"Finding Nemo","ids":[397690229,255295077,306471269,369847247,463928318,538636146,540850427,543885503,572522886,575205145,1280775727]},
  585:{"year":2001,"original":"Monsters, Inc.","ids":[391284334,265727985,295089383,311842235,368727161,393763536,473953514,531636109,546997018,547023003,547024925,635006488]},
  862:{"year":1995,"original":"Toy Story","ids":[429897164,188703840,354863954,378346225,395487838,463220726,524621078,550055361,631827661]},
  863:{"year":1999,"original":"Toy Story 2","ids":[429924285,268793231,395059402,461591279,525248900,545170645,624527851]},
  920:{"year":2006,"original":"Cars","ids":[391317141,188764984,295236797,305332109,369136395,397032721,431535712,445378880,472993268,528527910,542111667,542918692,543900825,549985833]},
  8587:{"year":1994,"original":"The Lion King","ids":[447986771,442123718,443302489,446324538,457263292,457711076,463965001,491344636,1153848448]},
  9806:{"year":2004,"original":"The Incredibles","ids":[400591765,188702939,294567563,311267647,367777087,483591844,519335551,526931162,545110696,545153690,545575802,635777098]},
  10193:{"year":2010,"original":"Toy Story 3","ids":[403689230,381438139,386889861,389757476,490028304,490381837,490382826,490393523,525312112,622333679]},
  109445:{"year":2013,"original":"Frozen","ids":[788315355,741238771,757508943,761997232,761999135,766934553,779110874,806453455,807996404,860754751,867481238,909139495,968943209]},
  150540:{"year":2015,"original":"Inside Out","ids":[1015128362,992551557,995087245,999607190,1001746758,1015140702,1015243155,1024442798,1029806790,1029807146,1030185668,1032810871,1034211816,1036321513,1040043929]},
  260513:{"year":2018,"original":"Incredibles 2","ids":[1408260258,1392889435,1392897267,1392898418,1392900449,1392901388,1392906943,1399420914,1399420965,1403683146,1424704429,1429374822,1437042592]},
  260514:{"year":2017,"original":"Cars 3","ids":[1249595328,1242507936,1242569993,1244974641,1245393849,1250657306,1256928105,1259715575,1260074708,1261195443,1281824713,1282759269]},
  269149:{"year":2016,"original":"Zootopia","ids":[1082070470,1081284477,1082054033,1082070429,1082621797,1084138493,1085163879,1085981930,1120604671,1120915808]},
  277834:{"year":2016,"original":"Moana","ids":[1176745562,1171638798,1175204079,1175245283,1175588315,1175657371,1176786384,1229951220,1229960760]},
  301528:{"year":2019,"original":"Toy Story 4","ids":[1467481743,1466916618,1467140706,1467150670,1467157562,1467168100,1467326545,1467478378,1480088534,1480089377]},
  330457:{"year":2019,"original":"Frozen II","ids":[1487022584,1486521937,1486522576,1486528061,1486530358,1486720024,1486720173,1487280520,1487898943,1499958142,1499967086]},
  354912:{"year":2017,"original":"Coco","ids":[1314767731,1307301491,1307321219,1311037265,1311048884,1311049082,1311049450,1311124432,1311757453,1314222577,1326236998,1326408057,1374034134]},
  420818:{"year":2019,"original":"The Lion King","ids":[1471158118,1471367629,1471376957,1471378209,1471381797,1471479513,1471479811,1482217584]},
  508442:{"year":2020,"original":"Soul","ids":[1555179834,1553194587,1554014140]},
  508943:{"year":2021,"original":"Luca","ids":[1575528339,1573868033]},
  508947:{"year":2022,"original":"Turning Red","ids":[1615758494,1615040741,1615775093]},
  527774:{"year":2021,"original":"Raya and the Last Dragon","ids":[1558270034,1557711427,1557720077]},
  552524:{"year":2025,"original":"Lilo & Stitch","ids":[1821533546]},
  568124:{"year":2021,"original":"Encanto","ids":[1599426420,1598277918]},
  718789:{"year":2022,"original":"Lightyear","ids":[1635914223,1633248393,1635706922]},
  762509:{"year":2024,"original":"Mufasa: The Lion King","ids":[1791968497,1791898054]},
  877269:{"year":2022,"original":"Strange World","ids":[1658219438,1657659907,1658925295]},
  976573:{"year":2023,"original":"Elemental","ids":[1698469400],"market":"us"},
  1022787:{"year":2025,"original":"Elio","ids":[1829021601,1828180110],"market":"us"},
  1022789:{"year":2024,"original":"Inside Out 2","ids":[1760145675]},
  1022796:{"year":2023,"original":"Wish","ids":[1725249823]},
  1084242:{"year":2025,"original":"Zootopia 2","ids":[1867765945,1865454726]},
  1084244:{"year":2026,"original":"Toy Story 5","ids":[6795511180,6791110621]},
  1228710:{"year":2026,"original":"Star Wars: The Mandalorian and Grogu","ids":[6784284383,6783861554]},
  1241982:{"year":2024,"original":"Moana 2","ids":[1790686239,1787453816]},
  1327819:{"year":2026,"original":"Hoppers","ids":[1890647802,1889443764]}
};
function disneyEdition(item) {
  if(item.type!=='m' || !validTmdbId(item.tmdbId))return null;
  const entry=disneyEditions[item.tmdbId];
  const year=parseInt(item.year,10);
  return entry && (!year || Math.abs(year-entry.year)<=1) ? entry : null;
}

const additionalStoreIds={"1325734":1894322862,"1273221":1896778146,"1290821":1887719240,"83533":1886831919,"615656":1698279887,"889737":1765330069,"753342":1720014471,"696506":1792699025,"257088":1061908431,"10466":596985600,"78":594314564,"8461":601619831,"680493":1891969060,"467244":1725669686,"1317288":1858074797,"829":208600546,"510":278291787,"14537":895968268,"149":1808717064,"10234":525935270};
function movieStoreIds(item) {
  if(item.type!=='m')return [];
  const edition=disneyEdition(item);
  const keys=movieIndex?.[item.tmdbId];
  if(edition && !keys)return edition.ids;
  const ids=Array.isArray(keys)?keys.filter(id=>Number.isSafeInteger(id) && id>0):[];
  if(edition)return [...new Set([...edition.ids,...ids])].filter(id=>id!==942711805);
  if(additionalStoreIds[item.tmdbId])ids.unshift(additionalStoreIds[item.tmdbId]);
  const known=recentMovie(item);
  return known ? [...new Set([known.id,...ids])] : ids;
}

// Compartir la misma consulta entre portadas. No se descargan sus vídeos.
async function lookupMovieRows(items, country, background) {
  const keys = new Set(), waiting = new Set(), missing = [];
  const focus = background ? null : new Set(movieStoreIds(items[0]));
  const now = Date.now();
  for (const [k,v] of movieRows) if (now >= v.until) movieRows.delete(k);
  // Cubrir primero cada portada con su primera referencia. En primer plano
  // reservar, además, espacio para todas las ediciones de la ficha abierta.
  const groups=items.map(movieStoreIds);
  if(focus)groups.shift();
  const ordered=focus?[...focus]:[];
  for(let n=0;n<Math.max(0,...groups.map(g=>g.length));n++){
    for(const group of groups)if(n<group.length)ordered.push(group[n]);
  }
  for (const id of ordered) {
    if (keys.has(id))continue;
    keys.add(id);
    const old=movieRows.get(country+id);
    if(old) {
      if(!focus || focus.has(id))waiting.add(old.promise);
    } else if(missing.length<80)missing.push(id);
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

// En algunas fichas el estudio acompaña al título. Conservar números,
// subtítulos y palabras del título y comprobar también el año de estreno.
function movieNameWithoutStudio(value) {
  return String(value || '').trim()
    .replace(/^(?:disney(?:\s*(?:\/|[+&•·]|y|and)\s*pixar)?|pixar)\s*(?:[:–—-]\s*|\s+(?:presenta|presents)\s*[:–-]?\s+)/i,'')
    .replace(/^(?:disney|pixar)['’]s\s+/i,'')
    .replace(/\s+\((?:de\s+)?disney(?:\s*(?:\/|[+&•·]|y|and)\s*pixar)?\)$/i,'');
}

function movieTitleKey(title) {
  return normalizeTrailerTitle(movieNameWithoutStudio(title).replace(/\s*\((?:19\d\d|20\d\d|doblada|dubbed)\)\s*$/i,''));
}

function applePreview(url) {
  try {
    const u=new URL(url);
    return u.protocol==='https:' && !u.username && !u.password && !u.port &&
      /(^|\.)(apple\.com|mzstatic\.com)$/i.test(u.hostname) && playableTrailer(url);
  } catch {return false;}
}
function appleMovieSource(row, item, exact) {
  if (!row || Number(row.trackId)===942711805 || subtitledVersion(row.trackName)) return;
  const recent=recentMovie(item);
  if (recent && Number(row.trackId)===recent.id && ![item.title,item.trOriginalTitle,recent.original]
      .filter(Boolean).map(movieTitleKey).includes(movieTitleKey(row.trackName)))return;
  const url = String(row.previewUrl||'').replace(/^http:/i,'https:'), link = row.trackViewUrl;
  if (!applePreview(url) || (!exact && !appleStorePage(link)))return;
  const date = parseInt(row.releaseDate,10), year = parseInt(item.year,10);
  if (!exact && (!date || date !== year)) return;
  if (date && year && (date < year - 1 || date > year + 2)) {
    // Solo esta edición conocida figura en Apple España con la fecha de 2010.
    // No ampliar la ventana de coincidencia para remakes o para búsquedas de texto.
    const reissue=exact && Number(item.tmdbId)===863 && year===1999 &&
      Number(row.trackId)===429924285 && date===2010 &&
      /^toy story 2(?: los juguetes vuelven a la carga)?$/.test(movieTitleKey(row.trackName));
    if(!reissue)return;
  }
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
    if(canLoad()){
      restoreReferences();
      warmReferences(list.slice(0,6),owner).catch(()=>{});
    }
  },260);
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
  const edition=disneyEdition(item);
  if(recent || edition)item.trOriginalTitle ||= (edition || recent).original;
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
  const firstCountry=disneyEdition(item)?.market || recent?.market || 'es';
  const first=byMarket(firstCountry);
  await Promise.race([first,waitForTrailer(145)]);
  if(check())return true;
  const second=byMarket(firstCountry==='es'?'us':'es');
  const primary=job.primary=Promise.allSettled([first,second]);
  await Promise.race([primary,waitForTrailer(1320)]);
  if(check())return true;
  if (linked && !recent && !navigator.connection?.saveData) {
    // Para estrenos sin ediciones adicionales, reservar cuota para buscar
    // por el nombre original y para las siguientes fichas de la sesión.
    const extraMarkets=edition && edition.ids.length<=2 ? ['mx','gb'] : movieMarkets.slice(2);
    for(const country of extraMarkets){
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
  const edition=disneyEdition(item);
  const titles = [...new Set([item.title, original, item.trOriginalTitle, english, edition?.original].filter(Boolean))];
  const clean = value => normalizeTrailerTitle((series ? String(value || '') : movieNameWithoutStudio(value)).replace(
    /\s*[([](?:doblada|subtitulada|vo|vose|dubbed|subtitled|versi[oó]n original|\d{4})[)\]]/gi, ''
  ));
  const targets = titles.map(clean).filter(Boolean);
  if (!targets.length) return { urls: [], links: {} };
  const year = parseInt(item.year, 10);
  const en = edition?.original || english || original || item.trOriginalTitle || item.title;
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
      if (Number(row.trackId)===942711805 || subtitledVersion(row.trackName) || (series && subtitledVersion(row.collectionName))) continue;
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
      if (keepLooking() && appleCount()<18)await lookup(edition?.original || recentMovie(item)?.original || item.trOriginalTitle || job.english || en,'us');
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
    if ((state.tried?.size || state.failed.size) && !state.lookup) {
      trailerNote(cvr, 'No se pudo reproducir el vídeo.', 'Reintentar', () => {
        if (item!==ed || !host.isConnected || activeTrailer || inlineRun) return;
        for (const url of state.failed) badSources.delete(trailerKey(item)+'\n'+url);
        state.failed.clear();
        state.restart?.clear();
        state.tried?.clear();
        state.unavailable?.clear();
        state.retried=false;
        state.youtubeRetry='';
        state.publicKey='';
        state.publicRows=[];
        state.publicDeadline=false;
        publicVideos.delete(catalogKey(item));
        archiveReference(catalogKey(item),[]);
        tmdbAutoTrailer(item);
        start();
      });
      // Solo tras fallar el marco incrustado. El usuario decide si abre
      // el reproductor oficial en una hoja nativa dentro de la aplicación.
      if (state.youtubeRetry && trailerMode()!=='direct') {
        const link=document.createElement('a');
        if(window.kinoIOS && (state.unavailable?.has('YouTube'))) {
          link.href='kino://app/youtube/'+state.youtubeRetry;
          link.textContent='Ver en Kino';
        }else{
          link.href='https://www.youtube.com/watch?v='+state.youtubeRetry;
          link.rel='noopener noreferrer';
          if(!window.kinoIOS)link.target='_blank';
          link.textContent='Abrir en YouTube';
        }
        $('#tr-note')?.append(link);
      }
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
    if (youtube && !choice.clip) state.youtubeRetry ||= key;
    if (wholeSite) {
      (state.unavailable ||= new Set()).add(site);
      if (youtube && !choice.clip) state.youtubeRetry=key;
    }
    stopInlineTrailer();
    mountTrailerSlot(item);
  };
  const display = (muted, blocked = false) => {
    if (!valid()) return;
    if(blocked)clearTimeout(run.timer);
    state.muted = run.muted = !!muted;
    trailerControl(blocked ? 'play' : muted ? 'off' : 'on', () => {
      if (!valid() || !run.player) return;
      const next = blocked ? false : !muted;
      clearTimeout(run.retry);
      run.retried = false;
      if(blocked && !run.started)run.timer=setTimeout(checkPlayback,12000);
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
    if (location.protocol==='kino:' && window.kinoIOS?.appID) {
      params.set('origin','https://'+window.kinoIOS.appID);
    } else if (/^https?:$/.test(location.protocol)) params.set('origin',location.origin);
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
  // La carga del iframe no es una reproducción. Si se queda en búfer probar otro avance.
  const checkPlayback=()=>{
    if(!valid() || run.started)return;
    if(document.hidden){run.timer=setTimeout(checkPlayback,2000);return;}
    failed(!run.ready);
  };
  run.timer = setTimeout(checkPlayback,12000);
  try {
    const Player = await playerLibrary(site);
    if (!valid()) return;
    if (youtube) {
      run.player = new Player(frame, { events: {
        onReady: ({target:p}) => {
          if (!valid()) return;
          run.ready=true;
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
          clearTimeout(run.timer);
          run.started = true;
          disableYouTubeCaptions(p);
          display(p.isMuted?.() ?? run.muted);
        },
        onAutoplayBlocked: event => retryMuted(event.target),
        onError: event => failed(Number(event.data) === 153)
      }});
    } else {
      const player = run.player = new Player(frame);
      player.on('playing', () => { if (valid()){clearTimeout(run.timer);run.started=true;} });
      player.on('error', e => {
        if (e?.name !== 'NotAllowedError' && (!e?.method || ['play','loadVideo'].includes(e.method))) failed(false);
      });
      await player.ready();
      if (!valid()) return;
      run.ready=true;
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
  if(state.publicHold && !current)return;
  const hold = ((state.lookup && !state.allowInline) || (state.publicPending && !state.publicDeadline)) && !state.requested;
  const options = !key && !hold ? inlineChoices(item) : [];
  const image = /^\/[\w.-]+$/.test(item.trBackdrop || '') ?
    'https://image.tmdb.org/t/p/w780' + item.trBackdrop : '';
  if (!key && !options.length && !image && !state.tried?.size && !state.failed.size && !state.lookup) {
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
  if(state.preparedVideo?.src===key && !state.preparedVideo.error){
    vid=state.preparedVideo;
    state.preparedVideo=null;
    vid.preload='auto';
  } else if (warmTrailer?.vid?.src === key && !warmTrailer.vid.error) {
    vid = warmTrailer.vid;
    warmTrailer.vid = null;
    vid.preload = 'auto';
  } else vid = trailerVideo(key, 'auto');
  vid.id = 'tr-vid';
  vid.defaultMuted = vid.muted = state.muted;
  vid.autoplay = true;
  host.append(vid);
  // Reutilizar el enlace de la tienda en el icono existente, sin cambiar
  // la disponibilidad de las plataformas ni guardar la película por duplicado.
  const source=previewPaths(item).find(([path])=>previewAddress(path)===key);
  if (source) item.trStoreLinks={...item.trStoreLinks,[key]:'https://itunes.apple.com'+source[1]};
  const publicSource=state.publicRows?.find(x=>x.url===key);
  const run = activeTrailer = { item, state, host, key, vid, linked:!!source, publicSource };
  bindTrailer(run);
}

document.currentScript.dataset.ready='1';
