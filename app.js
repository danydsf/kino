const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = 'cine1';
const USERS_KEY = 'kino_users_v1';
const ACTIVE_UID_KEY = 'kino_active_uid';
const CLOUD_SESS_KEY = 'kino_cloud_session_v1';

// ===== Sincronización en la nube (Supabase) =====
// Rellena estas 3 líneas antes de subir el archivo a GitHub:
// - SUPABASE_URL: Project URL (https://xxxxx.supabase.co)
// - SUPABASE_KEY: Publishable key (sb_publishable_...)
// - AUTH_DOMAIN: mantén el mismo dominio que ya tienes en GitHub
const SUPABASE_URL = 'https://dyyxeapygcihpjtmahjs.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Dva0I0pV14Cx-UP81_zZng_HDQBFPsg';
const AUTH_DOMAIN = 'usuarios.danydsf.github.io';
const CLOUD_ENABLED = !!(SUPABASE_URL.trim() && SUPABASE_KEY.trim());
const SB_URL = SUPABASE_URL.trim().replace(/\/+$/, '');
const SB_KEY = SUPABASE_KEY.trim();

const VER = 'v58 · Cinéfilos, perfil y solicitudes';
const TR_VER = 9;

const isTouchMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const AVATAR_COLORS = [
  ['#6366f1', '#8b5cf6'],
  ['#ec4899', '#f43f5e'],
  ['#10b981', '#059669'],
  ['#f59e0b', '#ea580c'],
  ['#06b6d4', '#2563eb'],
  ['#64748b', '#334155']
];

const SVG_MUTE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';
const SVG_UNMUTE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const SVG_CYCLE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M16 16h5v5"/></svg>';
const SVG_LOCK = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
const SVG_REFRESH = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';

const NAV_ICONS = {
  l: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M7 4.5v15M17 4.5v15M2.5 9.5h4.5M2.5 14.5h4.5M17 9.5h4.5M17 14.5h4.5"/></svg>',
  p: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z"/></svg>',
  t: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 19v-6M12 19V5M18 19v-9"/></svg>',
  w: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="10 8.5 16 12 10 15.5 10 8.5"/></svg>'
};

let D = [], USERS = [], curUser = null, legacyData = null, localCandidates = [];
let cloudSession = null, syncState = CLOUD_ENABLED ? 'idle' : 'local', lastSyncMsg = '', syncBusy = false, cloudLoaded = false;
let tab = 'l', prevTab = 'l', f = 'all', sort = 'new', sortBy = { all: 'new', m: 'new', s: 'new' }, sortMenuKey = '', q = '', ed = null, gf = '', yf = '', yd = null, yo = false, hk = 'd', dbc = null, sy = 'off', tge = null;

// ===== Estado social (Amigos, seguidores y perfil de amigo) =====
const emptySocialState = () => ({
  loaded: false,
  loading: false,
  err: '',
  following: [], // { userId, status, createdAt }
  followers: [], // { userId, status, createdAt }
  requests: [],  // { userId, status: 'pending', createdAt }
  tab: 'following',
  searchQ: '',
  searchResults: [],
  searching: false,
  searchDone: false,
  searchErr: '',
  privacySupported: true,
  profilesMissing: 0
});
let social = emptySocialState();
let socialUsersById = {};
let socialSearchTimer = null;
let friendView = null; // { user, tab: 'items'|'stats', items: [], loading: false, err: '', q: '', type: 'all', genre: '', sort: 'top' }
let friendItemsCache = {}; // { [userId]: items[] }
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
let trTimers = [], ytPlayer = null, ytReady = false, ytInitStarted = false, pendingYtKey = '', trResizeObs = null, trWantMute = isTouchMobile, prewarmId = 0, vidClearing = false, mediaUnlocked = false;

function resetSocialState() {
  clearTimeout(socialSearchTimer);
  social = emptySocialState();
  socialUsersById = {};
  friendView = null;
  friendItemsCache = {};
  pendingFriendReviews = [];
  currentFriendItem = null;
  closeFriendItemModal();
  closeFriendReviewsModal();
  closeSocConfirmModal();
}

function clearTrTimers() {
  while (trTimers.length) {
    clearTimeout(trTimers.pop());
  }
}

function ensureTrailerHost() {
  let dock = document.getElementById('tr-dock');
  if (!dock) {
    dock = document.createElement('div');
    dock.id = 'tr-dock';
    dock.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dock);
  }
  let host = document.getElementById('trw-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'trw-host';
    host.className = 'trw';
    host.onclick = () => trTap();
    host.innerHTML = `<video id="tr-vid" loop playsinline webkit-playsinline preload="auto"></video><div id="tr-yt-box"><div id="tr-yt"></div></div><button type="button" id="tr-cyc" class="trc" onclick="event.stopPropagation();trCycle()" aria-label="Cambiar tráiler" title="Cambiar tráiler">${SVG_CYCLE}</button><button type="button" id="tr-mut" class="trm" data-m="${trWantMute ? '1' : '0'}" onclick="event.stopPropagation();trMute(this)" aria-label="Activar o silenciar sonido">${trWantMute ? SVG_MUTE : SVG_UNMUTE}</button>`;
    dock.appendChild(host);

    let vid = document.getElementById('tr-vid');
    vid.onloadeddata = () => startTrailerPlayback();
    vid.onvolumechange = () => syncTrBtn();
    vid.onerror = () => trVidErr();

    if (typeof ResizeObserver !== 'undefined') {
      if (trResizeObs) {
        try { trResizeObs.disconnect(); } catch (e) {}
      }
      trResizeObs = new ResizeObserver(fitTrailerFrame);
      trResizeObs.observe(host);
    }
  }
  loadYtApi();
  if (window.YT && window.YT.Player && !ytInitStarted) {
    initYtPlayer();
  }
  return host;
}

function unlockMediaOnGesture() {
  if (mediaUnlocked) return;
  ensureTrailerHost();
  let vid = document.getElementById('tr-vid');
  if (vid && !ed) {
    try {
      vid.playsInline = true;
      vid.defaultMuted = true;
      vid.muted = true;
      let p = vid.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!ed) vid.pause();
          mediaUnlocked = true;
        }).catch(() => {});
      }
    } catch (e) {}
  }
  if (ytReady && ytPlayer && !ed) {
    try {
      ytPlayer.mute();
      mediaUnlocked = true;
    } catch (e) {}
  }
}

document.addEventListener('touchstart', unlockMediaOnGesture, { capture: true, passive: true });
document.addEventListener('pointerdown', unlockMediaOnGesture, { capture: true, passive: true });

function parkTrailerHost() {
  clearTrTimers();
  pendingYtKey = '';
  let dock = document.getElementById('tr-dock');
  let host = document.getElementById('trw-host');
  if (dock && host && host.parentNode !== dock) {
    dock.appendChild(host);
  }
  let vid = document.getElementById('tr-vid');
  if (vid) {
    vidClearing = true;
    try {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
    } catch (e) {}
    setTimeout(() => { vidClearing = false; }, 0);
  }
  if (ytPlayer && ytReady) {
    try {
      ytPlayer.mute();
      ytPlayer.stopVideo();
    } catch (e) {}
  }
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

const save = async () => {
  if (!curUser) return;
  try {
    await dbPut(userDataKey(curUser.id), D);
  } catch (e) {
    toast('No se pudo guardar');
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
  delete c._badYt;
  delete c._badMp4;
  delete c.cd;
  return c;
}

function setCloudSession(sess) {
  cloudSession = sess || null;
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

async function enqueueDirty(uid, itemId) {
  let q = await getSyncQueue(uid);
  let idStr = String(itemId);
  q.deleted = q.deleted.filter(x => x !== idStr);
  if (!q.dirty.includes(idStr)) q.dirty.push(idStr);
  await saveSyncQueue(uid, q);
}

async function enqueueDelete(uid, itemId) {
  let q = await getSyncQueue(uid);
  let idStr = String(itemId);
  q.dirty = q.dirty.filter(x => x !== idStr);
  if (!q.deleted.includes(idStr)) q.deleted.push(idStr);
  await saveSyncQueue(uid, q);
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

async function cloudDeleteSingle(uid, itemId) {
  await sbRest(`/rest/v1/kino_items?user_id=eq.${encodeURIComponent(uid)}&item_id=eq.${encodeURIComponent(String(itemId))}`, {
    method: 'DELETE',
    headers: { Prefer: 'return=minimal' }
  });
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

async function flushCloudQueue() {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || syncBusy) return;
  let uid = curUser.id;
  let q = await getSyncQueue(uid);
  if (!q.dirty.length && !q.deleted.length) return;
  if (!navigator.onLine) {
    setSyncStatus('offline');
    return;
  }
  syncBusy = true;
  setSyncStatus('syncing');
  try {
    let toDelete = [...q.deleted];
    for (let idStr of toDelete) {
      await cloudDeleteSingle(uid, idStr);
      q.deleted = q.deleted.filter(x => x !== idStr);
    }
    let toUpsert = q.dirty
      .map(idStr => D.find(x => String(x.id) === idStr))
      .filter(Boolean);
    if (toUpsert.length) {
      await cloudUpsertBatch(uid, toUpsert);
    }
    q.dirty = [];
    await saveSyncQueue(uid, q);
    setSyncStatus('ok', formatNowTime());
  } catch (e) {
    await saveSyncQueue(uid, q);
    setSyncStatus(navigator.onLine ? 'error' : 'offline', e.message);
  } finally {
    syncBusy = false;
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

const findMyMatch = item => D.find(x => isSameTitle(x, item)) || null;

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
    await flushCloudQueue();
    let remote = await cloudFetchAllItems(uid);
    D = remote;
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
    R();
    if (!silent) toast('Biblioteca sincronizada');
  } catch (e) {
    setSyncStatus(navigator.onLine ? 'error' : 'offline', e.message);
    if (!silent) toast('No se pudo sincronizar ahora');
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
  if (CLOUD_ENABLED && cloudSession && curUser) syncPullCloud(true);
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

const userInitial = u => E((u?.name || u?.handle || 'C').trim().slice(0, 1).toUpperCase());

function normalizeProfileRow(r) {
  let u = {
    id: String(r.id),
    name: r.name || r.handle || 'Cinéfilo',
    handle: r.handle || 'cinefilo',
    colorIdx: r.color_idx ?? r.colorIdx ?? 0,
    isPrivate: !!r.is_private,
    isFallback: false
  };
  socialUsersById[u.id] = u;
  return u;
}

function getSocialUser(uid) {
  let key = String(uid || '');
  if (socialUsersById[key]) return socialUsersById[key];
  return {
    id: key,
    name: 'Cinéfilo',
    handle: key ? `id-${key.slice(0, 8)}` : 'cinefilo',
    colorIdx: 5,
    isPrivate: false,
    isFallback: true
  };
}

function isMissingPrivacyColErr(e) {
  let msg = String(e?.message || '').toLowerCase();
  return e?.code === '42703' || (msg.includes('is_private') && msg.includes('column'));
}

async function sbFetchProfilesByIds(ids) {
  let unique = [...new Set((ids || []).filter(Boolean).map(String))];
  if (!unique.length) return [];
  const CHUNK = 40;
  let all = [];
  for (let i = 0; i < unique.length; i += CHUNK) {
    let list = unique.slice(i, i + CHUNK).map(encodeURIComponent).join(',');
    let rows = null;
    try {
      rows = await sbRest(`/rest/v1/kino_profiles?id=in.(${list})&select=id,name,handle,color_idx,is_private`);
    } catch (e) {
      if (isMissingPrivacyColErr(e)) {
        social.privacySupported = false;
        try {
          rows = await sbRest(`/rest/v1/kino_profiles?id=in.(${list})&select=id,name,handle,color_idx`);
        } catch (e2) {}
      }
    }
    if (Array.isArray(rows)) rows.forEach(r => all.push(normalizeProfileRow(r)));
  }

  // Respaldo: si RLS en kino_profiles oculta perfiles ajenos, intentamos resolverlos vía search_kino_users
  let stillMissing = unique.filter(id => !socialUsersById[id]);
  if (stillMissing.length > 0) {
    try {
      let rpcRows = await sbRest('/rest/v1/rpc/search_kino_users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_query: '' })
      });
      if (Array.isArray(rpcRows)) {
        rpcRows.forEach(r => {
          if (r && r.id) all.push(normalizeProfileRow(r));
        });
      }
    } catch (e3) {}
  }

  return all;
}

function getFollowRelation(targetId) {
  let key = String(targetId || '');
  let hit = social.following.find(x => x.userId === key);
  return hit ? hit.status : '';
}

function getAcceptedFollowingIds() {
  return social.following.filter(x => x.status === 'accepted').map(x => x.userId);
}

function updateSocialCountersInDom() {
  let sum = document.getElementById('acc-soc-summary');
  if (sum) {
    if (CLOUD_ENABLED && cloudSession && social.loaded) {
      let flw = social.followers.length;
      let ing = social.following.filter(x => x.status === 'accepted').length;
      sum.style.display = '';
      sum.innerHTML = `<button type="button" class="acc-soc-ln" onclick="scrollToFriends('followers')">${flw} ${flw === 1 ? 'seguidor' : 'seguidores'}</button> · <button type="button" class="acc-soc-ln" onclick="scrollToFriends('following')">${ing} ${ing === 1 ? 'seguido' : 'seguidos'}</button>`;
    } else {
      sum.style.display = 'none';
      sum.innerHTML = '';
    }
  }
  document.querySelectorAll('.u-pill .u-av').forEach(avEl => {
    let dot = avEl.querySelector('.u-dot');
    if (social.requests.length > 0 && !dot) {
      avEl.insertAdjacentHTML('beforeend', '<i class="u-dot" aria-hidden="true"></i>');
    } else if (social.requests.length === 0 && dot) {
      dot.remove();
    }
  });
}

async function loadSocialData(silent = true) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser) return;
  if (social.loading) return;
  if (!navigator.onLine) {
    if (!silent) toast('Sin conexión');
    return;
  }
  let uid = String(curUser.id);
  social.loading = true;
  social.err = '';
  if (!silent && tab === 'u') renderFriendsCardIntoDom();

  try {
    let rows = await sbRest(`/rest/v1/kino_follows?or=(follower_id.eq.${encodeURIComponent(uid)},following_id.eq.${encodeURIComponent(uid)})&select=follower_id,following_id,status,created_at&order=created_at.desc`);
    let following = [];
    let followers = [];
    let requests = [];
    let needIds = [];

    (Array.isArray(rows) ? rows : []).forEach(r => {
      let fId = String(r.follower_id || '');
      let tId = String(r.following_id || '');
      let st = r.status || 'pending';
      if (fId === uid) {
        following.push({ userId: tId, status: st, createdAt: r.created_at || '' });
        needIds.push(tId);
      } else if (tId === uid) {
        if (st === 'accepted') {
          followers.push({ userId: fId, status: 'accepted', createdAt: r.created_at || '' });
          needIds.push(fId);
        } else if (st === 'pending') {
          requests.push({ userId: fId, status: 'pending', createdAt: r.created_at || '' });
          needIds.push(fId);
        }
      }
    });

    social.following = following;
    social.followers = followers;
    social.requests = requests;
    social.loaded = true;
    social.err = '';

    if (needIds.length) {
      await sbFetchProfilesByIds(needIds);
    }
    social.profilesMissing = [...new Set(needIds)].filter(id => !socialUsersById[id]).length;
  } catch (e) {
    social.err = e.status === 404 || e.code === '42P01'
      ? 'Aún falta configurar el apartado de amigos en Supabase.'
      : (e.message || 'No se pudo cargar la lista de amigos.');
    if (!silent) toast(social.err);
  } finally {
    social.loading = false;
    if (tab === 'u') renderFriendsCardIntoDom();
    updateSocialCountersInDom();
  }
}

function socSearchInput(val) {
  social.searchQ = val;
  clearTimeout(socialSearchTimer);
  let clean = normHandle(val);
  if (!clean) {
    social.searchResults = [];
    social.searchDone = false;
    social.searchErr = '';
    social.searching = false;
    renderSocSearchResultsIntoDom();
    return;
  }
  if (clean.length < 2) {
    social.searchDone = false;
    social.searchErr = '';
    renderSocSearchResultsIntoDom();
    return;
  }
  socialSearchTimer = setTimeout(() => runSocialSearch(false), 350);
}

async function runSocialSearch(fromSubmit = true) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser) return;
  let inp = $('#soc-q');
  if (inp) social.searchQ = inp.value;
  let term = normHandle(social.searchQ);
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
          social.privacySupported = false;
          rows = await sbRest(`/rest/v1/kino_profiles?handle=ilike.${pat}&select=id,name,handle,color_idx&limit=15`);
        } else {
          throw e2;
        }
      }
    }

    let meId = String(curUser.id);
    social.searchResults = (Array.isArray(rows) ? rows : [])
      .filter(r => r && r.id && String(r.id) !== meId)
      .map(normalizeProfileRow);
    social.searchDone = true;
  } catch (e) {
    social.searchResults = [];
    social.searchDone = true;
    social.searchErr = e.message || 'No se pudo buscar ahora.';
  } finally {
    social.searching = false;
    renderSocSearchResultsIntoDom();
  }
}

