// Clasificaciones, reparto, medias y décadas.
// Las estadísticas no escriben en la biblioteca ni cambian los filtros de otras vistas.
let statsView=null;
function statScore(x) {
  if (x.type==='s' && x.m==null && !Array.isArray(x.seasons)) return null;
  const raw=sc(x);
  if (typeof raw==="number") return raw>=0 && raw<=10 ? raw : null;
  if (raw==null || String(raw).trim()==='') return null;
  const value=Number(String(raw).replace(',','.'));
  return Number.isFinite(value) && value>=0 && value<=10 ? value : null;
}
function statMean(items) {
  return av(items.map(statScore));
}
// El resumen necesita solo el podio. El listado completo también usa los empates.
function rankSnapshot(items, podium=false) {
  const rows=[], ties=new Map();
  let sum=0, count=0;
  const compare=(a,b)=>b.score-a.score || (a.item.ro ?? 1e9)-(b.item.ro ?? 1e9);
  for (const item of items) {
    const score=statScore(item);
    if (score==null) continue;
    count++;
    const row={item,score};
    if (podium) {
      let i=rows.length;
      while (i && compare(row,rows[i-1])<0) i--;
      if (i<3) {
        rows.splice(i,0,row);
        if (rows.length>3) rows.pop();
      }
    } else {
      rows.push(row);
      ties.set(score,(ties.get(score)||0)+1);
    }
  }
  if (!podium) {
    rows.sort(compare);
    for (const row of rows) sum+=row.score;
  }
  return {rows,count,mean:!podium && count?sum/count:null,ties};
}
const statNumber=(count,one,many)=>`${count} ${count===1?one:many}`;
const statTitles=n=>statNumber(n,'título','títulos');
const statRange=d=>d===null?'Sin año':`${d}–${d+9}`;
const statPercent=(n,total)=>total?(n*100/total).toLocaleString('es-ES',{maximumFractionDigits:1})+' %':'–';
const statArrow=(direction='right')=>shelfIcon(direction==='left'?'<path d="m15 6-6 6 6 6"/>':'<path d="m9 6 6 6-6 6"/>',17);

function releaseStats(items,summaryOnly=false) {
  const groups=new Map();
  for (const x of items) {
    if (!isFinished(x)) continue;
    const raw=String(x.year??'').trim();
    const year=/^[1-9]\d{3}(?:$|[-/–\s])/.test(raw)?parseInt(raw,10):null;
    const key=year===null?null:Math.floor(year/10)*10;
    if (!groups.has(key)) groups.set(key,{key,items:[],years:new Map()});
    const group=groups.get(key);
    group.items.push(x);
    if (!summaryOnly && year!==null) {
      if (!group.years.has(year)) group.years.set(year,[]);
      group.years.get(year).push(x);
    }
  }
  const dated=[...groups.values()].filter(g=>g.key!==null).sort((a,b)=>b.key-a.key);
  const rows=groups.has(null)?dated.concat(groups.get(null)):dated;
  const total=rows.reduce((sum,g)=>sum+g.items.length,0);
  for (const g of rows) {
    g.size=g.items.length;
    if (summaryOnly) continue;
    const ranking=rankSnapshot(g.items);
    g.rated=ranking.rows.map(row=>row.item);
    g.mean=ranking.mean;
    g.pct=total?g.size*100/total:0;
  }
  const winners=prop=>{
    const candidates=dated.filter(g=>g[prop]!=null);
    if (!candidates.length) return [];
    const peak=Math.max(...candidates.map(g=>g[prop]));
    return candidates.filter(g=>Math.abs(g[prop]-peak)<1e-10);
  };
  return {total,rows,most:winners('size'),favorite:summaryOnly?[]:winners('mean')};
}

