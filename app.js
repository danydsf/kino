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

const VER = 'v96.7 · Mejora de diseño en las portadas de películas y series';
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
  let headers = { apikey: SB_KEY, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res = await fetch(`${SB_URL}${path}`, {
    method,
    headers,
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

async function ensureCloudToken() {
  if (!CLOUD_ENABLED || !cloudSession) return '';
  let expAt = cloudSession.expires_at || 0;
  if (expAt && Date.now() < expAt - 60000) return cloudSession.access_token;
  if (!cloudSession.refresh_token) return cloudSession.access_token || '';
  try {
    let refreshed = await sbAuthReq('/auth/v1/token?grant_type=refresh_token', 'POST', {
      refresh_token: cloudSession.refresh_token
    });
    let nextSess = {
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token,
      expires_at: Date.now() + ((refreshed.expires_in || 3600) * 1000),
      user: refreshed.user || cloudSession.user
    };
    setCloudSession(nextSess);
    return nextSess.access_token;
  } catch (e) {
    if (e.status === 400 || e.status === 401) {
      setCloudSession(null);
      setSyncStatus('error', 'Sesión caducada');
    }
    throw e;
  }
}

async function sbRest(path, options = {}) {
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
    if (!Array.isArray(rows) || !rows.length) break;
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

async function syncPullCloud(silent = true) {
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
    if ((await flushCloudQueue()) === false || uid !== curUser?.id || !navigator.onLine) return;
    let remote = await cloudFetchAllItems(uid);
    if (uid !== curUser?.id || !cloudSession) return;
    if (D!==before || savingEditor || addingPending) {
      if (syncState==='syncing' && !syncBusy) setSyncStatus('idle');
      return;
    }
    D = remote;
    if (currentFriendItem && !addingPending) refreshSharedComparison(currentFriendItem);
    await dbPut(userDataKey(uid), D);
    cloudLoaded = true;
    if (localCandidates.length) {
      let existingKeys = new Set(D.map(itemMatchKey));
      let reallyNew = localCandidates.filter(item => item && item.title && !existingKeys.has(itemMatchKey(item)));
      if (!reallyNew.length) {
        await clearLegacyLocalData(uid);
      }
    }
    setSyncStatus('ok', formatNowTime());
    // Al sincronizar no se interrumpe la edición ni se cierra una preferencia abierta.
    if (tab === 'u' && accEditOpen && $('#ed-u-name')) {
      const totals = accountShelfTotals();
      document.querySelectorAll('.ap-totals b').forEach((el,i)=>{el.textContent = String(totals[i][2]);});
    } else if (tab !== 'settings') R();
    if (!silent) {
      await loadSocialData(true, true);
      toast(social.err ? 'Biblioteca sincronizada. Revisa el apartado Amigos.' : 'Datos sincronizados');
    }
  } catch (e) {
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

function getFollowRelation(targetId) {
  let hit = social.following.find(x => x.userId === targetId);
  return hit ? hit.status : '';
}

function getAcceptedFollowingIds() {
  return social.following.filter(x => x.status === 'accepted').map(x => x.userId);
}

function canOpenSocialProfile(id) {
  return getFollowRelation(id) === 'accepted' || social.followers.some(x => x.userId === id);
}

// Una cuenta privada debe haber aceptado nuestra solicitud, aunque ya nos siga.
function canReadFriendRatings(id) {
  return getFollowRelation(id) === 'accepted' ||
    (socialUsersById[id]?.isPrivate === false &&
     social.followers.some(x => x.userId === id && x.status === 'accepted'));
}

function missingSocialRpc(e) {
  return e.code === 'PGRST202' || (e.status === 404 && !e.code);
}

async function fetchSocialRows(uid, state) {
  const order = 'order=created_at.desc,follower_id,following_id';
  const user = encodeURIComponent(uid);
  const legacy = `/rest/v1/kino_follows?or=(follower_id.eq.${user},following_id.eq.${user})&select=follower_id,following_id,status,created_at&${order}`;
  let path = `/rest/v1/rpc/kino_social_connections?${order}`;
  let rows = [];
  const limit = 500;
  while (state === social) {
    let batch;
    try {
      batch = await sbRest(`${path}&limit=${limit}&offset=${rows.length}`);
    } catch (e) {
      // Las instalaciones anteriores a v58 aún consultan las dos tablas por separado.
      if (path === legacy || !missingSocialRpc(e)) throw e;
      path = legacy;
      rows = [];
      continue;
    }
    if (!Array.isArray(batch)) throw new Error('No se pudo leer la lista de amigos.');
    rows.push(...batch);
    if (batch.length < limit) break;
  }
  return rows;
}

async function loadSocialData(silent = true, force = false) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser) return;
  if (social.loading && !force) return;
  if (!navigator.onLine) {
    if (!silent) toast('Sin conexión');
    return;
  }
  const state = social;
  const uid = curUser.id;
  const loadId = ++state.loadId;
  const current = () => state === social && loadId === state.loadId && curUser?.id === uid;
  state.loading = true;
  state.err = '';
  if (tab === 'u') renderFriendsCardIntoDom();

  try {
    const rows = await fetchSocialRows(uid, state);
    if (!current()) return;
    const following = [], followers = [], requests = [];
    const profiles = new Map(), needIds = new Set();
    for (const r of rows) {
      const outgoing = r.follower_id === uid;
      if (!outgoing && r.following_id !== uid) continue;
      const userId = outgoing ? r.following_id : r.follower_id;
      if (!userId || userId === uid || !['pending', 'accepted'].includes(r.status)) continue;
      const list = outgoing ? following : r.status === 'accepted' ? followers : requests;
      list.push({ userId, status: r.status, createdAt: r.created_at || '' });
      if (r.profile?.id === userId && r.profile.handle) {
        profiles.set(userId, normalizeProfileRow(r.profile));
      } else {
        needIds.add(userId);
      }
    }

    // Un perfil ausente o restringido no debe ocultar la relación ni las otras fichas.
    if (needIds.size) {
      try {
        const extra = await sbFetchProfilesByIds([...needIds], state);
        extra.forEach(u => profiles.set(u.id, u));
      } catch (e) {
        // La fila conserva sus acciones y ofrece reintentar la consulta.
      }
    }
    if (!current()) return;
    profiles.forEach(u => { socialUsersById[u.id] = u; });
    Object.assign(state, { following, followers, requests, loaded: true });
    if (pendingFriendReviews.some(r => getFollowRelation(r.user.id) !== 'accepted')) closeFriendReviewsModal();
    // Retirar también reseñas de otras cuentas si se ha perdido el acceso con la ficha abierta.
    if ([...document.querySelectorAll('#fpi-reviews [data-author]')].some(el =>
        el.dataset.author !== friendView?.user.id && getFollowRelation(el.dataset.author) !== 'accepted')) {
      closeFriendItemModal();
    }
    if (tab === 'fp' && friendView) {
      const id = friendView.user.id;
      if (!canOpenSocialProfile(id)) {
        closeFriendItemModal();
        friendView = null;
        tab = 'u';
        R();
      } else {
        friendView.user = socialUsersById[id] || friendView.user;
        if (getFollowRelation(id) !== 'accepted') {
          if (sharedList(friendView.tab)) {
            closeFriendItemModal();
            friendView.tab = 'items';
          }
          friendView.pending = friendListState();
          friendView.watching = friendListState();
        }
        if (canReadFriendRatings(id)) {
          const loads = [loadFriendProfileItems(id)];
          if (sharedList(friendView.tab)) loads.push(loadFriendProfileItems(id,friendView.tab==='pending',friendView.tab==='watching'));
          await Promise.all(loads);
        } else {
          ++friendView.request;
          closeFriendItemModal();
          Object.assign(friendView, {items:[], loading:false, err:''});
          R();
        }
      }
    }
  } catch (e) {
    if (!current()) return;
    state.err = e.status === 404 || e.code === '42P01'
      ? 'Aún falta configurar el apartado de amigos en Supabase.'
      : 'No se pudieron actualizar los amigos. Vuelve a intentarlo.';
    if (!silent) toast(state.err);
  } finally {
    if (current()) {
      state.loading = false;
      kinoExplore.refreshAccess();
      renderFriendsCardIntoDom();
      if (tab==='news') await fetchNews(state, loadId);
    }
  }
}

function socSearchInput(val) {
  social.searchQ = val;
  clearTimeout(socialSearchTimer);
  let clean = normHandle(val);
  if (clean.length < 2) {
    social.searchResults = [];
    social.searchDone = false;
    social.searchErr = '';
    social.searching = false;
    renderSocSearchResultsIntoDom();
    return;
  }
  socialSearchTimer = setTimeout(() => runSocialSearch(false), 350);
}

async function runSocialSearch(fromSubmit = true) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser) return;
  clearTimeout(socialSearchTimer);
  const state = social;
  let inp = $('#soc-q');
  if (inp) social.searchQ = inp.value;
  let term = normHandle(social.searchQ);
  const current = () => state === social && term === normHandle(state.searchQ);
  if (!term || term.length < 2) {
    if (fromSubmit) toast('Escribe al menos 2 caracteres del @cinéfilo');
    return;
  }
  if (!navigator.onLine) {
    toast('Sin conexión');
    return;
  }

  social.searching = true;
  social.searchErr = '';
  renderSocSearchResultsIntoDom();

  try {
    let rows = [];
    try {
      let rpcRows = await sbRest('/rest/v1/rpc/search_kino_users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_query: term })
      });
      if (Array.isArray(rpcRows)) rows = rpcRows;
    } catch (rpcErr) {
      if (rpcErr.status !== 404 && rpcErr.code !== 'PGRST202') throw rpcErr;
      let pat = encodeURIComponent(`*${term}*`);
      try {
        rows = await sbRest(`/rest/v1/kino_profiles?handle=ilike.${pat}&select=id,name,handle,color_idx,is_private&limit=15`);
      } catch (e2) {
        if (isMissingPrivacyColErr(e2)) {
          state.privacySupported = false;
          rows = await sbRest(`/rest/v1/kino_profiles?handle=ilike.${pat}&select=id,name,handle,color_idx&limit=15`);
        } else {
          throw e2;
        }
      }
    }

    if (!current()) return;
    social.searchResults = (Array.isArray(rows) ? rows : [])
      .filter(r => r && r.id && r.id !== curUser.id)
      .map(normalizeProfileRow);
    social.searchResults.forEach(u => { socialUsersById[u.id] = u; });
    social.searchDone = true;
  } catch (e) {
    if (!current()) return;
    social.searchResults = [];
    social.searchDone = true;
    social.searchErr = e.message || 'No se pudo buscar ahora.';
  } finally {
    if (current()) {
      social.searching = false;
      renderFriendsCardIntoDom();
    }
  }
}

