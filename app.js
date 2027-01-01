// Cuenta, almacenamiento, sincronización y arranque. La versión está en index.html.
const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = 'cine1';
const USERS_KEY = 'kino_users_v1';
const ACTIVE_UID_KEY = 'kino_active_uid';
const CLOUD_SESS_KEY = 'kino_cloud_session_v1';

const SUPABASE_URL = 'https://dyyxeapygcihpjtmahjs.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Dva0I0pV14Cx-UP81_zZng_HDQBFPsg';
const AUTH_DOMAIN = 'usuarios.danydsf.github.io';
const CLOUD_ENABLED = !!(SUPABASE_URL.trim() && SUPABASE_KEY.trim());
const SB_URL = SUPABASE_URL.trim().replace(/\/+$/, '');
const SB_KEY = SUPABASE_KEY.trim();

const VER = 'v'+kinoVersion+'';
const TR_VER = 11;

const AVATAR_COLORS = [
  ['#6366f1', '#8b5cf6'],
  ['#ec4899', '#f43f5e'],
  ['#10b981', '#059669'],
  ['#f59e0b', '#ea580c'],
  ['#06b6d4', '#2563eb'],
  ['#64748b', '#334155']
];

const SVG_LOCK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const SVG_REFRESH = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';

const NAV_ICONS = {
  l: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M7 4.5v15M17 4.5v15M2.5 9.5h4.5M2.5 14.5h4.5M17 9.5h4.5M17 14.5h4.5"/></svg>',
  p: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z"/></svg>',
  t: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 19v-6M12 19V5M18 19v-9"/></svg>',
  w: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="10 8.5 16 12 10 15.5 10 8.5"/></svg>'
};

let D = [], USERS = [], curUser = null, legacyData = null, localCandidates = [];
let cloudSession = null, syncState = CLOUD_ENABLED ? 'idle' : 'local', lastSyncMsg = '', cloudLoaded = false;
let syncBusy = null, syncWrites = Promise.resolve();
let tab = 'l', prevTab = 'l', f = 'all', sort = 'new', sortBy = { all: 'new', m: 'new', s: 'new' }, q = '', ed = null, gf = '', yf = '', dbc = null, sy = 'off', tge = null;

// Estado social (Amigos, seguidores y perfil de amigo)
const emptySocialState = () => ({
  loaded: false,
  loading: false,
  err: '',
  following: [], // { userId, status, createdAt }
  followers: [], // { userId, status, createdAt }
  requests: [],  // { userId, status: 'pending', createdAt }
  responding: new Set(),
  loadId: 0,
  tab: 'following',
  expanded: false,
  searchQ: '',
  searchResults: [],
  searching: false,
  searchDone: false,
  searchErr: '',
  privacySupported: true
});
let social = emptySocialState();
let socialUsersById = {};
let socialSearchTimer = null;
let friendView = null; // Las estadísticas usan las valoradas. Pendientes y Viendo tienen listas y filtros independientes.
let pendingFriendReviews = []; // reseñas cargadas para el modal post-guardado
let currentFriendItem = null;

const SORT_OPTS = [
  ['new', 'Recientes'],
  ['top', 'Mejor nota'],
  ['bot', 'Peor nota'],
  ['az', 'A-Z']
];
const SORT_LABELS = Object.fromEntries(SORT_OPTS);
const SECTION_LABELS = { all: 'Todo', m: 'Películas', s: 'Series' };

let authTab = 'login', accColorIdx = 0, accLoginUid = '', accEditOpen = false, delBackupDone = false;
let activeTrailer = null;

function resetSocialState() {
  news = null;
  clearTimeout(socialSearchTimer);
  social = emptySocialState();
  socialUsersById = {};
  friendView = null;
  pendingFriendReviews = [];
  currentFriendItem = null;
  closeFriendItemModal();
  closeFriendReviewsModal();
  closeSocConfirmModal();
}

const MAIN_GENRES = [
  'Acción', 'Animación', 'Anime', 'Aventura', 'Bélica', 'Biografía',
  'Biopic musical', 'Ciencia ficción', 'Cine mudo', 'Comedia',
  'Comedia dramática', 'Comedia negra', 'Comedia romántica', 'Documental',
  'Drama', 'Fantasía', 'Musical', 'Neo-noire', 'Noire', 'Romance',
  'Superhéroes', 'Suspense', 'Terror', 'Western'
];

const SUB_GENRES = [
  'Artes marciales', 'Aventura', 'Catástrofes', 'Concurso', 'Crimen',
  'Cyberpunk', 'Deporte', 'Distopía', 'Espionaje', 'Experimental',
  'Falso documental', 'Familia', 'Fantasía oscura', 'Historia', 'Infantil',
  'Judicial', 'Médico', 'Misterio', 'Navidad', 'Policiaco', 'Política',
  'Postapocalíptico', 'Psicológico', 'Road movie', 'Sátira', 'Slasher',
  'Sobrenatural', 'Zombis'
];

// TMDB usa dos géneros combinados en televisión que pueden llegar en inglés
// incluso con es-ES. Cada uno sigue siendo una sola etiqueta y un solo filtro.
const TV_COMBINED = new Map([
  [10759, 'Acción y aventura'],
  [10765, 'Ciencia ficción y fantasía']
]);
const SERIES_MAIN_GENRES = [...MAIN_GENRES, ...TV_COMBINED.values()]
  .sort((a,b)=>a.localeCompare(b,'es'));

function seriesGenreName(value) {
  const name=String(value || '').trim();
  const key=name.toLowerCase().replace(/&amp;/g,'&').replace(/\s*(?:&|\band\b|\by\b)\s*/g,' y ')
    .replace(/[‐‑–-]/g,' ').replace(/\s+/g,' ');
  if (/^(?:sci ?fi|science fiction) y fantasy$/.test(key) || /^ciencia ficci[oó]n y fantas[ií]a$/.test(key)) return TV_COMBINED.get(10765);
  if (key==='action y adventure' || /^acci[oó]n y aventuras?$/.test(key)) return TV_COMBINED.get(10759);
  return name;
}

// Mostrar las fichas antiguas traducidas sin reescribir datos de la cuenta
// ni cambiar el género principal que eligió el usuario.
function genreText(item) {
  const original=String(item.genre || '');
  if (item.type!=='s' || !original) return original;
  const labels=original.split(',').map(seriesGenreName).filter(Boolean);
  return [...new Set(labels)].join(', ');
}

function tmdbGenreNames(detail, type, result) {
  const genres=Array.isArray(detail.genres) ? detail.genres : [];
  if (type!=='tv') {
    if (genres.length) return genres.map(g=>g?.name).filter(Boolean);
    const ids=detail.genre_ids || result?.genre_ids;
    const movies={28:'Acción',12:'Aventura',16:'Animación',35:'Comedia',80:'Crimen',
      99:'Documental',18:'Drama',10751:'Familia',14:'Fantasía',36:'Historia',27:'Terror',
      10402:'Música',9648:'Misterio',10749:'Romance',878:'Ciencia ficción',10770:'Película de TV',
      53:'Suspense',10752:'Bélica',37:'Western'};
    return Array.isArray(ids) ? ids.map(id=>movies[Number(id)]).filter(Boolean) : [];
  }
  if (genres.length) return genres.map(g=>TV_COMBINED.get(Number(g?.id)) ||
    seriesGenreName(typeof g==='string' ? g : g?.name)).filter(Boolean);
  // El resultado de búsqueda solo lleva identificadores si falla el detalle.
  const ids=detail.genre_ids || result?.genre_ids;
  if (!Array.isArray(ids)) return [];
  const other={16:'Animación',18:'Drama',35:'Comedia',37:'Western',80:'Crimen',
    99:'Documental',9648:'Misterio',10751:'Familia',10762:'Infantil',10763:'Noticias',
    10764:'Telerrealidad',10766:'Telenovela',10767:'Entrevistas',10768:'Guerra y política'};
  return ids.map(id=>TV_COMBINED.get(Number(id)) || other[Number(id)]).filter(Boolean);
}

