// Fichas, Explorar, edición y guardado.
// La ficha de cualquier serie guardada permite puntuar sin abrir el editor general.
function opensInReader(item) {
  return item.type==='m' || item.type==='s';
}

// Normalizar únicamente la copia de trabajo de las fichas antiguas.
function prepareSeriesDraft(item) {
  const numeric = value=>typeof value==='string' ? n(value) : value;
  item.m=numeric(item.m);
  if (!Array.isArray(item.seasons)) item.seasons=[];
  for (const season of item.seasons) {
    season.m=numeric(season.m);
    if (!Array.isArray(season.eps)) season.eps=[];
    for (const ep of season.eps) ep.s=numeric(ep.s);
  }
}

// v92. Las notas se editan de una en una sobre la ficha en pantalla.
function seasonReader(item) {
  const count=item.seasons.reduce((sum,s)=>sum+s.eps.length,0);
  if (!item.seasons.length) return '';
  const total=count ? statNumber(count,'capítulo','capítulos') : '';
  return `<header><h3>${statNumber(item.seasons.length,'temporada','temporadas')}</h3><span>${total}</span></header>`+
    item.seasons.map((s,i)=>`<details class="kd-season" data-season="${i}" ontoggle="readEpisodes(this,${i})"><summary>${seasonHeadline(s,i)}</summary></details>`).join('');
}
function seasonHeadline(s,i) {
  const value=SS(s);
  const note=Number.isFinite(value)?`<b class="kd-season-grade" aria-label="Nota ${fm(value)}">${fm(value)}</b>`:'';
  const size=s.eps.length;
  const amount=size ? statNumber(size,'capítulo','capítulos') : 'Sin capítulos';
  return `<span>Temporada ${i+1}</span><small>${amount}</small>${note}`;
}
function quickMark(season,j) {
  return j<0 ? season.m : season.eps[j].s;
}
function gradeButton(s,i,j) {
  const val=quickMark(s,j);
  const label=j<0?'Nota de temporada':'Capítulo '+(j+1);
  const average=j<0 && s.m==null && Number.isFinite(EA(s)) ? 'Media '+fm(EA(s)) : '';
  const note=Number.isFinite(val)?fm(val):average||'Puntuar';
  return `<button type="button" class="kr-tap" data-ep="${j}" aria-label="Temporada ${i+1}, ${label}, ${note}. Editar nota" onclick="openQuickGrade(this,${i},${j})"><span>${label}</span><span class="kr-score${Number.isFinite(val)?'':' kr-muted'}">${note}${accountIcons.edit}</span></button>`;
}
function readEpisodes(details,i) {
  if (!details.isConnected || !readingTitle()) return;
  if (!details.open) {
    if (details.querySelector('#kr-form') && !savingEditor) closeQuickGrade(false);
    return;
  }
  if (details.querySelector('ol')) return;
  const s=ed?.seasons?.[i];
  if (!s) return;
  const rows=s.eps.map((ep,j)=>`<li>${gradeButton(s,i,j)}</li>`);
  details.insertAdjacentHTML('beforeend',`<div class="kr-season">${gradeButton(s,i,-1)}</div><ol>${rows.join('')}</ol>`);
}
function closeQuickGrade(focus=true) {
  const form=$('#kr-form');
  if (!form) return;
  const trigger=form.previousElementSibling;
  form.remove();
  trigger.hidden=false;
  if (focus) trigger.focus({preventScroll:true});
}
function openQuickGrade(button,i,j) {
  if (!readingTitle() || ed?.type!=='s' || savingEditor || !button.isConnected) return;
  closeQuickGrade(false);
  const series=ed, s=ed.seasons[i], initial=quickMark(s,j);
  const hasMark=Number.isFinite(initial);
  const label=j<0?'Nota de la temporada '+(i+1):'Temporada '+(i+1)+' · Capítulo '+(j+1);
  const form=document.createElement('form');
  form.id='kr-form';
  form.noValidate=true;
  const pending=titleSheet.discover?'Al guardar se añadirá la serie a tu biblioteca.':series.st==='p'?'Al puntuar, la serie saldrá de Pendientes.':'';
  const originalDay=j>=0 && hasMark ? kinoDay(Number(s.eps[j].ratedAt)):'';
  const today=kinoDay(Date.now());
  form.innerHTML=`<label for="kr-grade">${label}</label>
    <div class="kr-fields"><input id="kr-grade" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0–10" aria-describedby="kr-feedback" value="${hasMark?fm(initial):''}">
    <button class="kr-ok" type="submit">Guardar</button><button type="button" class="kr-back">Cancelar</button></div>
    ${j<0?'':`<label class="kn-date">Fecha de la nota <input type="date" id="kr-date" min="1974-01-01" max="${today}" value="${hasMark?originalDay:today}"></label>`}
    <div id="kr-feedback" role="status">${pending||((j>=0 && hasMark && !originalDay)?'Puedes indicar cuándo puntuaste el capítulo.':'')}</div>${hasMark?'<button class="kr-clear" type="button">Quitar nota</button>':''}`;
  button.hidden=true;
  button.after(form);
  const input=form.querySelector('input'), feedback=form.querySelector('#kr-feedback');
  const error=text=>{feedback.textContent=text;input.focus();input.select()};
  form.querySelector('.kr-back').onclick=()=>{if(!savingEditor)closeQuickGrade()};
  form.onkeydown=e=>{
    if (e.key==='Escape') {
      e.stopPropagation();e.preventDefault();
      if (!savingEditor) closeQuickGrade();
    }
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const raw=input.value.trim().replace(',','.');
    if (!/^(?:\d{1,2}(?:\.\d{1,2})?|\.\d{1,2})$/.test(raw) || Number(raw)>10) return error('Escribe una nota de 0 a 10 con dos decimales como máximo.');
    commit(Number(raw));
  };
  if (hasMark) form.querySelector('.kr-clear').onclick=()=>commit(null);
  input.focus({preventScroll:true});input.select();
  requestAnimationFrame(()=>{if(form.isConnected)form.scrollIntoView({block:'nearest'})});
  async function commit(value) {
    if (savingEditor || !form.isConnected || !readingTitle() || ed!==series) return;
    // También permite corregir una nota que la v92 guardó en Pendientes.
    const dateField=form.querySelector('#kr-date');
    const chosen=dateField?.value||'';
    const customDay=j>=0 && value!=null && chosen && chosen!==(hasMark?originalDay:today);
    if (value!=null && dateField && !dateField.validity.valid) return error('Revisa la fecha de la nota.');
    if (value===initial && !customDay && !(series.st==='p' && j>=0 && value!=null)) return closeQuickGrade();
    const fresh=!!titleSheet.discover;
    const index=fresh ? -1 : D.findIndex(x=>x.id===series.id && x.type==='s');
    if (titleSheet.owner!==curUser?.id || (!fresh && index<0) || (fresh && findMyMatch(series))) return error('Cierra la ficha y vuelve a tu biblioteca.');
    // Conservar los demás capítulos y temporadas si han cambiado en otro dispositivo.
    const prev=fresh?{...series,st:'p'}:D[index];
    const draft=fresh?newReadTitle(prev):JSON.parse(JSON.stringify(prev));
    prepareSeriesDraft(draft);
    if (!isSameTitle(prev,series) || (prev.tmdbId && series.tmdbId && String(prev.tmdbId)!==String(series.tmdbId))) return error('La serie ha cambiado. Vuelve a abrir la ficha.');
    if ((!draft.seasons.length || draft.seasons.every(x=>!x.eps.length && x.m==null)) && series.tmdbId) {
      draft.seasons=JSON.parse(JSON.stringify(series.seasons));
      draft.tmdbId=series.tmdbId;
    }
    completeCast(draft,series);
    const target=draft.seasons[i];
    if (!target || (j>=0 && !target.eps[j]) || (quickMark(target,j)??null)!==(initial??null)) return error('La nota ha cambiado. Vuelve a abrir la ficha.');
    if (j>=0 && (target.eps[j].ratedAt??null)!==(s.eps[j].ratedAt??null)) return error('La fecha ha cambiado. Vuelve a abrir la ficha.');
    if (j<0) target.m=value;
    else target.eps[j].s=value;
    const now=Date.now();
    stampEpisodes(draft,prev,now);
    if (value!=null && j>=0 && chosen && (customDay || hasMark && originalDay)) {
      if (customDay) target.eps[j].ratedAt=chosen===today?now:kinoNoon(chosen).getTime();
      else target.eps[j].ratedAt=s.eps[j].ratedAt;
    }
    // La nota manual de temporada ya podía iniciar el seguimiento desde la ficha.
    if (j<0 && draft.st==='p' && value!=null) draft.st='w';
    draft.st=seriesStatus(draft);
    const finished=!isFinished(prev) && isFinished(draft);
    if (finished) draft.t=now;
    if (statScore(draft)!==statScore(prev)) delete draft.ro;
    const next=D.slice();
    if(fresh) next.push(draft); else next[index]=draft;
    if (!await saveEditor(next,true,draft)) {
      if (form.isConnected) error('No se pudo guardar. Vuelve a intentarlo.');
      return;
    }
    if (ed===series && form.isConnected && readingTitle()) {
      // Mantener el reproductor, el desplazamiento y todas las temporadas desplegadas.
      series.seasons=JSON.parse(JSON.stringify(draft.seasons));series.st=draft.st;series.m=draft.m;series.t=draft.t;
      if(fresh){
        titleSheet.id=series.id=draft.id;
        titleSheet.discover=false;
        $('#kd-edit').innerHTML=editLabel();
        $('#ke-extra').innerHTML=extraActions(series);
      }
      titleSheet.initialState=readState(draft);
      const details=button.closest('details');
      closeQuickGrade(false);
      details.querySelector('summary').innerHTML=seasonHeadline(target,i);
      const slot=button.parentElement;
      slot.innerHTML=gradeButton(target,i,j);
      if (j>=0) details.querySelector('.kr-season').innerHTML=gradeButton(target,i,-1);
      $('#m .kd-facts').innerHTML=titleFacts(series);
      slot.querySelector('button').focus({preventScroll:true});
    }
    R();
    if (finished) {toast('Serie terminada · En Vistas');checkFriendReviewsAfterSave(draft)}
    else if (prev.st==='p' && draft.st==='w') toast('Serie movida a «Viendo»');
    else toast(value==null?'Nota eliminada':'Nota guardada');
  }
}

// La fecha pertenece al capítulo. Editar el título, la reseña o la temporada no la cambia.
function stampEpisodes(item,prev,now=Date.now()) {
  if (item.type!=='s') return;
  const same=prev?.type==='s' && (prev.tmdbId && item.tmdbId ? String(prev.tmdbId)===String(item.tmdbId) : isSameTitle(prev,item));
  item.seasons.forEach((season,i)=>season.eps.forEach((ep,j)=>{
    const old=same ? prev.seasons?.[i]?.eps?.[j] : null;
    if (ep.s==null) delete ep.ratedAt;
    else if (old?.s==null || (!old.ratedAt && n(old.s)!==n(ep.s))) ep.ratedAt=now;
    else if (old.ratedAt) ep.ratedAt=old.ratedAt;
    else delete ep.ratedAt;
  }));
}


// Fichas personales. El editor trabaja sobre una copia.
let titleSheet = null;
const readingTitle = () => titleSheet !== null;
function beginTitleSheet(item) {
  const panel=$('#m');
  titleSheet = {id:item.id, initialState:readState(D.find(x=>x.id===item.id)||item), owner:curUser?.id, from:document.activeElement,
    background:[...document.querySelectorAll('#h,#v,#nv,.sample-bar')].filter(el=>!el.inert)};
  for (const el of titleSheet.background) el.inert=true;
  document.documentElement.classList.add('kd-lock');
  panel.classList.add('kd-modal');
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label',item.type==='s'?'Ficha de serie':'Ficha de película');
}
function releaseTitleSheet() {
  if (!titleSheet) return;
  $('#ke-panel')?.remove();
  const panel=$('#m'), old=titleSheet;
  titleSheet=null;
  document.documentElement.classList.remove('kd-lock');
  panel.classList.remove('kd-modal','kd-reading');
  for(const name of ['role','aria-modal','aria-label']) panel.removeAttribute(name);
  for(const el of old.background) el.inert=false;
  if (old.from?.isConnected) old.from.focus({preventScroll:true});
}

