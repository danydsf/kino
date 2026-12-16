const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = 'cine1';
const VER = 'v50 · reproducción automática en móvil HD';
const TR_VER = 9;

const isTouchMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const SVG_MUTE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';
const SVG_UNMUTE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const SVG_CYCLE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M16 16h5v5"/></svg>';

const NAV_ICONS = {
  l: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M7 4.5v15M17 4.5v15M2.5 9.5h4.5M2.5 14.5h4.5M17 9.5h4.5M17 14.5h4.5"/></svg>',
  p: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z"/></svg>',
  t: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 19v-6M12 19V5M18 19v-9"/></svg>',
  c: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>'
};

let D = [], tab = 'l', f = 'all', sort = 'new', q = '', ed = null, gf = '', yf = '', yd = null, yo = false, hk = 'd', dbc = null, sy = 'off', tge = null;
let trTimers = [], ytPlayer = null, ytReady = false, ytInitStarted = false, pendingYtKey = '', trResizeObs = null, trWantMute = isTouchMobile, prewarmId = 0, vidClearing = false, mediaUnlocked = false;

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

const save = async () => {
  try {
    let db = await dbp;
    await new Promise((ok, err) => {
      let tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(D, K);
      tx.oncomplete = ok;
      tx.onerror = () => err(tx.error);
    });
  } catch (e) {
    toast('No se pudo guardar');
  }
};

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
    try {
      ytPlayer[func](...args);
    } catch (e) {}
  }
}

function trTap() {
  let vid = document.getElementById('tr-vid');
  if (vid && !vid.hidden) {
    if (vid.muted) {
      trWantMute = false;
      vid.defaultMuted = false;
      vid.muted = false;
      vid.volume = 1;
      syncTrBtn();
    }
    vid.play().catch(() => {});
    return;
  }
  if (trWantMute) {
    trWantMute = false;
    trCmd('unMute');
    trCmd('setVolume', [100]);
    updateMuteUi(false);
  }
  trCmd('playVideo');
}

function trMute(btn) {
  let vid = document.getElementById('tr-vid');
  if (vid && !vid.hidden) {
    let nextMuted = !vid.muted;
    trWantMute = nextMuted;
    vid.defaultMuted = nextMuted;
    vid.muted = nextMuted;
    if (!nextMuted) {
      vid.volume = 1;
      let p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          vid.defaultMuted = true;
          vid.muted = true;
          trWantMute = true;
          syncTrBtn();
        });
      }
    } else if (vid.paused) {
      vid.play().catch(() => {});
    }
    syncTrBtn();
    return;
  }
  let nextMuted = btn.dataset.m === '0';
  trWantMute = nextMuted;
  if (!nextMuted) {
    trCmd('unMute');
    trCmd('setVolume', [100]);
    trCmd('playVideo');
  } else {
    trCmd('mute');
  }
  updateMuteUi(nextMuted);
}

