// Navegación, biblioteca, filtros y ajustes.
function connectMedia() {
    if(!navigator.onLine || navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || ''))return;
    ['https://kino.b25f5j6svy.workers.dev', 'https://kino-trailers.b25f5j6svy.workers.dev', 'https://play-edge.itunes.apple.com'].forEach(href => {
      let lk = document.createElement('link');
      lk.rel = 'preconnect';
      if(href.includes('workers.dev'))lk.crossOrigin='anonymous';
      lk.href = href;
      document.head.appendChild(lk);
    });
}
connectMedia();

function avatarDotHtml() {
  return social.requests.length > 0 ? '<i class="u-dot" aria-hidden="true"></i>' : '';
}

// Indicador blanco para los selectores de dos o tres opciones.
function initHalationBar(target, options={}) {
  const bar=typeof target==='string' ? $(target) : target;
  if (!bar) return null;
  const buttons=[...bar.querySelectorAll(':scope > button')];
  if (!buttons.length) return null;
  const {onChange, onReselect, initialIndex}=options;
  const events=new AbortController();
  const indicator=document.createElement('span');
  indicator.className='h800t-indicator';
  indicator.setAttribute('aria-hidden','true');
  bar.prepend(indicator);
  bar.classList.add('h800t-bar');
  bar.setAttribute('role','tablist');
  let active=initialIndex ?? Math.max(0,buttons.findIndex(b=>b.matches('.is-active,.on')));
  let pointer=null, suppress=false, width=-1;
  buttons.forEach(b=>{
    b.type='button';
    b.classList.add('h800t-btn');
    b.setAttribute('role','tab');
  });

  function paint(index) {
    buttons.forEach((b,i)=>{
      const selected=i===index;
      b.classList.toggle('is-active',selected);
      b.classList.toggle('on',selected);
      b.setAttribute('aria-selected',String(selected));
      b.tabIndex=selected ? 0 : -1;
    });
  }
  function place(x,w) {
    indicator.style.width=w+'px';
    indicator.style.transform='translate3d('+x+'px,0,0)';
  }
  function align(animate) {
    const b=buttons[active];
    if (!b) return;
    if (!animate) indicator.classList.add('is-instant');
    place(b.offsetLeft,b.offsetWidth);
    if (!animate) {
      void indicator.offsetWidth;
      indicator.classList.remove('is-instant');
    }
  }
  function setActive(index,{animate=true,silent=false}={}) {
    const next=Math.max(0,Math.min(index,buttons.length-1));
    const previous=active;
    active=next;
    paint(active);
    align(animate);
    if (!silent && previous!==active) onChange?.(active,buttons[active]);
  }
  function nearest(x) {
    let choice=active, distance=Infinity;
    buttons.forEach((b,i)=>{
      if (b.disabled) return;
      const d=Math.abs(x-b.offsetLeft-b.offsetWidth/2);
      if (d<distance) {choice=i;distance=d;}
    });
    return choice;
  }
  function indexOf(e) {
    return buttons.indexOf(e.target.closest('button'));
  }
  function click(e) {
    // Ignorar el clic que algunos navegadores generan al soltar después de arrastrar.
    if (suppress && e.detail) {
      suppress=false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const i=indexOf(e);
    if (i<0 || buttons[i].disabled) return;
    if (i===active) onReselect?.(i,buttons[i]);
    else setActive(i);
  }
  function keydown(e) {
    const enabled=buttons.filter(b=>!b.disabled);
    const i=enabled.indexOf(e.target);
    if (i<0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const dest={ArrowLeft:(i+enabled.length-1)%enabled.length,ArrowRight:(i+1)%enabled.length,Home:0,End:enabled.length-1}[e.key];
    if (!Number.isInteger(dest)) return;
    e.preventDefault();
    enabled[dest].focus({preventScroll:true});
    setActive(buttons.indexOf(enabled[dest]));
  }
  const localX=e=>e.clientX-bar.getBoundingClientRect().left-bar.clientLeft;
  function down(e) {
    const i=indexOf(e);
    if (pointer || !e.isPrimary || e.button!==0) return;
    suppress=false;
    if (i<0 || buttons[i].disabled || buttons.filter(b=>!b.disabled).length<2) return;
    const b=buttons[i];
    // Retener el gesto aunque el ratón salga del botón antes del primer movimiento.
    if (e.isTrusted) b.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false,
      fraction:i===active ? (localX(e)-b.offsetLeft)/b.offsetWidth : .5};
  }
  function move(e) {
    const p=pointer;
    if (!p || e.pointerId!==p.id) return;
    if (!p.drag) {
      const dx=Math.abs(e.clientX-p.x),dy=Math.abs(e.clientY-p.y);
      if (dy>6 && dy>dx) {pointer=null;return;}
      if (dx<=6) return;
      if (e.isTrusted) bar.setPointerCapture(e.pointerId);
      p.drag=true;
      indicator.classList.add('is-dragging');
    }
    const x=localX(e), i=nearest(x);
    const w=buttons[i].offsetWidth, last=buttons[buttons.length-1];
    const left=Math.max(buttons[0].offsetLeft,Math.min(x-p.fraction*w,last.offsetLeft+last.offsetWidth-w));
    place(left,w);
    // Solo previsualizar. El contenido cambia al soltar.
    buttons.forEach((b,j)=>b.classList.toggle('is-active',i===j));
  }
  function finish(e) {
    if (!pointer || pointer.id!==e.pointerId) return;
    const p=pointer;
    pointer=null;
    if (!p.drag) return;
    if (bar.hasPointerCapture(p.id)) bar.releasePointerCapture(p.id);
    indicator.classList.remove('is-dragging');
    const final=e.type==='pointerup'?nearest(localX(e)):active;
    suppress=true;
    setActive(final);
  }
  function resize() {
    if (pointer?.drag || events.signal.aborted || !bar.isConnected) return;
    if (bar.clientWidth===width) return;
    width=bar.clientWidth;
    align(false);
  }
  paint(active);
  resize();
  const observe=typeof ResizeObserver==='function' ? new ResizeObserver(resize) : null;
  if (observe) observe.observe(bar);
  else window.addEventListener('resize',resize,{signal:events.signal});
  document.fonts?.ready.then(resize);
  for (const [type,fn] of Object.entries({click,keydown,pointerdown:down,pointermove:move,pointerup:finish,
    pointercancel:finish,lostpointercapture:e=>{if(e.target===bar || !pointer?.drag) finish(e);}})) {
    bar.addEventListener(type,fn,{signal:events.signal,capture:type==='click'});
  }
  return {
    setActive, getActiveIndex:()=>active,
    destroy() {
      events.abort();
      observe?.disconnect();
      indicator.remove();
      bar.classList.remove('h800t-bar');
    }
  };
}

// Las listas y los recuentos se actualizan sin reconstruir el indicador.
function createSelector(keys,labelFor,onSelect,description,controls='') {
  let group,controller,buttons;
  function clear() {
    if (!group) return;
    controller.destroy();
    group.replaceChildren();
    group.removeAttribute('role');
    group.removeAttribute('aria-label');
    group=controller=buttons=null;
  }
  function render(el,key) {
    const index=Math.max(0,keys.indexOf(key));
    if (el!==group) {
      clear();
      group=el;
      group.setAttribute('aria-label',description);
      buttons=keys.map(k=>{
        const b=document.createElement('button');
        b.className='chip';
        b.dataset.f=k;
        b.dataset.view=k;
        const label=document.createElement('span');
        label.textContent=labelFor(k);
        b.appendChild(label);
        if (controls) b.setAttribute('aria-controls',controls);
        return b;
      });
      group.replaceChildren(...buttons);
      controller=initHalationBar(group,{initialIndex:index,onChange:i=>onSelect(keys[i]),onReselect:i=>onSelect(keys[i])});
    } else {
      buttons.forEach((b,i)=>{
        const text=labelFor(keys[i]);
        if (b.firstChild.textContent!==text) b.firstChild.textContent=text;
      });
      if (index!==controller.getActiveIndex()) controller.setActive(index,{silent:true});
    }
  }
  return {render,clear};
}


// Conservar la barra y el foco al reconstruir la parte de la vista que cambia.
// Así la carga de otro perfil o el cambio de formulario no corta la transición.
const paneBars=new WeakMap();
function clearPaneTabs(host) {
  paneBars.get(host)?.control.destroy();
  paneBars.delete(host);
}
function renderWithTabs(host,html,selector,onSelect) {
  const tpl=document.createElement('template');
  tpl.innerHTML=html;
  const fresh=tpl.content.querySelector(selector);
  const old=paneBars.get(host);
  const keys=bar=>[...bar.querySelectorAll('button')].map(b=>b.dataset.view);
  if (fresh && old && old.el.isConnected && old.el.matches(selector) &&
      keys(fresh).join('|')===keys(old.el).join('|')) {
    const siblings=[...fresh.parentNode.childNodes];
    const split=siblings.indexOf(fresh);
    while (old.el.previousSibling) old.el.previousSibling.remove();
    while (old.el.nextSibling) old.el.nextSibling.remove();
    old.el.before(...siblings.slice(0,split));
    old.el.after(...siblings.slice(split+1));
    const selected=[...fresh.children].findIndex(b=>b.classList.contains('on'));
    if (selected>=0 && selected!==old.control.getActiveIndex()) old.control.setActive(selected,{silent:true});
    return;
  }
  clearPaneTabs(host);
  host.replaceChildren(tpl.content);
  if (fresh) {
    const control=initHalationBar(fresh,{onChange:(_,button)=>onSelect(button.dataset.view)});
    paneBars.set(host,{el:fresh,control});
  }
}


const mainTypeFilter = createSelector(['all','m','s'], key=>SECTION_LABELS[key], chipTap, 'Filtrar por tipo de título');
const socialFilter = createSelector(['following','followers'], socialTabLabel, selectSocialTab, 'Amigos', 'soc-list');

// Herramientas de colección. Las listas ajenas solo usan los títulos que autorizó Supabase.
function ownTab() { return ['l','p','w'].includes(tab); }
function shelfKey() {
  if (!curUser) return null;
  if (ownTab()) return tab;
  if (tab!=='fp' || !friendView || friendView.tab==='stats' || !canReadFriendRatings(friendView.user.id)) return null;
  if (sharedList(friendView.tab) && getFollowRelation(friendView.user.id)!=='accepted') return null;
  const list=activeFriendList();
  return list.loading || list.err ? null : list;
}
function shelfItems(scope) {
  return typeof scope==='object' ? scope.items : D.filter(matchTab);
}
function shelfOptions(scope) {
  if (typeof scope==='object') return scope;
  const type=f;
  return {genre:gf,year:yf,platform:platformSelections.get(tab),type,sort:sortBy[type] || 'new',q};
}
function shelfTools() { return $(tab==='fp' ? '#friend-tools' : '#own-tools'); }
function shelfControls(friend=false) {
  const hint=isFriendWatching()?'Buscar en sus series…':friend ? (friendView.tab==='pending' ? 'Buscar en sus pendientes…' : 'Buscar en sus valoraciones…') : 'Buscar título, director, actor…';
  const value=friend ? activeFriendList().q : q;
  const sorts=friend && sharedList(friendView.tab) ? SORT_OPTS.filter(([k])=>k==='new'||k==='az') : SORT_OPTS;
  return `<div class="k-searchline">
    <div class="k-query">
      ${shelfIcon('<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>')}
      <input id="${friend?'fp-q':'s'}" type="search" enterkeyhint="search" placeholder="${hint}" aria-label="${hint}" value="${E(value)}" oninput="searchShelf(this.value)">
    </div>
    <button class="k-filter-trigger" type="button" aria-label="Filtros" aria-haspopup="dialog" aria-controls="k-filters" onclick="showFilters(this)">
      ${shelfIcon('<path d="M3 5h10m4 0h4M3 12h3m4 0h11M3 19h11m4 0h3"/><circle cx="15" cy="5" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="19" r="2"/>',23)}
    </button>
  </div>
  <div class="k-types" id="${friend?'fp-ch':'ch'}"></div>
  <div class="k-active"></div>
  <div class="k-availability" role="status"></div>
  <div class="k-meta">
    <span class="k-count" role="status"></span>
    <label class="k-order"><span aria-hidden="true"></span>
      <select aria-label="Ordenar por" onchange="orderShelf(this.value)">
        ${sorts.map(([k,label])=>`<option value="${k}">${label}</option>`).join('')}
      </select>
    </label>
  </div>`;
}

let nextPage=null, searchFrame=0;
function stopListWork() {
  cancelAnimationFrame(searchFrame);
  searchFrame=0;
  nextPage?.disconnect();
  nextPage=null;
}

// El recuento y los filtros se calculan sobre la lista completa. No se conserva
// ninguna lista ajena al cambiar de vista. El botón funciona también sin observador.
// Conservar las portadas ya decodificadas cuando cambia una nota, un filtro o el orden.
// Las tarjetas solo se reutilizan dentro de la misma vista de la misma cuenta.
function rememberCard(node,html){
  if(node && html.length<20000)node.kinoHTML=html;
}
function patchShelf(box,list,drawCard,count) {
  const prior=new Map();
  for(const node of box.children)prior.set(node.dataset.trId,node);
  const template=document.createElement('template');
  let cursor=box.firstElementChild;
  for(let i=0;i<count;i++){
    const item=list[i], key=String(item.id);
    let node=prior.get(key);
    const html=drawCard(item,i);
    if(!node || node.kinoHTML!==html){
      template.innerHTML=html;
      node=template.content.firstElementChild;
      rememberCard(node,html);
    }
    prior.delete(key);
    if(cursor!==node)box.insertBefore(node,cursor);
    cursor=node.nextElementSibling;
  }
  while(cursor){
    const next=cursor.nextElementSibling;
    cursor.remove();cursor=next;
  }
}

function paintRows(host, list, draw, className, prefix='', pageSize=innerWidth<700?16:36, keepTogether=null, drawCard=null) {
  stopListWork();
  const scope=shelfKey(), owner=curUser.id;
  const previous=host.querySelector('[data-kino-rows]');
  const keep=previous && previous.kinoScope===scope && previous.kinoOwner===owner && scrollY>innerHeight;
  const initial=keep?Math.max(pageSize,previous.childElementCount):pageSize;
  function pageEnd(target) {
    let end=Math.min(target,list.length);
    while (keepTogether && end<list.length && keepTogether(list[end-1],list[end])) end++;
    return end;
  }
  const count=pageEnd(initial);
  if(drawCard && !prefix && previous?.kinoCards && previous.kinoOwner===owner && previous.kinoScope===scope){
    host.querySelector('[data-kino-more]')?.remove();
    patchShelf(previous,list,drawCard,count);
  } else {
  const html=draw(list.slice(0,count),0);
  const markup=prefix+'<div class="'+className+'" data-kino-rows>'+html+'</div>';
  if (!previous || previous.kinoOwner!==owner || previous.kinoScope!==scope ||
      previous.kinoMarkup!==markup || previous.childElementCount!==count) {
    host.innerHTML=markup;
  } else host.querySelector('[data-kino-more]')?.remove();
  }
  const box=host.querySelector('[data-kino-rows]');
  if(drawCard && !prefix && !box.kinoCards){
    box.kinoCards=true;
    for(let i=0;i<count;i++)rememberCard(box.children[i],drawCard(list[i],i));
  }
  box.kinoScope=scope;
  box.kinoOwner=owner;
  // Solo se compara el primer bloque para no duplicar bibliotecas en memoria.
  box.kinoMarkup=!drawCard && count<=pageSize && markup.length<100000 && className!=='ks-people-list'?markup:null;
  if (count===list.length) return;
  let shown=count;
  const more=document.createElement('button');
  more.type='button';
  more.className='sm';
  more.dataset.kinoMore='';
  more.textContent='Ver más';
  more.style.cssText='display:block;margin:20px auto;min-height:44px';
  host.append(more);
  const observer=typeof IntersectionObserver==='function'
    ? new IntersectionObserver(entries=>{
        if (entries.some(x=>x.isIntersecting) && document.activeElement!==more) append(false);
      },{rootMargin:'0px 0px 750px 0px'}) : null;
  nextPage=observer;
  function append(manual) {
    if (!more.isConnected || curUser?.id!==owner || shelfKey()!==scope || observer!==nextPage) return;
    observer?.unobserve(more);
    const start=shown;
    shown=pageEnd(start+pageSize);
    box.insertAdjacentHTML('beforeend',draw(list.slice(start,shown),start));
    if(box.kinoCards)for(let i=start;i<shown;i++)rememberCard(box.children[i],drawCard(list[i],i));
    box.kinoMarkup=null;
    if (manual) {
      const first=box.children[start];
      const focus=first.matches('button,[tabindex]')?first:first.querySelector('summary,button,[tabindex]');
      focus?.focus({preventScroll:true});
    }
    if (shown<list.length) observer?.observe(more);
    else {more.remove();observer?.disconnect();nextPage=null;}
  }
  more.onclick=()=>append(true);
  observer?.observe(more);
}

// La clave incluye los campos editables. Una ficha modificada nunca reutiliza el texto anterior.
const shelfTextCache=new WeakMap();
function shelfText(item) {
  const prior=shelfTextCache.get(item);
  if (prior && prior.title===item.title && prior.dir===item.dir &&
      prior.cast===item.cast && prior.genre===item.genre && prior.year===item.year && prior.type===item.type) return prior.text;
  const {title,dir,cast,genre,year,type}=item;
  const text=[title,dir,cast,genreText(item),year].join(' ').toLowerCase();
  if (typeof cast!=='object') shelfTextCache.set(item,{title,dir,cast,genre,year,type,text});
  return text;
}

function searchShelf(value) {
  const scope=shelfKey();
  if (!scope) return;
  if (tab==='fp') scope.q=value;
  else q=value.toLowerCase();
  cancelAnimationFrame(searchFrame);
  searchFrame=requestAnimationFrame(()=>{
    searchFrame=0;
    if (scope===shelfKey()) refreshShelfResults();
  });
}

function chipTap(key) {
  if ($('#ks-types') && statsOwner()) return statSwitchType(key);
  const scope=shelfKey();
  if (!scope || isFriendWatching() || shelfOptions(scope).type===key) return;
  if (tab==='fp') scope.type=key;
  else f=key;
  mainTypeFilter.render(shelfTools().querySelector('.k-types'),key);
  refreshShelfResults();
}

function orderShelf(key) {
  const scope=shelfKey();
  if (!scope || !(key in SORT_LABELS)) return;
  if (tab==='fp') scope.sort=key;
  else sortBy[f]=key;
  refreshShelfResults();
}

function updateShelfMeta(count,total) {
  const scope=shelfKey();
  if (!scope) return;
  const tools=shelfTools();
  if (!tools) return;
  const opt=shelfOptions(scope);
  const suffix=tab==='w' ? (count===1?'título en curso':'títulos en curso') : isFriendWatching() ? (count===1?'serie en curso':'series en curso') :
    tab==='fp' ? (friendView.tab==='pending' ? (count===1?'pendiente':'pendientes') : (count===1?'valorada':'valoradas')) :
    count===1?'título':'títulos';
  const meta=tools.querySelector('.k-count');
  const label=tab==='fp' && friendView.tab==='pending' && count!==total ? `${count} de ${total} pendientes` : `${count} ${suffix}`;
  if (meta.textContent!==label) meta.textContent=label;
  const select=tools.querySelector('.k-order select');
  if (select.value!==opt.sort) select.value=opt.sort;
  tools.querySelector('.k-order span').textContent=SORT_LABELS[opt.sort] || 'Recientes';
  const active=[['genre',opt.genre],['year',yearLabel(opt.year)],['platform',opt.platform?.name]].filter(([,v])=>v);
  const trigger=tools.querySelector('.k-filter-trigger');
  trigger.toggleAttribute('data-active',!!active.length);
  trigger.setAttribute('aria-label',active.length ? 'Filtros activos, '+active.map(([,v])=>v).join(', ') : 'Filtros');
  const tokens=tools.querySelector('.k-active');
  const html=active.map(([id,text])=>`<button type="button" aria-label="Quitar filtro ${E(text)}" onclick="removeShelfFilter('${id}')">${E(text)}<span aria-hidden="true">×</span></button>`).join('');
  if (tokens.dataset.rendered!==html) {
    tokens.innerHTML=html;
    tokens.dataset.rendered=html;
  }
  const msg=tools.querySelector('.k-availability');
  const idx=platformIndexes.get(scope);
  const detail=platformScan?.index===idx && idx ? `Consultando ${idx.done} de ${idx.total}` :
    idx?.failures ? `${idx.failures} sin confirmar <button type="button" onclick="retryAvailability()">Reintentar</button>` : '';
  const status=opt.platform ? 'España · JustWatch'+(detail?' · '+detail:'') : '';
  if (msg.dataset.rendered!==status) {msg.innerHTML=status;msg.dataset.rendered=status;}
}

function yearLabel(value) {
  if (!value) return '';
  return value.endsWith('s') ? `${parseInt(value,10)}–${parseInt(value,10)+9}` : value;
}
function yearMatches(value,chosen) {
  if (!chosen) return true;
  const y=parseInt(value,10);
  return chosen.endsWith('s') ? Math.floor(y/10)*10===parseInt(chosen,10) : String(y)===chosen;
}

function filterOptions(items,opts) {
  const genres=new Map(), years=new Map(), decades=new Map();
  for (const x of items) {
    const genre=mainGenre(x);
    if (genre) genres.set(genre.toLowerCase(),genre);
    const y=parseInt(x.year,10);
    if (!(y>0 && y<10000)) continue;
    const d=Math.floor(y/10)*10;
    years.set(y,(years.get(y)||0)+1);
    decades.set(d,(decades.get(d)||0)+1);
  }
  if (opts.genre) genres.set(opts.genre.toLowerCase(),opts.genre);
  const genreOptions=[['','Todos los géneros'], ...[...genres.values()].sort((a,b)=>a.localeCompare(b,'es')).map(g=>[g,g])];
  return {genreOptions,years,decades};
}

let filtering=null;
// Antes de enlazar eventos, adaptar las páginas que aún tengan la estructura
// de la v77/v78. El navegador puede haber actualizado solo app.js.
function prepareLibraryLayout() {
  let header=$('#h');
  if (!header) {
    header=document.createElement('header');
    header.id='h';
    document.body.insertBefore(header,$('#v'));
  }
  if (!header.querySelector('#own-tools') || !header.querySelector('#u-pill') || !header.querySelector('#lg')) {
    $('#lg')?.remove();
    header.style.display='none';
    header.innerHTML=`
    <div id="h-top">
      <button type="button" class="lgw" id="lg" aria-label="Kino, ir al inicio" onclick="home()">
        <img class="lg k" alt="" width="768" height="432" decoding="async" src="kino-dark.webp" onerror="this.onerror=null;this.src='assets/logo-dark.png'">
        <img class="lg w" alt="" width="768" height="432" decoding="async" src="kino-light.webp" onerror="this.onerror=null;this.src='assets/logo-light.png'">
      </button>
      <button type="button" id="u-pill" class="u-pill" aria-label="Abrir perfil" onclick="openAccountTab()"></button>
    </div>
    <div id="own-tools" class="k-tools"></div>`;
  }

  // El + de las versiones anteriores estaba fuera de la barra inferior.
  const nav=$('#nv');
  if (!nav.querySelector('.k-nav')) {
    $('#fab')?.remove();
    nav.replaceChildren();
    nav.style.display='none';
  }
  nav.setAttribute('aria-label','Navegación principal');

  let dialog=$('#k-filters');
  if (!dialog) {
    dialog=document.createElement('dialog');
    dialog.id='k-filters';
    document.body.appendChild(dialog);
  }
  dialog.setAttribute('aria-labelledby','k-filter-title');
  if (['#k-filter-form','#gs','#k-year','#k-platform','.k-close'].some(s=>!dialog.querySelector(s))) {
    dialog.innerHTML=`
    <form id="k-filter-form">
      <div class="k-panel-title">
        <h2 id="k-filter-title">Filtros</h2>
        <button type="button" class="k-close" aria-label="Cerrar sin aplicar" onclick="closeFilters()">×</button>
      </div>
      <label>Género<select id="gs"></select></label>
      <label>Año o década<select id="k-year"></select></label>
      <label>Plataforma<select id="k-platform"></select></label>
      <p class="su">Disponibilidad en España · JustWatch</p>
      <div class="k-panel-actions">
        <button type="button" onclick="clearShelfFilters()">Limpiar filtros</button>
        <button type="submit">Aplicar</button>
      </div>
    </form>`;
  }
  return dialog;
}
const panel=prepareLibraryLayout();
// Adaptar también el control nativo de páginas anteriores que sigan en caché.
const filterForm=panel.querySelector('#k-filter-form');
const yearField=filterForm.querySelector('#k-year').parentElement;
yearField.innerHTML=`<span id="k-year-label">Año o década</span>
  <button type="button" id="k-year" aria-labelledby="k-year-label k-year-value" aria-controls="k-year-picker">
    <span id="k-year-value">Todos los años</span>
    ${shelfIcon('<path d="m6 9 6 6 6-6"/>',18)}
  </button>`;
const yearButton=yearField.querySelector('#k-year');
const yearPicker=document.createElement('section');
yearPicker.id='k-year-picker';
yearPicker.hidden=true;
panel.appendChild(yearPicker);

function setDraftYear(value) {
  yearButton.value=value || '';
  $('#k-year-value').textContent=yearLabel(yearButton.value) || 'Todos los años';
}

function returnToFilters(refocus=true) {
  yearPicker.hidden=true;
  yearPicker.replaceChildren();
  filterForm.hidden=false;
  panel.setAttribute('aria-labelledby','k-filter-title');
  panel.scrollTop=0;
  if (refocus) yearButton.focus({preventScroll:true});
}

function chooseYear(value) {
  if (!filtering || yearPicker.hidden) return;
  setDraftYear(value);
  returnToFilters();
}

function backInFilters() {
  if (yearPicker.hidden) return closeFilters();
  if (filtering.decade!==null) return showYearPicker(null);
  returnToFilters();
}

function showYearPicker(decade) {
  if (!filtering) return;
  const {years,decades}=filtering;
  const selected=yearButton.value;
  filtering.decade=decade;
  const root=decade===null;
  const heading=root ? 'Décadas' : yearLabel(decade+'s');
  const back=root ? 'Filtros' : 'Todas las décadas';
  const reset=selected ? '<button type="button" class="ky-row ky-reset" onclick="chooseYear(\'\')">Todos los años</button>' : '';
  let content;
  if (root) {
    const keys=[...decades.keys()].sort((a,b)=>b-a);
    if (!keys.length) keys.push(Math.floor(new Date().getFullYear()/10)*10);
    const active=Math.floor(parseInt(selected,10)/10)*10;
    content=reset+`<div class="ky-list">${keys.map(d=>`
      <button type="button" class="ky-row ky-decade" data-decade="${d}" onclick="showYearPicker(${d})"
        ${active===d?'aria-current="true"':''}>
        <span>${yearLabel(d+'s')}</span><span class="ky-count">${decades.get(d)||0}</span>
        ${shelfIcon('<path d="m9 6 6 6-6 6"/>',17)}
      </button>`).join('')}</div>`;
  } else {
    const key=decade+'s', total=decades.get(decade)||0;
    const cells=Array.from({length:10},(_,i)=>{
      const year=decade+i, count=years.get(year)||0;
      return `<button type="button" class="ky-cell" data-year="${year}" aria-pressed="${selected===String(year)}"
        ${count ? `onclick="chooseYear('${year}')"` : 'disabled'}>
        ${year}${count ? `<small>(${count})</small>` : ''}
      </button>`;
    });
    content=`<button type="button" class="ky-row ky-all" aria-pressed="${selected===key}"
        onclick="chooseYear('${key}')" ${total?'':'disabled'}>Toda la década<span class="ky-count">${total}</span></button>
      <div class="ky-grid" role="group" aria-label="Años de ${heading}">${cells.join('')}</div>`;
  }
  yearPicker.innerHTML=`<div class="ky-top">
      <button type="button" class="ky-back" onclick="backInFilters()">${shelfIcon('<path d="m15 6-6 6 6 6"/>',18)}${back}</button>
      <button type="button" class="k-close" aria-label="Cerrar sin aplicar" onclick="closeFilters()">×</button>
    </div>
    <h2 tabindex="-1" id="ky-title">${heading}</h2>${content}`;
  filterForm.hidden=true;
  yearPicker.hidden=false;
  panel.setAttribute('aria-labelledby','ky-title');
  panel.scrollTop=0;
  yearPicker.querySelector('#ky-title').focus({preventScroll:true});
}

yearButton.onclick=()=>{
  if (!filtering) return;
  const d=Math.floor(parseInt(yearButton.value,10)/10)*10;
  showYearPicker(filtering.decades.has(d) ? d : null);
};

function showFilters(trigger) {
  const scope=shelfKey();
  if (!scope || filtering) return;
  const opts=shelfOptions(scope);
  const items=shelfItems(scope).filter(x=>opts.type==='all' || x.type===opts.type);
  const {genreOptions,years,decades}=filterOptions(items,opts);
  function fill(el,rows,value) {
    el.replaceChildren(...rows.map(([key,label])=>new Option(label,key)));
    el.value=value || '';
  }
  fill($('#gs'),genreOptions,opts.genre);
  setDraftYear(opts.year);
  const idx=platformIndexes.get(scope);
  const ready=idx && idx.done===idx.total && !idx.failures && idx.until>Date.now();
  const counts=new Map();
  if (ready) {
    for (const item of items) {
      const row=idx.rows.get(platformItemKey(item));
      for (const service of row?.list || []) counts.set(service.key,(counts.get(service.key)||0)+1);
    }
  }
  const brands=watchBrands.map(b=>[b.key,b.name+(ready?` (${counts.get(b.key)||0})`:'')]);
  fill($('#k-platform'),[['','Todas las plataformas'],...brands],opts.platform?.key);
  filtering={scope,trigger,years,decades,decade:null};
  panel.scrollTop=0;
  if (panel.showModal) panel.showModal();
  else {panel.setAttribute('open','');panel.classList.add('k-legacy');}
  document.documentElement.classList.add('k-lock');
  panel.querySelector('.k-close').focus({preventScroll:true});
}
function closeFilters() {
  if (!filtering) return;
  const {trigger}=filtering;
  if (!yearPicker.hidden) returnToFilters(false);
  filtering=null;
  document.documentElement.classList.remove('k-lock');
  if (panel.close) panel.close();
  else panel.removeAttribute('open');
  if (trigger.isConnected) trigger.focus({preventScroll:true});
}
function setShelfFilters(scope,genre,year,platform) {
  if (!scope || scope!==shelfKey()) return;
  if (tab==='fp') Object.assign(scope,{genre,year,platform});
  else {
    gf=genre; yf=year;
    if (platform) platformSelections.set(tab,platform);
    else platformSelections.delete(tab);
  }
  ensurePlatformIndex();
  refreshShelfResults();
}
function applyShelfFilters(e) {
  e.preventDefault();
  if (!filtering || !yearPicker.hidden) return;
  const {scope}=filtering;
  const brand=watchBrands.find(b=>b.key===$('#k-platform').value);
  closeFilters();
  setShelfFilters(scope,$('#gs').value,yearButton.value,brand ? {key:brand.key,name:brand.name}:null);
}
function clearShelfFilters() {
  if (!filtering) return;
  const {scope}=filtering;
  closeFilters();
  setShelfFilters(scope,'','',null);
}
function removeShelfFilter(key) {
  const scope=shelfKey();
  if (!scope) return;
  const {genre,year,platform}=shelfOptions(scope);
  setShelfFilters(scope,key==='genre'?'':genre,key==='year'?'':year,key==='platform'?null:platform);
  shelfTools().querySelector('.k-filter-trigger').focus({preventScroll:true});
}
filterForm.addEventListener('submit',applyShelfFilters);
$('#v').addEventListener('keydown',e=>{
  if (!['Enter',' '].includes(e.key) || !e.target.classList.contains('cd') || e.target.getAttribute('role')!=='button') return;
  e.preventDefault();
  if (!e.repeat) e.target.click();
});
panel.addEventListener('cancel',e=>{e.preventDefault();backInFilters();});
panel.addEventListener('click',e=>{if(e.target===panel)closeFilters();});
document.addEventListener('keydown',e=>{
  if (e.key!=='Escape') return;
  if ($('#kd-poster-menu:not([hidden])')) {e.preventDefault();closePosterActions(true);return}
  if (filtering) {e.preventDefault();backInFilters();}
  else if ($('#frv-ov')) closeFriendReviewsModal();
  else if ($('#fpi-ov')) closeFriendItemModal();
  else if ($('#soc-ov')) closeSocConfirmModal();
  else if ($('#bk-ov')) closeBackupModal();
  else if ($('#del-ov')) closeDeleteModal();
  else if (tab==='news' && $('#kn-picker') && !$('#kn-picker').hidden) closeNewsCalendar(true);
  else if (tab==='news' && news?.detail) closeNewsGroup();
  else if (titleSheet && !e.defaultPrevented && !savingEditor) {
    if ($('#vw .kd-dismiss')) dismissMoviePoster();
    else if ($('#vw img')) { $('#vw').replaceChildren(); $('#pv')?.focus({preventScroll:true}); }
    else if ($('#kr-form')) closeQuickGrade();
    else if (readingTitle() && !$('#poster-picker') && !$('#ke-panel')) {e.preventDefault();closeReadTitle();}
  }
  else if (curUser && tab==='fp' && !e.target.closest('input,textarea,select,[contenteditable]')) {
    if (friendView?.tab==='stats' && statsView && statsView.page!=='home') statGo('home');
    else backFromFriend();
  }
  else if (curUser && tab==='settings' && !$('#m').children.length) showSettings(false);
});

function toast(t) {
  let e = $('#to');
  e.textContent = t;
  e.className = 'on';
  setTimeout(() => e.className = '', 2000);
}

const matchTab = x =>
  tab == 'p' ? x.st == 'p' :
  tab == 'w' ? x.st == 'w' :
  (x.st != 'p' && x.st != 'w');

function renderAuthScreen() {
  $('#h').style.display = 'none';
  $('#nv').style.display = 'none';

  if (CLOUD_ENABLED) {
    let localCount = localCandidates.length;
    let tabs = `
      <div class="acc-tabs auth-tabs" aria-label="Acceso a Kino">
        <button type="button" class="chip${authTab === 'login' ? ' on' : ''}" data-view="login">Iniciar sesión</button>
        <button type="button" class="chip${authTab === 'signup' ? ' on' : ''}" data-view="signup">Crear cuenta</button>
      </div>
    `;
    let loginCard = `
      <form class="acc-card" onsubmit="loginCloudAccount(event)">
        <h2 style="margin:0 0 4px;font-size:18px">Iniciar sesión</h2>
        <p class="su" style="margin:0 0 12px">Tus películas y series se cargarán automáticamente desde la nube en cualquier dispositivo.</p>
        <label>Cinéfilo (@)<input id="log-user" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" placeholder="tucinefilo" required></label>
        <label>Contraseña<input id="log-pass" type="password" autocomplete="current-password" placeholder="Tu contraseña" required></label>
        <button type="submit" class="btn" style="margin-top:14px">Iniciar sesión</button>
      </form>
    `;
    let signupCard = `
      <form class="acc-card" onsubmit="createCloudAccount(event)">
        <h2 style="margin:0 0 4px;font-size:18px">Crear cuenta</h2>
        <p class="su" style="margin:0 0 10px">Tendrás tu biblioteca sincronizada automáticamente en el Mac, el móvil o cualquier navegador.</p>
        ${localCount > 0 ? `<div class="acc-mig">Hemos encontrado <b>${localCount} títulos</b> guardados en este dispositivo. Al crear tu cuenta se subirán automáticamente.</div>` : ''}
        <label>Nombre<input id="acc-name" placeholder="Tu nombre" oninput="suggestHandle(this.value)" required></label>
        <label>Cinéfilo (@)<input id="acc-handle" placeholder="tucinefilo" oninput="this.dataset.touched='1'" autocapitalize="none" autocorrect="off" required></label>
        <label>Contraseña (mínimo 6 caracteres)<input id="acc-pass" type="password" autocomplete="new-password" minlength="6" placeholder="Crea una contraseña" required></label>
        <p class="su" style="margin:10px 0 4px">Color del avatar</p>
        ${avatarSwatches()}
        <button type="submit" class="btn" style="margin-top:14px">Crear cuenta y entrar</button>
      </form>
    `;
    renderWithTabs($('#v'),`
      <div style="max-width:460px;margin:12px auto 32px">
        <h1 style="margin-bottom:4px">Kino</h1>
        <p class="su" style="margin-bottom:14px">Accede a tu biblioteca personal en cualquier dispositivo.</p>
        ${tabs}
        ${authTab === 'login' ? loginCard : signupCard}
      </div>
    `,'.auth-tabs',key=>{authTab=key;R();});
    return;
  }

  let legCount = Array.isArray(legacyData) ? legacyData.length : 0;
  let hasUsers = USERS.length > 0;

  let existingList = hasUsers ? `
    <div class="acc-card">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <b>Perfiles en este dispositivo</b>
        <small class="su">${USERS.length} ${USERS.length === 1 ? 'cinéfilo' : 'cinéfilos'}</small>
      </div>
      ${USERS.map(u => `
        <div class="acc-item" onclick="loginAccount('${u.id}')">
          <div class="acc-item-l">
            <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}</i>
            <div class="acc-item-tx">
              <b>${E(u.name)}</b>
              <small>@${E(u.handle)}${u.pinHash ? ' · Protegida con PIN' : ''}</small>
            </div>
          </div>
          <span class="su">${accLoginUid === u.id ? '▾' : 'Entrar ›'}</span>
        </div>
        ${accLoginUid === u.id ? `
          <div class="row2" style="margin-top:8px" onclick="event.stopPropagation()">
            <input id="acc-login-pin" type="password" placeholder="PIN o contraseña" onkeydown="if(event.key=='Enter')loginAccount('${u.id}')">
            <button type="button" class="btn" onclick="loginAccount('${u.id}')">Entrar</button>
          </div>
        ` : ''}
      `).join('')}
    </div>
  ` : '';

  let createCard = `
    <form class="acc-card" onsubmit="createAccount(event)">
      <h2 style="margin:0 0 4px;font-size:18px">Crear cuenta</h2>
      <p class="su" style="margin:0 0 10px">Cada cinéfilo tiene su propia biblioteca, listas y copias de seguridad.</p>
      ${legCount > 0 ? `<div class="acc-mig">Hemos encontrado <b>${legCount} títulos</b> guardados en este dispositivo. Se vincularán automáticamente a esta cuenta.</div>` : ''}
      <label>Nombre<input id="acc-name" placeholder="Tu nombre" oninput="suggestHandle(this.value)" required></label>
      <label>Cinéfilo (@)<input id="acc-handle" placeholder="tucinefilo" oninput="this.dataset.touched='1'" autocapitalize="none" autocorrect="off" required></label>
      <label>Contraseña o PIN (opcional)<input id="acc-pin" type="password" placeholder="Déjalo vacío para entrar directo"></label>
      <p class="su" style="margin:10px 0 4px">Color del avatar</p>
      ${avatarSwatches()}
      <button type="submit" class="btn" style="margin-top:14px">Crear cuenta y entrar</button>
    </form>
  `;

  $('#v').innerHTML = `
    <div style="max-width:460px;margin:12px auto 32px">
      <h1 style="margin-bottom:4px">Kino</h1>
      <p class="su" style="margin-bottom:14px">Elige tu perfil o crea una cuenta nueva.</p>
      ${existingList}
      ${createCard}
      <div class="acc-mig" style="margin-top:12px"><b>Modo local activo:</b> para iniciar sesión con tu cuenta desde cualquier dispositivo sin descargar copias, añade <code>SUPABASE_URL</code> y <code>SUPABASE_KEY</code> al principio de <code>app.js</code>.</div>
    </div>
  `;
}