// Panel de la ficha. Solo se escribe al confirmar. No se desmontan el vídeo ni las temporadas.
function closeReadTitle() {
  if (savingEditor) return;
  const {back,reviewAfter}=titleSheet||{};
  cl();
  if (back) back();
  else if (reviewAfter) checkFriendReviewsAfterSave(reviewAfter);
}
function editLabel(){
  return titleSheet?.discover ? shelfIcon('<path d="M5 12h14M12 5v14"/>',18)+'Añadir' : accountIcons.edit+'Editar';
}
function extraActions(item) {
  if (titleSheet?.discover || titleSheet?.shared) return '';
  const review=String(item.rev||'').trim();
  return `<section class="kd-section kd-review">
      <div class="ke-review-row">
        ${review?'<h3>Tu reseña</h3>':''}
        <button type="button" id="ke-review" aria-haspopup="dialog" onclick="openReadReview()">${accountIcons.edit}${review?'Editar reseña':'Escribir reseña'}</button>
      </div>
      ${review?`<p>${E(review)}</p>`:''}
    </section>
    <div class="ke-end">
      <button type="button" id="ke-delete" aria-haspopup="dialog" onclick="confirmReadRemoval()">${accountIcons.trash}Eliminar</button>
    </div>`;
}
function canChangeTitle(){
  return readingTitle() && !titleSheet.shared && ed && titleSheet.owner===curUser?.id && !savingEditor;
}
function readPanel(label,content) {
  if (!canChangeTitle() || $('#ke-panel')) return;
  const dialog=document.createElement('dialog');
  dialog.id='ke-panel';
  dialog.setAttribute('aria-label',label+' · '+ed.title);
  dialog.innerHTML=content;
  dialog.onkeydown=event=>event.stopPropagation();
  dialog.oncancel=event=>{event.preventDefault();if(!savingEditor)dialog.close()};
  dialog.onclick=event=>{
    if (savingEditor) return;
    if (event.target.closest('[data-dismiss]')) return dialog.close();
    if (event.target!==dialog) return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
  };
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
function readPanelHeader(title) {
  return `<header><button type="button" data-dismiss autofocus>Cancelar</button>
    <h2>${E(title)}</h2><button class="ke-save" type="submit">Guardar</button></header>`;
}
function closeReadPanel(dialog){
  dialog.close();
  dialog.remove();
}
function completeCast(draft,item){
  if (AC(draft).length) return;
  const actors=AC(item);
  if(actors.length){
    draft.act=actors;
    draft.cast=actors.map(a=>a.n).join(', ');
  }
}
function scoreKey(x){
  return x.type==='s'?'m':'score';
}
function readState(x) {
  return [x.st||'v',n(x[scoreKey(x)]),x.type==='s'?JSON.stringify(x.seasons||[]):''].join('|');
}
function newReadTitle(item){
  const copy=JSON.parse(JSON.stringify(item));
  for (const key of ['ca','dr','gr','cd','tmdbPosters','_trIdx','_badYt','_badMp4','seasonSizes']) delete copy[key];
  copy.id=Date.now();
  while(D.some(x=>String(x.id)===String(copy.id)))copy.id++;
  return copy;
}
// Aplicar solo el cambio solicitado a la última copia de la biblioteca.
async function updateReadTitle(patch,dialog=null){
  if (!canChangeTitle()) return;
  const item=ed, sheet=titleSheet, fresh=!!sheet.discover;
  const alert=text=>{
    const message=dialog?.querySelector('[role=status]');
    if(message)message.textContent=text;
    else toast(text);
  };
  const index=fresh?-1:D.findIndex(x=>x.id===item.id), prev=D[index];
  if (fresh && findMyMatch(item)) return alert('Ya está en tu biblioteca. Vuelve a abrir la ficha.');
  if (!fresh && (!prev || !isSameTitle(prev,item) || (catalogKey(prev)&&catalogKey(item)&&catalogKey(prev)!==catalogKey(item))))
    return alert('Ha cambiado la ficha. Vuelve a abrirla.');
  if(!fresh && (('st' in patch && readState(prev)!==sheet.initialState) ||
     ('rev' in patch && (prev.rev||'')!==(item.rev||'')) || ('cover' in patch && prev.cover!==item.cover)))
    return alert('La ficha ha cambiado en otro dispositivo. Vuelve a abrirla.');
  const draft=fresh?newReadTitle(item):{...prev};
  if (!fresh && !catalogKey(prev) && catalogKey(item)) draft.tmdbId=item.tmdbId;
  if (draft.type==='s' && !draft.seasons?.length && item.seasons?.length)
    draft.seasons=JSON.parse(JSON.stringify(item.seasons));
  completeCast(draft,item);
  Object.assign(draft,patch);
  const addedToViews=draft.st==='v' && (fresh || !isFinished(prev));
  if(fresh || addedToViews)draft.t=Date.now();
  if(!fresh && statScore(draft)!==statScore(prev))delete draft.ro;
  const next=D.slice();
  if(fresh)next.push(draft);
  else next[index]=draft;
  dialog?.setAttribute('aria-busy','true');
  try {
    if(!await saveEditor(next,true,draft))return alert('No se pudo guardar. Vuelve a intentarlo.');
  } catch {
    return alert('No se pudo guardar. Vuelve a intentarlo.');
  } finally {dialog?.removeAttribute('aria-busy')}
  if(ed!==item || sheet!==titleSheet || sheet.owner!==curUser?.id)return;
  if(dialog)closeReadPanel(dialog);
  Object.assign(item,patch,{id:draft.id,t:draft.t});
  sheet.id=item.id;
  sheet.initialState=readState(draft);
  sheet.discover=false;
  if(!sheet.back && (addedToViews || (!fresh && statScore(prev)==null && statScore(draft)!=null)))sheet.reviewAfter=draft;
  if(draft.st!=='v')sheet.reviewAfter=null;
  $('#kd-edit').innerHTML=editLabel();
  $('#m .kd-facts').innerHTML=titleFacts(item);
  if(fresh || 'rev' in patch)$('#ke-extra').innerHTML=extraActions(item);
  if ('rev' in patch)$('#ke-review')?.focus({preventScroll:true});
  if ('cover' in patch)paintReadPoster(item);
  R();
  if ('st' in patch) {
    $('#kd-edit')?.focus({preventScroll:true});
    toast(draft.st==='p'?'Guardado en Pendientes':draft.st==='w'?'Guardado en Viendo':'Guardado en Vistas');
  } else toast('Cambios guardados');
}
function quickPending(){
  if (canChangeTitle() && titleSheet.discover) return updateReadTitle({st:'p',score:null,m:null});
}
function editSavedTitle() {
  if(!canChangeTitle())return;
  if ($('#kr-form')) return toast('Guarda o cancela primero la nota de la serie.');
  const item=ed, series=item.type==='s', fresh=titleSheet.discover;
  const key=scoreKey(item), original=n(item[key]), average=series?SA(item):null;
  const progress=series && item.seasons.some(s=>s.m!=null||s.eps.some(hasEpisodeRating));
  const complete=series && seriesStatus({...item,st:'w'})==='v';
  let status=fresh?(tab==='w'?'w':'p'):(item.st||'v');
  let previous=null, asking=false;
  const dialog=readPanel(fresh?'Añadir':'Editar',`<form>
    ${readPanelHeader('Tu nota')}
    <div class="ke-score">
      <input id="ke-score" aria-label="Tu nota, de 0 a 10" aria-describedby="ke-hint" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="Puntuar">
      <button type="button" class="ke-clear" aria-label="Quitar nota">${shelfIcon('<path d="M6 6l12 12M6 18 18 6"/>',16)}</button>
    </div>
    <div class="ke-states" role="group" aria-label="Estado">
      ${[['p','Pendiente'],['w','Viendo'],['v','Terminada']].map(([value,name])=>`<button type="button" data-state="${value}">${name}</button>`).join('')}
    </div>
    <p role="status" id="ke-hint"></p>
  </form>`);
  if(!dialog)return;
  const form=dialog.querySelector('form'), field=$('#ke-score'), hint=$('#ke-hint');
  const clear=dialog.querySelector('.ke-clear'), states=[...dialog.querySelectorAll('[data-state]')];
  const submit=dialog.querySelector('.ke-save');
  field.value=original==null?'':fm(original);
  function number(){
    const raw=field.value.trim();
    if (!raw) return null;
    const value=Number(raw.replace(',','.'));
    return /^(?:\d{1,2}(?:[.,]\d{0,2})?|[.,]\d{1,2})$/.test(raw) && value<=10 ? value : NaN;
  }
  function paint(message=''){
    const value=number(), automatic=value===null && average!=null;
    const invalid=Number.isNaN(value);
    const missing=status==='v' && value===null && !automatic;
    field.placeholder=automatic?fm(average):'Puntuar';
    field.setAttribute('aria-label',automatic?'Nota media de la serie, '+fm(average)+'. Introduce tu nota de 0 a 10':'Tu nota, de 0 a 10');
    field.classList.toggle('ke-empty',value===null && !automatic);
    field.setAttribute('aria-invalid',String(invalid));
    clear.hidden=!field.value;
    for(const button of states)button.setAttribute('aria-pressed',String(button.dataset.state===status));
    submit.disabled=invalid||missing||asking;
    hint.textContent=message || (invalid?'Escribe una nota de 0 a 10 con hasta dos decimales.':
      missing?'Pon una nota para marcarla como terminada.':
      original!=null && value===null ? (automatic?'Al guardar se usará la media de '+fm(average)+'.':'Al guardar se quitará tu nota de '+fm(original)+'.'):
      automatic?'Media de la serie':'');
  }
  field.onfocus=()=>field.select();
  field.oninput=()=>{
    previous=null;asking=false;
    const value=number();
    if(Number.isFinite(value))status='v';
    else if(value===null && status==='v' && average==null)status=progress?'w':'p';
    paint();
  };
  clear.onclick=()=>{field.value='';field.oninput();field.focus()};
  for(const button of states)button.onclick=()=>{
    const chosen=button.dataset.state;
    asking=false;
    if(chosen==='p' && progress)return paint('La serie tiene notas de temporadas o capítulos. Puedes mantenerla en Viendo o Terminada.');
    if(chosen==='w' && complete)return paint('Has puntuado todos los capítulos de esta serie.');
    if(chosen==='v'){
      if(!field.value && previous!=null)field.value=previous;
      if(number()==null && average==null){
        asking=true;field.focus();
        return paint('Pon una nota para marcarla como terminada.');
      }
      status='v';
    }else{
      if(field.value)previous=field.value;
      field.value='';
      status=chosen;
    }
    paint();
  };
  form.onsubmit=event=>{
    event.preventDefault();
    if(submit.disabled || !canChangeTitle() || ed!==item)return;
    const value=number();
    if(Number.isNaN(value) || status==='v' && value==null && average==null)return paint();
    updateReadTitle({[key]:status==='v'?value:null,st:status},dialog);
  };
  paint();
}
function openReadReview(){
  const dialog=readPanel('Tu reseña',`<form>${readPanelHeader('Tu reseña')}<textarea aria-label="Reseña" rows="5"></textarea><p role="status"></p></form>`);
  if(!dialog)return;
  const field=dialog.querySelector('textarea');
  field.value=ed.rev||'';
  field.focus();
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();updateReadTitle({rev:field.value.trim()},dialog)};
}
function confirmReadRemoval(){
  if(!canChangeTitle() || titleSheet.discover || !ed.id)return;
  const item=ed, sheet=titleSheet, id=item.id;
  const losses=[];
  if(item.type==='s' && (item.m!=null || item.seasons?.some(s=>s.m!=null || s.eps?.some(ep=>ep.s!=null))))losses.push('todas tus notas de esta serie');
  else if(item.type==='m' && item.score!=null)losses.push('tu nota');
  if(String(item.rev||'').trim())losses.push('tu reseña');
  const warning=losses.length?'También perderás '+losses.join(' y ')+'.':'';
  const dialog=readPanel('Confirmar eliminación',`<div class="ke-confirm">
    <h2>¿Eliminar «${E(item.title)}»?</h2>
    <p id="ke-warning">Se quitará de tu biblioteca. ${warning}</p>
    <div><button type="button" data-dismiss autofocus>Cancelar</button>
      <button type="button" data-remove>Eliminar</button></div>
    <p role="status"></p></div>`);
  if(!dialog)return;
  dialog.setAttribute('aria-describedby','ke-warning');
  const message=dialog.querySelector('[role=status]');
  dialog.querySelector('[data-remove]').onclick=async()=>{
    if(!canChangeTitle() || titleSheet!==sheet || ed!==item || !dialog.open)return;
    const index=D.findIndex(x=>x.id===id);
    const current=D[index];
    if(!current || !isSameTitle(current,item) || (catalogKey(current) && catalogKey(item) && catalogKey(current)!==catalogKey(item)) ||
       readState(current)!==sheet.initialState || (current.rev||'')!==(item.rev||'')){
      message.textContent='La ficha ha cambiado. Vuelve a abrirla antes de eliminarla.';
      return;
    }
    const next=D.slice();
    next.splice(index,1);
    dialog.setAttribute('aria-busy','true');
    try{
      if(!await saveEditor(next,true,current,true)){
        message.textContent='No se pudo eliminar. Vuelve a intentarlo.';
        return;
      }
    }finally{dialog.removeAttribute('aria-busy')}
    if(ed!==item || titleSheet!==sheet || sheet.owner!==curUser?.id)return;
    closeReadPanel(dialog);
    cl();R();
    if(sheet.back)sheet.back();
    toast('Eliminado de tu biblioteca');
  };
}