const dbp = new Promise((ok, err) => {
  let r = indexedDB.open('kino_db', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => err(r.error);
});

const dbGet = async key => {
  let db = await dbp;
  return new Promise((ok, err) => {
    let r = db.transaction('kv').objectStore('kv').get(key);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => err(r.error);
  });
};

const dbPut = async (key, val) => {
  let db = await dbp;
  return new Promise((ok, err) => {
    let tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(val, key);
    tx.oncomplete = ok;
    tx.onerror = () => err(tx.error);
  });
};

const dbDel = async key => {
  let db = await dbp;
  return new Promise((ok, err) => {
    let tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').delete(key);
    tx.oncomplete = ok;
    tx.onerror = () => err(tx.error);
  });
};

const userDataKey = uid => `${K}_u_${uid}`;
const syncQueueKey = uid => `kino_sync_q_${uid}`;

const save = async (library = D) => {
  if (!curUser) return false;
  try {
    await dbPut(userDataKey(curUser.id), library);
    return true;
  } catch (e) {
    toast('No se pudo guardar');
    return false;
  }
};

const saveUsers = async () => {
  try {
    await dbPut(USERS_KEY, USERS);
  } catch (e) {
    toast('No se pudo guardar el perfil');
  }
};

function cleanItemForCloud(item) {
  let c = JSON.parse(JSON.stringify(item));
  delete c.ca;
  delete c.dr;
  delete c.gr;
  delete c.tmdbPosters;
  delete c._trIdx;
  delete c._badYt;
  delete c._badMp4;
  delete c.cd;
  return c;
}

function setCloudSession(sess) {
  cloudSession = sess || null;
  if (!cloudSession && tab==='news') finishNewsError('La sesión ha caducado. Vuelve a iniciar sesión.');
  try {
    if (cloudSession) localStorage.setItem(CLOUD_SESS_KEY, JSON.stringify(cloudSession));
    else localStorage.removeItem(CLOUD_SESS_KEY);
  } catch (e) {}
}

function loadCloudSession() {
  try {
    let raw = localStorage.getItem(CLOUD_SESS_KEY);
    if (!raw) return null;
    let parsed = JSON.parse(raw);
    return parsed && parsed.access_token && parsed.user ? parsed : null;
  } catch (e) {
    return null;
  }
}

function setSyncStatus(state, msg = '') {
  syncState = state;
  if (msg) lastSyncMsg = msg;
  let el = $('#sync-pill-tx');
  if (el) el.textContent = getSyncLabel();
  const dot = $('.ap-sync .sync-dot');
  if (dot) dot.className = 'sync-dot ' + state;
  const btn = $('#ap-sync-btn');
  if (btn) btn.disabled = state === 'syncing';
}

function getSyncLabel() {
  if (!CLOUD_ENABLED) return 'Modo local (solo en este dispositivo)';
  if (syncState === 'syncing') return 'Sincronizando con la nube…';
  if (syncState === 'ok') return lastSyncMsg ? `Sincronizado · ${lastSyncMsg}` : 'Sincronizado en la nube';
  if (syncState === 'offline') return 'Sin conexión (se subirá al volver internet)';
  if (syncState === 'error') return lastSyncMsg || 'Error al sincronizar';
  return 'Nube activada';
}

async function sbAuthReq(path, method, body, token = '') {
  const renewal=path==='/auth/v1/token?grant_type=refresh_token';
  let headers = { apikey: SB_KEY, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res = await fetch(`${SB_URL}${path}`, {
    method,
    headers,
    signal:renewal && typeof globalThis.AbortSignal?.timeout==='function' ? AbortSignal.timeout(12000) : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  let text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = { msg: text }; }
  if (!res.ok) {
    let msg = data?.msg || data?.error_description || data?.message || data?.error || `Error ${res.status}`;
    let err = new Error(msg);
    err.status = res.status;
    err.code = data?.error_code || data?.code || '';
    throw err;
  }
  return data;
}

async function sbPublicRpc(fnName, params = {}) {
  let res = await fetch(`${SB_URL}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(params)
  });
  let text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!res.ok) {
    let err = new Error(data?.message || data?.error || `Error ${res.status}`);
    err.status = res.status;
    err.code = data?.code || '';
    throw err;
  }
  return data;
}

async function lookupEmailByHandle(handle) {
  if (!handle) return '';
  let resolved = await sbPublicRpc('resolve_login_email', { p_handle: handle });
  return (typeof resolved === 'string' && resolved.includes('@')) ? resolved.trim().toLowerCase() : '';
}

// Una única renovación por sesión. Un resultado tardío no puede reabrir una sesión cerrada.
const tokenFlights=new WeakMap();
function ensureCloudToken() {
  const session=cloudSession;
  if(!session)return Promise.resolve('');
  if(!tokenFlights.has(session)){
    const task=loadSessionToken(session).finally(()=>tokenFlights.delete(session));
    tokenFlights.set(session,task);
  }
  return tokenFlights.get(session);
}
async function loadSessionToken(session) {
  if (!CLOUD_ENABLED || !cloudSession) return '';
  let expAt = cloudSession.expires_at || 0;
  if (expAt && Date.now() < expAt - 60000) return cloudSession.access_token;
  if (!cloudSession.refresh_token) return cloudSession.access_token || '';
  try {
    let refreshed = await sbAuthReq('/auth/v1/token?grant_type=refresh_token', 'POST', {
      refresh_token: cloudSession.refresh_token
    });
    if(cloudSession!==session || (refreshed.user && refreshed.user.id!==session.user?.id))throw Error('Sesión cambiada');
    let nextSess = {
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token,
      expires_at: Date.now() + ((refreshed.expires_in || 3600) * 1000),
      user: refreshed.user || cloudSession.user
    };
    setCloudSession(nextSess);
    return nextSess.access_token;
  } catch (e) {
    if (cloudSession===session && (e.status === 400 || e.status === 401)) {
      setCloudSession(null);
      setSyncStatus('error', 'Sesión caducada');
    }
    throw e;
  }
}

async function sbRest(path, options = {}) {
  // Limitar las lecturas lentas sin interrumpir escrituras de la biblioteca.
  if (!options.signal && (!options.method || options.method==='GET') && typeof globalThis.AbortSignal?.timeout==='function')
    options={...options,signal:AbortSignal.timeout(12000)};
  let token = await ensureCloudToken();
  if (!token) throw new Error('Sin sesión');
  let headers = {
    apikey: SB_KEY,
    Authorization: `Bearer ${token}`,
    ...(options.headers || {})
  };
  let res = await fetch(`${SB_URL}${path}`, {
    ...options,
    headers
  });
  let text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!res.ok) {
    let msg = data?.message || data?.error || data?.hint || `Error ${res.status}`;
    let err = new Error(msg);
    err.status = res.status;
    err.code = data?.code || '';
    throw err;
  }
  return data;
}

async function getSyncQueue(uid) {
  try {
    let q = await dbGet(syncQueueKey(uid));
    return q && Array.isArray(q.dirty) && Array.isArray(q.deleted) ? q : { dirty: [], deleted: [] };
  } catch (e) {
    return { dirty: [], deleted: [] };
  }
}

async function saveSyncQueue(uid, q) {
  try {
    await dbPut(syncQueueKey(uid), q);
  } catch (e) {}
}

// Leer y escribir en una sola transacción evita perder cambios al guardar varias películas seguidas.
async function updateSyncQueue(uid, change, library = null) {
  const db = await dbp, key = syncQueueKey(uid);
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv','readwrite');
    const store = tx.objectStore('kv');
    const read = store.get(key);
    read.onsuccess = () => {
      const current = read.result;
      const q = Array.isArray(current?.dirty) && Array.isArray(current?.deleted)
        ? current : {dirty:[], deleted:[]};
      change(q);
      if (library) store.put(library, userDataKey(uid));
      store.put(q, key);
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}

function markCloudChange(q,uid,id,remove,pendingEntry=null) {
  // Mantener la condición de borrado también si el envío queda para más tarde.
  if (q.pendingOnly) q.pendingOnly=q.pendingOnly.filter(x=>x!==id);
  if (q.pendingSeries) q.pendingSeries=q.pendingSeries.filter(x=>x.id!==id);
  if (remove && pendingEntry) {
    q.pendingOnly=[...(q.pendingOnly||[]),id];
    if (pendingEntry.type==='s') {
      const {title,year,tmdbId}=pendingEntry;
      q.pendingSeries=[...(q.pendingSeries||[]),{id,type:'s',title,year,tmdbId}];
    }
  }
  if (syncBusy?.uid === uid) syncBusy.sent.delete(id);
  q.dirty = q.dirty.filter(x => x !== id);
  q.deleted = q.deleted.filter(x => x !== id);
  (remove ? q.deleted : q.dirty).push(id);
}

async function queueCloudChange(itemId, remove) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser) return;
  const uid = curUser.id, id = String(itemId);
  try {
    await updateSyncQueue(uid, q => markCloudChange(q,uid,id,remove));
    if (uid === curUser?.id) await flushCloudQueue();
  } catch (e) {
    if (uid === curUser?.id) setSyncStatus('error', e.message);
  }
}

async function cloudUpsertBatch(uid, items) {
  if (!items.length) return;
  let nowIso = new Date().toISOString();
  const CHUNK = 30;
  for (let i = 0; i < items.length; i += CHUNK) {
    let batch = items.slice(i, i + CHUNK).map(item => ({
      user_id: uid,
      item_id: String(item.id),
      data: cleanItemForCloud(item),
      updated_at: nowIso
    }));
    await sbRest('/rest/v1/kino_items?on_conflict=user_id,item_id', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(batch)
    });
  }
}

async function cloudDeleteSingle(uid,itemId,pendingOnly=false,series=null) {
  const path=`/rest/v1/kino_items?user_id=eq.${encodeURIComponent(uid)}&item_id=eq.${encodeURIComponent(String(itemId))}`;
  let guard='';
  if (series) {
    // Comprobar capítulos incluso en datos antiguos que todavía figuran como pendientes.
    // Si cambia entre la lectura y el borrado, la versión deja de coincidir.
    const rows=await sbRest(path+'&select=data,updated_at&limit=1');
    if (!Array.isArray(rows)) throw new Error('No se pudo comprobar el progreso de la serie.');
    const saved=rows[0];
    if (!saved || uid!==curUser?.id || uid!==cloudSession?.user?.id ||
        !saved.updated_at || !emptyPendingSeries(saved.data) || !matchesSharedTitle(saved.data,series)) return;
    guard='&data->>type=eq.s&data->>st=eq.p&data->>score=is.null&data->>m=is.null&updated_at=eq.'+
      encodeURIComponent(saved.updated_at);
  } else if (pendingOnly) guard='&data->>type=eq.m&data->>st=eq.p&data->>score=is.null';
  await sbRest(path+guard,{method:'DELETE',headers:{Prefer:'return=minimal'}});
}

async function cloudFetchAllItems(uid) {
  let all = [];
  let offset = 0;
  const LIMIT = 500;
  while (true) {
    let rows = await sbRest(`/rest/v1/kino_items?user_id=eq.${encodeURIComponent(uid)}&select=item_id,data,updated_at&order=updated_at.desc&limit=${LIMIT}&offset=${offset}`);
    if (!Array.isArray(rows) || rows.some(r=>!r?.data || typeof r.data!=='object' || Array.isArray(r.data))) {
      throw Error('Biblioteca incompleta');
    }
    if (!rows.length) break;
    rows.forEach(r => {
      if (r && r.data) all.push(r.data);
    });
    if (rows.length < LIMIT) break;
    offset += LIMIT;
  }
  return all;
}

async function cloudReplaceAll(items) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser) return true;
  let uid = curUser.id;
  setSyncStatus('syncing');
  try {
    await sbRest(`/rest/v1/kino_items?user_id=eq.${encodeURIComponent(uid)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' }
    });
    await cloudUpsertBatch(uid, items);
    await saveSyncQueue(uid, { dirty: [], deleted: [] });
    setSyncStatus('ok', formatNowTime());
    return true;
  } catch (e) {
    setSyncStatus(navigator.onLine ? 'error' : 'offline', e.message);
    return false;
  }
}

function formatNowTime() {
  let d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Serializar los envíos sin retrasar el guardado local de las siguientes películas.
function flushCloudQueue() {
  const uid = curUser?.id;
  if (!CLOUD_ENABLED || !cloudSession || !uid) return;
  syncWrites = syncWrites.then(() => sendCloudChanges(uid)).catch(e => {
    if (uid === curUser?.id) setSyncStatus('error', e.message);
    return false;
  });
  return syncWrites;
}

async function sendCloudChanges(uid) {
  if (!cloudSession || uid !== curUser?.id) return;
  const q = await getSyncQueue(uid);
  if (!cloudSession || uid !== curUser?.id) return;
  if (!q.dirty.length && !q.deleted.length) return;
  if (!navigator.onLine) {
    setSyncStatus('offline');
    return;
  }
  const sent = new Set([...q.dirty, ...q.deleted]);
  syncBusy = {uid, sent};
  setSyncStatus('syncing');
  try {
    for (let idStr of q.deleted) {
      if (!cloudSession || uid !== curUser?.id) return;
      await cloudDeleteSingle(uid,idStr,q.pendingOnly?.includes(idStr),q.pendingSeries?.find(x=>x.id===idStr));
    }
    if (!cloudSession || uid !== curUser?.id) return;
    let toUpsert = q.dirty
      .map(idStr => D.find(x => String(x.id) === idStr))
      .filter(Boolean);
    if (toUpsert.length) {
      await cloudUpsertBatch(uid, toUpsert);
    }
    // Conservar lo que se haya añadido, editado o eliminado durante la petición.
    await updateSyncQueue(uid, latest => {
      latest.dirty = latest.dirty.filter(id => !sent.has(id));
      latest.deleted = latest.deleted.filter(id => !sent.has(id));
      if (latest.pendingOnly) latest.pendingOnly=latest.pendingOnly.filter(id=>!sent.has(id));
      if (latest.pendingSeries) latest.pendingSeries=latest.pendingSeries.filter(x=>!sent.has(x.id));
    });
    if (uid === curUser?.id) setSyncStatus('ok', formatNowTime());
  } finally {
    syncBusy = null;
  }
}

const itemMatchKey = item =>
  `${String(item?.title || '').trim().toLowerCase()}|${String(item?.year || '').trim()}|${item?.type || 'm'}`;

const normTitleOnly = s => String(s || '')
  .trim()
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\s+/g, ' ');

const isSameTitle = (a, b) => {
  if (!a || !b) return false;
  if ((a.type || 'm') !== (b.type || 'm')) return false;
  let ta = normTitleOnly(a.title);
  let tb = normTitleOnly(b.title);
  if (!ta || ta !== tb) return false;
  let ya = String(a.year || '').trim();
  let yb = String(b.year || '').trim();
  if (ya && yb) return ya === yb;
  return true;
};

const matchesSharedTitle = (x,item) =>
  x.tmdbId && item.tmdbId
    ? (x.type || 'm') === item.type && String(x.tmdbId) === String(item.tmdbId)
    : isSameTitle(x, item);
function makeLibraryLookup() {
  const exact=new Map(), legacy=new Set();
  let titled;
  const byName=x=>(x.type||'m')+'|'+normTitleOnly(x.title);
  const byId=x=>(x.type||'m')+'|'+x.tmdbId;
  function put(map,key,x) {
    if (!map.has(key)) map.set(key,[]);
    map.get(key).push(x);
  }
  for (const x of D) {
    if (x.tmdbId) put(exact,byId(x),x);
    else legacy.add(byName(x));
  }
  return (item,preferId=false)=>{
    if (!item.tmdbId) {
      if (!titled) {
        titled=new Map();
        for (const x of D) put(titled,byName(x),x);
      }
      return findMyMatch(item,titled.get(byName(item))||[]);
    }
    const rows=exact.get(byId(item))||[];
    if (preferId && rows.length && catalogKey(item)) return rows[0];
    // Si conviven filas antiguas y actuales, respetar el orden de la biblioteca.
    return findMyMatch(item,legacy.size && legacy.has(byName(item))?D:rows);
  };
}
const findMyMatch = (item,pool=D) => {
  const match=pool.find(x=>matchesSharedTitle(x,item));
  if (match && item.type==='m' && match.st==='p') {
    // Si hay entradas antiguas duplicadas, la nota guardada tiene prioridad.
    return pool.find(x=>isFinished(x) && matchesSharedTitle(x,item) && statScore(x)!=null) || match;
  }
  return match || null;
};

const migDismissKey = uid => `kino_mig_dismissed_${uid}`;

function getPendingLocalCandidates() {
  if (!Array.isArray(localCandidates) || !localCandidates.length) return [];
  let existingKeys = new Set(D.map(itemMatchKey));
  let pending = localCandidates.filter(item => item && item.title && !existingKeys.has(itemMatchKey(item)));
  if (!pending.length) return [];
  if (curUser) {
    try {
      let fp = pending.map(itemMatchKey).sort().join('||');
      if (localStorage.getItem(migDismissKey(curUser.id)) === fp) return [];
    } catch (e) {}
  }
  return pending;
}

function dismissLocalMigration() {
  let pending = getPendingLocalCandidates();
  if (curUser && pending.length) {
    try {
      let fp = pending.map(itemMatchKey).sort().join('||');
      localStorage.setItem(migDismissKey(curUser.id), fp);
    } catch (e) {}
  }
  R();
}

async function clearLegacyLocalData(activeUid = '') {
  localCandidates = [];
  legacyData = null;
  try { await dbDel(K); } catch (e) {}
  try { localStorage.removeItem(K); } catch (e) {}
  try {
    let oldUsers = await dbGet(USERS_KEY);
    if (Array.isArray(oldUsers)) {
      for (let u of oldUsers) {
        if (u && u.id && u.id !== activeUid) {
          try { await dbDel(userDataKey(u.id)); } catch (e) {}
        }
      }
    }
    await dbDel(USERS_KEY);
  } catch (e) {}
  if (activeUid) {
    try { localStorage.removeItem(migDismissKey(activeUid)); } catch (e) {}
  }
}

const cloudReads=new WeakMap();
function syncPullCloud(silent=true){
  const owner=curUser;
  if(!owner)return Promise.resolve();
  const prior=cloudReads.get(owner);
  if(prior && silent)return prior;
  if(prior)return prior.then(()=>syncPullCloud(false));
  const task=pullLibrary(silent).finally(()=>cloudReads.delete(owner));
  cloudReads.set(owner,task);
  return task;
}
async function pullLibrary(silent) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser) return;
  let uid = curUser.id;
  if (!navigator.onLine) {
    setSyncStatus('offline');
    return;
  }
  setSyncStatus('syncing');
  try {
    // Una lectura iniciada antes de guardar una nota ya no representa la biblioteca.
    const before = D;
    if ((await flushCloudQueue()) === false || uid !== curUser?.id || !navigator.onLine || !cloudSession) return;
    if(D!==before || savingEditor || addingPending) {
      if(!syncBusy && syncState==='syncing')setSyncStatus('idle');
      return;
    }
    let remote = await cloudFetchAllItems(uid);
    if (uid !== curUser?.id || !cloudSession) return;
    if (D!==before || savingEditor || addingPending) {
      if (syncState==='syncing' && !syncBusy) setSyncStatus('idle');
      return;
    }
    // Si la respuesta es idéntica no duplicar todo el almacén ni desmontar las portadas.
    const unchanged=remote.length===D.length && remote.every((row,i)=>
      row.id===D[i]?.id && JSON.stringify(row)===JSON.stringify(D[i]));
    const showMigration=!cloudLoaded && localCandidates.length>0;
    if(!unchanged) {
      D=remote;
      if(currentFriendItem && !addingPending) refreshSharedComparison(currentFriendItem);
      await dbPut(userDataKey(uid),remote);
      if(uid!==curUser?.id || cloudSession?.user?.id!==uid)return;
    }
    cloudLoaded = true;
    if (localCandidates.length) {
      let existingKeys = new Set(D.map(itemMatchKey));
      let reallyNew = localCandidates.filter(item => item && item.title && !existingKeys.has(itemMatchKey(item)));
      if (!reallyNew.length) {
        await clearLegacyLocalData(uid);
      }
    }
    if(uid!==curUser?.id || cloudSession?.user?.id!==uid)return;
    setSyncStatus('ok', formatNowTime());
    // Al sincronizar no se interrumpe la edición ni se cierra una preferencia abierta.
    if (tab === 'u' && accEditOpen && $('#ed-u-name')) {
      const totals = accountShelfTotals();
      document.querySelectorAll('.ap-totals b').forEach((el,i)=>{el.textContent = String(totals[i][2]);});
    } else if (tab !== 'settings' && (!unchanged || showMigration || !silent)) R();
    if (!silent) {
      await loadSocialData(true, true);
      toast(social.err ? 'Biblioteca sincronizada. Revisa el apartado Amigos.' : 'Datos sincronizados');
    }
  } catch (e) {
    if(uid!==curUser?.id)return;
    setSyncStatus(navigator.onLine ? 'error' : 'offline', e.message);
    if (!silent) toast('No se pudieron sincronizar los datos');
  }
}