function ISTY() {
  if (!$('#tgst')) {
    ['https://www.youtube.com', 'https://s.ytimg.com', 'https://i.ytimg.com', 'https://itunes.apple.com', 'https://video-ssl.itunes.apple.com'].forEach(href => {
      let lk = document.createElement('link');
      lk.rel = 'preconnect';
      lk.href = href;
      document.head.appendChild(lk);
    });
    let st = document.createElement('style');
    st.id = 'tgst';
    st.textContent = `
      #nv button span{display:inline-flex;align-items:center;justify-content:center;height:22px}
      #nv button svg{display:block}
      .tb .tag[data-k]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;cursor:pointer}
      .tag.tph{background:transparent;border:2px dashed var(--m);box-sizing:border-box;padding:0}
      .tag.dragc{position:fixed;margin:0;z-index:40;pointer-events:none;transform:scale(1.08);box-shadow:0 8px 22px #0006}
      .tag.ed{padding:0 6px}
      .sh .tb .tag input.te{font:inherit;color:inherit;background:transparent;border:0;outline:0;padding:5px 6px;margin:0;min-width:0;width:auto;flex:none;border-radius:99px}
      #tr-dock{position:fixed;left:0;top:0;width:1280px;height:720px;opacity:.005;pointer-events:none;z-index:-1;overflow:hidden}
      #tr-dock iframe{width:1280px;height:720px;border:0;transform:none}
      .sh .cvr{display:flex;align-items:stretch;gap:12px;width:100%}
      .sh .cvr .pw{flex:none;display:flex}
      .sh .cvr .pv{width:124px;height:186px;border-radius:14px}
      .sh .trw{position:relative;flex:1;min-width:0;min-height:186px;border-radius:14px;overflow:hidden;background:#0d0d0f}
      @media (min-width:640px){
        .sh .cvr{gap:18px}
        .sh .cvr .pv{width:clamp(185px,21vw,220px);height:clamp(278px,31.5vw,330px);border-radius:14px}
        .sh .trw{min-height:0;height:clamp(278px,31.5vw,330px)}
      }
      .sh .trw video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;background:#000;pointer-events:none}
      .sh .trw video[hidden],#tr-yt-box[hidden]{display:none}
      #tr-yt-box{position:absolute;inset:0;overflow:hidden;pointer-events:none}
      .sh .trw iframe{position:absolute;top:50%;left:50%;width:720px;height:405px;transform:translate(-50%,-50%) scale(.46);transform-origin:center center;border:0;pointer-events:none}
      .sh .trm,.sh .trc{position:absolute;bottom:9px;z-index:2;width:28px;height:28px;border-radius:99px;border:1px solid rgba(255,255,255,.18);background:rgba(12,12,15,.55);color:rgba(255,255,255,.92);display:flex;align-items:center;justify-content:center;padding:0;margin:0;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:background .15s,transform .15s}
      .sh .trm:active,.sh .trc:active{transform:scale(.92)}
      .sh .trm{right:9px}
      .sh .trc{right:43px}
      .sh .ag-row{display:grid;grid-template-columns:86px minmax(0,1fr);gap:10px;margin-top:12px;align-items:start}
      .sh .ag-col{display:flex;flex-direction:column;min-width:0}
      .sh .ag-lbl{font-size:13px;color:var(--m);margin:0 0 4px;line-height:1.2}
      .sh .ay-box,.sh .gtb{box-sizing:border-box;width:100%;min-height:44px;margin:0;border:1px solid var(--l);border-radius:12px;background:var(--c);display:flex;align-items:center}
      .sh .ay-box{padding:5px 10px;justify-content:center;text-align:center;color:var(--t);font-size:15px;user-select:none;-webkit-user-select:none;cursor:default}
      .sh .gtb{padding:5px 8px;flex-wrap:wrap;gap:5px;cursor:pointer}
      .sh .gtb #tgg{display:contents}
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
  ensureTrailerHost();
}
ISTY();

function toast(t) {
  let e = $('#to');
  e.textContent = t;
  e.className = 'on';
  setTimeout(() => e.className = '', 1800);
}

const my = v => {
  if (!yf) return true;
  let y = parseInt(String(v || '').trim(), 10);
  if (isNaN(y)) return false;
  if (yf.endsWith('s')) {
    let d = parseInt(yf, 10);
    return y >= d && y <= d + 9;
  }
  return String(y) === String(yf);
};

function IYS() {
  if (!$('#yst')) {
    let st = document.createElement('style');
    st.id = 'yst';
    st.textContent = `
      #h .row2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
      #gs,#yw,.yb{box-sizing:border-box;width:100%;min-width:0;margin:0}
      #yw{position:relative}
      #gs{-webkit-appearance:none;appearance:none;border-radius:12px;-webkit-border-radius:12px;padding:0 30px 0 12px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}
      .yb{border:1px solid var(--l);border-radius:12px;background:var(--c);color:var(--t);font:inherit;display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer;text-align:left;padding:0 12px}
      #gs,.yb{height:44px}
      .yb i{font-style:normal;font-size:11px;color:var(--m)}
      .ym{position:absolute;right:0;top:calc(100% + 6px);width:260px;max-width:calc(100vw - 28px);background:var(--c);border:1px solid var(--l);border-radius:14px;box-shadow:0 10px 28px #0004;padding:8px;z-index:15}
      .ym-lb{font-size:11px;color:var(--m);padding:4px 8px 6px;font-weight:600;text-transform:uppercase;letter-spacing:.03em}
      .ym-it,.ym-bk,.ym-all{width:100%;border:0;background:none;color:var(--t);font:inherit;font-size:14px;padding:9px 10px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;text-align:left}
      .ym-it:hover,.ym-bk:hover,.ym-all:hover{background:var(--l)}
      .ym-it span,.ym-all span{font-size:12px;color:var(--m)}
      .ym-bk{color:var(--m);font-size:13px;padding:6px 8px;margin-bottom:4px}
      .ym-all{background:var(--l);font-weight:600;margin-bottom:8px}
      .ym-all.act,.ym-it.act{background:linear-gradient(90deg,var(--a),var(--b));color:var(--on)}
      .ym-all.act span,.ym-it.act span{color:var(--on);opacity:.85}
      .ym-gr{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
      .ym-yr{border:1px solid var(--l);background:var(--c);color:var(--t);font:inherit;font-size:14px;padding:8px 6px;border-radius:10px;display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer}
      .ym-yr.emp{opacity:.48;cursor:default}
      .ym-yr.on{background:linear-gradient(90deg,var(--a),var(--b));color:var(--on);border-color:transparent;font-weight:600;opacity:1}
      .ym-yr small{font-size:11px;opacity:.75}
    `;
    document.head.appendChild(st);
  }
  let ys = $('#ys');
  if (ys) {
    let w = document.createElement('div');
    w.id = 'yw';
    w.setAttribute('onclick', 'event.stopPropagation()');
    ys.replaceWith(w);
  }
}

function TGY() {
  yo = !yo;
  if (yo && yf) {
    let base = parseInt(yf, 10);
    if (!isNaN(base)) yd = Math.floor(base / 10) * 10;
  } else if (yo) {
    yd = null;
  }
  RYS();
}

function RYS() {
  IYS();
  let w = $('#yw');
  if (!w) return;

  let cur = D.filter(x => (tab == 'p') == (x.st == 'p') && (f == 'all' || x.type == f));

  let allYears = cur.map(x => parseInt(String(x.year || '').trim(), 10)).filter(y => !isNaN(y));
  let decs = [...new Set(allYears.map(y => Math.floor(y / 10) * 10))].sort((a, b) => b - a);
  if (!decs.length) decs = [Math.floor(new Date().getFullYear() / 10) * 10];

  const cntDec = d => cur.filter(x => {
    let y = parseInt(String(x.year || '').trim(), 10);
    return !isNaN(y) && y >= d && y <= d + 9;
  }).length;

  const cntYr = y => cur.filter(x => parseInt(String(x.year || '').trim(), 10) === y).length;

  let menu = '';
  if (yo) {
    if (yd === null) {
      menu = `<div class="ym">
        ${yf ? `<button type="button" class="ym-it" onclick="yf='';yo=false;R()"><span>Todos los años</span></button>` : ''}
        <div class="ym-lb">Décadas</div>
        ${decs.map(d => `<button type="button" class="ym-it${yf == d + 's' ? ' act' : ''}" onclick="yd=${d};RYS()"><b>${d}s</b><span>${cntDec(d)} ›</span></button>`).join('')}
      </div>`;
    } else {
      let yrs = Array.from({ length: 10 }, (_, i) => yd + i);
      menu = `<div class="ym">
        <button type="button" class="ym-bk" onclick="yd=null;RYS()">← Todas las décadas</button>
        <button type="button" class="ym-all${yf == yd + 's' ? ' act' : ''}" onclick="yf='${yd}s';yo=false;R()">Toda la década (${yd}s) <span>${cntDec(yd)}</span></button>
        <div class="ym-lb">Años (${yd}–${yd + 9})</div>
        <div class="ym-gr">
          ${yrs.map(y => {
            let c = cntYr(y);
            return `<button type="button" class="ym-yr${yf == String(y) ? ' on' : ''}${c ? '' : ' emp'}"${c ? '' : ' disabled'} onclick="yf='${y}';yo=false;R()">${y}${c ? `<small>(${c})</small>` : ''}</button>`;
          }).join('')}
        </div>
      </div>`;
    }
  }

  w.innerHTML = `<button type="button" id="yb" class="yb${yf ? ' on' : ''}" onclick="TGY()"><span>${yf || 'Años'}</span><i>${yo ? '▴' : '▾'}</i></button>${menu}`;
}

function R() {
  let l = tab == 'l' || tab == 'p';
  $('#h').style.display = $('#fab').style.display = l ? '' : 'none';
  $('#nv').innerHTML = [
    ['l', NAV_ICONS.l, 'Vistas'],
    ['p', NAV_ICONS.p, 'Pendientes'],
    ['t', NAV_ICONS.t, 'Stats'],
    ['c', NAV_ICONS.c, 'Copia']
  ].map(([k, i, t]) => `<button class="${tab == k || (k == 't' && tab == 'h') ? 'on' : ''}" onclick="tab='${k}';yo=false;R()"><span>${i}</span>${t}</button>`).join('');

  $('#ch').innerHTML = [
    ['all', 'Todo'],
    ['m', 'Películas'],
    ['s', 'Series']
  ].map(([k, t]) => `<button class="chip${f == k ? ' on' : ''}" onclick="f='${k}';R()">${t}</button>`).join('');

  let gm = new Map();
  D.map(mainGenre).filter(Boolean).forEach(g => {
    let key = g.toLowerCase();
    if (!gm.has(key)) gm.set(key, g);
  });
  let G = [...gm.values()].sort((a, b) => a.localeCompare(b, 'es'));
  if (!G.some(k => k.toLowerCase() === gf.toLowerCase())) gf = '';
  $('#gs').innerHTML = '<option value="">Géneros</option>' + G.map(k => `<option value="${E(k)}"${k.toLowerCase() == gf.toLowerCase() ? ' selected' : ''}>${E(k)}</option>`).join('');

  RYS();

  $('#v').innerHTML = (tab == 'l' || tab == 'p' || tab == 'c' ? BN() : '') + (tab == 't' ? ST() : tab == 'h' ? HS() : tab == 'c' ? CP() : LS());
}

function LS() {
  let L = D.filter(x =>
    (tab == 'p') == (x.st == 'p') &&
    (f == 'all' || x.type == f) &&
    (!gf || mainGenre(x).toLowerCase() === gf.toLowerCase()) &&
    my(x.year) &&
    (!q || [x.title, x.dir, x.cast, x.genre, x.year].join(' ').toLowerCase().includes(q))
  );

  L.sort(
    sort == 'top' ? (a, b) => (sc(b) ?? -1) - (sc(a) ?? -1) :
    sort == 'az' ? (a, b) => a.title.localeCompare(b.title, 'es') :
    sort == 'yr' ? (a, b) => (b.year || 0) - (a.year || 0) :
    (a, b) => b.t - a.t
  );

  return L.length
    ? `<p class="su" style="margin-bottom:10px">${L.length} títulos</p><div class="g">${L.map(x => `<div class="cd" onpointerenter="prewarmTrailer(${x.id})" onpointerdown="prewarmTrailer(${x.id})" onclick="op(${x.id})"><div class="cv">${cov(x)}${sc(x) != null ? `<b class="bd">${fm(sc(x))}</b>` : ''}${x.type == 's' ? '<i class="tg">Serie</i>' : ''}</div><p class="ti">${E(x.title)}</p><p class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</p></div>`).join('')}</div>`
    : '<p class="em">Nada por aquí todavía. Pulsa + para añadir un título.</p>';
}

const grp = fn => {
  let m = {};
  D.filter(x => x.st != 'p' && sc(x) != null).forEach(x =>
    fn(x).map(s => s.trim()).filter(Boolean).forEach(k => (m[k] = m[k] || []).push(sc(x)))
  );
  return Object.entries(m)
    .filter(([k, v]) => v.length > 1)
    .map(([k, v]) => [k, av(v), v.length])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
};

const RL = { p: 'Protagonista', c: 'Co-protagonista' };
const AC = x => x.act || (x.cast || '').split(',').map(s => s.trim()).filter(Boolean).map(n => ({ n, r: '' }));

const cnt = k => {
  let m = {};
  D.filter(x => x.st != 'p').forEach(x =>
    (k == 'd' ? (x.dir || '').split('/').map(s => ({ n: s.trim(), r: '' })) : AC(x))
      .filter(a => a.n)
      .forEach(a => {
        let e = m[a.n] = m[a.n] || { L: [], p: 0, c: 0, r: [] };
        e.L.push(x);
        e.r.push(a.r);
        if (a.r == 'p') e.p++;
        if (a.r == 'c') e.c++;
      })
  );
  return Object.entries(m)
    .map(([n, e]) => [n, e.L, e.p, e.c, e.r])
    .sort((a, b) => b[1].length - a[1].length || (3 * b[2] + b[3]) - (3 * a[2] + a[3]) || a[0].localeCompare(b[0], 'es'));
};

const TC = k => {
  let t = cnt(k)[0];
  return `<div onclick="hk='${k}';tab='h';R()" style="cursor:pointer"><b style="font-size:18px">${t ? E(t[0]) : '–'}</b>${k == 'd' ? 'Director' : 'Actor'} que más has visto${t ? ` (${t[1].length})` : ''}<br><small>Ver historial</small></div>`;
};

const HS = () => `<button class="sm" onclick="tab='t';R()">← Estadísticas</button><h1>Historial de ${hk == 'd' ? 'directores' : 'actores'}</h1>${cnt(hk).map(([a, L, p, c, r]) => `<details class="ro" style="display:block"><summary style="display:flex;justify-content:space-between;cursor:pointer"><span>${E(a)}${p || c ? ` <small>(${p} prot. · ${c} co-prot.)</small>` : ''}</span><b>${L.length} ${L.length > 1 ? 'veces' : 'vez'}</b></summary>${L.map((x, j) => `<p class="su" style="margin:6px 0 0 8px">${E(x.title)}${sc(x) != null ? ' · ' + fm(sc(x)) : ''}${r[j] ? ` <span class="tag ${r[j]}" style="font-size:11px;padding:1px 9px">${RL[r[j]]}</span>` : ''}</p>`).join('')}</details>`).join('') || '<p class="em">Todavía no hay datos.</p>'}`;

const TT = L => {
  if (!L.length) return '';
  let g = {};
  L.forEach(x => {
    let k = sc(x);
    g[k] = (g[k] || 0) + 1;
  });
  return `<h3>Mejor valoradas</h3>${L.map((x, i) => `<div class="ro rt" data-id="${x.id}" data-s="${sc(x)}"${g[sc(x)] > 1 ? ' data-t="1"' : ''}><span>${i + 1}. ${E(x.title)}</span><b>${fm(sc(x))}</b></div>`).join('')}`;
};

function ST() {
  let V = D.filter(x => x.st != 'p' && sc(x) != null);
  let top = [...V].sort((a, b) => sc(b) - sc(a) || (a.ro ?? 1e9) - (b.ro ?? 1e9)).slice(0, 10);
  return `<h1>Estadísticas</h1><div class="kp" style="grid-template-columns:repeat(3,1fr)"><div><b>${V.length}</b>valoradas</div><div><b>${D.filter(x => x.type == 's').length}</b>series</div><div><b>${D.filter(x => x.st == 'p').length}</b>pendientes</div></div><div class="kp">${TC('d')}${TC('a')}</div>` + TT(top);
}

const CP = () => `<h1>Copia de seguridad</h1><p class="su" style="margin-bottom:10px">Tus datos se guardan en este dispositivo. Haz copias de seguridad de vez en cuando.</p><p class="su">Genera la copia, guárdala (por ejemplo en Notas) y pégala aquí para restaurarla.</p><textarea id="bk" rows="8"></textarea><div class="row2"><button class="btn" onclick="ex()">Generar y copiar</button><button class="btn alt" onclick="im()">Importar y reemplazar</button></div><div class="row2" style="margin-top:8px"><button class="btn" onclick="dw()">Descargar archivo</button><button class="btn alt" onclick="$('#fi').click()">Cargar archivo</button><input id="fi" type="file" accept=".json,application/json" hidden onchange="lf(this)"></div><h3>Versión</h3><p class="su">Kino ${VER}</p><button class="btn alt" onclick="upd()">Buscar actualización</button><p class="su" style="font-size:12px;margin-top:6px">Borra la copia guardada de la app y la vuelve a descargar. No toca tus datos.</p><h3>Instalar en el iPhone</h3><p class="su">En Safari: Compartir → Añadir a pantalla de inicio.</p>`;

function ex() {
  let t = $('#bk');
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

function im() {
  try {
    let a = JSON.parse($('#bk').value);
    if (!Array.isArray(a)) throw 0;
    D = a;
    save();
    tab = 'l';
    R();
    if (sy == 'on') up();
    toast('Copia importada');
  } catch (e) {
    toast('Los datos no son válidos');
  }
}

// ===== Integración TMDB + Tráiler =====
let tmdbTimer = null;

const getTmdbToken = () =>
  (typeof TMDB_TOKEN !== 'undefined' && TMDB_TOKEN) ||
  localStorage.getItem('kino_tmdb_token') ||
  '';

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

function pickTrailers(videos, title = '', origTitle = '') {
  let yt = (videos || []).filter(v => v && v.site === 'YouTube' && v.key);
  if (!yt.length) return [];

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

  yt.sort((a, b) => rank(b) - rank(a));
  return [...new Set(yt.map(v => v.key))].slice(0, 6);
}

function itunesJsonp(url) {
  return new Promise(resolve => {
    let cb = '_itcb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    let sc = document.createElement('script');
    let done = false;
    const finish = data => {
      if (done) return;
      done = true;
      delete window[cb];
      if (sc.parentNode) sc.remove();
      resolve(data);
    };
    let timer = setTimeout(() => finish(null), 4500);
    window[cb] = data => {
      clearTimeout(timer);
      finish(data);
    };
    sc.onerror = () => {
      clearTimeout(timer);
      finish(null);
    };
    sc.src = url + (url.includes('?') ? '&' : '?') + 'callback=' + cb;
    document.head.appendChild(sc);
  });
}

async function fetchAppleTrailers(title, year, type, altTitle = '') {
  const norm = s => String(s || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  const stripSeason = s => s
    .replace(/\b(season|series|temporada|vol|volume|part|parte)\s*\d+\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  let cleanEs = String(title || '').trim();
  let cleanOrig = String(altTitle || '').trim();
  let shortEs = cleanEs.includes(':') ? cleanEs.split(':')[0].trim() : cleanEs;
  let shortOrig = cleanOrig.includes(':') ? cleanOrig.split(':')[0].trim() : cleanOrig;

  let fullTargets = [...new Set([cleanEs, cleanOrig].map(norm).filter(Boolean))];
  let baseTargets = [...new Set([cleanEs, cleanOrig, shortEs, shortOrig].map(norm).filter(Boolean))];
  if (!baseTargets.length) return [];

  const targetYear = parseInt(String(year || '').trim(), 10);

  const regionBonus = c =>
    c === 'es' ? 8 :
    (c === 'us' || c === 'gb') ? 5 :
    (c === 'au' || c === 'nz' || c === 'ca' || c === 'ie') ? 4 : 2;

  const scoreItem = (r, country) => {
    if (!r || typeof r.previewUrl !== 'string' || !r.previewUrl.startsWith('http')) return -1;
    if (/\.m4a(\?|$)/i.test(r.previewUrl)) return -1;

    let rYear = parseInt(String(r.releaseDate || '').slice(0, 4), 10);
    let rTrack = norm(r.trackName || '');
    let rCol = stripSeason(norm(r.collectionName || ''));
    let candidates = type === 's' ? [rCol, rTrack].filter(Boolean) : [rTrack, rCol].filter(Boolean);
    if (!candidates.length) return -1;

    let titleScore = 0;
    for (let cand of candidates) {
      if (fullTargets.includes(cand)) {
        titleScore = Math.max(titleScore, 60);
      } else if (baseTargets.includes(cand)) {
        titleScore = Math.max(titleScore, 48);
      } else if (cand.length >= 5 && baseTargets.some(t => t.length >= 5 && (cand.includes(t) || t.includes(cand)))) {
        titleScore = Math.max(titleScore, 26);
      }
    }
    if (!titleScore) return -1;

    let yearScore = 0;
    if (!isNaN(targetYear) && !isNaN(rYear)) {
      if (type === 's') {
        if (rYear < targetYear - 1 || rYear > targetYear + 12) return -1;
        let diff = Math.abs(rYear - targetYear);
        yearScore = diff === 0 ? 42 : diff === 1 ? 30 : 16;
      } else {
        let diff = Math.abs(rYear - targetYear);
        if (diff > 2) return -1;
        yearScore = diff === 0 ? 45 : diff === 1 ? 32 : 16;
      }
    } else {
      yearScore = 10;
    }

    return titleScore + yearScore + regionBonus(country);
  };

  const buildUrl = (term, country) => type === 's'
    ? `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=${country}&media=tvShow&entity=tvSeason&limit=25`
    : `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=${country}&media=movie&entity=movie&limit=25`;

  let primaryPairs = [];
  if (cleanEs) primaryPairs.push({ country: 'es', term: cleanEs });
  let enTerm = cleanOrig || cleanEs;
  if (enTerm) {
    primaryPairs.push({ country: 'us', term: enTerm });
    primaryPairs.push({ country: 'gb', term: enTerm });
  }

  let hits = [];
  const evalPairs = async pairs => {
    let resList = await Promise.all(
      pairs.map(p => itunesJsonp(buildUrl(p.term, p.country)).then(data => ({ data, country: p.country })))
    );
    for (let { data, country } of resList) {
      let results = data && Array.isArray(data.results) ? data.results : [];
      for (let r of results) {
        let scVal = scoreItem(r, country);
        if (scVal >= 65) {
          let cleanUrl = String(r.previewUrl).replace(/^http:\/\//i, 'https://');
          hits.push({ url: cleanUrl, score: scVal });
        }
      }
    }
  };

  await evalPairs(primaryPairs);

  if (!hits.some(h => h.score >= 85) && enTerm) {
    await evalPairs([
      { country: 'au', term: enTerm },
      { country: 'nz', term: enTerm },
      { country: 'ca', term: enTerm },
      { country: 'ie', term: enTerm }
    ]);
  }

  hits.sort((a, b) => b.score - a.score);
  let seenFiles = new Set();
  let uniqueUrls = [];
  for (let h of hits) {
    let fileKey = h.url.split('?')[0].split('/').pop() || h.url;
    if (!seenFiles.has(fileKey)) {
      seenFiles.add(fileKey);
      uniqueUrls.push(h.url);
    }
  }
  return uniqueUrls.slice(0, 4);
}

function mountTrailerSlot(item) {
  if (!ed || ed.id != item.id) return;
  let cvr = $('#m .cvr');
  if (!cvr) return;
  let cands = getTrailerCandidates(item);
  if (!cands.length) {
    parkTrailerHost();
    return;
  }

  let host = ensureTrailerHost();
  let fl = $('#fl');
  if (host.parentNode !== cvr) {
    cvr.insertBefore(host, fl || null);
  }

  let idx = Math.max(0, Math.min(item._trIdx || 0, cands.length - 1));
  let cur = cands[idx];

  let cycBtn = document.getElementById('tr-cyc');
  if (cycBtn) cycBtn.style.display = cands.length > 1 ? 'flex' : 'none';
  updateMuteUi(trWantMute);

  let vid = document.getElementById('tr-vid');
  let ytBox = document.getElementById('tr-yt-box');
  clearTrTimers();

  if (cur.type === 'mp4') {
    pendingYtKey = '';
    if (ytBox) ytBox.hidden = true;
    if (ytPlayer && ytReady) {
      try {
        ytPlayer.mute();
        ytPlayer.stopVideo();
      } catch (e) {}
    }
    if (vid) {
      vid.hidden = false;
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      vid.defaultMuted = trWantMute;
      vid.muted = trWantMute;
      if (!trWantMute) vid.volume = 1;
      if (vid.getAttribute('src') !== cur.url) {
        vid.src = cur.url;
        vid.load();
      }
      startTrailerPlayback();
    }
    return;
  }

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
  pendingYtKey = cur.key;
  fitTrailerFrame();
  requestAnimationFrame(fitTrailerFrame);

  if (ytReady && ytPlayer && typeof ytPlayer.loadVideoById === 'function') {
    playYtKey(cur.key);
    [400, 1100].forEach(ms => {
      trTimers.push(setTimeout(() => {
        if (!ed || pendingYtKey !== cur.key || !ytPlayer) return;
        try {
          if (typeof ytPlayer.getPlayerState === 'function' && ytPlayer.getPlayerState() !== 1) {
            trWantMute = true;
            updateMuteUi(true);
            ytPlayer.mute();
            ytPlayer.playVideo();
          }
        } catch (err) {}
      }, ms));
    });
  } else if (window.YT && window.YT.Player && !ytInitStarted) {
    initYtPlayer();
  }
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
      .tmdb-ps{display:flex;gap:8px;overflow-x:auto;padding:8px 2px 4px;margin-top:6px}
      .tmdb-ps img{width:54px;height:81px;border-radius:8px;object-fit:cover;flex:none;cursor:pointer;border:2px solid transparent;opacity:.75;transition:.15s}
      .tmdb-ps img.on{border-color:var(--a);opacity:1;transform:scale(1.04)}
    `;
    document.head.appendChild(st);
  }
  if (!window._tmdbOut) {
    window._tmdbOut = 1;
    document.addEventListener('pointerdown', e => {
      let dd = $('#tmdb-dd');
      if (dd && !e.target.closest('.tmdb-w')) dd.style.display = 'none';
    });
  }
}

function tmdbSearch(val) {
  clearTimeout(tmdbTimer);
  let dd = $('#tmdb-dd');
  if (!dd) return;
  let qTxt = val.trim();
  if (qTxt.length < 2) {
    dd.style.display = 'none';
    dd.innerHTML = '';
    return;
  }
  tmdbTimer = setTimeout(async () => {
    let tk = getTmdbToken();
    if (!tk) return;
    dd.style.display = 'block';
    dd.innerHTML = '<div style="padding:12px;font-size:13px;color:var(--m)">Buscando…</div>';
    try {
      let res = await fetch(`https://api.themoviedb.org/3/search/multi?query=${encodeURIComponent(qTxt)}&language=es-ES`, {
        headers: { Authorization: `Bearer ${tk}` }
      });
      if (!res.ok) throw 0;
      let data = await res.json();
      let items = (data.results || []).filter(x => x.media_type === 'movie' || x.media_type === 'tv').slice(0, 8);
      if (!items.length) {
        dd.style.display = 'none';
        dd.innerHTML = '';
        return;
      }
      dd.innerHTML = items.map(it => {
        let title = it.title || it.name || '';
        let yr = (it.release_date || it.first_air_date || '').slice(0, 4);
        let tipo = it.media_type === 'tv' ? 'Serie' : 'Película';
        let img = it.poster_path
          ? `<img src="https://image.tmdb.org/t/p/w92${it.poster_path}" alt="">`
          : '<div class="tmdb-ph"></div>';
        return `<div class="tmdb-it" onclick="tmdbPick(${it.id},'${it.media_type}')">${img}<div class="tmdb-tx"><b>${E(title)}</b><small>${tipo}${yr ? ' · ' + yr : ''}</small></div></div>`;
      }).join('');
    } catch (e) {
      dd.style.display = 'none';
    }
  }, 350);
}

async function tmdbPick(tmdbId, mediaType) {
  clearTimeout(tmdbTimer);
  let tk = getTmdbToken();
  if (!tk) return toast('Falta el token de TMDB');
  let dd = $('#tmdb-dd');
  if (dd) dd.style.display = 'none';
  toast('Cargando ficha…');

  try {
    let [res, vRes] = await Promise.all([
      fetch(`https://api.themoviedb.org/3/${mediaType}/${tmdbId}?language=es-ES&append_to_response=credits,images&include_image_language=es,en,null`, {
        headers: { Authorization: `Bearer ${tk}` }
      }),
      fetch(`https://api.themoviedb.org/3/${mediaType}/${tmdbId}/videos`, {
        headers: { Authorization: `Bearer ${tk}` }
      })
    ]);
    if (!res.ok) throw 0;
    let f = await res.json();
    let vData = vRes.ok ? await vRes.json() : { results: [] };

    ed.st = $('#fs')?.value || ed.st;
    ed.rev = $('#fr')?.value || ed.rev;
    ed.type = mediaType === 'tv' ? 's' : 'm';
    ed.title = f.title || f.name || '';
    let origTitle = f.original_title || f.original_name || '';
    ed.year = (f.release_date || f.first_air_date || '').slice(0, 4);

    let rawGenres = (f.genres || []).map(g => g.name);
    ed.gr = prioritizeGenres(rawGenres).map(n => ({ n, r: '' }));
    ed.genre = ed.gr.map(g => g.n).join(', ');

    let dirs = mediaType === 'movie'
      ? (f.credits?.crew || []).filter(p => p.job === 'Director').map(p => p.name)
      : (f.created_by || []).map(p => p.name);
    ed.dr = [...new Set(dirs)].map(n => ({ n, r: '' }));

    ed.ca = (f.credits?.cast || []).slice(0, 8).map(a => ({ n: a.name, r: '' }));

    let posters = (f.images?.posters || []).slice(0, 18).map(p => `https://image.tmdb.org/t/p/w500${p.file_path}`);
    if (!posters.length && f.poster_path) posters = [`https://image.tmdb.org/t/p/w500${f.poster_path}`];
    ed.tmdbPosters = posters;
    if (posters.length) ed.cover = posters[0];

    ed.trailers = pickTrailers(vData.results || [], ed.title, origTitle);
    ed.trailer = ed.trailers[0] || '';
    ed.mp4Trailers = await fetchAppleTrailers(ed.title, ed.year, ed.type, origTitle);
    ed.mp4Trailer = ed.mp4Trailers[0] || '';
    ed._trv = TR_VER;
    ed._trIdx = 0;
    delete ed._badYt;
    delete ed._badMp4;
    trWantMute = isTouchMobile;

    if (ed.type === 's') {
      let validSeasons = (f.seasons || []).filter(s => s.season_number > 0 && s.episode_count > 0);
      ed.seasons = validSeasons.length
        ? validSeasons.map(s => ({ m: null, eps: Array.from({ length: s.episode_count }, () => ({ s: null })) }))
        : [{ m: null, eps: [] }];
    }

    E2();
    toast('Datos cargados');
  } catch (e) {
    toast('No se pudo cargar la ficha');
  }
}

async function tmdbAutoTrailer(item, silent = false) {
  if (!item || !item.title) return;
  let orig = D.find(x => x.id == item.id);
  let hadMp4 = !!((Array.isArray(item.mp4Trailers) && item.mp4Trailers.length) || item.mp4Trailer);
  let prevKey = item.trailer || '';
  let origTitle = '';
  let tk = getTmdbToken();

  if (tk) {
    let mediaType = item.type === 's' ? 'tv' : 'movie';
    let cleanTitle = item.title.includes(':') ? item.title.split(':')[0].trim() : item.title;
    let searchQueries = [...new Set([item.title, cleanTitle].filter(Boolean))];
    let hit = null;

    for (let sq of searchQueries) {
      try {
        let yrParam = item.year
          ? `&${mediaType === 'movie' ? 'primary_release_year' : 'first_air_date_year'}=${encodeURIComponent(item.year)}`
          : '';
        let qUrl = `https://api.themoviedb.org/3/search/${mediaType}?query=${encodeURIComponent(sq)}&language=es-ES${yrParam}`;
        let sRes = await fetch(qUrl, { headers: { Authorization: `Bearer ${tk}` } });
        if (!sRes.ok) continue;
        let sData = await sRes.json();
        let results = sData.results || [];
        if (item.year) {
          hit = results.find(r => {
            let ry = parseInt((r.release_date || r.first_air_date || '').slice(0, 4), 10);
            return !isNaN(ry) && Math.abs(ry - parseInt(item.year, 10)) <= 1;
          }) || results[0];
        } else {
          hit = results[0];
        }
        if (hit) break;
      } catch (e) {}
    }

    if (hit) {
      origTitle = hit.original_title || hit.original_name || '';
      if (!item.year) {
        let foundYr = (hit.release_date || hit.first_air_date || '').slice(0, 4);
        if (foundYr) item.year = foundYr;
      }
      try {
        let vRes = await fetch(`https://api.themoviedb.org/3/${mediaType}/${hit.id}/videos`, {
          headers: { Authorization: `Bearer ${tk}` }
        });
        if (vRes.ok) {
          let vData = await vRes.json();
          let keys = pickTrailers(vData.results || [], item.title, origTitle);
          if (keys.length) {
            item.trailers = keys;
            item.trailer = keys[0];
          }
        }
      } catch (e) {}
    }
  }

  let mp4s = await fetchAppleTrailers(item.title, item.year, item.type, origTitle);
  item.mp4Trailers = mp4s;
  item.mp4Trailer = mp4s[0] || '';
  item._trv = TR_VER;
  item._trIdx = 0;

  if (orig) {
    orig.mp4Trailers = item.mp4Trailers;
    orig.mp4Trailer = item.mp4Trailer;
    if (item.trailers) orig.trailers = item.trailers;
    if (item.trailer) orig.trailer = item.trailer;
    orig._trv = TR_VER;
    orig._trIdx = 0;
    save();
  }

  if (!silent && ed && ed.id == item.id) {
    let gotNewMp4 = !hadMp4 && !!item.mp4Trailer;
    let gotFirstTrailer = !prevKey && !hadMp4 && !!(item.mp4Trailer || item.trailer);
    ed.mp4Trailers = item.mp4Trailers;
    ed.mp4Trailer = item.mp4Trailer;
    ed.trailers = item.trailers || ed.trailers;
    ed.trailer = item.trailer || ed.trailer;
    ed._trv = TR_VER;
    ed._trIdx = 0;
    if (gotNewMp4 || gotFirstTrailer) {
      mountTrailerSlot(ed);
    }
  }
}

async function preloadTrailers() {
  let missing = D.filter(x => x.title && x.type !== 's' && x._trv !== TR_VER);
  for (let i = 0; i < missing.length; i++) {
    while (ed) await new Promise(r => setTimeout(r, 1200));
    let item = missing[i];
    if (item && item._trv !== TR_VER) {
      await tmdbAutoTrailer(item, true);
      await new Promise(r => setTimeout(r, 4200));
    }
  }
}

function tmdbSetPoster(url) {
  ed.cover = url;
  pvr();
  document.querySelectorAll('.tmdb-ps img').forEach(img => {
    img.classList.toggle('on', img.src === url);
  });
}
// ===== Fin integración TMDB + Tráiler =====

function op(id) {
  trWantMute = isTouchMobile;
  ed = id
    ? JSON.parse(JSON.stringify(D.find(x => x.id == id)))
    : { id: 0, type: 'm', title: '', dir: '', year: '', genre: '', cast: '', rev: '', score: null, m: null, seasons: [], cover: '', trailer: '', trailers: [], mp4Trailer: '', mp4Trailers: [], st: tab == 'p' ? 'p' : 'v', t: Date.now() };
  let needRefresh = !!(id && ed.title && ed._trv !== TR_VER);
  E2();
  if (needRefresh) tmdbAutoTrailer(ed, false);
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
  ed.st = g('fs');
  if ($('#fn')) ed.score = n(g('fn'));
}

const u = () => {
  let e = $('#sa');
  if (e) e.textContent = fm(SA(ed));
  ed.seasons.forEach((s, i) => {
    let t = $('#sm' + i);
    if (t) t.textContent = fm(EA(s));
  });
};

const SE = () => {
  let n1 = ed.seasons.length == 1;
  let mv = (id, v) => `<label>Nota media<div class="mv" id="${id}">${fm(v)}</div></label>`;
  return `<div class="row2"><label>Nota<input inputmode="decimal" value="${ed.m ?? ''}" oninput="ed.m=n(this.value);u()"></label>${mv('sa', SA(ed))}</div><label>Temporadas<input inputmode="numeric" value="${ed.seasons.length}" onchange="ts(this.value)"></label><p class="su" style="font-size:12px;margin:2px 0 6px">La nota media aparece cuando todos los capítulos y temporadas tienen nota.</p>` +
    ed.seasons.map((s, i) => `<div class="se"><div class="row2"><b>Temporada ${i + 1}</b><button class="sm" onclick="ae(${i})">+ capítulo</button><button class="sm" onclick="ds(${i})">✕</button></div>${n1 ? '' : `<div class="row2"><label>Nota<input inputmode="decimal" value="${s.m ?? ''}" oninput="ed.seasons[${i}].m=n(this.value);u()"></label>${mv('sm' + i, EA(s))}</div>`}${s.eps.map((e, j) => `<div class="ep"><span>Capítulo ${j + 1}</span><input class="n" inputmode="decimal" value="${e.s ?? ''}" oninput="ed.seasons[${i}].eps[${j}].s=n(this.value);u()"><button class="sm" onclick="de(${i},${j})">✕</button></div>`).join('')}</div>`).join('') +
    `<button class="btn alt" onclick="asn()">+ Temporada</button>`;
};

function E2() {
  ITMDB();
  parkTrailerHost();
  if (!ed.ca) ed.ca = AC(ed).map(a => ({ ...a }));
  if (!ed.dr) ed.dr = (ed.dir || '').split('/').map(s => s.trim()).filter(Boolean).map(n => ({ n, r: '' }));
  if (!ed.gr) ed.gr = (ed.genre || '').split(',').map(s => s.trim()).filter(Boolean).map(n => ({ n, r: '' }));
  let x = ed;
  let s = x.type == 's';
  let I = (i, l, v, e = '') => `<label>${l}<input id="${i}" value="${E(v)}" ${e}></label>`;
  let postersHtml = (x.tmdbPosters && x.tmdbPosters.length > 1)
    ? `<div class="tmdb-ps">${x.tmdbPosters.map(u => `<img src="${u}" class="${x.cover === u ? 'on' : ''}" onclick="tmdbSetPoster('${u}')" alt="">`).join('')}</div>`
    : '';

  $('#m').innerHTML = `<div class="sh"><div class="hd" style="justify-content:flex-end"><button class="x" onclick="cl()">✕</button></div>
${x.id ? '' : `<div class="row2" style="margin-top:10px"><button class="chip${s ? '' : ' on'}" onclick="ty('m')">Película</button><button class="chip${s ? ' on' : ''}" onclick="ty('s')">Serie</button></div>`}
<div class="tmdb-w"><textarea id="ft" class="ttl" rows="1" placeholder="Título" oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px';tmdbSearch(this.value)" onkeydown="if(event.key=='Enter'){event.preventDefault();$('#tmdb-dd').style.display='none';this.blur()}else if(event.key=='Escape'){$('#tmdb-dd').style.display='none'}">${E(x.title)}</textarea><div id="tmdb-dd" class="tmdb-dd"></div></div>
<div class="cvr"><div class="pw"><div class="pv" id="pv" onclick="pk()">${x.cover ? `<img src="${x.cover}" alt="">` : '<span class="plus">+</span>'}</div><div id="pm" class="pm"><button onclick="vc()">Ver portada</button><button onclick="cc()">Cambiar portada</button><button onclick="qc()">Quitar portada</button></div></div><input id="fl" type="file" accept="image/*" hidden onchange="pc(this)"></div>
${postersHtml}
<p class="su" style="margin:12px 0 4px">Director/es</p><div class="tb" onclick="$('#facd').focus()"><span id="tgd">${TG('d')}</span><input id="facd" onkeydown="ak(event,'d')" onblur="ab('d')" enterkeyhint="done" autocomplete="off"></div>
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
<p class="su" style="margin:12px 0 4px">Actores principales</p><div class="tb" onclick="$('#faca').focus()"><span id="tga">${TG('a')}</span><input id="faca" onkeydown="ak(event,'a')" onblur="ab('a')" enterkeyhint="done" autocomplete="off"></div><p id="th" class="su" style="font-size:12px;margin:4px 0 0;display:${x.ca.length ? 'block' : 'none'}">Toca un nombre para elegir su rol (<b>protagonista</b> en tono intenso, <b>co-protagonista</b> en tono medio) o editarlo. Arrástralo para cambiar el orden.</p>
<label>Reseña<textarea id="fr" rows="3">${E(x.rev)}</textarea></label>
<label>Estado<select id="fs"><option value="v" ${x.st != 'p' ? 'selected' : ''}>Terminada</option><option value="p" ${x.st == 'p' ? 'selected' : ''}>Pendiente</option></select></label>
${s ? SE() : I('fn', 'Nota', x.score ?? '', 'inputmode="decimal"')}
<div class="row2" style="margin-top:16px"><button class="btn" onclick="sv()">Guardar</button>${x.id ? '<button class="btn alt" onclick="dl()">Eliminar</button>' : ''}</div></div>`;

  let tt = $('#ft');
  tt.style.height = 'auto';
  tt.style.height = tt.scrollHeight + 'px';
  mountTrailerSlot(ed);
}

function pc(inp) {
  let fl = inp.files[0];
  if (!fl) return;
  let r = new FileReader();
  r.onload = () => {
    let i = new Image();
    i.onload = () => {
      let c = document.createElement('canvas');
      let w = Math.min(540, i.width);
      let h = Math.round(i.height * w / i.width);
      c.width = w;
      c.height = h;
      c.getContext('2d').drawImage(i, 0, 0, w, h);
      ed.cover = c.toDataURL('image/jpeg', .82);
      pvr();
      inp.value = '';
    };
    i.src = r.result;
  };
  r.readAsDataURL(fl);
}

const pvr = () => { $('#pv').innerHTML = ed.cover ? `<img src="${ed.cover}" alt="">` : '<span class="plus">+</span>'; };
const pm = v => { $('#pm').style.display = v ? 'block' : 'none'; };
const pk = () => { if (!ed.cover) return $('#fl').click(); pm($('#pm').style.display != 'block'); };
const vc = () => { pm(0); $('#vw').innerHTML = `<img src="${ed.cover}" alt="">`; };
const cc = () => { pm(0); $('#fl').click(); };
const qc = () => { ed.cover = ''; pvr(); pm(0); };

const ty = t => {
  rd();
  ed.type = t;
  if (t == 's' && !ed.seasons.length) ed.seasons = [{ m: null, eps: [] }];
  E2();
};
const asn = () => { rd(); ed.seasons.push({ m: null, eps: [] }); E2(); };
const ds = i => { rd(); ed.seasons.splice(i, 1); E2(); };
const ts = v => {
  rd();
  let k = Math.min(30, Math.max(0, parseInt(v) || 0));
  if (k < ed.seasons.length) toast('Para quitar temporadas usa la ✕');
  while (ed.seasons.length < k) ed.seasons.push({ m: null, eps: [] });
  E2();
};
const ae = i => { rd(); ed.seasons[i].eps.push({ s: null }); E2(); };
const de = (i, j) => { rd(); ed.seasons[i].eps.splice(j, 1); E2(); };
const cl = () => { parkTrailerHost(); tmClose(); gmClose(); $('#m').innerHTML = ''; ed = null; tge = null; };

const LK = { a: 'ca', d: 'dr', g: 'gr' };
const TG = k => ed[LK[k]].map((a, i) => {
  let r = k == 'a' ? a.r : (k == 'g' && i === 0 ? 'p' : '');
  if (k !== 'g' && tge && tge.k == k && tge.i == i) {
    return `<span class="tag ${r} ed"><input id="te" class="te" value="${E(a.n)}" size="${Math.max(a.n.length, 3)}" autocomplete="off" autocapitalize="words" oninput="this.size=Math.max(this.value.length,3)" onkeydown="if(event.key=='Enter'){event.preventDefault();tec()}else if(event.key=='Escape'){tec(false)}" onblur="tec()"></span>`;
  }
  return `<span class="tag ${r}" data-k="${k}" data-i="${i}">${E(a.n)}<button onclick="event.stopPropagation();ra('${k}',${i})">✕</button></span>`;
}).join('');
const tg = k => {
  $('#tg' + k).innerHTML = TG(k);
  if (k == 'a') $('#th').style.display = ed.ca.length ? 'block' : 'none';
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
  if (!gmCatState) {
    d.innerHTML = `<div class="gm-lb">Añadir género</div>
      <div class="gm-cats">
        <button type="button" class="gm-cat" onclick="gmCat('main')"><span>Géneros principales</span><small>${MAIN_GENRES.length} ›</small></button>
        <button type="button" class="gm-cat" onclick="gmCat('sub')"><span>Subgéneros</span><small>${SUB_GENRES.length} ›</small></button>
      </div>`;
  } else {
    let list = gmCatState === 'main' ? MAIN_GENRES : SUB_GENRES;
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
function gmOpen(e) {
  if (e) e.stopPropagation();
  if (!ed) return;
  let existing = document.getElementById('gm');
  if (existing) {
    gmClose();
    return;
  }
  tmClose();
  gmCatState = null;
  gmAnchor = $('.gtb');
  let d = document.createElement('div');
  d.id = 'gm';
  d.className = 'gm';
  document.body.appendChild(d);
  gmRender();
}
function gmCat(cat) {
  gmCatState = cat;
  gmRender();
}
function gmPick(v) {
  if (!v || !ed) return;
  let idx = ed.gr.findIndex(a => a.n.toLowerCase() === v.toLowerCase());
  if (idx >= 0) {
    ed.gr.splice(idx, 1);
  } else {
    ed.gr.push({ n: v, r: '' });
  }
  tg('g');
  gmClose();
}
const cy = i => {
  let a = ed.ca[i];
  a.r = a.r == 'p' ? 'c' : a.r == 'c' ? '' : 'p';
  tg('a');
};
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
  if (k === 'g') return;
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

function tmClose() {
  let t = document.getElementById('tm');
  if (t) t.remove();
}
const tmSet = (i, r) => {
  tmClose();
  if (ed && ed.ca[i]) { ed.ca[i].r = r; tg('a'); }
};
const tmEdit = i => { tmClose(); te('a', i); };
const tmOpen = (el, i) => {
  tmClose();
  let a = ed.ca[i], r = el.getBoundingClientRect(), d = document.createElement('div');
  d.id = 'tm';
  d.className = 'tm';
  d.dataset.i = i;
  const row = (t, v) => `<button onclick="tmSet(${i},'${v}')">${t}${(a.r || '') == v ? '<span>✓</span>' : ''}</button>`;
  d.innerHTML = row('Protagonista', 'p') + row('Co-protagonista', 'c') + row('Sin rol', '') + `<button onclick="tmEdit(${i})">Editar nombre</button>`;
  document.body.appendChild(d);
  let w = d.offsetWidth, h = d.offsetHeight;
  let left = Math.min(Math.max(8, r.left), innerWidth - w - 8);
  let top = r.bottom + 6;
  if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
  d.style.left = left + 'px';
  d.style.top = top + 'px';
};

(() => {
  const m = $('#m');
  let s = null, dragged = false, tapSame = false, tmPrev = -1;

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
    tmClose();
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
    let t = document.getElementById('tm');
    tmPrev = t ? +t.dataset.i : -1;
    if (t && !e.target.closest('#tm')) t.remove();
    let g = document.getElementById('gm');
    if (g && !e.target.closest('#gm') && !e.target.closest('.gtb')) gmClose();
  }, true);

  m.addEventListener('pointerdown', e => {
    let el = e.target.closest('.tag[data-k]');
    if (!el || e.target.closest('button') || (e.pointerType == 'mouse' && e.button)) return;
    dragged = false;
    s = { el, k: el.dataset.k, i: +el.dataset.i, x: e.clientX, y: e.clientY, drag: 0 };
    tapSame = el.dataset.k == 'a' && tmPrev === s.i;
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
  m.addEventListener('scroll', () => { tmClose(); gmClose(); });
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
    } else if (!tapSame) tmOpen(t, i);
  }, true);
})();

window.addEventListener('resize', fitTrailerFrame);

function sv() {
  rd();
  if (!ed.title.trim()) return toast('Falta el título');
  delete ed.ca;
  delete ed.dr;
  delete ed.gr;
  delete ed.tmdbPosters;
  delete ed._badYt;
  delete ed._badMp4;
  if (!ed.id) {
    ed.id = Date.now();
    ed.t = Date.now();
    D.push(ed);
  } else {
    let i = D.findIndex(x => x.id == ed.id);
    if (i >= 0) {
      if (D[i].st === 'p' && ed.st !== 'p') ed.t = Date.now();
      if (D[i].score !== ed.score) delete ed.ro;
    }
    i < 0 ? D.push(ed) : D[i] = ed;
  }
  save();
  cw(ed);
  cl();
  R();
}

function dl() {
  if (!ed.cd) {
    ed.cd = 1;
    event.target.textContent = 'Pulsa otra vez para borrar';
    return;
  }
  D = D.filter(x => x.id != ed.id);
  save();
  cx(ed.id);
  cl();
  R();
}

const BN = () => '', cw = () => {}, cx = () => {};

async function upd() {
  toast('Actualizando…');
  try {
    if ('serviceWorker' in navigator) {
      for (let r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    }
    if (window.caches) {
      for (let k of await caches.keys()) await caches.delete(k);
    }
  } catch (e) {}
  location.reload();
}

function dw() {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(D)], { type: 'application/json' }));
  a.download = 'kino-copia.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast('Archivo descargado');
}