// El botón conserva el foco al cerrar el visor o el selector de TMDB.
function paintReadPoster(item){
  const button=$('#kd-poster');
  if(!button || ed!==item || !readingTitle())return;
  const shared=titleSheet.shared;
  const empty=()=>{
    if(shared){button.remove();return}
    closePosterActions();
    button.classList.add('ke-no-cover');
    button.setAttribute('aria-label','Elegir portada');
    button.innerHTML=shelfIcon('<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 12h8m-4-4v8"/>',25)+'<span>Portada</span>';
  };
  if(!item.cover)return empty();
  button.classList.remove('ke-no-cover');
  button.setAttribute('aria-label',shared?'Ver portada':'Opciones de portada');
  const img=new Image();
  img.alt='';
  img.onerror=()=>{if(button.contains(img))empty()};
  button.replaceChildren(img);
  img.src=item.cover;
}
function readPosterControl(item,shared){
  if(shared)return item.cover?'<button type="button" id="kd-poster" onclick="openMoviePoster()"></button>':'';
  return `<button type="button" id="kd-poster" onclick="readPosterActions()" aria-expanded="false" aria-controls="kd-poster-menu"></button>
    <div id="kd-poster-menu" role="group" aria-label="Opciones de portada" hidden>
      <button type="button" data-view-cover onclick="closePosterActions(true);openMoviePoster()">${shelfIcon('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',17)}Ver portada</button>
      <button type="button" data-cover onclick="closePosterActions(true);openPosterPicker()">${shelfIcon('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 4-5 5 5"/>',17)}Cambiar portada</button>
    </div>`;
}
function closePosterActions(focus=false){
  const menu=$('#kd-poster-menu');
  if(!menu || menu.hidden)return;
  menu.hidden=true;
  const trigger=$('#kd-poster');
  trigger.setAttribute('aria-expanded','false');
  if(focus)trigger.focus({preventScroll:true});
}
function readPosterActions(){
  if(!canChangeTitle())return;
  const menu=$('#kd-poster-menu'),trigger=$('#kd-poster');
  if(!menu || !trigger)return;
  if(!menu.hidden)return closePosterActions();
  if(!trigger.querySelector('img'))return openPosterPicker();
  trigger.setAttribute('aria-expanded','true');
  menu.hidden=false;
  requestAnimationFrame(()=>{
    if(menu.isConnected && !menu.hidden)menu.scrollIntoView({block:'nearest',inline:'nearest'});
  });
}
// Cerrar con el clic ya resuelto evita mover el botón de destino entre pulsar y soltar.
document.addEventListener('click',event=>{
  if(!titleSheet || event.target.closest('#kd-poster,#kd-poster-menu'))return;
  closePosterActions();
},true);
document.addEventListener('keydown',event=>{
  if(event.key!=='Tab' || !$('#kd-poster-menu:not([hidden])'))return;
  requestAnimationFrame(()=>{
    if(!document.activeElement?.closest('#kd-poster,#kd-poster-menu'))closePosterActions();
  });
});
function changeReadPoster(dialog,cover){
  if(!canChangeTitle() || !dialog.open)return;
  // En Explorar la elección pertenece al borrador hasta que se guarde el título.
  if(titleSheet.discover || ed.cover===cover){
    const changed=ed.cover!==cover;
    ed.cover=cover;
    closeReadPanel(dialog);
    if(changed)paintReadPoster(ed);
    return;
  }
  return updateReadTitle({cover},dialog);
}

function moviePeople(item) {
  const people=[],seen=new Set();
  function add(name,kind) {
    name=String(name||'').trim();
    const key=kind+'|'+name.toLocaleLowerCase('es');
    if (!name || seen.has(key)) return;
    seen.add(key);
    people.push({name,kind});
  }
  String(item.dir||'').split('/').forEach(name=>add(name,'d'));
  for (const {n} of AC(item)) add(n,'a');
  return people;
}
function moviePeopleMarkup(item) {
  const people=moviePeople(item);
  if (!people.length) return '';
  const role=item.type==='s'?'Creación':'Dirección';
  const rows=people.map(({name,kind})=>{
    const parts=name.split(/\s+/);
    const initials=(parts[0][0]+(parts.length>1?parts[parts.length-1][0]:'')).toLocaleUpperCase('es');
    return `<li><span class="kd-face" aria-hidden="true" data-credit="${kind}" data-name="${E(name)}">${E(initials)}</span><b>${E(name)}</b><small>${kind==='d'?role:'Reparto'}</small></li>`;
  }).join('');
  return `<section class="kd-section"><h3 id="kd-people-title">${role} y reparto</h3>
    <ul class="kd-people" tabindex="0" aria-labelledby="kd-people-title">${rows}</ul></section>`;
}

async function moviePortraits(item) {
  if (!TMDB_API || !catalogKey(item) || !navigator.onLine) return;
  const credits=await statCredits(item);
  if (!credits || ed!==item || !readingTitle()) return;
  let strip=$('#m .kd-people');
  if (credits.cast?.length && !AC(item).length) {
    item.act=credits.cast.map(n=>({n}));
    item.cast=credits.cast.join(', ');
    if (strip) strip.closest('section').outerHTML=moviePeopleMarkup(item);
    else ($('#kd-seasons') || $('#m .wp-box'))?.insertAdjacentHTML('afterend',moviePeopleMarkup(item));
    strip=$('#m .kd-people');
  }
  if (!strip?.isConnected) return;
  for (const face of strip.querySelectorAll('.kd-face')) {
    const path=credits[face.dataset.credit]?.get(face.dataset.name.toLocaleLowerCase('es'));
    if (!path) continue;
    const img=new Image();
    img.alt='';
    img.loading='lazy';
    img.decoding='async';
    img.onerror=()=>img.remove();
    img.src='https://image.tmdb.org/t/p/w185'+path;
    face.append(img);
  }
}

function openMoviePoster() {
  if (!readingTitle() || !ed?.cover) return;
  const viewer=$('#vw');
  const img=new Image();
  img.src=ed.cover;
  img.alt='Portada de '+ed.title;
  const close=document.createElement('button');
  close.type='button';
  close.className='kd-round kd-dismiss';
  close.setAttribute('aria-label','Cerrar portada');
  close.innerHTML=shelfIcon('<path d="M6 6l12 12M6 18 18 6"/>');
  viewer.replaceChildren(img,close);
  viewer.setAttribute('role','dialog');
  viewer.setAttribute('aria-label','Portada ampliada');
  viewer.setAttribute('aria-modal','true');
  $('#m').inert=true;
  close.focus({preventScroll:true});
}
function dismissMoviePoster() {
  const viewer=$('#vw');
  if (!viewer.querySelector('.kd-dismiss')) return;
  viewer.replaceChildren();
  for (const key of ['role','aria-modal','aria-label']) viewer.removeAttribute(key);
  $('#m').inert=false;
  $('#kd-poster')?.focus({preventScroll:true});
}
// El visor de portadas existente se cierra al tocar cualquier punto.
$('#vw').addEventListener('click',dismissMoviePoster,true);

function titleFacts(item) {
  if (titleSheet?.discover && ed===item)
    return `<button type="button" class="ke-shortcut" onclick="quickPending()">${shelfIcon('<path d="M6 3h12v18l-6-4-6 4Z"/>',17)}Añadir a Pendientes</button>`;
  const status=item.st==='p'?'Pendiente':item.st==='w'?'Viendo':'Terminada';
  const mark=status==='Terminada'?'<path d="m4 12 5 5L20 6"/>':status==='Viendo'?'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4Z"/>':'<path d="M6 3h12v18l-6-4-6 4Z"/>';
  const rating=statScore(item);
  const average=item.type==='s' && item.m==null;
  const score=rating!=null?`<div class="kd-rating"><b>${fm(rating)}</b>${average?'<span>Nota media</span>':''}</div>`:'';
  const state=`<span class="kd-status">${shelfIcon(mark,19)}${status}</span>`;
  return score+state;
}
function titleReadView(item,shared=false) {
  const panel=$('#m');
  clearPaneTabs(panel);
  panel.classList.add('kd-reading');
  const meta=[item.type==='s'?'Serie':'',item.year,genreText(item)].filter(Boolean).join(' · ');
  const cover=readPosterControl(item,shared);
  panel.innerHTML=`<article class="sh kd-sheet">
    <div class="kd-hero">
      <div class="cvr"></div>
      <div class="kd-actions">
        <button type="button" id="kd-close" class="kd-round" onclick="closeReadTitle()" aria-label="Cerrar ficha">${shelfIcon('<path d="M6 6l12 12M6 18 18 6"/>',22)}</button>
        ${kinoShare.button()}
        ${shared?'':`<button type="button" id="kd-edit" class="kd-round" onclick="editSavedTitle()">${editLabel()}</button>`}
      </div>
      <button type="button" id="tr-sound" class="kd-round" hidden></button>
    </div>
    <div class="kd-content">
      <div class="kd-summary">
        ${cover}
        <div class="kd-description">
          <h2>${E(item.title)}</h2>
          ${meta?`<p>${E(meta)}</p>`:''}
          <div class="kd-facts" aria-live="polite">${shared ? E(item.dir) : titleFacts(item)}</div>
        </div>
      </div>
      ${shared?`<button id="ks-save" type="button" onclick="kinoShare.savePublic()" aria-describedby="ks-public-note">Añadir a Pendientes</button><p id="ks-public-note" role="status"></p>`:''}
      <div class="kd-media-links"></div>
      <section class="wp-box kd-section" aria-label="Dónde ver"></section>
      ${!shared && item.type==='s'?`<section class="kd-section" id="kd-seasons" aria-label="Temporadas y capítulos">${seasonReader(item)}</section>`:''}
      ${moviePeopleMarkup(item)}
      ${!shared?`<footer id="ke-extra">${extraActions(item)}</footer>`:''}
    </div>
  </article>`;
  paintReadPoster(item);
  panel.scrollTop=0;
  $('#kd-close').focus({preventScroll:true});
  trailerSession(item).muted=true;
  mountTrailerSlot(item);
  movieMediaLayout();
  showWatch(panel.querySelector('.wp-box'),item);
  moviePortraits(item);
}

// Con un tráiler o un fondo confirmado, la cabecera ocupa el ancho de la pantalla.
// Si no hay medios se conserva una cabecera compacta, sin un reproductor vacío.
function movieMediaLayout() {
  const hero=$('#m .kd-hero');
  if (!hero) return;
  const host=hero.querySelector('.trw');
  const available=!!host && (host.hasAttribute('data-tap') || !!host.querySelector('video,iframe,img'));
  hero.classList.toggle('kd-wide',available);
}
function attachTrailerInfo(cvr,row) {
  const links=$('#m .kd-media-links');
  if (links) links.append(row);
  else cvr.after(row);
}

function labelMovieService(anchor,service) {
  const icon=document.createElement('span');
  icon.className='kd-brand';
  icon.dataset.initial=service.name[0];
  while(anchor.firstChild) icon.appendChild(anchor.firstChild);
  const text=document.createElement('span'), name=document.createElement('b'), kinds=document.createElement('small');
  name.textContent=service.name;
  kinds.textContent=service.kinds.map(k=>watchLabels[k]).filter(Boolean).join(' · ');
  text.append(name,kinds);
  anchor.append(icon,text);
}