async function collectLocalCandidates() {
  let seen = new Set();
  let merged = [];
  const pushItems = arr => {
    if (!Array.isArray(arr)) return;
    arr.forEach(item => {
      if (!item || !item.title) return;
      let key = itemMatchKey(item);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    });
  };
  if (Array.isArray(legacyData)) pushItems(legacyData);
  try {
    let oldUsers = await dbGet(USERS_KEY);
    if (Array.isArray(oldUsers)) {
      for (let u of oldUsers) {
        let uData = await dbGet(userDataKey(u.id));
        pushItems(uData);
      }
    }
  } catch (e) {}
  return merged;
}

async function migrateLocalToCloud() {
  if (!CLOUD_ENABLED || !cloudSession || !curUser) return;
  let pending = getPendingLocalCandidates();
  if (!pending.length) {
    await clearLegacyLocalData(curUser.id);
    toast('No había títulos nuevos por subir');
    R();
    return;
  }
  toast('Subiendo títulos locales…');
  let usedIds = new Set(D.map(x => String(x.id)));
  let added = pending.map((item, idx) => {
    let copy = cleanItemForCloud(item);
    if (!copy.id || usedIds.has(String(copy.id))) {
      copy.id = Date.now() + idx + Math.floor(Math.random() * 1000);
    }
    usedIds.add(String(copy.id));
    return copy;
  });
  try {
    await cloudUpsertBatch(curUser.id, added);
    D = [...added, ...D];
    await save();
    await clearLegacyLocalData(curUser.id);
    setSyncStatus('ok', formatNowTime());
    toast(`${added.length} ${added.length === 1 ? 'título subido' : 'títulos subidos'} a tu cuenta`);
    R();
  } catch (e) {
    toast('No se pudieron subir ahora. Reinténtalo con conexión.');
  }
}