function statPeople(items,kind,topOnly=false) {
  const names=new Map();
  for (const item of items) {
    const people=kind==='d'?String(item.dir||'').split('/').map(n=>({n})):AC(item);
    // AC ya elimina actores repetidos en cada título.
    const seen=kind==='d'?new Set():null;
    for (const credit of people) {
      const name=String(credit?.n||'').trim();
      const key=name.toLowerCase();
      if (!key || seen?.has(key)) continue;
      seen?.add(key);
      if (!names.has(key)) names.set(key,{name,count:0,items:topOnly?null:[]});
      const entry=names.get(key);
      entry.count++;
      if (topOnly) {
        if (!entry.sample && /^\d+$/.test(item.tmdbId||'')) entry.sample=item;
      } else {
        entry.items.push(item);
      }
    }
  }
  const compare=(a,b)=>b.count-a.count || a.name.localeCompare(b.name,'es');
  if (topOnly) {
    let best;
    for (const person of names.values()) if (!best || compare(person,best)<0) best=person;
    return best;
  }
  return [...names.values()].sort(compare);
}

// Comprobar la identidad en los créditos de un título conocido. Conservar
// solo las rutas de imágenes en memoria, compartiendo peticiones simultáneas.
const statCreditCache=new Map();
function statCredits(item,detail=null) {
  const type=item.type==='s'?'tv':'movie';
  const id=String(item.tmdbId||'');
  if (!/^\d+$/.test(id) || !navigator.onLine) return Promise.resolve(null);
  const key=type+'/'+id;
  if (statCreditCache.has(key)) return statCreditCache.get(key);
  const source=detail ? Promise.resolve(detail) : catalogueRequest(key+'?language=es-ES&append_to_response=credits');
  const job=source.then(data=>{
    if (!isCatalogDetail(data,type,id) || !data.credits) return null;
    const lookup=people=>{
      const map=new Map();
      for (const p of people||[]) {
        const name=String(p.name||'').trim().toLocaleLowerCase('es');
        if (!name || !/^\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(p.profile_path||'')) continue;
        if (map.has(name) && map.get(name)!==p.profile_path) map.set(name,null);
        else map.set(name,p.profile_path);
      }
      return map;
    };
    return {d:lookup(type==='tv'?data.created_by:(data.credits.crew||[]).filter(p=>p.job==='Director')),
      a:lookup(data.credits.cast),cast:titleOptions(data,type).a.slice(0,8)};
  }).catch(()=>null);
  if (statCreditCache.size>=24) statCreditCache.delete(statCreditCache.keys().next().value);
  statCreditCache.set(key,job);
  job.then(value=>{if (!value && statCreditCache.get(key)===job) statCreditCache.delete(key);});
  return job;
}
async function statPortrait(person,kind) {
  const holder=$('#ks-face-'+kind);
  if (!holder || !person || !navigator.onLine) return;
  const title=person.sample;
  if (!title) return;
  const credits=await statCredits(title);
  const path=credits?.[kind].get(person.name.toLocaleLowerCase('es'));
  if (!path || !holder.isConnected) return;
  const img=document.createElement('img');
  img.alt='';
  img.onerror=()=>img.remove();
  img.src='https://image.tmdb.org/t/p/w185'+path;
  holder.appendChild(img);
}