// Explorar · El orden procede de Trakt. Las fichas se recuperan por tipo e ID de TMDB.
const kinoExplore = (() => {
  const ranks=new Map(), rankJobs=new Map(), cards=new Map(), fetching=new Map();
  const sixHours=21600000;
  let active=null;
  const kindOf=t=>t==='s'?'tv':'movie';
  const base=()=>document.querySelector('meta[name="kino-trends-base"]')?.content?.trim() || 'https://kino-tendencias.b25f5j6svy.workers.dev/';
  const demo=()=>!TMDB_API && Array.isArray(window.kinoSampleTitles);
  const own=x=>D.find(a=>catalogKey(x)&&catalogKey(a)===catalogKey(x))||findMyMatch(x);
  const cardKey=x=>catalogKey(x)||JSON.stringify([x.type,normTitleOnly(x.title),x.year]);
  function summary(f,kind) {
    if(!f || f.adult===true || !isCatalogDetail(f,kind,f.id))return null;
    const series=kind==='tv',title=series?f.name:f.title;
    if(typeof title!=='string'||!title.trim())return null;
    const path=posterPaths(f)[0];
    return {type:series?'s':'m',title:title.trim(),tmdbId:Number(f.id),
      year:String((series?f.first_air_date:f.release_date)||'').slice(0,4),
      cover:path?posterUrl(path,'w342'):'',overview:typeof f.overview==='string'?f.overview:''};
  }
  // Solo se guardan las dos listas públicas de IDs, su hora y el fin de la pausa.
  // Los perfiles de Kino, las búsquedas y el Client ID quedan fuera de esta caché.
  const lifetime=48*3600000;
  let coolUntil=0;
  const rankKey=kind=>'kino.trakt.1.'+base()+'.'+kind;
  function readList(kind){
    let raw;
    try{raw=JSON.parse(localStorage.getItem(rankKey(kind)))}catch{return null}
    if(!raw?.ids?.length||!Array.isArray(raw.ids)||raw.ids.length>20||
        !raw.ids.every(validTmdbId)||!Number.isFinite(raw.asOf)||
        raw.asOf>Date.now()+300000||Date.now()-raw.asOf>=lifetime)return null;
    return {ids:raw.ids.map(Number),asOf:raw.asOf,until:raw.asOf+sixHours,stale:Date.now()-raw.asOf>=sixHours};
  }
  function waitUntil(){
    try{
      const cached=Number(localStorage.getItem(rankKey('pause')));
      if(Number.isFinite(cached)&&cached<8.64e15)coolUntil=Math.max(coolUntil,cached);
    }catch{}
    return coolUntil;
  }
  function pause(data,res){
    const sec=Number(data?.retryAfter || res.headers.get('Retry-After'));
    const fromDate=Date.parse(data?.retryAt);
    const millis=Number.isFinite(sec)&&sec>0&&sec<8e12?sec*1000:0;
    const until=fromDate>Date.now()?fromDate:Date.now()+(millis||300000);
    coolUntil=Math.max(waitUntil(),until);
    try{localStorage.setItem(rankKey('pause'),String(coolUntil))}catch{}
  }
  async function chart(kind) {
    const saved=ranks.get(kind)||readList(kind);
    const usable=saved&&Date.now()-saved.asOf<lifetime;
    if(usable&&saved.until>Date.now())return saved;
    if(rankJobs.has(kind))return rankJobs.get(kind);
    if(waitUntil()>Date.now()){
      if(usable)return {...saved,stale:true};
      throw new Error('limite_trakt');
    }
    const job=(async()=>{
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
      try {
        if(!base())throw new Error('config');
        const res=await fetch(new URL(kind,new URL(base(),location.href)).href,{
          signal:controller.signal,credentials:'same-origin',referrerPolicy:'no-referrer'
        });
        const data=await res.json().catch(()=>null);
        if(res.status===429||data?.error==='limite_trakt'){
          pause(data,res);
          throw new Error('limite_trakt');
        }
        if(!res.ok||!data)throw new Error(data?.error||'trakt');
        if(data.source!=='trakt'||data.period!=='weekly'||data.kind!==kind||!Array.isArray(data.ids)||
           !Number.isFinite(data.asOf)||data.asOf>Date.now()+300000||Date.now()-data.asOf>=lifetime)throw new Error('trakt');
        const ids=[...new Set(data.ids.filter(validTmdbId).map(Number))].slice(0,20);
        if(!ids.length)throw new Error('trakt');
        if(data.reason==='limite_trakt')pause(data,res);
        const stale=!!data.stale||Date.now()-data.asOf>=sixHours;
        if(usable&&saved.asOf>data.asOf)return {...saved,stale:true};
        const value={ids,asOf:data.asOf,stale,until:stale?Date.now()+60000:data.asOf+sixHours};
        ranks.set(kind,value);
        try{localStorage.setItem(rankKey(kind),JSON.stringify({ids,asOf:data.asOf}))}catch{}
        return value;
      } catch(err) {
        if(usable&&Date.now()-saved.asOf<lifetime)return {...saved,stale:true};
        throw err;
      } finally {clearTimeout(timer)}
    })();
    rankJobs.set(kind,job);
    try{return await job}finally{rankJobs.delete(kind)}
  }
  // Solo las rutas de portada y los campos públicos mínimos de las tarjetas.
  // La ficha completa se verifica de nuevo al pulsar. No se guardan búsquedas ni perfiles.
  const cardsLoaded=new Map();
  const miniKey=kind=>'kino.explore.es.1.'+kind;
  function restoreCards(kind) {
    if (!cardsLoaded.has(kind)) {
      const job=dbGet(miniKey(kind)).then(saved=>{
        if (!Array.isArray(saved)) return;
        const now=Date.now();
        for (const row of saved.slice(0,20)) {
          if (!Number.isFinite(row?.until) || row.until<=now || row.until>now+sixHours ||
              !validTmdbId(row.id) || typeof row.title!=='string' || typeof row.year!=='string') continue;
          const f={id:row.id,poster_path:row.path};
          if (kind==='movie') Object.assign(f,{title:row.title,release_date:row.year});
          else Object.assign(f,{name:row.title,first_air_date:row.year});
          const value=summary(f,kind);
          const key=kind+'/'+row.id;
          if (value && !cards.has(key)) cards.set(key,{value,until:row.until});
        }
      }).catch(()=>{});
      cardsLoaded.set(kind,job);
    }
    return cardsLoaded.get(kind);
  }
  function persistCards(kind,ids){
    const rows=[];
    for(const id of ids.slice(0,20)){
      const entry=cards.get(kind+'/'+id);
      if(!entry || entry.until<=Date.now())continue;
      const {title,year,cover}=entry.value;
      const path=cover ? cover.slice(cover.lastIndexOf('/')) : '';
      rows.push({id,title,year,path,until:entry.until});
    }
    if(rows.length) dbPut(miniKey(kind),rows).catch(()=>{});
  }
  async function card(kind,id){
    const key=kind+'/'+id;
    const previous=cards.get(key);
    if(previous?.until>Date.now())return previous.value;
    if(fetching.has(key))return fetching.get(key);
    const job=catalogueRequest(key+'?language=es-ES').then(f=>{
      if(!isCatalogDetail(f,kind,id))return null;
      const value=summary(f,kind);
      if(value) {
        if(cards.size>=100)cards.delete(cards.keys().next().value);
        cards.set(key,{value,until:Date.now()+sixHours});
      }
      return value;
    });
    fetching.set(key,job);
    try{return await job}finally{fetching.delete(key)}
  }
  // Cuatro peticiones como máximo por lote. Cada resultado conserva su posición.
  async function batch(list,fn,valid,limit=4){
    const out=[];let cursor=0;
    async function read(){
      while(valid()&&cursor<list.length){
        const i=cursor++;
        try{out[i]=await fn(list[i])}catch{out[i]=null}
      }
    }
    await Promise.all(Array.from({length:Math.min(limit,list.length)},read));
    return out.filter(Boolean);
  }
  async function friends(current){
    if(!cloudSession||!curUser||!navigator.onLine)return [];
    if(!social.loaded&&!social.loading)await loadSocialData(true);
    while(current()&&social.loading)await new Promise(r=>setTimeout(r,100));
    if(!current()||social.err||!cloudSession)return [];
    const ids=[...new Set(getAcceptedFollowingIds())].filter(id=>id!==curUser.id);
    const data=await batch(ids,async id=>{
      const allowed=()=>current()&&!!cloudSession&&getFollowRelation(id)==='accepted';
      if(!allowed())return [];
      const items=await fetchFriendLibrary(id,allowed);
      if(!allowed()||!items)return [];
      return items.filter(x=>(x.st==null||x.st==='v')&&statScore(x)!=null)
        .map(x=>({type:x.type,title:x.title,year:x.year,tmdbId:x.tmdbId,cover:x.cover,
          sourceUser:id,when:activityTime(x)}));
    },current,2);
    return data.flat().sort((a,b)=>b.when-a.when);
  }
  function show(restore=null) {
    if(active||savingEditor)return;
    if(titleSheet)cl();
    clearTimeout(tmdbTimer);tmdbSelection=null;
    closeFilters();clearTrailerWarmup();parkTrailerHost();
    const owner=curUser?.id;
    const dialog=document.createElement('dialog');
    dialog.id='kx';dialog.setAttribute('aria-labelledby','kx-title');
    let type=restore?.type||(tab==='w'?'s':'m'),expanded=!!restore?.expanded;
    let epoch=0,timer,selecting=false,control=null,socialRows=[],displayed=[],results=[];
    const current=()=>active===dialog&&dialog.open&&owner===curUser?.id;
    const header=`<div class="kx-top"><h2 id="kx-title">Añadir</h2><button class="kx-close" type="button" aria-label="Cerrar" data-do="close">${shelfIcon('<path d="M6 6l12 12M6 18 18 6"/>')}</button></div>
      <div class="kx-tools">
        <label class="kx-search">${shelfIcon('<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>')}
          <input type="search" autocomplete="off" maxlength="160" placeholder="Buscar película" enterkeyhint="search" aria-label="Buscar en TMDB">
        </label>
        <div class="kx-types" aria-label="Tipo de título"><button type="button" data-view="m">Películas</button><button type="button" data-view="s">Series</button></div>
      </div>`;
    dialog.innerHTML=header+`<div class="kx-notice" role="status" hidden></div>
      <div class="kx-scroll"><div class="kx-main"></div><div class="kx-friends"></div>
      <p class="kx-by">${demo()?'Catálogo de ejemplo · Datos ficticios':''}</p></div>`;
    const el=s=>dialog.querySelector(s),field=el('input'),main=el('.kx-main'),follow=el('.kx-friends'),
      scroll=el('.kx-scroll'),message=el('.kx-notice');
    field.value=restore?.query||'';
    const rows=new WeakMap();
    function note(value=''){message.hidden=!value;message.textContent=value}
    function leave(){
      if(active!==dialog)return;
      active=null;epoch++;clearTimeout(timer);control?.destroy();
      dialog.close();dialog.remove();document.documentElement.classList.remove('kx-open');
    }
    function grid(list,search=false){
      const host=document.createElement('div');host.className=search?'kx-results':'kx-grid';
      const lookup=makeLibraryLookup();
      for(const row of list){
        const mine=lookup(row,true), label=mine?(mine.st==='p'?'Pendiente':mine.st==='w'?'Viendo':'Vista'):'';
        const kind=row.type==='m'?'Película':'Serie';
        const b=document.createElement('button');b.type='button';b.className='kx-card';
        b.setAttribute('aria-label',[row.title,row.year,kind,label].filter(Boolean).join(' · '));
        const name=`<b>${E(row.title)}</b>`;
        const image=`<span class="kx-art">${NAV_ICONS[row.type==='s'?'w':'l']}</span>`;
        const badge=label?`<span class="kx-badge">${label==='Vista'?'✓':label}</span>`:'';
        const repeated=search&&list.some(x=>x!==row&&x.title===row.title&&x.year===row.year);
        b.innerHTML=image+`<span class="kx-text">${name}${search?`<small>${[E(row.year),kind].filter(Boolean).join(' · ')}</small>`:''}
          ${repeated&&row.overview?`<span class="kx-extra">${E(row.overview)}</span>`:''}</span>`;
        const art=b.firstElementChild;
        if(row.cover&&(/^(https:\/\/image\.tmdb\.org\/t\/p\/|data:image\/(?:jpeg|png|webp);base64,)/i.test(row.cover)||
          demo()&&row.cover.startsWith('data:image/svg+xml'))){
          const img=new Image();img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>img.remove();img.src=row.cover;
          art.append(img);
        }
        if(badge)(search?b:art).insertAdjacentHTML('beforeend',badge);
        rows.set(b,row);
        if(search){
          const hit=document.createElement('div');hit.className='kx-hit';hit.append(b);
          if(!mine){
            const save=document.createElement('button');save.type='button';save.className='kx-mark';
            save.setAttribute('aria-label','Guardar en Pendientes · '+row.title+' · '+row.year);
            save.innerHTML=knAdd;rows.set(save,row);hit.append(save);
          }
          host.append(hit);
        }else host.append(b);
      }
      return host;
    }
    function allowedFriend(row){return current()&&cloudSession&&!social.err&&getFollowRelation(row.sourceUser)==='accepted'}
    function renderFriends(){
      follow.replaceChildren();
      if(field.value.trim()||!current())return;
      const seen=new Set(displayed.map(cardKey)),choices=[];
      for(const row of socialRows){
        if(row.type!==type||!allowedFriend(row)||seen.has(cardKey(row)))continue;
        const mine=own(row);
        if(mine&&isFinished(mine))continue;
        seen.add(cardKey(row));choices.push(row);
        if(choices.length===6)break;
      }
      if(choices.length){
        follow.innerHTML='<h3>De tus seguidos</h3>';
        follow.append(grid(choices));
      }
    }
    const headings=()=>`<div class="kx-heading"><h3>Tendencias</h3><span>${demo()?'Ejemplo':''}</span></div>`;
    function error(text,query){
      main.innerHTML=(query?'':headings())+`<div class="kx-msg">${E(text)} <button data-do="retry" type="button">Reintentar</button></div>`;
    }
    async function load(){
      const seq=++epoch,valid=()=>current()&&seq===epoch,q=field.value.trim(),kind=kindOf(type);
      const oldY=restore?.y||0;restore=null;scroll.scrollTop=0;
      clearTimeout(timer);note();results=[];displayed=[];selecting=false;
      dialog.removeAttribute('aria-busy');
      field.placeholder=type==='s'?'Buscar serie':'Buscar película';
      main.innerHTML=q?'<p class="kx-msg" role="status">Buscando…</p>':headings()+'<div class="kx-grid" aria-label="Cargando tendencias">'+
        '<span class="kx-loading"></span>'.repeat(6)+'</div>';
      renderFriends();
      const samples=demo()?window.kinoSampleTitles.filter(x=>x.type===type):null;
      if(!samples&&!TMDB_API){error('Configura el catálogo de TMDB para buscar títulos.',q);return}
      if(q){
        timer=setTimeout(async()=>{
          let items;
          if(samples)items=samples.filter(x=>normTitleOnly(x.title).includes(normTitleOnly(q)));
          else {
            const data=await catalogueRequest('search/'+kind+'?language=es-ES&query='+encodeURIComponent(q));
            if(!valid())return;
            if(!Array.isArray(data?.results)){error('No se pudo consultar TMDB.',q);return}
            items=data.results.map(x=>summary(x,kind)).filter(Boolean);
          }
          if(!valid())return;
          results=items;
          main.innerHTML=items.length?'<h3>Resultados</h3>':`<p class="kx-msg">No hay coincidencias en ${type==='m'?'Películas':'Series'}. Prueba en ${type==='m'?'Series':'Películas'}.</p>`;
          if(items.length) {
            main.append(grid(items,true));
            if(!samples)prepareDiscoveryLinks(items,valid);
          }
          scroll.scrollTop=oldY;
        },240);
        return;
      }
      try {
        const rank=samples?null:(await Promise.all([chart(kind),restoreCards(kind)]))[0];
        if(!valid())return;
        const input=samples||rank.ids,total=input.length,count=expanded?20:6;
        let list=[],i=0;
        const needsCache=!samples && input.slice(0,count).some(id=>!(cards.get(kind+'/'+id)?.until>Date.now()));
        // La parrilla inicial solo pide seis fichas. Ampliar conserva las ya resueltas.
        while(i<total&&list.length<count&&valid()){
          const part=input.slice(i,i+count-list.length);i+=part.length;
          const ready=samples?part:await batch(part,id=>card(kind,id),valid);
          if(!valid())return;
          list=list.concat(ready);
          if(!ready.length)break;
        }
        if(!list.length){error('No se pudieron cargar las fichas de TMDB.',false);return}
        if(needsCache)persistCards(kind,input);
        displayed=list;
        main.innerHTML=headings();
        if(total>6)main.querySelector('.kx-heading').insertAdjacentHTML('beforeend',
          `<button type="button" data-do="expand" aria-expanded="${expanded}">${expanded?'Ver menos':'Ver más'}</button>`);
        if(rank?.stale)main.insertAdjacentHTML('beforeend','<small>Última lista disponible · '+new Date(rank.asOf).toLocaleString('es-ES')+'</small>');
        main.append(grid(list));renderFriends();scroll.scrollTop=oldY;
        if(!samples)prepareDiscoveryLinks(list,valid);
      }catch(err){
        if(!valid())return;
        if(err?.message==='limite_trakt'){
          main.innerHTML=headings()+'<div class="kx-msg" role="status"></div>';
          const msg=main.querySelector('.kx-msg');
          function ready(){
            if(!valid())return;
            const ms=waitUntil()-Date.now();
            if(ms<=0){
              msg.innerHTML='Ya puedes volver a consultar Trakt. <button data-do="retry" type="button">Reintentar</button>';
              return;
            }
            const until=new Date(Date.now()+ms);
            const time=until.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
            const day=until.toDateString()===new Date().toDateString()?'':' del '+until.toLocaleDateString('es-ES');
            msg.textContent='Trakt ha limitado las consultas. Podrás reintentarlo a las '+time+day+'. Puedes seguir buscando en TMDB.';
            timer=setTimeout(ready,Math.min(ms+100,2147483000));
          }
          ready();
          return;
        }
        const text=err?.message==='falta_trakt_client_id'?'Falta configurar Trakt.':
          err?.message==='acceso_trakt'?'Trakt ha rechazado el acceso.':
          err?.message==='sin_ids_tmdb'?'La lista de Trakt no incluye fichas válidas de TMDB.':
          'Tendencias no está disponible.';
        error(text+' Puedes seguir buscando en TMDB.',false);
      }
    }
    let committing=false;
    function fullTitle(item,data){
      const snapshot={owner,type,expanded,query:field.value,y:scroll.scrollTop};
      leave();
      if(item.id) op(item.id);
      else {
        clearTrailerWarmup();parkTrailerHost();closeFilters();
        delete item.seasonSizes;
        ed=item;
        beginTitleSheet(item);
        titleSheet.discover=true;
        tmdbAutoTrailer(item,data);
        titleReadView(item);
      }
      if(!readingTitle())return;
      titleSheet.back=()=>{if(curUser?.id===snapshot.owner)show(snapshot)};
      const back=$('#kd-close');
      back.setAttribute('aria-label','Volver a Explorar');
      back.innerHTML=shelfIcon('<path d="M15 5l-7 7 7 7"/>',22);
    }
    async function addPending(item){
      if(committing||!current())return;
      if(own(item)){note('Este título ya está en tu biblioteca.');return}
      committing=true;dialog.setAttribute('aria-busy','true');field.readOnly=true;note('Guardando…');
      const seq=epoch;
      try{
        const saved=await storePendingTitle(item);
        if(!saved){if(current())note('No se pudo guardar. Vuelve a intentarlo.');return}
        if(!current())return;
        R();
        if(current()&&seq===epoch){
          main.querySelector('.kx-results')?.replaceWith(grid(results,true));
          note('Guardado en Pendientes');
        }
      }catch{if(current())note('No se pudo guardar. Vuelve a intentarlo.')}
      finally{committing=false;field.readOnly=false;dialog.removeAttribute('aria-busy')}
    }
    async function pick(row,origin){
      if(committing||selecting||!current()||!row)return;
      const quick=origin?.classList.contains('kx-mark');
      if(row.sourceUser&&!allowedFriend(row)){renderFriends();return}
      const saved=own(row);
      if(saved)return fullTitle(saved);
      const seq=epoch,valid=()=>current()&&seq===epoch&&(!row.sourceUser||allowedFriend(row));
      selecting=true;dialog.setAttribute('aria-busy','true');note('Cargando ficha…');
      try{
        const kind=kindOf(row.type);
        let item,data;
        if(demo()){
          const source=window.kinoSampleTitles.find(x=>isSameTitle(row,x));
          if(!source)throw new Error();
          item=JSON.parse(JSON.stringify(source));
        }else{
          let id=row.tmdbId;
          if(!validTmdbId(id)){
            const hit=await matchTmdbTitle(row);
            if(!valid())return;
            if(!hit||!validTmdbId(hit.id)){
              field.value=row.title;load();note('Elige el título correcto para ver su ficha.');return;
            }
            id=hit.id;
          }
          data=await catalogueRequest(kind+'/'+id+'?language=es-ES&append_to_response=credits,images,videos,external_ids,watch/providers&include_image_language=es,en,null');
          if(!valid())return;
          if(!data||data.adult===true||!(item=kinoShare.publicItem(data,kind,id)))throw new Error();

          catalogOptions.set(item,titleOptions(data,kind));
          setInitialPoster(item,data,false);
        }
        if(!valid())return;
        const match=own(item);
        if(match)return fullTitle(match);
        Object.assign(item,{id:0,rev:'',score:null,m:null,st:'',t:Date.now()});
        delete item.ro;
        if(item.type==='s'){
          prepareSeriesDraft(item);
          item.seasons=item.seasons.map(s=>({m:null,eps:s.eps.map(()=>({s:null}))}));
        }
        item.seasonSizes=(item.seasons||[]).map(s=>s.eps.length);
        if(quick)await addPending(item);
        else fullTitle(item,data);
      }catch{
        if(valid())note('No se pudo abrir la ficha. Toca el título para reintentar.');
      }finally{
        if(seq===epoch){selecting=false;dialog.removeAttribute('aria-busy');if(!valid())note()}
      }
    }
    field.oninput=load;
    field.onkeydown=e=>{if(e.key==='Enter'&&results.length===1){e.preventDefault();pick(results[0])}};
    dialog.onkeydown=e=>e.stopPropagation();
    dialog.oncancel=e=>{e.preventDefault();if(!committing)leave()};
    dialog.onclick=e=>{
      if(committing)return;
      const button=e.target.closest('button');
      if(!button){
        if(e.target===dialog){
          const r=dialog.getBoundingClientRect();
          if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)leave();
        }
        return;
      }
      if(rows.has(button))return void pick(rows.get(button),button);
      if(button.dataset.do==='close')return leave();
      if(button.dataset.do==='expand'){expanded=!expanded;load()}
      if(button.dataset.do==='retry')load();
    };
    document.body.append(dialog);active=dialog;
    document.documentElement.classList.add('kx-open');
    dialog.showModal();
    control=initHalationBar(el('.kx-types'),{initialIndex:type==='m'?0:1,onChange(index){
      type=index===1?'s':'m';expanded=false;load();
    }});
    dialog.addEventListener('kino-privacy',()=>{if(!current())leave();else renderFriends()});
    load();
    friends(current).then(data=>{if(current()){socialRows=data;renderFriends()}}).catch(()=>{});
  }
  return {show,refreshAccess:()=>active?.dispatchEvent(new Event('kino-privacy'))};
})();