window.addEventListener('online', () => {
  if (CLOUD_ENABLED && cloudSession && curUser) syncPullCloud(true).then(() => loadSocialData(true));
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && curUser && cloudSession) {
    if (cloudSession.access_token && navigator.onLine && (syncState==='error' || syncState==='offline')) flushCloudQueue();
    loadSocialData(true);
  }
});

async function hashPin(pin) {
  let s = String(pin || '').trim();
  if (!s) return '';
  try {
    if (window.crypto && crypto.subtle) {
      let buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kino:' + s));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return 'fb_' + h;
}

const normHandle = raw => {
  let s = String(raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._-]+/g, '')
    .slice(0, 22);
  return s;
};

const toAuthEmail = raw => {
  let s = String(raw || '').trim().toLowerCase();
  if (s.includes('@') && !s.startsWith('@') && s.includes('.')) return s;
  return `${normHandle(s)}@${AUTH_DOMAIN}`;
};

const userGrad = u => {
  let pair = AVATAR_COLORS[(u?.colorIdx ?? 0) % AVATAR_COLORS.length] || AVATAR_COLORS[0];
  return `linear-gradient(135deg,${pair[0]},${pair[1]})`;
};

const userInitial = u => E((u?.name || u?.handle || 'U').trim().slice(0, 1).toUpperCase());

function normalizeProfileRow(r) {
  return {
    id: r.id,
    name: r.name || r.handle || 'Cinéfilo',
    handle: r.handle || 'cinefilo',
    colorIdx: r.color_idx ?? r.colorIdx ?? 0,
    isPrivate: !!r.is_private
  };
}

function isMissingPrivacyColErr(e) {
  let msg = String(e?.message || '').toLowerCase();
  return e?.code === '42703' || (msg.includes('is_private') && msg.includes('column'));
}

async function sbFetchProfilesByIds(ids, state = social) {
  let unique = [...new Set((ids || []).filter(Boolean))];
  if (!unique.length) return [];
  const CHUNK = 40;
  let all = [];
  for (let i = 0; i < unique.length; i += CHUNK) {
    let list = unique.slice(i, i + CHUNK).map(encodeURIComponent).join(',');
    let rows;
    try {
      rows = await sbRest(`/rest/v1/kino_profiles?id=in.(${list})&select=id,name,handle,color_idx,is_private`);
    } catch (e) {
      if (isMissingPrivacyColErr(e)) {
        state.privacySupported = false;
        rows = await sbRest(`/rest/v1/kino_profiles?id=in.(${list})&select=id,name,handle,color_idx`);
      } else {
        throw e;
      }
    }
    if (state !== social) return [];
    if (Array.isArray(rows)) rows.filter(r => r?.id && r.handle).forEach(r => all.push(normalizeProfileRow(r)));
  }
  return all;
}

function openAccountTab() {
  if (tab !== 'u' && tab !== 'fp' && tab !== 'settings') prevTab = tab==='news' ? (news?.origin||'l') : tab;
  social.expanded = false;
  tab = 'u';
  friendView = null;
  closeFilters();
  accEditOpen = false;
  R();
  scrollTo({ top: 0, behavior: 'smooth' });
  if (CLOUD_ENABLED && cloudSession && !social.loading) {
    loadSocialData(true);
  }
}

function closeAccountTab() {
  tab = prevTab && prevTab !== 'u' && prevTab !== 'fp' ? prevTab : 'l';
  friendView = null;
  accEditOpen = false;
  R();
}

async function activateUser(user, skipPull = false) {
  resetSocialState();
  resetPlatforms();
  curUser = user;
  if (CLOUD_ENABLED && cloudSession && !skipPull) cloudLoaded = false;
  try {
    localStorage.setItem(ACTIVE_UID_KEY, user.id);
  } catch (e) {}
  try {
    let data = await dbGet(userDataKey(user.id));
    D = Array.isArray(data) ? data : [];
  } catch (e) {
    D = [];
  }
  tab = 'l';
  prevTab = 'l';
  f = 'all';
  sort = sortBy.all || 'new';
  gf = '';
  yf = '';
  q = '';
  if ($('#s')) $('#s').value = '';
  R();
  if (CLOUD_ENABLED && cloudSession && !skipPull) {
    await syncPullCloud(true);
  }
  if (CLOUD_ENABLED && cloudSession) {
    loadSocialData(true);
  }
  kinoShare.resume();
}

async function logoutUser() {
  if (titleSheet) cl();
  clearTrailerWarmup();
  trailerJobs.clear();
  trailerMemo.clear();
  badSources.clear();
  checkedSources.clear();
  visibleMovies=[];
  tmdbMatches.clear();
  resetPlatforms();
  parkTrailerHost();
  closeDeleteModal();
  closeBackupModal();
  closeFilters();
  resetSocialState();
  cloudLoaded = false;
  if (CLOUD_ENABLED && cloudSession) {
    try {
      await sbAuthReq('/auth/v1/logout', 'POST', null, cloudSession.access_token);
    } catch (e) {}
    setCloudSession(null);
  }
  curUser = null;
  D = [];
  try {
    localStorage.removeItem(ACTIVE_UID_KEY);
  } catch (e) {}
  accLoginUid = '';
  authTab = 'login';
  R();
}

function avatarSwatches() {
  const labels = ['Violeta', 'Rosa', 'Verde', 'Naranja', 'Azul', 'Gris'];
  return `<div class="acc-swatches" role="group" aria-label="Color del avatar">
    ${AVATAR_COLORS.map((_, idx) => `<button type="button" class="acc-sw${accColorIdx === idx ? ' on' : ''}"
      aria-label="${labels[idx]}" aria-pressed="${accColorIdx === idx}"
      style="background:${userGrad({colorIdx:idx})}" onclick="selectAvatarColor(this,${idx})"></button>`).join('')}
  </div>`;
}

function selectAvatarColor(button, index) {
  // Mantener los campos del formulario, incluido el @ elegido a mano.
  accColorIdx = index;
  for (const swatch of button.parentElement.children) {
    swatch.classList.toggle('on', swatch === button);
    swatch.setAttribute('aria-pressed', String(swatch === button));
  }
}

function suggestHandle(nameVal) {
  let hInp = $('#acc-handle');
  if (!hInp || hInp.dataset.touched === '1') return;
  hInp.value = normHandle(nameVal);
}

async function ensureCloudProfile(sbUser, fallbackName = '', fallbackHandle = '', fallbackColor = 0) {
  let uid = sbUser.id;
  let rows = await sbRest(`/rest/v1/kino_profiles?id=eq.${encodeURIComponent(uid)}&select=*`);
  if (Array.isArray(rows) && rows.length) {
    let r = rows[0];
    if (!('is_private' in r)) social.privacySupported = false;
    return {
      id: r.id,
      email: sbUser.email || '',
      name: r.name,
      handle: r.handle,
      colorIdx: r.color_idx ?? 0,
      isPrivate: !!r.is_private
    };
  }
  let meta = sbUser.user_metadata || {};
  let name = fallbackName || meta.name || (sbUser.email || '').split('@')[0] || 'Cinéfilo';
  let handle = normHandle(fallbackHandle || meta.handle || name) || 'cinefilo';
  let colorIdx = Number.isInteger(fallbackColor) ? fallbackColor : (meta.color_idx ?? 0);

  let tryHandle = handle;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await sbRest('/rest/v1/kino_profiles?on_conflict=id', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation'
        },
        body: JSON.stringify({
          id: uid,
          name,
          handle: tryHandle,
          color_idx: colorIdx,
          updated_at: new Date().toISOString()
        })
      });
      return { id: uid, email: sbUser.email || '', name, handle: tryHandle, colorIdx, isPrivate: false };
    } catch (e) {
      if (e.status === 409 || e.code === '23505') {
        tryHandle = `${handle.slice(0, 17)}_${Math.floor(Math.random() * 900 + 100)}`;
        continue;
      }
      throw e;
    }
  }
  return { id: uid, email: sbUser.email || '', name, handle: tryHandle, colorIdx, isPrivate: false };
}