async function toggleAccountPrivacy() {
  if (!curUser) return;
  if (!CLOUD_ENABLED || !cloudSession) {
    toast('La privacidad requiere sincronización en la nube');
    return;
  }
  let nextVal = !curUser.isPrivate;
  if (!navigator.onLine) return toast('Sin conexión');
  try {
    await sbRest(`/rest/v1/kino_profiles?id=eq.${encodeURIComponent(curUser.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        is_private: nextVal,
        updated_at: new Date().toISOString()
      })
    });
    curUser.isPrivate = nextVal;
    social.privacySupported = true;
    toast(nextVal ? 'Cuenta ahora privada' : 'Cuenta ahora pública');
    R();
  } catch (e) {
    if (isMissingPrivacyColErr(e)) {
      social.privacySupported = false;
      toast('Falta añadir la privacidad de cuenta en Supabase');
    } else {
      toast(e.message || 'No se pudo cambiar la privacidad');
    }
  }
}

async function socFollowById(targetId) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || !targetId) return;
  let tId = String(targetId);
  if (tId === String(curUser.id)) return;
  let rel = getFollowRelation(tId);
  if (rel === 'pending') {
    openSocConfirmModal('cancel', tId);
    return;
  }
  if (rel === 'accepted') {
    openSocConfirmModal('unfollow', tId);
    return;
  }

  let target = socialUsersById[tId];
  if (!target) {
    try {
      let fetched = await sbFetchProfilesByIds([tId]);
      target = fetched[0];
    } catch (e) {}
  }
  if (!target) {
    return toast('No se pudo leer el perfil de este cinéfilo (revisa la política SELECT de kino_profiles en Supabase)');
  }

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
        following_id: tId,
        status: desiredStatus,
        updated_at: new Date().toISOString()
      })
    });
    let realStatus = (Array.isArray(saved) && saved[0]?.status) ? saved[0].status : desiredStatus;
    social.following = social.following.filter(x => x.userId !== tId);
    social.following.unshift({ userId: tId, status: realStatus, createdAt: new Date().toISOString() });
    if (realStatus === 'pending') {
      toast(`Solicitud enviada a @${target.handle}`);
    } else {
      toast(`Ahora sigues a @${target.handle}`);
    }
    renderFriendsCardIntoDom();
    updateSocialCountersInDom();
    if (friendView && String(friendView.user?.id) === tId) R();
  } catch (e) {
    toast(e.message || 'No se pudo seguir a este cinéfilo');
  }
}

async function socAcceptRequest(fromId) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || !fromId) return;
  let fId = String(fromId);
  if (!navigator.onLine) return toast('Sin conexión');
  try {
    let updated = await sbRest(`/rest/v1/kino_follows?follower_id=eq.${encodeURIComponent(fId)}&following_id=eq.${encodeURIComponent(curUser.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ status: 'accepted', updated_at: new Date().toISOString() })
    });
    if (!Array.isArray(updated) || !updated.length) {
      await loadSocialData(true);
      toast('No se pudo aceptar la solicitud (revisa permisos UPDATE en kino_follows)');
      return;
    }
    let req = social.requests.find(x => x.userId === fId);
    social.requests = social.requests.filter(x => x.userId !== fId);
    if (!social.followers.some(x => x.userId === fId)) {
      social.followers.unshift({ userId: fId, status: 'accepted', createdAt: req?.createdAt || new Date().toISOString() });
    }
    let u = socialUsersById[fId];
    toast(u && !u.isFallback ? `Has aceptado a @${u.handle}` : 'Solicitud aceptada');
    renderFriendsCardIntoDom();
    updateSocialCountersInDom();
  } catch (e) {
    toast(e.message || 'No se pudo aceptar la solicitud');
  }
}

async function socRejectRequest(fromId) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || !fromId) return;
  let fId = String(fromId);
  if (!navigator.onLine) return toast('Sin conexión');
  try {
    let deleted = await sbRest(`/rest/v1/kino_follows?follower_id=eq.${encodeURIComponent(fId)}&following_id=eq.${encodeURIComponent(curUser.id)}`, {
      method: 'DELETE',
      headers: { Prefer: 'return=representation' }
    });
    if (!Array.isArray(deleted) || !deleted.length) {
      await loadSocialData(true);
      toast('No se pudo rechazar la solicitud');
      return;
    }
    social.requests = social.requests.filter(x => x.userId !== fId);
    toast('Solicitud rechazada');
    renderFriendsCardIntoDom();
    updateSocialCountersInDom();
  } catch (e) {
    toast(e.message || 'No se pudo rechazar la solicitud');
  }
}

async function socDeleteFollowEdge(followerId, followingId) {
  let deleted = await sbRest(`/rest/v1/kino_follows?follower_id=eq.${encodeURIComponent(followerId)}&following_id=eq.${encodeURIComponent(followingId)}`, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' }
  });
  if (!Array.isArray(deleted) || !deleted.length) {
    throw new Error('No se pudo modificar la relación (revisa permisos DELETE en Supabase)');
  }
  return deleted;
}

function openSocConfirmModal(action, targetId) {
  let tId = String(targetId || '');
  let u = socialUsersById[tId];
  let handle = (u && !u.isFallback) ? `@${E(u.handle)}` : 'este cinéfilo';
  closeSocConfirmModal();
  let cfg = action === 'cancel'
    ? { ti: '¿Cancelar solicitud?', tx: `Se retirará tu solicitud de seguimiento a <b>${handle}</b>.`, btn: 'Cancelar solicitud', cls: 'btn-danger' }
    : action === 'remove_follower'
    ? { ti: '¿Quitar seguidor?', tx: `<b>${handle}</b> dejará de ver tus valoraciones y Stats.`, btn: 'Quitar seguidor', cls: 'btn-danger' }
    : { ti: '¿Dejar de seguir?', tx: `Dejarás de seguir a <b>${handle}</b> y no podrás ver su perfil.`, btn: 'Dejar de seguir', cls: 'btn-danger' };

  let ov = document.createElement('div');
  ov.id = 'soc-ov';
  ov.className = 'del-ov';
  ov.onclick = e => { if (e.target === ov) closeSocConfirmModal(); };
  ov.innerHTML = `
    <div class="del-box bk-box" role="dialog" aria-modal="true" aria-labelledby="soc-ov-ti">
      <h2 id="soc-ov-ti" class="bk-ti">${cfg.ti}</h2>
      <p class="su" style="margin:6px 0 16px;line-height:1.45">${cfg.tx}</p>
      <button type="button" class="${cfg.cls}" onclick="execSocConfirm('${action}','${E(tId)}',this)">${cfg.btn}</button>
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
  let tId = String(targetId || '');
  if (!curUser || !tId) return;
  if (!navigator.onLine) return toast('Sin conexión');
  if (btn) btn.disabled = true;
  try {
    if (action === 'remove_follower') {
      await socDeleteFollowEdge(tId, curUser.id);
      social.followers = social.followers.filter(x => x.userId !== tId);
      toast('Seguidor eliminado');
    } else {
      await socDeleteFollowEdge(curUser.id, tId);
      social.following = social.following.filter(x => x.userId !== tId);
      delete friendItemsCache[tId];
      toast(action === 'cancel' ? 'Solicitud cancelada' : 'Has dejado de seguirle');
      if (friendView && String(friendView.user?.id) === tId) {
        friendView = null;
        tab = 'u';
      }
    }
    closeSocConfirmModal();
    if (tab === 'u') renderFriendsCardIntoDom();
    else R();
    updateSocialCountersInDom();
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
  return `<div class="soc-res-list">${social.searchResults.map(u => {
    let canOpen = getFollowRelation(u.id) === 'accepted';
    return `<div class="acc-item soc-row${canOpen ? '' : ' no-open'}" data-uid="${E(u.id)}" onclick="${canOpen ? 'openFriendProfileById(this.dataset.uid)' : ''}">
      <div class="acc-item-l">
        <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}</i>
        <div class="acc-item-tx">
          <b>${E(u.name)}${u.isPrivate ? ` <span class="soc-lk" title="Cuenta privada">${SVG_LOCK}</span>` : ''}</b>
          <small>@${E(u.handle)}${u.isPrivate ? ' · Privada' : ' · Pública'}</small>
        </div>
      </div>
      ${renderSocActionBtn(u.id)}
    </div>`;
  }).join('')}</div>`;
}

function renderSocSearchResultsIntoDom() {
  let el = document.getElementById('soc-res');
  if (el) el.innerHTML = renderSocSearchResultsHtml();
}

function renderSocRequestsHtml() {
  if (!social.requests.length) return '';
  return `
    <div class="soc-req-box">
      <div class="soc-sub">Solicitudes pendientes <span class="soc-dot-badge">${social.requests.length}</span></div>
      ${social.requests.map(r => {
        let u = getSocialUser(r.userId);
        let subTx = u.isFallback ? 'Perfil sin datos públicos' : `@${E(u.handle)}`;
        return `<div class="acc-item soc-row no-open">
          <div class="acc-item-l">
            <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}</i>
            <div class="acc-item-tx">
              <b>${E(u.name)}</b>
              <small>${subTx}</small>
            </div>
          </div>
          <div class="soc-acts">
            <button type="button" class="soc-btn sm follow" data-uid="${E(u.id)}" onclick="socAcceptRequest(this.dataset.uid)">Aceptar</button>
            <button type="button" class="soc-btn sm muted" data-uid="${E(u.id)}" onclick="socRejectRequest(this.dataset.uid)">Rechazar</button>
          </div>
        </div>`;
      }).join('')}
    </div>
  `;
}

function renderSocProfWarnHtml() {
  if (!social.profilesMissing) return '';
  return `<div class="soc-warn">No se pudieron cargar los datos de ${social.profilesMissing === 1 ? '1 perfil' : `${social.profilesMissing} perfiles`} (revisa la política <b>SELECT</b> de la tabla <code>kino_profiles</code> en Supabase).</div>`;
}

function renderFriendsCardInnerHtml() {
  if (!CLOUD_ENABLED || !cloudSession) {
    return `
      <div class="soc-hd"><b>Amigos</b></div>
      <p class="su" style="margin:6px 0 0;font-size:13px;line-height:1.45">Activa la sincronización en la nube (Supabase) para buscar cinéfilos por @, seguir perfiles y ver sus valoraciones.</p>
    `;
  }

  let acceptedFollowing = social.following.filter(x => x.status === 'accepted');
  let pendingOutgoing = social.following.filter(x => x.status === 'pending');

  let listHtml = '';
  if (social.loading && !social.loaded) {
    listHtml = `<p class="su" style="margin:10px 0 2px;font-size:13px">Cargando amigos…</p>`;
  } else if (social.err) {
    listHtml = `<p class="su" style="margin:10px 0 2px;font-size:13px;line-height:1.4">${E(social.err)}</p>`;
  } else if (social.tab === 'following') {
    let accHtml = acceptedFollowing.length
      ? acceptedFollowing.map(x => {
          let u = getSocialUser(x.userId);
          let subTx = u.isFallback ? 'Ver perfil ›' : `@${E(u.handle)} · Ver perfil ›`;
          return `<div class="acc-item soc-row" data-uid="${E(u.id)}" onclick="openFriendProfileById(this.dataset.uid)">
            <div class="acc-item-l">
              <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}</i>
              <div class="acc-item-tx">
                <b>${E(u.name)}</b>
                <small>${subTx}</small>
              </div>
            </div>
            ${renderSocActionBtn(u.id, true)}
          </div>`;
        }).join('')
      : `<p class="su" style="margin:10px 0 2px;font-size:13px">Todavía no sigues a nadie. Busca un @cinéfilo arriba.</p>`;

    let outHtml = pendingOutgoing.length ? `
      <div class="soc-sub" style="margin-top:12px">Solicitudes enviadas (${pendingOutgoing.length})</div>
      ${pendingOutgoing.map(x => {
        let u = getSocialUser(x.userId);
        let subTx = u.isFallback ? 'Solicitud pendiente' : `@${E(u.handle)}`;
        return `<div class="acc-item soc-row no-open">
          <div class="acc-item-l">
            <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}</i>
            <div class="acc-item-tx">
              <b>${E(u.name)} <span class="soc-lk" title="Cuenta privada">${SVG_LOCK}</span></b>
              <small>${subTx}</small>
            </div>
          </div>
          ${renderSocActionBtn(u.id, true)}
        </div>`;
      }).join('')}
    ` : '';

    listHtml = accHtml + outHtml;
  } else {
    listHtml = social.followers.length
      ? social.followers.map(x => {
          let u = getSocialUser(x.userId);
          let canOpen = getFollowRelation(u.id) === 'accepted';
          let subTx = u.isFallback
            ? (canOpen ? 'Ver perfil ›' : 'Te sigue')
            : `@${E(u.handle)}${canOpen ? ' · Ver perfil ›' : ''}`;
          return `<div class="acc-item soc-row${canOpen ? '' : ' no-open'}" data-uid="${E(u.id)}" onclick="${canOpen ? 'openFriendProfileById(this.dataset.uid)' : ''}">
            <div class="acc-item-l">
              <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}</i>
              <div class="acc-item-tx">
                <b>${E(u.name)}</b>
                <small>${subTx}</small>
              </div>
            </div>
            <div class="soc-acts">
              ${renderSocActionBtn(u.id, true)}
              <button type="button" class="soc-ico-btn" title="Quitar seguidor" aria-label="Quitar seguidor" data-uid="${E(u.id)}" onclick="event.stopPropagation();openSocConfirmModal('remove_follower',this.dataset.uid)">✕</button>
            </div>
          </div>`;
        }).join('')
      : `<p class="su" style="margin:10px 0 2px;font-size:13px">Aún no tienes seguidores.</p>`;
  }

  return `
    <div class="soc-hd">
      <b>Amigos</b>
      <button type="button" class="soc-ico-btn${social.loading ? ' spin' : ''}" onclick="loadSocialData(false)" title="Actualizar" aria-label="Actualizar amigos">${SVG_REFRESH}</button>
    </div>
    <form class="soc-srow" onsubmit="event.preventDefault();runSocialSearch(true)">
      <input id="soc-q" type="search" value="${E(social.searchQ)}" placeholder="Buscar @cinéfilo…" autocapitalize="none" autocorrect="off" autocomplete="off" oninput="socSearchInput(this.value)">
      <button type="submit" class="soc-btn follow">Buscar</button>
    </form>
    <div id="soc-res">${renderSocSearchResultsHtml()}</div>
    <div id="soc-prof-warn">${renderSocProfWarnHtml()}</div>
    <div id="soc-req-wrap">${renderSocRequestsHtml()}</div>
    <div class="acc-tabs" style="margin-top:14px;margin-bottom:4px">
      <button type="button" class="chip${social.tab === 'following' ? ' on' : ''}" onclick="social.tab='following';renderFriendsCardIntoDom()">Seguidos (${acceptedFollowing.length})</button>
      <button type="button" class="chip${social.tab === 'followers' ? ' on' : ''}" onclick="social.tab='followers';renderFriendsCardIntoDom()">Seguidores (${social.followers.length})</button>
    </div>
    <div id="soc-list">${listHtml}</div>
  `;
}

function renderFriendsCard() {
  return `<div id="soc-card" class="acc-card">${renderFriendsCardInnerHtml()}</div>`;
}

function renderFriendsCardIntoDom() {
  let card = document.getElementById('soc-card');
  if (!card) return;
  let activeEl = document.activeElement;
  if (activeEl && activeEl.id === 'soc-q') {
    let tmp = document.createElement('div');
    tmp.innerHTML = renderFriendsCardInnerHtml();
    ['#soc-prof-warn', '#soc-req-wrap', '#soc-list'].forEach(sel => {
      let curEl = card.querySelector(sel);
      let nextEl = tmp.querySelector(sel);
      if (curEl && nextEl) curEl.innerHTML = nextEl.innerHTML;
    });
    let nextTabs = tmp.querySelector('.acc-tabs');
    let curTabs = card.querySelector('.acc-tabs');
    if (nextTabs && curTabs) curTabs.innerHTML = nextTabs.innerHTML;
    renderSocSearchResultsIntoDom();
    return;
  }
  card.innerHTML = renderFriendsCardInnerHtml();
}

function openFriendProfileById(uid) {
  let key = String(uid || '');
  if (!key) return;
  if (getFollowRelation(key) !== 'accepted') {
    toast('Sigue a esta cuenta para ver su perfil');
    return;
  }
  let u = getSocialUser(key);
  openFriendProfile(u);
}

async function openFriendProfile(u) {
  parkTrailerHost();
  closeSortMenu();
  friendView = {
    user: u,
    tab: 'items',
    items: friendItemsCache[u.id] || [],
    loading: false,
    err: '',
    q: '',
    type: 'all',
    genre: '',
    sort: 'top'
  };
  tab = 'fp';
  R();
  scrollTo({ top: 0, behavior: 'smooth' });
  await loadFriendProfileItems(u.id, !friendItemsCache[u.id]);
}

async function loadFriendProfileItems(friendId, force = true) {
  let fId = String(friendId || '');
  if (!CLOUD_ENABLED || !cloudSession || !fId) return;
  if (!force && friendItemsCache[fId]) {
    if (friendView && String(friendView.user.id) === fId) {
      friendView.items = friendItemsCache[fId];
      R();
    }
    return;
  }
  if (!navigator.onLine) {
    if (friendView && String(friendView.user.id) === fId) {
      friendView.err = 'Sin conexión para cargar este perfil.';
      R();
    }
    return;
  }

  if (friendView && String(friendView.user.id) === fId) {
    friendView.loading = true;
    friendView.err = '';
    R();
  }

  try {
    let raw = await cloudFetchAllItems(fId);
    let rated = raw.filter(x => x && x.title && isFinished(x) && sc(x) != null);
    friendItemsCache[fId] = rated;
    if (friendView && String(friendView.user.id) === fId) {
      friendView.items = rated;
      friendView.err = '';
    }
  } catch (e) {
    if (friendView && String(friendView.user.id) === fId) {
      friendView.err = e.message || 'No se pudo cargar la biblioteca de este cinéfilo.';
    }
  } finally {
    if (friendView && String(friendView.user.id) === fId) {
      friendView.loading = false;
      R();
    }
  }
}

function fpFilterSet(key, val) {
  if (!friendView) return;
  friendView[key] = val;
  if (key === 'q') {
    renderFriendGridOnly();
  } else {
    R();
  }
}

function getMyCompareMeta(item) {
  let mine = findMyMatch(item);
  if (!mine) return { status: 'none', mine: null, myScore: null, label: 'No está en tu lista', shortLabel: '', cls: '' };
  if (mine.st === 'p') return { status: 'p', mine, myScore: null, label: 'En tus Pendientes', shortLabel: 'Pendiente', cls: 'p' };
  if (mine.st === 'w') return { status: 'w', mine, myScore: null, label: 'La estás viendo', shortLabel: 'Viendo', cls: 'w' };
  let ms = sc(mine);
  if (ms != null) return { status: 'rated', mine, myScore: ms, label: `Tú: ${fm(ms)}`, shortLabel: `Tú: ${fm(ms)}`, cls: 'r' };
  return { status: 'v', mine, myScore: null, label: 'Vista (sin nota)', shortLabel: 'Vista', cls: 'v' };
}

function buildFriendCardsHtml() {
  if (!friendView) return '';
  let whoLabel = friendView.user.isFallback ? 'este cinéfilo' : `@${E(friendView.user.handle)}`;
  if (friendView.loading && !friendView.items.length) {
    return `<p class="em">Cargando valoraciones de ${whoLabel}…</p>`;
  }
  if (friendView.err) {
    return `<p class="em">${E(friendView.err)}</p>`;
  }
  let qLow = String(friendView.q || '').trim().toLowerCase();
  let L = friendView.items.filter(x =>
    (friendView.type === 'all' || x.type === friendView.type) &&
    (!friendView.genre || mainGenre(x).toLowerCase() === friendView.genre.toLowerCase()) &&
    (!qLow || [x.title, x.dir, x.cast, x.genre, x.year].join(' ').toLowerCase().includes(qLow))
  );
  let sKey = friendView.sort || 'top';
  L.sort(
    sKey === 'top' ? (a, b) => (sc(b) ?? -1) - (sc(a) ?? -1) || (a.ro ?? 1e9) - (b.ro ?? 1e9) || b.t - a.t :
    sKey === 'bot' ? (a, b) => (sc(a) ?? 99) - (sc(b) ?? 99) || a.title.localeCompare(b.title, 'es') :
    sKey === 'az'  ? (a, b) => a.title.localeCompare(b.title, 'es') :
    (a, b) => (b.t || 0) - (a.t || 0)
  );

  if (!L.length) {
    return `<p class="em">${friendView.items.length ? 'No hay títulos con esos filtros.' : `${whoLabel} todavía no tiene títulos terminados y puntuados.`}</p>`;
  }

  return `<p class="su" style="margin:6px 0 10px">${L.length} ${L.length === 1 ? 'valorada' : 'valoradas'}</p><div class="g">${L.map(x => {
    let cmp = getMyCompareMeta(x);
    let cmpHtml = cmp.shortLabel ? `<span class="fp-cmp ${cmp.cls}">${E(cmp.shortLabel)}</span>` : '';
    return `<div class="cd" data-id="${E(String(x.id))}" onclick="openFriendItem(this.dataset.id)"><div class="cv">${cov(x)}<b class="bd">${fm(sc(x))}</b>${x.type == 's' ? '<i class="tg">Serie</i>' : ''}</div><p class="ti">${E(x.title)}</p><p class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</p>${cmpHtml}</div>`;
  }).join('')}</div>`;
}

function renderFriendGridOnly() {
  let el = document.getElementById('fp-list');
  if (el) el.innerHTML = buildFriendCardsHtml();
}

function renderFriendStatsHtml(items, u) {
  let whoLabel = u.isFallback ? 'este cinéfilo' : `@${E(u.handle)}`;
  if (friendView.loading && !items.length) {
    return `<p class="em">Cargando estadísticas…</p>`;
  }
  if (!items.length) {
    return `<p class="em">${whoLabel} todavía no tiene títulos puntuados para mostrar estadísticas.</p>`;
  }

  let avg = av(items.map(x => sc(x)));
  let movies = items.filter(x => x.type != 's').length;
  let series = items.filter(x => x.type == 's').length;

  const cntIn = (arr, k) => {
    let m = {};
    arr.forEach(x =>
      (k == 'd' ? (x.dir || '').split('/').map(s => ({ n: s.trim(), r: '' })) : AC(x))
        .filter(a => a.n)
        .forEach(a => {
          let e = m[a.n] = m[a.n] || { c: 0, p: 0, co: 0 };
          e.c++;
          if (a.r == 'p') e.p++;
          if (a.r == 'c') e.co++;
        })
    );
    return Object.entries(m)
      .map(([name, e]) => [name, e.c, e.p, e.co])
      .sort((a, b) => b[1] - a[1] || (3 * b[2] + b[3]) - (3 * a[2] + a[3]) || a[0].localeCompare(b[0], 'es'));
  };

  let topDir = cntIn(items, 'd')[0];
  let topAct = cntIn(items, 'a')[0];
  let top10 = [...items].sort((a, b) => sc(b) - sc(a) || (a.ro ?? 1e9) - (b.ro ?? 1e9)).slice(0, 10);

  return `
    <div class="kp" style="grid-template-columns:repeat(4,1fr)">
      <div><b>${items.length}</b>valoradas</div>
      <div><b>${fm(avg)}</b>media</div>
      <div><b>${movies}</b>películas</div>
      <div><b>${series}</b>series</div>
    </div>
    <div class="kp">
      <div><b style="font-size:17px">${topDir ? E(topDir[0]) : '–'}</b>Director más visto${topDir ? ` (${topDir[1]})` : ''}</div>
      <div><b style="font-size:17px">${topAct ? E(topAct[0]) : '–'}</b>Actor más visto${topAct ? ` (${topAct[1]})` : ''}</div>
    </div>
    <h3>Mejor valoradas de ${whoLabel}</h3>
    ${top10.map((x, i) => {
      let cmp = getMyCompareMeta(x);
      return `<div class="ro" style="cursor:pointer" data-id="${E(String(x.id))}" onclick="openFriendItem(this.dataset.id)"><span>${i + 1}. ${E(x.title)}${cmp.shortLabel ? ` <span class="fp-cmp inline ${cmp.cls}">${E(cmp.shortLabel)}</span>` : ''}</span><b>${fm(sc(x))}</b></div>`;
    }).join('')}
  `;
}

function renderFriendProfileView() {
  if (!friendView || !friendView.user) {
    tab = 'u';
    return renderAccountView();
  }
  let u = friendView.user;
  let items = friendView.items || [];
  let movies = items.filter(x => x.type != 's').length;
  let series = items.filter(x => x.type == 's').length;

  let gm = new Map();
  items.map(mainGenre).filter(Boolean).forEach(g => {
    let key = g.toLowerCase();
    if (!gm.has(key)) gm.set(key, g);
  });
  let genres = [...gm.values()].sort((a, b) => a.localeCompare(b, 'es'));
  if (friendView.genre && !genres.some(g => g.toLowerCase() === friendView.genre.toLowerCase())) {
    friendView.genre = '';
  }

  let bodyHtml = '';
  if (friendView.tab === 'stats') {
    bodyHtml = renderFriendStatsHtml(items, u);
  } else {
    bodyHtml = `
      <input id="fp-q" type="search" class="fp-search" value="${E(friendView.q)}" placeholder="Buscar en sus valoraciones…" oninput="fpFilterSet('q', this.value)">
      <div class="row2" style="margin-bottom:10px">
        <select onchange="fpFilterSet('genre', this.value)">
          <option value="">Géneros</option>
          ${genres.map(g => `<option value="${E(g)}"${g.toLowerCase() === friendView.genre.toLowerCase() ? ' selected' : ''}>${E(g)}</option>`).join('')}
        </select>
        <select onchange="fpFilterSet('sort', this.value)">
          ${SORT_OPTS.map(([k, lbl]) => `<option value="${k}"${friendView.sort === k ? ' selected' : ''}>${lbl}</option>`).join('')}
        </select>
      </div>
      <div class="fp-chips">
        ${[['all', 'Todo'], ['m', 'Películas'], ['s', 'Series']].map(([k, t]) =>
          `<button type="button" class="chip${friendView.type === k ? ' on' : ''}" onclick="fpFilterSet('type','${k}')">${t}</button>`
        ).join('')}
      </div>
      <div id="fp-list">${buildFriendCardsHtml()}</div>
    `;
  }

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
      <button class="sm" onclick="friendView=null;tab='u';R()">← Perfil</button>
      <button type="button" class="soc-ico-btn${friendView.loading ? ' spin' : ''}" data-uid="${E(u.id)}" onclick="loadFriendProfileItems(this.dataset.uid,true)" title="Actualizar" aria-label="Actualizar perfil">${SVG_REFRESH}</button>
    </div>

    <div class="acc-card fp-hd">
      <div class="acc-hd">
        <i class="u-av lg" style="background:${userGrad(u)}">${userInitial(u)}</i>
        <div class="acc-meta">
          <h2>${E(u.name)}</h2>
          <p>${u.isFallback ? 'Perfil sin datos públicos' : `@${E(u.handle)}`}</p>
          <p>${items.length} valoradas · ${movies} películas · ${series} series</p>
        </div>
        ${renderSocActionBtn(u.id, true)}
      </div>
    </div>

    <div class="acc-tabs" style="margin-bottom:12px">
      <button type="button" class="chip${friendView.tab === 'items' ? ' on' : ''}" onclick="friendView.tab='items';R()">Valoradas</button>
      <button type="button" class="chip${friendView.tab === 'stats' ? ' on' : ''}" onclick="friendView.tab='stats';R()">Stats</button>
    </div>

    ${bodyHtml}
  `;
}