function op(id) {
  if (!id) {clearTrailerWarmup();return kinoExplore.show();}
  const saved=id ? D.find(x=>x.id==id) : null;
  if (id && !saved) return toast('Esta ficha ya no está en la biblioteca');
  if (titleSheet) cl();
  clearTimeout(tmdbTimer);
  tmdbSelection = null;
  clearTimeout(warmIntent);
  clearTimeout(warmIdle);
  parkTrailerHost();
  closeFilters();
  $('#m').scrollTop = 0;
  if (id) {
    ed = JSON.parse(JSON.stringify(saved));
    delete ed.cd;
    if (ed.type==='s') prepareSeriesDraft(ed);
    if (ed.type === 'm') {
      // Fichas antiguas con nota en texto o sin estado explícito.
      if (typeof ed.score === 'string') ed.score = n(ed.score);
      if (ed.st == null && ed.score != null) ed.st = 'v';
    }
  }
  if (id) {
    // Tomar la fuente ya preparada dentro del clic, antes de cualquier await.
    // Así el navegador puede autorizar aquí mismo el sonido del vídeo local.
    if (warmTrailer?.key === trailerKey(ed)) {
      const prepared = warmTrailer.item;
      const fields = ['mp4Trailer','mp4Trailers','trStoreLinks','trBackdrop','trWikiId','tmdbId',
        'trailer','trailers','vimeoTrailers','trClips','_trv','_trSources','_trChecked'];
      const source = Object.fromEntries(fields.filter(k => k in prepared).map(k => [k, prepared[k]]));
      source.excludedEditions = [...(trailerSession(prepared).excluded || [])];
      applyTrailers(ed, source);
    }
    tmdbAutoTrailer(ed);
  }
  if (id && opensInReader(ed)) {
    beginTitleSheet(ed);
    titleReadView(ed);
  } else E2();
  if (id && TMDB_API && !catalogKey(ed)) {
    const item=ed;
    const recovery=identifyLegacyItem(item).catch(()=>{}).finally(()=>legacyLinks.delete(item));
    legacyLinks.set(item,recovery);
  }
  if (id) fillMissingSeasons(ed);
  clearTrailerWarmup();
}