async function createCloudAccount(e) {
  if (e) e.preventDefault();
  let name = ($('#acc-name')?.value || '').trim();
  let handle = normHandle($('#acc-handle')?.value || name);
  let password = ($('#acc-pass')?.value || '').trim();
  if (!name) return toast('Escribe tu nombre');
  if (!handle || handle.length < 2) return toast('El @cinéfilo debe tener al menos 2 caracteres');
  if (password.length < 6) return toast('La contraseña debe tener al menos 6 caracteres');
  let email = toAuthEmail(handle);

  let btn = e?.submitter || null;
  if (btn) { btn.disabled = true; btn.textContent = 'Creando cuenta…'; }
  try {
    try {
      let existingEmail = await lookupEmailByHandle(handle);
      if (existingEmail) {
        toast('Ese @cinéfilo ya existe');
        return;
      }
    } catch (rpcErr) {
      if (rpcErr.status !== 404 && rpcErr.code !== 'PGRST202') throw rpcErr;
    }

    let res = await sbAuthReq('/auth/v1/signup', 'POST', {
      email,
      password,
      data: { name, handle, color_idx: accColorIdx }
    });
    if (!res.access_token) {
      toast('Desactiva "Confirm email" en Supabase (Authentication → Email) para crear cuentas sin correo.');
      return;
    }
    setCloudSession({
      access_token: res.access_token,
      refresh_token: res.refresh_token,
      expires_at: Date.now() + ((res.expires_in || 3600) * 1000),
      user: res.user
    });
    let profile = await ensureCloudProfile(res.user, name, handle, accColorIdx);
    D = [];
    if (localCandidates.length > 0) {
      let usedIds = new Set();
      let seeded = localCandidates.map(cleanItemForCloud).map((item, idx) => {
        if (!item.id || usedIds.has(String(item.id))) item.id = Date.now() + idx;
        usedIds.add(String(item.id));
        return item;
      });
      await cloudUpsertBatch(profile.id, seeded);
      D = seeded;
      await clearLegacyLocalData(profile.id);
    }
    cloudLoaded = true;
    await dbPut(userDataKey(profile.id), D);
    setSyncStatus('ok', formatNowTime());
    toast(`Cuenta @${profile.handle} creada`);
    await activateUser(profile, true);
  } catch (err) {
    let msg = (err.message || '').toLowerCase();
    if (msg.includes('already registered') || err.code === '23505') toast('Ese @cinéfilo ya existe');
    else toast(err.message || 'No se pudo crear la cuenta');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Crear cuenta y entrar'; }
  }
}