function buildMyScoreHtml(item, friendScore) {
  let cmp = getMyCompareMeta(item);
  let diffHtml = '';
  if (cmp.status === 'rated' && friendScore != null) {
    let diff = Math.round((cmp.myScore - friendScore) * 100) / 100;
    if (diff === 0) diffHtml = `<span class="fp-diff eq">Igual</span>`;
    else if (diff > 0) diffHtml = `<span class="fp-diff pos">+${fm(diff)}</span>`;
    else diffHtml = `<span class="fp-diff neg">${fm(diff)}</span>`;
  }
  let u = friendView?.user;
  let whoLabel = u && !u.isFallback ? `@${E(u.handle)}` : 'Cinéfilo';
  return `
    <div class="fp-sc-col">
      <small>${whoLabel}</small>
      <b>${fm(friendScore)}</b>
    </div>
    <div class="fp-sc-col">
      <small>Tú</small>
      ${cmp.status === 'rated' ? `<b>${fm(cmp.myScore)} ${diffHtml}</b>` : `<span class="fp-cmp inline ${cmp.cls || 'none'}">${E(cmp.label)}</span>`}
    </div>
  `;
}

function openFriendItem(itemId) {
  if (!friendView) return;
  let item = friendView.items.find(x => String(x.id) === String(itemId));
  if (!item) return;
  currentFriendItem = item;
  closeFriendItemModal();

  let u = friendView.user;
  let whoLabel = u && !u.isFallback ? `@${E(u.handle)}` : 'este cinéfilo';
  let fScore = sc(item);
  let cmp = getMyCompareMeta(item);
  let hasFinishedMine = cmp.mine && isFinished(cmp.mine);
  let revText = String(item.rev || '').trim();

  let revHtml = '';
  if (revText) {
    if (hasFinishedMine) {
      revHtml = `<div class="fp-rev"><div class="soc-sub" style="margin-bottom:4px">Reseña de ${whoLabel}</div><p>${E(revText)}</p></div>`;
    } else {
      revHtml = `<div class="fp-rev">
        <button type="button" class="soc-btn muted" style="width:100%" onclick="toggleFpiRev(this)">Ver reseña de ${whoLabel}</button>
        <p id="fpi-rev-tx" style="display:none;margin-top:10px">${E(revText)}</p>
      </div>`;
    }
  }

  let addBtnHtml = '';
  if (cmp.status === 'none') {
    addBtnHtml = `<button type="button" id="fpi-add-btn" class="soc-btn follow" style="width:100%;height:44px" onclick="addFriendItemToPending()">Añadir a mis Pendientes</button>`;
  } else if (cmp.status === 'p') {
    addBtnHtml = `<button type="button" id="fpi-add-btn" class="soc-btn muted" style="width:100%;height:44px" disabled>Ya en tus Pendientes</button>`;
  } else if (cmp.status === 'w') {
    addBtnHtml = `<button type="button" id="fpi-add-btn" class="soc-btn muted" style="width:100%;height:44px" disabled>Ya la estás viendo</button>`;
  } else {
    addBtnHtml = `<button type="button" id="fpi-add-btn" class="soc-btn muted" style="width:100%;height:44px" disabled>Ya en tus Vistas</button>`;
  }

  let metaParts = [item.type === 's' ? 'Serie' : 'Película', item.year, item.genre].filter(Boolean).join(' · ');

  let ov = document.createElement('div');
  ov.id = 'fpi-ov';
  ov.className = 'del-ov';
  ov.onclick = e => { if (e.target === ov) closeFriendItemModal(); };
  ov.innerHTML = `
    <div class="del-box fp-mod" role="dialog" aria-modal="true">
      <div class="fpi-top">
        <div class="fpi-cov">${cov(item)}</div>
        <div class="fpi-info">
          <h2>${E(item.title)}</h2>
          <p class="su">${E(metaParts)}</p>
          ${item.dir ? `<p class="su" style="margin-top:6px"><b>Dir.:</b> ${E(item.dir)}</p>` : ''}
          ${item.cast ? `<p class="su" style="margin-top:4px;font-size:12px">${E(item.cast)}</p>` : ''}
        </div>
      </div>
      <div id="fpi-my-box" class="fp-score-box">${buildMyScoreHtml(item, fScore)}</div>
      ${revHtml}
      <div style="margin-top:14px">${addBtnHtml}</div>
      <button type="button" class="btn alt" style="width:100%;margin-top:8px" onclick="closeFriendItemModal()">Cerrar</button>
    </div>
  `;
  document.body.appendChild(ov);
}

function toggleFpiRev(btn) {
  let tx = document.getElementById('fpi-rev-tx');
  if (!tx) return;
  let open = tx.style.display !== 'none';
  tx.style.display = open ? 'none' : 'block';
  let u = friendView?.user;
  let whoLabel = u && !u.isFallback ? `@${u.handle}` : 'este cinéfilo';
  btn.textContent = open ? `Ver reseña de ${whoLabel}` : 'Ocultar reseña';
}

function closeFriendItemModal() {
  let ov = document.getElementById('fpi-ov');
  if (ov) ov.remove();
  currentFriendItem = null;
}

async function addFriendItemToPending() {
  let item = currentFriendItem;
  if (!item || findMyMatch(item)) return;
  let newItem = {
    id: Date.now(),
    type: item.type === 's' ? 's' : 'm',
    title: String(item.title || '').trim(),
    dir: String(item.dir || ''),
    year: String(item.year || ''),
    genre: String(item.genre || ''),
    cast: String(item.cast || ''),
    act: Array.isArray(item.act) ? JSON.parse(JSON.stringify(item.act)) : undefined,
    rev: '',
    score: null,
    m: null,
    seasons: item.type === 's'
      ? (Array.isArray(item.seasons) && item.seasons.length
          ? item.seasons.map(s => ({ m: null, eps: Array.from({ length: Array.isArray(s?.eps) ? s.eps.length : 0 }, () => ({ s: null })) }))
          : [{ m: null, eps: [] }])
      : [],
    cover: String(item.cover || ''),
    trailer: String(item.trailer || ''),
    trailers: Array.isArray(item.trailers) ? [...item.trailers] : [],
    mp4Trailer: String(item.mp4Trailer || ''),
    mp4Trailers: Array.isArray(item.mp4Trailers) ? [...item.mp4Trailers] : [],
    st: 'p',
    t: Date.now()
  };
  if (!newItem.act) delete newItem.act;
  D.push(newItem);
  await save();
  cw(newItem);
  toast('Añadida a tus Pendientes');

  let btn = document.getElementById('fpi-add-btn');
  if (btn) {
    btn.disabled = true;
    btn.className = 'soc-btn muted';
    btn.style.width = '100%';
    btn.style.height = '44px';
    btn.textContent = 'Ya en tus Pendientes';
  }
  let cmpSlot = document.getElementById('fpi-my-box');
  if (cmpSlot) {
    cmpSlot.innerHTML = buildMyScoreHtml(item, sc(item));
  }
  if (friendView?.tab === 'stats') R();
  else renderFriendGridOnly();
}

