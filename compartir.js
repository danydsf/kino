// Enlaces, imágenes e integración con las redes sociales.
// v99.2 · Se comparte la identidad de catálogo, nunca la entrada de la biblioteca.
const kinoShare = (() => {
  const icon = (path,size=22) => shelfIcon('<path d="'+path+'"/>',size);
  const out=icon('M7 8H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-2M12 14V2M8 6l4-4 4 4');
  const link=icon('M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',20);
  const instagram=shelfIcon('<rect x="2.2" y="2.2" width="19.6" height="19.6" rx="5.6"/><circle cx="12" cy="12" r="4.65"/><circle cx="18" cy="6.1" r="1.25" fill="currentColor" stroke="none"/>',32);
  const whatsapp=shelfIcon('<path d="M4.1 17.1 2.8 22l5-1.3a9.6 9.6 0 1 0-3.7-3.6Z"/><path d="M8 6.8c.65-.15 1.2-.1 1.4.36l1 2.45c.14.46-.18.77-.92 1.52.9 1.65 2.2 2.8 3.93 3.45.65-.68 1-1.46 1.36-1.46.38-.12 2.76 1.08 2.91 1.31.22.64-.03 1.89-1.22 2.48-1.57.82-3.46.1-5.41-1.04-2.2-1.28-4.2-3.78-4.52-5.72-.33-1.73.69-3.14 1.47-3.35Z" fill="currentColor" stroke="none"/>',34);
  const xMark=shelfIcon('<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M2 2h6l5.3 7L19.5 2h2.3l-7.5 8.5L22.5 22h-6.2l-5.8-8-7 8H1.2l8.2-9.4ZM5 3.5 17 20.4h2.65L7.5 3.5Z"/>',27);
  const check=icon('m4 12 5 5L20 6');
  const bridge=location.hostname==='demo'?null:window.webkit?.messageHandlers?.kinoShare;
  const beta=typeof KINO_BETA!=='undefined';
  const demo=beta ? betaDemo : typeof isDemo!=='undefined' && isDemo;
  const configured=document.querySelector('meta[name="kino-share-base"]')?.content.trim();
  // El QR siempre apunta a la ficha pública, sin depender de Cloudflare.
  const base=() => beta || !/^https?:$/.test(location.protocol)
    ? new URL('https://danydsf.github.io/kino/') : new URL('.',location.href);
  // Los botones y el portapapeles deben tener la URL definitiva desde el primer toque.
  function previewAddress(info) {
    if(!configured || !catalogKey(info))return '';
    try {
      const url=new URL(configured);
      if(url.protocol!=='https:' || url.port || url.username || url.password || url.search || url.hash)return '';
      url.searchParams.set(tmdbKind(info),String(info.tmdbId));
      return url.href;
    } catch {return '';}
  }

  function address(item,local=false) {
    if (!catalogKey(item)) return '';
    const url=local ? new URL('.',location.href) : base();
    url.searchParams.set(tmdbKind(item),String(item.tmdbId));
    return url.href;
  }
  function button(source='ed') {
    return '<button type="button" class="kd-round ks-trigger" aria-label="Compartir" aria-haspopup="dialog" onclick="kinoShare.open('+source+')">'+out+'</button>';
  }
  const action=(key,caption,cls='ks-row')=>'<button type="button" data-ks="'+key+'" class="'+cls+'">'+caption+'</button>';
  // Mantener el nombre accesible sin dibujar texto junto al logotipo.
  const symbol=(key,name,svg,cls='ks-circle',href='')=>{
    const tag=href?'a':'button';
    const attrs=href?'href="'+E(href)+'" target="_blank" rel="noopener noreferrer"':'type="button"';
    return '<'+tag+' '+attrs+' data-ks="'+key+'" aria-label="'+E(name)+'" class="'+cls+'">'+svg+'</'+tag+'>';
  };
  const heading=name=>'<div class="ks-head"><h2 id="ks-heading">'+name+'</h2>'+
    action('close',icon('M6 6l12 12M18 6 6 18',19),'ks-circle')+'</div>';
  const feedback='<div role="status" aria-live="polite" class="ks-feedback"></div><input class="ks-raw" aria-label="Enlace para copiar" readonly hidden>';
  const filePath=path=>typeof path==='string' && /^\/[\w-]+\.(?:jpe?g|png|webp)$/i.test(path) ? path : '';
  const coverPath=url=>filePath(String(url||'').match(/^https?:\/\/image\.tmdb\.org\/t\/p\/(?:w\d+|original)(\/[^?#]+)/i)?.[1]);
  const clean=str=>String(str||'').trim().replace(/\s+/g,' ').slice(0,240);
  function card(item) {
    const path=coverPath(item.cover);
    return {
      title:clean(item.title), year:/^\d{4}$/.test(item.year)?String(item.year):'',
      dir:clean(item.dir), type:item.type, tmdbId:item.tmdbId, trBackdrop:filePath(item.trBackdrop),
      cover:path ? posterUrl(path,'w780') : demo && !catalogKey(item) && /^data:image\/svg\+xml;/.test(item.cover) ? item.cover : ''
    };
  }
  let sheet=null;
  // Solo la app de iOS puede entregar el archivo directamente al editor de Historias.
  function canPasteImage() {
    try {
      return !!(window.isSecureContext && navigator.clipboard?.write && window.ClipboardItem &&
        (!ClipboardItem.supports || ClipboardItem.supports('image/png')));
    } catch {return false;}
  }
  // El generador QR solo se necesita para las historias con enlace.
  let qrTask;
  async function storyQR(url) {
    try {
      if (!qrTask) qrTask=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=kinoResource('qr.js');
        script.onload=()=>resolve();
        script.onerror=reject;
        document.head.appendChild(script);
      });
      await qrTask;
      return makeKinoQR(url);
    } catch {
      qrTask=null;
      return null;
    }
  }
  async function storyImage(info,url,format,stillOpen=null) {
    const [images,qr]=await Promise.all([artwork(info),url ? storyQR(url) : null]);
    if(stillOpen && !stillOpen())return null;
    if(!images.poster)throw new Error('Portada');
    const canvas=document.createElement('canvas');
    try {
      paintStory(info,images,canvas,qr);
      return await new Promise((ok,fail)=>{
        canvas.toBlob(blob=>blob?.type===format && blob.size ? ok(blob):fail(new Error('Imagen')),format,.94);
      });
    } finally {canvas.width=canvas.height=1;}
  }
  function base64Image(file) {
    return new Promise((ok,fail)=>{
      const reader=new FileReader();
      reader.onerror=reader.onabort=()=>fail(new Error('Imagen'));
      reader.onload=()=>ok(String(reader.result).split(',')[1]);
      reader.readAsDataURL(file);
    });
  }
  async function open(item) {
    if(!item || sheet || tmdbSelection || (item===ed && !readingTitle() && titlePending(item)))return;
    const dialog=document.createElement('dialog'), trigger=document.activeElement;
    sheet=dialog;
    dialog.id='ks-sheet';
    dialog.setAttribute('aria-labelledby','ks-heading');
    const get=s=>dialog.querySelector(s);
    const tell=message=>{const el=get('.ks-feedback');if(el)el.textContent=message;};
    let info, direct, publicLink, image, previewURL, busy=false;
    const fileSharing=!bridge && window.isSecureContext && typeof File==='function' &&
      typeof navigator.share==='function' && typeof navigator.canShare==='function';
    let warmTimer, preparing, shareFile, unsupported=false;
    function resetWebStory() {
      clearTimeout(warmTimer);
      preparing=shareFile=null;
      unsupported=false;
    }
    function prepareWebStory() {
      if(preparing)return preparing;
      const owner=info;
      const name='Kino-'+(catalogKey(owner)||'historia').replace('/','-')+'.jpg';
      preparing=storyImage(owner,direct,'image/jpeg',()=>dialog.open && info===owner)
        .then(blob=>{
          if(!dialog.open || info!==owner || !blob)return null;
          const file=new File([blob],name,{type:'image/jpeg'});
          try { unsupported=!navigator.canShare({files:[file]}); }
          catch { unsupported=true; }
          shareFile=file;
          return file;
        }).catch(()=>{
          if(info===owner)preparing=null;
          return null;
        });
      return preparing;
    }
    const title=()=>info.title+(info.year?' ('+info.year+')':'')+' · Kino';
    function destination(key) {
      if(key==='wa')return publicLink?'https://wa.me/?text='+encodeURIComponent(publicLink):'';
      return 'https://x.com/intent/tweet?text='+encodeURIComponent(title())+(publicLink?'&url='+encodeURIComponent(publicLink):'');
    }
    function clearPreview() {
      if(previewURL)URL.revokeObjectURL(previewURL);
      previewURL=null;
      get('.ks-story-result')?.remove();
    }
    function menu() {
      clearPreview();resetWebStory();
      image=null;
      info=card(item);
      direct=address(info);
      publicLink=previewAddress(info)||direct;
      const credit=[info.year,info.dir].filter(Boolean).join(' · ');
      const art=info.cover?'<img alt="" src="'+E(info.cover)+'" onerror="this.remove()">':'';
      const test=beta && direct ? symbol('test','Probar ficha en la beta',
        shelfIcon('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>')) : '';
      dialog.innerHTML=heading('Compartir')+
        '<div class="ks-film">'+art+'<div><b>'+E(info.title)+'</b><small>'+E(credit)+'</small></div>'+test+'</div>'+
        '<div class="ks-targets" role="group" aria-label="Compartir título">'+
          symbol('wa','WhatsApp',whatsapp,'ks-ico ks-wa',destination('wa'))+
          symbol('story','Instagram',instagram,'ks-ico ks-insta')+
          symbol('x','X',xMark,'ks-ico ks-x',destination('x'))+
          (direct?symbol('copy','Copiar enlace',link,'ks-ico ks-link'):'')+
        '</div>'+feedback;
      get('[data-ks=close]').setAttribute('aria-label','Cerrar');
      get('[data-ks=story]').title=bridge?'Enviar a Historias de Instagram':
        fileSharing?'Compartir la imagen y elegir Instagram':'Preparar historia y copiar la imagen';
      // Preparar solo dentro de Compartir. Con el JPEG listo, incluso Safari
      // puede abrir el selector durante el mismo toque, sin esperar a la red.
      if(fileSharing && matchMedia('(pointer:coarse)').matches &&
        !navigator.connection?.saveData && (direct || !legacyLinks.has(item))) {
        warmTimer=setTimeout(()=>{
          if(dialog.open && !busy && !preparing)prepareWebStory();
        },180);
      }
    }
    async function copy() {
      if(!publicLink)return;
      const value=publicLink, label=get('[data-ks=copy]'), raw=get('.ks-raw');
      try {
        if(bridge)await bridge.postMessage({kind:'copy',url:value});
        else await navigator.clipboard.writeText(value);
      } catch {
        if(!raw?.isConnected)return;
        raw.hidden=false;raw.value=value;raw.focus();raw.select();raw.setSelectionRange(0,value.length);
        try {if(!document.execCommand('copy'))throw new Error();raw.hidden=true;}
        catch {return tell('Selecciona el enlace y cópialo manualmente.');}
      }
      if(!label?.isConnected)return;
      label.innerHTML=check;
      tell('Enlace copiado.');
    }
    // Safari requiere iniciar la escritura durante el toque, antes de esperar al lienzo.
    function pasteImage(file) {
      if(!canPasteImage())return Promise.resolve(false);
      try {
        const data=new ClipboardItem({'image/png':file});
        return navigator.clipboard.write([data]).then(()=>true,()=>false);
      } catch {return Promise.resolve(false);}
    }
    function showPreview(file,message,openWeb=false) {
      clearPreview();
      const panel=document.createElement('div'), pic=document.createElement('img');
      panel.className='ks-story-result';
      previewURL=URL.createObjectURL(file);
      pic.src=previewURL;
      pic.alt='Historia de '+info.title;
      panel.append(pic);
      const note=get('.ks-feedback');
      note.before(panel);
      tell(message);
      if(openWeb) {
        const link=document.createElement('a');
        link.href='https://www.instagram.com/';
        link.target='_blank';link.rel='noopener noreferrer';
        link.textContent='Abrir Instagram para pegar';
        note.append(document.createElement('br'),link);
      }
      note.scrollIntoView({block:'nearest'});
    }
    async function instagramStory() {
      const current=info;
      tell('Preparando la historia…');
      const target=get('[data-ks=story]');
      target.setAttribute('aria-busy','true');
      try {
        if(fileSharing && !unsupported) {
          // No esperar a otra promesa si el archivo ya está en memoria.
          const file=shareFile || await prepareWebStory();
          if(!dialog.open || current!==info)return;
          if(!file)throw new Error('Portada');
          if(!unsupported) {
            const retry='Imagen lista. Toca de nuevo Instagram para abrir el menú de compartir.';
            const manual=matchMedia('(pointer:coarse)').matches
              ? 'Mantén pulsada la imagen para compartirla o copiarla en Instagram.'
              : 'Haz clic derecho en la imagen para copiarla y pegarla en Instagram.';
            if(navigator.userActivation?.isActive===false){tell(retry);return;}
            try {
              // La ficha va en el QR. Una sola imagen, sin texto ni URL aparte,
              // evita excluir destinos que solo aceptan archivos multimedia.
              await navigator.share({files:[file]});
              if(dialog.open && current===info)dialog.close();
            } catch(error) {
              if(!dialog.open || current!==info)return;
              if(error?.name==='AbortError'){tell('');return;}
              if(error?.name==='NotAllowedError')showPreview(file,retry+' '+manual);
              else showPreview(file,'El dispositivo no pudo compartir la imagen. '+manual);
            }
            return;
          }
        }
        // Navegadores sin envío de archivos. Mantener la copia y la imagen
        // visible para poder pegarla incluso si se deniega el portapapeles.
        image ||= storyImage(info,direct,bridge?'image/jpeg':'image/png');
        const copied=bridge?null:pasteImage(image);
        const file=await image;
        if(!dialog.open || current!==info)return;
        if(!bridge) {
          const success=await copied;
          if(!dialog.open || current!==info)return;
          const mobile=matchMedia('(pointer:coarse)').matches;
          const hint=success
            ? (mobile?'Imagen copiada. En Instagram, crea una historia y elige «Pegar» si aparece.':'Imagen copiada. Puedes pegarla en Instagram si admite imágenes.')
            : (mobile?'Mantén pulsada la imagen para copiarla y pegarla en Instagram.':'Haz clic derecho en la imagen para copiarla y pegarla en Instagram.');
          showPreview(file,hint,success);
          return;
        }
        const jpeg=await base64Image(file);
        if(!jpeg || !dialog.open || current!==info)return;
        const result=await bridge.postMessage({kind:'instagram',jpeg});
        if(!dialog.open || current!==info)return;
        if(result==='story'){dialog.close();return;}
        const messages={
          missingAppID:'Falta FacebookAppID en Info.plist.',
          invalidAppID:'Revisa el número de FacebookAppID en Info.plist.',
          missingScheme:'Falta instagram-stories en LSApplicationQueriesSchemes.',
          instagramUnavailable:'No se pudo abrir Historias. Comprueba que tienes Instagram instalado.'
        };
        if(messages[result])showPreview(file,messages[result]+' La imagen se ha copiado para pegarla en Instagram.');
        else showPreview(file,'No se pudo enviar la imagen a Instagram. Vuelve a intentarlo.');
      } catch {
        image=null;
        if(dialog.open && current===info) {
          tell('No se pudo preparar la portada. Comprueba la conexión y vuelve a pulsar Instagram.');
        }
      } finally {target.removeAttribute('aria-busy');}
    }
    async function openNative(key) {
      const data=key==='wa'?{kind:'whatsapp'}:{kind:'x',title:title()};
      if(publicLink)data.url=publicLink;
      try {
        await bridge.postMessage(data);
        if(dialog.open)dialog.close();
      } catch {
        if(dialog.open)tell('No se pudo abrir '+(key==='wa'?'WhatsApp':'X')+'. Vuelve a intentarlo.');
      }
    }
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
    dialog.addEventListener('close',()=>{
      clearPreview();resetWebStory();image=null;sheet=null;dialog.remove();
      document.documentElement.classList.remove('ks-lock');
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
    },{once:true});
    dialog.addEventListener('click',async e=>{
      if(e.target===dialog) {
        const b=dialog.getBoundingClientRect();
        if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
        return;
      }
      const key=e.target.closest('[data-ks]')?.dataset.ks;
      if(!key)return;
      if(key==='close'){dialog.close();return;}
      if(busy){e.preventDefault();return;}
      clearTimeout(warmTimer);
      if(key==='test' && beta && direct){window.open(address(info,true),'_blank','noopener,noreferrer');return;}
      clearPreview();tell('');
      get('.ks-raw').hidden=true;
      const chain=get('[data-ks=copy]');
      if(chain)chain.innerHTML=link;
      if(key==='wa' && !publicLink){tell('Esta ficha no tiene un enlace público para WhatsApp.');return;}
      if(!bridge && (key==='wa'||key==='x'))return;
      e.preventDefault();
      busy=true;
      try {
        if(key==='copy')await copy();
        else if(key==='story')await instagramStory();
        else if(key==='wa'||key==='x')await openNative(key);
      } finally {
        busy=false;
        if(dialog.open && !direct && catalogKey(item))menu();
      }
    });
    document.body.append(dialog);
    menu();
    document.documentElement.classList.add('ks-lock');
    dialog.showModal();
    if(!direct && legacyLinks.has(item)) {
      await legacyLinks.get(item);
      if(dialog.open && !busy && catalogKey(item))menu();
    }
  }

  // El lienzo solo recibe imágenes de catálogo, el logotipo local o el dibujo de la demo.
  function loadArt(src) {
    if(!src) return Promise.resolve(null);
    return new Promise(resolve=>{
      const img=new Image();
      const done=value=>{clearTimeout(timer);img.onload=img.onerror=null;resolve(value);};
      const timer=setTimeout(()=>done(null),6500);
      if(/^https:/.test(src)) img.crossOrigin='anonymous';
      img.referrerPolicy='no-referrer';
      img.onerror=()=>done(null);
      img.onload=()=>done(img.naturalWidth && img.naturalHeight?img:null);
      img.src=src;
    });
  }
  function drawCode(ctx,qr) {
    const n=qr.getModuleCount(),cell=Math.floor(220/(n+8)),side=cell*(n+8);
    const x=Math.floor((1080-side)/2),y=1550-Math.floor(side/2);
    ctx.save();ctx.shadowColor='transparent';ctx.fillStyle='#fff';
    ctx.fillRect(x,y,side,side);
    ctx.fillStyle='#000';
    for(let i=0;i<n;i++)for(let j=0;j<n;j++)
      if(qr.isDark(i,j))ctx.fillRect(x+(j+4)*cell,y+(i+4)*cell,cell,cell);
    ctx.restore();
  }

  async function artwork(info) {
    // Solo se consulta el ID exacto de la ficha. La selección de portada tiene prioridad.
    const logo=loadArt('assets/logo-light.png');
    let source=info.cover, scenePath=info.trBackdrop;
    if(!source && TMDB_API && catalogKey(info)) {
      const data=await catalogueRequest(catalogKey(info)+'?language=es-ES').catch(()=>null);
      if(isCatalogDetail(data,tmdbKind(info),info.tmdbId)) {
        if(filePath(data.poster_path))source=posterUrl(data.poster_path,'w780');
        scenePath=scenePath||filePath(data.backdrop_path);
      }
    }
    if(!source)return {};
    const scene=loadArt(scenePath ? posterUrl(scenePath,'w1280') : '');
    let poster=await loadArt(source);
    const path=coverPath(source);
    if(!poster && path) {
      if(bridge) {
        const uri=await bridge.postMessage({kind:'poster',path}).catch(()=>null);
        if(/^data:image\/(?:jpeg|png|webp);base64,/.test(uri))poster=await loadArt(uri);
      } else {
        poster=await loadArt(posterUrl(path,'w500'));
      }
    }
    if(!poster)return {};
    // La escena solo decora el fondo. Nunca sustituye a la portada.
    let timer;
    const [mark,backdrop]=await Promise.race([
      Promise.all([logo,scene]),new Promise(ok=>{timer=setTimeout(()=>ok([null,null]),550);})
    ]);
    clearTimeout(timer);
    return {poster,logo:mark,scene:backdrop};
  }

  // Ajusta la tipografía, sin cortar palabras normales ni dibujar sobre la zona de enlace.
  function lines(ctx,text,width,maxLines,size,weight=760) {
    const font=s=>weight+' '+s+'px -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif';
    const words=text.split(' ');
    let result=[];
    for(;size>=38;size-=2) {
      ctx.font=font(size);
      let line='';result=[];
      for(let word of words) {
        const trial=line?line+' '+word:word;
        if(ctx.measureText(trial).width<=width){line=trial;continue;}
        if(line)result.push(line);
        line='';
        for(const letter of word) {
          if(ctx.measureText(line+letter).width>width){result.push(line);line='';}
          line+=letter;
        }
      }
      if(line)result.push(line);
      if(result.length<=maxLines)break;
    }
    if(result.length>maxLines) {
      result=result.slice(0,maxLines);
      let last=Array.from(result.pop());
      while(last.length && ctx.measureText(last.join('')+'…').width>width)last.pop();
      result.push(last.join('')+'…');
    }
    return {rows:result,size:Math.max(38,size)};
  }
  function paintStory(info,pictures,canvas,qr) {
    const W=1080,H=1920;
    canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d',{alpha:false});
    if(!c)throw new Error('Canvas');
    const {scene,poster,logo}=pictures;
    c.imageSmoothingQuality='high';
    c.textAlign='center';c.textBaseline='middle';
    // El fondo tiene un encuadre independiente para mantener entero el cartel.
    const bg=scene||poster;
    const scale=Math.max(W/bg.naturalWidth,H/bg.naturalHeight);
    const w=bg.naturalWidth*scale,h=bg.naturalHeight*scale;
    c.fillStyle='#08090d';c.fillRect(0,0,W,H);
    c.drawImage(bg,(W-w)/2,(H-h)/2,w,h);
    const gradient=c.createLinearGradient(0,0,0,H);
    for(const [at,color] of [[0,'#05060bdc'],[.32,'#08091187'],[.61,'#080910ef'],[.8,'#08090d'],[1,'#08090d']])
      gradient.addColorStop(at,color);
    c.fillStyle=gradient;c.fillRect(0,0,W,H);

    const layout=lines(c,info.title,952,3,94);
    const lineH=Math.round(layout.size*1.065);
    const metaY=qr?1350:1464;
    const start=metaY-104-(layout.rows.length-1)*lineH;
    const top=qr?350:390;
    const scalePoster=Math.min(630/poster.naturalWidth,(start-top-lineH/2-60)/poster.naturalHeight);
    const pw=Math.round(poster.naturalWidth*scalePoster),ph=Math.round(poster.naturalHeight*scalePoster);
    const x=Math.round((W-pw)/2),y=Math.round(top+(start-top-lineH/2-60-ph)/2);
    c.save();
    c.beginPath();
    if(c.roundRect)c.roundRect(x,y,pw,ph,22);else c.rect(x,y,pw,ph);
    c.shadowColor='#000b';c.shadowBlur=54;c.shadowOffsetY=16;
    c.fillStyle='#111';c.fill();
    c.shadowColor='transparent';c.clip();c.drawImage(poster,x,y,pw,ph);
    c.lineWidth=3;c.strokeStyle='#ffffff38';c.stroke();c.restore();

    c.fillStyle='white';c.shadowColor='#000a';c.shadowBlur=16;c.shadowOffsetY=2;
    layout.rows.forEach((s,i)=>c.fillText(s,W/2,start+i*lineH,952));
    const meta=[info.type==='s'?'Serie':'',info.year,info.dir].filter(Boolean).join('  ·  ');
    const sub=lines(c,meta,936,1,44,500);
    c.fillStyle='#ffffffec';c.fillText(sub.rows[0]||'',540,metaY,936);
    const markY=top-88;
    if(logo)c.drawImage(logo,398,markY-80,284,160);
    else {c.fillStyle='white';c.font='italic 900 78px Arial,sans-serif';c.fillText('Kino',540,markY);}
    if(qr)drawCode(c,qr);
  }

  // Abrir una ficha de catálogo sin solicitar el perfil ni la biblioteca de otra persona.
  function publicItem(f,kind,id) {
    const series=kind==='tv';
    if(!isCatalogDetail(f,kind,id) || !clean(series?f.name:f.title)) return null;
    const title=clean(series?f.name:f.title), original=clean(series?f.original_name:f.original_title);
    const people=series ? f.created_by || [] : (f.credits?.crew || []).filter(p=>p.job==='Director');
    const options=titleOptions(f,kind);
    const videos=f.videos?.results || [];
    const trailers=pickTrailers(videos,title,original);
    const path=posterPaths(f)[0];
    const seasons=series ? catalogSeasons(f) : [];
    const item={
      type:series?'s':'m',title,tmdbId:Number(id),
      year:(f.first_air_date || f.release_date || '').slice(0,4),
      dir:[...new Set(people.map(person=>person.name).filter(Boolean))].join(' / '),
      act:options.a.slice(0,8).map(n=>({n})),cast:options.a.slice(0,8).join(', '),
      genre:options.g.join(', '),cover:path?posterUrl(path):'',trBackdrop:filePath(f.backdrop_path),
      seasons,seasonSizes:seasons.map(x=>x.eps.length),trOriginalTitle:original,
      trWikiId:f.external_ids?.wikidata_id||'',trailers,trailer:trailers[0]||'',
      vimeoTrailers:pickTrailers(videos,title,original,'Vimeo'),mp4Trailer:'',mp4Trailers:[],trStoreLinks:{}
    };
    if (f.credits) statCredits(item,f);
    const services=f['watch/providers'];
    if(services && (services.id==null || String(services.id)===String(id))) {
      const entry=watchEntry(services.results);
      if(watchServices(entry).length) rememberWatch(kind,id,entry);
    }
    return item;
  }
  let pendingLogin=null, incoming=0, waiting=false;
  function clearURL() {
    try {
      const u=new URL(location.href);
      if(!u.searchParams.has('movie') && !u.searchParams.has('tv')) return;
      u.searchParams.delete('movie');u.searchParams.delete('tv');
      history.replaceState(history.state,'',u.href);
    }catch{}
  }
  function finish() {
    if(titleSheet?.shared && !pendingLogin) clearURL();
    if(sheet?.open)sheet.close();
    ++incoming;
  }
  function present(item,data=null) {
    clearTrailerWarmup(); parkTrailerHost(); closeFilters();
    ed=item;
    beginTitleSheet(item);
    titleSheet.shared=true;
    tmdbAutoTrailer(item,data);
    titleReadView(item,true);
    refresh();
  }
  function refresh() {
    if(!ed || !titleSheet?.shared || waiting) return;
    const b=$('#ks-save');
    if(!b) return;
    const mine=curUser && findMyMatch(ed);
    b.innerHTML=mine ? check+'Ver en mi biblioteca' : NAV_ICONS.p+'Añadir a Pendientes';
    $('#ks-public-note').textContent=mine?
      (mine.st==='p'?'Ya está en Pendientes.':mine.st==='w'?'Ya la estás viendo.':'Ya está en tu biblioteca.') :
      curUser?'':'Inicia sesión o crea una cuenta para guardarla.';
  }
  async function savePublic() {
    const item=ed, b=$('#ks-save'),note=$('#ks-public-note');
    if(!item || !b || !titleSheet?.shared || waiting) return;
    if(!curUser) {
      pendingLogin=item;cl();authTab='login';R();
      toast('Vuelve a pulsar «Añadir a Pendientes» al entrar.');
      return;
    }
    const owner=curUser.id;
    waiting=true;b.disabled=true;
    try {
      if(cloudSession?.access_token && !cloudLoaded) {
        note.textContent='Comprobando tu biblioteca…';
        await syncPullCloud(true);
        if(item!==ed || owner!==curUser?.id)return;
        if(!cloudLoaded) {note.textContent='No se pudo comprobar tu biblioteca. Vuelve a intentarlo con conexión.';return;}
      }
      const mine=findMyMatch(item);
      if(mine){cl();op(mine.id);return;}
      b.disabled=false;
      const saved=await copyToPending(item,b);
      if(owner!==curUser?.id)return;
      if(saved) {
        R();toast('Añadida a Pendientes');
        if(item===ed){b.innerHTML=check+'En Pendientes';note.textContent='Guardada en tu biblioteca.';}
      } else if(item===ed) note.textContent='No se pudo guardar. Inténtalo de nuevo.';
    } catch {if(item===ed)note.textContent='No se pudo guardar. Inténtalo de nuevo.';}
    finally {waiting=false;b.disabled=false;}
  }
  function resume() {
    if(!pendingLogin || !curUser || ed) return;
    const item=pendingLogin;pendingLogin=null;present(item);
  }
  async function receive() {
    const values=[...new URL(location.href).searchParams].filter(([key])=>key==='movie'||key==='tv');
    if(!values.length || ed || $('#ks-sheet'))return;
    const [kind,id]=values[0],job=++incoming,owner=curUser?.id;
    const dialog=document.createElement('dialog');
    dialog.id='ks-sheet';
    dialog.setAttribute('aria-label','Ficha compartida');
    const close=()=>{++incoming;clearURL();dialog.close();dialog.remove();};
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.innerHTML=heading('Ficha compartida')+'<p class="ks-note" role="status">Abriendo la ficha de Kino…</p>';
    dialog.querySelector('button').setAttribute('aria-label','Cerrar');
    dialog.querySelector('button').onclick=close;
    document.body.append(dialog);dialog.showModal();
    const status=dialog.querySelector('p');
    if(values.length!==1 || !validTmdbId(id)){status.textContent='El enlace no es válido.';return;}
    if(!TMDB_API){status.textContent='Activa el catálogo de pruebas para abrir este enlace.';return;}
    try {
      const data=await catalogueRequest(kind+'/'+id+'?language=es-ES&append_to_response=credits,videos,external_ids,watch/providers');
      if(!dialog.open || job!==incoming || curUser?.id!==owner)return;
      const item=data && publicItem(data,kind,id);
      if(!item) throw new Error('Catálogo');
      dialog.close();dialog.remove();
      present(item,data);
    } catch {
      if(!dialog.open)return;
      status.textContent='No se pudo abrir la ficha. Comprueba tu conexión o vuelve a intentarlo.';
      dialog.insertAdjacentHTML('beforeend',action('retry','Reintentar','ks-cta'));
      dialog.querySelector('[data-ks=retry]').onclick=()=>{dialog.close();dialog.remove();receive();};
    }
  }
  return {button,open,receive,refresh,resume,savePublic,finish,publicItem};
})();

document.currentScript.dataset.ready='1';