async function loginCloudAccount(e) {
  if (e) e.preventDefault();
  let rawUser = ($('#log-user')?.value || '').trim();
  let password = ($('#log-pass')?.value || '').trim();
  if (!rawUser || !password) return toast('Introduce tu @cinéfilo y contraseña');

  let btn = e?.submitter || null;
  if (btn) { btn.disabled = true; btn.textContent = 'Entrando…'; }
  try {
    let email = '';
    if (rawUser.includes('@') && !rawUser.startsWith('@') && rawUser.includes('.')) {
      email = rawUser.toLowerCase();
    } else {
      let handle = normHandle(rawUser);
      if (!handle || handle.length < 2) {
        toast('Introduce un @cinéfilo válido');
        return;
      }
      try {
        email = await lookupEmailByHandle(handle);
      } catch (rpcErr) {
        if (rpcErr.status !== 404 && rpcErr.code !== 'PGRST202') throw rpcErr;
      }
      if (!email) email = toAuthEmail(handle);
    }

    let res = await sbAuthReq('/auth/v1/token?grant_type=password', 'POST', { email, password });
    setCloudSession({
      access_token: res.access_token,
      refresh_token: res.refresh_token,
      expires_at: Date.now() + ((res.expires_in || 3600) * 1000),
      user: res.user
    });
    let profile = await ensureCloudProfile(res.user);
    toast(`Hola, ${profile.name}`);
    await activateUser(profile, false);
  } catch (err) {
    let msg = (err.message || '').toLowerCase();
    if (msg.includes('invalid login')) toast('@Cinéfilo o contraseña incorrectos');
    else if (msg.includes('email not confirmed')) toast('Esta cuenta está pendiente de confirmar correo en Supabase');
    else toast(err.message || 'No se pudo iniciar sesión');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Iniciar sesión'; }
  }
}

async function createAccount(e) {
  if (e) e.preventDefault();
  let name = ($('#acc-name')?.value || '').trim();
  let handle = normHandle($('#acc-handle')?.value || name);
  let pin = ($('#acc-pin')?.value || '').trim();
  if (!name) return toast('Escribe tu nombre');
  if (!handle || handle.length < 2) return toast('El @cinéfilo debe tener al menos 2 caracteres');
  if (USERS.some(u => u.handle === handle)) return toast('Ese @cinéfilo ya existe');

  let pinHash = await hashPin(pin);
  let newUser = {
    id: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    name,
    handle,
    colorIdx: accColorIdx,
    pinHash,
    isPrivate: false,
    createdAt: Date.now()
  };

  let initialData = [];
  if (USERS.length === 0 && Array.isArray(legacyData) && legacyData.length > 0) {
    initialData = legacyData;
    legacyData = null;
    try {
      await dbDel(K);
      localStorage.removeItem(K);
    } catch (err) {}
  }

  USERS.push(newUser);
  await saveUsers();
  await dbPut(userDataKey(newUser.id), initialData);
  toast(`Cuenta @${handle} creada`);
  await activateUser(newUser);
}