function statsOwner() {
  if (!curUser) return null;
  if (tab==='t') return curUser;
  if (tab==='fp' && friendView?.tab==='stats' && !friendView.loading && !friendView.err &&
      canReadFriendRatings(friendView.user.id)) return friendView;
  return null;
}
function statItems() {
  if (!statsView || statsOwner()!==statsView.owner) return [];
  const all=tab==='fp'?friendView.items:D;
  return all.filter(x=>statsView.type==='all' || x.type===statsView.type);
}
function openStatTitle(btn) {
  if (!statsView || statsOwner()!==statsView.owner) return;
  const id=btn.dataset.id;
  if (tab==='fp') return openFriendItem(id);
  const item=D.find(x=>String(x.id)===id);
  if (item) op(item.id);
}
function statsShell() {
  return `<section id="ks">
    <div id="ks-head"></div>
    <div class="k-tools" id="ks-tools"><div id="ks-types"></div></div>
    <div id="ks-content"></div>
  </section>`;
}
function ST() {return statsShell();}
function statMount() {
  const owner=statsOwner();
  if (!owner || !$('#ks')) return;
  if (owner!==statsView?.owner) statsView={owner,type:'all',page:'home',decade:'',year:null,scroll:0};
  const source=tab==='fp'?friendView.items:D;
  const mixed=source.some(x=>x.type==='s') && source.some(x=>x.type==='m');
  $('#ks-tools').hidden=!mixed;
  if (mixed) mainTypeFilter.render($('#ks-types'),statsView.type);
  else {statsView.type='all';mainTypeFilter.clear();}
  statPaint();
}
function statSwitchType(type) {
  if (!statsView || statsView.owner!==statsOwner() || statsView.type===type) return;
  statsView.type=type;
  statsView.decade='';
  statsView.year=null;
  mainTypeFilter.render($('#ks-types'),type);
  statPaint();
}
function statGo(page) {
  if (!statsView || statsView.owner!==statsOwner()) return;
  const s=statsView;
  if (s.page==='home') s.scroll=window.scrollY||0;
  s.page=page;
  s.decade='';
  s.year=null;
  statPaint();
  if (page==='home') scrollTo({top:s.scroll,behavior:'auto'});
  else $('#ks').scrollIntoView?.({block:'start',behavior:'auto'});
  $('#ks-head button')?.focus({preventScroll:true});
}
function statPaint() {
  if (!statsView || statsView.owner!==statsOwner() || !$('#ks')) return;
  stopListWork();
  const {page}=statsView;
  const other=tab==='fp';
  const items=statItems();
  const finished=items.filter(isFinished);
  const ranked=page==='home'||page==='rated'?rankSnapshot(finished,page==='home' && !other):null;
  statsView.chart=page==='decades'?releaseStats(finished):null;
  const titles={rated:'Mejor valoradas',pending:'Pendientes',watching:'Viendo',directors:'Historial de directores',actors:'Historial de actores',decades:'Décadas de estreno'};
  const home=page==='home';
  const head=$('#ks-head');
  const out=$('#ks-content');
  historyPeople.delete(out);
  if (head.dataset.page!==page) {
    head.dataset.page=page;
    head.innerHTML=home?(other?'':`<div class="k-stat-head"><h1 style="margin:0">Estadísticas</h1>${topUserBar()}</div>`):
      `<div class="k-stat-head"><button type="button" class="ks-back" onclick="statGo('home')">${statArrow('left')}Estadísticas</button>${other?'':topUserBar()}</div><h2 class="ks-heading">${titles[page]}</h2>`;
  }
  if (home) {
    const dir=statPeople(finished,'d',true), actor=statPeople(finished,'a',true);
    out.innerHTML=statOverview(items,finished,ranked,dir,actor,other);
    statPortrait(dir,'d');statPortrait(actor,'a');
  } else if (page==='decades') out.innerHTML=statDecades(statsView.chart,other);
  else if (page==='rated') paintRanking(out,ranked,other);
  else if (page==='actors' || page==='directors') statHistory(out,finished,page==='actors'?'a':'d');
  else {
    const rows=items.filter(x=>x.st===(page==='pending'?'p':'w')).sort((a,b)=>b.t-a.t);
    if (!rows.length) out.innerHTML=statGrid(rows);
    else paintRows(out,rows,part=>part.map(statTile).join(''),'ks-grid','',36);
  }
}