async function toggleAccountPrivacy() {
  if (!curUser) return;
  if (!CLOUD_ENABLED || !cloudSession) {
    toast('La privacidad requiere sincronización en la nube');
    return;
  }
  const owner = curUser;
  const nextVal = !owner.isPrivate;
  if (!navigator.onLine) return toast('Sin conexión');
  const control = $('#ap-privacy');
  if (control?.disabled) return;
  if (control) control.disabled = true;
  try {
    await sbRest(`/rest/v1/kino_profiles?id=eq.${encodeURIComponent(owner.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        is_private: nextVal,
        updated_at: new Date().toISOString()
      })
    });
    if (owner !== curUser) return;
    curUser.isPrivate = nextVal;
    social.privacySupported = true;
    toast(nextVal ? 'Cuenta ahora privada' : 'Cuenta ahora pública');
    if (control?.isConnected) {
      control.setAttribute('aria-checked', String(nextVal));
      control.querySelector('.priv-sw').classList.toggle('on', nextVal);
      $('#ap-privacy-note').textContent = accountPrivacyNote(nextVal);
    } else if (tab === 'settings' || tab === 'u') R();
  } catch (e) {
    if (owner !== curUser) return;
    if (isMissingPrivacyColErr(e)) {
      social.privacySupported = false;
      toast('Falta añadir la privacidad de cuenta en Supabase');
    } else {
      toast(e.message || 'No se pudo cambiar la privacidad');
    }
  } finally {
    if (control) control.disabled = false;
  }
}

async function socFollowById(targetId) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || !targetId) return;
  if (targetId === curUser.id) return;
  let rel = getFollowRelation(targetId);
  if (rel === 'pending') {
    openSocConfirmModal('cancel', targetId);
    return;
  }
  if (rel === 'accepted') {
    openSocConfirmModal('unfollow', targetId);
    return;
  }

  const state = social;
  let target = socialUsersById[targetId];
  if (!target) {
    try {
      let fetched = await sbFetchProfilesByIds([targetId]);
      if (state !== social) return;
      target = fetched[0];
      if (target) socialUsersById[targetId] = target;
    } catch (e) {}
  }
  if (!target) return toast('Cinéfilo no encontrado');

  if (!navigator.onLine) return toast('Sin conexión');
  let desiredStatus = target.isPrivate ? 'pending' : 'accepted';

  try {
    let saved = await sbRest('/rest/v1/kino_follows?on_conflict=follower_id,following_id', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation'
      },
      body: JSON.stringify({
        follower_id: curUser.id,
        following_id: targetId,
        status: desiredStatus,
        updated_at: new Date().toISOString()
      })
    });
    if (state !== social) return;
    const realStatus = saved?.[0]?.status;
    if (!['pending', 'accepted'].includes(realStatus)) {
      await loadSocialData(true, true);
      return toast('No se pudo confirmar el seguimiento.');
    }
    state.loadId++;
    state.loading = false;
    social.following = social.following.filter(x => x.userId !== targetId);
    social.following.unshift({ userId: targetId, status: realStatus, createdAt: new Date().toISOString() });
    if (realStatus === 'pending') {
      toast(`Solicitud enviada a @${target.handle}`);
    } else {
      toast(`Ahora sigues a @${target.handle}`);
    }
    renderFriendsCardIntoDom();
    if (friendView && friendView.user?.id === targetId) {
      R();
      if (realStatus === 'accepted') await loadFriendProfileItems(targetId);
    }
  } catch (e) {
    toast(e.message || 'No se pudo seguir a este cinéfilo');
  }
}

async function saveRequestResponse(fromId, uid, accept) {
  try {
    const changed = await sbRest('/rest/v1/rpc/kino_respond_request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_from: fromId, p_accept: accept })
    });
    return changed === true;
  } catch (e) {
    if (!missingSocialRpc(e)) throw e;
  }
  const filter = `follower_id=eq.${encodeURIComponent(fromId)}&following_id=eq.${encodeURIComponent(uid)}&status=eq.pending`;
  const changed = await sbRest(`/rest/v1/kino_follows?${filter}&select=follower_id,following_id,status`, {
    method: accept ? 'PATCH' : 'DELETE',
    headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: accept ? JSON.stringify({ status: 'accepted', updated_at: new Date().toISOString() }) : undefined
  });
  return Array.isArray(changed) && changed.some(r =>
    r.follower_id === fromId && r.following_id === uid && r.status === (accept ? 'accepted' : 'pending'));
}

async function respondToRequest(fromId, accept) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || !fromId) return;
  if (!navigator.onLine) return toast('Sin conexión');
  const state = social;
  const req = state.requests.find(x => x.userId === fromId);
  if (!req || state.responding.has(fromId)) return;
  state.responding.add(fromId);
  renderFriendsCardIntoDom();
  try {
    const changed = await saveRequestResponse(fromId, curUser.id, accept);
    if (state !== social) return;
    if (!changed) {
      toast('No se pudo confirmar el cambio. Comprueba la solicitud.');
      return;
    }
    state.requests = state.requests.filter(x => x.userId !== fromId);
    if (accept) {
      if (!state.followers.some(x => x.userId === fromId)) {
        state.followers.unshift({ ...req, status: 'accepted' });
      }
      state.tab = 'followers';
      state.expanded = false;
      const u = socialUsersById[fromId];
      toast(u ? `Has aceptado a @${u.handle}` : 'Solicitud aceptada');
    } else {
      toast('Solicitud rechazada');
    }
  } catch (e) {
    if (state === social) toast('No se pudo confirmar la respuesta. Revisa la solicitud.');
  } finally {
    if (state === social) {
      state.responding.delete(fromId);
      await loadSocialData(true, true);
      if (state === social && !navigator.onLine) renderFriendsCardIntoDom();
    }
  }
}

async function socDeleteFollowEdge(followerId, followingId) {
  const rows = await sbRest(`/rest/v1/kino_follows?follower_id=eq.${encodeURIComponent(followerId)}&following_id=eq.${encodeURIComponent(followingId)}&select=follower_id,following_id`, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' }
  });
  if (!rows?.length) throw new Error('No se pudo confirmar el cambio. Actualiza la lista.');
}

function openSocConfirmModal(action, targetId) {
  let u = socialUsersById[targetId];
  let handle = u ? `@${E(u.handle)}` : 'este cinéfilo';
  closeSocConfirmModal();
  let cfg = action === 'cancel'
    ? { ti: '¿Cancelar solicitud?', tx: `Se retirará tu solicitud de seguimiento a <b>${handle}</b>.`, btn: 'Cancelar solicitud', cls: 'btn-danger' }
    : action === 'remove_follower'
    ? { ti: '¿Quitar seguidor?', tx: `<b>${handle}</b> dejará de seguirte y perderá el acceso a tu lista de pendientes.`, btn: 'Quitar seguidor', cls: 'btn-danger' }
    : { ti: '¿Dejar de seguir?', tx: `Dejarás de seguir a <b>${handle}</b> y de ver sus valoraciones.`, btn: 'Dejar de seguir', cls: 'btn-danger' };

  let ov = document.createElement('div');
  ov.id = 'soc-ov';
  ov.className = 'del-ov';
  ov.onclick = e => { if (e.target === ov) closeSocConfirmModal(); };
  ov.innerHTML = `
    <div class="del-box bk-box" role="dialog" aria-modal="true" aria-labelledby="soc-ov-ti">
      <h2 id="soc-ov-ti" class="bk-ti">${cfg.ti}</h2>
      <p class="su" style="margin:6px 0 16px;line-height:1.45">${cfg.tx}</p>
      <button type="button" class="${cfg.cls}" onclick="execSocConfirm('${action}','${E(targetId)}',this)">${cfg.btn}</button>
      <button type="button" class="btn alt" style="width:100%;margin-top:8px" onclick="closeSocConfirmModal()">Volver</button>
    </div>
  `;
  document.body.appendChild(ov);
}

function closeSocConfirmModal() {
  let ov = document.getElementById('soc-ov');
  if (ov) ov.remove();
}

async function execSocConfirm(action, targetId, btn) {
  if (!curUser || !targetId) return;
  if (!navigator.onLine) return toast('Sin conexión');
  if (btn) btn.disabled = true;
  const state = social;
  try {
    if (action === 'remove_follower') {
      await socDeleteFollowEdge(targetId, curUser.id);
      if (state !== social) return;
      social.followers = social.followers.filter(x => x.userId !== targetId);
      toast('Seguidor eliminado');
    } else {
      await socDeleteFollowEdge(curUser.id, targetId);
      if (state !== social) return;
      social.following = social.following.filter(x => x.userId !== targetId);
      if (pendingFriendReviews.some(r => r.user.id === targetId)) closeFriendReviewsModal();
      toast(action === 'cancel' ? 'Solicitud cancelada' : 'Has dejado de seguirle');
      if (friendView && friendView.user?.id === targetId) {
        closeFriendItemModal();
        friendView = null;
        tab = 'u';
      }
    }
    closeSocConfirmModal();
    if (tab === 'u' && !document.getElementById('soc-card')) R();
    await loadSocialData(true, true);
  } catch (e) {
    if (btn) btn.disabled = false;
    toast(e.message || 'No se pudo completar la acción');
  }
}

function renderSocActionBtn(targetId, isSmall = false) {
  let rel = getFollowRelation(targetId);
  let sm = isSmall ? ' sm' : '';
  if (rel === 'accepted') {
    return `<button type="button" class="soc-btn following${sm}" data-uid="${E(targetId)}" onclick="event.stopPropagation();socFollowById(this.dataset.uid)">Seguido</button>`;
  }
  if (rel === 'pending') {
    return `<button type="button" class="soc-btn pending${sm}" data-uid="${E(targetId)}" onclick="event.stopPropagation();socFollowById(this.dataset.uid)">Solicitado</button>`;
  }
  return `<button type="button" class="soc-btn follow${sm}" data-uid="${E(targetId)}" onclick="event.stopPropagation();socFollowById(this.dataset.uid)">Seguir</button>`;
}

function renderSocSearchResultsHtml() {
  if (!CLOUD_ENABLED || !cloudSession) return '';
  if (social.searching) return `<p class="su" style="margin:8px 2px 2px;font-size:13px">Buscando cinéfilos…</p>`;
  if (social.searchErr) return `<p class="su" style="margin:8px 2px 2px;font-size:13px">${E(social.searchErr)}</p>`;
  if (!social.searchDone) return '';
  if (!social.searchResults.length) {
    return `<p class="su" style="margin:8px 2px 2px;font-size:13px">No se encontró ningún cinéfilo con «@${E(normHandle(social.searchQ))}».</p>`;
  }
  return `<div class="soc-res-list">${social.searchResults.map(u => renderSocialRow(u.id, 'search')).join('')}</div>`;
}

function renderSocialRow(id, kind) {
  const u = socialUsersById[id];
  const request = kind === 'request';
  const canOpen = u && canOpenSocialProfile(id);
  const uid = E(id);
  const pending = social.responding.has(id) ? ' disabled' : '';
  let actions = '';
  if (request) {
    actions = `
      <button type="button" class="soc-btn sm follow" data-uid="${uid}" onclick="respondToRequest(this.dataset.uid,true)"${pending}>Aceptar</button>
      <button type="button" class="soc-btn sm muted" data-uid="${uid}" onclick="respondToRequest(this.dataset.uid,false)"${pending}>Rechazar</button>`;
  } else {
    if (u || getFollowRelation(id)) actions = renderSocActionBtn(id, kind !== 'search');
    if (kind === 'followers') {
      actions += `<button type="button" class="soc-ico-btn" title="Quitar seguidor" aria-label="Quitar seguidor" data-uid="${uid}" onclick="openSocConfirmModal('remove_follower',this.dataset.uid)">✕</button>`;
    }
  }

  const details = kind === 'search' ? (u?.isPrivate ? ' · Privada' : ' · Pública') : '';
  const label = u ? `
    <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}</i>
    <span class="acc-item-tx">
      <b>${E(u.name)}${u.isPrivate ? ` <span class="soc-lk" title="Cuenta privada">${SVG_LOCK}</span>` : ''}</b>
      <small>@${E(u.handle)}${details}</small>
    </span>` : `<span class="acc-item-tx"><b>Perfil no disponible</b><small>Reintentar</small></span>`;
  const identity = canOpen || !u
    ? `<button type="button" class="acc-item-l soc-person" aria-label="${canOpen ? 'Ver perfil de @' + E(u.handle) : 'Reintentar carga del perfil'}" data-uid="${uid}" onclick="${canOpen ? 'openFriendProfileById(this.dataset.uid)' : 'loadSocialData(false,true)'}">${label}</button>`
    : `<div class="acc-item-l">${label}</div>`;
  return `<div class="acc-item soc-row no-open" data-uid="${uid}">
    ${identity}
    <div class="soc-acts">${actions}
      ${canOpen && kind==='following'?`<button type="button" class="soc-open" tabindex="-1" aria-label="Ver perfil de @${E(u.handle)}" data-uid="${uid}" onclick="openFriendProfileById(this.dataset.uid)">${statArrow()}</button>`:''}
    </div>
  </div>`;
}

function renderSocSearchResultsIntoDom() {
  let el = document.getElementById('soc-res');
  if (el) el.innerHTML = renderSocSearchResultsHtml();
}

// Las peticiones se muestran aparte y nunca suman en los dos contadores.
function renderIncomingRequests() {
  const err = social.err ? `<p class="su soc-msg" role="status">${E(social.err)}</p>` : '';
  if (!social.requests.length) return err;
  return err + `<section class="soc-req-box" aria-label="Solicitudes pendientes">
    <div class="soc-sub">Solicitudes pendientes <span class="soc-dot-badge">${social.requests.length}</span></div>
    ${social.requests.map(x => renderSocialRow(x.userId,'request')).join('')}
  </section>`;
}

function renderFriendsCard() {
  if (!CLOUD_ENABLED || !cloudSession) {
    return `<section id="soc-card"><h2>Amigos</h2>
      <p class="su soc-msg">Activa la sincronización en la nube para buscar cinéfilos por @, seguir perfiles y ver sus valoraciones.</p>
    </section>`;
  }
  return `<section id="soc-card">
    <div class="soc-hd">
      <h2>Amigos</h2>
      <button type="button" class="soc-ico-btn" onclick="loadSocialData(false)" title="Actualizar amigos" aria-label="Actualizar amigos">${SVG_REFRESH}</button>
    </div>
    <form class="soc-srow" role="search" onsubmit="event.preventDefault();runSocialSearch(true)">
      <div class="k-query">
        ${shelfIcon('<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>')}
        <input id="soc-q" type="search" enterkeyhint="search" value="${E(social.searchQ)}" placeholder="Buscar @cinéfilo…" aria-label="Buscar @cinéfilo" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" oninput="socSearchInput(this.value)">
      </div>
    </form>
    <div id="soc-res" aria-live="polite"></div>
    <div id="soc-incoming"></div>
    <div id="soc-tools" class="k-tools"><div id="soc-tabs"></div></div>
    <div id="soc-list" role="region"></div>
    <button id="soc-more" type="button" hidden aria-controls="soc-list" aria-expanded="false" onclick="toggleSocialList()"></button>
    <div id="soc-outgoing"></div>
  </section>`;
}

function socialTabLabel(key) {
  const followed = key === 'following';
  const label = followed ? 'Seguidos' : 'Seguidores';
  if (!social.loaded) return label;
  return `${label} (${followed ? getAcceptedFollowingIds().length : social.followers.length})`;
}

// Se conserva el selector montado durante la animación y al actualizar los recuentos.
function paintSocialList() {
  const list = $('#soc-list');
  if (!list) return;
  const following = social.tab === 'following';
  const ids = following ? getAcceptedFollowingIds() : social.followers.map(x => x.userId);
  if (ids.length <= 2) social.expanded = false;
  const expanded = social.expanded;
  socialFilter.render($('#soc-tabs'), social.tab);
  list.setAttribute('aria-label',socialTabLabel(social.tab));
  list.classList.toggle('expanded',expanded);
  if (!expanded) list.scrollTop = 0;
  if (ids.length) {
    list.innerHTML = (expanded ? ids : ids.slice(0,2)).map(id => renderSocialRow(id,social.tab)).join('');
  } else {
    let msg = following ? 'Todavía no sigues a nadie. Busca un @cinéfilo arriba.' : 'Aún no tienes seguidores.';
    if (!social.loaded) msg = social.err ? '' : navigator.onLine ? 'Cargando amigos…' : 'Sin conexión. Vuelve a intentarlo cuando tengas internet.';
    list.innerHTML = msg ? `<p class="su soc-msg" role="status">${msg}</p>` : '';
  }
  const more = $('#soc-more');
  more.hidden = ids.length <= 2;
  more.setAttribute('aria-expanded',String(expanded));
  more.textContent = expanded ? 'Ver menos' : 'Ver todos';
  const sent = following ? social.following.filter(x=>x.status==='pending') : [];
  $('#soc-outgoing').innerHTML = sent.length ? `<div class="soc-sub">Solicitudes enviadas (${sent.length})</div>
    ${sent.map(x=>renderSocialRow(x.userId,'outgoing')).join('')}` : '';
}

function renderFriendsCardIntoDom() {
  if (tab !== 'u') {
    ensureUserPill();
    return;
  }
  const incoming = $('#soc-incoming');
  if (!incoming) return;
  incoming.innerHTML = renderIncomingRequests();
  $('#soc-card .soc-hd button')?.classList.toggle('spin',social.loading);
  renderSocSearchResultsIntoDom();
  paintSocialList();
}

function selectSocialTab(which) {
  if (which !== social.tab) {
    social.tab = which === 'followers' ? 'followers' : 'following';
    social.expanded = false;
    paintSocialList();
  }
  if (!social.loaded || social.err) loadSocialData(true);
}

function toggleSocialList() {
  social.expanded = !social.expanded;
  paintSocialList();
  const top = $('#soc-tabs');
  const bottom = $('#soc-more').getBoundingClientRect().bottom;
  if (social.expanded && bottom > $('#nv').getBoundingClientRect().top) {
    top.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  } else if (!social.expanded && top.getBoundingClientRect().top < 0) {
    top.scrollIntoView({block:'start',behavior:'auto'});
  }
}

function openFriendProfileById(uid) {
  if (!uid || !canOpenSocialProfile(uid)) return;
  const u = socialUsersById[uid];
  if (!u) return toast('Perfil no disponible');
  openFriendProfile(u);
}

// Novedades de cuentas seguidas. La actividad solo vive mientras la pestaña está abierta.
let news = null;
const newsPage = 15;
const newsIcon = shelfIcon('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 9h4v6H7zm8 1h2m-2 4h2"/>',18);

function mountNewsLink(pill) {
  if ($('#news-open')) return;
  pill.insertAdjacentHTML('beforebegin',
    `<button id="news-open" type="button" onclick="openNews()">${newsIcon}Novedades</button>`);
}

function openNews(restore = null) {
  if (!curUser) return;
  const origin = restore?.origin || (ownTab() ? tab : 'l');
  closeFilters();
  closeFriendItemModal();
  parkTrailerHost();
  friendView = null;
  news = {
    origin, viewer:curUser.id, items:[], loading:true, failed:0, error:'', kind:restore?.kind||'all',
    day:restore?.day||'',detail:restore?.detail||'',backY:restore?.backY||0,
    limit:restore?.limit || newsPage, scroll:restore?.scroll || 0
  };
  tab = 'news';
  R();
  scrollTo({top:0,behavior:'auto'});
  $('#news-title')?.focus({preventScroll:true});
  if (!cloudSession || !navigator.onLine) {
    finishNewsError(!cloudSession ? 'Inicia sesión para ver las novedades.' : 'Sin conexión. Vuelve a intentarlo cuando tengas internet.');
    return;
  }
  loadSocialData(true,true);
}

function leaveNews() {
  navigateShelf(news?.origin || 'l');
  $('#news-open')?.focus({preventScroll:true});
}

function finishNewsError(message) {
  if (tab!=='news' || !news) return;
  closeFriendItemModal();
  Object.assign(news,{loading:false,items:[],error:message,failed:0});
  paintNews();
}

function activityTime(item) {
  // `t` cambia al pasar a Vistas, no al editar la reseña. Hay fichas antiguas sin fecha.
  const value = Number(item.t);
  const t = Number.isFinite(value) ? (value<1e11 ? value*1000 : value) : Date.parse(item.t);
  if (t>0 && Number.isFinite(new Date(t).getTime())) return t;
  return /^\d{13}$/.test(String(item.id)) ? Number(item.id) : 0;
}

// Los capítulos no necesitan que la serie esté terminada ni tenga nota global.
const episodeName=ep=>`Temporada ${ep.season} · Capítulo ${ep.number}`;
const newsRating=row=>row.episode ? row.episode.score : statScore(row.item);
const storyKey=row=>JSON.stringify([row.user.id,row.item.type,String(row.item.id),row.episode?.season,row.episode?.number]);
async function fetchFriendEpisodes(user,allowed) {
  const results=new Map(), cursors=new Set();
  let next=null;
  do {
    if (!allowed()) return [];
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    let page;
    try {
      page=await sbRest('/rest/v1/rpc/kino_friend_episodes',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({p_friend:user.id,p_after:next}),signal:controller.signal
      });
    } finally {clearTimeout(timeout)}
    if (!allowed()) return [];
    if (!Array.isArray(page?.items) || (page.next!==null &&
        (typeof page.next!=='string' || !page.next || !page.items.length || cursors.has(page.next)))) {
      throw new Error('Página de capítulos incompleta.');
    }
    for (const card of page.items) {
      if (!card?.id || card.type!=='s' || typeof card.title!=='string' || !card.title.trim() ||
          !Array.isArray(card.episodeRatings) || !Array.isArray(card.seasonSizes) ||
          !card.seasonSizes.every(v=>Number.isSafeInteger(v) && v>=0) ||
          card.seasonSizes.reduce((sum,v)=>sum+v,0)>100000) continue;
      const cover=typeof card.cover==='string' && /^(?:https:\/\/|data:image\/(?:jpeg|png|webp|gif|avif);base64,)/i.test(card.cover) ? card.cover : '';
      const item={id:String(card.id),type:'s',title:card.title,dir:card.dir,year:card.year,
        genre:card.genre,cast:card.cast,tmdbId:card.tmdbId,cover,seasonSizes:card.seasonSizes};
      for (const ep of card.episodeRatings) {
        if (!Number.isInteger(ep?.season) || ep.season<1 || ep.season>item.seasonSizes.length ||
            !Number.isInteger(ep.number) || ep.number<1 || ep.number>item.seasonSizes[ep.season-1] ||
            !Number.isFinite(ep.score) || ep.score<0 || ep.score>10) continue;
        const time=Number.isSafeInteger(ep.ratedAt) && ep.ratedAt>0 && ep.ratedAt<=8640000000000000 ? ep.ratedAt : 0;
        const row={user,item,episode:{season:ep.season,number:ep.number,score:ep.score},time};
        const key=storyKey(row);
        if (!results.has(key) || results.get(key).time<time) results.set(key,row);
      }
    }
    next=page.next;
    cursors.add(next);
  } while (next!==null);
  return [...results.values()];
}


async function fetchNews(state, loadId) {
  const view=news;
  const current=()=>view && view===news && tab==='news' && view.viewer===curUser?.id &&
    state===social && loadId===state.loadId;
  if (!current()) return;
  if (state.err || !cloudSession) return finishNewsError(state.err || 'Vuelve a iniciar sesión.');
  const ids=[...new Set(getAcceptedFollowingIds())].filter(id=>id!==view.viewer);
  const accepted=new Set(ids);
  if (newsDialog && !accepted.has(newsDialog.user.id)) closeFriendItemModal();
  // Al volver de otra pestaña, retirar inmediatamente a quien ya no seguimos.
  if (!view.loading) {
    view.items=view.items.filter(row=>accepted.has(row.user.id));
    view.loading=true;
    paintNews();
  }
  const collected=[];
  let failed=0, cursor=0, episodeFailed=0, needsEpisodes=false;
  async function readNext() {
    while (current() && cursor<ids.length) {
      const id=ids[cursor++];
      const user=socialUsersById[id];
      if (!user) {failed++; continue;}
      const allowed=()=>current() && !!cloudSession && getFollowRelation(id)==='accepted';
      try {
        // La misma consulta autorizada y paginada que usa Valoradas en el perfil.
        const items=await fetchFriendLibrary(id,allowed);
        if (!items || !allowed()) continue;
        const seen=new Set();
        for (const item of items) {
          if (!['m','s'].includes(item.type) || (item.st!=null && item.st!=='v')) continue;
          const key=item.type+'/'+item.id;
          if (statScore(item)==null || seen.has(key)) continue;
          seen.add(key);
          collected.push({user,item,time:activityTime(item)});
        }
      } catch {
        if (allowed()) failed++;
      }
      if (!allowed() || needsEpisodes) continue;
      try {
        const episodes=await fetchFriendEpisodes(user,allowed);
        if (allowed()) for (const ep of episodes) collected.push(ep);
      } catch (err) {
        if (!allowed()) continue;
        if (missingSocialRpc(err)) needsEpisodes=true;
        else episodeFailed++;
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(4,ids.length)},readNext));
  if (!current()) return;
  if (!cloudSession) return finishNewsError('La sesión ha caducado. Vuelve a iniciar sesión.');
  view.items=collected.filter(row=>getFollowRelation(row.user.id)==='accepted')
    .sort((a,b)=>b.time-a.time || a.user.id.localeCompare(b.user.id) || String(b.item.id).localeCompare(String(a.item.id)) ||
      (b.episode?.season||0)-(a.episode?.season||0) || (b.episode?.number||0)-(a.episode?.number||0));

  view.failed=failed;
  view.episodeWarning=needsEpisodes ? 'La consulta de capítulos todavía no está activada en Supabase.' :
    episodeFailed ? 'No se pudieron cargar todos los capítulos.' : '';
  view.loading=false;
  view.error=failed && !view.items.length ? 'No se han podido consultar todas las valoraciones. Vuelve a intentarlo.' : '';
  if (newsDialog) {
    const row=view.items.find(r=>storyKey(r)===storyKey(newsDialog));
    if (!row || row.time!==newsDialog.time || newsRating(row)!==newsRating(newsDialog) || row.item.rev!==newsDialog.item.rev || !isSameTitle(row.item,newsDialog.item)) closeFriendItemModal();
    else {
      newsDialog=row;
      currentFriendItem=row.item;
      refreshSharedComparison(row.item);
    }
  }
  paintNews();
  if (view.scroll) {
    scrollTo({top:view.scroll,behavior:'auto'});
    view.scroll=0;
  }
}

function newsRow(i) {
  const row=news?.items[i];
  return tab==='news' && news?.viewer===curUser?.id && cloudSession && row &&
    getFollowRelation(row.user.id)==='accepted' ? row : null;
}

// Claves de día local. No usar la medianoche UTC para cambiar de día.
function kinoDay(value) {
  if (!value) return '';
  const d=new Date(value);
  return Number.isNaN(d.getTime()) ? '' : [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
const kinoNoon=key=>new Date(key+'T12:00:00');
const newsDateText=day=>day ? kinoNoon(day).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}) : 'Fecha pendiente';
const knArrow=shelfIcon('<path d="m9 5 7 7-7 7"/>',17);
const knCalendar=shelfIcon('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v5m10-5v5M3 10h18"/>',23);
const knFilm=shelfIcon('<rect x="2" y="4" width="20" height="14" rx="2.5"/><path d="M8 21h8"/>');
const knCheck=shelfIcon('<path d="m4 12 5 5L20 6"/>',17);
const knFlag='M5 4.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v17l-7-4.1-7 4.1Z';
const knAdd=shelfIcon(`<path d="${knFlag}"/><path d="M9 10h6m-3-3v6"/>`,23);
const knSaved=shelfIcon(`<path d="${knFlag}" fill="currentColor"/><path d="m8.6 10 2.4 2.4 4.6-5" stroke="var(--on)" stroke-width="2"/>`,23);
// Quitar de Pendientes nunca debe borrar una serie con progreso, incluso si es un registro antiguo.
function emptyPendingSeries(item) {
  return item?.type==='s' && item.st==='p' && item.m==null && item.score==null &&
    !String(item.rev||'').trim() && (item.seasons==null || (Array.isArray(item.seasons) &&
    item.seasons.every(s=>s && s.m==null && Array.isArray(s.eps) &&
      s.eps.every(ep=>ep && ep.s==null && !ep.ratedAt))));
}
function removablePending(item,mine) {
  if (!mine || mine.st!=='p' || mine.score!=null || String(mine.rev||'').trim() || mine.id==null || String(mine.id)==='') return false;
  const eligible=(item?.type==='m' && mine.type==='m') ||
    (item?.type==='s' && tab==='news' && emptyPendingSeries(mine));
  return eligible && matchesSharedTitle(mine,item) &&
    !D.some(x=>x!==mine && (String(x.id)===String(mine.id) || matchesSharedTitle(x,item)));
}
function marker(item,action,cls='',id='',comparison=getMyCompareMeta(item)) {
  const {status,mine}=comparison;
  const added=status==='p', watching=status==='w';
  const canUndo=added && removablePending(item,mine);
  const label=!mine?'Guardar en Pendientes':canUndo?'Quitar de Pendientes':added?'En Pendientes':watching?'Viendo':'Vista';
  const icon=!mine?knAdd:added?knSaved:watching?shelfIcon('<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4Z"/>'):knCheck;
  const toggle=(item.type==='m' || tab==='news') && (!mine || canUndo);
  return `<button type="button" class="k-mark ${cls}" ${id?'id="'+id+'"':''} data-status="${status}"
    ${toggle?'aria-pressed="'+canUndo+'"':''} ${canUndo?'data-undo-id="'+E(mine.id)+'"':''}
    title="${label}" aria-label="${label} · ${E(item.title)}" ${mine&&!canUndo?'disabled':'onclick="'+action+'"'}>${icon}</button>`;
}

function bumpMarker(el) {
  if(el?.dataset.status==='p' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) el.classList.add('k-mark-in');
}
function newDayTitle(day) {
  if (!day) return '<h2 class="news-day">Historial <span>Fecha pendiente</span></h2>';
  const date=kinoNoon(day), now=new Date(), yesterday=new Date(now);
  yesterday.setDate(yesterday.getDate()-1);
  const label=day===kinoDay(now)?'Hoy':day===kinoDay(yesterday)?'Ayer':'';
  const text=date.toLocaleDateString('es-ES',{day:'numeric',month:'long',year:date.getFullYear()===now.getFullYear()?undefined:'numeric'});
  return `<h2 class="news-day">${label} <time datetime="${day}" class="${label?'sub':''}">${text}</time></h2>`;
}
// Agrupar antes de paginar. Un id local no identifica la misma serie entre dos bibliotecas.
function newsGroups(items) {
  const names=new Map(), buckets=new Map();
  const byName=x=>JSON.stringify([normTitleOnly(x.title),String(x.year||'').trim()]);
  for(const {item} of items) if(item.type==='s' && item.tmdbId) {
    const k=byName(item), id=String(item.tmdbId);
    if (!names.has(k)) names.set(k,id);
    else if (names.get(k)!==id) names.set(k,null);
  }
  items.forEach((row,i)=>{
    const {item,user,time,episode}=row, day=kinoDay(time);
    const name=byName(item), id=item.tmdbId||names.get(name);
    const identity=item.type==='s' ? (id?['tv',String(id)]:['name',name]) : ['film',user.id,item.id];
    // Si falta la fecha no afirmar que dos personas han puntuado el mismo día.
    const key=JSON.stringify([day,identity,day?null:user.id]);
    let g=buckets.get(key);
    if (!g) {
      g={key,day,type:item.type,first:i,card:i,members:new Map(),chapters:new Map(),general:[],review:null};
      buckets.set(key,g);
    }
    const card=items[g.card].item;
    if ((!card.cover && item.cover) || (!card.tmdbId && item.tmdbId && (!card.cover || item.cover))) g.card=i;
    if (!g.members.has(user.id)) g.members.set(user.id,i);
    if (episode) {
      const k=episode.season+'-'+episode.number;
      if (!g.chapters.has(k)) g.chapters.set(k,{season:episode.season,number:episode.number,marks:new Map()});
      const marks=g.chapters.get(k).marks;
      if (!marks.has(user.id)) marks.set(user.id,i);
    } else {
      g.general.push(i);
      if (g.review==null && String(item.rev||'').trim()) g.review=i;
    }
  });
  return [...buckets.values()].map(g=>{
    g.members=[...g.members.values()];
    g.chapters=[...g.chapters.values()].sort((a,b)=>a.season-b.season || a.number-b.number);
    return g;
  });
}
function groupedNews() {
  if (news.source!==news.items) {
    news.groups=newsGroups(news.items);
    news.source=news.items;
  }
  return news.groups;
}
function groupSubtitle(g) {
  const list=g.chapters, x=news.items[g.card].item;
  if (!list.length) return [g.type==='m'?'Película':'Serie',x.year].filter(Boolean).join(' · ');
  if (list.length===1) return episodeName(list[0]);
  const count=new Set(list.map(ep=>ep.season)).size;
  return (count===1?'Temporada '+list[0].season:count+' temporadas')+' · '+list.length+' capítulos';
}
function newsFace(user) {
  return `<span class="kn-face" aria-hidden="true" style="background:${userGrad(user)}">${userInitial(user)}</span>`;
}
function newsPoster(x) {
  return `<span class="kn-poster" aria-hidden="true"><span>${E(x.title.slice(0,1))}</span>${x.cover?`<img loading="lazy" decoding="async" ${shelfPoster(x.cover)} alt="" onerror="this.remove()">`:''}</span>`;
}
function newsPerson(i) {
  const {user}=news.items[i];
  return `<button type="button" class="kn-person" aria-label="Ver perfil de @${E(user.handle)}" onclick="openNewsProfile(${i})">${newsFace(user)}<span>${E(user.name)}</span></button>`;
}
function newsMark(i,detail=false) {
  const x=news.items[i].item, comparison=getMyCompareMeta(x), {status}=comparison;
  if (!['p','none'].includes(status)) return `<span class="kn-status">${knCheck}${status==='w'?'Viendo':'Vista'}</span>`;
  return marker(x,'saveNewsTitle(newsRow('+i+'),this)','news-save',detail?'kn-detail-save':'',comparison);
}
function newsCard(g) {
  const x=news.items[g.card].item, many=g.members.length>1, episodes=g.chapters.length;
  const detail=!!episodes || many, go=detail?`openNewsGroup(${g.first})`:`openNewsTitle(${g.card})`;
  const users=many?`<button type="button" class="kn-people" onclick="${go}"><span>${g.members.slice(0,4).map(i=>newsFace(news.items[i].user)).join('')}</span>${g.members.length} amigos</button>`:newsPerson(g.first);
  const answer=many?'Comparar notas':episodes===1?'Ver nota':'Ver notas';
  const review=g.review!=null?`<button class="kn-action kn-review" onclick="openNewsTitle(${g.review})">Reseña ${knArrow}</button>`:'';
  return `<article class="news-post" data-story="${g.first}" data-kind="${episodes?'episode':g.type}">
    <button class="kn-cover" type="button" aria-label="Abrir ${E(x.title)}" onclick="${go}">${newsPoster(x)}</button>
    <div class="kn-info">
      <button type="button" class="news-movie" onclick="${go}"><b>${E(x.title)}</b><small>${E(groupSubtitle(g))}</small></button>
      <div class="kn-line">${users}${detail?'':`<strong>${fm(newsRating(news.items[g.first]))}</strong>`}</div>
      <div class="kn-line kn-actions">${detail?`<button class="kn-action" onclick="${go}">${answer} ${knArrow}</button>`:review}
        <span class="kn-slot" data-mark="${g.card}">${newsMark(g.card)}</span></div>
    </div>
  </article>`;
}
function newsGrade(i) {
  if(i==null) return '<span class="kn-dash" aria-label="Sin valorar">—</span>';
  const row=news.items[i];
  return `<button class="kn-note" onclick="openNewsTitle(${i})" aria-label="${E(row.user.name)} · ${row.episode?episodeName(row.episode):'Valoración'} · ${fm(newsRating(row))}">${fm(newsRating(row))}</button>`;
}
function newsComparison(indices) {
  const horizontal=indices.length>1 && indices.length<=4;
  return `<div class="kn-ratings ${horizontal?'horizontal':''}" style="--num:${indices.length}">${indices.map(i=>
    `<div>${newsPerson(i)}${newsGrade(i)}</div>`).join('')}</div>`;
}
function newsBreakdown(g) {
  const chapters=g.chapters, total=g.members.length;
  if (!chapters.length) return newsComparison(g.general);
  if (total===1) {
    let last=0;
    return `<div class="kn-solo">${newsPerson(g.first)}<span>${chapters.length===1?'1 capítulo':chapters.length+' capítulos'}</span></div>`+chapters.map(ep=>{
      const head=ep.season===last?'':`<h3>Temporada ${ep.season}</h3>`;
      last=ep.season;
      const i=ep.marks.values().next().value;
      return head+`<button class="kn-episode" onclick="openNewsTitle(${i})"><span>Capítulo ${ep.number}</span><b>${fm(newsRating(news.items[i]))}</b></button>`;
    }).join('');
  }
  if(chapters.length===1) {
    const ids=[...chapters[0].marks.values()];
    return `<h2>${ids.length===1?'1 valoración':ids.length+' valoraciones'}</h2>`+newsComparison(ids);
  }
  const people=g.members.filter(i=>chapters.some(ep=>ep.marks.has(news.items[i].user.id)));
  let season=0;
  return `<div class="kn-table" tabindex="0" role="region" aria-label="Comparativa por capítulo"><table>
     <thead><tr><th scope="col">Capítulos</th>${people.map(i=>`<th scope="col">${newsPerson(i)}</th>`).join('')}</tr></thead>
     <tbody>${chapters.map(ep=>{
       const head=season===ep.season?'':`<tr><th class="kn-season" colspan="${people.length+1}">Temporada ${ep.season}</th></tr>`;
       season=ep.season;
       return head+`<tr><th scope="row">Cap. ${ep.number}</th>${people.map(i=>`<td>${newsGrade(ep.marks.get(news.items[i].user.id))}</td>`).join('')}</tr>`;
     }).join('')}</tbody></table></div>`;
}
function newsDetail(g) {
  const card=news.items[g.card].item;
  const other=g.general.filter(i=>!g.chapters.some(ep=>ep.marks.has(news.items[i].user.id)));
  return `<div class="kn-detail"><div class="kn-top">
    <button type="button" class="kn-back" onclick="closeNewsGroup()">${accountIcons.back}Novedades</button>
    <span class="kn-slot" data-mark="${g.card}">${newsMark(g.card,true)}</span></div>
    <div class="kn-hero">${newsPoster(card)}<div><h1 tabindex="-1" id="news-title">${E(card.title)}</h1>
      <p>${E(groupSubtitle(g)).replace(' · ','<br>')}</p><time>${newsDateText(g.day)}</time></div></div>
    ${newsBreakdown(g)}
    ${g.chapters.length && other.length?'<h3>Valoraciones de la serie</h3>'+newsComparison(other):''}
    ${g.general.filter(i=>String(news.items[i].item.rev||'').trim()).map(i=>`<button class="kn-link" onclick="openNewsTitle(${i})">Reseña de @${E(news.items[i].user.handle)} ${knArrow}</button>`).join('')}
    <button type="button" class="kn-link" onclick="openNewsTitle(${g.card},true)">${knFilm}Ver ficha de la serie ${knArrow}</button>
    </div>`;
}
function openNewsGroup(first) {
  if (!newsRow(first)) return;
  const g=groupedNews().find(g=>g.first===first);
  if (!g) return;
  news.backY=scrollY;
  news.detail=g.key;
  paintNews();
  scrollTo(0,0);
  $('#news-title')?.focus({preventScroll:true});
}
function closeNewsGroup() {
  if (!news) return;
  const group=groupedNews().find(g=>g.key===news.detail);
  news.detail='';
  paintNews();
  scrollTo(0,news.backY||0);
  if (group) $(`[data-story="${group.first}"] .kn-action`)?.focus({preventScroll:true});
}

function newsCalendar() {
  const box=$('#kn-picker');
  if(!box || !news?.month) return;
  const month=kinoNoon(news.month+'-01'), y=month.getFullYear(),m=month.getMonth();
  const first=(month.getDay()+6)%7, end=new Date(y,m+1,0).getDate();
  const title=month.toLocaleDateString('es-ES',{month:'long',year:'numeric'}).replace(' de ',' ');
  const days=new Set(groupedNews().filter(g=>news.kind==='all'||news.kind===g.type).map(g=>g.day));
  const selected=news.day||kinoDay(new Date());
  let cells='<span></span>'.repeat(first);
  for(let d=1;d<=end;d++){
    const key=kinoDay(new Date(y,m,d,12)), active=days.has(key);
    cells+=`<button type="button" aria-label="${newsDateText(key)}${active?'':', sin actividad'}" data-day="${key}" aria-pressed="${key===selected&&active}" ${active?'':'disabled'} onclick="chooseNewsDay(this.dataset.day)">${d}</button>`;
  }
  box.innerHTML=`<div class="kn-month"><button aria-label="Mes anterior" onclick="turnNewsMonth(-1)">${accountIcons.back}</button><b aria-live="polite">${title}</b><button aria-label="Mes siguiente" onclick="turnNewsMonth(1)" ${news.month>=kinoDay(new Date()).slice(0,7)?'disabled':''}>${knArrow}</button></div>
  <div class="kn-days">${[...'LMXJVSD'].map(v=>'<span>'+v+'</span>').join('')}${cells}</div>
  ${news.day?'<button class="kn-all" onclick="chooseNewsDay()">Ver todas las fechas</button>':''}`;
}
function turnNewsMonth(step) {
  const d=kinoNoon(news.month+'-01');
  d.setMonth(d.getMonth()+step);
  if(d.getFullYear()<1000) return;
  news.month=kinoDay(d).slice(0,7);
  newsCalendar();
  const btn=$('#kn-picker .kn-month '+(step<0?'button:first-child':'button:last-child'));
  (btn?.disabled?$('#kn-picker .kn-month button'):btn)?.focus({preventScroll:true});
}
function closeNewsCalendar(focus=false) {
  const picker=$('#kn-picker');
  if(!picker || picker.hidden) return;
  picker.hidden=true;
  const btn=$('#kn-calendar');
  btn.setAttribute('aria-expanded','false');
  if (focus) btn.focus({preventScroll:true});
}
function toggleNewsCalendar() {
  const picker=$('#kn-picker');
  if (!picker.hidden) return closeNewsCalendar(true);
  news.month=(news.day||kinoDay(new Date())).slice(0,7);
  newsCalendar();
  picker.hidden=false;
  $('#kn-calendar').setAttribute('aria-expanded','true');
  (picker.querySelector('[aria-pressed=true]')||picker.querySelector('button'))?.focus({preventScroll:true});
}
document.addEventListener('pointerdown',e=>{
  if (tab==='news' && !e.target.closest('#kn-picker,#kn-calendar')) closeNewsCalendar();
});
document.addEventListener('focusin',e=>{
  if (tab==='news' && !e.target.closest('#kn-picker,#kn-calendar')) closeNewsCalendar();
});
function chooseNewsDay(key='') {
  news.day=key;
  news.limit=newsPage;
  paintNews();
  $('#kn-calendar')?.focus({preventScroll:true});
}
function newsFilter(kind) {
  news.kind=kind;
  news.limit=newsPage;
  paintNews();
  $('#news [data-filter="'+kind+'"]')?.focus({preventScroll:true});
}
function newsState() {
  const {origin,limit,kind,day,detail,backY}=news;
  return {origin,limit,kind,day,detail,backY};
}
function newsContent() {
  const {error,loading,items,episodeWarning,failed,day,kind,limit}=news;
  const retry=`<button type="button" onclick="openNews(newsState())">Reintentar</button>`;
  if (error) return `<p class="kn-empty" role="status">${E(error)} ${retry}</p>`;
  if (loading && !items.length) return '<p class="kn-empty" role="status">Cargando novedades…</p>';
  const issues=[episodeWarning,failed?'Faltan valoraciones de algunos perfiles.':''].filter(Boolean).join(' ');
  const warning=issues?`<p class="kn-empty" role="status">${E(issues)} ${retry}</p>`:'';
  if (!items.length) return warning || (getAcceptedFollowingIds().length?
    '<p class="kn-empty">Tus seguidos aún no han publicado valoraciones.</p>':
    '<p class="kn-empty">Sigue a otros cinéfilos para ver sus valoraciones. <button onclick="openAccountTab()">Buscar cinéfilos</button></p>');
  const list=groupedNews().filter(g=>(kind==='all'||kind===g.type) && (!day || g.day===day));
  let last=null;
  const rows=list.slice(0,limit).map(g=>{
    const title=g.day===last?'':newDayTitle(g.day);
    last=g.day;
    return title+newsCard(g);
  }).join('');
  return warning+(rows || '<p class="kn-empty">No hay valoraciones con estos filtros.</p>')+
    (list.length>limit?'<button class="news-more" onclick="moreNews()">Ver más novedades</button>':'');
}
function moreNews() {
  const first=news.limit;
  news.limit+=newsPage;
  paintNews();
  document.querySelectorAll('#news .news-movie')[first]?.focus({preventScroll:true});
}
function paintNews() {
  const feed=$('#news');
  if(tab!=='news' || !news || !feed || news.viewer!==curUser?.id) return;
  feed.setAttribute('aria-busy',String(news.loading));
  if(news.detail) {
    const group=groupedNews().find(g=>g.key===news.detail);
    if(group) {feed.innerHTML=newsDetail(group);return;}
    if(!news.loading) news.detail='';
  }
  feed.innerHTML=`<div class="kn-top">
    <button class="kn-icon kn-return" aria-label="Volver a mi biblioteca" onclick="leaveNews()">${accountIcons.back}</button>
    <h1 id="news-title" tabindex="-1">Novedades</h1>
    <button id="news-refresh" class="kn-icon ${news.loading?'spin':''}" aria-label="Actualizar novedades" onclick="openNews(newsState())" ${news.loading?'disabled':''}>${accountIcons.sync}</button>
  </div>
  <div class="kn-tabs" role="group" aria-label="Tipo de título">
    ${[['all','Todo'],['m','Películas'],['s','Series']].map(([key,title])=>`<button class="kn-tab" data-filter="${key}" aria-pressed="${news.kind===key}" onclick="newsFilter(this.dataset.filter)">${title}</button>`).join('')}
    <button id="kn-calendar" class="kn-icon" aria-label="Elegir fecha" aria-expanded="false" aria-controls="kn-picker" onclick="toggleNewsCalendar()">${knCalendar}</button>
    <div id="kn-picker" role="dialog" aria-label="Calendario de actividad" hidden></div>
  </div>
  ${news.day?`<button class="kn-clear" aria-label="Quitar filtro de fecha" onclick="chooseNewsDay('')">${newsDateText(news.day)} ${shelfIcon('<path d="m6 6 12 12M6 18 18 6"/>',16)}</button>`:''}
  <div id="news-items">${newsContent()}</div>`;
}
function renderNews() {
  return '<section class="ap" id="news" aria-labelledby="news-title"></section>';
}
let newsDialog=null;
function openNewsTitle(i,info=false) {
  const row=newsRow(i);
  if (!row) return;
  showSharedMovie(row.item,{user:row.user,items:[row.item]},info,row);
}
function openNewsProfile(i) {
  const row=newsRow(i);
  if(row) openFriendProfile(row.user);
}
function backFromFriend() {
  closeFilters();
  closeFriendItemModal();
  const restore=friendView?.fromNews;
  const sourceY=friendView?.originScroll||0;
  if (restore) return openNews(restore);
  friendView=null;
  tab='u';
  R();
  scrollTo({top:sourceY,behavior:'auto'});
}
function updateSharedMarker(item,animate) {
  if (refreshSharedComparison(item,animate)) return;
  const old=$('#fpi-add-btn');
  if (!old || currentFriendItem!==item) return;
  old.outerHTML=marker(item,'addFriendItemToPending(null,this)','','fpi-add-btn');
  if (animate) bumpMarker($('#fpi-add-btn'));
  const box=$('#fpi-my-box');
  if (box) box.innerHTML=buildMyScoreHtml(item,statScore(item),friendView?.user);
}
async function saveNewsTitle(row,button=null) {
  const view=news;
  if (!row || !view || tab!=='news' || !cloudSession || view.viewer!==curUser?.id ||
      !view.items.includes(row) || getFollowRelation(row.user.id)!=='accepted') return;
  const ok=await copyToPending(row.item,button);
  if (view!==news || tab!=='news') return;
  for (const slot of document.querySelectorAll('#news .kn-slot')) {
    const i=+slot.dataset.mark;
    if (!newsRow(i)) continue;
    const before=slot.querySelector('[data-status]')?.dataset.status;
    const wasFocused=slot.contains(document.activeElement);
    slot.innerHTML=newsMark(i,!!view.detail);
    if(ok && before==='none') bumpMarker(slot.firstElementChild);
    if (wasFocused) slot.firstElementChild?.focus({preventScroll:true});
  }
  updateSharedMarker(row.item,ok);
}


function friendListState() {
  return {items:[], loading:false, err:'', q:'', type:'all', genre:'', year:'', platform:null, sort:'new', request:0};
}

function activeFriendList() {
  return sharedList(friendView.tab) ? friendView[friendView.tab] : friendView;
}

function selectFriendTab(key) {
  const view=friendView;
  if (tab!=='fp' || !view || !availableProfileTabs(view.user).some(([k])=>k===key)) return;
  closeFriendItemModal();
  closeFilters();
  if (view.tab===key) {
    if (key==='stats' && statsView && statsView.page!=='home') statGo('home');
    scrollTo({top:0,behavior:'auto'});
    return;
  }
  view.tab=key;
  if (sharedList(key)) loadFriendProfileItems(view.user.id,key==='pending',key==='watching');
  else R();
  scrollTo({top:0,behavior:'auto'});
}


async function openFriendProfile(u) {
  if (!u || !canOpenSocialProfile(u.id)) return;
  parkTrailerHost();
  closeFilters();
  closeFriendItemModal();
  friendView = {
    originScroll:window.scrollY,fromNews:tab==='news' && news ? {...newsState(),scroll:window.scrollY} : null,
    ...friendListState(), user:u, tab:'items', pending:friendListState(), watching:friendListState(), loading:canReadFriendRatings(u.id)
  };
  tab = 'fp';
  R();
  scrollTo({top:0,behavior:'smooth'});
  if (friendView.loading) await loadFriendProfileItems(u.id);
}

// La consulta de la biblioteca personal se reserva a la sincronización.
// Esta función solo obtiene las fichas que el servidor autoriza para la sesión.
async function fetchFriendLibrary(id, current, {pending = false, watching = false, reviewFor = null} = {}) {
  const items = [];
  const cursors = new Set();
  let next = null;
  do {
    if (!current()) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    let page;
    try {
      const params = {p_friend:id, p_after:next};
      if (!pending && !watching) params.p_reviews_only = !!reviewFor;
      page = await sbRest(watching ? '/rest/v1/rpc/kino_friend_watching' : pending ? '/rest/v1/rpc/kino_friend_pending_titles' : '/rest/v1/rpc/kino_friend_ratings', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify(params),
        signal:controller.signal
      });
    } finally {
      clearTimeout(timer);
    }
    if (!current()) return null;
    if (!Array.isArray(page?.items) || (page.next !== null &&
        (typeof page.next !== 'string' || !page.next || !page.items.length || cursors.has(page.next)))) {
      throw new Error('Respuesta incompleta.');
    }
    for (const item of page.items) {
      // Una serie antigua puede traer notas de capítulos en lugar de la media calculada.
      if (!pending && !watching && item?.type==='s' && Array.isArray(item.seasons) &&
          item.seasons.every(s=>Array.isArray(s?.eps) && s.eps.every(ep=>ep && (ep.s==null || Number.isFinite(ep.s))))) {
        if (item.m==null) item.m=statScore(item);
        if (!item.seasonSizes?.length) item.seasonSizes=item.seasons.map(s=>s.eps.length);
      }
      if (!item?.id || typeof item.title !== 'string' || !item.title.trim() || !['m','s'].includes(item.type) ||
          (pending || watching ? item.st !== (watching?'w':'p') || item.score != null || item.m != null || item.rev != null || item.seasons != null
            : !Number.isFinite(item.type === 's' ? item.m : item.score))) {
        throw new Error('Ficha no válida.');
      }
      if (watching) {
        const sizes=item.seasonSizes;
        if (item.type!=='s' || !Array.isArray(sizes) || sizes.length>10000 ||
            !sizes.every(k=>Number.isSafeInteger(k) && k>=0 && k<=100000) ||
            !Number.isSafeInteger(item.ratedCount) || item.ratedCount<0) throw new Error('Serie no válida.');
        const total=sizes.reduce((a,b)=>a+b,0);
        if (total>100000 || item.ratedCount>total) throw new Error('Progreso no válido.');
      }
      if (reviewFor && !isSameTitle(item, reviewFor)) continue;
      if (item.cover && !/^(?:https:\/\/|data:image\/(?:jpeg|png|webp|gif|avif);base64,)/i.test(item.cover)) delete item.cover;
      items.push(item);
    }
    next = page.next;
    cursors.add(next);
  } while (next !== null);
  return items;
}

function friendListError(e, pending, watching) {
  if (watching && missingSocialRpc(e)) return 'La sección «Viendo» aún no está activada en este servidor.';
  if (missingSocialRpc(e)) return pending ? 'Falta activar Pendientes en Supabase con Kino-pendientes-v77.sql.'
    : 'Falta instalar la actualización de valoraciones de Kino en Supabase.';
  if (e.status === 401 || !cloudSession) return 'La sesión ha caducado. Vuelve a iniciar sesión.';
  if (e.status === 403 || e.code === '42501') return 'No tienes acceso a esta lista. Actualiza tus amigos.';
  if (!navigator.onLine) return 'Sin conexión. Vuelve a intentarlo cuando tengas internet.';
  if (watching) return 'No se han podido cargar las series en curso.';
  return pending ? 'No se pudo cargar la lista de pendientes.' : 'No se pudieron cargar las valoraciones de este perfil.';
}

async function loadFriendProfileItems(friendId, pending = false, watching = false) {
  const view = friendView;
  const limited=pending || watching;
  const allowed = () => limited ? getFollowRelation(friendId) === 'accepted' : canReadFriendRatings(friendId);
  if (!view || view.user.id !== friendId || !allowed()) return;
  const list = watching ? view.watching : pending ? view.pending : view;
  const state = social, viewer = curUser?.id;
  const request = ++list.request;
  const current = () => state === social && curUser?.id === viewer && tab === 'fp' &&
    friendView === view && request === list.request && allowed() &&
    (!limited || activeFriendList()===list);
  list.loading = true;
  list.err = '';
  if (limited) {
    closeFriendItemModal();
    list.items = [];
  }
  if (activeFriendList() === list) R();
  try {
    if (!navigator.onLine || !cloudSession) throw new Error();
    const items = await fetchFriendLibrary(friendId,current,{pending,watching});
    if (!current() || !items) return;
    list.items = items;
    if (activeFriendList() === list && currentFriendItem) {
      const fresh = items.find(x => x.id === currentFriendItem.id);
      if (!fresh) closeFriendItemModal();
      else if (fresh.rev !== currentFriendItem.rev || !isSameTitle(fresh,currentFriendItem) ||
        (fresh.type==='m' && (fresh.score!==currentFriendItem.score || fresh.t!==currentFriendItem.t))) openFriendItem(fresh.id);
    }
  } catch (e) {
    if (!current()) return;
    if (activeFriendList() === list) closeFriendItemModal();
    list.items = [];
    list.err = friendListError(e, pending, watching);
  } finally {
    if (current()) {
      list.loading = false;
      if (activeFriendList() === list) R();
    }
  }
}

function friendProfileStatus() {
  const list = activeFriendList();
  if (list.err) return `<div class="em" role="status">${E(list.err)}
    <div style="margin-top:12px"><button type="button" class="sm" onclick="loadSocialData(false,true)">Reintentar</button></div></div>`;
  if (list.loading) return `<p class="em" role="status">Cargando ${isFriendWatching()?'series en curso':friendView.tab === 'pending' ? 'pendientes' : 'valoraciones'}…</p>`;
  return '';
}


function getMyCompareMeta(item,mine=findMyMatch(item)) {
  if (!mine) return { status: 'none', mine: null, myScore: null, label: 'No está en tu lista', shortLabel: '', cls: '' };
  if (mine.st === 'p') return { status: 'p', mine, myScore: null, label: 'En tus Pendientes', shortLabel: 'Pendiente', cls: 'p' };
  if (mine.st === 'w') return { status: 'w', mine, myScore: null, label: 'La estás viendo', shortLabel: 'Viendo', cls: 'w' };
  let ms = statScore(mine);
  if (ms != null) return { status: 'rated', mine, myScore: ms, label: `Tú: ${fm(ms)}`, shortLabel: `Tú: ${fm(ms)}`, cls: 'r' };
  return { status: 'v', mine, myScore: null, label: 'Vista (sin nota)', shortLabel: 'Vista', cls: 'v' };
}

function paintFriendCards(host) {
  stopListWork();
  const status = friendProfileStatus();
  if (status) {host.innerHTML=status;return;}
  const pending = friendView.tab === 'pending';
  const list = activeFriendList();
  let qLow = String(list.q || '').trim().toLowerCase();
  let L = list.items.filter(x =>
    platformMatches(x) && yearMatches(x.year,list.year) &&
    (list.type === 'all' || x.type === list.type) &&
    (!list.genre || mainGenre(x).toLowerCase() === list.genre.toLowerCase()) &&
    (!qLow || shelfText(x).includes(qLow))
  );
  let sKey = list.sort || 'new';
  const sortScores=(sKey==='top'||sKey==='bot')?new Map(L.map(item=>[item,sc(item)])):null;
  L.sort(
    sKey === 'top' ? (a, b) => (sortScores.get(b) ?? -1) - (sortScores.get(a) ?? -1) || (a.ro ?? 1e9) - (b.ro ?? 1e9) || b.t - a.t :
    sKey === 'bot' ? (a, b) => (sortScores.get(a) ?? 99) - (sortScores.get(b) ?? 99) || a.title.localeCompare(b.title, 'es') :
    sKey === 'az'  ? (a, b) => a.title.localeCompare(b.title, 'es') :
    (a, b) => (b.t || 0) - (a.t || 0)
  );

  updateShelfMeta(L.length,list.items.length);
  if (!L.length) {
    if (list.platform && platformScan?.scope===list) {host.innerHTML='<p class="em">Buscando títulos disponibles…</p>';return;}
    const empty = isFriendWatching() ? 'no está viendo ninguna serie.' : pending ? 'no tiene películas ni series pendientes.' : 'todavía no tiene títulos terminados y puntuados en su biblioteca sincronizada.';
    return host.innerHTML=`<p class="em">${list.items.length ? 'No hay títulos con esos filtros.' : `@${E(friendView.user.handle)} ${empty}`}</p>`;
  }

  const lookup=makeLibraryLookup();
  if (isFriendWatching()) return paintRows(host,L,rows=>watchingCards(rows,lookup),'fp-series');
  paintRows(host,L,rows=>rows.map(x => {
    const cmp = getMyCompareMeta(x,lookup(x));
    if (pending) {
      return `<article class="cd fp-pending" data-id="${E(x.id)}">
        <button type="button" class="fp-open" onclick="openFriendItem(this.parentElement.dataset.id)">
          <span class="cv">${cov(x,true)}${x.type === 's' ? '<i class="tg">Serie</i>' : ''}</span>
          <span class="ti">${E(x.title)}</span>
          <span class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</span>
        </button>
        ${marker(x,'addFriendItemToPending(this.parentElement.dataset.id,this)','fp-save','',cmp)}
      </article>`;
    }
    let cmpHtml = cmp.shortLabel ? `<span class="fp-cmp ${cmp.cls}">${E(cmp.shortLabel)}</span>` : '';
    return `<div class="cd" role="button" tabindex="0" data-id="${E(String(x.id))}" onclick="openFriendItem(this.dataset.id)"><div class="cv">${cov(x,true)}<b class="bd">${fm(sc(x))}</b>${x.type == 's' ? '<i class="tg">Serie</i>' : ''}</div><p class="ti">${E(x.title)}</p><p class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</p>${cmpHtml}</div>`;
  }).join(''),'g');
}

function renderFriendGridOnly() {
  let el = document.getElementById('fp-list');
  if (el && shelfKey() && tab==='fp') paintFriendCards(el);
}

function renderFriendStatsHtml(items, u) {
  const status = friendProfileStatus();
  if (status) return status;
  if (!items.length) {
    return `<p class="em">@${E(u.handle)} todavía no tiene valoraciones sincronizadas para calcular sus estadísticas.</p>`;
  }

  return statsShell();
}

// En un perfil visitado solo se muestran destinos de esa persona.
const profileTabs=[['items','Valoradas','l'],['pending','Pendientes','p'],['watching','Viendo','w'],['stats','Estadísticas','t']];
const isFriendWatching=()=>tab==='fp' && friendView?.tab==='watching';
const sharedList=key=>key==='pending' || key==='watching';
function availableProfileTabs(u) {
  if (!u || !canReadFriendRatings(u.id)) return [];
  return profileTabs.filter(([key])=>!sharedList(key) || getFollowRelation(u.id)==='accepted');
}
function renderProfileNav(nav) {
  const view=friendView, user=view.user;
  const tabs=availableProfileTabs(user);
  nav.setAttribute('aria-label','Biblioteca de @'+user.handle);
  const scope=JSON.stringify([user.id,user.handle,tabs.length]);
  if (nav.dataset.profile!==scope) {
    nav.dataset.profile=scope;
    nav.innerHTML=tabs.length?`<div class="k-nav fp-nav" data-size="${tabs.length}">
      ${tabs.map(([key,title,icon])=>`<button type="button" data-view="${key}" aria-label="${title} de @${E(user.handle)}" aria-controls="fp-content" onclick="selectFriendTab(this.dataset.view)"><span aria-hidden="true">${NAV_ICONS[icon]}</span>${title}</button>`).join('')}
    </div>`:'';
  }
  nav.style.display=tabs.length?'':'none';
  nav.querySelectorAll('[data-view]').forEach(button=>{
    const active=button.dataset.view===view.tab;
    button.classList.toggle('on',active);
    if(active) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
}
function renderFriendProfileView() {
  const view=friendView;
  const u=view.user;
  const canRead=canReadFriendRatings(u.id);
  const list=activeFriendList();
  const origin=view.fromNews?'Novedades':'Mi perfil';
  const heading=availableProfileTabs(u).find(([key])=>key===view.tab)?.[1]||'Perfil';
  let content='';
  if (!canRead) {
    const message=getFollowRelation(u.id)==='pending'?'Podrás ver su biblioteca cuando acepte tu solicitud.':
      u.isPrivate?'Solicita seguir a este cinéfilo para ver su biblioteca.':'Sigue a este cinéfilo para ver su biblioteca.';
    content=`<div class="fp-lock"><b>${u.isPrivate?'Cuenta privada':'Cuenta pública'}</b><p>${message}</p></div>`;
  } else if (list.err || list.loading) {
    content=friendProfileStatus();
  } else if (view.tab==='stats') {
    content=renderFriendStatsHtml(list.items,u);
  } else {
    if (list.genre && !list.items.some(x=>mainGenre(x).toLowerCase()===list.genre.toLowerCase())) list.genre='';
    content=`<div id="friend-tools" class="k-tools">${shelfControls(true)}</div><div id="fp-list"></div>`;
  }
  const busy=canRead && list.loading;
  return `<section class="fp-visit" aria-labelledby="fp-name">
    <header class="fp-head">
      <div class="fp-topline">
        <button type="button" class="fp-back" onclick="backFromFriend()" aria-label="Volver a ${origin}">${accountIcons.back}${origin}</button>
        <button type="button" class="fp-refresh ${busy?'spin':''}" onclick="loadSocialData(false,true)" ${busy?'disabled':''} aria-label="Actualizar perfil">${accountIcons.sync}</button>
      </div>
      <div class="fp-person">
        <span class="u-av" aria-hidden="true" style="background:${userGrad(u)}">${userInitial(u)}</span>
        <div class="fp-id"><h1 id="fp-name">${E(u.name)}</h1><p>@${E(u.handle)}</p></div>
        ${renderSocActionBtn(u.id,true)}
      </div>
    </header>
    <div id="fp-content" role="region" aria-label="${heading} de @${E(u.handle)}" aria-busy="${!!busy}">
      ${canRead?`<h2 class="fp-title">${heading}</h2>`:''}
      ${content}
    </div>
  </section>`;
}

function seriesCount(item) {
  const sizes=item.seasonSizes;
  const seasons=sizes.length;
  const total=sizes.reduce((a,b)=>a+b,0);
  const rated=item.ratedCount;
  const line=total ? rated+' de '+total+(total===1?' capítulo puntuado':' capítulos puntuados') : 'Sin datos de capítulos';
  return {total,rated,line,seasons};
}
function friendProgress(x) {
  const {total,rated,line}=seriesCount(x);
  return `<span class="fp-advance">
    ${total?`<span class="fp-track" aria-hidden="true"><span style="width:${100*rated/total}%"></span></span>`:''}
    <span>${line}</span>
  </span>`;
}
function watchingCards(items,lookup) {
  return items.map(x=>{
    const {seasons}=seriesCount(x);
    const meta=[x.year,seasons?seasons+(seasons===1?' temporada':' temporadas'):''].filter(Boolean).join(' · ');
    const cmp=getMyCompareMeta(x,lookup(x)), {status}=cmp;
    const canMark=status==='none' || status==='p';
    const own=status==='w'?'También la estás viendo':status==='p'?'En tus pendientes':status==='none'?'':'Ya la has visto';
    return `<article class="fp-show" data-id="${E(x.id)}">
      <button type="button" class="fp-enter" onclick="openFriendItem(this.parentElement.dataset.id)">
        <span class="cv">${cov(x,true)}</span>
        <span class="fp-facts">
          <b>${E(x.title)}</b>
          ${meta?`<span class="fp-metadata">${E(meta)}</span>`:''}
          ${friendProgress(x)}
          ${own?`<span class="fp-shared">${own}</span>`:''}
        </span>
        ${canMark?'':`<span class="fp-arrow" aria-hidden="true">${knArrow}</span>`}
      </button>
      ${canMark?marker(x,'addFriendItemToPending(this.parentElement.dataset.id,this)','fp-save','',cmp):''}
    </article>`;
  }).join('');
}


function buildMyScoreHtml(item, friendScore, user = friendView?.user) {
  let cmp = getMyCompareMeta(item);
  let diffHtml = '';
  if (cmp.status === 'rated' && friendScore != null) {
    let diff = Math.round((cmp.myScore - friendScore) * 100) / 100;
    if (diff === 0) diffHtml = `<span class="fp-diff eq">Igual</span>`;
    else if (diff > 0) diffHtml = `<span class="fp-diff pos">+${fm(diff)}</span>`;
    else diffHtml = `<span class="fp-diff neg">${fm(diff)}</span>`;
  }
  return `
    <div class="fp-sc-col">
      <small>@${E(user?.handle || 'amigo')}</small>
      <b>${fm(friendScore)}</b>
    </div>
    <div class="fp-sc-col">
      <small>Tú</small>
      ${cmp.status === 'rated' ? `<b>${fm(cmp.myScore)} ${diffHtml}</b>` : `<span class="fp-cmp inline ${cmp.cls || 'none'}">${E(cmp.label)}</span>`}
    </div>
  `;
}

function openFriendItem(itemId) {
  if (!friendView || !canReadFriendRatings(friendView.user.id)) return;
  const pending = friendView.tab === 'pending';
  if (sharedList(friendView.tab) && getFollowRelation(friendView.user.id) !== 'accepted') return;
  let item = activeFriendList().items.find(x => String(x.id) === String(itemId));
  if (!item) return;
  showSharedMovie(item,friendView,pending || isFriendWatching());
}

// Cada capítulo se compara solo con su homólogo de la biblioteca de quien abre la ficha.
function personalEpisodeScore(mine,ep) {
  const raw=mine?.seasons?.[ep.season-1]?.eps?.[ep.number-1]?.s;
  if (typeof raw!=='number' && typeof raw!=='string' || String(raw).trim()==='') return null;
  const score=Number(String(raw).replace(',','.'));
  return Number.isFinite(score) && score>=0 && score<=10 ? score : null;
}

function sharedComparison(item,row,info=false) {
  const {mine,status,myScore}=getMyCompareMeta(item);
  const episode=info?null:row?.episode;
  const other=info?null:episode?episode.score:statScore(item);
  const personal=episode?personalEpisodeScore(mine,episode):myScore;
  const grade=(label,score)=>`<div class="km-score"><span>${label}</span><b>${fm(score)}</b></div>`;
  if (other!=null && personal!=null) {
    return `<div class="km-stack km-pair">${grade('Su nota',other)}${grade('Tu nota',personal)}</div>`;
  }
  const state=status==='p'?'Pendientes':status==='w'?'Viendo':mine?'Vista':'Sin guardar';
  const action=!mine || status==='p' ? marker(item,'addFriendItemToPending(null,this)','','fpi-add-btn') : '';
  const count=item.seasonSizes?.length || item.seasons?.length;
  const top=other!=null ? grade('Su nota',other)
    : count ? `<div class="km-score"><span>${count===1?"Temporada":"Temporadas"}</span><b>${count}</b></div>`
    : '<div class="km-format">Serie</div>';
  return `<div class="km-stack km-single">
    ${top}
    <div class="km-list">
      <div><span>Tu lista</span><strong aria-live="polite">${state}</strong></div>
      ${action}
    </div>
  </div>`;
}
function sharedSocialSheet(item,user,row,info=false) {
  const episode=info?null:row?.episode;
  const genres=genreText(item).split(',').map(g=>g.trim()).filter(Boolean);
  const meta=[item.type==='s'?'Serie':'',item.year,...genres].filter(Boolean).join(' · ');
  const director=String(item.dir||'').trim();
  const cast=String(item.cast||'').trim() || (Array.isArray(item.act)?item.act.map(a=>a?.n).filter(Boolean).join(', '):'');
  const day=kinoDay(row?.time ?? activityTime(item));
  const date=day?kinoNoon(day).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}):'';
  const initial=E(item.title.trim().slice(0,1));
  return `<div class="del-box fp-mod km-sheet" role="dialog" aria-modal="true" aria-labelledby="km-title"${episode?' aria-describedby="km-episode"':''}${info?' data-info="true"':''}>
    <div class="km-user">
      ${info?`<span class="km-tv" aria-hidden="true">${knFilm}</span>`:`<span class="u-av" aria-hidden="true" style="background:${userGrad(user)}">${userInitial(user)}</span>`}
      <div class="km-who"><b>${info?'Ficha de la serie':'@'+E(user.handle)}</b>${date?`<time datetime="${day}">${E(date)}</time>`:row?'<span>Fecha pendiente</span>':''}</div>
      ${kinoShare.button('currentFriendItem')}
      <button type="button" class="km-close" aria-label="Cerrar" onclick="closeFriendItemModal()">${shelfIcon('<path d="M5 5l14 14M19 5L5 19"/>',24)}</button>
    </div>
    <div class="km-hero">
      <div class="km-art" aria-hidden="true"><span>${initial}</span>${item.cover?`<img src="${E(item.cover)}" alt="" onerror="this.remove()">`:''}</div>
      <div id="fpi-my-box">${sharedComparison(item,row,info)}</div>
    </div>
    <h2 id="km-title">${E(item.title)}</h2>
    ${episode?`<p id="km-episode">${E(episodeName(episode))}</p>`:''}
    ${meta?`<p class="km-meta">${E(meta)}</p>`:''}
    ${director||cast?`<div class="km-credits">
      ${director?`<span>Dir. ${E(director)}</span>`:''}
      ${cast?`<button type="button" class="km-cast" aria-controls="km-names" aria-expanded="false" onclick="toggleSharedCast(this)">Reparto ${shelfIcon('<path d="m6 9 6 6 6-6"/>',17)}</button>`:''}
    </div>${cast?`<p id="km-names" hidden>${E(cast)}</p>`:''}`:''}
    <section class="wp-box" aria-label="Dónde ver"></section>
    ${episode || info?'':'<div id="fpi-reviews" class="frv-list"></div>'}
  </div>`;
}
function toggleSharedCast(button) {
  const names=$('#km-names');
  if (!names) return;
  names.hidden=!names.hidden;
  button.setAttribute('aria-expanded',String(!names.hidden));
}
function refreshSharedComparison(item,animate=false) {
  const box=$('#fpi-ov .km-sheet #fpi-my-box');
  if (!box || !currentFriendItem) return false;
  const focus=box.contains(document.activeElement);
  const info=box.closest('.km-sheet').dataset.info==='true';
  box.innerHTML=sharedComparison(currentFriendItem,newsDialog,info);
  const button=box.querySelector('#fpi-add-btn');
  if (animate && item===currentFriendItem) bumpMarker(button);
  if (focus) (button || $('#fpi-ov .km-close'))?.focus({preventScroll:true});
  return true;
}
function focusSharedSheet(ov) {
  ov.returnTo=document.activeElement;
  ov.addEventListener('keydown',e=>{
    if (e.key!=='Tab') return;
    const controls=[...ov.querySelectorAll('button:enabled,a[href],summary')].filter(el=>el.getClientRects().length);
    const start=controls[0],end=controls[controls.length-1];
    if (e.shiftKey && e.target===start || !e.shiftKey && e.target===end) {
      e.preventDefault();
      (e.shiftKey?end:start)?.focus();
    }
  });
  document.documentElement.classList.add('km-lock');
  ov.querySelector('.km-close').focus({preventScroll:true});
}

function showSharedMovie(item,view,pending,row=null) {
  closeFriendItemModal();
  currentFriendItem = item;
  newsDialog = row;


  let ov = document.createElement('div');
  ov.id = 'fpi-ov';
  ov.className = 'del-ov';
  ov.onclick = e => { if (e.target === ov) closeFriendItemModal(); };
  const shared=!!row || (item.type==='m' && !pending && statScore(item)!=null);
  if (shared) {
    ov.classList.add('km-overlay');
    ov.innerHTML=sharedSocialSheet(item,view.user,row,pending);
  } else {
    const fScore=pending?null:statScore(item);
    const addBtnHtml=marker(item,'addFriendItemToPending(null,this)','','fpi-add-btn');
    const metaParts=[item.type==='s'?'Serie':'Película',item.year,genreText(item)].filter(Boolean).join(' · ');
    ov.innerHTML=`
    <div class="del-box fp-mod" role="dialog" aria-modal="true">
      <div class="fpi-top">
        <div class="fpi-cov">${cov(item)}</div>
        <div class="fpi-info">
          <h2>${E(item.title)}</h2>
          <p class="su">${E(metaParts)}</p>
          ${item.dir ? `<p class="su" style="margin-top:6px"><b>Dir.:</b> ${E(item.dir)}</p>` : ''}
          ${item.cast ? `<p class="su" style="margin-top:4px;font-size:12px">${E(item.cast)}</p>` : ''}
        </div>
        ${addBtnHtml}
      </div>
      <section class="wp-box" aria-label="Dónde ver"></section>
      ${isFriendWatching() && item.st==='w'?`<div class="fp-viewing">Progreso de @${E(view.user.handle)}${friendProgress(item)}</div>`:''}
      ${pending ? '' : `<div id="fpi-my-box" class="fp-score-box">${buildMyScoreHtml(item, fScore, view.user)}</div>
      <div id="fpi-reviews" class="frv-list"></div>`}

      <div class="ks-inline">${kinoShare.button('currentFriendItem')}<button type="button" class="btn alt" style="flex:1" onclick="closeFriendItemModal()">Cerrar</button></div>
    </div>
  `;
  }
  document.body.appendChild(ov);
  if (shared) focusSharedSheet(ov);
  showWatch(ov.querySelector('.wp-box'),item);
  if (!pending && !row?.episode) {
    const mine=findMyMatch(item);
    showItemReviews(ov.querySelector('#fpi-reviews'),item,view,!mine || !isFinished(mine));
  }
}

// Mostrar las dos primeras reseñas. Si todavía no has visto el título,
// el texto solo se muestra al tocar su botón o desplegar el conjunto.
function appendReviews(list, reviews, hideText) {
  if (!reviews.length) return;
  const row = (r, hidden) => `
    <article class="frv-item" data-author="${E(r.user.id)}">
      <div class="frv-hd">
        <div class="acc-item-l">
          <i class="u-av" style="background:${userGrad(r.user)}">${userInitial(r.user)}</i>
          <div class="acc-item-tx">
            <b>${E(r.user.name)}</b>
            <small>@${E(r.user.handle)}${r.score != null && !list.closest('.km-sheet') ? ' · ' + fm(r.score) : ''}</small>
          </div>
        </div>
        ${hidden ? '<button type="button" class="soc-btn follow sm" aria-expanded="false" onclick="toggleReview(this)">Ver reseña</button>' : ''}
      </div>
      <p class="frv-tx"${hidden ? ' hidden' : ''}>${E(r.rev)}</p>
    </article>`;
  // Añadir las respuestas por grupos sin cerrar lo que se esté leyendo.
  const more = list.querySelector('.reviews-more');
  if (more) {
    more.insertAdjacentHTML('beforeend', reviews.map(r => row(r, false)).join(''));
    return;
  }
  const available = Math.max(0, 2 - list.childElementCount);
  let html = reviews.slice(0, available).map(r => row(r, hideText)).join('');
  if (reviews.length > available) html += `
    <details class="reviews-more" ontoggle="this.parentElement.classList.toggle('show-all',this.open)">
      <summary><span>Ver más reseñas</span><span>Ver menos reseñas</span></summary>
      ${reviews.slice(available).map(r => row(r, false)).join('')}
    </details>`;
  list.insertAdjacentHTML('beforeend', html);
}

function toggleReview(button) {
  const text = button.closest('.frv-item').querySelector('.frv-tx');
  text.hidden = !text.hidden;
  button.setAttribute('aria-expanded', String(!text.hidden));
  button.textContent = text.hidden ? 'Ver reseña' : 'Ocultar';
  button.classList.toggle('follow', text.hidden);
  button.classList.toggle('muted', !text.hidden);
}

function reviewsByUser(user, matches) {
  const seen = new Set(), rows = [];
  for (const match of matches) {
    const rev = String(match.rev || '').trim();
    if (!rev || seen.has(rev)) continue;
    seen.add(rev);
    rows.push({user, rev, score:sc(match)});
  }
  return rows;
}

function showItemReviews(list, item, view, hideText) {
  const owner = view.user;
  const current = () => list.isConnected && currentFriendItem === item &&
    (tab==='news' ? newsDialog?.user.id===owner.id && getFollowRelation(owner.id)==='accepted'
                  : tab==='fp' && friendView===view && canReadFriendRatings(owner.id));
  if (!current()) return;
  const matches = view.items.filter(x => x !== item && x.rev && isSameTitle(x, item) &&
    (!item.tmdbId || !x.tmdbId || String(x.tmdbId) === String(item.tmdbId)));
  appendReviews(list, reviewsByUser(owner, [item, ...matches]), hideText);
  findFriendReviewsForItem(item, owner.id, current, rows => appendReviews(list, rows, hideText));
}

function closeFriendItemModal() {
  newsDialog = null;
  let ov = document.getElementById('fpi-ov');
  if (ov) ov.remove();
  document.documentElement.classList.remove('km-lock');
  if (ov?.returnTo?.isConnected) ov.returnTo.focus?.({preventScroll:true});
  currentFriendItem = null;
}

async function addFriendItemToPending(pendingId = null,button=null) {
  if (tab==='news') return saveNewsTitle(newsDialog,button);
  const view = friendView;
  if (!curUser || tab !== 'fp' || !view || !canReadFriendRatings(view.user.id)) return;
  const pending = sharedList(view.tab);
  if (pending && getFollowRelation(view.user.id) !== 'accepted') return;
  const list = activeFriendList();
  if (list.loading || list.err || (!pending && pendingId !== null)) return;
  const id = pendingId ?? currentFriendItem?.id;
  const item = list.items.find(x => String(x.id) === String(id));
  const focused=button && button===document.activeElement && pendingId!=null;
  if (!await copyToPending(item,button)) {
    if (item && tab==='fp' && view===friendView && !addingPending) refreshSharedComparison(item);
    return;
  }
  if (tab !== 'fp' || view !== friendView) return;
  updateSharedMarker(item,true);
  if (friendView?.tab === 'stats') R();
  else {
    renderFriendGridOnly();
    if (pending) {
      const updated=[...document.querySelectorAll('.fp-pending,.fp-show')].find(el=>el.dataset.id===String(id))?.querySelector('.k-mark');
      bumpMarker(updated);
      if (focused && !$('#fpi-ov')) updated?.focus({preventScroll:true});
    }
  }
}

// Misma conversión y cola de sincronización desde el perfil, las estadísticas y Novedades.
let addingPending=false;
async function copyToPending(item,button=null) {
  if (addingPending || savingEditor || !curUser || !item || (button && (!button.isConnected || button.disabled))) return false;
  const mine=findMyMatch(item);
  const undoId=button?.dataset.undoId;
  // La acción se decide al crear el botón. Un botón antiguo nunca invierte su acción.
  if (undoId!=null) {
    if (!removablePending(item,mine) || String(mine.id)!==undoId) return false;
  } else if (mine) return false;
  const focused=button && button===document.activeElement;
  addingPending=true;
  if (button) { button.disabled=true;button.setAttribute('aria-busy','true'); }
  try {
    if (undoId!=null) return await commitPendingChange(curUser.id,D,mine,true);
    return await storePendingTitle(item);
  } finally {
    addingPending=false;
    if (button) {
      button.disabled=false;
      button.removeAttribute('aria-busy');
      if(focused && button.isConnected && document.activeElement===document.body) button.focus({preventScroll:true});
    }
  }
}
async function commitPendingChange(viewer,library,entry,remove) {
  if (viewer!==curUser?.id || library!==D || (cloudSession && cloudSession.user?.id!==viewer)) return false;
  const next=remove?library.filter(x=>x!==entry):library.concat(entry);
  const remote=CLOUD_ENABLED && cloudSession?.access_token && cloudSession.user?.id===viewer;
  if (remote) {
    try {
      await updateSyncQueue(viewer,q=>markCloudChange(q,viewer,String(entry.id),remove,remove?entry:null),next);
    } catch {toast(remove?'No se pudo quitar de Pendientes':'No se pudo guardar');return false}
  } else if (!await save(next)) return false;
  if (viewer!==curUser?.id || library!==D) return false;
  D=next;
  if (remote) flushCloudQueue().then(ok=>{
    if (viewer===curUser?.id && (ok===false || syncState==='offline')) toast('Cambio guardado en este dispositivo. Falta sincronizar.');
  });
  return true;
}

async function storePendingTitle(item,watch=false) {
  if (!item || findMyMatch(item)) return false;
  const viewer = curUser.id, library = D;
  let localId = Date.now();
  while (D.some(x => String(x.id) === String(localId))) localId++;
  let newItem = {
    id: localId,
    type: item.type === 's' ? 's' : 'm',
    title: String(item.title || '').trim(),
    dir: String(item.dir || ''),
    year: String(item.year || ''),
    genre: genreText(item),
    cast: String(item.cast || ''),
    act: AC(item),
    rev: '',
    score: null,
    m: null,
    seasons: item.type === 's'
      ? (Array.isArray(item.seasonSizes) && item.seasonSizes.length
          ? item.seasonSizes.map(length => ({ m:null, eps:Array.from({length}, () => ({s:null})) }))
          : [])
      : [],
    cover: String(item.cover || ''),
    trailer: String(item.trailer || ''),
    trailers: Array.isArray(item.trailers) ? [...item.trailers] : [],
    tmdbId: item.tmdbId,
    trOriginalTitle: item.trOriginalTitle,
    trBackdrop: item.trBackdrop,
    trWikiId: item.trWikiId,
    trStoreLinks: item.trStoreLinks,
    vimeoTrailers: Array.isArray(item.vimeoTrailers) ? [...item.vimeoTrailers] : [],
    mp4Trailer: String(item.mp4Trailer || ''),
    mp4Trailers: Array.isArray(item.mp4Trailers) ? [...item.mp4Trailers] : [],
    st: watch && item.type==='s' ? 'w' : 'p',
    t: Date.now()
  };
  if (!newItem.act.length) delete newItem.act;
  return commitPendingChange(viewer,library,newItem,false);
}

async function findFriendReviewsForItem(item, skipId = null, isActive = () => true, onBatch = null) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || !navigator.onLine || !item?.title) return [];
  const state = social;
  const viewer = curUser.id;
  const current = () => state === social && curUser?.id === viewer && !!cloudSession && isActive();
  if (!social.loaded && !social.loading) await loadSocialData(true);
  if (!current()) return [];
  const ids = getAcceptedFollowingIds().filter(id => id !== skipId);
  const found = [];
  // Solo títulos con reseña. El orden depende del seguimiento, no de la velocidad de cada respuesta.
  for (let i = 0; i < ids.length; i += 4) {
    if (!current()) return [];
    const batch = await Promise.all(ids.slice(i,i+4).map(async uid => {
      const allowed = () => current() && getFollowRelation(uid) === 'accepted';
      try {
        const matches = await fetchFriendLibrary(uid, allowed, {reviewFor:item});
        const user = socialUsersById[uid] || {id:uid,name:'Amigo',handle:'amigo',colorIdx:0};
        if (matches && allowed()) return reviewsByUser(user, matches);
      } catch {
        // Si un perfil deja de estar disponible, continuar con los demás.
      }
      return [];
    }));
    if (!current()) return [];
    const rows = batch.flat().filter(r => getFollowRelation(r.user.id) === 'accepted');
    onBatch?.(rows);
    found.push(...rows);
  }
  return current() ? found.filter(r => getFollowRelation(r.user.id) === 'accepted') : [];
}


async function checkFriendReviewsAfterSave(savedItem) {
  try {
    let reviews = await findFriendReviewsForItem(savedItem);
    if (!reviews.length) return;
    if (!curUser || ed) return;
    if (
      document.getElementById('del-ov') ||
      document.getElementById('bk-ov') ||
      document.getElementById('fpi-ov') ||
      document.getElementById('soc-ov')
    ) return;
    openFriendReviewsModal(savedItem, reviews);
  } catch (e) {}
}

function openFriendReviewsModal(item, reviews) {
  closeFriendReviewsModal();
  pendingFriendReviews = reviews;
  let many = reviews.length > 1;
  let ov = document.createElement('div');
  ov.id = 'frv-ov';
  ov.className = 'del-ov';
  ov.onclick = e => { if (e.target === ov) closeFriendReviewsModal(); };
  ov.innerHTML = `
    <div class="del-box bk-box frv-mod" role="dialog" aria-modal="true" aria-labelledby="frv-ti">
      <h2 id="frv-ti" class="bk-ti">${many ? `Reseñas de amigos (${reviews.length})` : 'Reseña de un amigo'}</h2>
      <p class="su" style="margin:6px 0 12px;line-height:1.45">
        ${many
          ? `Hay ${reviews.length} reseñas de cinéfilos a los que sigues sobre <b>«${E(item.title)}»</b>.`
          : `<b>@${E(reviews[0].user.handle)}</b> ha puntuado y escrito una reseña sobre <b>«${E(item.title)}»</b>.`}
      </p>
      <div class="frv-list"></div>
      <div class="del-sep"></div>
      <button type="button" class="btn alt" style="width:100%" onclick="closeFriendReviewsModal()">Cerrar</button>
    </div>
  `;
  appendReviews(ov.querySelector('.frv-list'), reviews, true);
  document.body.appendChild(ov);
}

function closeFriendReviewsModal() {
  let ov = document.getElementById('frv-ov');
  if (ov) ov.remove();
  pendingFriendReviews = [];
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

const EA = s => s.eps.length && s.eps.every(e => e.s != null) ? av(s.eps.map(e => e.s)) : null;
const SS = s => s.m ?? EA(s);
const SA = x => {
  let z = x.seasons;
  if (!z.length) return null;
  if (z.length == 1) return EA(z[0]);
  let v = z.map(SS);
  return v.every(a => a != null) ? av(v) : null;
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
const cov = (x,thumbnail=false) => x.cover
  ? thumbnail ? `<img loading="lazy" decoding="async" ${shelfPoster(x.cover)} alt="">` : `<img src="${E(x.cover)}" alt="">`
  : `<div class="ph" style="background:linear-gradient(145deg,hsl(240,3%,${30 + x.id * 37 % 18}%),hsl(240,4%,${14 + x.id * 37 % 10}%))"><span>${E(x.title.slice(0, 1))}</span></div>`;

const mainGenre = x => genreText(x).split(',')[0].trim();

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
}
function keepDirectReference(item,source) {
  const urls=trailerUrls(source).filter(u=>!failedRecently(item,u) && supportedMedia(u));
  if (!urls.length || !catalogKey(item))return;
  const key=trailerKey(item);
  const links=Object.fromEntries(urls.filter(u=>appleStorePage(source.trStoreLinks?.[u])).map(u=>[u,source.trStoreLinks[u]]));
  const copy={mp4Trailers:urls,trStoreLinks:links,tmdbId:item.tmdbId,
    _trv:TR_VER,_trSources:74,_trChecked:Date.now()};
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
  updateTrailerCredit();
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
  if (run.state.failed.size && !directTrailers(ed).length) run.state.allowInline=true;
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
    updateTrailerCredit();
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
  // No se solicita código de terceros ni se monta un iframe al desplazarse.
  if (!touch && trailerMode()==='auto') {
    const candidate=inlineChoices(item)[0];
    if (candidate && !candidate.clip) {
      const href=candidate.site==='YouTube'?'https://www.youtube-nocookie.com':'https://player.vimeo.com';
      if (!document.head.querySelector('link[rel="preconnect"][href="'+href+'"]')) {
        const link=document.createElement('link');
        link.rel='preconnect';link.href=href;document.head.append(link);
      }
    }
  }
  if (warm.pending)return;
  warm.pending=true;
  warmReferences([item],curUser.id).then(prepare);
  if (item.type!=='m')return;
  // Si el dedo sigue sobre la tarjeta, consultar solo sus IDs. El trabajo
  // en primer plano reutiliza la misma promesa aunque se abra antes la ficha.
  readMovieIndex().then(async()=>{
    if (warm!==warmTrailer || !allowWarmup() || warm.vid || !movieStoreIds(item).length)return;
    await lookupMovieRows([item],'es',true);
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

function ISTY() {
  if (!$('#tgst')) {
    ['https://itunes.apple.com', 'https://video-ssl.itunes.apple.com', 'https://kino.b25f5j6svy.workers.dev', 'https://www.wikidata.org'].forEach(href => {
      let lk = document.createElement('link');
      lk.rel = 'preconnect';
      lk.href = href;
      document.head.appendChild(lk);
    });
    let st = document.createElement('style');
    st.id = 'tgst';
    st.textContent = `
      /* v79. Estructura común a la biblioteca propia y la de otros perfiles. */
      body{padding-left:max(14px,env(safe-area-inset-left,0px));padding-right:max(14px,env(safe-area-inset-right,0px));padding-bottom:calc(88px + env(safe-area-inset-bottom,0px))}
      #h,#v{max-width:1240px;margin-inline:auto}
      #h-top{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:62px;margin:0 0 8px}
      #lg{margin:0 0 0 -12px;padding:0;border:0;background:none;display:flex;align-items:center}
      #lg img{height:60px;width:auto}
      #h-top #u-pill{max-width:52%;height:38px}
      #u-pill .u-av{width:26px;height:26px}
      .k-tools{width:100%;min-width:0}
      .k-searchline{display:flex;align-items:center;gap:10px;margin-bottom:12px}
      .k-query{position:relative;display:flex;flex:1;align-items:center;min-width:0}
      .k-query svg{position:absolute;left:12px;color:var(--m);pointer-events:none}
      .k-query input,#h #s{min-width:0;min-height:44px;margin:0;padding:9px 10px 9px 39px;font-size:16px;font-weight:400;border-radius:12px;appearance:none;-webkit-appearance:none}
      .k-query input::placeholder{color:var(--m);opacity:1;font-size:clamp(13px,3.8vw,16px)}
      .k-filter-trigger{display:grid;place-items:center;position:relative;flex:none;width:46px;height:44px;border:1px solid var(--l);border-radius:12px;background:var(--c);color:var(--t);padding:0;cursor:pointer}
      .k-filter-trigger[data-active]{background:var(--a);color:var(--on);border-color:transparent}
      .k-filter-trigger:active,#nv button:active{opacity:.72}
      .k-tools,.k-filter-trigger,#nv button,#k-filters button{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
      .k-tools [hidden]{display:none!important}
/* Explorar. Una sola barra, sin filtro mixto. */
html.kx-open,html.kx-open body{overflow:hidden}
#kx[open]{display:flex;flex-direction:column}
#kx{--pad:17px;border:none;color:var(--t);background:var(--bg);position:fixed;inset:0;width:100%;height:100%;height:100dvh;max-height:100dvh;max-width:none;box-sizing:border-box;padding:max(12px,env(safe-area-inset-top)) 0 0;margin:auto;overflow:hidden;text-align:left;overscroll-behavior:contain}
#kx::backdrop{background:#000a;backdrop-filter:blur(5px)}
#kx :is(h2,h3,p){margin:0;line-height:1.2}
#kx [hidden]{display:none!important}
#kx button{appearance:none;cursor:pointer;touch-action:manipulation}
#kx button:not(.h800t-btn),#kx-back{color:inherit;background:transparent;padding:0;border:0;font:inherit}
#kx button:focus-visible,#kx-back:focus-visible{outline:2px solid currentColor;outline-offset:3px}
#kx :is(.kx-top,.kx-heading,.kx-search,.kx-tools){display:flex;align-items:center;gap:12px}
#kx .kx-top{justify-content:space-between;padding:0 var(--pad) 14px}
#kx h2{font-size:30px;font-weight:780;letter-spacing:-.046em}
#kx .kx-close{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--l)}
#kx .kx-tools{flex-direction:column;padding:0 var(--pad) 4px;align-items:stretch}
#kx .kx-search{background:var(--c);color:var(--m);margin:0;border:1px solid var(--l);border-radius:14px;padding:0 12px;gap:9px}
#kx .kx-search:focus-within{border-color:var(--m)}
#kx .kx-search input{appearance:auto;-webkit-appearance:auto;min-width:0;width:100%;height:46px;color:var(--t);font:inherit;font-size:16px;border:0;outline:none;padding:0;background:transparent;box-shadow:none;margin:0}
#kx .kx-search input::placeholder{color:var(--m)}
#kx .kx-search svg,#kx .kx-close svg{width:21px;height:21px;flex-shrink:0}
#kx .kx-types .h800t-btn{min-height:39px;font-size:15px}
#kx .kx-scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:0 var(--pad) calc(20px + env(safe-area-inset-bottom,0px))}
#kx .kx-heading,#kx .kx-main>h3,#kx .kx-friends>h3{margin:22px 0 13px}
#kx .kx-heading{gap:9px;flex-wrap:wrap}
#kx h3{font-size:21px;letter-spacing:-.036em;font-weight:710}
#kx .kx-heading span,#kx .kx-by,#kx small{font-size:13px;font-weight:450;color:var(--m)}
#kx .kx-heading button,#kx .kx-msg button{color:var(--t);font-size:14px;font-weight:600;margin:-9px 0 -9px auto;padding:10px 0}
#kx .kx-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:16px 11px}
#kx .kx-card{display:flex;flex-direction:column;align-items:stretch;gap:7px;min-width:0;text-align:center;border-radius:11px;width:100%}
#kx .kx-card:active{opacity:.7}
#kx .kx-art,#kx .kx-loading{width:100%;border-radius:11px;aspect-ratio:2/3;background:var(--c);box-shadow:inset 0 0 0 1px var(--l);display:grid;place-items:center;position:relative;overflow:hidden;color:var(--m);isolation:isolate}
#kx .kx-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:var(--c)}
#kx .kx-art svg{width:25%;height:auto;opacity:.65}
#kx .kx-badge{font-size:11px;line-height:1.2;font-weight:650;padding:4px 7px;border-radius:20px;position:absolute;right:5px;bottom:5px;color:#151518;background:#fffffff2;box-shadow:0 2px 6px #0005}
#kx .kx-text{min-width:0;display:block}
#kx .kx-card b,#kx .kx-extra{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-overflow:ellipsis;overflow-wrap:anywhere;letter-spacing:-.018em;font-size:14px;line-height:1.23;font-weight:600}
#kx .kx-extra{font-size:13px;font-weight:400;color:var(--m);margin-top:5px}
#kx .kx-results .kx-card{flex-direction:row;gap:13px;align-items:center;padding:11px 0;border-radius:0;text-align:left;border-bottom:1px solid var(--l)}
#kx .kx-results .kx-art{width:48px;flex:none;border-radius:8px}
#kx .kx-results b{font-size:17px;-webkit-line-clamp:3}
#kx .kx-results small{display:block;margin-top:5px;font-size:14px}
#kx .kx-results .kx-badge{position:static;background:var(--l);margin-left:auto;color:var(--t);box-shadow:none;font-size:13px}
#kx .kx-notice,#kx .kx-msg{color:var(--m);font-size:15px;line-height:1.45;text-align:center;padding:16px 0}
#kx .kx-msg{padding:25px 6px}
#kx .kx-msg button{display:block;margin:4px auto;padding:8px 18px}
#kx .kx-notice{margin:10px var(--pad) 0;color:var(--t);padding:9px 12px;background:var(--c);border-radius:12px}
#kx .kx-by{text-align:center;margin:26px 0 8px;line-height:1.45}
#kx[aria-busy=true] .kx-card{cursor:progress;opacity:.65}
#kx-back{display:flex;align-items:center;gap:4px;font-size:15px;min-height:38px;cursor:pointer;margin:-4px 0 10px}
#kx-back svg{width:17px;height:17px}
#m .kx-auto{margin:16px 0 18px;font-size:15px;line-height:1.45;overflow-wrap:anywhere}
#m .kx-auto div{display:grid;grid-template-columns:minmax(76px,20%) 1fr;gap:9px;margin:6px 0}
#m .kx-auto dt{color:var(--m)}
#m .kx-auto dd{margin:0}
#m .feature-head .ttl[readonly]{outline:0;box-shadow:none;cursor:default}
@media(min-width:660px){
  #kx{--pad:24px;width:min(94vw,930px);height:min(88dvh,825px);max-height:94vh;box-shadow:0 25px 65px #0005,0 0 0 1px #8884;border-radius:25px;padding-top:20px}
  #kx .kx-tools{flex-direction:row;align-items:center}
  #kx .kx-search{flex:1;min-width:0}
  #kx .kx-types{width:36%;max-width:324px}
  #kx .kx-grid{grid-template-columns:repeat(6,minmax(0,1fr));gap:18px 14px}
  #kx .kx-grid .kx-card{text-align:left}
  #kx .kx-card b{font-size:15px}
  #kx .kx-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 24px}
}
@media(max-width:370px){#kx{--pad:12px}#kx .kx-grid{column-gap:9px}#kx .kx-card b{font-size:13px}#kx h3{font-size:19px}#kx .kx-heading{gap:6px}#kx .kx-heading span{font-size:12px}}
@media(max-height:500px){#kx .kx-top{padding-bottom:6px}#kx h2{font-size:24px}#kx .kx-types .h800t-btn{min-height:32px}#kx .kx-tools{gap:6px}}
#kx .kx-top h2{flex:1}
#kx button[data-do=back]{display:grid;place-items:center;min-height:44px;min-width:40px;margin-left:-9px}
#kx .kx-hit{min-width:0;display:flex;align-items:center;border-bottom:1px solid var(--l);gap:4px}
#kx .kx-hit .kx-card{border:0}
#kx button.kx-mark{display:grid;place-items:center;min-width:44px;min-height:46px;border-radius:12px}
#kx button.kx-mark:active{background:var(--l)}
/* Edición de la ficha. El reproductor permanece en su sitio. */
#ke-panel{position:fixed;inset:auto 0 0;margin:0 auto;width:min(100%,440px);max-width:100%;max-height:94vh;max-height:94dvh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:16px clamp(14px,4.6vw,22px) calc(23px + env(safe-area-inset-bottom,0px));border-radius:26px 26px 0 0;background:var(--c);color:var(--t);border:1px solid var(--l);box-shadow:0 -16px 70px #0002}
#ke-panel::backdrop{background:rgba(0,0,0,.54)}
#ke-panel form{margin:0}
#ke-panel header{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px}
#ke-panel h2{font-size:16px;margin:0;font-weight:650;letter-spacing:-.03em}
#ke-panel button,#m #ke-extra button,#m .ke-shortcut{font:inherit;letter-spacing:-.018em;border:0;cursor:pointer;padding:0;min-height:44px;background:transparent;color:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#ke-panel button:active,#m #ke-extra button:active,#m .ke-shortcut:active{opacity:.68}
#ke-panel button:disabled{opacity:.34;cursor:default}
#ke-panel[aria-busy=true]{pointer-events:none;opacity:.76}
#ke-panel header button{font-size:15px;justify-self:start;color:var(--b)}
#ke-panel header .ke-save{justify-self:end;padding:0 15px;border-radius:22px;min-height:40px;font-weight:640;font-size:14px;background:var(--a);color:var(--on)}
#ke-panel .ke-score{position:relative;display:grid;place-items:center;margin:20px auto 23px}
#ke-panel #ke-score{width:min(5ch,72%);height:86px;padding:0 3px;text-align:center;border:none;border-radius:16px;background:none;color:var(--t);font:inherit;font-size:clamp(52px,15vw,68px);font-weight:680;line-height:1.04;letter-spacing:-.055em;font-variant-numeric:tabular-nums;appearance:none;box-shadow:none}
#ke-panel #ke-score.ke-empty{width:148px;height:76px;margin:5px auto;border:1.5px dashed var(--m);font-size:24px;letter-spacing:-.03em}
#ke-panel #ke-score::placeholder{color:var(--t);opacity:1}
#ke-panel #ke-score.ke-empty::placeholder{color:var(--b)}
#ke-panel #ke-score:focus{outline:none;background:var(--bg);border-color:var(--m)}
#ke-panel .ke-clear{position:absolute;right:1%;width:44px;height:44px;display:grid;place-items:center;color:var(--b)}
#ke-panel .ke-clear[hidden]{display:none}
#ke-panel .ke-clear svg{background:var(--l);border-radius:50%;width:26px;height:26px;padding:6px}
#ke-panel .ke-states{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-radius:30px;background:var(--bg);border:1px solid var(--l);padding:4px}
#ke-panel .ke-states button{font-size:clamp(12.5px,3.54vw,15px);border-radius:24px;font-weight:550;color:var(--b)}
#ke-panel .ke-states button[aria-pressed=true]{color:var(--on);background:var(--a);box-shadow:0 1px 6px #0001;font-weight:650}
#ke-panel [role=status]{margin:14px 0 0;color:var(--b);font-size:14px;line-height:1.34;text-align:center;text-wrap:pretty;overflow-wrap:anywhere}
#ke-panel [role=status]:empty{display:none}
#ke-panel textarea{font:inherit;font-size:16px;display:block;margin:16px 0 0;width:100%;padding:14px;border:1px solid var(--l);border-radius:16px;background:var(--bg);color:var(--t)}
:root{--ke-red:#b7202b}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--ke-red:#ff7378}}
:root[data-theme=dark]{--ke-red:#ff7378}
/* La galería se usa en la ficha, incluso sin abrir el antiguo editor de títulos. */
#poster-picker{
  position:fixed;inset:0;margin:auto;box-sizing:border-box;padding:0;
  width:min(670px,calc(100vw - 24px));max-width:calc(100% - 24px);
  max-height:85vh;max-height:85dvh;overflow:hidden;
  color:var(--t);background:var(--bg);border:1px solid var(--l);border-radius:22px;
  box-shadow:0 12px 64px #0005
}
#poster-picker[open]{display:flex;flex-direction:column}
#poster-picker::backdrop{background:rgba(0,0,0,.62)}
#poster-picker header{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid var(--l)}
#poster-picker header div{min-width:0}
#poster-picker #poster-title{font:inherit;font-size:21px;font-weight:720;letter-spacing:-.04em;margin:0}
#poster-picker header p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:2px 0 0;font-size:14px;color:var(--b)}
#poster-picker button{font:inherit;cursor:pointer;touch-action:manipulation;appearance:none;-webkit-tap-highlight-color:transparent}
#poster-picker button:focus-visible{outline:2px solid var(--t);outline-offset:3px}
#poster-picker .x{flex:none;width:40px;height:40px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:var(--l);color:var(--t)}
#poster-picker .poster-list{box-sizing:border-box;min-height:0;min-width:0;width:100%;padding:16px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
#poster-picker .poster-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;width:100%;align-items:start}
#poster-picker .poster-choice{display:block;position:relative;box-sizing:border-box;width:100%;height:auto;min-width:0;min-height:0;aspect-ratio:2/3;margin:0;padding:0;border:0;border-radius:12px;overflow:hidden;background:var(--l)}
#poster-picker .poster-choice img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
#poster-picker .poster-choice[aria-pressed=true]{box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--t)}
#poster-picker .poster-choice[aria-pressed=true]::after{content:"✓";position:absolute;top:7px;right:7px;display:grid;place-items:center;width:23px;height:23px;border-radius:50%;font-size:14px;font-weight:750;color:#111;background:#fff;box-shadow:0 1px 5px #0005}
#poster-picker .poster-choice:active{opacity:.75}
#poster-picker .poster-status{font-size:15px;text-align:center;margin:15px 0;color:var(--b);line-height:1.45}
#poster-picker .poster-status:empty,#poster-picker [hidden]{display:none}
#poster-picker :is(.poster-retry,.poster-more){width:100%;border:0;border-radius:12px;background:var(--l);color:var(--t);font-weight:600;min-height:44px;font-size:14px}
#poster-picker .poster-more{margin-top:16px}
@media(max-width:579px){
  #poster-picker .poster-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
  #poster-picker .poster-list{padding:13px}
  #poster-picker .poster-choice{border-radius:9px}
  #poster-picker header{padding:13px 14px}
  #poster-picker #poster-title{font-size:19px}
}
#ke-panel .ke-confirm{text-align:center;padding:8px 0 0}
#ke-panel .ke-confirm h2{font-size:20px;line-height:1.25;text-wrap:balance;overflow-wrap:anywhere}
#ke-panel #ke-warning{margin:8px auto 20px;max-width:34ch;font-size:15px;line-height:1.45;color:var(--b);text-wrap:pretty}
#ke-panel .ke-confirm>div{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#ke-panel .ke-confirm button{font-weight:600;background:var(--l);border-radius:24px}
#ke-panel .ke-confirm [data-remove]{background:#bc242e;color:#fff}
#m #ke-extra .kd-review{padding:9px 0}
#m #ke-extra .ke-review-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;column-gap:12px}
#m #ke-extra .kd-review p{margin:3px 0 10px}
#m #ke-extra button{display:inline-flex;align-items:center;justify-content:center;gap:7px;line-height:1.2;font-size:15px;font-weight:540}
#m #ke-review{color:var(--b)}
#m #ke-extra .ke-end{display:flex;justify-content:center;border-top:1px solid var(--l);padding:22px 0 3px}
#m #ke-extra #ke-delete{color:var(--ke-red);border-radius:24px;background:rgba(222,48,59,.095);padding:0 22px;font-weight:600}
#m #ke-delete svg{width:17px;height:17px}
#m #kd-poster[aria-expanded]{cursor:pointer}
#m #kd-poster-menu{grid-column:1/-1;grid-row:2;justify-self:start;margin-top:9px;width:fit-content;max-width:100%;overflow:hidden;border:1px solid var(--l);border-radius:14px;background:var(--c)}
#m #kd-poster-menu[hidden]{display:none}
#m #kd-poster-menu button{display:flex;align-items:center;width:100%;min-height:44px;gap:10px;padding:2px 15px 2px 13px;border:0;border-radius:0;background:transparent;color:var(--t);font:inherit;font-size:14px;font-weight:530;letter-spacing:-.015em;cursor:pointer}
#m #kd-poster-menu button+button{border-top:1px solid var(--l)}
#m #kd-poster-menu button svg{flex:none;color:var(--b)}
#m #kd-poster-menu button:active,#m #kd-poster-menu button:focus-visible{background:var(--l);outline-offset:-3px}
@media(hover:hover){#m #kd-poster-menu button:hover{background:var(--l)}}
@media(prefers-reduced-motion:no-preference){
  #m #kd-poster-menu:not([hidden]){animation:kd-unfold .14s ease-out;transform-origin:top left}
  @keyframes kd-unfold{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
}
#m #kd-poster.ke-no-cover{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-size:13px;border:1px dashed var(--m);color:var(--b)}
@media(hover:hover){
  #m #ke-review:hover{color:var(--t)}
  #m #ke-extra #ke-delete:hover{background:rgba(222,48,59,.15)}
}
#m .ke-shortcut{display:inline-flex;align-items:center;justify-content:center;gap:5px;font-weight:590;font-size:clamp(12px,3.5vw,15px);line-height:1.1;border-radius:23px;background:var(--a);color:var(--on);padding:0 12px}
#m .ke-shortcut svg{flex-shrink:0}
@media(min-width:660px){#ke-panel{inset:0;margin:auto;border-radius:26px;padding-bottom:24px}}
@media(max-height:500px){#ke-panel{padding-block:10px}#ke-panel .ke-score{margin:7px auto}}

      /* Selector deslizante. El halo blanco se mantiene fuera del indicador. */
      .h800t-bar {
        --h800t-pad:3px;
        --h800t-ease:cubic-bezier(.22,1,.36,1);
        position:relative;isolation:isolate;box-sizing:border-box;
        display:flex;align-items:stretch;width:100%;min-width:0;gap:0;
        padding:var(--h800t-pad);border-radius:999px;
        background:#121214;border:0;box-shadow:inset 0 0 0 1px #ffffff18;overflow:hidden;
        user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;
        touch-action:pan-y pinch-zoom;
      }
      #ch.h800t-bar,.acc-tabs.h800t-bar,.sh .media-type.h800t-bar{display:flex;align-items:stretch;gap:0}
      .h800t-indicator {
        position:absolute;top:var(--h800t-pad);bottom:var(--h800t-pad);left:0;z-index:1;
        border-radius:999px;background:#fff;
        box-shadow:0 0 6px rgba(255,255,255,.52),0 0 15px rgba(255,255,255,.29),0 0 28px rgba(255,255,255,.14);
        transform:translate3d(0,0,0);
        transition:transform 360ms var(--h800t-ease),width 360ms var(--h800t-ease);
        will-change:transform,width;pointer-events:none;
      }
      .h800t-indicator.is-dragging,.h800t-indicator.is-instant{transition:none}
      .h800t-bar .h800t-btn{
        position:relative;z-index:2;box-sizing:border-box;flex:1 1 0;min-width:0;
        display:inline-flex;align-items:center;justify-content:center;min-height:44px;
        padding:0;border:0;border-radius:999px;background:transparent;color:rgba(255,255,255,.66);
        font:inherit;font-weight:600;font-size:clamp(14px,3.95vw,16px);
        line-height:1.2;letter-spacing:-.02em;white-space:nowrap;cursor:pointer;transition:color 220ms ease;
        touch-action:pan-y pinch-zoom;
      }
      .h800t-bar .h800t-btn.is-active{color:#111113}
      .h800t-bar .h800t-btn span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .h800t-bar .h800t-btn:disabled:not(.is-active){opacity:.45;cursor:default}
      .h800t-bar .h800t-btn:focus-visible,#ks .h800t-bar .h800t-btn:focus-visible{outline:2px solid currentColor;outline-offset:-4px}
      .h800t-bar:has(.is-dragging) .h800t-btn{transition:none;cursor:grabbing}

      #soc-tabs.h800t-bar .h800t-btn{font-size:clamp(13px,3.7vw,15px)}
      .auth-tabs.h800t-bar,.sh .media-type.h800t-bar{padding:0;gap:8px}
      .auth-tabs.h800t-bar .h800t-btn,.media-type.h800t-bar .h800t-btn{font-size:14px;letter-spacing:normal}
      .auth-tabs.h800t-bar .h800t-btn{min-height:0;line-height:1.4;padding:9px 0}
      @media(hover:hover){
        .h800t-bar .h800t-btn:not(.is-active):enabled:hover{color:rgba(255,255,255,.92)}
      }
      @media(prefers-reduced-motion:reduce){
        .h800t-indicator,.h800t-bar .h800t-btn{transition:none}
      }
      .k-meta{display:flex;align-items:center;justify-content:space-between;min-height:44px;gap:8px;color:var(--m);font-size:14px}
      .k-count{min-width:0;overflow-wrap:anywhere}
      .k-order{display:flex;align-items:center;gap:9px;min-height:44px;position:relative;cursor:pointer;color:var(--b);padding:0 4px 0 6px;white-space:nowrap}
      .k-order:after{content:"";width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg)}
      .k-order:focus-within{outline:2px solid var(--a);outline-offset:-2px;border-radius:8px}
      .k-order select{cursor:pointer;position:absolute;inset:0;opacity:0;height:100%;font-size:16px;padding:0;border:0}
      .k-active:not(:empty){display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
      .k-active button,.k-availability button{display:inline-flex;align-items:center;gap:8px;cursor:pointer;font:inherit;font-size:13px;border:1px solid var(--l);border-radius:9px;padding:5px 10px;min-height:34px;background:var(--c);color:var(--t);max-width:100%;overflow-wrap:anywhere}
      .k-active button span{font-size:17px}
      .k-availability:not(:empty){font-size:12px;color:var(--m);margin:7px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
      #k-filters{width:min(440px,calc(100% - 32px));max-width:none;max-height:90vh;max-height:90dvh;overflow-y:auto;overscroll-behavior:contain;color:var(--t);background:var(--bg);border:1px solid var(--l);border-radius:20px;padding:0}
      #k-filters:not([open]){display:none}
      #k-filters::backdrop{background:rgba(0,0,0,.58)}
      #k-filters.k-legacy[open]{position:fixed;inset:0;z-index:140;box-shadow:0 0 0 150vmax #0009}
      html.k-lock{overflow:hidden}
      #k-filter-form{padding:14px 20px 20px}
      #k-filters .k-panel-title{display:flex;align-items:center;justify-content:space-between;gap:8px}
      #k-filters h2{margin:0;font-size:21px;letter-spacing:-.03em}
      #k-filters button{border:0;background:none;color:var(--t);font:inherit;min-height:44px;cursor:pointer}
      #k-filters .k-close{width:44px;font-size:26px;line-height:1;margin-right:-10px}
      #k-filters label{display:block;color:var(--b);font-size:14px;margin:12px 0 0}
      #k-filters select{display:block;margin-top:5px;padding:9px 12px;min-height:46px;font-size:16px}
      #k-filters [hidden]{display:none!important}
      #k-filters #k-year{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin-top:5px;padding:9px 12px;min-height:46px;font-size:16px;border:1px solid var(--l);border-radius:12px;background:var(--c);color:var(--t);text-align:left}
      #k-year-picker{padding:0 20px 20px;font-variant-numeric:tabular-nums}
      #k-year-picker .ky-top{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding-top:10px;background:var(--bg);z-index:1}
      #k-filters .ky-back{display:flex;align-items:center;gap:4px;padding:0 6px 0 0;margin-left:-4px;font-size:15px;color:var(--b)}
      #k-filters #ky-title{margin:4px 0 14px;outline:none}
      #k-year-picker .ky-row{display:flex;align-items:center;gap:8px;width:100%;min-height:46px;padding:9px 13px;font-size:16px;font-weight:550;text-align:left;background:var(--c);border-radius:11px}
      #k-year-picker .ky-count{margin-left:auto;font-size:14px;color:var(--m);font-weight:500}
      #k-year-picker .ky-row svg{color:var(--m)}
      #k-year-picker .ky-list{display:grid;gap:6px}
      #k-year-picker .ky-reset,#k-year-picker .ky-all{background:var(--l);font-weight:600;margin-bottom:10px}
      #k-year-picker .ky-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
      #k-year-picker .ky-cell{display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:6px 4px;font-size:16px;background:var(--c);border:1px solid var(--l);border-radius:11px}
      #k-year-picker .ky-cell small{font-size:13px;color:var(--m)}
      #k-year-picker button:disabled{opacity:.42;cursor:default}
      #k-year-picker button[aria-current="true"],#k-year-picker button[aria-pressed="true"]{background:var(--a);color:var(--on);border-color:transparent;font-weight:650}
      #k-year-picker button:is([aria-current="true"],[aria-pressed="true"]) :is(small,span,svg){color:inherit}
      #k-year-picker button:enabled:active{opacity:.7}
      #k-year-picker button:focus-visible,#k-year:focus-visible{outline:2px solid var(--a);outline-offset:2px}
      @media(max-width:600px){
        #k-year-picker{padding:0 16px calc(18px + env(safe-area-inset-bottom,0px))}
      }
      #k-filters .su{margin:8px 0 20px;color:var(--m)}
      .k-panel-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px}
      #k-filters .k-panel-actions button{background:var(--l);border-radius:11px;font-size:15px;font-weight:600}
      #k-filters .k-panel-actions button[type=submit]{background:var(--a);color:var(--on)}
      @media(max-width:600px){
        #k-filters{width:100%;margin:auto 0 0;border-radius:22px 22px 0 0;border-bottom:0}
        #k-filter-form{padding:12px 16px calc(18px + env(safe-area-inset-bottom,0px))}
      }
      #nv{z-index:4;background:var(--c);justify-content:center;padding:0 max(3px,env(safe-area-inset-right,0px)) env(safe-area-inset-bottom,0px) max(3px,env(safe-area-inset-left,0px))}
      #nv .k-nav{display:grid;align-items:center;grid-template-columns:minmax(0,.84fr) minmax(0,1.16fr) clamp(48px,15vw,80px) minmax(0,.84fr) minmax(0,1.16fr);width:min(100%,660px);min-height:64px}
      #nv button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;line-height:1.2;min-height:60px;padding:6px 0;font-size:clamp(11px,3.1vw,13px);font-weight:500;letter-spacing:-.015em;cursor:pointer;color:var(--m)}
      #nv button.on{color:var(--a);font-weight:650}
      #nv button span{display:flex;align-items:center;justify-content:center;height:22px}
      #nv button svg{display:block;width:22px;height:22px}
      #nv #fab{position:static;justify-self:center;align-self:center;min-height:44px;height:44px;width:44px;margin:0;padding:0;border-radius:50%;background:var(--a);color:var(--on);box-shadow:none}
      #nv #fab svg{width:23px;height:23px}
      #v .g{grid-template-columns:repeat(auto-fill,minmax(164px,1fr));align-items:start;gap:18px 14px}
      #v .g .cd{min-width:0;overflow-wrap:anywhere}
      #v .g .fp-pending{align-self:stretch}
      #v .g .cv{border-radius:13px}
      #v .g .ti{font-size:15px;line-height:1.25;margin:8px 0 3px;letter-spacing:-.018em}
      #v .g .su{font-size:13px;line-height:1.35;color:var(--m)}
      #v .g .bd{top:7px;right:7px;bottom:auto;background:var(--a);color:var(--on);line-height:1.25;padding:4px 9px;font-weight:700;font-variant-numeric:tabular-nums}
      #v .g .tg{left:7px;top:7px;max-width:calc(100% - 68px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      #v .g .tg{font-variant-numeric:tabular-nums}
      #v .g .cv:not(:has(.bd)) .tg{max-width:calc(100% - 14px)}
      #v .g .cd:focus-visible{outline:2px solid var(--a);outline-offset:3px;border-radius:14px}
      #v .kp>*{min-width:0;overflow-wrap:anywhere}
      #v .k-stat-head{display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap;margin-bottom:12px}
      #v .k-stat-head h1{font-size:clamp(23px,6.6vw,27px);letter-spacing:-.025em}
      #v .k-stat-head .u-pill{min-width:0;max-width:46%}
      @media(max-width:600px){
        #v .g{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 14px}
      }
      @media(min-width:761px){
        #h,#v{padding-inline:10px}
        .k-tools{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,42%);column-gap:20px;align-items:center}
        .k-searchline{margin:0}
        .k-tools.is-watching .k-searchline,.k-meta,.k-active,.k-availability{grid-column:1/-1}
        #h-top{margin:6px 0 12px}
        #lg img{height:70px}
        #lg{margin-left:-14px}
        #v .g{gap:22px 18px}
        #nv button:not(#fab):hover{color:var(--t)}
      }
      @media(max-width:460px){
        #v .kp.k-totals{grid-template-columns:repeat(2,minmax(0,1fr))!important}
      }
      @media(max-width:359px){
        #v .g{gap:14px 10px}
        #v .g .ti{font-size:14px}
        #v .g .su{font-size:12px}
        #nv button{letter-spacing:-.035em}
        .k-query input,#h #s{padding-left:33px;padding-right:4px}
        .k-query svg{left:9px;width:17px}
      }
      /* Estadísticas */
      #ks{max-width:980px;margin:0 auto;padding-top:12px;--ks-pad:14px;font-variant-numeric:tabular-nums}
      #ks [hidden]{display:none!important}
      #ks :where(button:not(.u-pill):not(.chip)){appearance:none;border:0;padding:0;background:transparent;color:inherit;font:inherit;text-align:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
      #ks button:not(.chip):enabled:active{opacity:.72}
      #ks button:focus-visible,#ks summary:focus-visible{outline:2px solid var(--t);outline-offset:2px}
      #ks #ks-tools{display:block;margin-bottom:12px}
      #ks #ks-head{scroll-margin-top:12px}
      #ks #ks-head .ks-back,#ks .ks-heading-row .ks-all{display:flex;align-items:center;min-height:44px;color:var(--b);font-size:14px;gap:3px}
      #ks .ks-heading{font-size:clamp(23px,6.6vw,27px);font-weight:700;letter-spacing:-.035em;margin:0 0 14px}
      #ks h3,#ks .ks-explore b{display:block;letter-spacing:-.025em;font-size:clamp(18px,5vw,21px);line-height:1.2;font-weight:650;margin:0}
      #ks svg{flex:none}
      #ks .ks-summary,#ks .ks-people{background:var(--c);border-radius:15px}
      #ks .ks-summary{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:12px 0}
      #ks .ks-total>span{min-width:0;overflow-wrap:anywhere}
      #ks .ks-summary .ks-total{display:flex;gap:3px;align-items:center;justify-content:space-between;text-align:left;padding:0 var(--ks-pad);font-size:14px;color:var(--b);letter-spacing:-.01em;line-height:1.24}
      #ks .ks-total+.ks-total{border-left:1px solid var(--l)}
      #ks .ks-total b{display:block;font-size:26px;font-weight:650;letter-spacing:-.04em;color:var(--t);margin:0 0 1px}
      #ks .ks-total svg,#ks .ks-person svg,#ks .ks-history svg,#ks .ks-explore svg{color:var(--m)}
      #ks .ks-heading-row{display:flex;gap:6px;align-items:center;justify-content:space-between;min-height:44px;margin:12px 0 5px}
      #ks .ks-heading-row .ks-all{white-space:nowrap;margin-right:-3px}
      #ks .ks-top,#ks .ks-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 8px;align-items:start}
      #ks .ks-grid{margin:12px 0 6px}
      #ks .ks-tile{min-width:0;width:100%;display:block}
      #ks .ks-art{display:block;position:relative;width:100%;aspect-ratio:2/3;border-radius:11px;overflow:hidden;background:var(--l)}
      #ks .ks-art>span{position:absolute;inset:0;display:grid;place-items:center;font-size:28px;color:var(--m);font-weight:600}
      #ks .ks-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
      #ks .ks-art b{position:absolute;top:6px;right:6px;background:var(--a);color:var(--on);border-radius:20px;line-height:1.25;font-size:13px;font-weight:700;padding:3px 7px}
      #ks .ks-title{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-align:left;margin:6px 1px 0;font-weight:600;font-size:14px;letter-spacing:-.015em;overflow-wrap:anywhere;line-height:1.26}
      #ks .ks-layout>div+div h3{margin:22px 0 12px}
      #ks .ks-people{padding:0 var(--ks-pad)}
      #ks .ks-people .ks-person,#ks .ks-layout .ks-explore{display:flex;align-items:center;text-align:left;width:100%;gap:9px}
      #ks .ks-people .ks-person{min-height:64px;padding:8px 0}
      #ks .ks-person+.ks-person{border-top:1px solid var(--l)}
      #ks .ks-face{background:var(--l);display:grid;place-items:center;position:relative;overflow:hidden;width:42px;height:42px;border-radius:50%;font-weight:650;font-size:14px;flex:none}
      #ks .ks-face img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%}
      #ks .ks-who,#ks .ks-explore>span,#ks .ks-best>span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere}
      #ks .ks-who b{font-size:16px;letter-spacing:-.018em;line-height:1.2;display:block;font-weight:620}
      #ks small{display:block;font-size:13px;line-height:1.32;color:var(--m);font-weight:400;margin-top:2px}
      #ks .ks-number{color:var(--b);font-size:14px;white-space:nowrap}
      #ks .ks-layout .ks-explore{padding:18px 0 8px;margin-top:6px}
      #ks .ks-explore small{font-size:14px;margin-top:5px}
      #ks .ks-sub{color:var(--b);font-size:14px;margin:14px 0}
      #ks .ks-hint,#ks .ks-empty{font-size:13px;color:var(--m);margin:14px 0 6px}
      #ks .ks-empty{padding:16px 4px;text-align:center}
      #ks #ks-content .ks-rank,#ks .ks-history .ks-film{display:flex;align-items:center;gap:10px;width:100%;min-height:49px;line-height:1.25;padding:10px 0;border-bottom:1px solid var(--l);text-align:left}
      #ks .ks-rank>span:first-child{color:var(--m);min-width:2ch;font-size:14px}
      #ks .ks-rank span:nth-child(2),#ks .ks-history span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}
      #ks #ks-content .ks-rank.dg{margin:0;background:var(--c);padding-inline:6px}
      #ks .ks-history{border-bottom:1px solid var(--l)}
      #ks .ks-history summary{display:flex;gap:8px;align-items:center;cursor:pointer;padding:12px 0;min-height:55px;list-style:none}
      #ks .ks-history summary::-webkit-details-marker{display:none}
      #ks .ks-history summary span+span{font-size:14px;text-align:right}
      #ks .ks-history .ks-film{font-size:14px;min-height:44px;padding-left:12px;border:0}
      #ks .ks-records{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));align-items:stretch;gap:10px;margin-bottom:16px}
      #ks .ks-record{padding:12px var(--ks-pad);background:var(--c);border-radius:14px}
      #ks .ks-record>span{display:block;color:var(--b);font-size:13px;line-height:1.25}
      #ks .ks-record .ks-winner{display:block;text-align:left;min-height:48px;width:100%;padding-top:6px}
      #ks .ks-winner+.ks-winner{border-top:1px solid var(--l);margin-top:8px}
      #ks .ks-winner b{display:block;font-size:clamp(17px,4.7vw,21px);font-weight:650;letter-spacing:-.035em}
      #ks .ks-bar,#ks .ks-year,#ks .ks-whole{scroll-margin-top:12px}
      #ks .ks-decade .ks-bar{display:block;width:100%;padding:13px 0;text-align:left}
      #ks .ks-row{display:grid;align-items:center;grid-template-columns:minmax(0,1fr) auto 4.7em 17px;gap:6px;font-size:14px}
      #ks .ks-row b{font-size:16px;font-weight:620;letter-spacing:-.01em}
      #ks .ks-row>span{color:var(--b)}
      #ks .ks-row strong{font-weight:600;text-align:right}
      #ks .ks-row svg,#ks .ks-year svg,#ks .ks-whole svg,#ks .ks-best svg{color:var(--m)}
      #ks .ks-track{display:block;width:100%;height:8px;margin-top:10px;border-radius:9px;background:var(--l);overflow:hidden}
      #ks .ks-track>span{display:block;min-width:2px;background:var(--a);height:100%;border-radius:inherit}
      #ks .ks-bar[aria-expanded=true] svg,#ks .ks-year[aria-expanded=true] svg,#ks .ks-whole[aria-expanded=true] svg,#ks .ks-history[open] summary svg{transform:rotate(90deg)}
      #ks .ks-detail{background:var(--c);padding:12px var(--ks-pad);border-radius:15px;margin-bottom:10px}
      #ks .ks-detail .ks-mean{margin:0 0 6px;color:var(--b);font-size:14px}
      #ks .ks-detail .ks-best{display:flex;gap:10px;align-items:center;width:100%;min-height:60px;padding:6px 0;text-align:left}
      #ks .ks-best .ks-art{width:37px;flex:none;border-radius:5px}
      #ks .ks-best .ks-art b{display:none}
      #ks .ks-best b{font-size:15px;line-height:1.22;font-weight:600;display:block}
      #ks .ks-best small{font-size:12px;margin:0 0 2px}
      #ks .ks-legend{color:var(--b);font-size:12px;margin:12px 0 3px}
      #ks .ks-yearlist .ks-cols{display:grid;width:100%;align-items:center;gap:4px;text-align:center;grid-template-columns:1fr 1.22fr 1fr 1fr 17px}
      #ks .ks-yearlist.ks-single .ks-cols{grid-template-columns:1fr 1.5fr 1fr 17px}
      #ks .ks-cols>*:first-child{text-align:left}
      #ks .ks-yearlist .ks-year{min-height:45px;padding:5px 0;font-size:14px;border-top:1px solid var(--l)}
      #ks .ks-year b,#ks .ks-year strong{font-weight:600}
      #ks .ks-yearlist button:disabled{opacity:.48;cursor:default}
      #ks .ks-yearlist .ks-year[aria-expanded=true]{font-weight:650}
      #ks .ks-year-covers{margin:0 0 14px}
      #ks .ks-detail .ks-whole{width:100%;background:var(--l);text-align:center;display:flex;align-items:center;justify-content:center;min-height:44px;padding:8px;border-radius:10px;margin-top:8px;gap:6px;font-size:14px;font-weight:600}
      @media(max-width:450px){
        #ks .ks-total:first-child:nth-last-child(3),#ks .ks-total:first-child:nth-last-child(3)~.ks-total{padding-inline:10px;font-size:13px}
        #ks .ks-total:first-child:nth-last-child(3) svg,#ks .ks-total:first-child:nth-last-child(3)~.ks-total svg{display:none}
      }
      @media(max-width:379px){
        #ks{--ks-pad:10px}
        #ks .ks-heading-row .ks-all,#ks .ks-number,#ks .ks-title{font-size:13px}
        #ks .ks-people .ks-person{gap:6px}
        #ks .ks-summary .ks-total,#ks .ks-summary .ks-total:first-child:nth-last-child(3),#ks .ks-summary .ks-total:first-child:nth-last-child(3)~.ks-total{font-size:12px;padding:0 8px}
        #ks .ks-total svg{display:none}
        #ks .ks-face{width:36px;height:36px}
        #ks .ks-who b,#ks .ks-row b{font-size:15px}
        #ks .ks-row{font-size:13px;gap:3px}
      }
      @media(min-width:540px){
        #ks .ks-grid{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:18px 12px}
      }
      @media(min-width:761px){
        #ks .ks-layout{display:grid;grid-template-columns:1.12fr 1fr;gap:36px}
        #ks .ks-heading-row,#ks .ks-layout>div+div h3{margin:18px 0 8px;min-height:44px;display:flex;align-items:center}
        #ks #ks-tools{max-width:460px;margin-bottom:16px}
        #ks .ks-bars,#ks .ks-records{max-width:720px}
        #ks .ks-detail{padding:16px 20px}
        #ks .ks-title{font-size:15px}
      }
      .u-pill{position:static!important;flex:none!important;height:40px;margin:0 0 0 auto!important;border:1px solid var(--l);border-radius:99px;background:var(--c);color:var(--t);font:inherit;font-size:13px;font-weight:600;padding:0 12px 0 6px;display:inline-flex;align-items:center;gap:7px;cursor:pointer;max-width:min(165px,54vw);z-index:2}
      .u-pill:active{transform:scale(.97)}
      .u-pill span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .u-av{position:relative;width:28px;height:28px;border-radius:99px;color:#fff;font-weight:700;font-size:12px;display:inline-flex;align-items:center;justify-content:center;flex:none;box-shadow:0 2px 8px #0003}
      .u-av.lg{width:54px;height:54px;font-size:22px}
      .u-dot{position:absolute;top:-2px;right:-2px;width:9px;height:9px;border-radius:99px;background:#ef4444;border:2px solid var(--c)}
      .acc-card{background:var(--c);border:1px solid var(--l);border-radius:16px;padding:16px;margin-bottom:14px}
      .acc-hd{display:flex;align-items:center;gap:14px}
      .acc-meta{min-width:0;flex:1}
      .acc-meta h2{margin:0;font-size:19px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .acc-meta p{overflow-wrap:anywhere;margin:3px 0 0;font-size:13px;color:var(--m)}
      .acc-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
      .acc-swatches{display:flex;gap:8px;margin:8px 0 4px}
      .acc-sw{width:30px;height:30px;border-radius:99px;border:2px solid transparent;padding:0;cursor:pointer}
      .acc-sw.on{border-color:var(--t);transform:scale(1.12)}
      .acc-item{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--l);border-radius:12px;background:var(--c);margin-top:8px;cursor:pointer}
      .acc-item.act{border-color:var(--a)}
      .acc-item-l{display:flex;align-items:center;gap:10px;min-width:0;flex:1}
      .acc-item-tx{min-width:0;flex:1}
      .acc-item-tx b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .acc-item-tx small{display:block;font-size:12px;color:var(--m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .acc-mig{background:var(--l);border-radius:12px;padding:11px 12px;font-size:13px;margin:10px 0;line-height:1.4}
      .sync-dot{width:7px;height:7px;border-radius:99px;background:#94a3b8;flex:none}
      .sync-dot.ok{background:#22c55e}
      .sync-dot.syncing{background:#f59e0b}
      .sync-dot.error{background:#ef4444}
      .priv-sw{position:relative;flex:none;width:46px;height:28px;border-radius:99px;border:1px solid var(--l);background:var(--l);padding:0;cursor:pointer;transition:background .18s,border-color .18s}
      .priv-sw i{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:99px;background:var(--t);transition:transform .18s,background .18s}
      .priv-sw.on{background:linear-gradient(90deg,var(--a),var(--b));border-color:transparent}
      .priv-sw.on i{transform:translateX(18px);background:var(--on)}
      .soc-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
      .soc-hd b{font-size:16px}
      .soc-srow{display:flex;align-items:center;gap:8px;width:100%;margin:0}
      .soc-srow input{flex:1;min-width:0;height:42px;margin:0;box-sizing:border-box}
      .soc-res-list{margin-top:6px}
      .soc-row.no-open{cursor:default}
      .reviews-more summary::after{
        content:"";width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;
        transform:translateY(-2px) rotate(45deg);opacity:.8;flex:none
      }
      .reviews-more[open] summary::after{transform:translateY(2px) rotate(225deg)}
      .soc-msg{margin:10px 0 2px;font-size:13px;line-height:1.45}
      .soc-person{border:0;background:none;color:inherit;font:inherit;text-align:left;padding:0;cursor:pointer}
      .soc-row .acc-item-tx small{white-space:normal;overflow-wrap:anywhere}
      .soc-acts{display:flex;align-items:center;gap:6px;flex:none}
      .soc-lk{display:inline-flex;align-items:center;vertical-align:middle;opacity:.7;margin-left:3px}
      .soc-btn{height:38px;padding:0 14px;border-radius:11px;border:1px solid var(--l);font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;flex:none;display:inline-flex;align-items:center;justify-content:center;transition:opacity .15s,transform .15s,background .15s}
      .soc-btn:active{transform:scale(.96)}
      .soc-btn:disabled{opacity:.72;cursor:default;transform:none}
      .soc-btn.sm{height:32px;padding:0 11px;font-size:12px;border-radius:9px}
      .soc-btn.follow{background:linear-gradient(90deg,var(--a),var(--b));color:var(--on);border-color:transparent}
      .soc-btn.following,.soc-btn.pending,.soc-btn.muted{background:var(--l);color:var(--t);border-color:var(--l)}
      .soc-ico-btn{width:32px;height:32px;border-radius:9px;border:1px solid var(--l);background:var(--c);color:var(--m);padding:0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
      .soc-ico-btn:hover{background:var(--l);color:var(--t)}
      @keyframes socSpin{to{transform:rotate(360deg)}}
      .soc-ico-btn.spin svg{animation:socSpin .8s linear infinite}
      .soc-req-box{margin-top:12px;padding-top:10px;border-top:1px solid var(--l)}
      .soc-sub{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.03em;color:var(--m)}
      .soc-dot-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:#ef4444;color:#fff;font-size:11px;font-weight:700;letter-spacing:0}
      /* Novedades */
      #h-top #news-open{display:flex;align-items:center;justify-content:center;flex:none;gap:6px;min-height:38px;border:1px solid var(--l);border-radius:24px;padding:0 12px;color:var(--t);background:var(--c);font:inherit;font-weight:600;font-size:13px;margin-left:auto;cursor:pointer}
      #h-top #news-open:active{background:var(--l)}
      #h-top #news-open+#u-pill{margin-left:0!important;flex:0 1 auto!important;min-width:40px;max-width:175px}
      #news{padding-bottom:20px;letter-spacing:-.02em;color:var(--t);--kn-gap:clamp(12px,4vw,20px)}
      #news button:not(.k-mark){background:none;border:0;color:inherit;font:inherit;padding:0;min-width:0;margin:0;letter-spacing:inherit;line-height:1.25}
      #news button:not(.k-mark):enabled:active{opacity:.63}
      #news .kn-top,#news .kn-tabs,#news .kn-line,#news .kn-link,#news .kn-solo,#news .kn-episode,#news .kn-month{display:flex;align-items:center}
      #news .kn-top{min-height:48px;gap:4px}
      #news h1,#news h2,#news h3{line-height:1.14;letter-spacing:-.038em;outline:none;margin:0}
      #news h1{font-size:clamp(25px,7vw,31px);font-weight:760}
      #news button.kn-icon,#news button.kn-back{display:inline-flex;align-items:center;justify-content:center;min-height:44px;width:44px;flex-shrink:0}
      #news .kn-top .kn-return{margin-left:-13px}
      #news #news-refresh,#news #kn-calendar{margin-left:auto;margin-right:-7px}
      #news-refresh svg{width:24px;height:24px}
      #news-refresh.spin svg{animation:socSpin .9s linear infinite}
      #news .kn-tabs{position:relative;gap:clamp(12px,6vw,32px);border-bottom:1px solid var(--l);margin-top:10px}
      #news button.kn-tab{font-size:clamp(15px,4.35vw,18px);font-weight:520;min-height:46px;color:var(--m);position:relative}
      #news .kn-tab[aria-pressed=true]{color:var(--t);font-weight:690}
      #news .kn-tab[aria-pressed=true]::after{content:'';position:absolute;bottom:-1px;height:3px;border-radius:4px;left:0;right:0;background:currentColor}
      #news .news-day{display:flex;align-items:baseline;gap:10px;font-size:21px;margin:21px 0 1px;flex-wrap:wrap}
      #news .news-day .sub,#news .news-day span{font-size:15px;letter-spacing:-.01em;color:var(--b);font-weight:460}
      #news .news-post{display:grid;grid-template-columns:clamp(88px,29vw,126px) minmax(0,1fr);gap:var(--kn-gap);padding:15px 0;border-bottom:1px solid var(--l)}
      #news .kn-cover{display:block;align-self:start;border-radius:12px}
      .kn-poster{display:block;position:relative;overflow:hidden;background:var(--l);padding-top:150%;border-radius:11px;width:100%}
      .kn-poster img,.kn-poster>span{display:grid;position:absolute;inset:0;object-fit:cover;width:100%;height:100%;place-content:center;color:var(--m);font-size:36px;font-weight:700}
      #news .kn-info{min-width:0;display:flex;flex-direction:column;justify-content:space-between;gap:5px}
      #news .news-movie{text-align:left;overflow-wrap:anywhere;width:100%;min-height:44px}
      #news .news-movie b{display:block;font-weight:735;font-size:clamp(19px,5.55vw,24px);line-height:1.1;letter-spacing:-.035em}
      #news .news-movie small{display:block;margin-top:5px;color:var(--b);font-size:clamp(13px,3.8vw,15px);line-height:1.28}
      .kn-line,.kn-solo,.kn-episode,.kn-month{justify-content:space-between;gap:6px;min-width:0}
      #news button.kn-person,#news button.kn-people,#news button.kn-action,.kn-status{display:inline-flex;align-items:center;gap:8px;min-height:44px;max-width:100%;font-size:15px}
      #news .kn-person>span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .kn-face{display:inline-flex;align-items:center;justify-content:center;flex:none;width:30px;height:30px;border-radius:50%;font-weight:650;font-size:15px;color:white}
      #news .kn-people>span{display:flex}
      #news .kn-people .kn-face+.kn-face{margin-left:-6px;box-shadow:-1px 0 var(--bg)}
      #news button.kn-people{color:var(--b);font-size:14px}
      .kn-line strong{font-size:24px;letter-spacing:-.035em}
      #news button.kn-action{font-weight:610;gap:4px;text-align:left}
      #news .kn-action svg{flex-shrink:0}
      .kn-slot{display:flex;margin-left:auto;flex-shrink:0}
      .kn-status{color:var(--b);gap:3px;font-size:14px}
      button.k-mark,.ap button.k-mark:disabled,.fp-pending button.k-mark{display:inline-flex;align-items:center;justify-content:center;background:var(--c);border:1px solid var(--m);border-radius:50%;padding:0;width:44px;height:44px;flex:0 0 44px;color:var(--t);opacity:1;cursor:pointer;touch-action:manipulation;transition:background .16s,transform .15s;border-color:color-mix(in srgb,var(--m) 66%,transparent)}
      button.k-mark:disabled,.ap button.k-mark:disabled,.fp-pending button.k-mark:disabled{background:var(--l);border-color:transparent;opacity:1;cursor:default}
      button.k-mark:focus-visible{outline:2px solid var(--t);outline-offset:2px}
      button.k-mark:enabled:active{transform:scale(.91)}
      @keyframes kBookmark{0%{transform:scale(.74)}50%{transform:scale(1.13)}75%{transform:scale(.97)}100%{transform:scale(1)}}
      @media(prefers-reduced-motion:no-preference){.k-mark-in{animation:kBookmark .32s ease-out}}
      @media(prefers-reduced-motion:reduce){button.k-mark{transition:none}button.k-mark:enabled:active{transform:none}}
      .fp-pending button.k-mark{align-self:flex-end;margin-top:auto}
      .fpi-info{overflow-wrap:anywhere}
      .fp-mod .k-mark{margin-left:auto}
      .fpi-top{flex-wrap:nowrap}
      @media(max-width:390px){.fp-mod .fpi-top{gap:9px}.fp-mod .fpi-cov{width:68px;height:102px}.fp-mod .fpi-info h2{font-size:17px}}
      #news button.kn-back{margin-left:-7px;width:auto;gap:3px;font-size:17px;font-weight:560}
      .kn-hero{display:grid;grid-template-columns:41% minmax(0,1fr);gap:var(--kn-gap);align-items:center;margin:20px 0 26px;overflow-wrap:anywhere}
      #news .kn-hero h1{font-size:clamp(24px,6.45vw,32px)}
      .kn-hero p{margin:10px 0 16px;font-size:18px;color:var(--b);line-height:1.38}
      .kn-hero time{font-size:15px;color:var(--b);line-height:1.35}
      #news .kn-detail h2{font-size:21px;margin:22px 0 14px}
      #news .kn-detail h3{font-size:16px;margin:20px 0 10px;color:var(--b)}
      .kn-ratings{border-top:1px solid var(--l)}
      .kn-ratings.horizontal{display:grid;grid-template-columns:repeat(var(--num),minmax(0,1fr));gap:6px;padding:17px 0}
      .kn-ratings>div{display:flex;align-items:center;justify-content:space-between;padding:7px 0;min-width:0}
      .kn-ratings:not(.horizontal)>div+div{border-top:1px solid var(--l)}
      .kn-ratings.horizontal>div{flex-direction:column;gap:2px}
      #news .horizontal button.kn-person,#news .kn-table button.kn-person{flex-direction:column;max-width:100%;gap:6px;align-items:center;font-size:15px}
      #news .horizontal .kn-person span:last-child,#news .kn-table .kn-person span:last-child{max-width:100%}
      .horizontal .kn-face{width:clamp(38px,11vw,49px);height:clamp(38px,11vw,49px);font-size:20px}
      #news button.kn-note{min-width:44px;min-height:46px;font-weight:670;font-variant-numeric:tabular-nums;font-size:23px}
      #news .horizontal button.kn-note{font-size:clamp(22px,6.5vw,29px)}
      #news button.kn-link,#news button.kn-episode{width:100%;min-height:57px;gap:12px;border-top:1px solid var(--l);font-weight:520;text-align:left}
      .kn-link svg:last-child{margin-left:auto}
      .kn-link svg{flex-shrink:0}
      .kn-solo>span{color:var(--b)}
      #news .kn-solo button.kn-person{font-weight:660;font-size:19px}
      .kn-episode b{font-size:21px}
      .kn-table{overflow-x:auto;margin-bottom:10px}
      .kn-table table{border-collapse:separate;border-spacing:0;text-align:center;width:100%;font-variant-numeric:tabular-nums}
      .kn-table :is(td,th){border-bottom:1px solid var(--l);min-width:62px;padding:6px 2px}
      .kn-table th:first-child{position:sticky;left:0;background:var(--bg);text-align:left;min-width:72px;font-size:14px;z-index:1}
      .kn-table th.kn-season{color:var(--m);padding:13px 0}
      #news .kn-table button.kn-person{width:65px;font-size:13px}
      #news .kn-table button.kn-note{font-size:18px}
      .kn-dash{color:var(--m)}
      #news button.news-more{min-height:46px;margin:18px 0 0;background:var(--c);font-weight:570;border-radius:12px;width:100%;border:1px solid var(--l)}
      .kn-empty{font-size:15px;color:var(--m);line-height:1.5;text-align:center;padding:22px 4px}
      #news .kn-empty button{font-weight:620;color:var(--t);min-height:44px}
      #kn-picker{position:absolute;top:calc(100% + 6px);right:0;z-index:9;border:1px solid var(--l);width:min(100%,372px);padding:10px 10px 14px;background:var(--c);border-radius:20px;box-shadow:0 12px 35px #0003}
      .kn-month b{font-size:19px;text-transform:capitalize;letter-spacing:-.03em}
      #news .kn-month button{width:44px;min-height:44px;display:grid;place-items:center}
      .kn-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));align-items:center;justify-items:center;row-gap:2px}
      .kn-days span{color:var(--m);font-size:13px;line-height:32px}
      #news .kn-days button{height:clamp(34px,10.4vw,42px);width:100%;max-width:42px;font-size:16px;font-weight:690}
      #news .kn-days button:disabled{color:var(--m);font-weight:410;opacity:.76}
      #news .kn-days button[aria-pressed=true]{background:var(--t);color:var(--bg);border-radius:50%}
      #news button.kn-clear,#news button.kn-all{font-size:14px;color:var(--b);margin:8px 0 0;min-height:40px;display:flex;align-items:center;justify-content:center;gap:6px}
      #news button.kn-all{width:100%;border-top:1px solid var(--l)}
      #news button.kn-clear{padding:0 12px;background:var(--l);border-radius:16px}
      #m #kr-form label.kn-date{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:10px 0;flex-wrap:wrap;font-size:14px;font-weight:500;color:var(--b)}
      #m #kr-form .kn-date input{width:auto;min-width:0;max-width:100%;height:44px;font-size:16px;color:var(--t);background:var(--bg);border:1px solid var(--l);border-radius:10px;padding:4px 8px}
      @media(max-width:480px){#h-top{gap:7px}#h-top #news-open{padding:0 10px;font-size:13px}}
      @media(max-width:440px){#h-top #u-pill span{display:none}#h-top #news-open+#u-pill{width:38px;min-width:38px;justify-content:center;padding:0}}
      @media(max-width:365px){
        #news .news-post{grid-template-columns:27% minmax(0,1fr);gap:11px}
        #news .kn-info{gap:1px}
        #news button.kn-people{font-size:13px;gap:5px}
        #news .kn-people .kn-face{width:25px;height:25px;font-size:13px}
        #news button.kn-action{font-size:14px;gap:1px}
        .kn-hero p{font-size:16px}.kn-hero time{font-size:14px}
      }

      /* Perfil y Ajustes. Se mantienen los colores del tema seleccionado. */
      .ap{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;width:100%;max-width:620px;margin-inline:auto;padding-top:8px;min-width:0}
      .ap button,.ap summary{cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
      .ap button:disabled{opacity:.6;cursor:default}
      .ap [hidden]{display:none!important}
      .ap button:focus-visible,.ap summary:focus-visible{outline:2px solid var(--t);outline-offset:-2px}
      .ap .ap-head,.ap .ap-identity,.ap .ap-sync,.ap-sync>span,.ap .ap-head button,.ap #ap-edit,.ap #ap-sync-btn,.ap #soc-more{display:flex;align-items:center}
      .ap-head{gap:4px;margin-bottom:16px}
      .ap-head h1{margin:0;line-height:1.2;font-size:26px;letter-spacing:-.03em;outline:none}
      .ap .ap-head button,.ap #ap-edit,.ap #ap-sync-btn,.ap .ap-totals button,.ap #soc-more,.ap .ap-row{font:inherit;border:0;margin:0;padding:0;background:none;color:var(--t);min-height:44px;justify-content:center}
      .ap .ap-head button{width:44px}
      .ap .ap-head .ap-back{margin-left:-13px}
      .ap #account-settings{margin-left:auto;margin-right:-9px}
      .ap h2{margin:0;line-height:1.25;letter-spacing:-.025em;font-size:20px}
      .ap-identity{gap:13px;margin:0 2px 18px}
      .ap .ap-identity .u-av{width:60px;height:60px;font-size:25px;box-shadow:none}
      .ap-name{flex:1;min-width:0}
      .ap-name h2{display:flex;gap:4px;align-items:center;font-size:22px}
      .ap-name h2>span:first-child,.ap-name p{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .ap-name h2 .soc-lk{flex:none;color:var(--b);opacity:1}
      .ap-name h2 svg{width:15px;height:15px}
      .ap-name p{margin:2px 0 0;font-size:15px;color:var(--m)}
      .ap #ap-edit{gap:7px;flex:none;border-radius:11px;background:var(--c);border:1px solid var(--l);font-weight:600;font-size:14px;padding:0 13px}
      .ap .acc-card input{margin:4px 0 10px}
      .ap .acc-card .row2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
      .ap .acc-card .btn{min-height:44px;margin:0;font-size:14px}
      .ap .acc-swatches{flex-wrap:wrap}
      .ap-totals,.ap-group{background:var(--c);border-radius:15px;border:1px solid var(--l)}
      .ap-totals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));font-variant-numeric:tabular-nums;padding:11px 0}
      .ap .ap-totals button{min-width:0;color:var(--b);font-size:clamp(12px,3.55vw,14px);border-radius:0;letter-spacing:-.01em}
      .ap .ap-totals button+button{border-left:1px solid var(--l)}
      .ap .ap-totals b{display:block;color:var(--t);font-size:22px;line-height:1.18;margin-bottom:3px}
      .ap-sync{flex-wrap:wrap;justify-content:space-between;gap:0 6px;padding:3px 1px;border-bottom:1px solid var(--l);margin:2px 0 12px}
      .ap-sync>span,.ap #ap-sync-btn{gap:6px;min-height:44px;font-size:clamp(12px,3.38vw,14px);letter-spacing:-.015em}
      .ap-sync>span{min-width:0;color:var(--m);overflow-wrap:anywhere;line-height:1.3}
      .ap #ap-sync-btn{margin-left:auto;font-weight:500;white-space:nowrap}
      .ap #ap-sync-btn:disabled svg{animation:socSpin .9s linear infinite}
      .ap #soc-card{margin-top:8px}
      .ap .soc-hd{margin-bottom:5px}
      .ap .soc-hd .soc-ico-btn{margin-right:-9px;background:transparent;border:0}
      .ap .soc-hd svg{width:17px;height:17px}
      .ap .soc-ico-btn{width:44px;height:44px}
      .ap .soc-srow input{padding-left:39px;height:44px}
      #soc-tools.k-tools{display:block;margin:14px 0 5px}
      #soc-list.expanded{max-height:min(52vh,390px);max-height:min(52dvh,390px);overflow-y:auto}
      #soc-tabs{scroll-margin-top:12px}
      .ap .soc-row{padding:9px 1px;margin:0;gap:8px;background:transparent;border:0;border-bottom:1px solid var(--l);border-radius:0}
      .ap .soc-person{min-height:46px}
      .ap .soc-row .u-av{width:39px;height:39px;font-size:16px;box-shadow:none}
      .ap .soc-row .acc-item-tx b{font-size:15px;line-height:1.3}
      .ap .soc-row .acc-item-tx small{font-size:13px;line-height:1.35;color:var(--m);margin-top:2px}
      .ap .soc-row .soc-btn{font-size:13px;font-weight:600;border-radius:10px;height:42px;padding:0 13px}
      .ap .soc-row .soc-person{position:relative}
      .ap .soc-row .soc-ico-btn{font-size:16px;background:transparent;border:0}
      .ap .soc-acts{gap:4px}
      .ap .soc-req-box .soc-acts{gap:8px}
      .ap .soc-req-box .soc-row{padding-block:12px}
      .ap .soc-sub{margin:4px 0;letter-spacing:0;text-transform:none;font-size:14px;color:var(--t)}
      .ap #soc-outgoing:not(:empty){margin-top:15px}
      .ap .soc-open{color:var(--m);display:flex;align-items:center;justify-content:flex-end;flex:none;width:24px;padding:0;min-height:44px;background:transparent;border:0}
      .ap #soc-more{gap:10px;margin:6px auto 0;padding-inline:16px;font-size:14px;font-weight:600}
      .ap #soc-more::after{content:"";width:6px;height:6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:translateY(-2px) rotate(45deg)}
      .ap #soc-more[aria-expanded=true]::after{transform:translateY(2px) rotate(225deg)}
      .ap-settings .ap-head{margin-bottom:14px}
      .ap-settings h2{margin:17px 1px 9px;font-size:18px}
      .ap-group>*+*{border-top:1px solid var(--l)!important}
      .ap .ap-row{display:flex;align-items:center;justify-content:flex-start;gap:10px;width:100%;min-height:50px;padding:10px 13px;text-align:left;font-size:15px;line-height:1.3;letter-spacing:-.01em;list-style:none;border-radius:0}
      .ap .ap-row::-webkit-details-marker{display:none}
      .ap .ap-row-name{flex:1;min-width:0;overflow-wrap:anywhere}
      .ap .ap-row>svg{flex:none}
      .ap .ap-row>svg:first-child{width:20px;height:20px}
      .ap .ap-row>svg:last-child,.ap .ap-row>span:not(.ap-row-name){color:var(--m);font-size:14px}
      .ap #ap-privacy .ap-row-name{font-weight:600}
      .ap .ap-row small{display:block;font-size:13px;margin-top:3px}
      .ap details[open] summary svg:last-child{transform:rotate(90deg)}
      .ap-info{padding:0 14px 14px;color:var(--b);font-size:14px;line-height:1.45;overflow-wrap:anywhere}
      .ap-info p{margin:6px 0 0}
      .ap-info .wp-mode{margin-top:6px;font-size:16px;text-overflow:ellipsis}
      .ap-session{margin-top:20px}
      .ap #ap-delete{color:#d82c32;font-weight:550}
      @media(prefers-color-scheme:dark){.ap #ap-delete{color:#ff6464}}
      :root[data-theme=dark] .ap #ap-delete{color:#ff6464}
      .ap #ap-privacy{padding-block:13px}
      .ap #ap-privacy .priv-sw.on{background:var(--a)}
      .ap button:active:not(.chip),.ap summary:active{opacity:.72}
      @media(max-width:380px){
        .ap-identity{gap:9px;margin-inline:0}
        .ap .ap-identity .u-av{width:48px;height:48px;font-size:21px}
        .ap #ap-edit{padding:0 10px;font-size:13px}
        .ap .soc-row{gap:5px}
        .ap .soc-row .soc-btn{padding:0 9px}
        .ap .soc-row .acc-item-l{gap:8px}
        .ap .soc-row .u-av{width:34px;height:34px}
        .ap .ap-row{gap:8px;padding-inline:10px;font-size:14px}
        .ap .ap-row>span:not(.ap-row-name){font-size:13px}
        .ap .soc-req-box .soc-row{flex-direction:column;align-items:stretch}
        .ap .soc-req-box .soc-btn{flex:1}
      }
      @media(prefers-reduced-motion:reduce){
        .ap .priv-sw,.ap .priv-sw i{transition:none}
        .ap #ap-sync-btn:disabled svg,.ap .soc-ico-btn.spin svg{animation:none}
      }
      @media(max-height:660px) and (max-width:500px){
        .ap{padding-top:2px}
        .ap .ap-head{margin-bottom:6px}
        .ap-identity{margin-bottom:10px}
        .ap-totals{padding-block:7px}
        .ap-sync{margin:0 0 6px;padding-block:0}
        #soc-tools.k-tools{margin:9px 0 3px}
        .ap .soc-row{padding-block:6px}
        .ap-settings h2{margin-block:10px 6px}
        .ap .ap-row{min-height:46px;padding-block:8px}
        .ap-session{margin-top:12px}
      }
      @supports not (inset:0){
        .ap-identity .u-av,.ap .ap-row>svg:first-child,.ap .soc-row .u-av{margin-right:10px}
        .ap #ap-edit svg,.ap #ap-sync-btn svg,.ap .sync-dot,.ap .acc-sw{margin-right:6px}
        .ap .ap-row>svg:last-child,.ap .priv-sw,.ap .soc-dot-badge,.ap #soc-more::after,.ap .soc-acts>*+*{margin-left:7px}
        .ap .soc-req-box .soc-acts{margin-top:8px}
      }
      /* La barra pertenece al perfil que se está visitando. */
      #nv .k-nav.fp-nav{grid-template-columns:1fr 1.1fr .87fr 1.14fr}
      #nv .fp-nav[data-size="2"]{grid-template-columns:repeat(2,1fr)}
      #nv .fp-nav button{position:relative;font-size:clamp(11px,3.3vw,14px);min-height:64px}
      #nv .fp-nav button.on:before{content:'';position:absolute;top:0;width:30px;height:3px;border-radius:0 0 4px 4px;background:currentColor}
      #nv .fp-nav button:focus-visible,.fp-visit button:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
      .fp-head{position:sticky;top:env(safe-area-inset-top,0px);background:var(--bg);z-index:3;box-shadow:0 calc(-1 * env(safe-area-inset-top,0px)) 0 var(--bg)}
      .fp-topline,.fp-person,.fp-topline button{display:flex;align-items:center}
      .fp-topline{justify-content:space-between}
      .fp-topline button{margin:0;background:none;color:var(--t);padding:0 8px;min-height:44px;min-width:44px;justify-content:center;cursor:pointer;border:none;font:inherit;font-weight:550;font-size:15px;letter-spacing:-.02em}
      .fp-topline .fp-back{margin-left:-14px;gap:2px}
      .fp-topline .fp-refresh{margin-right:-9px}
      .fp-refresh svg{height:21px;width:21px}
      .fp-refresh.spin svg{animation:socSpin .9s linear infinite}
      .fp-person{gap:13px;border-bottom:1px solid var(--l);padding:6px 0 16px}
      .fp-person .u-av{width:53px;height:53px;font-size:22px;box-shadow:none}
      .fp-id{min-width:0;flex:1}
      .fp-id h1,.fp-id p{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0;letter-spacing:-.03em}
      .fp-id h1{color:var(--t);background:none;font-size:23px;line-height:1.2}
      .fp-id p{color:var(--m);font-size:15px;line-height:1.4;margin-top:1px}
      .fp-person .soc-btn.sm{font-size:14px;min-height:44px;border-radius:12px;padding:0 15px}
      .fp-visit .fp-title{font-size:23px;line-height:1.15;color:var(--t);margin:18px 0 13px;letter-spacing:-.035em;font-weight:710}
      .fp-lock{color:var(--m);text-align:center;max-width:330px;margin:36px auto 0}
      .fp-lock b{color:var(--t);font-size:20px}
      .fp-visit #ks{scroll-margin-top:calc(132px + env(safe-area-inset-top,0px))}
      .fp-visit .k-tools.is-watching .k-searchline{margin-bottom:3px}
      .fp-series{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(430px,100%),1fr));column-gap:30px}
      .fp-show{display:flex;gap:8px;align-items:center;border-top:1px solid var(--l);padding:14px 0;min-width:0}
      .fp-enter{display:flex;align-items:center;gap:14px;flex:1;min-width:0;padding:0;color:var(--t);background:none;font:inherit;text-align:left;border:0;cursor:pointer}
      .fp-enter .cv{display:block;width:clamp(79px,23vw,100px);flex:none;border-radius:10px}
      .fp-enter .cv img{display:block;width:100%;height:100%;object-fit:cover}
      .fp-facts{flex:1;min-width:0;overflow-wrap:anywhere;letter-spacing:-.018em}
      .fp-facts b{display:block;letter-spacing:-.03em;font-size:19px;line-height:1.18}
      .fp-metadata,.fp-shared,.fp-advance,.fp-track,.fp-track span{display:block}
      .fp-metadata{color:var(--m);font-size:14px;margin-top:4px}
      .fp-shared{margin-top:8px;color:var(--t);font-size:13px;font-weight:610}
      .fp-advance{font-size:13px;color:var(--b);margin:15px 0 0;font-variant-numeric:tabular-nums;line-height:1.3}
      .fp-track{height:4px;background:var(--l);border-radius:8px;overflow:hidden;margin-bottom:7px;max-width:320px}
      .fp-track span{height:100%;background:var(--t);border-radius:8px}
      .fp-viewing{background:var(--bg);padding:12px;border-radius:13px;font-size:14px;font-weight:560}
      .fp-viewing .fp-advance{margin-top:9px}
      .fp-viewing .fp-track{max-width:none}
      @media(max-width:365px){
        .fp-person{gap:10px}.fp-person .u-av{width:45px;height:45px;font-size:19px}
        .fp-person .soc-btn.sm{padding:0 10px;font-size:13px}
        .fp-enter{gap:10px}.fp-facts b{font-size:17px}
        .fp-shared,.fp-advance,.fp-metadata{font-size:12px}
        .fp-show{gap:6px}.fp-advance{margin-top:10px}
      }
      @media(max-height:520px){.fp-head{position:static}.fp-visit #ks{scroll-margin-top:0}}

      .fp-enter .fp-arrow{display:flex;justify-content:center;align-items:center;color:var(--m);flex:0 0 44px;margin-left:-6px}
      .fp-topline button:active,.fp-enter:active{opacity:.65}
      @media(prefers-reduced-motion:reduce){.fp-refresh.spin svg{animation:none}}

      .fp-pending{display:flex;flex-direction:column;min-width:0;gap:10px;cursor:default}
      .fp-open{display:block;width:100%;padding:0;border:none;background:none;text-align:left;color:inherit;font:inherit;cursor:pointer}
      .fp-open span{display:block;overflow-wrap:anywhere}
      .fp-open .su{color:var(--m);margin-top:2px}

      .fp-cmp{display:inline-flex;align-items:center;margin-top:4px;padding:2px 7px;border-radius:99px;font-size:11px;font-weight:600;background:var(--l);color:var(--t);line-height:1.3}
      .fp-cmp.inline{margin:0 0 0 6px;vertical-align:middle}
      .fp-cmp.r{background:linear-gradient(90deg,var(--a),var(--b));color:var(--on)}
      .fp-cmp.p,.fp-cmp.w,.fp-cmp.v,.fp-cmp.none{background:var(--l);color:var(--m)}
      /* Ficha compartida de película, serie o capítulo */
      .km-tv{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:var(--l)}
      .km-format{font-size:clamp(21px,6vw,27px);font-weight:660;letter-spacing:-.03em}
      .km-sheet #km-episode{margin:6px 0 0;color:var(--t);font-size:clamp(15px,4.2vw,17px);font-weight:590;line-height:1.3;letter-spacing:-.015em}
      .km-sheet #km-episode+.km-meta{margin-top:5px}
      html.km-lock,html.km-lock body{overflow:hidden}
      #fpi-ov.km-overlay{
        padding:max(12px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));
        overscroll-behavior:contain
      }
      #fpi-ov .km-sheet{width:100%;max-width:432px;max-height:100%;min-height:0;padding:0 clamp(16px,5vw,23px) 20px;
        border-radius:23px;background:var(--c);color:var(--t);border-color:var(--l);font-size:15px;
        overscroll-behavior:contain;overflow-wrap:anywhere;-webkit-overflow-scrolling:touch;scrollbar-width:thin}
      .km-user,.km-list,.km-credits,.km-cast,.km-close{display:flex;align-items:center}
      .km-user{position:sticky;z-index:2;top:0;gap:12px;padding:13px 0;border-bottom:1px solid var(--l);background:var(--c)}
      .km-user .u-av{width:42px;height:42px;font-size:19px;box-shadow:none}
      .km-who{flex:1;min-width:0}
      .km-who b{font-size:17px;display:block;letter-spacing:-.025em;line-height:1.26}
      .km-who time,.km-who>span{display:block;color:var(--m);font-size:13px;margin-top:1px}
      .km-close,.km-cast{color:var(--b);font:inherit;background:none;border:0;cursor:pointer;min-height:44px;padding:0}
      .km-close{flex:none;justify-content:center;width:44px;margin-right:-10px}
      .km-sheet button:focus-visible{outline:2px solid var(--t);outline-offset:1px}
      .km-hero{margin:18px 0 15px;display:grid;grid-template-columns:42% minmax(0,1fr);gap:clamp(15px,5vw,25px);align-items:center}
      .km-art{width:100%;aspect-ratio:2/3;position:relative;overflow:hidden;border-radius:13px;display:grid;place-items:center;
        background:linear-gradient(155deg,var(--l),var(--bg));color:var(--m);font-size:40px;font-weight:700}
      .km-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
      .km-stack{display:grid;min-width:0;align-items:center}
      .km-score span,.km-list span{display:block;font-weight:540;line-height:1.25;color:var(--m);font-size:14px;letter-spacing:-.012em}
      .km-score b{display:block;font-size:clamp(30px,8.7vw,38px);font-weight:680;letter-spacing:-.035em;font-variant-numeric:tabular-nums;line-height:1.1;margin-top:3px}
      .km-single .km-score b{font-size:clamp(40px,12.4vw,55px);font-weight:710}
      .km-stack>:first-child{border-bottom:1px solid var(--l);padding-bottom:clamp(12px,3.8vw,19px)}
      .km-stack>:last-child{padding-top:clamp(12px,3.8vw,19px)}
      .km-list{gap:6px;justify-content:space-between}
      .km-list strong{display:block;font-size:clamp(14px,4vw,17px);font-weight:620;letter-spacing:-.027em;margin-top:3px;line-height:1.18}
      .km-sheet #km-title{font-size:clamp(21px,5.9vw,26px);font-weight:730;line-height:1.13;letter-spacing:-.035em;margin:0;text-wrap:balance}
      .km-meta,#km-names{font-size:15px;color:var(--m);margin:7px 0 0;line-height:1.4;letter-spacing:-.012em}
      .km-credits{justify-content:space-between;min-height:44px;gap:8px;color:var(--b);font-size:14px;letter-spacing:-.015em}
      .km-cast{margin-left:auto;gap:5px;font-weight:550;flex:none}
      .km-cast[aria-expanded=true] svg{transform:rotate(180deg)}
      #km-names{margin:0 0 13px;color:var(--b);font-size:14px}
      .km-sheet .wp-box{margin:7px 0 0;padding:15px 0 0;border:0;border-top:1px solid var(--l);border-radius:0}
      .km-sheet .wp-head{font-size:13px}
      .km-sheet .wp-head strong{font-size:15px;letter-spacing:-.02em}
      .km-sheet .wp-list{display:flex;flex-wrap:wrap;gap:9px}
      .km-sheet .wp-service{flex:0 0 44px;width:44px;height:44px}
      .km-sheet #fpi-reviews:not(:empty){border-top:1px solid var(--l);padding-top:13px;margin-top:17px}
      .km-sheet .frv-item{padding:5px 0;border:0}
      button.k-mark[aria-pressed=true],.fp-pending button.k-mark[aria-pressed=true]{border-color:transparent;background:var(--l);color:var(--t)}
      button.k-mark[aria-busy=true]{cursor:wait;opacity:.62}
      @media(max-width:365px){
        #fpi-ov .km-sheet{padding-inline:14px}
        .km-hero{grid-template-columns:40% minmax(0,1fr);gap:12px}
        .km-list strong{font-size:13px}.km-score span,.km-list span{font-size:13px}
        .km-credits,.km-meta,.km-sheet .wp-head strong{font-size:13px}
        .km-sheet .wp-head{font-size:12px}
        .km-user{padding-block:10px}
      }
      @media(max-height:460px){.km-user{position:static}.km-art{max-width:113px;justify-self:center}.km-hero{margin-top:12px}}
      .km-sheet .wp-box .wp-retry{flex:none;white-space:nowrap;overflow-wrap:normal}
      .km-sheet .wp-head a{flex:none;white-space:nowrap}
      @supports not (aspect-ratio:2/3){
        .km-art{display:block;height:0;padding-top:150%}
        .km-art span{position:absolute;inset:0;display:grid;place-items:center}
      }

      .del-box.fp-mod,.del-box.frv-mod{border-color:var(--l)}
      .fpi-top{display:flex;gap:14px;align-items:flex-start}
      .fpi-cov{width:92px;height:138px;border-radius:10px;overflow:hidden;flex:none;background:var(--l)}
      .fpi-cov img{width:100%;height:100%;object-fit:cover;display:block}
      .fpi-cov .ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:700;color:#fff}
      .fpi-info{min-width:0;flex:1}
      .fpi-info h2{margin:0 0 4px;font-size:19px;line-height:1.2}
      .fpi-info p{margin:0;font-size:13px;line-height:1.4}
      .fp-score-box{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px;padding:12px;border-radius:12px;background:var(--l)}
      .fp-sc-col{display:flex;flex-direction:column;gap:3px;min-width:0}
      .fp-sc-col small{font-size:11px;color:var(--m);font-weight:600}
      .fp-sc-col b{font-size:20px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
      .fp-diff{font-size:11px;font-weight:700;padding:2px 6px;border-radius:99px;background:var(--c);color:var(--m)}
      .fp-diff.pos{color:#22c55e}
      .fp-diff.neg{color:#ef4444}
      .frv-list{display:flex;flex-direction:column;gap:8px}
      #fpi-reviews:not(:empty){margin-top:12px}
      .frv-item{padding:10px 12px;border:1px solid var(--l);border-radius:12px;background:var(--c)}
      .frv-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .frv-hd .acc-item-tx small,.fp-sc-col small,.fpi-info{white-space:normal;overflow-wrap:anywhere}
      .frv-tx{margin:10px 0 0;padding-top:10px;border-top:1px solid var(--l);font-size:14px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--t)}
      .reviews-more summary{display:flex;align-items:center;justify-content:center;gap:9px;min-height:40px;padding:8px;border-radius:11px;background:var(--l);color:var(--t);font-size:13px;font-weight:600;cursor:pointer;list-style:none}
      .reviews-more summary::-webkit-details-marker{display:none}
      .reviews-more:not([open]) summary span:last-child,.reviews-more[open] summary span:first-child,.frv-list.show-all .frv-hd button{display:none}
      .frv-list.show-all .frv-tx[hidden]{display:block}
      .reviews-more .frv-item{margin-top:8px}
      .btn-danger{width:100%;height:44px;border:1px solid #dc2626;border-radius:12px;background:#dc2626;color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:background .15s,transform .15s}
      .btn-danger:hover{background:#b91c1c;border-color:#b91c1c}
      .btn-danger:active{transform:scale(.98)}
      .btn-danger:disabled{opacity:.65;cursor:default}
      .del-ov{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.64);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
      .del-box{width:100%;max-width:410px;background:var(--c);border:1px solid rgba(220,38,38,.55);border-radius:18px;padding:20px;box-shadow:0 20px 50px #0009;max-height:90vh;overflow-y:auto}
      .del-ti{margin:0;font-size:20px;color:#ef4444}
      .bk-box{border-color:var(--l)}
      .bk-ti{margin:0;font-size:20px;color:var(--t)}
      #to{z-index:120}
      .del-ok{margin:8px 0 0;font-size:12px;color:#22c55e;font-weight:600}
      .del-sep{height:1px;background:var(--l);margin:14px 0}
      .tb .tag[data-k]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;cursor:pointer}
      .tag.tph{background:transparent;border:2px dashed var(--m);box-sizing:border-box;padding:0}
      .tag.dragc{position:fixed;margin:0;z-index:40;pointer-events:none;transform:scale(1.08);box-shadow:0 8px 22px #0006}
      .tag.ed{padding:0 6px}
      .sh .tb .tag input.te{font:inherit;color:inherit;background:transparent;border:0;outline:0;padding:5px 6px;margin:0;min-width:0;width:auto;flex:none;border-radius:99px}
      .sh .feature-head .ttl:focus{border-bottom:0;box-shadow:inset 0 -2px var(--a)}
      .sh .media-type{margin:0 0 16px}
      .movie-status{border:0;min-width:0;margin:12px 0 0;padding:0}
      .movie-status legend{padding:0;margin-bottom:6px;color:var(--m);font-size:13px}
      .status-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      .status-choices button{
        appearance:none;min-height:44px;padding:9px 4px;cursor:pointer;
        background:var(--l);color:var(--t);border:1px solid transparent;border-radius:12px;
        font:inherit;font-size:15px;font-weight:600
      }
      .status-choices button:disabled{opacity:1;color:var(--m);-webkit-text-fill-color:currentColor;cursor:default}
      .status-choices button[aria-pressed=true]{background:#fff;color:#111113;border-color:#0002}
      .status-choices button:focus-visible{outline:2px solid var(--t);outline-offset:2px}
      #status-help{font-size:12px;color:var(--m);margin:6px 0 0}
      .sh .season-summary{
        display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;
        margin:20px auto 16px;text-align:center
      }
      .season-summary dt{font-size:13px;font-weight:500;line-height:1.3;color:var(--m)}
      .season-summary dd{
        margin:4px 0 0;color:var(--t);font-size:clamp(30px,8.5vw,36px);
        font-weight:650;line-height:1.1;letter-spacing:-.055em;font-variant-numeric:tabular-nums
      }
      .sh .se{padding:0;margin:8px 0}
      .se summary{display:flex;gap:10px;align-items:center;min-height:52px;padding:12px 14px;cursor:pointer;list-style:none;border-radius:14px}
      .se summary::-webkit-details-marker{display:none}
      .se summary b{font-size:15px;font-weight:600}
      .se summary small{margin-left:auto;color:var(--m);font-variant-numeric:tabular-nums;font-size:13px}
      .se summary::after{content:"";flex:none;width:7px;height:7px;margin:0 3px 4px 2px;border:solid var(--m);border-width:0 1.8px 1.8px 0;transform:rotate(45deg)}
      .se[open] summary::after{transform:rotate(225deg);margin-block:4px 0}
      .se summary:focus-visible{outline:2px solid var(--t);outline-offset:2px}
      .season-body{padding:0 12px 12px;border-top:1px solid var(--l)}
      #season-list .row2 label{min-width:0}
      #season-list input{font-size:16px}
      .season-body .ep{font-size:14px}
      @media(min-width:601px){
        .sh .media-type{max-width:320px}
      }
      .sh .feature-head{display:grid;grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:"title score actions" "media media media";align-items:center;gap:14px;margin:0 0 12px}
      .feature-info{grid-area:title;min-width:0}
      .feature-head .hd{grid-area:actions;gap:8px;justify-content:flex-end}
      .sh .feature-head .ttl{margin:0}
      .feature-head .hd button{cursor:pointer;flex:none}
      .sh .feature-score{
        grid-area:score;justify-self:end;min-width:0;width:116px;height:62px;
        margin:0;padding:0;border:0;border-radius:12px;outline:0;box-shadow:none;
        -webkit-appearance:none;appearance:none;background:transparent;color:var(--t);
        font:inherit;font-size:48px;font-weight:650;line-height:1.1;
        font-variant-numeric:tabular-nums;letter-spacing:-.055em;text-align:center;
        caret-color:var(--t);-webkit-tap-highlight-color:transparent
      }
      .sh .feature-score.wide{font-size:38px}
      .sh .feature-score:placeholder-shown{
        background:var(--c);outline:1.5px dashed var(--m);outline-offset:-2px;
        font-size:17px;font-weight:500;letter-spacing:normal
      }
      .sh .feature-score::placeholder{color:var(--m);opacity:1}
      .sh .feature-score:focus:placeholder-shown{outline-color:var(--t)}
      .sh .feature-score:focus::placeholder{opacity:0}
      #tr-sound{display:grid;place-items:center;background:var(--l);color:var(--t);border:0;border-radius:50%;width:34px;height:34px;padding:0}
      #tr-sound[hidden]{display:none}
      #tr-sound svg{display:block;width:18px;height:18px}
      .sh .cvr{grid-area:media;--poster-gap:clamp(12px,1.5vw,18px);--tr-ratio:1.77777778;gap:var(--poster-gap);align-items:stretch;width:100%;margin:0 auto;max-width:calc(max(200px,72vh) * (var(--tr-ratio) + 0.66666667) + var(--poster-gap));max-width:calc(max(200px,72svh) * (var(--tr-ratio) + 0.66666667) + var(--poster-gap))}
      .sh .cvr .pw{flex:none;width:calc((100% - var(--poster-gap)) / (1 + var(--tr-ratio) * 1.5))}
      .sh .cvr .pv{width:100%;height:auto;aspect-ratio:2/3;border-radius:14px}
      .sh .cvr:not(:has(.trw)){margin-inline:0}
      .sh .cvr:not(:has(.trw)) .pw{max-width:180px}
      .sh .trw{position:relative;min-width:0;flex:1;align-self:stretch;border-radius:14px;overflow:hidden;background:var(--c)}
      .sh .trw iframe{position:absolute;inset:0;display:block;width:100%;height:100%;border:0;background:#000}
      .sh .trw[data-tap]{cursor:pointer;outline-offset:3px}
      .sh .trw[data-tap]:focus-visible{outline:2px solid var(--t)}
      .tr-note{grid-column:1/-1}
      .tr-note{display:flex;align-items:center;justify-content:flex-end;gap:8px;font-size:12px;color:var(--m);margin:-4px 0 0;line-height:1.35}
      .tr-note button,.wp-retry{border:0;background:transparent;padding:5px;font:inherit;color:var(--t);cursor:pointer}
      @media(max-width:600px){
        .sh .feature-head{
          --cover-width:clamp(98px,32vw,156px);--head-gap:clamp(12px,4vw,18px);
          grid-template-columns:var(--cover-width) minmax(0,1fr);
          grid-template-areas:"cover actions" "cover title" "cover score" "media media";
          grid-template-rows:auto 1fr auto auto;column-gap:var(--head-gap);row-gap:0
        }
        .sh .feature-head:not(:has(.trw)){grid-template-areas:"cover actions" "cover title" "cover score";grid-template-rows:auto 1fr auto}
        .sh .feature-info{padding:7px 0 4px}
        .sh .feature-head .ttl{font-size:clamp(20px,5.8vw,26px);overflow-wrap:anywhere;letter-spacing:-.025em}
        .sh .feature-head .tmdb-dd{left:calc(-1 * (var(--cover-width) + var(--head-gap)));right:auto;width:calc(100vw - 32px)}
        .sh .feature-score{width:clamp(94px,29vw,140px);height:clamp(56px,18vw,82px);font-size:clamp(44px,14vw,68px)}
        .sh .feature-score.wide{font-size:clamp(32px,10.4vw,50px)}

        .sh .cvr{display:contents}
        .sh .cvr .pw{grid-area:cover;width:100%;align-self:center}
        .sh .cvr .pv{border-radius:11px}
        .sh .trw{grid-area:media;margin-top:14px;align-self:center;justify-self:center;flex:none;width:calc(100% + 32px);max-width:calc(max(200px,72svh) * var(--tr-ratio));height:calc(100vw / var(--tr-ratio));max-height:max(200px,72svh);border-radius:0}
        .sh .cvr.online .trw{min-height:200px}
        .sh .feature-head .tr-note{margin-top:8px}
      }
      @media(max-width:360px){
        .feature-head .hd{gap:6px}
        .feature-head .hd button,#tr-sound{width:32px;height:32px}
      }


      .wp-credit{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--m);margin-top:10px}
      .wp-credit a{display:inline-flex;align-items:center;gap:6px;min-height:36px;color:var(--t);text-decoration:none}
      .wp-credit img{width:30px;height:30px;border-radius:7px}
/* v99.2 · Compartir */
.kd-actions .ks-trigger{margin-left:auto;margin-right:8px}
#m .kd-actions .ks-trigger,.km-sheet .ks-trigger,.fp-mod .ks-trigger,.feature-head .ks-trigger{
  display:inline-grid;place-items:center;min-height:44px;min-width:44px;padding:0;border:1px solid #0001;
  background:#fff;color:#16161a;box-shadow:0 2px 9px #0002;cursor:pointer;flex:none;border-radius:50%;pointer-events:auto}
.kd-actions .ks-trigger:last-child{margin-right:0}
.fp-mod .ks-inline{display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:12px}
#ks-sheet{--ks-panel:var(--c);--ks-soft:var(--l);--ks-p:clamp(16px,4.7vw,24px);
  position:fixed;inset:auto 0 0;margin:0 auto;width:min(100%,476px);max-width:100%;
  max-height:calc(100vh - 16px);max-height:calc(100dvh - max(14px,env(safe-area-inset-top,0px)));
  background:var(--ks-panel);color:var(--t);border:1px solid #8883;border-bottom:none;
  border-radius:27px 27px 0 0;box-shadow:0 14px 80px #0004;overscroll-behavior:contain;
  padding:0 var(--ks-p) calc(18px + env(safe-area-inset-bottom,0px));overflow:auto;
  font:16px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
#ks-sheet::backdrop{background:rgba(0,0,0,.62)}
#ks-sheet [hidden]{display:none!important}
#ks-sheet :is(a,button),#ks-save{cursor:pointer;font:inherit;border:0;text-decoration:none;
  color:inherit;background:none;padding:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#ks-sheet :is(a,button):focus-visible,#ks-save:focus-visible{outline:2px solid #7299ed;outline-offset:1px}
#ks-sheet :is(a,button):active,#ks-save:active{opacity:.74}
#ks-sheet button:disabled,#ks-save:disabled{opacity:.55;cursor:default}
#ks-sheet :is(h2,h3,p){margin:0;color:inherit}
#ks-sheet h2{font-size:clamp(20px,5.6vw,24px);letter-spacing:-.04em;font-weight:720;flex:1}
#ks-sheet .ks-head{display:flex;gap:10px;align-items:center;padding:19px 0 10px;position:sticky;top:0;background:var(--ks-panel);z-index:1}
#ks-sheet .ks-head:before{content:"";position:absolute;top:8px;left:calc(50% - 19px);width:38px;height:4px;background:#8887;border-radius:9px}
#ks-sheet .ks-circle{display:grid;place-items:center;flex:none;width:44px;height:44px;border-radius:50%;background:var(--ks-soft)}
#ks-sheet .ks-film{display:flex;align-items:center;gap:14px;padding:2px 0 18px;overflow-wrap:anywhere}
#ks-sheet .ks-film>div{flex:1;min-width:0}
#ks-sheet .ks-film img{width:50px;height:75px;flex:none;object-fit:cover;border-radius:7px;box-shadow:0 0 0 1px #8883}
#ks-sheet .ks-film b{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:18px;line-height:1.16;letter-spacing:-.025em}
#ks-sheet small{display:block;color:var(--m);margin-top:5px;font-size:14px}
#ks-sheet .ks-cta,#ks-save{
  display:flex;align-items:center;width:100%;gap:12px;padding:13px 15px;min-height:50px;
  background:var(--ks-soft);border-radius:16px;text-align:left;font-weight:550;justify-content:space-between}
#ks-sheet .ks-targets{display:flex;align-items:center;justify-content:space-evenly;gap:8px;
  padding:21px 0 5px;border-top:1px solid #8884}
#ks-sheet .ks-ico{width:clamp(48px,15vw,60px);min-width:44px;aspect-ratio:1;border-radius:28%;color:white;
  display:grid;place-items:center;box-shadow:inset 0 0 0 1px #8882;transition:transform .15s ease}
#ks-sheet .ks-wa{background:linear-gradient(#48df65,#0daf3a)}
#ks-sheet .ks-insta{background:radial-gradient(circle at 20% 108%,#ffd677 12%,#f4493e 35%,transparent 59%),linear-gradient(25deg,#f50058 25%,#bb00af 63%,#444ce2)}
#ks-sheet .ks-x{background:#050506}
#ks-sheet .ks-link{background:var(--ks-soft);color:var(--t)}
#ks-sheet .ks-link svg{width:26px;height:26px}
@media(prefers-reduced-motion:no-preference){#ks-sheet .ks-ico:active{transform:scale(.94)}}
#ks-sheet .ks-note,#ks-sheet .ks-feedback,#ks-public-note{font-size:13px;margin:12px 0 0;line-height:1.4;color:var(--m);text-align:center;text-wrap:pretty}
#ks-sheet .ks-feedback{color:var(--t);font-weight:550}
#ks-sheet .ks-feedback:empty,#ks-public-note:empty{display:none}
#ks-sheet .ks-cta,#ks-save{background:var(--a);color:var(--on);margin-top:13px;justify-content:center;text-align:center;font-weight:650}
#ks-sheet .ks-insta[aria-busy="true"]{opacity:.68}
#ks-sheet .ks-story-result{display:flex;justify-content:center;margin-top:16px}
#ks-sheet .ks-story-result img{display:block;width:auto;height:clamp(155px,35dvh,340px);aspect-ratio:9/16;
  border-radius:12px;box-shadow:0 0 0 1px #8883;user-select:auto;-webkit-user-select:auto;-webkit-touch-callout:default}
#ks-sheet .ks-feedback a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;
  padding:0 22px;margin-top:10px;font-size:15px;font-weight:650;border-radius:22px;background:var(--a);color:var(--on)}
#ks-sheet .ks-feedback a{max-width:100%;padding:8px 16px;box-sizing:border-box;line-height:1.2}
#ks-sheet .ks-raw{margin-top:10px;font-size:16px}
#ks-save{margin:0;border-radius:14px}
#ks-public-note{margin-top:7px}
html.ks-lock{overflow:hidden}
@media(min-width:650px){#ks-sheet{inset:0;margin:auto;border-radius:26px;border:1px solid #8883;max-height:94dvh}#ks-sheet .ks-head:before{display:none}}
@media(max-height:700px){#ks-sheet .ks-head{padding-block:13px 7px}}
@media(prefers-reduced-motion:no-preference){#ks-sheet[open]{animation:ks-enter .21s ease-out}@keyframes ks-enter{from{transform:translateY(25px);opacity:0}}}
#m .kd-facts{overflow-wrap:anywhere}
@media(max-width:370px){.feature-head .hd .ks-trigger{min-width:36px;min-height:36px}.feature-head .hd .ks-trigger svg{width:19px}}

      /* v90. Ficha de lectura de la biblioteca personal. */
      html.kd-lock{overflow:hidden;overscroll-behavior:none}
      #m.kd-modal:not(:empty),#vw:not(:empty){top:0;left:0;right:0;bottom:0}
      #m.kd-modal:not(:empty){overscroll-behavior:contain}
      #m.kd-reading{background:var(--bg);color:var(--t);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
      #m .kd-sheet.sh{
        --edge:max(17px,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px));
        max-width:860px;margin:0 auto;border-radius:0;min-height:100%;
        padding:0 0 calc(25px + env(safe-area-inset-bottom,0px));background:var(--bg)
      }
      .kd-hero{position:relative;isolation:isolate;width:100%;height:calc(68px + env(safe-area-inset-top,0px));background:var(--bg);color:var(--t)}
      .kd-hero.kd-wide{height:auto;aspect-ratio:var(--hero-ratio,1.777778);max-height:62dvh;min-height:150px;background:#09090a;color:#fff}
      .kd-hero.kd-wide:has(.online){min-height:200px}
      #m .kd-hero .cvr{position:absolute;top:0;left:0;right:0;bottom:0;height:100%;display:block;max-width:none;padding:0;width:100%;margin:0}
      #m .kd-hero .trw{position:relative;margin:0;width:100%;height:100%;max-width:none;min-height:0;max-height:none;border-radius:0;background:#111}
      #m .kd-hero .trw>img,#m .kd-hero .trw>video,#m .kd-hero .trw>iframe{top:0;left:0;right:0;bottom:0}
      #m .kd-hero .trw>video{object-fit:contain}
      #m .kd-hero .trw>.tr-soft{filter:blur(16px);transform:scale(1.11);opacity:.52}
      .kd-wide::after{content:"";position:absolute;top:0;left:0;right:0;bottom:-1px;z-index:1;pointer-events:none;background:linear-gradient(to bottom,#0006,transparent 34%,transparent 75%,var(--bg))}
      .kd-actions{position:absolute;z-index:2;display:flex;align-items:center;justify-content:space-between;pointer-events:none;left:var(--edge);right:var(--edge);top:calc(10px + env(safe-area-inset-top,0px))}
      .kd-round,#m .kd-hero #tr-sound,#m .kd-cancel{border:0;display:inline-flex;justify-content:center;align-items:center;background:var(--c);color:var(--t);font:inherit;font-weight:600;font-size:15px;cursor:pointer;min-height:44px;min-width:44px;border-radius:50%;padding:0;pointer-events:auto}
      .kd-round svg{flex:none}
      .kd-wide .kd-round,#m .kd-wide #tr-sound,#vw .kd-round{background:rgba(22,22,25,.72);color:#fff;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
      .kd-round:active,#kd-poster:active,#m .kd-cancel:active{opacity:.76}
      .kd-sheet button,.kd-sheet a,#m .kd-cancel{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
      #m #kd-edit,#m .kd-cancel{border-radius:23px;padding:0 16px}
      #kd-edit svg{margin-right:7px;width:17px;height:17px}
      #m .kd-cancel{width:auto;height:auto;font-size:14px;background:var(--l)}
      #m.kd-modal:not(.kd-reading)>.sh{margin-top:max(6vh,env(safe-area-inset-top,0px))}
      #m .kd-hero #tr-sound{position:absolute;z-index:2;right:var(--edge);bottom:22px}
      #m .kd-hero #tr-sound[hidden]{display:none}
      #vw .kd-dismiss{position:absolute;right:max(16px,env(safe-area-inset-right,0px));top:calc(12px + env(safe-area-inset-top,0px));z-index:1}
      .kd-content{position:relative;padding:0 var(--edge)}
      .kd-summary{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:start;min-width:0;margin:6px 0 20px}
      #kd-poster{grid-column:1;grid-row:1;width:clamp(89px,29vw,166px);aspect-ratio:2/3;padding:0;margin:0 clamp(12px,4vw,25px) 0 0;border-radius:12px;flex:none;cursor:zoom-in;display:block;position:relative;overflow:hidden;background:var(--c);border:1px solid #8886}
      #kd-poster img{display:block;width:100%;height:auto;aspect-ratio:2/3;object-fit:cover}
      .kd-wide+.kd-content #kd-poster{margin-top:calc(-1 * clamp(39px,12vw,76px))}
      .kd-description{grid-column:2;grid-row:1;min-width:0;align-self:center;overflow-wrap:anywhere}
      #m .kd-description h2{margin:0;font-size:clamp(22px,6.45vw,36px);line-height:1.09;letter-spacing:-.043em;font-weight:740;text-wrap:balance}
      .kd-description p{margin:6px 0 0;font-size:clamp(14px,3.8vw,16px);color:var(--b);line-height:1.36}
      .kd-facts{display:flex;align-items:center;flex-wrap:wrap;row-gap:5px;margin-top:12px;font-size:clamp(13px,3.6vw,16px)}
      .kd-rating,.kd-status{display:inline-flex;align-items:center}
      .kd-rating{margin:0 10px 0 0}
      .kd-rating b{font-size:clamp(26px,7vw,37px);letter-spacing:-.045em;line-height:1.08;font-variant-numeric:tabular-nums}
      .kd-rating span{margin-left:8px;color:var(--b);white-space:nowrap}
      .kd-status{white-space:nowrap}
      .kd-rating+.kd-status{padding-left:11px;border-left:1px solid var(--m)}
      .kd-status svg{margin-right:5px}
      #m .kd-section{margin:0;padding:17px 0 18px;border:0;border-top:1px solid var(--l);border-radius:0;background:transparent}
      #m .kd-section h3,#m .kd-section .wp-head strong{font:inherit;font-size:clamp(18px,4.8vw,22px);font-weight:680;line-height:1.25;letter-spacing:-.025em;margin:0}
      #m .kd-section .wp-head{font-size:13px}
      #m .kd-section .wp-head a{min-height:34px}
      #m .kd-section .wp-head strong span{color:var(--m);font-size:.77em;font-weight:450;letter-spacing:0}
      #m .kd-section .wp-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px 10px;margin-top:11px}
      #m .kd-section .wp-service{display:flex;align-items:center;justify-content:flex-start;background:none;box-shadow:none;width:100%;height:auto;min-height:44px;aspect-ratio:auto;line-height:1.22;border-radius:8px}
      #m .kd-brand{position:relative;display:grid;place-items:center;flex:none;margin-right:9px;width:38px;height:38px;border-radius:10px;background:var(--l);overflow:hidden}
      .kd-brand:empty::before{content:attr(data-initial)}
      #m .kd-brand img{top:0;left:0}
      .kd-brand+span{min-width:0;overflow-wrap:anywhere}
      .kd-brand+span b{display:block;font-size:15px;font-weight:550;letter-spacing:-.02em}
      .kd-brand+span small{display:block;margin-top:3px;color:var(--m);font-size:12px;font-weight:450}
      #m .kd-people{display:flex;list-style:none;padding:3px 0 6px;margin:11px 0 -4px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x proximity;scrollbar-width:thin;scrollbar-color:var(--l) transparent}
      .kd-people li{scroll-snap-align:start;flex:0 0 min(33.333%,136px);min-width:0;font-size:clamp(13px,3.52vw,15px);text-align:center;line-height:1.2;overflow-wrap:anywhere;letter-spacing:-.02em}
      .kd-people li b{font-weight:600;display:block;padding-inline:2px}
      .kd-people small{display:block;font-size:13px;margin-top:4px;color:var(--m)}
      .kd-face{position:relative;display:grid;place-items:center;width:clamp(68px,21vw,100px);height:clamp(68px,21vw,100px);border-radius:50%;overflow:hidden;margin:0 auto 10px;color:var(--b);background:var(--c);border:1px solid var(--l);font-weight:540;font-size:22px}
      .kd-face img{position:absolute;top:0;left:0;display:block;width:100%;height:100%;object-fit:cover;object-position:50% 25%;filter:grayscale(100%)}
      #m #kd-seasons:empty{display:none}
      #m #kd-seasons{padding-bottom:10px}
      #kd-seasons header,#kd-seasons summary,.kd-season-empty,#kd-seasons li{display:flex;align-items:center;line-height:1.35;font-variant-numeric:tabular-nums}
      #kd-seasons header{justify-content:space-between;margin-bottom:9px}
      #kd-seasons header span,#kd-seasons small{font-size:13px;color:var(--m);font-weight:400}
      #kd-seasons summary,.kd-season-empty{min-height:48px;list-style:none;padding:9px 0;font-weight:550;font-size:15px}
      #kd-seasons summary{cursor:pointer;touch-action:manipulation}
      #kd-seasons summary::-webkit-details-marker{display:none}
      #kd-seasons summary:after{content:'';border:solid var(--m);border-width:0 1.5px 1.5px 0;transform:rotate(45deg);width:7px;height:7px;margin:0 4px 4px 11px;flex-shrink:0}
      #kd-seasons details[open] summary:after{transform:rotate(225deg);margin:4px 4px 0 11px}
      #kd-seasons small{margin-left:auto;padding-left:4px}
      #kd-seasons details+details,#kd-seasons details+.kd-season-empty,#kd-seasons .kd-season-empty+*{border-top:1px solid var(--l)}
      #kd-seasons ol{margin:0 0 12px;padding:5px 14px;list-style:none;background:var(--c);border-radius:13px}
      #kd-seasons li{min-height:38px;justify-content:space-between;color:var(--b);font-size:14px}
      #kd-seasons li+li{border-top:1px solid var(--l)}
      #kd-seasons li b{font-weight:600;color:var(--t)}
      .kd-season-grade{margin-left:9px;font-weight:650;min-width:2.1em;text-align:right}
      @media(max-width:360px){#kd-seasons summary,.kd-season-empty{font-size:14px}#kd-seasons small{font-size:12px}}

      #kd-seasons .kr-season,#kd-seasons li{display:block}
      #kd-seasons .kr-season{padding:0 12px 4px}
      #kd-seasons .kr-tap{width:100%;min-height:45px;padding:0;display:flex;align-items:center;justify-content:space-between;border:0;color:var(--t);background:none;cursor:pointer;text-align:left;font:inherit;font-size:14px}
      #kd-seasons .kr-tap[hidden]{display:none}
      #kd-seasons .kr-season .kr-tap{font-weight:600}
      #kd-seasons .kr-tap:active{opacity:.62}
      #kd-seasons .kr-score{font-variant-numeric:tabular-nums;font-weight:650;display:inline-flex;align-items:center}
      #kd-seasons .kr-score svg{width:14px;height:14px;margin-left:8px;color:var(--m)}
      #kd-seasons .kr-muted{font-weight:500;color:var(--b);font-size:13px}
      #kd-seasons ol:empty{display:none}
      #kr-form{padding:12px 0 10px;display:block;width:100%;scroll-margin-block:22px}
      #m #kr-form label{margin:0 0 10px;color:var(--t);font-size:14px;font-weight:600}
      #kr-form .kr-fields{display:grid;grid-template-columns:minmax(62px,1fr) auto auto;gap:6px;align-items:center}
      #m #kr-form button,#m #kr-form input{border:0;border-radius:10px;font:inherit;font-weight:600;font-size:14px;cursor:pointer;min-height:44px;background:var(--l);color:var(--t);padding:0 10px;margin:0}
      #m #kr-form input{font-size:19px;width:100%;min-width:0;text-align:center;padding:0 3px;cursor:text}
      #m #kr-form .kr-ok{background:var(--a);color:var(--on)}
      #m #kr-form .kr-clear{font-size:13px;background:none;color:var(--b);padding:0;min-height:40px}
      #kr-feedback:not(:empty){font-size:13px;line-height:1.35;color:var(--b);margin:8px 0 0}
      @media(max-width:370px){#m #kr-form button{font-size:13px;padding:0 7px}}
      #news .news-episode{font-size:13px;color:var(--b);font-weight:550;margin-top:5px}

      .kd-review p{margin:9px 0 0;font-size:16px;line-height:1.48;color:var(--t);white-space:pre-wrap;overflow-wrap:anywhere}
      .kd-media-links:not(:empty){margin:0 0 15px}
      #m .kd-media-links>*{margin:4px 0}
      .kd-sheet :focus-visible,#m .kd-cancel:focus-visible,#vw .kd-dismiss:focus-visible{outline:2px solid currentColor;outline-offset:2px}
      @media(min-width:700px){
        #m .kd-sheet.sh{--edge:28px}
        #m .kd-section .wp-list{grid-template-columns:repeat(3,minmax(0,1fr))}
        #m.kd-reading{background:var(--c)}
        #m .kd-sheet{min-height:100vh}
        .kd-summary{margin-bottom:26px}
        .kd-review p{font-size:17px}
      }
      @media(max-width:375px){
        #m .kd-sheet.sh{--edge:13px}
        #m .kd-cancel{padding:0 12px}
        .kd-rating{margin-right:7px}
        .kd-rating+.kd-status{padding-left:7px}
        .kd-rating b{font-size:25px}
        .kd-status svg{width:16px;margin-right:3px}
        #m .kd-brand{width:33px;height:33px;margin-right:7px}
        .kd-brand+span b{font-size:14px}
      }
      .wp-box:empty{display:none}
      .wp-box{margin:12px 0 14px;padding:12px 13px;background:var(--c);border-radius:14px;border:1px solid var(--l);color:var(--t);font-size:13px}
      .wp-head,.wp-list{display:flex;align-items:center}
      .wp-head{justify-content:space-between;gap:8px;color:var(--m);font-size:12px}
      .wp-head strong{font-size:13px;color:var(--t);font-weight:620}
      .wp-head a{display:inline-flex;align-items:center;gap:3px;color:inherit;text-decoration:none}
      .wp-head a:hover{text-decoration:underline}
      .wp-list{gap:10px;flex-wrap:wrap;margin-top:11px}
      .wp-service{position:relative;width:42px;height:42px;display:grid;place-items:center;flex:none;border-radius:11px;background:var(--l);text-decoration:none;font-size:16px;font-weight:650;color:var(--t);box-shadow:0 1px 3px #0001}
      .wp-service:empty::before{content:attr(data-initial)}
      .wp-service img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block;border-radius:inherit}
      .wp-service:hover,.wp-service:focus-visible{outline:2px solid var(--t);outline-offset:2px}
      .wp-service:active{opacity:.75}
      .wp-empty{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:6px 0 0;color:var(--m);font-size:12px}
      .wp-box .wp-retry{font-size:12px;padding:6px 0 6px 4px;min-height:36px;font-weight:600;cursor:pointer}
      .wp-mode{width:100%;background:var(--bg);color:var(--t);font:inherit;padding:9px;border-radius:10px;border:1px solid var(--l);margin-top:7px}
      .sh .trw[data-tap]:empty::before{content:attr(data-caption);position:absolute;inset:0;display:grid;place-items:center;background:var(--c);color:var(--t);font-size:14px}
      @media(max-width:440px){
        .wp-box{padding:10px 11px}
        .wp-list{flex-wrap:nowrap;gap:clamp(5px,1.9vw,9px)}
        .wp-service{flex:0 1 40px;min-width:0;height:auto;aspect-ratio:1;border-radius:10px}
      }
      .sh .trw img,.sh .trw video{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover}
      .sh .trw .tr-soft{object-position:center 33%}
      .sh .trw video{background:#000;object-fit:contain;opacity:0;cursor:pointer;touch-action:pan-y pinch-zoom;-webkit-tap-highlight-color:transparent}
      .sh .trw[data-ready] video{opacity:1}
      .sh .trw[data-ready] img{display:none}
      .sh .trw video:focus-visible{outline:2px solid var(--t);outline-offset:-3px}
      .sh .trw video::-webkit-media-controls,.sh .trw video::-webkit-media-controls-start-playback-button{display:none!important}
      .sh .ag-row{display:grid;grid-template-columns:86px minmax(0,1fr);gap:10px;margin-top:12px;align-items:start}
      .sh .ag-col{display:flex;flex-direction:column;min-width:0}
      .sh .ag-lbl{font-size:13px;color:var(--m);margin:0 0 4px;line-height:1.2}
      .sh .ay-box,.sh .gtb{box-sizing:border-box;width:100%;min-height:44px;margin:0;border:1px solid var(--l);border-radius:12px;background:var(--c);display:flex;align-items:center}
      .sh .ay-box{padding:5px 10px;justify-content:center;text-align:center;color:var(--t);font-size:15px;user-select:none;-webkit-user-select:none;cursor:default}
      .sh .gtb{padding:5px 8px;flex-wrap:wrap;gap:5px;cursor:pointer}
      .sh .gtb #tgg{display:contents}
      .sh .gtb .tag{max-width:100%;overflow-wrap:anywhere}
      .sh .gtb .tag button{flex:none}
      .sh .gtb .gadd{border:0;background:transparent;color:var(--m);font:inherit;font-size:18px;font-weight:600;padding:0 6px;margin:0;height:28px;line-height:28px;flex:none;cursor:pointer}
      .gm{position:fixed;z-index:65;box-sizing:border-box;background:var(--c);border:1px solid var(--l);border-radius:14px;box-shadow:0 10px 28px #0006;padding:8px;overflow:hidden}
      .gm-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 4px 6px}
      .gm-lb{font-size:11px;color:var(--m);padding:2px 4px 6px;font-weight:600;text-transform:uppercase;letter-spacing:.03em}
      .gm-bk{border:0;background:none;color:var(--m);font:inherit;font-size:13px;padding:4px 6px;border-radius:8px;display:inline-flex;align-items:center;gap:4px;cursor:pointer}
      .gm-bk:hover{background:var(--l)}
      .gm-cats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
      .gm-cat{border:1px solid var(--l);background:var(--c);color:var(--t);font:inherit;font-size:13px;padding:9px 10px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer;text-align:left;min-width:0}
      .gm-cat span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .gm-cat:hover{background:var(--l)}
      .gm-cat small{font-size:12px;color:var(--m);flex:none}
      .gm-ls{display:flex;flex-wrap:wrap;gap:6px;max-height:210px;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px}
      .gm-it{border:1px solid var(--l);background:var(--c);color:var(--t);font:inherit;font-size:13px;padding:6px 11px;border-radius:99px;display:inline-flex;align-items:center;gap:5px;cursor:pointer;white-space:nowrap}
      .gm-it:hover{background:var(--l)}
      .gm-it.on{background:linear-gradient(90deg,var(--a),var(--b));color:var(--on);border-color:transparent;font-weight:600}
      .tm{position:fixed;z-index:50;min-width:190px;background:var(--c);border:1px solid var(--l);border-radius:12px;box-shadow:0 8px 24px #0005;overflow:hidden}
      .tm button{display:flex;justify-content:space-between;align-items:center;width:100%;padding:12px 14px;border:0;background:none;color:var(--t);font:inherit;font-size:14px;text-align:left}
      .tm button+button{border-top:1px solid var(--l)}
    `;
    document.head.appendChild(st);
  }
}
ISTY();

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
function shelfIcon(content, size=21) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
}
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
function paintRows(host, list, draw, className, prefix='', pageSize=innerWidth<700?16:36) {
  stopListWork();
  const scope=shelfKey(), owner=curUser.id;
  const previous=host.querySelector('[data-kino-rows]');
  const keep=previous && previous.kinoScope===scope && previous.kinoOwner===owner && scrollY>innerHeight;
  const initial=keep?Math.max(pageSize,previous.childElementCount):pageSize;
  const count=Math.min(initial,list.length);
  const html=draw(list.slice(0,count),0);
  const markup=prefix+'<div class="'+className+'" data-kino-rows>'+html+'</div>';
  if (!previous || previous.kinoOwner!==owner || previous.kinoScope!==scope ||
      previous.kinoMarkup!==markup || previous.childElementCount!==count) {
    host.innerHTML=markup;
  } else host.querySelector('[data-kino-more]')?.remove();
  const box=host.querySelector('[data-kino-rows]');
  box.kinoScope=scope;
  box.kinoOwner=owner;
  // Solo se compara el primer bloque para no duplicar bibliotecas en memoria.
  box.kinoMarkup=count<=pageSize && markup.length<100000 && className!=='ks-people-list'?markup:null;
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
    shown=Math.min(start+pageSize,list.length);
    box.insertAdjacentHTML('beforeend',draw(list.slice(start,shown),start));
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
        <img class="lg k" alt="" src="assets/logo-dark.png">
        <img class="lg w" alt="" src="assets/logo-light.png">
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
  let seasons = Array.isArray(x.seasons) ? x.seasons : [];
  let tot = seasons.reduce((a, s) => a + (Array.isArray(s.eps) ? s.eps.length : 0), 0);
  let done = seasons.reduce((a, s) => a + (Array.isArray(s.eps) ? s.eps.filter(e => e.s != null).length : 0), 0);
  return tot > 0 ? `<i class="tg">${done}/${tot} ep.</i>` : '<i class="tg">Viendo</i>';
};

function paintOwnShelf() {
  let effType = f;
  let curSort = sortBy[effType] || 'new';
  sort = curSort;

  let L = D.filter(x =>
    matchTab(x) && platformMatches(x) &&
    (effType == 'all' || x.type == effType) &&
    (!gf || mainGenre(x).toLowerCase() === gf.toLowerCase()) &&
    yearMatches(x.year,yf) &&
    (!q || shelfText(x).includes(q))
  );

  const sortScores=(curSort==='top'||curSort==='bot')?new Map(L.map(item=>[item,sc(item)])):null;
  L.sort(
    curSort == 'top' ? (a, b) => (sortScores.get(b) ?? -1) - (sortScores.get(a) ?? -1) || (a.ro ?? 1e9) - (b.ro ?? 1e9) || b.t - a.t :
    curSort == 'bot' ? (a, b) => (sortScores.get(a) ?? 99) - (sortScores.get(b) ?? 99) || a.title.localeCompare(b.title, 'es') :
    curSort == 'az'  ? (a, b) => a.title.localeCompare(b.title, 'es') :
    (a, b) => b.t - a.t
  );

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
  paintRows(host,L,rows=>rows.map(x=>{
    const score=sc(x);
    return `<div class="cd" role="button" tabindex="0" data-tr-id="${x.id}" onpointerenter="if(event.pointerType!=='touch')hoverTrailer(${x.id})" onpointerleave="leaveTrailer()" onpointercancel="leaveTrailer()" onpointerdown="touchTrailer(event,${x.id})" onclick="op(${x.id})"><div class="cv">${cov(x,true)}${score != null ? `<b class="bd">${fm(score)}</b>` : ''}${seriesProgressBadge(x)}</div><p class="ti">${E(x.title)}</p><p class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</p></div>`;
  }).join(''),'g',prefix);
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

// Las estadísticas no escriben en la biblioteca ni cambian los filtros de otras vistas.
let statsView=null;
function statScore(x) {
  if (x.type==='s' && x.m==null && !Array.isArray(x.seasons)) return null;
  const raw=sc(x);
  if (raw==null || String(raw).trim()==='') return null;
  const value=Number(String(raw).replace(',','.'));
  return Number.isFinite(value) && value>=0 && value<=10 ? value : null;
}
function statMean(items) {
  return av(items.map(statScore));
}
function statRank(items) {
  // Una serie puede sumar cientos de capítulos. Calcular su nota una vez al ordenar.
  return items.map(x=>({x,score:statScore(x)})).filter(row=>row.score!=null)
    .sort((a,b)=>b.score-a.score || (a.x.ro ?? 1e9)-(b.x.ro ?? 1e9)).map(row=>row.x);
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
    if (year!==null) {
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
    g.rated=statRank(g.items);
    g.mean=statMean(g.rated);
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
    const seen=new Set();
    for (const credit of people) {
      const name=String(credit?.n||'').trim();
      const key=name.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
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
  const ranked=page==='home'||page==='rated'?statRank(finished):[];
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
  else if (page==='rated') out.innerHTML=statRanking(ranked,other);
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
  total('Valoradas',ranked.length,'rated');
  if (other) {
    if (ranked.length) summary.push(`<div class="ks-total"><span><b>${fm(statMean(ranked))}</b>Nota media</span></div>`);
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
    ${ranked.length?`<div class="ks-heading-row"><h3>Mejor valoradas</h3>
      <button type="button" class="ks-all" onclick="statGo('rated')">Ver todas ${statArrow()}</button></div>
      <div class="ks-top">${ranked.slice(0,3).map(statTile).join('')}</div>`:`<p class="ks-empty">${empty}</p>`}
    </div><div>
    ${dir||actor?`<h3>Más vistos</h3><div class="ks-people">${statPersonRow(dir,'d')}${statPersonRow(actor,'a')}</div>`:''}
    ${stats.total?`<button type="button" class="ks-explore" onclick="statGo('decades')">
      <span><b>Décadas de estreno</b><small>${lead}</small></span>${statArrow()}</button>`:''}
    </div></div>`;
}
function statRanking(list,other) {
  if (!list.length) return '<p class="ks-empty">Todavía no hay valoraciones de este tipo.</p>';
  const ties=new Map();
  for (const item of list) ties.set(statScore(item),(ties.get(statScore(item))||0)+1);
  const lookup=other?makeLibraryLookup():null;
  const drag=!other && statsView.type==='all';
  return `<div class="ks-sub">${statTitles(list.length)} · Nota media ${fm(statMean(list))}</div>`+
    (drag && [...ties.values()].some(n=>n>1)?'<p class="ks-hint">Mantén pulsado un título para ordenar los empates.</p>':'')+
    list.map((item,i)=>{
      const cmp=other?getMyCompareMeta(item,lookup(item)):null, score=statScore(item);
      const tied=drag && ties.get(score)>1;
      return `<button type="button" class="ro ks-rank${tied?' rt':''}" data-id="${E(item.id)}" ${tied?`data-t="1" data-s="${score}"`:''} onclick="openStatTitle(this)">
        <span>${i+1}</span><span>${E(item.title)}${cmp?.shortLabel?` <span class="fp-cmp inline ${cmp.cls}">${E(cmp.shortLabel)}</span>`:''}</span><b>${fm(score)}</b></button>`;
    }).join('');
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

//  Integración TMDB + Tráiler
let tmdbTimer = null, tmdbSelection = null;
const TMDB_API = 'https://kino.b25f5j6svy.workers.dev/3/';
// La disponibilidad cambia según el país y el día. No se guarda dentro de las
// fichas personales ni se sincroniza con Supabase.
const WATCH_REGION = 'ES';
const watchLabels = { flatrate: 'Suscripción', free: 'Gratis', ads: 'Con anuncios', rent: 'Alquiler', buy: 'Compra' };
const watchCache = new Map(), watchJobs = new Map(), tmdbMatches = new Map();
let watchRetryAt = 0;

const cataloguePending=new Map();
function catalogueRequest(path, paced=false, fresh=false) {
  if (fresh || paced) return fetchCatalogue(path,paced,fresh);
  if (cataloguePending.has(path)) return cataloguePending.get(path);
  const job=fetchCatalogue(path,false,false).finally(()=>cataloguePending.delete(path));
  cataloguePending.set(path,job);
  return job;
}
async function fetchCatalogue(path, paced, fresh) {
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
    const href=item.trStoreLinks?.[activeTrailer.key];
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
    if (item===ed) updateTrailerCredit();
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
  if (item===ed) updateTrailerCredit();
  links?.then(update).catch(()=>{});
}

async function showWatch(target,item,refresh=false) {
  if (!target?.isConnected || !item?.title) return;
  target.innerHTML='<div class="wp-head"><strong>Dónde ver · España</strong><span>Consultando…</span></div>';
  const type=item.type==='s'?'tv':'movie';
  if (item===ed) updateTrailerCredit();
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
    let offScore = v.official ? 2 : 0;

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

// Las búsquedas de Apple se hacen a demanda y se comparten entre fichas repetidas.
const appleRequests = new Map(), appleTimes = [];
function appleSearch(url, background = false) {
  const now = Date.now();
  for (const [key, request] of appleRequests) {
    if (now - request.at >= 300000) appleRequests.delete(key);
  }
  if (appleRequests.has(url)) return appleRequests.get(url).promise;
  while (appleTimes.length && now - appleTimes[0] >= 60000) appleTimes.shift();
  if (appleTimes.length >= (background ? 6 : 20)) return Promise.resolve(null);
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
    movieIndexTask = trailerJson('kino-trailers.json?v=74', {}, 3500).then(index => {
      movieIndex = index || {};
      if (!index) setTimeout(() => { movieIndexTask = null; }, 60000);
    });
  }
  return movieIndexTask;
}

function movieStoreIds(item) {
  const keys = item.type === 'm' && movieIndex?.[item.tmdbId];
  return Array.isArray(keys) ? keys.filter(id => Number.isSafeInteger(id) && id > 0) : [];
}

// Compartir la misma consulta entre portadas. No se descargan sus vídeos.
async function lookupMovieRows(items, country, background) {
  const keys = new Set(), waiting = new Set(), missing = [];
  const now = Date.now();
  for (const [k,v] of movieRows) if (now >= v.until) movieRows.delete(k);
  for (const item of items) {
    for (const id of movieStoreIds(item)) {
      if (keys.has(id)) continue;
      keys.add(id);
      const old = movieRows.get(country + id);
      if (old) waiting.add(old.promise);
      else if (missing.length < 80) missing.push(id);
    }
  }
  if (missing.length) {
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
  const url = String(row.previewUrl||'').replace(/^http:/i,'https:'), link = row.trackViewUrl;
  if (!applePreview(url) || !appleStorePage(link))return;
  const date = parseInt(row.releaseDate,10), year = parseInt(item.year,10);
  if (!exact && (!date || date !== year)) return;
  if (date && year && (date < year - 1 || date > year + 2))return;
  return {url,link};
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

async function prepareMovieLinks(items) {
  const owner=curUser?.id;
  visibleMovies=items.filter(item=>item.type==='m' && catalogKey(item) && !directTrailers(item).length);
  const remaining=items.filter(x=>catalogKey(x) && !directTrailers(x).length && !availableTrailer(x));
  if(!remaining.length)return;
  const visible=()=>curUser?.id===owner && allowWarmup() && items.some(x=>x.id==warmTrailer?.item.id);
  const refresh=()=>{
    if(!visible())return;
    const current=warmTrailer;
    if(current && !current.vid && availableTrailer(current.item))prewarmTrailer(current.item.id,current.intent);
  };
  const cached=warmReferences(remaining,owner).then(refresh);
  const movies=remaining.filter(x=>x.type==='m');
  if(!movies.length)return;
  await Promise.all([cached,readMovieIndex()]);
  if(!visible())return;
  const linked=movies.filter(x=>movieStoreIds(x).length && !availableTrailer(x));
  if(!linked.length)return;
  for (const country of ['es','us']) {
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
      if (directTrailers(item).some(url => !job.failed.has(url))) return true;
    }
  }
  await readMovieIndex();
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
  const queries=[];
  const attempt=async(country,ms)=>{
    const task=byMarket(country);
    queries.push(task);
    await Promise.race([task,waitForTrailer(ms)]);
  };
  await attempt('es',95);
  if(check())return true;
  await attempt('us',125);
  if(check())return true;
  if (linked && !navigator.connection?.saveData) {
    // Dejar presupuesto para las demás fichas si ya se han hecho muchas
    // consultas este minuto. Las respuestas llegan de forma independiente.
    for(const country of movieMarkets.slice(2)){
      if(check() || appleTimes.length>=((country==='ca'||country==='au')?12:15))break;
      await attempt(country,90);
    }
  }
  await Promise.all(queries);
  return check();
}

function waitForTrailer(ms) {
  return new Promise(resolve=>setTimeout(resolve,ms));
}


async function fetchAppleTrailers(item, original, ids, job, onResult, early = false) {
  const english = job.english || '';
  const series = item.type === 's';
  const titles = [...new Set([item.title, original, english].filter(Boolean))];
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
    if (!series && !byId && !early && movieStoreIds(item).length && appleTimes.length>=12)return;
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
      if (!appleStorePage(row.trackViewUrl) && !appleStorePage(row.collectionViewUrl))continue;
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
      if (keepLooking() && appleTimes.length<18)await lookup(item.trOriginalTitle || job.english || en,'us');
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
    if (keepLooking() && appleTimes.length < 16 && !series) {
      await Promise.all(['mx','gb'].map(country => lookup('', country, undefined, true)));
    }
  }
  if (keepLooking() && (!ids.length || appleTimes.length<12))await markets(false);
  if (series && seasons.size && keepLooking() && appleTimes.length < 16) {
    await lookup('', 'us', 'tvEpisode', true, [...seasons].slice(0, 8));
  }
  if (keepLooking() && !ids.length && !movieStoreIds(item).length && appleTimes.length < 12) {
    if (series)await Promise.all([lookup(en+' trailer','us','tvEpisode'),lookup(item.title+' trailer','es','tvEpisode')]);
    else await Promise.all([lookup(item.title,'mx'),lookup(en,'gb')]);
  }
}

function appleStorePage(url) {
  return typeof url==='string' && /^https:\/\/(?:itunes|tv)\.apple\.com\/[a-z]{2}\/(?:movie|tv-season|tv-episode|show|episode)\//i.test(url);
}

// Solo una marca de Apple en «Dónde ver». Una fuente extranjera no demuestra
// que la película esté disponible en el catálogo español.
function updateTrailerCredit() {
  const box=$('#m .wp-box');
  if (!box) return;
  const list=box.querySelector('.wp-list');
  const service=list?.querySelector('[data-brand="appletv"]');
  const previous=box.querySelector('.wp-credit');
  const run=activeTrailer;
  const link=run?.item===ed && run?.host.dataset.ready && ed?.trStoreLinks?.[run.key];
  if (service) {
    previous?.remove();
    list.refreshApple?.();
    return;
  }
  if (!appleStorePage(link)) { previous?.remove();return; }
  if (previous?.querySelector('a')?.href===link)return;
  previous?.remove();
  const credit=document.createElement('div'), anchor=document.createElement('a'), badge=document.createElement('img');
  credit.className='wp-credit';
  credit.textContent='Tráiler de';
  anchor.href=link;
  anchor.rel='noopener noreferrer';
  anchor.target='_blank';
  anchor.title='Fuente del tráiler · Apple TV ('+new URL(link).pathname.slice(1,3).toUpperCase()+')';
  badge.alt='Apple TV';
  badge.src='https://image.tmdb.org/t/p/w92'+watchBrands.find(b=>b.key==='appletv').logo;
  badge.onerror=()=>badge.replaceWith(document.createTextNode('Apple TV'));
  anchor.append(badge);
  credit.append(anchor);
  box.append(credit);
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
    if (host.dataset.ready) updateTrailerCredit();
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
const trailerKey = x => JSON.stringify(['trailers', TR_VER, curUser?.id, x.type, x.title, x.year, x.tmdbId || '']);

function freshTrailers(data) {
  if (!data || data._trv !== TR_VER || !data._trChecked) return false;
  const age = Date.now() - data._trChecked;
  if (trailerUrls(data).length) return age >= 0 && age < 7 * 86400000;
  return data._trSources === 74 && age >= 0 && age < 60000;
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
    if (!done() && urls.length) publish({mp4Trailers:urls,trStoreLinks:links});
  };
  const early=(async()=>{
    if(item.type==='m' && !movieIndex && movieIndexTask)await Promise.race([movieIndexTask,waitForTrailer(90)]);
    if (done() || movieStoreIds(item).length || appleTimes.length>=17)return;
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
    : path && (![73,74].includes(item._trSources) || !knownWiki || !item.trBackdrop || !item.trailers?.length)
      ? fetchTmdb(path + '?language=es-ES&append_to_response=videos,external_ids')
      : Promise.resolve(null)).then(data => {
        if(data && !isCatalogDetail(data,type,id))return null;
        original ||= data?.original_title || data?.original_name || '';
        item.trOriginalTitle ||= original;
        record(data);
        return data;
      });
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
  const { ids = [], videos: files = [], imdb } = await refs || {};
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
      if(indexed.length && !extraIds.length)await Promise.race([job.quick,waitForTrailer(285)]);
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
    alternatives, detail, early
  ]);
}

function tmdbAutoTrailer(item, selected = null, force = false) {
  if (!item?.title || (typeof isDemo!=='undefined' && isDemo))return;
  const state = trailerSession(item);
  if (state.lookup || (!force && directTrailers(item).length)) return;
  // Los resultados de la portada se pueden usar dentro del propio toque.
  const prepared = !force && availableTrailer(item);
  if (prepared) { applyTrailers(item,prepared); keepDirectReference(item,prepared); return; }
  if (!force && freshTrailers(item) && !trailerUrls(item).length && inlineChoices(item).length)return;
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
      // Persistir la referencia en cuanto se descubre: no esperar a que
      // se agoten las demás búsquedas ni a que el usuario guarde la ficha.
      if (found.mp4Trailers?.length && !found._trChecked)keepDirectReference(item,found);
    }
    mountTrailerSlot(item);
  };
  if (force) state.retried = true;
  const memo = trailerMemo.get(key);
  if (!force && freshTrailers(memo) && !trailerUrls(memo).length && inlineChoices(memo).length) {
    applyTrailers(item, memo);
    return;
  }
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
      const cached = !force && await Promise.race([dbGet(key).catch(()=>null),waitForTrailer(80)]);
      if (job.outdated()) return;
      if (freshTrailers(cached) && (!trailerUrls(cached).length || trailerUrls(cached).some(u=>!failedRecently(item,u) && supportedMedia(u)))) job.publish(cached);
      else {
        if (!navigator.onLine) return;
        if (cached?.trWikiId) snapshot.trWikiId ||= cached.trWikiId;
        if (cached?.tmdbId) snapshot.tmdbId ||= cached.tmdbId;
        if (snapshot.type === 'm') {
          // Una resolución lenta no retrasa la búsqueda clásica ni el reproductor de reserva.
          const quick = job.quick = fastMovieTrailer(snapshot,job).catch(() => false);
          await Promise.race([quick,waitForTrailer(50)]);
          if (job.outdated()) return;
          if (!trailerUrls(job.found).length && !directTrailers(snapshot).some(u => !job.failed.has(u))) {
            await Promise.all([quick, getTrailerMatches(snapshot,selected,job)]);
          } else await quick;
        } else await getTrailerMatches(snapshot,selected,job);
        // Una cuota agotada o un proveedor caído no equivalen a un catálogo vacío.
        if (job.outdated() || (job.incomplete && !job.hasSource())) return;
        if(!job.hasSource() && !inlineChoices(job.found).length)return;
        const playable=trailerUrls(job.found).filter(u=>!job.failed.has(u) && !failedRecently(item,u) && supportedMedia(u));
        if (trailerUrls(job.found).length && !playable.length)return;
        job.found.mp4Trailers=playable;
        job.publish({ _trv: TR_VER, _trSources: 74, _trChecked: Date.now() });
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
    if (mode !== 'direct') {
      choiceTimer = setTimeout(() => {
        if (!valid() || activeTrailer) return;
        state.allowInline = true;
        mountTrailerSlot(item);
      }, mode==='tap' ? 170 : item.type==='s' ? 480 : movieStoreIds(item).length ? 720 : 560);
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

// ===== Fin integración TMDB + Tráiler =====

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
          if(items.length)main.append(grid(items,true));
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
        titleReadView(item);
        tmdbAutoTrailer(item,data);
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
    ids.forEach((id, k) => {
      let x = D.find(a => String(a.id) === id);
      if (x) {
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
  async function storyImage(info,url,format,stillOpen=null) {
    let qr=null;
    if(url)try{qr=makeQR(url);}catch{}
    const images=await artwork(info);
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

  // Generación local bajo demanda. Adaptado para Kino desde vendor/QRCode (sin dependencias externas).
  /* QRCode for JavaScript, Copyright (c) 2009 Kazuhiko Arase. MIT License
     Permission is hereby granted, free of charge, to any person obtaining a copy
     of this software and associated documentation files (the "Software"), to deal
     in the Software without restriction, including without limitation the rights
     to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
     copies of the Software, and to permit persons to whom the Software is
     furnished to do so, subject to the following conditions:
     The above copyright notice and this permission notice shall be included in all
     copies or substantial portions of the Software.
     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
     IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
     FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
     AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
     LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
     OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
     SOFTWARE. */
  function makeQR(value) {
    var QRMode = {
        MODE_NUMBER :       1 << 0,
        MODE_ALPHA_NUM :    1 << 1,
        MODE_8BIT_BYTE :    1 << 2,
        MODE_KANJI :        1 << 3
    };
    var QRErrorCorrectLevel = {
    	L : 1,
    	M : 0,
    	Q : 3,
    	H : 2
    };
    var QRMaskPattern = {
    	PATTERN000 : 0,
    	PATTERN001 : 1,
    	PATTERN010 : 2,
    	PATTERN011 : 3,
    	PATTERN100 : 4,
    	PATTERN101 : 5,
    	PATTERN110 : 6,
    	PATTERN111 : 7
    };
    var QRMath = {
    	glog : function(n) {
    		if (n < 1) {
    			throw new Error("glog(" + n + ")");
    		}
    		return QRMath.LOG_TABLE[n];
    	},
    	gexp : function(n) {
    		while (n < 0) {
    			n += 255;
    		}
    		while (n >= 256) {
    			n -= 255;
    		}
    		return QRMath.EXP_TABLE[n];
    	},
    	EXP_TABLE : new Array(256),
    	LOG_TABLE : new Array(256)
    };
    for (var i = 0; i < 8; i++) {
    	QRMath.EXP_TABLE[i] = 1 << i;
    }
    for (var i = 8; i < 256; i++) {
    	QRMath.EXP_TABLE[i] = QRMath.EXP_TABLE[i - 4]
    		^ QRMath.EXP_TABLE[i - 5]
    		^ QRMath.EXP_TABLE[i - 6]
    		^ QRMath.EXP_TABLE[i - 8];
    }
    for (var i = 0; i < 255; i++) {
    	QRMath.LOG_TABLE[QRMath.EXP_TABLE[i] ] = i;
    }
    function QRPolynomial(num, shift) {
    	if (num.length === undefined) {
    		throw new Error(num.length + "/" + shift);
    	}
    	var offset = 0;
    	while (offset < num.length && num[offset] === 0) {
    		offset++;
    	}
    	this.num = new Array(num.length - offset + shift);
    	for (var i = 0; i < num.length - offset; i++) {
    		this.num[i] = num[i + offset];
    	}
    }
    QRPolynomial.prototype = {
    	get : function(index) {
    		return this.num[index];
    	},
    	getLength : function() {
    		return this.num.length;
    	},
    	multiply : function(e) {
    		var num = new Array(this.getLength() + e.getLength() - 1);
    		for (var i = 0; i < this.getLength(); i++) {
    			for (var j = 0; j < e.getLength(); j++) {
    				num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i) ) + QRMath.glog(e.get(j) ) );
    			}
    		}
    		return new QRPolynomial(num, 0);
    	},
    	mod : function(e) {
    		if (this.getLength() - e.getLength() < 0) {
    			return this;
    		}
    		var ratio = QRMath.glog(this.get(0) ) - QRMath.glog(e.get(0) );
    		var num = new Array(this.getLength() );
    		for (var i = 0; i < this.getLength(); i++) {
    			num[i] = this.get(i);
    		}
    		for (var x = 0; x < e.getLength(); x++) {
    			num[x] ^= QRMath.gexp(QRMath.glog(e.get(x) ) + ratio);
    		}
    		// recursive call
    		return new QRPolynomial(num, 0).mod(e);
    	}
    };
    function QRBitBuffer() {
    	this.buffer = [];
    	this.length = 0;
    }
    QRBitBuffer.prototype = {
    	get : function(index) {
    		var bufIndex = Math.floor(index / 8);
    		return ( (this.buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
    	},
    	put : function(num, length) {
    		for (var i = 0; i < length; i++) {
    			this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
    		}
    	},
    	getLengthInBits : function() {
    		return this.length;
    	},
    	putBit : function(bit) {
    		var bufIndex = Math.floor(this.length / 8);
    		if (this.buffer.length <= bufIndex) {
    			this.buffer.push(0);
    		}
    		if (bit) {
    			this.buffer[bufIndex] |= (0x80 >>> (this.length % 8) );
    		}
    		this.length++;
    	}
    };
    function QR8bitByte(data) {
    	this.mode = QRMode.MODE_8BIT_BYTE;
    	this.data = data;
    }
    QR8bitByte.prototype = {
    	getLength : function() {
    		return this.data.length;
    	},
    	write : function(buffer) {
    		for (var i = 0; i < this.data.length; i++) {
    			// not JIS ...
    			buffer.put(this.data.charCodeAt(i), 8);
    		}
    	}
    };
    function QRRSBlock(totalCount, dataCount) {
    	this.totalCount = totalCount;
    	this.dataCount  = dataCount;
    }
    QRRSBlock.RS_BLOCK_TABLE = [
    	// L
    	// M
    	// Q
    	// H
    	// 1
    	[1, 26, 19],
    	[1, 26, 16],
    	[1, 26, 13],
    	[1, 26, 9],
    	// 2
    	[1, 44, 34],
    	[1, 44, 28],
    	[1, 44, 22],
    	[1, 44, 16],
    	// 3
    	[1, 70, 55],
    	[1, 70, 44],
    	[2, 35, 17],
    	[2, 35, 13],
    	// 4
    	[1, 100, 80],
    	[2, 50, 32],
    	[2, 50, 24],
    	[4, 25, 9],
    	// 5
    	[1, 134, 108],
    	[2, 67, 43],
    	[2, 33, 15, 2, 34, 16],
    	[2, 33, 11, 2, 34, 12],
    	// 6
    	[2, 86, 68],
    	[4, 43, 27],
    	[4, 43, 19],
    	[4, 43, 15],
    	// 7
    	[2, 98, 78],
    	[4, 49, 31],
    	[2, 32, 14, 4, 33, 15],
    	[4, 39, 13, 1, 40, 14],
    	// 8
    	[2, 121, 97],
    	[2, 60, 38, 2, 61, 39],
    	[4, 40, 18, 2, 41, 19],
    	[4, 40, 14, 2, 41, 15],
    	// 9
    	[2, 146, 116],
    	[3, 58, 36, 2, 59, 37],
    	[4, 36, 16, 4, 37, 17],
    	[4, 36, 12, 4, 37, 13],
    	// 10
    	[2, 86, 68, 2, 87, 69],
    	[4, 69, 43, 1, 70, 44],
    	[6, 43, 19, 2, 44, 20],
    	[6, 43, 15, 2, 44, 16],
    	// 11
    	[4, 101, 81],
    	[1, 80, 50, 4, 81, 51],
    	[4, 50, 22, 4, 51, 23],
    	[3, 36, 12, 8, 37, 13],
    	// 12
    	[2, 116, 92, 2, 117, 93],
    	[6, 58, 36, 2, 59, 37],
    	[4, 46, 20, 6, 47, 21],
    	[7, 42, 14, 4, 43, 15],
    	// 13
    	[4, 133, 107],
    	[8, 59, 37, 1, 60, 38],
    	[8, 44, 20, 4, 45, 21],
    	[12, 33, 11, 4, 34, 12],
    	// 14
    	[3, 145, 115, 1, 146, 116],
    	[4, 64, 40, 5, 65, 41],
    	[11, 36, 16, 5, 37, 17],
    	[11, 36, 12, 5, 37, 13],
    	// 15
    	[5, 109, 87, 1, 110, 88],
    	[5, 65, 41, 5, 66, 42],
    	[5, 54, 24, 7, 55, 25],
    	[11, 36, 12],
    	// 16
    	[5, 122, 98, 1, 123, 99],
    	[7, 73, 45, 3, 74, 46],
    	[15, 43, 19, 2, 44, 20],
    	[3, 45, 15, 13, 46, 16],
    	// 17
    	[1, 135, 107, 5, 136, 108],
    	[10, 74, 46, 1, 75, 47],
    	[1, 50, 22, 15, 51, 23],
    	[2, 42, 14, 17, 43, 15],
    	// 18
    	[5, 150, 120, 1, 151, 121],
    	[9, 69, 43, 4, 70, 44],
    	[17, 50, 22, 1, 51, 23],
    	[2, 42, 14, 19, 43, 15],
    	// 19
    	[3, 141, 113, 4, 142, 114],
    	[3, 70, 44, 11, 71, 45],
    	[17, 47, 21, 4, 48, 22],
    	[9, 39, 13, 16, 40, 14],
    	// 20
    	[3, 135, 107, 5, 136, 108],
    	[3, 67, 41, 13, 68, 42],
    	[15, 54, 24, 5, 55, 25],
    	[15, 43, 15, 10, 44, 16],
    	// 21
    	[4, 144, 116, 4, 145, 117],
    	[17, 68, 42],
    	[17, 50, 22, 6, 51, 23],
    	[19, 46, 16, 6, 47, 17],
    	// 22
    	[2, 139, 111, 7, 140, 112],
    	[17, 74, 46],
    	[7, 54, 24, 16, 55, 25],
    	[34, 37, 13],
    	// 23
    	[4, 151, 121, 5, 152, 122],
    	[4, 75, 47, 14, 76, 48],
    	[11, 54, 24, 14, 55, 25],
    	[16, 45, 15, 14, 46, 16],
    	// 24
    	[6, 147, 117, 4, 148, 118],
    	[6, 73, 45, 14, 74, 46],
    	[11, 54, 24, 16, 55, 25],
    	[30, 46, 16, 2, 47, 17],
    	// 25
    	[8, 132, 106, 4, 133, 107],
    	[8, 75, 47, 13, 76, 48],
    	[7, 54, 24, 22, 55, 25],
    	[22, 45, 15, 13, 46, 16],
    	// 26
    	[10, 142, 114, 2, 143, 115],
    	[19, 74, 46, 4, 75, 47],
    	[28, 50, 22, 6, 51, 23],
    	[33, 46, 16, 4, 47, 17],
    	// 27
    	[8, 152, 122, 4, 153, 123],
    	[22, 73, 45, 3, 74, 46],
    	[8, 53, 23, 26, 54, 24],
    	[12, 45, 15, 28, 46, 16],
    	// 28
    	[3, 147, 117, 10, 148, 118],
    	[3, 73, 45, 23, 74, 46],
    	[4, 54, 24, 31, 55, 25],
    	[11, 45, 15, 31, 46, 16],
    	// 29
    	[7, 146, 116, 7, 147, 117],
    	[21, 73, 45, 7, 74, 46],
    	[1, 53, 23, 37, 54, 24],
    	[19, 45, 15, 26, 46, 16],
    	// 30
    	[5, 145, 115, 10, 146, 116],
    	[19, 75, 47, 10, 76, 48],
    	[15, 54, 24, 25, 55, 25],
    	[23, 45, 15, 25, 46, 16],
    	// 31
    	[13, 145, 115, 3, 146, 116],
    	[2, 74, 46, 29, 75, 47],
    	[42, 54, 24, 1, 55, 25],
    	[23, 45, 15, 28, 46, 16],
    	// 32
    	[17, 145, 115],
    	[10, 74, 46, 23, 75, 47],
    	[10, 54, 24, 35, 55, 25],
    	[19, 45, 15, 35, 46, 16],
    	// 33
    	[17, 145, 115, 1, 146, 116],
    	[14, 74, 46, 21, 75, 47],
    	[29, 54, 24, 19, 55, 25],
    	[11, 45, 15, 46, 46, 16],
    	// 34
    	[13, 145, 115, 6, 146, 116],
    	[14, 74, 46, 23, 75, 47],
    	[44, 54, 24, 7, 55, 25],
    	[59, 46, 16, 1, 47, 17],
    	// 35
    	[12, 151, 121, 7, 152, 122],
    	[12, 75, 47, 26, 76, 48],
    	[39, 54, 24, 14, 55, 25],
    	[22, 45, 15, 41, 46, 16],
    	// 36
    	[6, 151, 121, 14, 152, 122],
    	[6, 75, 47, 34, 76, 48],
    	[46, 54, 24, 10, 55, 25],
    	[2, 45, 15, 64, 46, 16],
    	// 37
    	[17, 152, 122, 4, 153, 123],
    	[29, 74, 46, 14, 75, 47],
    	[49, 54, 24, 10, 55, 25],
    	[24, 45, 15, 46, 46, 16],
    	// 38
    	[4, 152, 122, 18, 153, 123],
    	[13, 74, 46, 32, 75, 47],
    	[48, 54, 24, 14, 55, 25],
    	[42, 45, 15, 32, 46, 16],
    	// 39
    	[20, 147, 117, 4, 148, 118],
    	[40, 75, 47, 7, 76, 48],
    	[43, 54, 24, 22, 55, 25],
    	[10, 45, 15, 67, 46, 16],
    	// 40
    	[19, 148, 118, 6, 149, 119],
    	[18, 75, 47, 31, 76, 48],
    	[34, 54, 24, 34, 55, 25],
    	[20, 45, 15, 61, 46, 16]
    ];
    QRRSBlock.getRSBlocks = function(typeNumber, errorCorrectLevel) {
    	var rsBlock = QRRSBlock.getRsBlockTable(typeNumber, errorCorrectLevel);
    	if (rsBlock === undefined) {
    		throw new Error("bad rs block @ typeNumber:" + typeNumber + "/errorCorrectLevel:" + errorCorrectLevel);
    	}
    	var length = rsBlock.length / 3;
    	var list = [];
    	for (var i = 0; i < length; i++) {
    		var count = rsBlock[i * 3 + 0];
    		var totalCount = rsBlock[i * 3 + 1];
    		var dataCount  = rsBlock[i * 3 + 2];
    		for (var j = 0; j < count; j++) {
    			list.push(new QRRSBlock(totalCount, dataCount) );
    		}
    	}
    	return list;
    };
    QRRSBlock.getRsBlockTable = function(typeNumber, errorCorrectLevel) {
    	switch(errorCorrectLevel) {
    	case QRErrorCorrectLevel.L :
    		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
    	case QRErrorCorrectLevel.M :
    		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
    	case QRErrorCorrectLevel.Q :
    		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
    	case QRErrorCorrectLevel.H :
    		return QRRSBlock.RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
    	default :
    		return undefined;
    	}
    };
    var QRUtil = {
        PATTERN_POSITION_TABLE : [
            [],
            [6, 18],
            [6, 22],
            [6, 26],
            [6, 30],
            [6, 34],
            [6, 22, 38],
            [6, 24, 42],
            [6, 26, 46],
            [6, 28, 50],
            [6, 30, 54],
            [6, 32, 58],
            [6, 34, 62],
            [6, 26, 46, 66],
            [6, 26, 48, 70],
            [6, 26, 50, 74],
            [6, 30, 54, 78],
            [6, 30, 56, 82],
            [6, 30, 58, 86],
            [6, 34, 62, 90],
            [6, 28, 50, 72, 94],
            [6, 26, 50, 74, 98],
            [6, 30, 54, 78, 102],
            [6, 28, 54, 80, 106],
            [6, 32, 58, 84, 110],
            [6, 30, 58, 86, 114],
            [6, 34, 62, 90, 118],
            [6, 26, 50, 74, 98, 122],
            [6, 30, 54, 78, 102, 126],
            [6, 26, 52, 78, 104, 130],
            [6, 30, 56, 82, 108, 134],
            [6, 34, 60, 86, 112, 138],
            [6, 30, 58, 86, 114, 142],
            [6, 34, 62, 90, 118, 146],
            [6, 30, 54, 78, 102, 126, 150],
            [6, 24, 50, 76, 102, 128, 154],
            [6, 28, 54, 80, 106, 132, 158],
            [6, 32, 58, 84, 110, 136, 162],
            [6, 26, 54, 82, 110, 138, 166],
            [6, 30, 58, 86, 114, 142, 170]
        ],
        G15 : (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
        G18 : (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
        G15_MASK : (1 << 14) | (1 << 12) | (1 << 10)    | (1 << 4) | (1 << 1),
        getBCHTypeInfo : function(data) {
            var d = data << 10;
            while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
                d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) ) );
            }
            return ( (data << 10) | d) ^ QRUtil.G15_MASK;
        },
        getBCHTypeNumber : function(data) {
            var d = data << 12;
            while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
                d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) ) );
            }
            return (data << 12) | d;
        },
        getBCHDigit : function(data) {
            var digit = 0;
            while (data !== 0) {
                digit++;
                data >>>= 1;
            }
            return digit;
        },
        getPatternPosition : function(typeNumber) {
            return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
        },
        getMask : function(maskPattern, i, j) {
            switch (maskPattern) {
            case QRMaskPattern.PATTERN000 : return (i + j) % 2 === 0;
            case QRMaskPattern.PATTERN001 : return i % 2 === 0;
            case QRMaskPattern.PATTERN010 : return j % 3 === 0;
            case QRMaskPattern.PATTERN011 : return (i + j) % 3 === 0;
            case QRMaskPattern.PATTERN100 : return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 === 0;
            case QRMaskPattern.PATTERN101 : return (i * j) % 2 + (i * j) % 3 === 0;
            case QRMaskPattern.PATTERN110 : return ( (i * j) % 2 + (i * j) % 3) % 2 === 0;
            case QRMaskPattern.PATTERN111 : return ( (i * j) % 3 + (i + j) % 2) % 2 === 0;
            default :
                throw new Error("bad maskPattern:" + maskPattern);
            }
        },
        getErrorCorrectPolynomial : function(errorCorrectLength) {
            var a = new QRPolynomial([1], 0);
            for (var i = 0; i < errorCorrectLength; i++) {
                a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0) );
            }
            return a;
        },
        getLengthInBits : function(mode, type) {
            if (1 <= type && type < 10) {
                // 1 - 9
                switch(mode) {
                case QRMode.MODE_NUMBER     : return 10;
                case QRMode.MODE_ALPHA_NUM  : return 9;
                case QRMode.MODE_8BIT_BYTE  : return 8;
                case QRMode.MODE_KANJI      : return 8;
                default :
                    throw new Error("mode:" + mode);
                }
            } else if (type < 27) {
                // 10 - 26
                switch(mode) {
                case QRMode.MODE_NUMBER     : return 12;
                case QRMode.MODE_ALPHA_NUM  : return 11;
                case QRMode.MODE_8BIT_BYTE  : return 16;
                case QRMode.MODE_KANJI      : return 10;
                default :
                    throw new Error("mode:" + mode);
                }
            } else if (type < 41) {
                // 27 - 40
                switch(mode) {
                case QRMode.MODE_NUMBER     : return 14;
                case QRMode.MODE_ALPHA_NUM  : return 13;
                case QRMode.MODE_8BIT_BYTE  : return 16;
                case QRMode.MODE_KANJI      : return 12;
                default :
                    throw new Error("mode:" + mode);
                }
            } else {
                throw new Error("type:" + type);
            }
        },
        getLostPoint : function(qrCode) {
            var moduleCount = qrCode.getModuleCount();
            var lostPoint = 0;
            var row = 0;
            var col = 0;
            // LEVEL1
            for (row = 0; row < moduleCount; row++) {
                for (col = 0; col < moduleCount; col++) {
                    var sameCount = 0;
                    var dark = qrCode.isDark(row, col);
                    for (var r = -1; r <= 1; r++) {
                        if (row + r < 0 || moduleCount <= row + r) {
                            continue;
                        }
                        for (var c = -1; c <= 1; c++) {
                            if (col + c < 0 || moduleCount <= col + c) {
                                continue;
                            }
                            if (r === 0 && c === 0) {
                                continue;
                            }
                            if (dark === qrCode.isDark(row + r, col + c) ) {
                                sameCount++;
                            }
                        }
                    }
                    if (sameCount > 5) {
                        lostPoint += (3 + sameCount - 5);
                    }
                }
            }
            // LEVEL2
            for (row = 0; row < moduleCount - 1; row++) {
                for (col = 0; col < moduleCount - 1; col++) {
                    var count = 0;
                    if (qrCode.isDark(row,     col    ) ) count++;
                    if (qrCode.isDark(row + 1, col    ) ) count++;
                    if (qrCode.isDark(row,     col + 1) ) count++;
                    if (qrCode.isDark(row + 1, col + 1) ) count++;
                    if (count === 0 || count === 4) {
                        lostPoint += 3;
                    }
                }
            }
            // LEVEL3
            for (row = 0; row < moduleCount; row++) {
                for (col = 0; col < moduleCount - 6; col++) {
                    if (qrCode.isDark(row, col) &&
                            !qrCode.isDark(row, col + 1) &&
                             qrCode.isDark(row, col + 2) &&
                             qrCode.isDark(row, col + 3) &&
                             qrCode.isDark(row, col + 4) &&
                            !qrCode.isDark(row, col + 5) &&
                             qrCode.isDark(row, col + 6) ) {
                        lostPoint += 40;
                    }
                }
            }
            for (col = 0; col < moduleCount; col++) {
                for (row = 0; row < moduleCount - 6; row++) {
                    if (qrCode.isDark(row, col) &&
                            !qrCode.isDark(row + 1, col) &&
                             qrCode.isDark(row + 2, col) &&
                             qrCode.isDark(row + 3, col) &&
                             qrCode.isDark(row + 4, col) &&
                            !qrCode.isDark(row + 5, col) &&
                             qrCode.isDark(row + 6, col) ) {
                        lostPoint += 40;
                    }
                }
            }
            // LEVEL4
            var darkCount = 0;
            for (col = 0; col < moduleCount; col++) {
                for (row = 0; row < moduleCount; row++) {
                    if (qrCode.isDark(row, col) ) {
                        darkCount++;
                    }
                }
            }
            var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
            lostPoint += ratio * 10;
            return lostPoint;
        }
    };
    //---------------------------------------------------------------------
    // QRCode for JavaScript
    //
    // Copyright (c) 2009 Kazuhiko Arase
    //
    // URL: http://www.d-project.com/
    //
    // Licensed under the MIT license:
    //   http://www.opensource.org/licenses/mit-license.php
    //
    // The word "QR Code" is registered trademark of
    // DENSO WAVE INCORPORATED
    //   http://www.denso-wave.com/qrcode/faqpatent-e.html
    //
    //---------------------------------------------------------------------
    // Modified to work in node for this project (and some refactoring)
    //---------------------------------------------------------------------
    function QRCode(typeNumber, errorCorrectLevel) {
    	this.typeNumber = typeNumber;
    	this.errorCorrectLevel = errorCorrectLevel;
    	this.modules = null;
    	this.moduleCount = 0;
    	this.dataCache = null;
    	this.dataList = [];
    }
    QRCode.prototype = {
    	addData : function(data) {
    		var newData = new QR8bitByte(data);
    		this.dataList.push(newData);
    		this.dataCache = null;
    	},
    	isDark : function(row, col) {
    		if (row < 0 || this.moduleCount <= row || col < 0 || this.moduleCount <= col) {
    			throw new Error(row + "," + col);
    		}
    		return this.modules[row][col];
    	},
    	getModuleCount : function() {
    		return this.moduleCount;
    	},
    	make : function() {
    		// Calculate automatically typeNumber if provided is < 1
    		if (this.typeNumber < 1 ){
    			var typeNumber = 1;
    			for (typeNumber = 1; typeNumber < 40; typeNumber++) {
    				var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, this.errorCorrectLevel);
    				var buffer = new QRBitBuffer();
    				var totalDataCount = 0;
    				for (var i = 0; i < rsBlocks.length; i++) {
    					totalDataCount += rsBlocks[i].dataCount;
    				}
    				for (var x = 0; x < this.dataList.length; x++) {
    					var data = this.dataList[x];
    					buffer.put(data.mode, 4);
    					buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
    					data.write(buffer);
    				}
    				if (buffer.getLengthInBits() <= totalDataCount * 8)
    					break;
    			}
    			this.typeNumber = typeNumber;
    		}
    		this.makeImpl(false, this.getBestMaskPattern() );
    	},
    	makeImpl : function(test, maskPattern) {
    		this.moduleCount = this.typeNumber * 4 + 17;
    		this.modules = new Array(this.moduleCount);
    		for (var row = 0; row < this.moduleCount; row++) {
    			this.modules[row] = new Array(this.moduleCount);
    			for (var col = 0; col < this.moduleCount; col++) {
    				this.modules[row][col] = null;//(col + row) % 3;
    			}
    		}
    		this.setupPositionProbePattern(0, 0);
    		this.setupPositionProbePattern(this.moduleCount - 7, 0);
    		this.setupPositionProbePattern(0, this.moduleCount - 7);
    		this.setupPositionAdjustPattern();
    		this.setupTimingPattern();
    		this.setupTypeInfo(test, maskPattern);
    		if (this.typeNumber >= 7) {
    			this.setupTypeNumber(test);
    		}
    		if (this.dataCache === null) {
    			this.dataCache = QRCode.createData(this.typeNumber, this.errorCorrectLevel, this.dataList);
    		}
    		this.mapData(this.dataCache, maskPattern);
    	},
    	setupPositionProbePattern : function(row, col)  {
    		for (var r = -1; r <= 7; r++) {
    			if (row + r <= -1 || this.moduleCount <= row + r) continue;
    			for (var c = -1; c <= 7; c++) {
    				if (col + c <= -1 || this.moduleCount <= col + c) continue;
    				if ( (0 <= r && r <= 6 && (c === 0 || c === 6) ) ||
                         (0 <= c && c <= 6 && (r === 0 || r === 6) ) ||
                         (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
    					this.modules[row + r][col + c] = true;
    				} else {
    					this.modules[row + r][col + c] = false;
    				}
    			}
    		}
    	},
    	getBestMaskPattern : function() {
    		var minLostPoint = 0;
    		var pattern = 0;
    		for (var i = 0; i < 8; i++) {
    			this.makeImpl(true, i);
    			var lostPoint = QRUtil.getLostPoint(this);
    			if (i === 0 || minLostPoint >  lostPoint) {
    				minLostPoint = lostPoint;
    				pattern = i;
    			}
    		}
    		return pattern;
    	},
    	setupTimingPattern : function() {
    		for (var r = 8; r < this.moduleCount - 8; r++) {
    			if (this.modules[r][6] !== null) {
    				continue;
    			}
    			this.modules[r][6] = (r % 2 === 0);
    		}
    		for (var c = 8; c < this.moduleCount - 8; c++) {
    			if (this.modules[6][c] !== null) {
    				continue;
    			}
    			this.modules[6][c] = (c % 2 === 0);
    		}
    	},
    	setupPositionAdjustPattern : function() {
    		var pos = QRUtil.getPatternPosition(this.typeNumber);
    		for (var i = 0; i < pos.length; i++) {
    			for (var j = 0; j < pos.length; j++) {
    				var row = pos[i];
    				var col = pos[j];
    				if (this.modules[row][col] !== null) {
    					continue;
    				}
    				for (var r = -2; r <= 2; r++) {
    					for (var c = -2; c <= 2; c++) {
    						if (Math.abs(r) === 2 ||
                                Math.abs(c) === 2 ||
                                (r === 0 && c === 0) ) {
    							this.modules[row + r][col + c] = true;
    						} else {
    							this.modules[row + r][col + c] = false;
    						}
    					}
    				}
    			}
    		}
    	},
    	setupTypeNumber : function(test) {
    		var bits = QRUtil.getBCHTypeNumber(this.typeNumber);
            var mod;
    		for (var i = 0; i < 18; i++) {
    			mod = (!test && ( (bits >> i) & 1) === 1);
    			this.modules[Math.floor(i / 3)][i % 3 + this.moduleCount - 8 - 3] = mod;
    		}
    		for (var x = 0; x < 18; x++) {
    			mod = (!test && ( (bits >> x) & 1) === 1);
    			this.modules[x % 3 + this.moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
    		}
    	},
    	setupTypeInfo : function(test, maskPattern) {
    		var data = (this.errorCorrectLevel << 3) | maskPattern;
    		var bits = QRUtil.getBCHTypeInfo(data);
            var mod;
    		// vertical
    		for (var v = 0; v < 15; v++) {
    			mod = (!test && ( (bits >> v) & 1) === 1);
    			if (v < 6) {
    				this.modules[v][8] = mod;
    			} else if (v < 8) {
    				this.modules[v + 1][8] = mod;
    			} else {
    				this.modules[this.moduleCount - 15 + v][8] = mod;
    			}
    		}
    		// horizontal
    		for (var h = 0; h < 15; h++) {
    			mod = (!test && ( (bits >> h) & 1) === 1);
    			if (h < 8) {
    				this.modules[8][this.moduleCount - h - 1] = mod;
    			} else if (h < 9) {
    				this.modules[8][15 - h - 1 + 1] = mod;
    			} else {
    				this.modules[8][15 - h - 1] = mod;
    			}
    		}
    		// fixed module
    		this.modules[this.moduleCount - 8][8] = (!test);
    	},
    	mapData : function(data, maskPattern) {
    		var inc = -1;
    		var row = this.moduleCount - 1;
    		var bitIndex = 7;
    		var byteIndex = 0;
    		for (var col = this.moduleCount - 1; col > 0; col -= 2) {
    			if (col === 6) col--;
    			while (true) {
    				for (var c = 0; c < 2; c++) {
    					if (this.modules[row][col - c] === null) {
    						var dark = false;
    						if (byteIndex < data.length) {
    							dark = ( ( (data[byteIndex] >>> bitIndex) & 1) === 1);
    						}
    						var mask = QRUtil.getMask(maskPattern, row, col - c);
    						if (mask) {
    							dark = !dark;
    						}
    						this.modules[row][col - c] = dark;
    						bitIndex--;
    						if (bitIndex === -1) {
    							byteIndex++;
    							bitIndex = 7;
    						}
    					}
    				}
    				row += inc;
    				if (row < 0 || this.moduleCount <= row) {
    					row -= inc;
    					inc = -inc;
    					break;
    				}
    			}
    		}
    	}
    };
    QRCode.PAD0 = 0xEC;
    QRCode.PAD1 = 0x11;
    QRCode.createData = function(typeNumber, errorCorrectLevel, dataList) {
    	var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectLevel);
    	var buffer = new QRBitBuffer();
    	for (var i = 0; i < dataList.length; i++) {
    		var data = dataList[i];
    		buffer.put(data.mode, 4);
    		buffer.put(data.getLength(), QRUtil.getLengthInBits(data.mode, typeNumber) );
    		data.write(buffer);
    	}
    	// calc num max data.
    	var totalDataCount = 0;
    	for (var x = 0; x < rsBlocks.length; x++) {
    		totalDataCount += rsBlocks[x].dataCount;
    	}
    	if (buffer.getLengthInBits() > totalDataCount * 8) {
    		throw new Error("code length overflow. (" +
                buffer.getLengthInBits() +
                ">" +
                totalDataCount * 8 +
                ")");
    	}
    	// end code
    	if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
    		buffer.put(0, 4);
    	}
    	// padding
    	while (buffer.getLengthInBits() % 8 !== 0) {
    		buffer.putBit(false);
    	}
    	// padding
    	while (true) {
    		if (buffer.getLengthInBits() >= totalDataCount * 8) {
    			break;
    		}
    		buffer.put(QRCode.PAD0, 8);
    		if (buffer.getLengthInBits() >= totalDataCount * 8) {
    			break;
    		}
    		buffer.put(QRCode.PAD1, 8);
    	}
    	return QRCode.createBytes(buffer, rsBlocks);
    };
    QRCode.createBytes = function(buffer, rsBlocks) {
    	var offset = 0;
    	var maxDcCount = 0;
    	var maxEcCount = 0;
    	var dcdata = new Array(rsBlocks.length);
    	var ecdata = new Array(rsBlocks.length);
    	for (var r = 0; r < rsBlocks.length; r++) {
    		var dcCount = rsBlocks[r].dataCount;
    		var ecCount = rsBlocks[r].totalCount - dcCount;
    		maxDcCount = Math.max(maxDcCount, dcCount);
    		maxEcCount = Math.max(maxEcCount, ecCount);
    		dcdata[r] = new Array(dcCount);
    		for (var i = 0; i < dcdata[r].length; i++) {
    			dcdata[r][i] = 0xff & buffer.buffer[i + offset];
    		}
    		offset += dcCount;
    		var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
    		var rawPoly = new QRPolynomial(dcdata[r], rsPoly.getLength() - 1);
    		var modPoly = rawPoly.mod(rsPoly);
    		ecdata[r] = new Array(rsPoly.getLength() - 1);
    		for (var x = 0; x < ecdata[r].length; x++) {
                var modIndex = x + modPoly.getLength() - ecdata[r].length;
    			ecdata[r][x] = (modIndex >= 0)? modPoly.get(modIndex) : 0;
    		}
    	}
    	var totalCodeCount = 0;
    	for (var y = 0; y < rsBlocks.length; y++) {
    		totalCodeCount += rsBlocks[y].totalCount;
    	}
    	var data = new Array(totalCodeCount);
    	var index = 0;
    	for (var z = 0; z < maxDcCount; z++) {
    		for (var s = 0; s < rsBlocks.length; s++) {
    			if (z < dcdata[s].length) {
    				data[index++] = dcdata[s][z];
    			}
    		}
    	}
    	for (var xx = 0; xx < maxEcCount; xx++) {
    		for (var t = 0; t < rsBlocks.length; t++) {
    			if (xx < ecdata[t].length) {
    				data[index++] = ecdata[t][xx];
    			}
    		}
    	}
    	return data;
    };

    const qr=new QRCode(0,QRErrorCorrectLevel.M);
    qr.addData(value);
    qr.make();
    return qr;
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
  function present(item) {
    clearTrailerWarmup(); parkTrailerHost(); closeFilters();
    ed=item;
    beginTitleSheet(item);
    titleSheet.shared=true;
    titleReadView(item,true);
    tmdbAutoTrailer(item);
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
      present(item);
    } catch {
      if(!dialog.open)return;
      status.textContent='No se pudo abrir la ficha. Comprueba tu conexión o vuelve a intentarlo.';
      dialog.insertAdjacentHTML('beforeend',action('retry','Reintentar','ks-cta'));
      dialog.querySelector('[data-ks=retry]').onclick=()=>{dialog.close();dialog.remove();receive();};
    }
  }
  return {button,open,receive,refresh,resume,savePublic,finish,publicItem};
})();



(async () => {
  try {
    const savedSess=CLOUD_ENABLED ? loadCloudSession() : null;
    const uid=savedSess?.user?.id;
    const library=uid ? dbGet(userDataKey(uid)).catch(()=>null) : null;
    if (uid) setCloudSession(savedSess);
    const profileJob=uid ? ensureCloudProfile(savedSess.user).then(
      profile=>({profile}),error=>({error})
    ) : null;
    let oldData = await dbGet(K).catch(()=>null);
    if (!Array.isArray(oldData)) {
      try {
        let lsOld = JSON.parse(localStorage.getItem(K));
        if (Array.isArray(lsOld)) oldData = lsOld;
      } catch (e) {}
    }
    if (Array.isArray(oldData) && oldData.length > 0) {
      legacyData = oldData;
    }

    if (CLOUD_ENABLED) {
      localCandidates = await collectLocalCandidates();
      if (uid) {
        const [{profile,error},cached]=await Promise.all([profileJob,library]);
        if (error) {
          const e=error;
          if (e.status === 400 || e.status === 401) {
            setCloudSession(null);
            curUser = null;
          } else {
            let meta = savedSess.user.user_metadata || {};
            curUser = {
              id: savedSess.user.id,
              email: savedSess.user.email || '',
              name: meta.name || (savedSess.user.email || '').split('@')[0] || 'Cinéfilo',
              handle: normHandle(meta.handle || meta.name || 'cinefilo'),
              colorIdx: meta.color_idx ?? 0,
              isPrivate: !!meta.is_private
            };
            setSyncStatus(navigator.onLine ? 'error' : 'offline', e.message);
          }
        } else if (profile?.id===uid) curUser=profile;
        if (curUser?.id===uid && cloudSession?.user?.id===uid) D=Array.isArray(cached)?cached:[];
        else curUser=null;
      }
    } else {
      let uList = await dbGet(USERS_KEY);
      if (Array.isArray(uList)) USERS = uList;

      let activeUid = '';
      try {
        activeUid = localStorage.getItem(ACTIVE_UID_KEY) || '';
      } catch (e) {}
      curUser = USERS.find(u => u.id === activeUid) || null;

      if (curUser) {
        let uData = await dbGet(userDataKey(curUser.id));
        D = Array.isArray(uData) ? uData : [];
      }
    }
  } catch (e) {}

  R();
  kinoShare.receive();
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
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