function renderLocalMigrationCard() {
  if (!CLOUD_ENABLED || !cloudSession || !cloudLoaded) return '';
  let pending = getPendingLocalCandidates();
  if (!pending.length) return '';
  return `
    <div class="acc-card" style="border-color:var(--a)">
      <b>Títulos locales detectados (${pending.length})</b>
      <p class="su" style="margin:6px 0 10px">Hay ${pending.length === 1 ? '1 título guardado' : `${pending.length} títulos guardados`} solo en este dispositivo que no están en tu cuenta. Puedes subirlos sin duplicar nada.</p>
      <div class="row2">
        <button type="button" class="btn" onclick="migrateLocalToCloud()">Subir a mi cuenta</button>
        <button type="button" class="btn alt" onclick="dismissLocalMigration()">Ocultar aviso</button>
      </div>
    </div>
  `;
}

const accountIcons = {
  back: shelfIcon('<path d="m15 5-7 7 7 7"/>',23),
  gear: shelfIcon('<path d="M19.76 10.06 22.17 10.39 22.17 13.61 19.76 13.94 18.86 16.12 20.33 18.05 18.05 20.33 16.12 18.86 13.94 19.76 13.61 22.17 10.39 22.17 10.06 19.76 7.88 18.86 5.95 20.33 3.67 18.05 5.14 16.12 4.24 13.94 1.83 13.61 1.83 10.39 4.24 10.06 5.14 7.88 3.67 5.95 5.95 3.67 7.88 5.14 10.06 4.24 10.39 1.83 13.61 1.83 13.94 4.24 16.12 5.14 18.05 3.67 20.33 5.95 18.86 7.88Z"/><circle cx="12" cy="12" r="3.3"/>',23),
  edit: shelfIcon('<path d="m15 5 4 4M4 16 17 3a1.5 1.5 0 0 1 2 0l2 2a1.5 1.5 0 0 1 0 2L8 20l-5 1Z"/>',16),
  sync: shelfIcon('<path d="M3 11a9 9 0 0 1 15.4-5.3L21 8m0-5v5h-5m5 5a9 9 0 0 1-15.4 5.3L3 16m0 5v-5h5"/>',18),
  cloud: shelfIcon('<path d="M7 19a5 5 0 0 1-1.5-9.8A7 7 0 0 1 19 10a4.5 4.5 0 0 1-.5 9Z"/>'),
  play: shelfIcon('<circle cx="12" cy="12" r="9.5"/><path d="m10 8 6 4-6 4Z"/>'),
  phone: shelfIcon('<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18.5h2"/>'),
  info: shelfIcon('<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-5m0-3.5v.1"/>'),
  logout: shelfIcon('<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5m5-14 5 5-5 5m5-5H9"/>'),
  trash: shelfIcon('<path d="M3 6h18m-12 0V3h6v3m-10 0 1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14m-9 4v7m4-7v7"/>')
};