function rd() {
  tec();
  let g = i => $('#' + i)?.value;
  ed.title = g('ft');
  ab('a');
  ab('d');
  ed.act = ed.ca;
  ed.cast = ed.ca.map(a => a.n).join(', ');
  ed.dir = ed.dr.map(a => a.n).join(' / ');
  ed.genre = ed.gr.map(g => g.n).join(', ');
  ed.rev = g('fr');
}

// Al cambiar de tipo no heredar el estado de una serie en una película.
function setEditorType(type) {
  if (type !== ed.type) {
    ed.type = type;
    ed.st = type === 'm' ? '' : tab === 'w' ? 'w' : tab === 'p' ? 'p' : 'v';
  }
}

// Solo TMDB define la estructura. Las fichas existentes conservan sus notas.
function catalogSeasons(data, previous = []) {
  // Hay series numeradas por años. El número de temporada no es el total.
  const numbers = new Map();
  for (const season of data.seasons || []) {
    const n = season?.season_number;
    if (Number.isInteger(n) && n>0) numbers.set(n,season.episode_count);
  }
  const sorted = [...numbers.keys()].sort((a,b)=>a-b);
  const total = Math.max(sorted.length,Number.isInteger(data.number_of_seasons) ? data.number_of_seasons : 0);
  return Array.from({length:Math.max(total,previous.length)}, (_, i) => {
    const season = previous[i] || {m:null,eps:[]};
    const number = total>sorted.length ? i+1 : sorted[i];
    const episodes = numbers.get(number);
    const count = Math.max(season.eps.length,Number.isInteger(episodes) ? episodes : 0);
    return {...season,eps:Array.from({length:count}, (_, j) => season.eps[j] || {s:null})};
  });
}

// Recupera las fichas básicas que se guardaron cuando no se pudo consultar el detalle.
async function fillMissingSeasons(item) {
  if (!TMDB_API || item.type!=='s' || !catalogKey(item) ||
      item.seasons.some(s=>s.eps.length || s.m!=null)) return;
  const key=catalogKey(item);
  const data=await catalogueRequest(key+'?language=es-ES').catch(()=>null);
  if (ed!==item || tmdbSelection || key!==catalogKey(item) || !Array.isArray(data?.seasons) ||
      !isCatalogDetail(data,'tv',item.tmdbId)) return;
  // La consulta puede acabar después de pulsar «Editar». Actualizar solo el panel actual.
  const reading=readingTitle();
  const list=$(reading ? '#kd-seasons' : '#season-list');
  if (!list?.isConnected || list.querySelector('[open]') ||
      item.seasons.some(s=>s.eps.length || s.m!=null)) return;
  item.seasons = catalogSeasons(data,item.seasons);
  list.innerHTML=reading ? seasonReader(item) : SE();
  if (!reading) syncSeriesStatus();
}


// Tanto la ficha como el editor general calculan el destino antes de guardar.
// Mantener intacta la elección original mientras se escribe permite borrar o cancelar.
function hasEpisodeRating(ep) {
  return Number.isFinite(ep?.s) && ep.s>=0 && ep.s<=10;
}
function seriesStatus(item) {
  if (item.st!=='p' && item.st!=='w') return item.st ?? 'v';
  const seasons=item.seasons || [];
  if (item.st==='p' && !seasons.some(s=>s?.eps?.some(hasEpisodeRating))) return 'p';
  const complete=seasons.length>0 && seasons.every(s=>s?.eps?.length>0 && s.eps.every(hasEpisodeRating));
  return complete ? 'v' : 'w';
}

function syncSeriesStatus() {
  const status=seriesStatus(ed);
  $('#fs').value=status;
  const hint=$('#series-status-hint');
  const text=status===ed.st ? '' :
    ed.st==='p' && status==='w' ? 'Al guardar, la serie pasará a «Viendo».' :
    (ed.st==='w' || ed.st==='p') && status==='v' ? 'Serie terminada. Al guardar, pasará a «Vistas».' : '';
  if (hint.textContent!==text) hint.textContent=text;
}

const seasonProgress = s => {
  const count = s.eps.length;
  return count ? `${s.eps.filter(e => e.s != null).length}/${count} cap.` : 'Sin capítulos';
};

function updateSeasonScores(i) {
  syncSeriesStatus();
  syncFeatureScore();
  $('#sa').textContent = fm(SA(ed));
  const season = ed.seasons[i];
  const mean = $('#sm' + i);
  if (mean) mean.textContent = fm(EA(season));
  $('#progress-' + i).textContent = seasonProgress(season);
}

const meanField = (id, value) =>
  `<label>Nota media<div class="mv" id="${id}">${fm(value)}</div></label>`;

// Cada ficha empieza cerrada. Los campos se crean al desplegar la temporada.
function mountSeason(details, i) {
  if (!details.isConnected || !details.open || details.querySelector('.season-body')) return;
  const season = ed.seasons[i];
  const title = `Temporada ${i + 1}`;
  details.insertAdjacentHTML('beforeend', `<div class="season-body">
    ${ed.seasons.length === 1 ? '' : `<div class="row2">
      <label>Nota<input inputmode="decimal" aria-label="Nota de la temporada ${i + 1}" value="${E(season.m ?? '')}" oninput="ed.seasons[${i}].m=n(this.value);updateSeasonScores(${i})"></label>
      ${meanField('sm' + i, EA(season))}
    </div>`}
    ${season.eps.map((ep, j) => `<div class="ep">
      <span>Capítulo ${j + 1}</span>
      <input class="n" inputmode="decimal" aria-label="${title}, nota del capítulo ${j + 1}" value="${E(ep.s ?? '')}" oninput="ed.seasons[${i}].eps[${j}].s=n(this.value);updateSeasonScores(${i})">
    </div>`).join('')}
  </div>`);
}

function SE() {
  return `<dl class="season-summary">
    <div><dt>Temporadas</dt><dd id="season-count">${ed.seasons.length || (ed.tmdbId ? '–' : 0)}</dd></div>
    <div><dt>Nota media</dt><dd id="sa" aria-live="polite">${fm(SA(ed))}</dd></div>
  </dl>
  ${ed.seasons.map((s, i) => `<details class="se" ontoggle="mountSeason(this,${i})">
    <summary><b>Temporada ${i + 1}</b><small id="progress-${i}">${seasonProgress(s)}</small></summary>
  </details>`).join('')}`;
}

// La nota habilita una opción, pero la elección siempre la hace el usuario.
function allowedMovieStatus(score) {
  if (score == null) return 'p';
  return Number.isFinite(score) && score >= 0 && score <= 10 ? 'v' : '';
}

function syncMovieStatus() {
  if (ed?.type !== 'm') return;
  const allowed = allowedMovieStatus(ed.score);
  if (ed.st !== allowed) ed.st = '';
  for (const button of document.querySelectorAll('#m .status-choices button')) {
    button.disabled = button.value !== allowed;
    button.setAttribute('aria-pressed', String(ed.st === button.value));
  }
  const hint = $('#status-help');
  const message = allowed === 'p' ? 'Puntúa la película para marcarla como terminada.'
    : allowed === 'v' ? 'Borra la nota para marcarla como pendiente.'
    : 'Introduce una nota de 0 a 10 o deja el campo vacío.';
  if (hint.textContent !== message) hint.textContent = message;
}

function chooseMovieStatus(status) {
  if (ed?.type !== 'm' || status !== allowedMovieStatus(ed.score)) return;
  ed.st = status;
  syncMovieStatus();
}

// La media de una serie se muestra sin convertirla en una nota manual.
function syncFeatureScore() {
  const field = $('#feature-score');
  if (!field || !ed) return;
  const value = sc(ed);
  field.value = value == null ? '' : fm(value);
  field.classList.toggle('wide',field.value.length > 3);
  const average = ed.type === 's' && ed.m == null && value != null;
  field.setAttribute('aria-label', average ? 'Nota media. Escribe tu nota de 0 a 10' : 'Tu nota de 0 a 10');
  syncMovieStatus();
}

function bindFeatureScore(item) {
  const field = $('#feature-score');
  const key = item.type === 's' ? 'm' : 'score';
  syncFeatureScore();
  let original, originalStatus, previous, selection;
  field.onfocus = () => {
    original = item[key];
    originalStatus = item.st;
    previous = field.value;
    if (!previous) return;
    field.select();
    // WebKit coloca el cursor al terminar el toque, después del evento focus.
    selection = requestAnimationFrame(() => {
      if (document.activeElement === field) field.setSelectionRange(0,field.value.length);
    });
  };
  field.oninput = () => {
    cancelAnimationFrame(selection);
    // Dejar que se escriba la parte decimal antes de dar formato al salir.
    const raw = field.value.trim();
    if (!/^\d{0,2}(?:[.,]\d{0,2})?$/.test(raw)) {
      field.value = previous ?? '';
      return;
    }
    previous = raw;
    item[key] = n(raw);
    syncMovieStatus();
    field.classList.toggle('wide',raw.length > 3);
  };
  field.onkeydown = event => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    if (event.key === 'Escape') {
      item[key] = original;
      if (item.type === 'm') item.st = originalStatus;
    }
    field.blur();
  };
  field.onblur = () => {
    cancelAnimationFrame(selection);
    if (ed === item && field.isConnected) syncFeatureScore();
  };
}


let titleObserver;
function fitMovieTitle() {
  const title = $('#ft');
  if (!title) return;
  title.style.height = 'auto';
  title.style.height = title.scrollHeight + 'px';
}