function lf(i) {
  let f = i.files[0];
  if (!f) return;
  let r = new FileReader();
  r.onload = () => {
    try {
      let a = JSON.parse(r.result);
      if (!Array.isArray(a)) throw 0;
      D = a;
      save();
      tab = 'l';
      R();
      toast('Copia importada');
    } catch (e) {
      toast('El archivo no es válido');
    }
  };
  r.readAsText(f);
  i.value = '';
}

const home = () => {
  tab = 'l';
  f = 'all';
  gf = '';
  yf = '';
  yd = null;
  yo = false;
  q = '';
  $('#s').value = '';
  R();
  scrollTo({ top: 0, behavior: 'smooth' });
};

document.addEventListener('click', () => {
  if (yo) {
    yo = false;
    RYS();
  }
});

(() => {
  let v = $('#v'), st = null, T;

  const go = () => {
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
    s.G.forEach(r => {
      r.style.transition = '';
      r.style.transform = '';
      r.classList.remove('dg');
    });
    if (s.j == s.i) return;
    let ids = s.G.map(r => +r.dataset.id);
    let m = ids.splice(s.i, 1)[0];
    ids.splice(s.j, 0, m);
    ids.forEach((id, k) => {
      let x = D.find(a => a.id == id);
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

(async () => {
  try {
    let db = await dbp;
    let v = await new Promise((ok, err) => {
      let r = db.transaction('kv').objectStore('kv').get(K);
      r.onsuccess = () => ok(r.result);
      r.onerror = () => err(r.error);
    });
    if (Array.isArray(v)) {
      D = v;
    } else {
      let old = JSON.parse(localStorage.getItem(K));
      if (Array.isArray(old)) {
        D = old;
        await save();
        localStorage.removeItem(K);
      }
    }
  } catch (e) {}
  R();
  preloadTrailers();
  try {
    if (localStorage.getItem('kino_ver') !== VER) {
      localStorage.setItem('kino_ver', VER);
      toast('Kino actualizada · ' + VER);
    }
  } catch (e) {}
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