async function findFriendReviewsForItem(item) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || !navigator.onLine || !item?.title) return [];
  if (!social.loaded && !social.loading) {
    await loadSocialData(true);
  }
  let ids = getAcceptedFollowingIds();
  if (!ids.length) return [];

  let missing = ids.filter(uid => !Array.isArray(friendItemsCache[uid]));
  const CHUNK = 4;
  for (let i = 0; i < missing.length; i += CHUNK) {
    if (!curUser || !cloudSession) return [];
    await Promise.all(missing.slice(i, i + CHUNK).map(async uid => {
      try {
        let raw = await cloudFetchAllItems(uid);
        friendItemsCache[uid] = raw.filter(x => x && x.title && isFinished(x) && sc(x) != null);
      } catch (e) {}
    }));
  }

  let found = [];
  ids.forEach(uid => {
    let list = friendItemsCache[uid];
    if (!Array.isArray(list)) return;
    let match = list.find(fi => isSameTitle(fi, item) && String(fi.rev || '').trim());
    if (match) {
      found.push({
        user: getSocialUser(uid),
        score: sc(match),
        rev: String(match.rev || '').trim()
      });
    }
  });
  return found;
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
  let firstWho = reviews[0].user.isFallback ? 'Un cinéfilo al que sigues' : `@${E(reviews[0].user.handle)}`;
  let ov = document.createElement('div');
  ov.id = 'frv-ov';
  ov.className = 'del-ov';
  ov.onclick = e => { if (e.target === ov) closeFriendReviewsModal(); };
  ov.innerHTML = `
    <div class="del-box bk-box frv-mod" role="dialog" aria-modal="true" aria-labelledby="frv-ti">
      <h2 id="frv-ti" class="bk-ti">${many ? `Reseñas de amigos (${reviews.length})` : 'Reseña de un amigo'}</h2>
      <p class="su" style="margin:6px 0 12px;line-height:1.45">
        ${many
          ? `${reviews.length} amigos a los que sigues han puntuado y escrito reseña sobre <b>«${E(item.title)}»</b>.`
          : `<b>${firstWho}</b> ha puntuado y escrito una reseña sobre <b>«${E(item.title)}»</b>.`}
      </p>
      <div class="frv-list">
        ${reviews.map((r, idx) => `
          <div class="frv-item">
            <div class="frv-hd">
              <div class="acc-item-l">
                <i class="u-av" style="background:${userGrad(r.user)}">${userInitial(r.user)}</i>
                <div class="acc-item-tx">
                  <b>${E(r.user.name)}</b>
                  <small>${r.user.isFallback ? '' : `@${E(r.user.handle)}`}${r.score != null ? `${r.user.isFallback ? '' : ' · '}Nota: ${fm(r.score)}` : ''}</small>
                </div>
              </div>
              <button type="button" class="soc-btn follow sm" onclick="toggleFrvText(${idx},this)">Ver reseña</button>
            </div>
            <p id="frv-tx-${idx}" class="frv-tx" style="display:none">${E(r.rev)}</p>
          </div>
        `).join('')}
      </div>
      <div class="del-sep"></div>
      <button type="button" class="btn alt" style="width:100%" onclick="closeFriendReviewsModal()">Cerrar</button>
    </div>
  `;
  document.body.appendChild(ov);
}

function toggleFrvText(idx, btn) {
  let el = document.getElementById(`frv-tx-${idx}`);
  if (!el) return;
  let open = el.style.display !== 'none';
  el.style.display = open ? 'none' : 'block';
  if (btn) {
    btn.textContent = open ? 'Ver reseña' : 'Ocultar';
    btn.className = open ? 'soc-btn follow sm' : 'soc-btn muted sm';
  }
}

function closeFriendReviewsModal() {
  let ov = document.getElementById('frv-ov');
  if (ov) ov.remove();
  pendingFriendReviews = [];
}

function scrollToFriends(which) {
  social.tab = which === 'followers' ? 'followers' : 'following';
  renderFriendsCardIntoDom();
  let card = document.getElementById('soc-card');
  if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function openAccountTab() {
  if (tab !== 'u' && tab !== 'fp') prevTab = tab;
  tab = 'u';
  friendView = null;
  yo = false;
  closeSortMenu();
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
  preloadTrailers();
}

async function logoutUser() {
  parkTrailerHost();
  closeDeleteModal();
  closeBackupModal();
  closeSortMenu();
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
    let prof = {
      id: String(r.id),
      email: sbUser.email || '',
      name: r.name,
      handle: r.handle,
      colorIdx: r.color_idx ?? 0,
      isPrivate: !!r.is_private
    };
    socialUsersById[prof.id] = { ...prof, isFallback: false };
    return prof;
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
      let prof = { id: String(uid), email: sbUser.email || '', name, handle: tryHandle, colorIdx, isPrivate: false };
      socialUsersById[prof.id] = { ...prof, isFallback: false };
      return prof;
    } catch (e) {
      if (e.status === 409 || e.code === '23505') {
        tryHandle = `${handle.slice(0, 17)}_${Math.floor(Math.random() * 900 + 100)}`;
        continue;
      }
      throw e;
    }
  }
  let prof = { id: String(uid), email: sbUser.email || '', name, handle: tryHandle, colorIdx, isPrivate: false };
  socialUsersById[prof.id] = { ...prof, isFallback: false };
  return prof;
}