function E2() {
  ITMDB();
  if (inlineRun?.item === ed) {
    trailerSession(ed).requested = true;
    stopInlineTrailer();
  }
  if (activeTrailer?.item !== ed) parkTrailerHost();
  else activeTrailer.resume = !activeTrailer.vid.paused;
  if (!ed.ca) ed.ca = AC(ed).map(a => ({ ...a }));
  if (!ed.dr) ed.dr = (ed.dir || '').split('/').map(s => s.trim()).filter(Boolean).map(n => ({ n, r: '' }));
  if (!ed.gr) ed.gr = genreText(ed).split(',').map(s => s.trim()).filter(Boolean).map(n => ({ n, r: '' }));
  let x = ed;
  let s = x.type == 's';

  const fromExplore = !x.id;
  const facts = [
    ['Ficha', [s?'Serie':'Película',x.year].filter(Boolean).join(' · ')],
    [s?'Creación':'Dirección',x.dir],['Género',genreText(x)],['Reparto',x.cast]
  ].filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${E(v)}</dd></div>`).join('');
  const statusControl = s
    ? `<label>Estado<select id="fs">
        <option value="v" ${x.st != 'p' && x.st != 'w' ? 'selected' : ''}>Terminada</option>
        <option value="w" ${x.st == 'w' ? 'selected' : ''}>Viendo</option>
        <option value="p" ${x.st == 'p' ? 'selected' : ''}>Pendiente</option>
      </select></label>`
    : `<fieldset class="movie-status" aria-describedby="status-help">
        <legend>Estado</legend>
        <div class="status-choices">
          <button type="button" value="v" onclick="chooseMovieStatus(this.value)">Terminada</button>
          <button type="button" value="p" onclick="chooseMovieStatus(this.value)">Pendiente</button>
        </div>
        <p id="status-help" aria-live="polite"></p>
      </fieldset>`;

  renderWithTabs($('#m'),`<div class="sh">
${fromExplore ? `<button type="button" id="kx-back">${shelfIcon('<path d="M15 5l-7 7 7 7"/>')}Explorar</button>` : ''}
<div class="feature-head">
<div class="hd">${!x.id && catalogKey(x) ? kinoShare.button() : ''}<button type="button" id="tr-sound" hidden></button><button type="button" aria-label="Cerrar ficha" class="x" onclick="cl()">✕</button></div>
<div class="feature-info tmdb-w">${fromExplore?`<textarea id="ft" class="ttl" aria-label="Título" rows="1" readonly>${E(x.title)}</textarea>`:`<textarea id="ft" class="ttl" rows="1" placeholder="Título" oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px';tmdbSearch(this.value)" onkeydown="if(event.key=='Enter'){event.preventDefault();$('#tmdb-dd').style.display='none';this.blur()}else if(event.key=='Escape'){$('#tmdb-dd').style.display='none'}">${E(x.title)}</textarea><div id="tmdb-dd" class="tmdb-dd"></div>`}</div>
<input id="feature-score" class="feature-score" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" spellcheck="false" placeholder="Puntuar" aria-label="Tu nota de 0 a 10">
<div class="cvr"><div class="pw">
  <button type="button" class="pv" id="pv" aria-expanded="false" aria-controls="pm" onclick="togglePosterMenu()"></button>
  <div id="pm" class="pm">
    <button type="button" onclick="viewPoster()">Ver portada</button>
    <button type="button" onclick="openPosterPicker()" aria-haspopup="dialog">Cambiar portada</button>
    <button type="button" onclick="clearPoster()">Quitar portada</button>
  </div>
</div></div>
</div>
<section class="wp-box" aria-label="Dónde ver"></section>
${fromExplore?`<dl class="kx-auto">${facts}</dl>`:`<p class="su" style="margin:12px 0 4px">Director/es</p><div class="tb" onclick="$('#facd').focus()"><span id="tgd">${TG('d')}</span><input id="facd" onkeydown="ak(event,'d')" onblur="ab('d')" enterkeyhint="done" autocomplete="off"></div>
<div class="ag-row">
  <div class="ag-col">
    <span class="ag-lbl">Año</span>
    <div class="ay-box" aria-readonly="true">${E(x.year) || '–'}</div>
  </div>
  <div class="ag-col">
    <span class="ag-lbl">Género</span>
    <div class="tb gtb" onclick="gmOpen(event)">
      <span id="tgg">${TG('g')}</span>
      <button type="button" id="facg" class="gadd" aria-label="Añadir género">+</button>
    </div>
  </div>
</div>
<p id="gh" class="su" style="font-size:12px;margin:4px 0 0;display:${x.gr.length > 1 ? 'block' : 'none'}">El género destacado es el <b>principal</b> para los filtros. Toca otro para cambiarlo.</p>
<p class="su" style="margin:12px 0 4px">Actores principales</p>${scopedCatalog(x)
  ? `<div class="tb gtb" onclick="gmOpen(event,'a')"><span id="tga">${TG('a')}</span><button type="button" id="faca" class="gadd" aria-label="Añadir intérprete del reparto">+</button></div>`
  : `<div class="tb" onclick="$('#faca').focus()"><span id="tga">${TG('a')}</span><input id="faca" onkeydown="ak(event,'a')" onblur="ab('a')" enterkeyhint="done" autocomplete="off"></div>`}
`}
<label>Reseña<textarea id="fr" rows="3">${E(x.rev)}</textarea></label>
${statusControl}
${s ? `<div id="season-list">${SE()}</div><div class="su" id="series-status-hint" role="status"></div>` : ''}
<div class="row2" style="margin-top:16px"><button id="save-item" class="btn" onclick="sv()">Guardar</button>${x.id ? '<button class="btn alt" onclick="dl(this)">Eliminar</button>' : ''}</div></div>`,'.media-type',ty);

  paintEditorPoster();
  syncEditorType();
  if (TMDB_API && ed.id && !catalogKey(ed)) {
    const field=$('#ft');
    field.addEventListener('click',()=>{
      if (!catalogKey(ed) && !tmdbSelection) tmdbSearch(field.value);
    });
  }
  titleObserver?.disconnect();
  fitMovieTitle();
  bindFeatureScore(ed);
  if (s) {
    $('#fs').onchange = event => {
      x.st = event.target.value;
      syncSeriesStatus();
    };
    syncSeriesStatus();
  }
  if (window.ResizeObserver) {
    let width = $('#ft').clientWidth;
    titleObserver = new ResizeObserver(() => {
      const field = $('#ft');
      if (!field || field.clientWidth === width) return;
      width = field.clientWidth;
      requestAnimationFrame(() => { if (field.isConnected) fitMovieTitle(); });
    });
    titleObserver.observe($('#ft'));
  }
  mountTrailerSlot(ed);
  showWatch($('#m .wp-box'), ed);
}

const ty = t => {
  if (!ed || ed.id || ed.tmdbId || tmdbSelection || ed.type === t) return;
  rd();
  parkTrailerHost();
  trailerState.delete(ed);
  setEditorType(t);
  E2();
};
const cl = () => { kinoShare.finish(); dismissMoviePoster(); releaseTitleSheet(); clearPaneTabs($('#m')); clearTimeout(tmdbTimer); tmdbSelection = null; titleObserver?.disconnect(); parkTrailerHost(); gmClose(); $('#m').innerHTML = ''; ed = null; tge = null; };

const LK = { a: 'ca', d: 'dr', g: 'gr' };
const TG = k => ed[LK[k]].map((a, i) => {
  let r = k == 'g' && i === 0 ? 'p' : '';
  if (k !== 'g' && tge && tge.k == k && tge.i == i) {
    return `<span class="tag ${r} ed"><input id="te" class="te" value="${E(a.n)}" size="${Math.max(a.n.length, 3)}" autocomplete="off" autocapitalize="words" oninput="this.size=Math.max(this.value.length,3)" onkeydown="if(event.key=='Enter'){event.preventDefault();tec()}else if(event.key=='Escape'){tec(false)}" onblur="tec()"></span>`;
  }
  return `<span class="tag ${r}" data-k="${k}" data-i="${i}">${E(a.n)}<button onclick="event.stopPropagation();ra('${k}',${i})">✕</button></span>`;
}).join('');
const tg = k => {
  $('#tg' + k).innerHTML = TG(k);
  if (k == 'g') $('#gh').style.display = ed.gr.length > 1 ? 'block' : 'none';
};
const ra = (k, i) => { ed[LK[k]].splice(i, 1); tg(k); };

let gmCatState = null, gmAnchor = null;
function gmClose() {
  let g = document.getElementById('gm');
  if (g) g.remove();
  gmCatState = null;
  gmAnchor = null;
}
function gmPlace() {
  let d = document.getElementById('gm');
  if (!d || !gmAnchor) return;
  let r = gmAnchor.getBoundingClientRect();
  let maxW = Math.min(620, innerWidth - 16);
  let w = Math.min(Math.max(r.width, 250), maxW);
  let left = Math.max(8, Math.min(r.left, innerWidth - w - 8));
  d.style.width = w + 'px';
  d.style.left = left + 'px';
  let h = d.offsetHeight;
  let top = r.bottom + 6;
  if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
  d.style.top = top + 'px';
}
function gmRender() {
  let d = document.getElementById('gm');
  if (!d || !ed) return;
  const mainOptions = ed.type==='s' ? SERIES_MAIN_GENRES : MAIN_GENRES;
  if (!gmCatState) {
    d.innerHTML = `<div class="gm-lb">Añadir género</div>
      <div class="gm-cats">
        <button type="button" class="gm-cat" onclick="gmCat('main')"><span>Géneros principales</span><small>${mainOptions.length} ›</small></button>
        <button type="button" class="gm-cat" onclick="gmCat('sub')"><span>Subgéneros</span><small>${SUB_GENRES.length} ›</small></button>
      </div>`;
  } else {
    let list = gmCatState === 'main' ? mainOptions : SUB_GENRES;
    let title = gmCatState === 'main' ? 'Géneros principales' : 'Subgéneros';
    d.innerHTML = `<div class="gm-hd">
        <button type="button" class="gm-bk" onclick="gmCat(null)">← Categorías</button>
        <span class="gm-lb" style="padding:0">${title}</span>
      </div>
      <div class="gm-ls">${list.map(g => {
        let on = ed.gr.some(a => a.n.toLowerCase() === g.toLowerCase());
        return `<button type="button" class="gm-it${on ? ' on' : ''}" onclick="gmPick('${E(g)}')">${E(g)}</button>`;
      }).join('')}</div>`;
  }
  gmPlace();
}
function gmOpen(e,kind='g') {
  if (e) e.stopPropagation();
  if (!ed || tmdbSelection) return;
  let existing = document.getElementById('gm');
  if (existing) {
    gmClose();
    return;
  }
  gmCatState = null;
  gmAnchor = kind==='a' ? $('#tga').parentElement : $('.gtb');
  let d = document.createElement('div');
  d.id = 'gm';
  d.className = 'gm';
  document.body.appendChild(d);
  if (scopedCatalog(ed)) return catalogMenu(d,kind);
  gmRender();
}
function gmCat(cat) {
  gmCatState = cat;
  gmRender();
}
function gmPick(v) {
  if (!v || !ed || scopedCatalog(ed)) return;
  let idx = ed.gr.findIndex(a => a.n.toLowerCase() === v.toLowerCase());
  if (idx >= 0) {
    ed.gr.splice(idx, 1);
  } else {
    ed.gr.push({ n: v, r: '' });
  }
  tg('g');
  gmClose();
}
const ab = k => {
  let i = $('#fac' + k);
  if (!i || !ed || i.tagName !== 'INPUT') return;
  let L = ed[LK[k]], c = 0;
  i.value.split(k == 'd' ? /[,\/]/ : ',').map(s => s.trim()).filter(Boolean).forEach(v => {
    if (!L.some(a => a.n.toLowerCase() == v.toLowerCase())) {
      L.push({ n: v, r: '' });
      c = 1;
    }
  });
  i.value = '';
  if (c) tg(k);
};
const ak = (e, k) => {
  let L = ed[LK[k]];
  if (e.key == 'Enter' || e.key == ',' || (k == 'd' && e.key == '/')) {
    e.preventDefault();
    ab(k);
  } else if (e.key == 'Backspace' && !e.target.value && L.length) {
    L.pop();
    tg(k);
  }
};

const te = (k, i) => {
  if (k === 'g' || (k === 'a' && scopedCatalog(ed))) return;
  tge = { k, i };
  tg(k);
  let t = $('#te');
  if (t) { t.focus(); t.select(); }
};

const tec = ok => {
  if (!tge || !ed) { tge = null; return; }
  let { k, i } = tge, t = $('#te'), v = t ? t.value.trim() : '', L = ed[LK[k]];
  tge = null;
  if (ok !== false && v && L[i] && v != L[i].n) {
    if (L.some((a, j) => j != i && a.n.toLowerCase() == v.toLowerCase())) toast('Ya está en la lista');
    else L[i].n = v;
  }
  if ($('#tg' + k)) tg(k);
};

(() => {
  const m = $('#m');
  let s = null, dragged = false;

  const place = e => {
    let cont = s.cont;
    let others = [...cont.querySelectorAll('.tag')].filter(t => t !== s.el && t !== s.ph);
    if (!others.length) return;
    let rows = [];
    others.forEach(t => {
      let r = t.getBoundingClientRect();
      let row = rows.find(w => Math.abs(w.top - r.top) < 10);
      if (!row) rows.push(row = { top: r.top, bottom: r.bottom, items: [] });
      row.items.push({ t, r });
      row.bottom = Math.max(row.bottom, r.bottom);
    });
    let best = rows[0], bd = 1e9;
    rows.forEach(w => {
      let d = Math.abs(e.clientY - (w.top + w.bottom) / 2);
      if (d < bd) { bd = d; best = w; }
    });
    best.items.sort((a, b) => a.r.left - b.r.left);
    let before = best.items.find(o => e.clientX < o.r.left + o.r.width / 2);
    let ref = before ? before.t : best.items[best.items.length - 1].t.nextSibling;
    if (ref !== s.ph && s.ph.nextSibling !== ref) cont.insertBefore(s.ph, ref);
  };

  const startDrag = () => {
    let el = s.el, r = el.getBoundingClientRect();
    s.drag = 1;
    s.cont = el.parentNode;
    let c = el.cloneNode(true);
    c.classList.add('dragc');
    c.style.width = r.width + 'px';
    c.style.left = r.left + 'px';
    c.style.top = r.top + 'px';
    document.body.appendChild(c);
    let ph = document.createElement('span');
    ph.className = 'tag tph';
    ph.style.width = r.width + 'px';
    ph.style.height = r.height + 'px';
    s.cont.insertBefore(ph, el);
    el.style.position = 'absolute';
    el.style.visibility = 'hidden';
    s.c = c;
    s.ph = ph;
    s.ox = s.x - r.left;
    s.oy = s.y - r.top;
    gmClose();
  };

  const finish = cancel => {
    if (!s) return;
    let o = s;
    s = null;
    if (!o.drag) return;
    dragged = true;
    if (!cancel && ed) {
      let L = ed[LK[o.k]], order = [];
      [...o.cont.children].forEach(ch => {
        if (ch === o.ph) order.push(o.i);
        else if (ch !== o.el && ch.dataset && ch.dataset.i != null) order.push(+ch.dataset.i);
      });
      if (order.length == L.length) ed[LK[o.k]] = order.map(ix => L[ix]);
    }
    o.c.remove();
    o.ph.remove();
    if (ed) tg(o.k);
  };

  document.addEventListener('pointerdown', e => {
    let g = document.getElementById('gm');
    if (g && !e.target.closest('#gm') && !e.target.closest('.gtb')) gmClose();
  }, true);

  m.addEventListener('pointerdown', e => {
    let el = e.target.closest('.tag[data-k]');
    if (!el || e.target.closest('button') || (e.pointerType == 'mouse' && e.button)) return;
    dragged = false;
    s = { el, k: el.dataset.k, i: +el.dataset.i, x: e.clientX, y: e.clientY, drag: 0 };
  });

  window.addEventListener('pointermove', e => {
    if (!s) return;
    if (!s.drag) {
      if (Math.abs(e.clientX - s.x) < 6 && Math.abs(e.clientY - s.y) < 6) return;
      startDrag();
    }
    s.c.style.left = e.clientX - s.ox + 'px';
    s.c.style.top = e.clientY - s.oy + 'px';
    place(e);
  });

  window.addEventListener('pointerup', () => finish(false));
  window.addEventListener('pointercancel', () => finish(true));
  m.addEventListener('touchmove', e => { if (s && s.drag) e.preventDefault(); }, { passive: false });
  m.addEventListener('scroll', () => { gmClose(); });
  m.addEventListener('contextmenu', e => { if (e.target.closest('.tag[data-k]')) e.preventDefault(); });

  m.addEventListener('click', e => {
    if (e.target.closest('button')) return;
    let t = e.target.closest('.tag');
    if (!t) return;
    e.stopPropagation();
    if (!t.dataset.k) return;
    if (dragged || !ed) { dragged = false; return; }
    let k = t.dataset.k, i = +t.dataset.i;
    if (k == 'd') te('d', i);
    else if (k == 'g') {
      gmClose();
      if (i > 0) {
        ed.gr.unshift(ed.gr.splice(i, 1)[0]);
        tg('g');
      }
    }
  }, true);
})();

// Cerrar la ficha solo cuando IndexedDB haya confirmado la escritura.
let savingEditor = false;
async function saveEditor(next,quick=false,item=null,remove=false) {
  const owner=curUser, editor=ed, library=D;
  savingEditor=true;
  const panel=$('#m');
  panel.inert=true;
  try {
    const upload=item && CLOUD_ENABLED && owner && cloudSession?.access_token && cloudSession.user?.id===owner.id;
    if (upload) {
      // La biblioteca y la cola de sincronización se actualizan juntas.
      try {
        await updateSyncQueue(owner.id, q=>markCloudChange(q,owner.id,String(item.id),remove), next);
      } catch {
        toast('No se pudo guardar el título');
        return false;
      }
    } else if (!await save(next)) return false;
    if (owner!==curUser || library!==D) return false;
    D=next;
    if (upload) {
      flushCloudQueue().then(ok=>{
        if (owner===curUser && (ok===false || syncState==='offline'))
          toast('Guardado en este dispositivo. Falta sincronizar.');
      });
    } else if (item) queueCloudChange(item.id,remove);
    if (quick) return true;
    if (editor===ed) cl();
    R();
    return true;
  } finally {
    panel.inert=false;
    savingEditor=false;
  }
}

async function sv() {
  if (savingEditor || !ed || tmdbSelection || readingTitle()) return;
  if (titleSheet && (titleSheet.owner!==curUser?.id || !D.some(x=>x.id===titleSheet.id)))
    return toast('La ficha ya no está disponible. Vuelve a tu biblioteca.');
  if (titlePending(ed)) return requestMainSelection();
  rd();
  if (!ed.title.trim()) return toast('Falta el título');
  if (ed.type === 'm' && (!ed.st || ed.st !== allowedMovieStatus(ed.score))) {
    syncMovieStatus();
    $('#m .status-choices button:enabled')?.focus();
    return toast('Elige el estado de la película antes de guardar');
  }
  const item=JSON.parse(JSON.stringify(ed));
  if (item.type==='s') item.st=seriesStatus(item);
  for (const k of ['ca','dr','gr','cd','tmdbPosters','_trIdx','_badYt','_badMp4']) delete item[k];
  const wasNew=!item.id;
  if (wasNew && findMyMatch(item)) return toast('Este título ya está en tu biblioteca.');
  const i=wasNew ? -1 : D.findIndex(x=>x.id==item.id);
  const prev=D[i];
  stampEpisodes(item,prev);
  const becameFinished=prev && (prev.st==='p' || prev.st==='w') && isFinished(item);
  const becameRated=prev && sc(prev)==null && sc(item)!=null;
  if (wasNew) {
    item.id=Date.now();
    item.t=Date.now();
  } else if (prev) {
    if ((prev.st==='p' || prev.st==='w') && item.st==='v') item.t=Date.now();
    if (statScore(prev)!==statScore(item)) delete item.ro;
  }
  const next=D.slice();
  if (i<0) next.push(item);
  else next[i]=item;
  if (!await saveEditor(next,false,item.type==='s'?item:null)) return;
  if (item.type!=='s') cw(item);
  if (item.type==='s' && prev?.st==='p' && item.st==='w') toast('Serie movida a «Viendo»');
  if (wasNew || becameFinished || becameRated) checkFriendReviewsAfterSave(item);
}

async function dl(button) {
  if (savingEditor || !ed || readingTitle()) return;
  if (!ed.cd) {
    ed.cd=1;
    button.textContent='Pulsa otra vez para borrar';
    return;
  }
  const id=ed.id;
  if (await saveEditor(D.filter(x=>x.id!=id))) cx(id);
}

const BN = () => '';

function cw(item) {
  if (item) return queueCloudChange(item.id, false);
}

function cx(itemId) {
  if (itemId) return queueCloudChange(itemId, true);
}

function upd() {
  // Forzar una petición nueva sin borrar cachés, sesiones ni datos de otras webs.
  const url = new URL(location.href);
  url.searchParams.set('kino_refresh',Date.now());
  location.replace(url.href);
}

function dw() {
  let slug = curUser ? `-${curUser.handle}` : '';
  let url = URL.createObjectURL(new Blob([JSON.stringify(D)], { type: 'application/json' }));
  let a = document.createElement('a');
  a.href = url;
  a.download = `kino-copia${slug}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Archivo descargado');
}