function showSettings(open) {
  tab = open ? 'settings' : 'u';
  accEditOpen = false;
  R();
  scrollTo({top:0,behavior:'auto'});
  $(open ? '#account-title' : '#account-settings')?.focus({preventScroll:true});
}

function accountHeader(settings) {
  return `<div class="ap-head">
    <button type="button" class="ap-back" aria-label="${settings?'Volver al perfil':'Volver'}" onclick="${settings?'showSettings(false)':'closeAccountTab()'}">${accountIcons.back}</button>
    <h1 id="account-title" tabindex="-1">${settings?'Ajustes':'Perfil'}</h1>
    ${settings?'':`<button type="button" id="account-settings" aria-label="Ajustes" title="Ajustes" onclick="showSettings(true)">${accountIcons.gear}</button>`}
  </div>`;
}

function openAccountShelf(key) {
  // Cada cifra corresponde a la lista completa, incluso si se llega desde una búsqueda.
  q = gf = yf = '';
  f = 'all';
  platformSelections.delete(key);
  navigateShelf(key);
}

function toggleProfileEdit() {
  accEditOpen = !accEditOpen;
  accColorIdx = curUser.colorIdx ?? 0;
  R();
  $(accEditOpen ? '#ed-u-name' : '#ap-edit')?.focus({preventScroll:true});
}