async function createCloudAccount(e) {
  if (e) e.preventDefault();
  let name = ($('#acc-name')?.value || '').trim();
  let handle = normHandle($('#acc-handle')?.value || name);
  let password = ($('#acc-pass')?.value || '').trim();
  if (!name) return toast('Escribe tu nombre');
  if (!handle || handle.length < 2) return toast('El usuario debe tener al menos 2 caracteres');
  if (password.length < 6) return toast('La contraseña debe tener al menos 6 caracteres');
  let email = toAuthEmail(handle);

  let btn = e?.submitter || null;
  if (btn) { btn.disabled = true; btn.textContent = 'Creando cuenta…'; }
  try {
    try {
      let existingEmail = await lookupEmailByHandle(handle);
      if (existingEmail) {
        toast('Ese @usuario ya existe');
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
      toast('Desactiva "Confirm email" en Supabase (Authentication → Sign In / Providers → Email) para crear cuentas sin correo.');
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
    if (msg.includes('already registered') || err.code === '23505') toast('Ese @usuario ya existe');
    else toast(err.message || 'No se pudo crear la cuenta');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Crear cuenta y entrar'; }
  }
}

async function loginCloudAccount(e) {
  if (e) e.preventDefault();
  let rawUser = ($('#log-user')?.value || '').trim();
  let password = ($('#log-pass')?.value || '').trim();
  if (!rawUser || !password) return toast('Introduce tu usuario y contraseña');

  let btn = e?.submitter || null;
  if (btn) { btn.disabled = true; btn.textContent = 'Entrando…'; }
  try {
    let email = '';
    if (rawUser.includes('@') && !rawUser.startsWith('@') && rawUser.includes('.')) {
      email = rawUser.toLowerCase();
    } else {
      let handle = normHandle(rawUser);
      if (!handle || handle.length < 2) {
        toast('Introduce un usuario válido');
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
    if (msg.includes('invalid login')) toast('Usuario o contraseña incorrectos');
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
  if (!handle || handle.length < 2) return toast('El usuario debe tener al menos 2 caracteres');
  if (USERS.some(u => u.handle === handle)) return toast('Ese @usuario ya existe');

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
  if (!handle || handle.length < 2) return toast('Usuario no válido');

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
      socialUsersById[String(curUser.id)] = { ...curUser, isFallback: false };
      accEditOpen = false;
      toast('Perfil actualizado');
      R();
    } catch (err) {
      if (err.status === 409 || err.code === '23505') toast('Ese @usuario ya está en uso');
      else toast(err.message || 'No se pudo actualizar el perfil');
    }
    return;
  }

  if (USERS.some(u => u.id !== curUser.id && u.handle === handle)) {
    return toast('Ese @usuario ya está en uso');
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
const cov = x => x.cover
  ? `<img src="${x.cover}" alt="">`
  : `<div class="ph" style="background:linear-gradient(145deg,hsl(240,3%,${30 + x.id * 37 % 18}%),hsl(240,4%,${14 + x.id * 37 % 10}%))"><span>${E(x.title.slice(0, 1))}</span></div>`;

const mainGenre = x => (x.genre || '').split(',')[0]?.trim() || '';

function loadYtApi() {
  if (window.YT && window.YT.Player) return;
  if (document.getElementById('yt-api-sc')) return;
  let sc = document.createElement('script');
  sc.id = 'yt-api-sc';
  sc.src = 'https://www.youtube.com/iframe_api';
  sc.async = true;
  document.head.appendChild(sc);
}

window.onYouTubeIframeAPIReady = () => {
  initYtPlayer();
};

function fitTrailerFrame() {
  let host = document.getElementById('trw-host');
  if (!host || !host.closest('#m')) return;
  let ifr = host.querySelector('iframe');
  if (!ifr) return;
  let r = host.getBoundingClientRect();
  if (!r.width || !r.height) return;
  let sc = Math.max((r.width * 1.44) / 720, (r.height * 1.44) / 405);
  ifr.style.transform = `translate(-50%, -50%) scale(${sc.toFixed(4)})`;
}

function getTrailerCandidates(x) {
  let list = [];
  let mp4s = Array.isArray(x.mp4Trailers) && x.mp4Trailers.length
    ? x.mp4Trailers
    : (x.mp4Trailer ? [x.mp4Trailer] : []);
  let badMp4 = x._badMp4 || [];
  mp4s.forEach(u => {
    if (u && !badMp4.includes(u)) list.push({ type: 'mp4', url: u });
  });
  let ytKeys = Array.isArray(x.trailers) && x.trailers.length
    ? x.trailers
    : (x.trailer ? [x.trailer] : []);
  let badYt = x._badYt || [];
  ytKeys.forEach(k => {
    if (k && !badYt.includes(k)) list.push({ type: 'yt', key: k });
  });
  return list;
}

function updateMuteUi(muted) {
  let btn = document.getElementById('tr-mut');
  if (!btn) return;
  btn.dataset.m = muted ? '1' : '0';
  btn.innerHTML = muted ? SVG_MUTE : SVG_UNMUTE;
}

function syncTrBtn() {
  let vid = document.getElementById('tr-vid');
  if (!vid || vid.hidden) return;
  updateMuteUi(vid.muted);
}

function playYtKey(key) {
  if (!ytPlayer || !ytReady || !key) return;
  try {
    if (trWantMute) {
      ytPlayer.mute();
    } else {
      ytPlayer.unMute();
      ytPlayer.setVolume(100);
    }
    if (typeof ytPlayer.setPlaybackQuality === 'function') {
      ytPlayer.setPlaybackQuality('hd1080');
    }
    ytPlayer.loadVideoById({ videoId: key, suggestedQuality: 'hd1080' });
    ytPlayer.playVideo();
  } catch (e) {}
}

function initYtPlayer() {
  if (ytInitStarted || !window.YT || !window.YT.Player) return;
  let el = document.getElementById('tr-yt');
  if (!el) return;
  ytInitStarted = true;
  try {
    ytPlayer = new YT.Player('tr-yt', {
      width: '1280',
      height: '720',
      playerVars: {
        autoplay: 1,
        mute: 1,
        playsinline: 1,
        controls: 0,
        modestbranding: 1,
        rel: 0,
        iv_load_policy: 3,
        disablekb: 1,
        fs: 0,
        vq: 'hd1080',
        origin: location.origin
      },
      events: {
        onReady: ev => {
          ytReady = true;
          if (pendingYtKey && ed) {
            fitTrailerFrame();
            playYtKey(pendingYtKey);
          } else {
            ev.target.mute();
          }
        },
        onStateChange: ev => {
          if (!ed || !pendingYtKey) return;
          if (ev.data === 0) {
            ev.target.seekTo(0);
            ev.target.playVideo();
          } else if (ev.data === 1 || ev.data === 3) {
            if (typeof ev.target.setPlaybackQuality === 'function') {
              try { ev.target.setPlaybackQuality('hd1080'); } catch (e) {}
            }
            if (ev.data === 1 && !trWantMute && typeof ev.target.isMuted === 'function' && ev.target.isMuted()) {
              trWantMute = true;
              updateMuteUi(true);
            }
          } else if (ev.data === 2 && !trWantMute) {
            trWantMute = true;
            updateMuteUi(true);
            ev.target.mute();
            ev.target.playVideo();
          }
        },
        onError: () => {
          if (!ed || !pendingYtKey) return;
          let badKey = pendingYtKey;
          pendingYtKey = '';
          ed._badYt = [...new Set([...(ed._badYt || []), badKey])];
          ed._trIdx = 0;
          mountTrailerSlot(ed);
        }
      }
    });
  } catch (e) {
    ytInitStarted = false;
  }
}

function startTrailerPlayback() {
  let vid = document.getElementById('tr-vid');
  if (!vid || vid.hidden || !vid.getAttribute('src')) return;
  vid.playsInline = true;
  vid.setAttribute('playsinline', '');
  vid.setAttribute('webkit-playsinline', '');
  vid.defaultMuted = trWantMute;
  vid.muted = trWantMute;
  if (!trWantMute) vid.volume = 1;
  syncTrBtn();
  let p = vid.play();
  if (p && typeof p.catch === 'function') {
    p.catch(() => {
      vid.defaultMuted = true;
      vid.muted = true;
      trWantMute = true;
      syncTrBtn();
      vid.play().catch(() => {});
    });
  }
}

function prewarmTrailer(id) {
  if (!id || prewarmId === id) return;
  prewarmId = id;
  ensureTrailerHost();
  let item = D.find(x => x.id == id);
  if (!item) return;
  let firstMp4 = (Array.isArray(item.mp4Trailers) && item.mp4Trailers[0]) || item.mp4Trailer;
  if (firstMp4) {
    let lk = document.getElementById('tr-pre');
    if (!lk) {
      lk = document.createElement('link');
      lk.id = 'tr-pre';
      lk.rel = 'preload';
      lk.as = 'video';
      document.head.appendChild(lk);
    }
    if (lk.href !== firstMp4) lk.href = firstMp4;
    if (!ed) {
      let vid = document.getElementById('tr-vid');
      if (vid && vid.getAttribute('src') !== firstMp4) {
        vidClearing = true;
        vid.defaultMuted = true;
        vid.muted = true;
        vid.src = firstMp4;
        vid.load();
        setTimeout(() => { vidClearing = false; }, 0);
      }
    }
  } else if (item.title && item._trv !== TR_VER) {
    tmdbAutoTrailer(item, true);
  }
}

function trVidErr() {
  if (vidClearing || !ed) return;
  let vid = document.getElementById('tr-vid');
  let badUrl = vid?.getAttribute('src') || ed.mp4Trailer;
  if (badUrl) {
    ed._badMp4 = [...new Set([...(ed._badMp4 || []), badUrl])];
  }
  if (Array.isArray(ed.mp4Trailers)) {
    ed.mp4Trailers = ed.mp4Trailers.filter(u => u && !(ed._badMp4 || []).includes(u));
    ed.mp4Trailer = ed.mp4Trailers[0] || '';
  } else {
    ed.mp4Trailer = '';
  }
  ed._trIdx = 0;
  let orig = D.find(x => x.id == ed.id);
  if (orig) {
    orig.mp4Trailers = ed.mp4Trailers || [];
    orig.mp4Trailer = ed.mp4Trailer;
    orig._trIdx = 0;
    save();
  }
  mountTrailerSlot(ed);
}

function trCycle() {
  if (!ed) return;
  let cands = getTrailerCandidates(ed);
  if (cands.length < 2) return;
  ed._trIdx = ((ed._trIdx || 0) + 1) % cands.length;
  let orig = D.find(x => x.id == ed.id);
  if (orig) {
    orig._trIdx = ed._trIdx;
    save();
  }
  mountTrailerSlot(ed);
  toast(`Tráiler ${ed._trIdx + 1} de ${cands.length}`);
}

function trCmd(func, args = []) {
  if (ytPlayer && ytReady && typeof ytPlayer[func] === 'function') {
    try {function trCmd(func, args = []) {
  if (ytPlayer && ytReady && typeof ytPlayer[func] === 'function') {
    try {
      ytPlayer[func].apply(ytPlayer, args);
    } catch (e) {}
  }
}

// ===== Configuración opcional de TMDB =====
// Pega tu clave API v3 de TMDB si quieres búsqueda de reparto y tráilers de YouTube.
// Sin clave, Kino igualmente busca carátulas, año, género y tráilers MP4 en Apple/iTunes.
const TMDB_KEY = '';
const getTmdbKey = () => {
  if (TMDB_KEY && TMDB_KEY.trim()) return TMDB_KEY.trim();
  try { return (localStorage.getItem('kino_tmdb_key') || '').trim(); } catch (e) { return ''; }
};

let toastTimer = null;
let _trFetchSet = new Set();
let _edMetaResults = [];

function toast(msg, ms = 2600) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.textContent = String(msg ?? '');
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), ms);
}

function isFinished(x) {
  if (!x) return false;
  if (x.st === 'v') return true;
  if (x.st === 'p' || x.st === 'w') return false;
  return sc(x) != null;
}

async function cw(item) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || !item) return;
  await enqueueDirty(curUser.id, item.id);
  if (navigator.onLine) flushCloudQueue();
  else setSyncStatus('offline');
}

async function cd(itemId) {
  if (!CLOUD_ENABLED || !cloudSession || !curUser || itemId == null) return;
  await enqueueDelete(curUser.id, itemId);
  if (navigator.onLine) flushCloudQueue();
  else setSyncStatus('offline');
}

function AC(x) {
  if (!x) return [];
  if (Array.isArray(x.act) && x.act.length) {
    return x.act
      .map(a => {
        if (typeof a === 'string') return parseActorEntry(a);
        return { n: String(a?.n || a?.name || '').trim(), r: String(a?.r || '').trim().toLowerCase() };
      })
      .filter(a => a.n);
  }
  let raw = String(x.cast || '').trim();
  if (!raw) return [];
  return raw.split(/[,;/]+/).map(parseActorEntry).filter(a => a.n);
}

function parseActorEntry(str) {
  let s = String(str || '').trim();
  let r = '';
  let m = s.match(/\s*\(([pcPC])\)\s*$/);
  if (m) {
    r = m[1].toLowerCase();
    s = s.slice(0, m.index).trim();
  }
  return { n: s, r };
}

function trTap() {
  let vid = document.getElementById('tr-vid');
  let ytBox = document.getElementById('tr-yt-box');
  let usingMp4 = vid && !vid.hidden && vid.getAttribute('src');
  if (usingMp4) {
    if (vid.paused) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
    return;
  }
  if (ytBox && !ytBox.hidden && pendingYtKey && ytPlayer && ytReady) {
    trMute(document.getElementById('tr-mut'));
  }
}

function trMute(btn) {
  trWantMute = !trWantMute;
  let vid = document.getElementById('tr-vid');
  if (vid && !vid.hidden && vid.getAttribute('src')) {
    vid.defaultMuted = trWantMute;
    vid.muted = trWantMute;
    if (!trWantMute) {
      vid.volume = 1;
      vid.play().catch(() => {});
    }
  }
  if (ytPlayer && ytReady && pendingYtKey) {
    if (trWantMute) {
      trCmd('mute');
    } else {
      trCmd('unMute');
      trCmd('setVolume', [100]);
      trCmd('playVideo');
    }
  }
  updateMuteUi(trWantMute);
  if (btn) btn.blur();
}

function mountTrailerSlot(x) {
  let slot = document.getElementById('tr-slot');
  if (!slot || !x) return;
  let host = ensureTrailerHost();
  let vid = document.getElementById('tr-vid');
  let ytBox = document.getElementById('tr-yt-box');
  let cyc = document.getElementById('tr-cyc');
  let cands = getTrailerCandidates(x);

  if (!cands.length) {
    parkTrailerHost();
    slot.innerHTML = `<div class="tr-empty">Sin tráiler disponible</div>`;
    return;
  }

  let idx = Number.isInteger(x._trIdx) ? x._trIdx : 0;
  if (idx < 0 || idx >= cands.length) idx = 0;
  x._trIdx = idx;
  let cand = cands[idx];

  if (host.parentNode !== slot) {
    slot.innerHTML = '';
    slot.appendChild(host);
  }
  if (cyc) cyc.style.display = cands.length > 1 ? 'flex' : 'none';
  updateMuteUi(trWantMute);

  if (cand.type === 'mp4') {
    pendingYtKey = '';
    if (ytBox) ytBox.hidden = true;
    if (ytPlayer && ytReady) {
      try { ytPlayer.mute(); ytPlayer.stopVideo(); } catch (e) {}
    }
    if (vid) {
      vid.hidden = false;
      if (vid.getAttribute('src') !== cand.url) {
        vidClearing = true;
        vid.defaultMuted = trWantMute;
        vid.muted = trWantMute;
        vid.src = cand.url;
        vid.load();
        setTimeout(() => { vidClearing = false; }, 0);
      }
      startTrailerPlayback();
    }
  } else {
    if (vid) {
      vidClearing = true;
      try {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      } catch (e) {}
      vid.hidden = true;
      setTimeout(() => { vidClearing = false; }, 0);
    }
    if (ytBox) ytBox.hidden = false;
    pendingYtKey = cand.key;
    loadYtApi();
    if (window.YT && window.YT.Player && !ytInitStarted) {
      initYtPlayer();
    }
    fitTrailerFrame();
    if (ytReady && ytPlayer) {
      playYtKey(cand.key);
    }
    clearTrTimers();
    trTimers.push(setTimeout(fitTrailerFrame, 120));
    trTimers.push(setTimeout(fitTrailerFrame, 450));
  }
}

async function fetchItunesResults(title, year = '', type = 'm') {
  let cleanT = String(title || '').trim();
  if (!cleanT) return [];
  const countries = ['es', 'us'];
  const term = encodeURIComponent(year ? `${cleanT} ${year}` : cleanT);
  const mediaParam = type === 's' ? 'media=tvShow&entity=tvSeason' : 'media=movie&entity=movie';

  for (let c of countries) {
    try {
      let res = await fetch(`https://itunes.apple.com/search?term=${term}&country=${c}&${mediaParam}&limit=8`);
      if (!res.ok) continue;
      let data = await res.json();
      let list = Array.isArray(data?.results) ? data.results : [];
      if (list.length) return list;
    } catch (e) {}
  }
  if (year) return fetchItunesResults(cleanT, '', type);
  return [];
}

function mapItunesItem(r, type = 'm') {
  let title = r.trackName || r.collectionName || '';
  let yr = r.releaseDate ? String(r.releaseDate).slice(0, 4) : '';
  let art = r.artworkUrl100 ? String(r.artworkUrl100).replace(/100x100bb/i, '600x600bb') : '';
  return {
    source: 'itunes',
    title,
    year: yr,
    type,
    dir: type === 'm' ? (r.artistName || '') : '',
    genre: r.primaryGenreName || '',
    cast: '',
    cover: art,
    mp4: r.previewUrl || '',
    yt: ''
  };
}

async function tmdbAutoTrailer(item, quiet = false) {
  if (!item || !item.title || !navigator.onLine) return;
  let idKey = String(item.id || item.title);
  if (_trFetchSet.has(idKey)) return;
  _trFetchSet.add(idKey);

  try {
    let mp4s = [...(Array.isArray(item.mp4Trailers) ? item.mp4Trailers : (item.mp4Trailer ? [item.mp4Trailer] : []))];
    let yts = [...(Array.isArray(item.trailers) ? item.trailers : (item.trailer ? [item.trailer] : []))];

    let itunesList = await fetchItunesResults(item.title, item.year, item.type || 'm');
    let wantNorm = normTitleOnly(item.title);
    let exact = itunesList.filter(r => {
      let rt = normTitleOnly(r.trackName || r.collectionName || '');
      let ry = r.releaseDate ? String(r.releaseDate).slice(0, 4) : '';
      let titleOk = rt === wantNorm || rt.includes(wantNorm) || wantNorm.includes(rt);
      let yearOk = !item.year || !ry || Math.abs(parseInt(ry, 10) - parseInt(item.year, 10)) <= 1;
      return titleOk && yearOk && r.previewUrl;
    });
    exact.forEach(r => {
      if (r.previewUrl && !mp4s.includes(r.previewUrl)) mp4s.push(r.previewUrl);
    });

    let tKey = getTmdbKey();
    if (tKey) {
      let tType = item.type === 's' ? 'tv' : 'movie';
      let yParam = item.year ? (tType === 'tv' ? `&first_air_date_year=${encodeURIComponent(item.year)}` : `&year=${encodeURIComponent(item.year)}`) : '';
      try {
        let sRes = await fetch(`https://api.themoviedb.org/3/search/${tType}?api_key=${encodeURIComponent(tKey)}&language=es-ES&query=${encodeURIComponent(item.title)}${yParam}`);
        if (sRes.ok) {
          let sData = await sRes.json();
          let hit = sData?.results?.[0];
          if (hit?.id) {
            for (let lang of ['es-ES', 'en-US']) {
              let vRes = await fetch(`https://api.themoviedb.org/3/${tType}/${hit.id}/videos?api_key=${encodeURIComponent(tKey)}&language=${lang}`);
              if (!vRes.ok) continue;
              let vData = await vRes.json();
              (vData?.results || [])
                .filter(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser') && v.key)
                .forEach(v => { if (!yts.includes(v.key)) yts.push(v.key); });
            }
          }
        }
      } catch (e) {}
    }

    mp4s = mp4s.filter(Boolean).slice(0, 5);
    yts = yts.filter(Boolean).slice(0, 5);

    item.mp4Trailers = mp4s;
    item.mp4Trailer = mp4s[0] || '';
    item.trailers = yts;
    item.trailer = yts[0] || '';
    item._trv = TR_VER;

    let orig = D.find(x => x.id == item.id);
    if (orig) {
      orig.mp4Trailers = item.mp4Trailers;
      orig.mp4Trailer = item.mp4Trailer;
      orig.trailers = item.trailers;
      orig.trailer = item.trailer;
      orig._trv = TR_VER;
      await save();
    }
    if (ed && ed.id == item.id) {
      ed.mp4Trailers = item.mp4Trailers;
      ed.mp4Trailer = item.mp4Trailer;
      ed.trailers = item.trailers;
      ed.trailer = item.trailer;
      ed._trv = TR_VER;
      mountTrailerSlot(ed);
    } else if (!quiet && !mp4s.length && !yts.length) {
      toast('No se encontró tráiler');
    }
  } finally {
    _trFetchSet.delete(idKey);
  }
}

function preloadTrailers() {
  if (!navigator.onLine || !D.length) return;
  let first = D.find(x => x && x.title && !x.mp4Trailer && x._trv !== TR_VER);
  if (first) {
    setTimeout(() => tmdbAutoTrailer(first, true), 1200);
  }
}

async function edSearchMeta() {
  if (!ed) return;
  let title = ($('#ed-title')?.value || ed.title || '').trim();
  let year = ($('#ed-year')?.value || ed.year || '').trim();
  let type = $('#ed-type')?.value || ed.type || 'm';
  if (!title) return toast('Escribe un título primero');
  if (!navigator.onLine) return toast('Sin conexión');

  let box = document.getElementById('ed-meta-res');
  if (box) box.innerHTML = `<p class="su" style="margin:6px 0">Buscando «${E(title)}»…</p>`;

  let results = [];
  let tKey = getTmdbKey();
  if (tKey) {
    try {
      let tType = type === 's' ? 'tv' : 'movie';
      let res = await fetch(`https://api.themoviedb.org/3/search/${tType}?api_key=${encodeURIComponent(tKey)}&language=es-ES&query=${encodeURIComponent(title)}`);
      if (res.ok) {
        let data = await res.json();
        (data?.results || []).slice(0, 6).forEach(r => {
          let dt = r.release_date || r.first_air_date || '';
          results.push({
            source: 'tmdb',
            tmdbId: r.id,
            title: r.title || r.name || '',
            year: dt ? dt.slice(0, 4) : '',
            type,
            cover: r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : '',
            dir: '',
            genre: '',
            cast: '',
            mp4: ''
          });
        });
      }
    } catch (e) {}
  }

  let itRes = await fetchItunesResults(title, year, type);
  itRes.slice(0, 5).forEach(r => results.push(mapItunesItem(r, type)));

  _edMetaResults = results;
  if (!box) return;
  if (!results.length) {
    box.innerHTML = `<p class="su" style="margin:6px 0">No se encontraron resultados.</p>`;
    return;
  }
  box.innerHTML = results.map((r, i) => `
    <button type="button" class="meta-hit" onclick="edApplyMeta(${i})">
      ${r.cover ? `<img src="${E(r.cover)}" alt="">` : `<span class="meta-ph">${E(r.title.slice(0, 1))}</span>`}
      <span class="meta-tx">
        <b>${E(r.title)}</b>
        <small>${E([r.year, r.dir, r.source === 'tmdb' ? 'TMDB' : 'Apple/iTunes'].filter(Boolean).join(' · '))}</small>
      </span>
    </button>
  `).join('');
}

async function edApplyMeta(idx) {
  let r = _edMetaResults[idx];
  if (!r || !ed) return;
  ed.title = r.title || ed.title;
  if (r.year) ed.year = r.year;
  if (r.cover) ed.cover = r.cover;
  if (r.dir) ed.dir = r.dir;
  if (r.genre) ed.genre = r.genre;
  if (r.mp4) {
    ed.mp4Trailers = [...new Set([r.mp4, ...(ed.mp4Trailers || [])])];
    ed.mp4Trailer = ed.mp4Trailers[0];
  }

  if (r.source === 'tmdb' && r.tmdbId && getTmdbKey()) {
    try {
      let tKey = getTmdbKey();
      let tType = r.type === 's' ? 'tv' : 'movie';
      let dRes = await fetch(`https://api.themoviedb.org/3/${tType}/${r.tmdbId}?api_key=${encodeURIComponent(tKey)}&language=es-ES&append_to_response=credits,videos`);
      if (dRes.ok) {
        let d = await dRes.json();
        if (Array.isArray(d.genres) && d.genres.length) {
          ed.genre = d.genres.map(g => g.name).slice(0, 3).join(', ');
        }
        if (tType === 'movie') {
          let dirs = (d.credits?.crew || []).filter(c => c.job === 'Director').map(c => c.name);
          if (dirs.length) ed.dir = dirs.join(' / ');
        } else if (Array.isArray(d.created_by) && d.created_by.length) {
          ed.dir = d.created_by.map(c => c.name).join(' / ');
        }
        let castList = (d.credits?.cast || []).slice(0, 6);
        if (castList.length) {
          ed.act = castList.map((c, ci) => ({ n: c.name, r: ci === 0 ? 'p' : (ci <= 2 ? 'c' : '') }));
          ed.cast = ed.act.map(a => a.n + (a.r ? ` (${a.r})` : '')).join(', ');
        }
        let yts = (d.videos?.results || [])
          .filter(v => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser') && v.key)
          .map(v => v.key);
        if (yts.length) {
          ed.trailers = [...new Set([...yts, ...(ed.trailers || [])])].slice(0, 5);
          ed.trailer = ed.trailers[0];
        }
      }
    } catch (e) {}
  }

  _edMetaResults = [];
  R();
  toast('Datos cargados');
  tmdbAutoTrailer(ed, true);
}

// ===== Copia de seguridad y actualización =====
function dw() {
  try {
    let payload = JSON.stringify(D.map(cleanItemForCloud), null, 2);
    let blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    let url = URL.createObjectURL(blob);
    let a = document.createElement('a');
    a.href = url;
    a.download = `kino-copia-${curUser?.handle || 'local'}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Copia descargada');
  } catch (e) {
    toast('No se pudo exportar la copia');
  }
}

async function lf(input) {
  let file = input?.files?.[0];
  if (!file) return;
  try {
    let txt = await file.text();
    let parsed = JSON.parse(txt);
    let arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : null);
    if (!arr) {
      toast('El archivo no tiene un formato válido');
      return;
    }
    let clean = arr.filter(x => x && x.title).map((x, idx) => ({
      ...x,
      id: x.id || (Date.now() + idx),
      type: x.type === 's' ? 's' : 'm',
      st: x.st || (sc(x) != null ? 'v' : 'p'),
      seasons: Array.isArray(x.seasons) ? x.seasons : []
    }));
    D = clean;
    await save();
    if (CLOUD_ENABLED && cloudSession && curUser) {
      toast('Subiendo copia a la nube…');
      await cloudReplaceAll(D);
    }
    closeBackupModal();
    R();
    toast(`${D.length} ${D.length === 1 ? 'título importado' : 'títulos importados'}`);
  } catch (e) {
    toast('No se pudo leer el archivo .json');
  } finally {
    if (input) input.value = '';
  }
}

async function checkAppUpdate() {
  toast('Buscando actualización…');
  try {
    if ('caches' in window) {
      let keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      let regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.update().catch(() => {})));
    }
  } catch (e) {}
  let u = new URL(location.href);
  u.searchParams.set('v', Date.now().toString());
  location.replace(u.toString());
}

// ===== Menú de ordenación por doble toque =====
function closeSortMenu() {
  if (!sortMenuKey) return;
  sortMenuKey = '';
  document.querySelectorAll('.sort-pop').forEach(el => el.remove());
}

function handleCatTap(catKey) {
  let now = Date.now();
  let isDouble = dbc && dbc.k === catKey && (now - dbc.t) < 420;
  dbc = { k: catKey, t: now };

  if (isDouble) {
    sortMenuKey = sortMenuKey === catKey ? '' : catKey;
    dbc = null;
    R();
    return;
  }
  if (f !== catKey) {
    f = catKey;
    sort = sortBy[catKey] || 'new';
    sortMenuKey = '';
    R();
  } else if (sortMenuKey) {
    sortMenuKey = '';
    R();
  }
}

function pickSort(catKey, sortKey) {
  f = catKey;
  sortBy[catKey] = sortKey;
  sort = sortKey;
  sortMenuKey = '';
  R();
}

// ===== Biblioteca: Vistas / Pendientes / Viendo =====
function getTabItems(tKey = tab) {
  if (tKey === 'p') return D.filter(x => x && x.st === 'p');
  if (tKey === 'w') return D.filter(x => x && x.st === 'w');
  return D.filter(isFinished);
}

function getFilteredSortedItems() {
  let base = getTabItems(tab);
  let qLow = String(q || '').trim().toLowerCase();
  let list = base.filter(x =>
    (f === 'all' || (x.type || 'm') === f) &&
    (!gf || mainGenre(x).toLowerCase() === gf.toLowerCase()) &&
    (!yf || String(x.year || '').trim() === yf) &&
    (!qLow || [x.title, x.dir, x.cast, x.genre, x.year, x.rev].join(' ').toLowerCase().includes(qLow))
  );
  let sk = sortBy[f] || sort || 'new';
  list.sort(
    sk === 'top' ? (a, b) => (sc(b) ?? -1) - (sc(a) ?? -1) || (a.ro ?? 1e9) - (b.ro ?? 1e9) || (b.t || 0) - (a.t || 0) :
    sk === 'bot' ? (a, b) => (sc(a) ?? 99) - (sc(b) ?? 99) || String(a.title || '').localeCompare(String(b.title || ''), 'es') :
    sk === 'az'  ? (a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'es') :
    (a, b) => (b.t || 0) - (a.t || 0)
  );
  return list;
}

function buildLibraryGridHtml() {
  let list = getFilteredSortedItems();
  if (!list.length) {
    let emptyTxt = tab === 'p' ? 'No tienes títulos en Pendientes.' : tab === 'w' ? 'No estás viendo nada ahora.' : 'No hay títulos todavía.';
    return `<p class="em">${(q || gf || yf || f !== 'all') ? 'No hay resultados con esos filtros.' : emptyTxt}</p>`;
  }
  let showScore = tab === 'l';
  return `<p class="su" style="margin:6px 0 10px">${list.length} ${list.length === 1 ? 'título' : 'títulos'}${(sortBy[f] || 'new') !== 'new' ? ` · ${E(SORT_LABELS[sortBy[f]] || '')}` : ''}</p>
    <div class="g">${list.map(x => {
      let sVal = sc(x);
      let badge = (showScore && sVal != null) ? `<b class="bd">${fm(sVal)}</b>` : (sVal != null && tab === 'w' ? `<b class="bd">${fm(sVal)}</b>` : '');
      return `<div class="cd" data-id="${E(String(x.id))}" onpointerdown="prewarmTrailer(${Number(x.id) || 0})" onmouseenter="prewarmTrailer(${Number(x.id) || 0})" onclick="openEditor(this.dataset.id)">
        <div class="cv">${cov(x)}${badge}${x.type === 's' ? '<i class="tg">Serie</i>' : ''}</div>
        <p class="ti">${E(x.title)}</p>
        <p class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</p>
      </div>`;
    }).join('')}</div>`;
}

function renderGridOnly() {
  let wrap = document.getElementById('lib-grid');
  if (wrap) wrap.innerHTML = buildLibraryGridHtml();
}

function renderTopBar(title, showAdd = true) {
  let u = curUser;
  let hasReq = social.requests.length > 0;
  let uBtn = u
    ? `<button type="button" class="u-pill" onclick="openAccountTab()" aria-label="Abrir perfil">
        <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}${hasReq ? '<i class="u-dot" aria-hidden="true"></i>' : ''}</i>
        <span>${E(u.name.split(' ')[0] || u.handle)}</span>
      </button>`
    : '';
  return `<div class="top-hd">
    <h1>${E(title)}</h1>
    <div class="top-acts">
      ${showAdd ? `<button type="button" class="btn add-btn" onclick="openNewItem()">+ Añadir</button>` : ''}
      ${uBtn}
    </div>
  </div>`;
}

function renderLibraryView() {
  let title = tab === 'p' ? 'Pendientes' : tab === 'w' ? 'Viendo' : 'Vistas';
  let base = getTabItems(tab);

  let gm = new Map();
  base.map(mainGenre).filter(Boolean).forEach(g => {
    let k = g.toLowerCase();
    if (!gm.has(k)) gm.set(k, g);
  });
  let genres = [...gm.values()].sort((a, b) => a.localeCompare(b, 'es'));
  if (gf && !genres.some(g => g.toLowerCase() === gf.toLowerCase())) gf = '';

  let years = [...new Set(base.map(x => String(x.year || '').trim()).filter(Boolean))].sort((a, b) => b.localeCompare(a));
  if (yf && !years.includes(yf)) yf = '';

  let cats = ['all', 'm', 's'].map(k => {
    let active = f === k;
    let curSk = sortBy[k] || 'new';
    let pop = sortMenuKey === k ? `<div class="sort-pop" onclick="event.stopPropagation()">
      ${SORT_OPTS.map(([sk, lbl]) => `<button type="button" class="sort-opt${curSk === sk ? ' on' : ''}" onclick="pickSort('${k}','${sk}')">${E(lbl)}</button>`).join('')}
    </div>` : '';
    return `<div class="cat-slot">
      <button type="button" class="chip${active ? ' on' : ''}" onclick="event.stopPropagation();handleCatTap('${k}')">${E(SECTION_LABELS[k])}</button>
      ${pop}
    </div>`;
  }).join('');

  return `${renderTopBar(title, true)}
    <input id="s" type="search" class="lib-search" value="${E(q)}" placeholder="Buscar título, director, actor, año…" oninput="q=this.value;renderGridOnly()">
    <div class="row2" style="margin-bottom:10px">
      <select aria-label="Filtrar por género" onchange="gf=this.value;R()">
        <option value="">Géneros</option>
        ${genres.map(g => `<option value="${E(g)}"${g.toLowerCase() === gf.toLowerCase() ? ' selected' : ''}>${E(g)}</option>`).join('')}
      </select>
      <select aria-label="Filtrar por año" onchange="yf=this.value;R()">
        <option value="">Años</option>
        ${years.map(y => `<option value="${E(y)}"${y === yf ? ' selected' : ''}>${E(y)}</option>`).join('')}
      </select>
    </div>
    <div class="cat-row">${cats}</div>
    <div id="lib-grid">${buildLibraryGridHtml()}</div>`;
}

// ===== Editor de ficha =====
function openNewItem() {
  parkTrailerHost();
  closeSortMenu();
  _edMetaResults = [];
  let defSt = tab === 'p' ? 'p' : tab === 'w' ? 'w' : 'v';
  ed = {
    _isNew: true,
    id: Date.now(),
    type: 'm',
    st: defSt,
    title: '',
    dir: '',
    year: '',
    genre: '',
    cast: '',
    rev: '',
    score: null,
    m: null,
    seasons: [{ m: null, eps: [] }],
    cover: '',
    trailer: '',
    trailers: [],
    mp4Trailer: '',
    mp4Trailers: [],
    t: Date.now()
  };
  R();
  scrollTo({ top: 0, behavior: 'smooth' });
}

function openEditor(id) {
  let orig = D.find(x => String(x.id) === String(id));
  if (!orig) return;
  parkTrailerHost();
  closeSortMenu();
  _edMetaResults = [];
  ed = JSON.parse(JSON.stringify(orig));
  if (!Array.isArray(ed.seasons)) ed.seasons = [];
  if (!ed.st) ed.st = sc(ed) != null ? 'v' : 'p';
  R();
  scrollTo({ top: 0, behavior: 'smooth' });
  if (ed.title && ed._trv !== TR_VER) {
    tmdbAutoTrailer(ed, true);
  }
}

function closeEditor() {
  parkTrailerHost();
  _edMetaResults = [];
  ed = null;
  R();
}

function edSyncCalcLabels() {
  if (!ed) return;
  if (ed.type === 's') {
    (ed.seasons || []).forEach((s, si) => {
      let el = document.getElementById(`ed-savg-${si}`);
      if (el) el.textContent = fm(SS(s));
    });
    let tot = document.getElementById('ed-tot-sc');
    if (tot) tot.textContent = fm(sc(ed));
  }
}

function edAddSeason() {
  if (!ed) return;
  if (!Array.isArray(ed.seasons)) ed.seasons = [];
  ed.seasons.push({ m: null, eps: [] });
  R();
}

function edDelSeason(si) {
  if (!ed || !Array.isArray(ed.seasons)) return;
  ed.seasons.splice(si, 1);
  R();
}

function edAddEp(si) {
  if (!ed || !ed.seasons?.[si]) return;
  ed.seasons[si].eps.push({ s: null });
  R();
}

function edDelEp(si, ei) {
  if (!ed || !ed.seasons?.[si]?.eps) return;
  ed.seasons[si].eps.splice(ei, 1);
  R();
}

function edSetSeasonScore(si, val) {
  if (!ed || !ed.seasons?.[si]) return;
  ed.seasons[si].m = n(val);
  edSyncCalcLabels();
}

function edSetEpScore(si, ei, val) {
  if (!ed || !ed.seasons?.[si]?.eps?.[ei]) return;
  ed.seasons[si].eps[ei].s = n(val);
  edSyncCalcLabels();
}

function edToggleGenre(g) {
  if (!ed) return;
  let list = String(ed.genre || '').split(',').map(s => s.trim()).filter(Boolean);
  let idx = list.findIndex(x => x.toLowerCase() === g.toLowerCase());
  if (idx >= 0) list.splice(idx, 1);
  else list.push(g);
  ed.genre = list.join(', ');
  let inp = document.getElementById('ed-genre');
  if (inp) inp.value = ed.genre;
  document.querySelectorAll('.gn-chip').forEach(b => {
    let on = list.some(x => x.toLowerCase() === b.dataset.g.toLowerCase());
    b.classList.toggle('on', on);
  });
}

function renderEditorView() {
  if (!ed) return renderLibraryView();
  let curGenres = String(ed.genre || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  let allGenreChips = [...MAIN_GENRES, ...SUB_GENRES];

  let scoreSection = '';
  if (ed.type === 's') {
    scoreSection = `
      <div class="ed-card">
        <div class="ed-sc-hd">
          <b>Nota de la serie</b>
          <span class="ed-tot">Media: <b id="ed-tot-sc">${fm(sc(ed))}</b></span>
        </div>
        <label class="lb">Nota manual global (opcional, sobreescribe la media)
          <input type="text" inputmode="decimal" value="${ed.m != null ? E(String(ed.m).replace('.', ',')) : ''}" placeholder="0–10" oninput="ed.m=n(this.value);edSyncCalcLabels()">
        </label>
        <div class="ed-seasons">
          ${(ed.seasons || []).map((s, si) => `
            <div class="ed-sea">
              <div class="ed-sea-hd">
                <b>Temporada ${si + 1} · <span id="ed-savg-${si}">${fm(SS(s))}</span></b>
                <div style="display:flex;gap:6px">
                  <button type="button" class="soc-btn muted sm" onclick="edAddEp(${si})">+ Ep.</button>
                  <button type="button" class="soc-ico-btn" aria-label="Eliminar temporada" onclick="edDelSeason(${si})">✕</button>
                </div>
              </div>
              <label class="lb" style="margin-top:6px">Nota manual T${si + 1}
                <input type="text" inputmode="decimal" value="${s.m != null ? E(String(s.m).replace('.', ',')) : ''}" placeholder="Opcional (0–10)" oninput="edSetSeasonScore(${si},this.value)">
              </label>
              ${(s.eps || []).length ? `<div class="ed-eps">
                ${s.eps.map((ep, ei) => `
                  <div class="ed-ep">
                    <span>E${ei + 1}</span>
                    <input type="text" inputmode="decimal" value="${ep.s != null ? E(String(ep.s).replace('.', ',')) : ''}" placeholder="–" oninput="edSetEpScore(${si},${ei},this.value)">
                    <button type="button" class="soc-ico-btn sm-x" aria-label="Quitar episodio" onclick="edDelEp(${si},${ei})">✕</button>
                  </div>
                `).join('')}
              </div>` : ''}
            </div>
          `).join('')}
        </div>
        <button type="button" class="btn alt" style="width:100%;margin-top:8px" onclick="edAddSeason()">+ Añadir temporada</button>
      </div>
    `;
  } else {
    scoreSection = `
      <div class="ed-card">
        <label class="lb">Nota (0 – 10)
          <input type="text" inputmode="decimal" value="${ed.score != null ? E(String(ed.score).replace('.', ',')) : ''}" placeholder="Ej: 8,5" oninput="ed.score=n(this.value)">
        </label>
      </div>
    `;
  }

  return `
    <div class="top-hd" style="margin-bottom:10px">
      <button type="button" class="sm" onclick="closeEditor()">← Volver</button>
      <div style="display:flex;gap:8px">
        ${ed._isNew ? '' : `<button type="button" class="sm danger-sm" onclick="deleteCurrentItem()">Eliminar</button>`}
        <button type="button" class="btn add-btn" onclick="saveEditor()">Guardar</button>
      </div>
    </div>

    <div id="tr-slot" class="tr-slot"></div>

    <div class="ed-card">
      <div class="ed-meta-row">
        <div class="ed-cov-prev">${cov(ed)}</div>
        <div style="flex:1;min-width:0">
          <label class="lb" style="margin-top:0">Título
            <input id="ed-title" type="text" value="${E(ed.title)}" placeholder="Nombre de la película o serie" oninput="ed.title=this.value">
          </label>
          <div style="display:flex;gap:8px;margin-top:8px">
            <button type="button" class="btn alt" style="flex:1;padding:9px 8px;font-size:12.5px" onclick="edSearchMeta()">Buscar datos</button>
            <button type="button" class="btn alt" style="flex:1;padding:9px 8px;font-size:12.5px" onclick="tmdbAutoTrailer(ed,false)">Buscar tráiler</button>
          </div>
        </div>
      </div>
      <div id="ed-meta-res"></div>
      <div class="row2" style="margin-top:10px">
        <label class="lb" style="margin:0">Tipo
          <select id="ed-type" onchange="ed.type=this.value;if(ed.type==='s'&&(!ed.seasons||!ed.seasons.length))ed.seasons=[{m:null,eps:[]}];R()">
            <option value="m"${ed.type !== 's' ? ' selected' : ''}>Película</option>
            <option value="s"${ed.type === 's' ? ' selected' : ''}>Serie</option>
          </select>
        </label>
        <label class="lb" style="margin:0">Estado
          <select onchange="ed.st=this.value">
            <option value="v"${ed.st === 'v' ? ' selected' : ''}>Vista</option>
            <option value="w"${ed.st === 'w' ? ' selected' : ''}>Viendo</option>
            <option value="p"${ed.st === 'p' ? ' selected' : ''}>Pendiente</option>
          </select>
        </label>
      </div>
      <div class="row2" style="margin-top:10px">
        <label class="lb" style="margin:0">Director / Creador
          <input type="text" value="${E(ed.dir || '')}" placeholder="Ej: Nolan" oninput="ed.dir=this.value">
        </label>
        <label class="lb" style="margin:0">Año
          <input id="ed-year" type="text" inputmode="numeric" value="${E(ed.year || '')}" placeholder="2026" oninput="ed.year=this.value">
        </label>
      </div>
      <label class="lb">Género(s)
        <div style="display:flex;gap:8px;align-items:center">
          <input id="ed-genre" type="text" value="${E(ed.genre || '')}" placeholder="Drama, Thriller…" oninput="ed.genre=this.value">
          <button type="button" class="soc-btn muted sm" onclick="tge=!tge;document.getElementById('ed-gn-box').style.display=tge?'flex':'none'">Lista</button>
        </div>
      </label>
      <div id="ed-gn-box" class="gn-box" style="display:${tge ? 'flex' : 'none'}">
        ${allGenreChips.map(g => `<button type="button" class="gn-chip${curGenres.includes(g.toLowerCase()) ? ' on' : ''}" data-g="${E(g)}" onclick="edToggleGenre(this.dataset.g)">${E(g)}</button>`).join('')}
      </div>
      <label class="lb">Reparto <small class="su">(añade (p) prota o (c) secundario)</small>
        <input type="text" value="${E(ed.cast || '')}" placeholder="Actor 1 (p), Actor 2 (c)" oninput="ed.cast=this.value;delete ed.act">
      </label>
      <label class="lb">URL de carátula (opcional)
        <input type="url" value="${E(ed.cover || '')}" placeholder="https://…" oninput="ed.cover=this.value">
      </label>
    </div>

    ${scoreSection}

    <div class="ed-card">
      <label class="lb" style="margin-top:0">Reseña personal
        <textarea rows="4" placeholder="Escribe qué te pareció…" oninput="ed.rev=this.value">${E(ed.rev || '')}</textarea>
      </label>
    </div>

    <button type="button" class="btn" style="width:100%;height:48px;margin-top:6px" onclick="saveEditor()">Guardar ficha</button>
  `;
}

async function saveEditor() {
  if (!ed) return;
  let title = String(ed.title || '').trim();
  if (!title) return toast('Escribe el título');

  let clean = { ...ed };
  let isNew = !!clean._isNew;
  delete clean._isNew;
  delete clean._badMp4;
  delete clean._badYt;
  clean.title = title;
  clean.dir = String(clean.dir || '').trim();
  clean.year = String(clean.year || '').trim();
  clean.genre = String(clean.genre || '').trim();
  clean.cast = String(clean.cast || '').trim();
  clean.rev = String(clean.rev || '').trim();
  clean.cover = String(clean.cover || '').trim();
  clean.type = clean.type === 's' ? 's' : 'm';
  clean.st = ['v', 'w', 'p'].includes(clean.st) ? clean.st : 'v';
  clean.t = isNew ? Date.now() : (clean.t || Date.now());
  if (!clean.act && clean.cast) clean.act = AC(clean);

  let idx = D.findIndex(x => String(x.id) === String(clean.id));
  if (idx >= 0) D[idx] = clean;
  else D.unshift(clean);

  await save();
  cw(clean);
  parkTrailerHost();
  _edMetaResults = [];
  ed = null;
  R();
  toast(isNew ? 'Ficha creada' : 'Ficha guardada');

  if (isFinished(clean) && sc(clean) != null) {
    checkFriendReviewsAfterSave(clean);
  }
}

async function deleteCurrentItem() {
  if (!ed || ed._isNew) return;
  if (!confirm(`¿Eliminar «${ed.title}»?`)) return;
  let delId = ed.id;
  D = D.filter(x => String(x.id) !== String(delId));
  await save();
  cd(delId);
  parkTrailerHost();
  ed = null;
  R();
  toast('Ficha eliminada');
}

// ===== Stats =====
function renderStatsView() {
  let finished = D.filter(isFinished);
  let rated = finished.filter(x => sc(x) != null);
  let movies = finished.filter(x => x.type !== 's').length;
  let series = finished.filter(x => x.type === 's').length;
  let pending = D.filter(x => x.st === 'p').length;
  let watching = D.filter(x => x.st === 'w').length;
  let avg = av(rated.map(x => sc(x)));

  let genreMap = {};
  finished.forEach(x => {
    let g = mainGenre(x);
    if (!g) return;
    if (!genreMap[g]) genreMap[g] = { c: 0, s: [] };
    genreMap[g].c++;
    let v = sc(x);
    if (v != null) genreMap[g].s.push(v);
  });
  let topGenres = Object.entries(genreMap)
    .map(([name, o]) => ({ name, count: o.c, avg: av(o.s) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
  let maxG = topGenres[0]?.count || 1;

  let peopleMap = {};
  finished.forEach(x => {
    let list = hk === 'a'
      ? AC(x)
      : String(x.dir || '').split('/').map(s => ({ n: s.trim(), r: '' })).filter(a => a.n);
    list.forEach(a => {
      let e = peopleMap[a.n] = peopleMap[a.n] || { c: 0, p: 0, co: 0 };
      e.c++;
      if (a.r === 'p') e.p++;
      if (a.r === 'c') e.co++;
    });
  });
  let topPeople = Object.entries(peopleMap)
    .map(([name, e]) => [name, e.c, e.p, e.co])
    .sort((a, b) => b[1] - a[1] || (3 * b[2] + b[3]) - (3 * a[2] + a[3]) || a[0].localeCompare(b[0], 'es'))
    .slice(0, 10);

  let top10 = [...rated]
    .sort((a, b) => sc(b) - sc(a) || (a.ro ?? 1e9) - (b.ro ?? 1e9))
    .slice(0, 10);

  return `${renderTopBar('Stats', false)}
    <div class="kp" style="grid-template-columns:repeat(4,1fr)">
      <div><b>${finished.length}</b>vistas</div>
      <div><b>${fm(avg)}</b>media</div>
      <div><b>${movies}</b>películas</div>
      <div><b>${series}</b>series</div>
    </div>
    <div class="kp">
      <div><b>${pending}</b>pendientes</div>
      <div><b>${watching}</b>viendo</div>
    </div>

    ${topGenres.length ? `
      <h3>Géneros principales</h3>
      <div class="acc-card" style="padding:12px 14px">
        ${topGenres.map(g => `
          <div class="bar-row">
            <div class="bar-lb"><span>${E(g.name)}</span><small>${g.count}${g.avg != null ? ` · ${fm(g.avg)}` : ''}</small></div>
            <div class="bar-tr"><i style="width:${Math.round((g.count / maxG) * 100)}%"></i></div>
          </div>
        `).join('')}
      </div>
    ` : ''}

    <div style="display:flex;align-items:center;justify-content:space-between;margin:18px 0 8px">
      <h3 style="margin:0">${hk === 'a' ? 'Actores más vistos' : 'Directores más vistos'}</h3>
      <div class="st-tg">
        <button type="button" class="chip${hk !== 'a' ? ' on' : ''}" onclick="hk='d';R()">Directores</button>
        <button type="button" class="chip${hk === 'a' ? ' on' : ''}" onclick="hk='a';R()">Actores</button>
      </div>
    </div>
    ${topPeople.length
      ? topPeople.map(([name, cnt], i) => `<div class="ro"><span>${i + 1}. ${E(name)}</span><b>${cnt}</b></div>`).join('')
      : `<p class="em">Sin datos suficientes todavía.</p>`}

    <h3 style="margin-top:18px">Mejor valoradas</h3>
    ${top10.length
      ? top10.map((x, i) => `<div class="ro" style="cursor:pointer" data-id="${E(String(x.id))}" onclick="openEditor(this.dataset.id)"><span>${i + 1}. ${E(x.title)}</span><b>${fm(sc(x))}</b></div>`).join('')
      : `<p class="em">Puntúa alguna película o serie para ver tu top.</p>`}`;
}

// ===== Vista de Perfil / Cuenta =====
function renderColorPicker() {
  return `<div class="col-pick">
    ${AVATAR_COLORS.map((pair, i) =>
      `<button type="button" class="col-sw${accColorIdx === i ? ' on' : ''}" style="background:linear-gradient(135deg,${pair[0]},${pair[1]})" aria-label="Color ${i + 1}" onclick="accColorIdx=${i};R()"></button>`
    ).join('')}
  </div>`;
}

function renderAuthView() {
  if (!CLOUD_ENABLED) {
    return `
      <div class="top-hd"><h1>Kino</h1></div>
      <div class="acc-card">
        <div class="acc-tabs" style="margin-bottom:14px">
          <button type="button" class="chip${authTab === 'login' ? ' on' : ''}" onclick="authTab='login';R()">Perfiles</button>
          <button type="button" class="chip${authTab === 'register' ? ' on' : ''}" onclick="authTab='register';R()">Crear perfil</button>
        </div>
        ${authTab === 'register' ? `
          <form onsubmit="createAccount(event)">
            <label class="lb">Nombre<input id="acc-name" type="text" required placeholder="Tu nombre" oninput="suggestHandle(this.value)"></label>
            <label class="lb">Cinéfilo (@)<input id="acc-handle" type="text" required placeholder="tuusuario" autocapitalize="none" oninput="this.dataset.touched='1'"></label>
            <label class="lb">PIN o contraseña (opcional)<input id="acc-pin" type="password" placeholder="Dejar vacío si no quieres"></label>
            <div class="lb">Color de avatar${renderColorPicker()}</div>
            <button type="submit" class="btn" style="width:100%;margin-top:12px">Crear perfil</button>
          </form>
        ` : (USERS.length ? USERS.map(u => `
          <div class="acc-item soc-row" onclick="loginAccount('${E(u.id)}')">
            <div class="acc-item-l">
              <i class="u-av" style="background:${userGrad(u)}">${userInitial(u)}</i>
              <div class="acc-item-tx"><b>${E(u.name)}</b><small>@${E(u.handle)}</small></div>
            </div>
            <span class="su">${u.pinHash ? SVG_LOCK : 'Entrar ›'}</span>
          </div>
          ${accLoginUid === u.id ? `<form onsubmit="event.preventDefault();loginAccount('${E(u.id)}')" style="display:flex;gap:8px;margin:8px 0 4px">
            <input id="acc-login-pin" type="password" placeholder="PIN o contraseña">
            <button type="submit" class="soc-btn follow">Entrar</button>
          </form>` : ''}
        `).join('') : `<p class="su">Todavía no hay perfiles en este dispositivo.</p>`)}
      </div>
      <p class="ver-tx">${E(VER)}</p>
    `;
  }

  return `
    <div class="top-hd"><h1>Kino</h1></div>
    <div class="acc-card">
      <div class="acc-tabs" style="margin-bottom:14px">
        <button type="button" class="chip${authTab === 'login' ? ' on' : ''}" onclick="authTab='login';R()">Iniciar sesión</button>
        <button type="button" class="chip${authTab === 'register' ? ' on' : ''}" onclick="authTab='register';R()">Crear cuenta</button>
      </div>
      ${authTab === 'register' ? `
        <form onsubmit="createCloudAccount(event)">
          <label class="lb">Nombre<input id="acc-name" type="text" required placeholder="Tu nombre" oninput="suggestHandle(this.value)"></label>
          <label class="lb">Cinéfilo (@)<input id="acc-handle" type="text" required placeholder="tuusuario" autocapitalize="none" autocorrect="off" oninput="this.dataset.touched='1'"></label>
          <label class="lb">Contraseña<input id="acc-pass" type="password" required minlength="6" placeholder="Mínimo 6 caracteres"></label>
          <div class="lb">Color de avatar${renderColorPicker()}</div>
          <button type="submit" class="btn" style="width:100%;margin-top:12px">Crear cuenta y entrar</button>
        </form>
      ` : `
        <form onsubmit="loginCloudAccount(event)">
          <label class="lb">Cinéfilo (@)<input id="log-user" type="text" required placeholder="@tuusuario" autocapitalize="none" autocorrect="off"></label>
          <label class="lb">Contraseña<input id="log-pass" type="password" required placeholder="Tu contraseña"></label>
          <button type="submit" class="btn" style="width:100%;margin-top:12px">Iniciar sesión</button>
        </form>
      `}
    </div>
    <p class="ver-tx">${E(VER)}</p>
  `;
}

function renderAccountView() {
  if (!curUser) return renderAuthView();
  let u = curUser;
  let vistas = D.filter(isFinished).length;
  let viendo = D.filter(x => x.st === 'w').length;
  let pendientes = D.filter(x => x.st === 'p').length;
  let pendingLocal = getPendingLocalCandidates();

  let migCard = (CLOUD_ENABLED && cloudSession && pendingLocal.length > 0) ? `
    <div class="acc-card mig-card">
      <b>Hay ${pendingLocal.length} ${pendingLocal.length === 1 ? 'título local' : 'títulos locales'} sin subir</b>
      <p class="su" style="margin:4px 0 10px;font-size:13px">Puedes añadirlos a tu cuenta en la nube o descartar este aviso.</p>
      <div class="row2">
        <button type="button" class="btn" onclick="migrateLocalToCloud()">Subir ahora</button>
        <button type="button" class="btn alt" onclick="dismissLocalMigration()">Ocultar</button>
      </div>
    </div>
  ` : '';

  let editPanel = accEditOpen ? `
    <form class="ed-prof-form" onsubmit="saveProfileChanges(event)">
      <label class="lb">Nombre<input id="ed-u-name" type="text" required value="${E(u.name)}"></label>
      <label class="lb">Cinéfilo (@)<input id="ed-u-handle" type="text" value="${E(u.handle)}" ${CLOUD_ENABLED && cloudSession ? 'disabled' : ''}></label>
      <div class="lb">Color de avatar${renderColorPicker()}</div>
      <label class="lb">${CLOUD_ENABLED && cloudSession ? 'Nueva contraseña (opcional)' : 'Nuevo PIN / contraseña (opcional)'}<input id="ed-u-pin" type="password" placeholder="${CLOUD_ENABLED && cloudSession ? 'Mínimo 6 caracteres' : 'Dejar vacío para mantener'}"></label>
      ${!(CLOUD_ENABLED && cloudSession) && u.pinHash ? `<label class="lb-chk"><input id="ed-u-clearpin" type="checkbox"> Quitar PIN / contraseña</label>` : ''}
      <button type="submit" class="btn" style="width:100%;margin-top:10px">Guardar cambios</button>
    </form>
  ` : '';

  let privacyBlock = (CLOUD_ENABLED && cloudSession) ? `
    <div class="priv-box">
      <div class="priv-tx">
        <b>${SVG_LOCK} Cuenta privada</b>
        <small>${u.isPrivate
          ? 'Tendrás que aceptar las solicitudes antes de que vean tus puntuaciones y Stats.'
          : 'Cualquier cinéfilo puede seguirte directamente y ver tus puntuaciones y Stats.'}</small>
      </div>
      <button type="button" class="priv-sw${u.isPrivate ? ' on' : ''}" role="switch" aria-checked="${u.isPrivate ? 'true' : 'false'}" aria-label="Cuenta privada" onclick="toggleAccountPrivacy()"><i></i></button>
    </div>
  ` : '';

  return `
    <div style="margin-bottom:10px">
      <button type="button" class="sm" onclick="closeAccountTab()">← Volver</button>
    </div>
    <h1 style="margin:0 0 14px">Perfil</h1>

    ${migCard}

    <div class="acc-card">
      <div class="acc-hd">
        <i class="u-av lg" style="background:${userGrad(u)}">${userInitial(u)}</i>
        <div class="acc-meta">
          <h2>${E(u.name)}${u.isPrivate ? ` <span class="soc-lk" title="Cuenta privada">${SVG_LOCK}</span>` : ''}</h2>
          <p>@${E(u.handle)}</p>
          <p>${vistas} vistas · ${viendo} viendo · ${pendientes} pendientes</p>
          <p id="acc-soc-summary" class="acc-soc-sum" style="display:none"></p>
        </div>
      </div>

      <div class="sync-pill">
        <i class="sync-dot ${E(syncState)}"></i>
        <span id="sync-pill-tx">${E(getSyncLabel())}</span>
      </div>

      ${privacyBlock}

      <div class="acc-acts${CLOUD_ENABLED ? '' : ' c2'}">
        <button type="button" class="btn alt" onclick="accColorIdx=${u.colorIdx ?? 0};accEditOpen=!accEditOpen;R()">${accEditOpen ? 'Cerrar edición' : 'Editar perfil'}</button>
        ${CLOUD_ENABLED ? `<button type="button" class="btn alt" onclick="syncPullCloud(false)">Sincronizar datos</button>` : ''}
        <button type="button" class="btn alt" onclick="logoutUser()">${CLOUD_ENABLED ? 'Cerrar sesión' : 'Cambiar / Salir'}</button>
      </div>

      ${editPanel}
    </div>

    ${renderFriendsCard()}

    <div class="acc-card">
      <div class="acc-utils">
        <button type="button" class="btn alt" onclick="openBackupModal()">Copia de seguridad</button>
        <button type="button" class="btn alt" onclick="checkAppUpdate()">Buscar actualización</button>
        <button type="button" class="btn-danger" onclick="openDeleteModal()">Eliminar cuenta</button>
      </div>
    </div>

    <p class="ver-tx">${E(VER)}</p>
  `;
}

// ===== Estilos =====
function ISTY() {
  let old = document.getElementById('kino-sty');
  if (old) old.remove();
  let st = document.createElement('style');
  st.id = 'kino-sty';
  st.textContent = `
    :root{
      --bg:#0c0c0e;
      --card:#161618;
      --card2:#1d1d21;
      --bd-c:#2b2b31;
      --tx:#f4f4f5;
      --mu:#a1a1aa;
      --ok:#22c55e;
      --err:#ef4444;
      --warn:#f59e0b;
    }
    *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
    html,body{margin:0;padding:0;background:var(--bg);color:var(--tx);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter",system-ui,sans-serif}
    body{padding:max(14px,env(safe-area-inset-top)) 14px calc(92px + env(safe-area-inset-bottom));max-width:860px;margin:0 auto}
    h1{font-size:30px;letter-spacing:-.02em;margin:0;line-height:1.1}
    h2{font-size:20px;margin:0}
    h3{font-size:16px;margin:16px 0 8px}
    a{color:inherit}
    button,input,select,textarea{font:inherit;color:inherit}
    input[type="text"],input[type="search"],input[type="password"],input[type="url"],select,textarea{
      width:100%;background:#111114;border:1px solid var(--bd-c);color:var(--tx);border-radius:12px;padding:11px 12px;outline:none;font-size:15px
    }
    input:focus,select:focus,textarea:focus{border-color:#52525b}
    textarea{resize:vertical;line-height:1.45}
    .su{color:var(--mu);font-size:13.5px;margin:0}
    .em{color:var(--mu);text-align:center;margin:26px 0;font-size:14px}
    .lb{display:block;font-size:13px;color:var(--mu);margin-top:10px}
    .lb input,.lb select,.lb textarea{margin-top:5px}
    .lb-chk{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13.5px;color:var(--tx)}
    .lb-chk input{width:auto}
    .top-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}
    .top-acts{display:flex;align-items:center;gap:8px}
    .sm{background:#1c1c20;border:1px solid var(--bd-c);color:var(--tx);border-radius:999px;padding:6px 13px;font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
    .sm.danger-sm{color:#fca5a5;border-color:rgba(239,68,68,.38);background:rgba(239,68,68,.12)}
    .btn{background:#f4f4f5;color:#111114;border:1px solid #f4f4f5;border-radius:12px;padding:11px 14px;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
    .btn.alt{background:#232328;color:#f4f4f5;border:1px solid var(--bd-c)}
    .btn.add-btn{padding:7px 13px;border-radius:999px;font-size:13px}
    .btn-danger{width:100%;background:rgba(239,68,68,.16);color:#fecaca;border:1px solid rgba(239,68,68,.42);border-radius:12px;padding:11px 14px;font-size:14px;font-weight:600;cursor:pointer}
    .btn:disabled,.btn-danger:disabled,.soc-btn:disabled{opacity:.55;cursor:default}
    .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .lib-search{margin-bottom:10px}
    .cat-row{display:flex;align-items:center;gap:8px;margin-bottom:10px;position:relative;flex-wrap:wrap}
    .cat-slot{position:relative}
    .chip{background:#1c1c20;border:1px solid var(--bd-c);color:#d4d4d8;border-radius:999px;padding:7px 14px;font-size:13.5px;font-weight:600;cursor:pointer}
    .chip.on{background:linear-gradient(180deg,#ffffff,#d4d4d8);color:#111114;border-color:#e4e4e7}
    .sort-pop{position:absolute;top:calc(100% + 6px);left:0;min-width:148px;background:#1c1c21;border:1px solid #35353d;border-radius:12px;padding:5px;z-index:40;box-shadow:0 12px 28px rgba(0,0,0,.55);display:flex;flex-direction:column;gap:2px}
    .sort-opt{background:none;border:0;text-align:left;padding:8px 10px;border-radius:8px;font-size:13.5px;color:#e4e4e7;cursor:pointer}
    .sort-opt.on{background:#f4f4f5;color:#111114;font-weight:600}
    .g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
    @media (max-width:410px){.g{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media (min-width:680px){.g{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}}
    .cd{cursor:pointer;min-width:0}
    .cv{position:relative;aspect-ratio:2/3;border-radius:12px;overflow:hidden;background:#18181b;border:1px solid #242429}
    .cv img{width:100%;height:100%;object-fit:cover;display:block}
    .ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;color:rgba(255,255,255,.72)}
    .bd{position:absolute;top:7px;right:7px;background:rgba(12,12,14,.84);backdrop-filter:blur(6px);color:#fff;padding:3px 7px;border-radius:8px;font-size:12px;font-weight:700;border:1px solid rgba(255,255,255,.14)}
    .tg{position:absolute;bottom:7px;left:7px;font-style:normal;background:rgba(12,12,14,.82);color:#e4e4e7;font-size:10.5px;font-weight:600;padding:2px 6px;border-radius:6px;border:1px solid rgba(255,255,255,.12)}
    .ti{margin:6px 1px 1px;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .cd .su{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0 1px}
    .u-pill{display:inline-flex;align-items:center;gap:7px;padding:3px 10px 3px 3px;border-radius:999px;background:#1c1c20;border:1px solid var(--bd-c);color:var(--tx);font-size:13px;font-weight:600;cursor:pointer;flex-shrink:0}
    .u-av{position:relative;width:30px;height:30px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-style:normal;font-weight:700;font-size:13px;flex-shrink:0;overflow:visible}
    .u-av.lg{width:56px;height:56px;font-size:22px}
    .u-dot{position:absolute;top:-1px;right:-1px;width:9px;height:9px;border-radius:999px;background:var(--err);border:2px solid var(--bg);display:block}
    .acc-card{background:var(--card);border:1px solid #242429;border-radius:18px;padding:16px;margin-bottom:12px}
    .mig-card{border-color:rgba(245,158,11,.38);background:#1b1812}
    .acc-hd{display:flex;align-items:center;gap:14px}
    .acc-meta{flex:1;min-width:0}
    .acc-meta h2{display:flex;align-items:center;gap:6px;font-size:21px;line-height:1.15}
    .acc-meta p{margin:3px 0 0;color:var(--mu);font-size:13px;line-height:1.35}
    .acc-soc-sum{margin:4px 0 0;font-size:13px;color:var(--mu)}
    .acc-soc-ln{background:none;border:0;padding:0;margin:0;color:var(--tx);font:inherit;font-weight:700;cursor:pointer}
    .sync-pill{display:inline-flex;align-items:center;gap:7px;margin-top:14px;padding:6px 12px;border-radius:999px;background:#202025;border:1px solid #2c2c33;font-size:12.5px;color:#d4d4d8}
    .sync-dot{width:8px;height:8px;border-radius:999px;background:#71717a;display:inline-block;flex-shrink:0}
    .sync-dot.ok{background:var(--ok)}
    .sync-dot.syncing{background:var(--warn)}
    .sync-dot.offline{background:#a1a1aa}
    .sync-dot.error{background:var(--err)}
    .acc-acts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:1fr;gap:8px;margin-top:14px;align-items:stretch}
    .acc-acts.c2{grid-template-columns:repeat(2,minmax(0,1fr))}
    .acc-acts .btn{box-sizing:border-box;width:100%;min-width:0;height:100%;min-height:48px;margin:0;padding:8px 6px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:12.5px;font-weight:600;line-height:1.18;border-radius:12px;white-space:normal}
    .priv-box{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding:12px 13px;border-radius:14px;background:#111114;border:1px solid #25252b}
    .priv-tx{display:flex;flex-direction:column;gap:3px;min-width:0}
    .priv-tx b{display:flex;align-items:center;gap:6px;font-size:14.5px}
    .priv-tx small{color:var(--mu);font-size:12.5px;line-height:1.35}
    .priv-sw{position:relative;width:50px;height:30px;border-radius:999px;border:0;background:#3a3a40;padding:2px;cursor:pointer;flex-shrink:0;transition:background .18s}
    .priv-sw i{display:block;width:26px;height:26px;border-radius:999px;background:#f4f4f5;transition:transform .18s;transform:translateX(0)}
    .priv-sw.on{background:var(--ok)}
    .priv-sw.on i{transform:translateX(20px)}
    .ed-prof-form{margin-top:14px;padding-top:12px;border-top:1px solid #25252b}
    .col-pick{display:flex;gap:10px;margin-top:7px;flex-wrap:wrap}
    .col-sw{width:30px;height:30px;border-radius:999px;border:2px solid transparent;cursor:pointer;padding:0}
    .col-sw.on{border-color:#fff;transform:scale(1.08)}
    .acc-tabs{display:flex;gap:8px}
    .acc-tabs .chip{flex:1;text-align:center;padding:8px 10px}
    .acc-utils{display:flex;flex-direction:column;gap:8px}
    .soc-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
    .soc-hd b{font-size:18px}
    .soc-srow{display:flex;gap:8px;align-items:center}
    .soc-srow input{flex:1;min-width:0;padding:10px 12px}
    .soc-res-list{margin-top:10px;display:flex;flex-direction:column;gap:6px}
    .soc-req-box{margin-top:12px;padding:10px;border-radius:12px;background:#1f1517;border:1px solid rgba(239,68,68,.38);display:flex;flex-direction:column;gap:6px}
    .soc-dot-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;margin-left:5px;border-radius:999px;background:var(--err);color:#fff;font-size:11px;font-weight:700;line-height:1}
    .soc-warn{margin-top:10px;padding:9px 11px;border-radius:10px;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.35);color:#fcd34d;font-size:12px;line-height:1.4}
    .soc-sub{font-size:12.5px;font-weight:700;color:#d4d4d8;display:flex;align-items:center}
    .acc-item.soc-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-radius:12px;background:#111114;border:1px solid #242429;margin-top:6px;cursor:pointer}
    .acc-item.soc-row.no-open{cursor:default}
    .acc-item-l{display:flex;align-items:center;gap:10px;min-width:0;flex:1}
    .acc-item-tx{display:flex;flex-direction:column;min-width:0}
    .acc-item-tx b{font-size:14px;display:flex;align-items:center;gap:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .acc-item-tx small{font-size:12px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .soc-lk{display:inline-flex;align-items:center;color:var(--mu)}
    .soc-acts{display:flex;align-items:center;gap:6px;flex-shrink:0}
    .soc-btn{border:1px solid transparent;border-radius:10px;padding:9px 14px;font-size:13.5px;font-weight:600;cursor:pointer;white-space:nowrap}
    .soc-btn.sm{padding:6px 10px;font-size:12px;border-radius:9px}
    .soc-btn.follow{background:#f4f4f5;color:#111114;border-color:#f4f4f5}
    .soc-btn.following,.soc-btn.pending,.soc-btn.muted{background:#232328;color:#e4e4e7;border-color:var(--bd-c)}
    .soc-ico-btn{width:32px;height:32px;border-radius:10px;background:#1e1e23;border:1px solid var(--bd-c);color:var(--tx);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;padding:0;font-size:13px}
    .soc-ico-btn.sm-x{width:28px;height:28px;border-radius:8px;font-size:12px}
    .soc-ico-btn.spin svg{animation:kspin .85s linear infinite}
    @keyframes kspin{to{transform:rotate(360deg)}}
    .kp{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
    .kp>div{background:var(--card);border:1px solid #242429;border-radius:14px;padding:12px 8px;text-align:center;font-size:12px;color:var(--mu)}
    .kp>div b{display:block;color:var(--tx);font-size:20px;margin-bottom:2px}
    .ro{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:var(--card);border:1px solid #242429;border-radius:12px;margin-bottom:6px;font-size:14px}
    .ro span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ro b{flex-shrink:0}
    .bar-row{margin-bottom:9px}
    .bar-row:last-child{margin-bottom:0}
    .bar-lb{display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px}
    .bar-lb small{color:var(--mu)}
    .bar-tr{height:6px;border-radius:999px;background:#25252b;overflow:hidden}
    .bar-tr i{display:block;height:100%;border-radius:999px;background:#e4e4e7}
    .st-tg{display:flex;gap:6px}
    .st-tg .chip{padding:5px 10px;font-size:12px}
    .ed-card{background:var(--card);border:1px solid #242429;border-radius:16px;padding:13px;margin-bottom:10px}
    .ed-meta-row{display:flex;gap:12px;align-items:flex-start}
    .ed-cov-prev{width:76px;aspect-ratio:2/3;border-radius:10px;overflow:hidden;background:#111114;border:1px solid #242429;flex-shrink:0}
    .ed-cov-prev img{width:100%;height:100%;object-fit:cover;display:block}
    .meta-hit{width:100%;display:flex;align-items:center;gap:10px;background:#111114;border:1px solid #27272e;border-radius:10px;padding:7px;margin-top:6px;text-align:left;cursor:pointer}
    .meta-hit img,.meta-ph{width:34px;height:50px;border-radius:6px;object-fit:cover;flex-shrink:0;background:#232328;display:flex;align-items:center;justify-content:center;font-weight:700}
    .meta-tx{display:flex;flex-direction:column;min-width:0}
    .meta-tx b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .meta-tx small{font-size:12px;color:var(--mu)}
    .gn-box{flex-wrap:wrap;gap:6px;margin-top:8px}
    .gn-chip{background:#111114;border:1px solid var(--bd-c);color:#d4d4d8;border-radius:999px;padding:4px 10px;font-size:12px;cursor:pointer}
    .gn-chip.on{background:#f4f4f5;color:#111114;border-color:#f4f4f5;font-weight:600}
    .ed-sc-hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}
    .ed-tot{font-size:13.5px;color:var(--mu)}
    .ed-tot b{color:var(--tx)}
    .ed-seasons{display:flex;flex-direction:column;gap:8px;margin-top:10px}
    .ed-sea{padding:10px;border-radius:12px;background:#111114;border:1px solid #25252b}
    .ed-sea-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13.5px}
    .ed-eps{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:6px;margin-top:8px}
    .ed-ep{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--mu)}
    .ed-ep input{padding:6px 7px;font-size:13px;text-align:center}
    #tr-dock{position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;overflow:hidden;pointer-events:none}
    .tr-slot{width:100%;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#141417;border:1px solid #242429;margin-bottom:10px;display:flex;align-items:center;justify-content:center}
    .tr-empty{color:var(--mu);font-size:13px}
    .trw{position:relative;width:100%;height:100%;background:#000;overflow:hidden;cursor:pointer}
    #tr-vid{width:100%;height:100%;object-fit:cover;display:block}
    #tr-yt-box{position:absolute;inset:0;overflow:hidden;pointer-events:none}
    #tr-yt-box iframe{position:absolute;top:50%;left:50%;width:720px;height:405px;border:0;transform:translate(-50%,-50%);pointer-events:none}
    .trm,.trc{position:absolute;bottom:9px;width:32px;height:32px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(12,12,14,.68);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;backdrop-filter:blur(6px)}
    .trm{right:9px}
    .trc{right:48px}
    .fp-search{margin-bottom:10px}
    .fp-chips{display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap}
    .fp-cmp{display:inline-block;margin-top:3px;padding:2px 6px;border-radius:6px;font-size:10.5px;font-weight:600;background:#232328;color:#d4d4d8}
    .fp-cmp.inline{margin-top:0;vertical-align:middle}
    .fp-cmp.r{background:rgba(34,197,94,.16);color:#86efac}
    .fp-cmp.p{background:rgba(245,158,11,.16);color:#fcd34d}
    .fp-cmp.w{background:rgba(59,130,246,.16);color:#93c5fd}
    .fp-mod{max-width:460px}
    .fpi-top{display:flex;gap:12px;margin-bottom:12px}
    .fpi-cov{width:92px;aspect-ratio:2/3;border-radius:10px;overflow:hidden;flex-shrink:0;background:#111114}
    .fpi-cov img{width:100%;height:100%;object-fit:cover;display:block}
    .fpi-info{flex:1;min-width:0}
    .fpi-info h2{font-size:18px;margin-bottom:4px}
    .fp-score-box{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#111114;border:1px solid #25252b;border-radius:12px;padding:10px;margin-bottom:10px}
    .fp-sc-col{display:flex;flex-direction:column;align-items:center;gap:2px}
    .fp-sc-col small{font-size:12px;color:var(--mu)}
    .fp-sc-col b{font-size:19px}
    .fp-diff{font-size:12px;font-weight:700;margin-left:4px}
    .fp-diff.pos{color:#86efac}
    .fp-diff.neg{color:#fca5a5}
    .fp-diff.eq{color:#d4d4d8}
    .fp-rev{background:#111114;border:1px solid #25252b;border-radius:12px;padding:10px;font-size:13.5px;line-height:1.45}
    .fp-rev p{margin:0;white-space:pre-wrap}
    .frv-list{display:flex;flex-direction:column;gap:8px;max-height:50vh;overflow-y:auto}
    .frv-item{padding:10px;border-radius:12px;background:#111114;border:1px solid #25252b}
    .frv-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .frv-tx{margin:9px 0 0;font-size:13.5px;line-height:1.45;white-space:pre-wrap;color:#e4e4e7}
    .del-ov{position:fixed;inset:0;background:rgba(0,0,0,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:100}
    .del-box{width:100%;max-width:410px;max-height:88vh;overflow-y:auto;background:#18181b;border:1px solid #2e2e36;border-radius:18px;padding:18px;box-shadow:0 20px 44px rgba(0,0,0,.6)}
    .del-ti,.bk-ti{font-size:19px;margin:0}
    .del-ok{color:#86efac;font-size:12.5px;margin:8px 0 0}
    .del-sep{height:1px;background:#2a2a32;margin:14px 0}
    .bnav{position:fixed;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);background:rgba(14,14,17,.92);backdrop-filter:blur(16px);border-top:1px solid #232329;padding:8px 6px max(10px,env(safe-area-inset-bottom));z-index:60}
    .bnav button{background:none;border:0;color:#8a8a93;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;font-weight:600;padding:4px 0;cursor:pointer}
    .bnav button.on{color:#ffffff}
    .ver-tx{text-align:center;color:#71717a;font-size:11.5px;margin:10px 0 4px}
    #toast{position:fixed;left:50%;bottom:calc(78px + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(14px);background:#232329;border:1px solid #383842;color:#f4f4f5;padding:9px 15px;border-radius:999px;font-size:13px;font-weight:600;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;z-index:200;max-width:90vw;text-align:center;box-shadow:0 10px 26px rgba(0,0,0,.45)}
    #toast.on{opacity:1;transform:translateX(-50%) translateY(0)}
  `;
  document.head.appendChild(st);
}

// ===== Render principal y navegación =====
function ensureShell() {
  let m = document.getElementById('m');
  if (!m) {
    m = document.createElement('main');
    m.id = 'm';
    document.body.prepend(m);
  }
  let nav = document.querySelector('nav');
  if (!nav) {
    nav = document.createElement('nav');
    nav.id = 'bnav';
    nav.className = 'bnav';
    document.body.appendChild(nav);
  } else if (!nav.classList.contains('bnav')) {
    nav.classList.add('bnav');
  }
  return { m, nav };
}

function renderBottomNav(nav) {
  if (!nav) return;
  if (!curUser || ed) {
    nav.style.display = 'none';
    return;
  }
  nav.style.display = 'grid';
  const items = [
    ['l', 'Vistas'],
    ['p', 'Pendientes'],
    ['w', 'Viendo'],
    ['t', 'Stats']
  ];
  nav.innerHTML = items.map(([k, lbl]) =>
    `<button type="button" class="${tab === k ? 'on' : ''}" onclick="goTab('${k}')">${NAV_ICONS[k]}<span>${lbl}</span></button>`
  ).join('');
}

function goTab(nextTab) {
  if (tab === nextTab && !ed && !friendView) {
    scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  parkTrailerHost();
  closeSortMenu();
  ed = null;
  friendView = null;
  accEditOpen = false;
  tab = nextTab;
  R();
  scrollTo({ top: 0, behavior: 'smooth' });
}

function R() {
  let { m, nav } = ensureShell();
  parkTrailerHost();

  if (!curUser) {
    m.innerHTML = renderAuthView();
  } else if (ed) {
    m.innerHTML = renderEditorView();
    mountTrailerSlot(ed);
  } else if (tab === 'u') {
    m.innerHTML = renderAccountView();
  } else if (tab === 'fp') {
    m.innerHTML = renderFriendProfileView();
  } else if (tab === 't') {
    m.innerHTML = renderStatsView();
  } else {
    m.innerHTML = renderLibraryView();
  }

  renderBottomNav(nav);
  updateSocialCountersInDom();
}

// ===== Listeners globales y arranque =====
document.addEventListener('click', () => {
  if (sortMenuKey) closeSortMenu();
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (document.getElementById('soc-ov')) return closeSocConfirmModal();
  if (document.getElementById('fpi-ov')) return closeFriendItemModal();
  if (document.getElementById('frv-ov')) return closeFriendReviewsModal();
  if (document.getElementById('del-ov')) return closeDeleteModal();
  if (document.getElementById('bk-ov')) return closeBackupModal();
  if (sortMenuKey) return closeSortMenu();
  if (ed) return closeEditor();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && CLOUD_ENABLED && cloudSession && curUser) {
    flushCloudQueue();
    if (tab === 'u') loadSocialData(true);
  }
});

async function init() {
  ISTY();
  ensureShell();
  try {
    legacyData = await dbGet(K);
    if (!legacyData) {
      let ls = localStorage.getItem(K);
      if (ls) legacyData = JSON.parse(ls);
    }
  } catch (e) {
    legacyData = null;
  }

  if (CLOUD_ENABLED) {
    localCandidates = await collectLocalCandidates();
    let sess = loadCloudSession();
    if (sess) {
      setCloudSession(sess);
      try {
        await ensureCloudToken();
        let profile = await ensureCloudProfile(cloudSession.user);
        await activateUser(profile, false);
        return;
      } catch (e) {
        if (e.status !== 400 && e.status !== 401 && sess.user?.id) {
          let meta = sess.user.user_metadata || {};
          let fallbackProf = {
            id: String(sess.user.id),
            email: sess.user.email || '',
            name: meta.name || (sess.user.email || '').split('@')[0] || 'Cinéfilo',
            handle: normHandle(meta.handle || meta.name || 'cinefilo') || 'cinefilo',
            colorIdx: meta.color_idx ?? 0,
            isPrivate: false
          };
          setSyncStatus('offline');
          await activateUser(fallbackProf, true);
          return;
        }
        setCloudSession(null);
      }
    }
    curUser = null;
    R();
    return;
  }

  try {
    let savedUsers = await dbGet(USERS_KEY);
    USERS = Array.isArray(savedUsers) ? savedUsers : [];
  } catch (e) {
    USERS = [];
  }
  let activeUid = '';
  try { activeUid = localStorage.getItem(ACTIVE_UID_KEY) || ''; } catch (e) {}
  let found = USERS.find(u => u.id === activeUid);
  if (found) {
    await activateUser(found);
  } else {
    curUser = null;
    R();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