function statCover(x) {
  const initial=E(String(x.title||'').trim().slice(0,1));
  const score=statScore(x);
  return `<span class="ks-art"><span aria-hidden="true">${initial}</span>
    ${x.cover?`<img loading="lazy" decoding="async" alt="" ${shelfPoster(x.cover)} onerror="this.remove()">`:''}
    ${score==null?'':`<b>${fm(score)}</b>`}</span>`;
}
function statTile(x) {
  const cmp=tab==='fp'?getMyCompareMeta(x):null;
  return `<button type="button" class="ks-tile" data-id="${E(x.id)}" onclick="openStatTitle(this)">
    ${statCover(x)}<span class="ks-title">${E(x.title)}</span>
    ${cmp?.shortLabel?`<span class="fp-cmp ${cmp.cls}">${E(cmp.shortLabel)}</span>`:''}
  </button>`;
}
function statGrid(items) {
  return items.length?`<div class="ks-grid">${items.map(statTile).join('')}</div>`:
    '<p class="ks-empty">No hay títulos de este tipo en la lista.</p>';
}
function statPersonRow(person,kind) {
  if (!person) return '';
  const initials=person.name.split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase();
  return `<button type="button" class="ks-person" onclick="statGo('${kind==='d'?'directors':'actors'}')">
    <span class="ks-face" id="ks-face-${kind}" aria-hidden="true">${E(initials)}</span>
    <span class="ks-who"><b>${E(person.name)}</b><small>${kind==='d'?'Director':'Actor'}</small></span>
    <span class="ks-number">${statTitles(person.count)}</span>${statArrow()}
  </button>`;
}
function statOverview(items,finished,ranked,dir,actor,other) {
  const summary=[];
  function total(label,count,page) {
    if (!count) return;
    summary.push(`<button type="button" class="ks-total" onclick="statGo('${page}')"><span><b>${count}</b>${label}</span>${statArrow()}</button>`);
  }
  total('Valoradas',ranked.count,'rated');
  if (other) {
    if (ranked.count) summary.push(`<div class="ks-total"><span><b>${fm(ranked.mean)}</b>Nota media</span></div>`);
  } else {
    total('Pendientes',items.filter(x=>x.st==='p').length,'pending');
    total('Viendo',items.filter(x=>x.st==='w').length,'watching');
  }
  const stats=releaseStats(finished,true);
  const most=stats.most;
  const lead=most.length===1 ? `${statRange(most[0].key)} · ${statTitles(most[0].size)}`:
    most.length?`${statNumber(stats.rows.filter(g=>g.key!==null).length,'década','décadas')} · ${statTitles(stats.total)}`:'Sin fechas de estreno';
  const empty=!finished.length?'Todavía no hay títulos vistos en esta selección.':'Todavía no hay valoraciones en esta selección.';
  return `${summary.length?`<div class="ks-summary">${summary.join('')}</div>`:''}
    <div class="ks-layout"><div>
    ${ranked.count?`<div class="ks-heading-row"><h3>Mejor valoradas</h3>
      <button type="button" class="ks-all" onclick="statGo('rated')">Ver todas ${statArrow()}</button></div>
      <div class="ks-top">${ranked.rows.slice(0,3).map(row=>statTile(row.item)).join('')}</div>`:`<p class="ks-empty">${empty}</p>`}
    </div><div>
    ${dir||actor?`<h3>Más vistos</h3><div class="ks-people">${statPersonRow(dir,'d')}${statPersonRow(actor,'a')}</div>`:''}
    ${stats.total?`<button type="button" class="ks-explore" onclick="statGo('decades')">
      <span><b>Décadas de estreno</b><small>${lead}</small></span>${statArrow()}</button>`:''}
    </div></div>`;
}
function paintRanking(out,{rows,count,mean,ties},other) {
  if (!count) {out.innerHTML='<p class="ks-empty">No hay valoraciones de este tipo.</p>';return;}
  const lookup=other?makeLibraryLookup():null;
  const drag=!other && statsView.type==='all';
  const header=`<div class="ks-sub">${statTitles(count)} · Nota media ${fm(mean)}</div>`+
    (drag && [...ties.values()].some(n=>n>1)?'<p class="ks-hint">Mantén pulsado un título para ordenar los empates.</p>':'');
  const draw=(part,offset)=>part.map(({item,score},i)=>{
      const cmp=other?getMyCompareMeta(item,lookup(item)):null;
      const tied=drag && ties.get(score)>1;
      return `<button type="button" class="ro ks-rank${tied?' rt':''}" data-id="${E(item.id)}" ${tied?`data-t="1" data-s="${score}"`:''} onclick="openStatTitle(this)">
        <span>${offset+i+1}</span><span>${E(item.title)}${cmp?.shortLabel?` <span class="fp-cmp inline ${cmp.cls}">${E(cmp.shortLabel)}</span>`:''}</span><b>${fm(score)}</b></button>`;
    }).join('');
  // No separar un empate entre dos bloques: se ordenan juntos al arrastrar.
  const sameScore=drag ? (a,b)=>a.score===b.score : null;
  paintRows(out,rows,draw,'ks-ranking',header,48,sameScore);
}
const historyPeople=new WeakMap();
function statHistory(out,items,kind) {
  const people=statPeople(items,kind);
  historyPeople.set(out,people);
  if (!people.length) {
    out.innerHTML='<p class="ks-empty">Todavía no hay datos para esta selección.</p>';
    return;
  }
  paintRows(out,people,(group,offset)=>group.map(({name,items},i)=>{
    const mean=statMean(items);
    return `<details class="ks-history" data-index="${offset+i}" ontoggle="expandFilmography(this)"><summary><span>${E(name)}</span>
      <span>${statTitles(items.length)}${mean==null?'':`<small>Media ${fm(mean)}</small>`}</span>${statArrow()}</summary></details>`;
  }).join(''),'ks-people-list','',60);
}
function expandFilmography(row) {
  if (!row.open || !row.isConnected || row.childElementCount>1 || statsView?.owner!==statsOwner()) return;
  const person=historyPeople.get(row.closest('#ks-content'))?.[row.dataset.index];
  if (!person) return;
  const {items}=person;
  row.insertAdjacentHTML('beforeend',items.map((item,i)=>`<button type="button" class="ks-film" data-id="${E(item.id)}" onclick="openStatTitle(this)">
        <span>${E(item.title)}</span><b>${fm(statScore(item))}</b></button>`).join(''));
}