function accountShelfTotals() {
  const watching = D.filter(x=>x.st==='w').length;
  const pending = D.filter(x=>x.st==='p').length;
  return [['l','Vistas',D.length-watching-pending],['w','Viendo',watching],['p','Pendientes',pending]];
}

function renderAccountView() {
  const u = curUser;
  const totals = accountShelfTotals();
  const cloud = CLOUD_ENABLED && cloudSession;
  const editBlock = accEditOpen ? `
    <form class="acc-card" onsubmit="saveProfileChanges(event)">
      <h3 style="margin-top:0">Editar perfil</h3>
      <label>Nombre<input id="ed-u-name" value="${E(u.name)}" required></label>
      <label>Cinéfilo (@)<input id="ed-u-handle" value="${E(u.handle)}" autocapitalize="none" autocorrect="off" ${CLOUD_ENABLED ? 'disabled' : 'required'}></label>
      <p class="su" style="margin:10px 0 4px">Color del avatar</p>
      ${avatarSwatches()}
      <label>${CLOUD_ENABLED ? 'Nueva contraseña (mín. 6 caracteres)' : 'Nueva contraseña o PIN'}<input id="ed-u-pin" type="password" placeholder="${CLOUD_ENABLED ? 'Déjalo vacío para mantenerla' : (u.pinHash ? 'Escribe para cambiarla' : 'Añadir protección (opcional)')}"></label>
      ${!CLOUD_ENABLED && u.pinHash ? `<label style="display:flex;align-items:center;gap:8px;margin-top:8px;cursor:pointer"><input id="ed-u-clearpin" type="checkbox" style="width:auto;margin:0"> Quitar contraseña/PIN</label>` : ''}
      <div class="row2" style="margin-top:12px">
        <button type="submit" class="btn">Guardar cambios</button>
        <button type="button" class="btn alt" onclick="toggleProfileEdit()">Cancelar</button>
      </div>
    </form>
  ` : '';
  return `<section class="ap" aria-labelledby="account-title">
    ${accountHeader(false)}
    <div class="ap-identity">
      <i class="u-av lg" style="background:${userGrad(u)}">${userInitial(u)}</i>
      <div class="ap-name">
        <h2><span>${E(u.name)}</span>${cloud && u.isPrivate ? `<span class="soc-lk" role="img" aria-label="Cuenta privada">${SVG_LOCK}</span>` : ''}</h2>
        <p>@${E(u.handle)}</p>
      </div>
      <button type="button" id="ap-edit" aria-expanded="${accEditOpen}" onclick="toggleProfileEdit()">${accountIcons.edit}${accEditOpen?'Cerrar':'Editar perfil'}</button>
    </div>
    ${editBlock}
    <div class="ap-totals" role="group" aria-label="Tu biblioteca">
      ${totals.map(([key,label,count])=>`<button type="button" data-shelf="${key}" onclick="openAccountShelf(this.dataset.shelf)"><b>${count}</b>${label}</button>`).join('')}
    </div>
    <div class="ap-sync">
      <span role="status"><i class="sync-dot ${cloud?syncState:''}" aria-hidden="true"></i><span id="sync-pill-tx">${E(getSyncLabel())}</span></span>
      ${cloud?`<button type="button" id="ap-sync-btn" onclick="syncPullCloud(false)" ${syncState==='syncing'?'disabled':''}>${accountIcons.sync}Sincronizar datos</button>`:''}
    </div>
    ${renderLocalMigrationCard()}
    ${renderFriendsCard()}
  </section>`;
}