async function loginAccount(uid) {
  let u = USERS.find(x => x.id === uid);
  if (!u) return;
  if (u.pinHash) {
    if (accLoginUid !== uid) {
      accLoginUid = uid;
      R();
      setTimeout(() => $('#acc-login-pin')?.focus(), 30);
      return;
    }
    let typed = ($('#acc-login-pin')?.value || '').trim();
    if (!typed) return toast('Introduce tu contraseña o PIN');
    let h = await hashPin(typed);
    if (h !== u.pinHash) return toast('Contraseña incorrecta');
  }
  accLoginUid = '';
  toast(`Hola, ${u.name}`);
  await activateUser(u);
}

async function saveProfileChanges(e) {
  if (e) e.preventDefault();
  if (!curUser) return;
  let name = ($('#ed-u-name')?.value || '').trim();
  let handle = (CLOUD_ENABLED && cloudSession) ? curUser.handle : normHandle($('#ed-u-handle')?.value || '');
  let newPin = ($('#ed-u-pin')?.value || '').trim();
  let clearPin = $('#ed-u-clearpin')?.checked;

  if (!name) return toast('Falta el nombre');
  if (!handle || handle.length < 2) return toast('@Cinéfilo no válido');

  if (CLOUD_ENABLED && cloudSession) {
    try {
      await sbRest(`/rest/v1/kino_profiles?id=eq.${encodeURIComponent(curUser.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({
          name,
          handle,
          color_idx: accColorIdx,
          updated_at: new Date().toISOString()
        })
      });
      if (newPin) {
        if (newPin.length < 6) return toast('La contraseña debe tener al menos 6 caracteres');
        let tok = await ensureCloudToken();
        await sbAuthReq('/auth/v1/user', 'PUT', { password: newPin }, tok);
      }
      curUser.name = name;
      curUser.handle = handle;
      curUser.colorIdx = accColorIdx;
      accEditOpen = false;
      toast('Perfil actualizado');
      R();
    } catch (err) {
      if (err.status === 409 || err.code === '23505') toast('Ese @cinéfilo ya está en uso');
      else toast(err.message || 'No se pudo actualizar el perfil');
    }
    return;
  }

  if (USERS.some(u => u.id !== curUser.id && u.handle === handle)) {
    return toast('Ese @cinéfilo ya está en uso');
  }

  curUser.name = name;
  curUser.handle = handle;
  curUser.colorIdx = accColorIdx;
  if (clearPin) {
    curUser.pinHash = '';
  } else if (newPin) {
    curUser.pinHash = await hashPin(newPin);
  }

  let idx = USERS.findIndex(u => u.id === curUser.id);
  if (idx >= 0) USERS[idx] = curUser;
  await saveUsers();
  accEditOpen = false;
  toast('Perfil actualizado');
  R();
}

function openDeleteModal() {
  if (!curUser) return;
  delBackupDone = false;
  let old = document.getElementById('del-ov');
  if (old) old.remove();
  let ov = document.createElement('div');
  ov.id = 'del-ov';
  ov.className = 'del-ov';
  ov.onclick = e => { if (e.target === ov) closeDeleteModal(); };
  ov.innerHTML = `
    <div class="del-box" role="dialog" aria-modal="true" aria-labelledby="del-ti">
      <h2 id="del-ti" class="del-ti">¿Eliminar cuenta?</h2>
      <p class="su" style="margin:6px 0 12px;line-height:1.45">
        Se borrará tu perfil (<b>@${E(curUser.handle)}</b>) y tus <b>${D.length} ${D.length === 1 ? 'título guardado' : 'títulos guardados'}</b>. Esta acción no se puede deshacer.
      </p>
      <p class="su" style="margin:0 0 8px;font-size:13px">Si quieres volver a crearte una cuenta en el futuro, descarga antes tus datos para poder importarlos:</p>
      <button type="button" id="del-dl-btn" class="btn alt" style="width:100%" onclick="downloadFromDeleteModal()">Descargar copia de seguridad (.json)</button>
      <p id="del-dl-ok" class="del-ok" style="display:none">✓ Copia descargada (kino-copia-${E(curUser.handle)}.json).</p>
      <div class="del-sep"></div>
      <button type="button" id="del-ok-btn" class="btn-danger" onclick="confirmDeleteAccount(this)">Sí, eliminar cuenta</button>
      <button type="button" class="btn alt" style="width:100%;margin-top:8px" onclick="closeDeleteModal()">Cancelar</button>
    </div>
  `;
  document.body.appendChild(ov);
}

function closeDeleteModal() {
  let ov = document.getElementById('del-ov');
  if (ov) ov.remove();
}

function openBackupModal() {
  if (!curUser) return;
  let old = document.getElementById('bk-ov');
  if (old) old.remove();
  let ov = document.createElement('div');
  ov.id = 'bk-ov';
  ov.className = 'del-ov';
  ov.onclick = e => { if (e.target === ov) closeBackupModal(); };
  ov.innerHTML = `
    <div class="del-box bk-box" role="dialog" aria-modal="true" aria-labelledby="bk-ti">
      <h2 id="bk-ti" class="bk-ti">Copia de seguridad (@${E(curUser.handle)})</h2>
      <p class="su" style="margin:6px 0 16px;line-height:1.45">
        ${CLOUD_ENABLED ? 'Tus datos ya se sincronizan automáticamente en la nube. Aquí puedes descargar una copia o importar un archivo (.json) para reemplazar tu biblioteca actual.' : 'Guarda tus datos en un archivo (.json) o importa una copia anterior para reemplazar tu biblioteca actual.'}
      </p>
      <button type="button" class="btn" style="width:100%" onclick="dw()">Descargar archivo</button>
      <button type="button" class="btn alt" style="width:100%;margin-top:8px" onclick="$('#fi').click()">Importar archivo</button>
      <input id="fi" type="file" accept=".json,application/json" hidden onchange="lf(this)">
      <div class="del-sep"></div>
      <button type="button" class="btn alt" style="width:100%" onclick="closeBackupModal()">Cerrar</button>
    </div>
  `;
  document.body.appendChild(ov);
}

function closeBackupModal() {
  let ov = document.getElementById('bk-ov');
  if (ov) ov.remove();
}

function downloadFromDeleteModal() {
  dw();
  delBackupDone = true;
  let ok = document.getElementById('del-dl-ok');
  if (ok) ok.style.display = 'block';
}

async function confirmDeleteAccount(btn) {
  if (!curUser) return;
  let delId = curUser.id;
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Eliminando…';
  }

  if (CLOUD_ENABLED && cloudSession) {
    try {
      await sbRest('/rest/v1/rpc/delete_my_account', { method: 'POST' });
    } catch (e) {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Sí, eliminar cuenta';
      }
      toast('No se pudo eliminar en la nube: ' + (e.message || 'sin conexión'));
      return;
    }
    resetSocialState();
    setCloudSession(null);
    cloudLoaded = false;
    try {
      await dbDel(userDataKey(delId));
      await dbDel(syncQueueKey(delId));
    } catch (e) {}
    closeDeleteModal();
    toast('Cuenta eliminada');
    curUser = null;
    D = [];
    try { localStorage.removeItem(ACTIVE_UID_KEY); } catch (e) {}
    authTab = 'login';
    R();
    return;
  }

  USERS = USERS.filter(u => u.id !== delId);
  await saveUsers();
  try {
    await dbDel(userDataKey(delId));
  } catch (e) {}
  closeDeleteModal();
  toast('Cuenta eliminada');
  await logoutUser();
}

const av = a => {
  a = a.filter(x => x != null);
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
};

// Una temporada incompleta no aporta una nota automática.
const EA = season => {
  const episodes = season.eps;
  if (!episodes.length) return null;
  let sum = 0;
  for (const episode of episodes) {
    if (episode.s == null) return null;
    sum += episode.s;
  }
  return sum / episodes.length;
};
const SS = season => season.m ?? EA(season);
const SA = item => {
  const seasons = item.seasons;
  if (!seasons?.length) return null;
  if (seasons.length === 1) return EA(seasons[0]);
  let sum = 0;
  for (const season of seasons) {
    const score = SS(season);
    if (score == null) return null;
    sum += score;
  }
  return sum / seasons.length;
};
const sc = x => x.type == 'm' ? x.score : (x.m ?? SA(x));
const fm = v => v == null ? '–' : (Math.round(v * 100) / 100).toString().replace('.', ',');
const n = v => {
  v = String(v).replace(',', '.').trim();
  if (v === '') return null;
  let x = parseFloat(v);
  return isNaN(x) ? null : Math.min(10, Math.max(0, x));
};
function shelfPoster(url) {
  const match=String(url).match(/^https:\/\/image\.tmdb\.org\/t\/p\/(?:w500|w780|original)(\/[\w.-]+\.(?:png|jpe?g|webp))$/i);
  if (!match) return 'src="'+E(url)+'"';
  const base='https://image.tmdb.org/t/p/', path=match[1];
  return `src="${base}w342${path}" srcset="${base}w185${path} 185w, ${base}w342${path} 342w, ${base}w500${path} 500w" sizes="(max-width: 440px) 46vw, 190px"`;
}
const cov = (x,thumbnail=false,priority=false) => x.cover
  ? thumbnail ? `<img ${priority?'loading="eager" fetchpriority="high"':'loading="lazy"'} decoding="async" ${shelfPoster(x.cover)} alt="">` : `<img src="${E(x.cover)}" alt="">`
  : `<div class="ph" style="background:linear-gradient(145deg,hsl(240,3%,${30 + x.id * 37 % 18}%),hsl(240,4%,${14 + x.id * 37 % 10}%))"><span>${E(x.title.slice(0, 1))}</span></div>`;

const mainGenre = x => genreText(x).split(',')[0].trim();

function ex() {
  let t = $('#bk');
  if (!t) return;
  t.value = JSON.stringify(D);
  t.select();
  try {
    navigator.clipboard.writeText(t.value).then(
      () => toast('Copia copiada'),
      () => toast('Selecciona el texto y cópialo')
    );
  } catch (e) {
    toast('Selecciona el texto y cópialo');
  }
}

async function im() {
  try {
    let a = JSON.parse($('#bk').value);
    if (!Array.isArray(a)) throw 0;
    D = a;
    await save();
    if (CLOUD_ENABLED && cloudSession) {
      let ok = await cloudReplaceAll(D);
      toast(ok ? 'Copia importada y sincronizada' : 'Importada en local (sin conexión)');
    } else {
      toast('Copia importada');
    }
    tab = 'l';
    R();
  } catch (e) {
    toast('Los datos no son válidos');
  }
}

function shelfIcon(content, size=21) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
}

// Esta copia pertenece a la sesión local. Los perfiles de amigos nunca se restauran aquí.
function startupProfile(user) {
  const meta=user.user_metadata || {};
  const name=meta.name || (user.email||'').split('@')[0] || 'Cinéfilo';
  return {id:user.id,email:user.email||'',name,handle:normHandle(meta.handle||name||'cinefilo'),
    colorIdx:meta.color_idx??0, isPrivate:meta.is_private!==false};
}
async function legacyAtStartup(){
  let old=await dbGet(K).catch(()=>null);
  if(!Array.isArray(old)){
    try {old=JSON.parse(localStorage.getItem(K))}catch{}
  }
  if(Array.isArray(old) && old.length)legacyData=old;
  if(CLOUD_ENABLED)localCandidates=await collectLocalCandidates();
}
async function startKino() {
  let visible=false;
  const show=()=>{
    if(visible)return;
    R();
    visible=true;
    kinoShare.receive();
  };
  if(CLOUD_ENABLED) {
    const saved=loadCloudSession(), uid=saved?.user?.id;
    if(uid){
      setCloudSession(saved);
      const library=dbGet(userDataKey(uid)).catch(()=>null);
      const profileJob=ensureCloudProfile(saved.user).then(profile=>({profile}),error=>({error}));
      const oldJob=legacyAtStartup().catch(()=>{});
      const cached=await library;
      // Una sesión caducada espera a que Supabase confirme la renovación.
      let provisional=null;
      if(Array.isArray(cached) && cached.length && cloudSession===saved &&
         saved.expires_at>Date.now()+60000 && loadCloudSession()?.user?.id===uid){
        curUser=provisional=startupProfile(saved.user);
        D=cached;
        show();
      }
      const {profile,error}=await profileJob;
      if(provisional && curUser!==provisional)return;
      if(cloudSession && cloudSession.user?.id!==uid)return;
      if(error?.status===400 || error?.status===401 || !cloudSession || (profile && profile.id!==uid)) {
        if(visible){
          if(ed || titleSheet)cl();
          clearTrailerWarmup();parkTrailerHost();
          closeFilters();resetSocialState();resetPlatforms();
          visible=false;
        }
        setCloudSession(null);curUser=null;D=[];cloudLoaded=false;
      } else {
        if(!provisional){
          curUser=profile || startupProfile(saved.user);
          D=Array.isArray(cached)?cached:[];
        } else if(profile){
          // Mantener la referencia y respetar los cambios hechos mientras respondía la red.
          const before=startupProfile(saved.user);
          for(const k of ['name','handle','colorIdx','isPrivate']){
            if(curUser[k]===before[k])curUser[k]=profile[k];
          }
          if(ownTab())ensureUserPill();
          else if((tab==='u' || tab==='settings') && !accEditOpen && !ed)R();
        }
        if(error)setSyncStatus(navigator.onLine?'error':'offline',error.message);
      }
      show();
      await oldJob;
      if(curUser && curUser.id!==uid)return;
    }else{
      show();
      await legacyAtStartup().catch(()=>{});
      if(curUser)return;
    }
  }else{
    try{
      await legacyAtStartup();
      const users=await dbGet(USERS_KEY);
      if(Array.isArray(users))USERS=users;
      const active=localStorage.getItem(ACTIVE_UID_KEY);
      curUser=USERS.find(u=>u.id===active)||null;
      if(curUser){
        const data=await dbGet(userDataKey(curUser.id));
        D=Array.isArray(data)?data:[];
      }
    }catch{}
  }
  show();
  try {
    const url = new URL(location.href);
    if (url.searchParams.has('kino_refresh')) {
      url.searchParams.delete('kino_refresh');
      history.replaceState(history.state,'',url.href);
    }
  } catch {}
  if (CLOUD_ENABLED && cloudSession && curUser) {
    // No disparar dos renovaciones simultáneas si el token está a punto de caducar.
    if (cloudSession.expires_at>Date.now()+120000) {
      loadSocialData(true);
      await syncPullCloud(true);
    } else {
      await syncPullCloud(true);
      loadSocialData(true);
    }
  }

  try {
    if (localStorage.getItem('kino_ver') !== VER) {
      localStorage.setItem('kino_ver', VER);
      if(!new URL(location.href).searchParams.has('movie') && !new URL(location.href).searchParams.has('tv')) toast('Kino actualizada · ' + VER);
    }
  } catch (e) {}

}

document.currentScript.dataset.ready='1';