// Gráfico por año de estreno. Las fichas sin fecha sí cuentan en el total,
// pero nunca compiten por la década más vista ni por la mejor media.
const statGroupId=g=>g.key===null?'undated':String(g.key);
function statHighlights(list,favorite,other) {
  if (!list.length) return '';
  const label=favorite?(other?'Mejor media':'Tu década favorita'):'Más vista';
  const value=g=>favorite?`${fm(g.mean)} / 10 · ${statNumber(g.rated.length,'nota','notas')}`:statTitles(g.size);
  return `<div class="ks-record"><span>${label}</span>
    ${list.map(g=>`<button type="button" class="ks-winner" onclick="statExpand('${g.key}',true)">
      <b>${statRange(g.key)}</b><small>${value(g)}</small></button>`).join('')}</div>`;
}
function statDecades(stats,other) {
  if (!stats.total) return '<p class="ks-empty">Aún no hay títulos vistos en esta selección.</p>';
  const entries=stats.rows.map(g=>{
    const key=statGroupId(g), open=statsView.decade===key;
    return `<section class="ks-decade">
      <button type="button" id="ks-open-${key}" class="ks-bar" data-decade="${key}" aria-expanded="${open}" aria-controls="ks-detail-${key}" onclick="statExpand('${key}')">
        <span class="ks-row">
          <b>${statRange(g.key)}</b><span>${statTitles(g.size)}</span><strong>${statPercent(g.size,stats.total)}</strong>${statArrow()}
        </span>
        <span class="ks-track" aria-hidden="true"><span style="width:${g.pct}%"></span></span>
      </button>
      <div id="ks-detail-${key}" class="ks-detail"${open?'':' hidden'}>${open?statDetail(g):''}</div>
    </section>`;
  }).join('');
  return `<div class="ks-sub">${statTitles(stats.total)} · ${other?'Valoraciones compartidas':'Títulos vistos'}</div>
    ${stats.most.length?`<div class="ks-records">${statHighlights(stats.most,false,other)}${statHighlights(stats.favorite,true,other)}</div>`:''}
    <div class="ks-bars">${entries}</div>
    <p class="ks-hint">Cada serie cuenta una vez, por el año de su estreno. Las medias solo incluyen títulos con nota.</p>`;
}
function statHighlightFilm(x) {
  if (!x) return '';
  return `<button type="button" class="ks-best" data-id="${E(x.id)}" onclick="openStatTitle(this)">
    ${statCover(x)}<span><small>${x.type==='s'?'Serie':'Película'} mejor valorada</small>
    <b>${E(x.title)}</b></span><strong>${fm(statScore(x))}</strong>${statArrow()}</button>`;
}
function statDetail(g) {
  if (g.key===null) return `<p class="ks-hint">Estos títulos no tienen un año de estreno válido y quedan fuera de las dos comparaciones.</p>${statGrid(g.items)}`;
  const all=statsView.type==='all';
  const selected=statsView.year;
  const overview=g.mean==null?'Sin valoraciones':`Nota media ${fm(g.mean)} · ${statNumber(g.rated.length,'valoración','valoraciones')}`;
  const years=Array.from({length:10},(_,i)=>{
    const y=g.key+i, list=g.years.get(y)||[];
    const films=list.filter(x=>x.type!=='s').length;
    const series=list.length-films;
    const mean=statMean(list);
    const open=selected===y && list.length>0;
    const desc=all?`${statNumber(films,'película','películas')}, ${statNumber(series,'serie','series')}`:statTitles(list.length);
    return `<button type="button" class="ks-year ks-cols" data-year="${y}" id="ks-year-${y}"
      aria-label="${y}, ${desc}, ${mean==null?'sin nota':'nota media '+fm(mean)}"
      ${list.length?`aria-expanded="${open}" aria-controls="ks-covers-${y}" onclick="statYear(${y})"`:'disabled'}>
      <b>${y}</b><span>${all?films:list.length}</span>${all?`<span>${series}</span>`:''}
      <strong>${fm(mean)}</strong>${list.length?statArrow():''}</button>
      ${list.length?`<div class="ks-year-covers" id="ks-covers-${y}"${open?'':' hidden'}>${open?statGrid(list):''}</div>`:''}`;
  });
  const whole=selected==='all';
  return `<p class="ks-mean">${overview}</p>
    ${statHighlightFilm(g.rated.find(x=>x.type!=='s'))}
    ${statHighlightFilm(g.rated.find(x=>x.type==='s'))}
    <div class="ks-yearlist ${all?'':'ks-single'}">
      <div class="ks-cols ks-legend"><span>Año</span>${all?'<span>Películas</span><span>Series</span>':'<span>Títulos</span>'}<span>Media</span></div>
      ${years.join('')}
    </div>
    <button type="button" id="ks-year-all" class="ks-whole" aria-expanded="${whole}" aria-controls="ks-covers-all" onclick="statYear('all')">
      ${whole?'Ocultar portadas':`Ver toda la década (${g.size})`}${statArrow()}</button>
    <div id="ks-covers-all"${whole?'':' hidden'}>${whole?statGrid(g.items):''}</div>`;
}
function statExpand(key,fromRecord=false) {
  const view=statsView;
  if (!view || statsOwner()!==view.owner || view.page!=='decades') return;
  const group=view.chart?.rows.find(g=>statGroupId(g)===key);
  if (!group) return;
  const previous=view.decade;
  if (previous) {
    const old=$('#ks-detail-'+previous);
    if (old) {old.hidden=true;old.replaceChildren();}
    $('#ks-open-'+previous)?.setAttribute('aria-expanded','false');
  }
  view.decade=previous===key && !fromRecord?'':key;
  view.year=null;
  const button=$('#ks-open-'+key);
  if (!button) return;
  if (view.decade) {
    const panel=$('#ks-detail-'+key);
    panel.innerHTML=statDetail(group);
    panel.hidden=false;
    button.setAttribute('aria-expanded','true');
  }
  button.focus({preventScroll:true});
  if (fromRecord || (previous && previous!==key) || (view.decade && button.getBoundingClientRect().bottom>innerHeight-245)) {
    button.scrollIntoView?.({block:'start',behavior:'auto'});
  }
}
function statYear(year) {
  const view=statsView;
  if (!view || statsOwner()!==view.owner || view.page!=='decades') return;
  const group=view.chart?.rows.find(g=>statGroupId(g)===view.decade);
  if (!group) return;
  const items=year==='all'?group.items:group.years.get(year);
  if (!items?.length) return;
  const target=$('#ks-covers-'+year),button=$('#ks-year-'+year);
  if (!target || !button) return;
  if (view.year!==null) {
    const old=$('#ks-covers-'+view.year);
    if (old) {old.hidden=true;old.replaceChildren();}
    $('#ks-year-'+view.year)?.setAttribute('aria-expanded','false');
  }
  view.year=view.year===year?null:year;
  if (view.year!==null) {
    target.innerHTML=statGrid(items);
    target.hidden=false;
    button.setAttribute('aria-expanded','true');
  }
  button.focus({preventScroll:true});
  const rect=button.getBoundingClientRect();
  if (rect.top<0 || rect.bottom>innerHeight-250) button.scrollIntoView?.({block:'start',behavior:'auto'});
}

document.currentScript.dataset.ready='1';