const trailerLabels = {tap:'Al tocar',auto:'Automático',direct:'Solo directos'};
function accountPrivacyNote(isPrivate) {
  return isPrivate?'Solo los seguidores que aceptes verán tus notas, pendientes y estadísticas.':'Cualquier cinéfilo puede seguirte y ver tus notas, pendientes y estadísticas.';
}
function renderSettingsView() {
  const u = curUser;
  const otherUsers = CLOUD_ENABLED ? [] : USERS.filter(x=>x.id!==u.id);
  const icon = accountIcons;
  const arrow = statArrow();
  const mode = trailerMode();
  const version = VER.split(' ')[0];
  return `<section class="ap ap-settings" aria-labelledby="account-title">
    ${accountHeader(true)}
    <h2>Cuenta</h2>
    <div class="ap-group">
      ${CLOUD_ENABLED && cloudSession ? `<button type="button" role="switch" aria-checked="${!!u.isPrivate}" aria-label="Cuenta privada" aria-describedby="ap-privacy-note" id="ap-privacy" class="ap-row" onclick="toggleAccountPrivacy()">
        ${SVG_LOCK}<span class="ap-row-name">Cuenta privada
          <small id="ap-privacy-note">${accountPrivacyNote(u.isPrivate)}</small>
        </span><span class="priv-sw${u.isPrivate?' on':''}" aria-hidden="true"><i></i></span>
      </button>`:''}
      <button type="button" id="ap-backup" class="ap-row" onclick="openBackupModal()">${icon.cloud}<span class="ap-row-name">Copia de seguridad</span>${arrow}</button>
    </div>
    ${otherUsers.length ? `
      <div class="acc-card">
        <b>Otros perfiles en este dispositivo</b>
        ${otherUsers.map(ou => `
          <div class="acc-item" onclick="loginAccount('${ou.id}')">
            <div class="acc-item-l">
              <i class="u-av" style="background:${userGrad(ou)}">${userInitial(ou)}</i>
              <div class="acc-item-tx">
                <b>${E(ou.name)}</b>
                <small>@${E(ou.handle)}</small>
              </div>
            </div>
            <span class="su">${accLoginUid === ou.id ? '▾' : 'Cambiar ›'}</span>
          </div>
          ${accLoginUid === ou.id ? `
            <div class="row2" style="margin-top:8px" onclick="event.stopPropagation()">
              <input id="acc-login-pin" type="password" placeholder="PIN o contraseña" onkeydown="if(event.key=='Enter')loginAccount('${ou.id}')">
              <button type="button" class="btn" onclick="loginAccount('${ou.id}')">Entrar</button>
            </div>
          ` : ''}
        `).join('')}
      </div>
    ` : ''}
    <h2>Preferencias</h2>
    <div class="ap-group">
      <details>
        <summary class="ap-row">${icon.play}<span class="ap-row-name">Tráileres</span><span id="ap-trailer-label">${trailerLabels[mode]}</span>${arrow}</summary>
        <div class="ap-info">
          <label>Si no hay vídeo directo
            <select class="wp-mode" id="wp-mode" onchange="saveTrailerMode(this)">
              ${[['tap','Reproducir al tocar la imagen'],['auto','Reproducir automáticamente'],['direct','Solo vídeos directos']].map(([value,label])=>`<option value="${value}" ${mode===value?'selected':''}>${label}</option>`).join('')}
            </select>
          </label>
          <p>Kino busca primero un vídeo directo. Si no lo encuentra, Vimeo y YouTube pueden mostrar anuncios y controles. «Solo vídeos directos» excluye ambos.</p>
        </div>
      </details>
    </div>
    <h2>Aplicación</h2>
    <div class="ap-group">
      <button type="button" class="ap-row" id="ap-update" onclick="upd()">${icon.sync}<span class="ap-row-name">Buscar actualización</span><span title="Kino ${E(VER)}">${E(version)}</span>${arrow}</button>
      <details>
        <summary class="ap-row">${icon.phone}<span class="ap-row-name">Instalar en el móvil</span>${arrow}</summary>
        <div class="ap-info">En Safari, pulsa Compartir y elige «Añadir a pantalla de inicio». En Android, abre el menú del navegador y pulsa «Instalar aplicación» o «Añadir a pantalla de inicio».</div>
      </details>
      <details>
        <summary class="ap-row">${icon.info}<span class="ap-row-name">Créditos y fuentes</span>${arrow}</summary>
        <div class="ap-info"><p>Kino ${E(VER)}</p>
        <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer"><img src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNzMuNDIgMzUuNTIiPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0iYSIgeTE9IjE3Ljc2IiB4Mj0iMjczLjQyIiB5Mj0iMTcuNzYiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiM5MGNlYTEiLz48c3RvcCBvZmZzZXQ9Ii41NiIgc3RvcC1jb2xvcj0iIzNjYmVjOSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzAwYjNlNSIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxnIGRhdGEtbmFtZT0iTGF5ZXIgMiI+PHBhdGggZD0iTTE5MS44NSAzNS4zN2g2My45YTE3LjY3IDE3LjY3IDAgMDAxNy42Ny0xNy42N0ExNy42NyAxNy42NyAwIDAwMjU1Ljc1IDBoLTYzLjlhMTcuNjcgMTcuNjcgMCAwMC0xNy42NyAxNy43IDE3LjY3IDE3LjY3IDAgMDAxNy42NyAxNy42N3ptLTE4MS43NS4wNWg3LjhWNi45MkgyOFYwSDB2Ni45aDEwLjF6bTI4LjEgMEg0NlY4LjI1aC4xbDguOTUgMjcuMTVoNkw3MC4zIDguMjVoLjFWMzUuNGg3LjhWMEg2Ni40NWwtOC4yIDIzLjFoLS4xTDUwIDBIMzguMnpNODkuMTQuMTJoMTEuN2EzMy41NiAzMy41NiAwIDAxOC4wOCAxIDE4LjUyIDE4LjUyIDAgMDE2LjY3IDMuMDggMTUuMDkgMTUuMDkgMCAwMTQuNTMgNS41MiAxOC41IDE4LjUgMCAwMTEuNjcgOC4yNSAxNi45MSAxNi45MSAwIDAxLTEuNjIgNy41OCAxNi4zIDE2LjMgMCAwMS00LjM4IDUuNSAxOS4yNCAxOS4yNCAwIDAxLTYuMzUgMy4zNyAyNC41MyAyNC41MyAwIDAxLTcuNTUgMS4xNUg4OS4xNHptNy44IDI4LjJoNGEyMS42NiAyMS42NiAwIDAwNS0uNTVBMTAuNTggMTAuNTggMCAwMDExMCAyNmE4LjczIDguNzMgMCAwMDIuNjgtMy4zNSAxMS45IDExLjkgMCAwMDEtNS4wOCA5Ljg3IDkuODcgMCAwMC0xLTQuNTIgOS4xNyA5LjE3IDAgMDAtMi42My0zLjE4QTExLjYxIDExLjYxIDAgMDAxMDYuMjIgOGExNy4wNiAxNy4wNiAwIDAwLTQuNjgtLjYzaC00LjZ6TTEzMy4wOS4xMmgxMy4yYTMyLjg3IDMyLjg3IDAgMDE0LjYzLjMzIDEyLjY2IDEyLjY2IDAgMDE0LjE3IDEuMyA3Ljk0IDcuOTQgMCAwMTMgMi43MiA4LjM0IDguMzQgMCAwMTEuMTUgNC42NSA3LjQ4IDcuNDggMCAwMS0xLjY3IDUgOS4xMyA5LjEzIDAgMDEtNC40MyAyLjgyVjE3YTEwLjI4IDEwLjI4IDAgMDEzLjE4IDEgOC41MSA4LjUxIDAgMDEyLjQ1IDEuODUgNy43OSA3Ljc5IDAgMDExLjU3IDIuNjIgOS4xNiA5LjE2IDAgMDEuNTUgMy4yIDguNTIgOC41MiAwIDAxLTEuMiA0LjY4IDkuMzIgOS4zMiAwIDAxLTMuMSAzIDEzLjM4IDEzLjM4IDAgMDEtNC4yNyAxLjY1IDIyLjUgMjIuNSAwIDAxLTQuNzMuNWgtMTQuNXptNy44IDE0LjE1aDUuNjVhNy42NSA3LjY1IDAgMDAxLjc4LS4yIDQuNzggNC43OCAwIDAwMS41Ny0uNjUgMy40MyAzLjQzIDAgMDAxLjEzLTEuMiAzLjYzIDMuNjMgMCAwMC40Mi0xLjhBMy4zIDMuMyAwIDAwMTUxIDguNmEzLjQyIDMuNDIgMCAwMC0xLjIzLTEuMTNBNi4wNyA2LjA3IDAgMDAxNDggNi45YTkuOSA5LjkgMCAwMC0xLjg1LS4xOGgtNS4zem0wIDE0LjY1aDdhOC4yNyA4LjI3IDAgMDAxLjgzLS4yIDQuNjcgNC42NyAwIDAwMS42Ny0uNyAzLjkzIDMuOTMgMCAwMDEuMjMtMS4zIDMuOCAzLjggMCAwMC40Ny0xLjk1IDMuMTYgMy4xNiAwIDAwLS42Mi0yIDQgNCAwIDAwLTEuNTgtMS4xOCA4LjIzIDguMjMgMCAwMC0yLS41NSAxNS4xMiAxNS4xMiAwIDAwLTIuMDUtLjE1aC01Ljl6IiBmaWxsPSJ1cmwoI2EpIiBkYXRhLW5hbWU9IkxheWVyIDEiLz48L2c+PC9zdmc+" alt="TMDB" width="93" style="display:block;margin:14px 0 8px"></a>
        <p lang="en" style="margin:0 0 8px">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        <p style="margin:0">Información e imágenes de TMDB. Identificadores de Wikidata. Disponibilidad en España de JustWatch a través de TMDB. Avances de Apple, distribuidoras, Wikimedia Commons e Internet Archive, según disponibilidad.</p>
        </div>
      </details>
    </div>
    <div class="ap-group ap-session">
      <button type="button" class="ap-row" id="ap-logout" onclick="if(confirm('¿${CLOUD_ENABLED?'Cerrar sesión':'Salir de este perfil'}?')) logoutUser()">${icon.logout}<span class="ap-row-name">${CLOUD_ENABLED?'Cerrar sesión':'Cambiar / Salir'}</span>${arrow}</button>
      <button type="button" class="ap-row" id="ap-delete" onclick="openDeleteModal()">${icon.trash}<span class="ap-row-name">Eliminar cuenta</span>${arrow}</button>
    </div>
  </section>`;
}