function lf(i) {
  let f = i.files[0];
  if (!f) return;
  let r = new FileReader();
  r.onload = async () => {
    try {
      let a = JSON.parse(r.result);
      if (!Array.isArray(a)) throw 0;
      D = a;
      await save();
      if (CLOUD_ENABLED && cloudSession) {
        let ok = await cloudReplaceAll(D);
        toast(ok ? 'Copia importada y sincronizada' : 'Importada en local (sin conexión)');
      } else {
        toast('Copia importada');
      }
      closeBackupModal();
      tab = 'l';
      R();
    } catch (e) {
      toast('El archivo no es válido');
    }
  };
  r.readAsText(f);
  i.value = '';
}

const home = () => {
  if (!curUser) return;
  mainTypeFilter.clear();
  platformSelections.clear();
  tab = 'l';
  friendView = null;
  f = 'all';
  sort = sortBy.all || 'new';
  gf = '';
  yf = '';
  closeFilters();
  q = '';
  $('#s').value = '';
  R();
  scrollTo({ top: 0, behavior: 'smooth' });
};

(() => {
  let v = $('#v'), st = null, T;

  const go = () => {
    if (!st.r.isConnected || tab!=='t' || statsView?.page!=='rated') {st=null;return;}
    let G = [...v.querySelectorAll('.rt[data-t][data-s="' + st.r.dataset.s + '"]')];
    st.on = 1;
    st.G = G;
    st.i = G.indexOf(st.r);
    st.j = st.i;
    st.h = st.r.offsetHeight;
    st.c = G.map(r => r.offsetTop + r.offsetHeight / 2);
    G.forEach(r => { r.style.transition = r === st.r ? 'none' : 'transform .18s'; });
    st.r.classList.add('dg');
    navigator.vibrate && navigator.vibrate(12);
    try { st.r.setPointerCapture(st.id); } catch (e) {}
  };

  v.addEventListener('pointerdown', e => {
    let r = e.target.closest('.rt[data-t]');
    if (!r || (e.pointerType == 'mouse' && e.button)) return;
    clearTimeout(T);
    st = { r, x: e.clientX, y: e.clientY, id: e.pointerId, on: 0 };
    T = setTimeout(() => { if (st) go(); }, 380);
  });

  window.addEventListener('pointermove', e => {
    if (!st) return;
    if (!st.on) {
      if (Math.abs(e.clientY - st.y) > 8 || Math.abs(e.clientX - st.x) > 8) {
        clearTimeout(T);
        st = null;
      }
      return;
    }
    let n = st.G.length;
    let dy = Math.max(-st.i * st.h, Math.min((n - 1 - st.i) * st.h, e.clientY - st.y));
    st.r.style.transform = `translateY(${dy}px) scale(1.02)`;
    let mid = st.c[st.i] + dy, j = st.i;
    st.c.forEach((c, k) => {
      if (k < st.i && mid < c + st.h * .25) j = Math.min(j, k);
      if (k > st.i && mid > c - st.h * .25) j = Math.max(j, k);
    });
    st.j = j;
    st.G.forEach((r, k) => {
      if (r === st.r) return;
      r.style.transform = j > st.i && k > st.i && k <= j ? `translateY(${-st.h}px)` : j < st.i && k < st.i && k >= j ? `translateY(${st.h}px)` : '';
    });
  });

  const end = () => {
    clearTimeout(T);
    if (!st) return;
    let s = st;
    st = null;
    if (!s.on) return;
    // Un arrastre largo para desempatar no debe abrir la ficha al soltar.
    s.r.onclick=()=>{};
    setTimeout(()=>{if(s.r.isConnected) s.r.onclick=()=>openStatTitle(s.r);},350);
    s.G.forEach(r => {
      r.style.transition = '';
      r.style.transform = '';
      r.classList.remove('dg');
    });
    if (s.j == s.i || !s.r.isConnected || tab!=='t' || statsView?.page!=='rated') return;
    let ids = s.G.map(r => r.dataset.id);
    let m = ids.splice(s.i, 1)[0];
    ids.splice(s.j, 0, m);
    const byId=new Map(D.map(item=>[String(item.id),item]));
    ids.forEach((id, k) => {
      const x=byId.get(id);
      if (x && x.ro!==k) {
        x.ro = k;
        cw(x);
      }
    });
    save();
    R();
  };

  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  v.addEventListener('touchmove', e => { if (st && st.on) e.preventDefault(); }, { passive: false });
  v.addEventListener('contextmenu', e => { if (e.target.closest('.rt')) e.preventDefault(); });
})();

document.currentScript.dataset.ready='1';