function ensureUserPill() {
  if (!curUser || !ownTab()) return;
  const pill=$('#u-pill');
  mountNewsLink(pill);
  pill.innerHTML=`<i class="u-av" style="background:${userGrad(curUser)}">${userInitial(curUser)}${avatarDotHtml()}</i><span>@${E(curUser.handle)}</span>`;
}
// La navegación permanece montada al filtrar o sincronizar.
function navigateShelf(key) {
  closeFilters();
  if (tab===key) {
    if (key==='t' && statsView && statsView.page!=='home') statGo('home');
    scrollTo({top:0,behavior:'auto'});return;
  }
  if (key==='w' || tab==='w') f='all';
  tab=key;
  friendView=null;
  R();
  scrollTo({top:0,behavior:'auto'});
}
function renderNav() {
  const nav=$('#nv');
  if (tab==='fp' && friendView?.user) return renderProfileNav(nav);
  if (nav.hasAttribute('data-profile')) {
    nav.innerHTML='';
    delete nav.dataset.profile;
    nav.setAttribute('aria-label','Navegación principal');
  }
  if (!nav.children.length) {
    const entries=[['l','Vistas'],['p','Pendientes'],['+','Añadir'],['w','Viendo'],['t','Estadísticas']];
    nav.innerHTML='<div class="k-nav">'+entries.map(([key,title])=>key==='+' ?
      `<button type="button" id="fab" aria-label="Añadir a mi biblioteca" onclick="op()">${shelfIcon('<path d="M5 12h14M12 5v14"/>',23)}</button>` :
      `<button type="button" data-page="${key}" onclick="navigateShelf('${key}')"><span aria-hidden="true">${NAV_ICONS[key]}</span>${title}</button>`
    ).join('')+'</div>';
  }
  nav.style.display='';
  nav.querySelectorAll('[data-page]').forEach(button=>{
    const active=tab===button.dataset.page;
    button.classList.toggle('on',active);
    if (active) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
}
function refreshShelfResults() {
  if (!shelfKey()) return;
  if (tab==='fp') renderFriendGridOnly();
  else {
    paintOwnShelf();
    scheduleTrailerWarmup();
  }
}

function R() {
  stopListWork();
  kinoShare.refresh();
  kinoExplore.refreshAccess();
  if (tab!=='news' || !curUser) {
    news=null;
    if (newsDialog) closeFriendItemModal();
  }
  socialFilter.clear();
  if (!statsOwner()) statsView=null;
  if (!curUser) {
    closeFilters();
    mainTypeFilter.clear();
    resetPlatforms();
    renderAuthScreen();
    return;
  }
  if (tab==='fp' && !friendView?.user) tab='u';
  clearPaneTabs($('#v'));
  const own=ownTab();
  $('#h').style.display=own?'':'none';
  renderNav();
  if (own) {
    ensureUserPill();
    const tools=$('#own-tools');
    if (!tools.children.length) tools.innerHTML=shelfControls();
    // Mantener el foco y el cursor del buscador cuando llegan datos en segundo plano.
    if ($('#s').value.toLowerCase()!==q) $('#s').value=q;
    if (gf && !D.some(x=>mainGenre(x).toLowerCase()===gf.toLowerCase())) gf='';
  } else {
    clearTrailerWarmup();
    if (tab==='fp') $('#v').innerHTML=renderFriendProfileView();
    else $('#v').innerHTML=tab==='news' ? renderNews() :
      tab==='u' ? renderAccountView() : tab==='settings' ? renderSettingsView() : ST();
    if (tab==='u') renderFriendsCardIntoDom();
    if (tab==='news') paintNews();
  }
  const scope=shelfKey();
  if (filtering && filtering.scope!==scope) closeFilters();
  for (const id of platformIndexes.keys()) {
    if (typeof id==='object' && id!==scope) platformIndexes.delete(id);
  }
  if (!scope) {
    if ($('#ks') && statsOwner()) statMount();
    else mainTypeFilter.clear();
    platformScan=null;
    return;
  }
  const tools=shelfTools();
  const types=tools.querySelector('.k-types');
  types.hidden=isFriendWatching();
  tools.classList.toggle('is-watching',types.hidden);
  if (types.hidden) mainTypeFilter.clear();
  else mainTypeFilter.render(types,shelfOptions(scope).type);
  ensurePlatformIndex();
  refreshShelfResults();
}

const seriesProgressBadge = x => {
  if (x.type != 's') return '';
  if (x.st != 'w') return '<i class="tg">Serie</i>';
  let tot=0, done=0;
  for (const season of Array.isArray(x.seasons) ? x.seasons : []) {
    if (!Array.isArray(season.eps)) continue;
    tot+=season.eps.length;
    for (const ep of season.eps) if (ep.s != null) done++;
  }
  return tot > 0 ? `<i class="tg">${done}/${tot} ep.</i>` : '<i class="tg">Viendo</i>';
};

// El filtro, el orden y las notas calculadas pertenecen a una única vista.
function selectShelfRows(items, options, own) {
  const {type,year,platform}=options;
  const genre=(options.genre || '').toLowerCase();
  const search=own ? options.q : String(options.q || '').trim().toLowerCase();
  const rows=items.filter(item =>
    (!own || matchTab(item)) &&
    (type==='all' || item.type===type) &&
    (!year || yearMatches(item.year,year)) &&
    (!genre || mainGenre(item).toLowerCase()===genre) &&
    (!search || shelfText(item).includes(search)) &&
    (!platform || platformMatches(item))
  );
  const order=options.sort;
  let scores=null;
  if (order==='top' || order==='bot') {
    scores=new Map();
    for (const item of rows) scores.set(item,sc(item));
    rows.sort(order==='top'
      ? (a,b)=>(scores.get(b) ?? -1)-(scores.get(a) ?? -1) || (a.ro ?? 1e9)-(b.ro ?? 1e9) || b.t-a.t
      : (a,b)=>(scores.get(a) ?? 99)-(scores.get(b) ?? 99) || a.title.localeCompare(b.title,'es'));
  } else if (order==='az') {
    rows.sort((a,b)=>a.title.localeCompare(b.title,'es'));
  } else {
    rows.sort(own ? (a,b)=>b.t-a.t : (a,b)=>(b.t||0)-(a.t||0));
  }
  return {rows,scores};
}

function paintOwnShelf() {
  const options=shelfOptions(tab);
  sort=options.sort;
  const {rows:L,scores}=selectShelfRows(D,options,true);
  let emptyMsg = tab == 'w'
    ? 'No tienes películas ni series en curso.'
    : 'Nada por aquí todavía. Pulsa + para añadir un título.';

  updateShelfMeta(L.length);
  let migCard = renderLocalMigrationCard();

  if (q || yf || gf || (f!=='all' && D.some(matchTab))) emptyMsg='No hay títulos que coincidan con los filtros seleccionados.';
  if (currentPlatform()) emptyMsg = platformScan?.scope === tab ? 'Buscando títulos disponibles…' :
    'No hay títulos que coincidan con los filtros seleccionados.';
  const host=$('#v'), prefix=BN()+migCard;
  if (!L.length) {
    stopListWork();
    host.innerHTML=prefix+`<p class="em">${emptyMsg}</p>`;
    return;
  }
  const card=(x,i)=>{
    const priority=i<(innerWidth<700?2:5);
    const score=scores ? scores.get(x) : sc(x);
    return `<div class="cd" role="button" tabindex="0" data-tr-id="${x.id}" onpointerenter="if(event.pointerType!=='touch')hoverTrailer(${x.id})" onpointerleave="leaveTrailer()" onpointercancel="leaveTrailer()" onpointerdown="touchTrailer(event,${x.id})" onclick="op(${x.id})"><div class="cv">${cov(x,true,priority)}${score != null ? `<b class="bd">${fm(score)}</b>` : ''}${seriesProgressBadge(x)}</div><p class="ti">${E(x.title)}</p><p class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</p></div>`;
  };
  paintRows(host,L,(rows,start)=>rows.map((x,i)=>card(x,start+i)).join(''),'g',prefix,undefined,null,card);
}

const isFinished = x => x.st != 'p' && x.st != 'w';

function AC(item) {
  const people=Array.isArray(item.act) ? item.act.map(x=>typeof x==='string'?x:x?.n) : [];
  const cast=people.some(x=>String(x||'').trim()) ? people : String(item.cast||'').split(',');
  const result=[], seen=new Set();
  for (const raw of cast) {
    const n=String(raw||'').trim(), key=n.toLowerCase();
    if (n && !seen.has(key)) { seen.add(key); result.push({n}); }
  }
  return result;
}

const topUserBar = () => curUser
  ? `<button type="button" class="u-pill" aria-label="Abrir perfil" title="Perfil" onclick="openAccountTab()"><i class="u-av" style="background:${userGrad(curUser)}">${userInitial(curUser)}${avatarDotHtml()}</i><span>@${E(curUser.handle)}</span></button>`
  : '';

document.currentScript.dataset.ready='1';
