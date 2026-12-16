/* ==========================================================================
   Kino · app.js (versión optimizada)
   Secciones: 1 Utilidades · 2 Constantes y estilos · 3 Estado · 4 Almacenamiento
              5 Notas · 6 Filtro de años · 7 Vistas · 8 Copia de seguridad
              9 TMDB y tráilers · 10 Editor · 11 Burbujas · 12 Mejor valoradas · 13 Arranque
   ========================================================================== */

/* ---------- 1. Utilidades ---------- */
const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const idle = fn => (window.requestIdleCallback || setTimeout)(fn);
// Solo toca el DOM si el HTML ha cambiado de verdad
const setHTML = (el, h) => { if (el && el._h !== h) { el.innerHTML = h; el._h = h; } };

/* ---------- 2. Constantes y estilos ---------- */
const VER = 'v49 · optimizada y sin anuncios';
const TR_VER = 11;
const K = 'cine1';

const isTouchMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const svg = (w, body) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const SVG_MUTE = svg(15, '<path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>');
const SVG_UNMUTE = svg(15, '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>');
const SVG_CYCLE = svg(14, '<path d="M21 12a9 9 0 0 0-15-6.7L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"/><path d="M16 16h5v5"/>');
const NAV_ICONS = {
  l: svg(19, '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M7 4.5v15M17 4.5v15M2.5 9.5h4.5M2.5 14.5h4.5M17 9.5h4.5M17 14.5h4.5"/>'),
  p: svg(19, '<path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z"/>'),
  t: svg(19, '<path d="M6 19v-6M12 19V5M18 19v-9"/>'),
  c: svg(19, '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>')
};
const NAV = [['l', 'Vistas'], ['p', 'Pendientes'], ['t', 'Stats'], ['c', 'Copia']];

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
const RL = { p: 'Protagonista', c: 'Co-protagonista' };
const LK = { a: 'ca', d: 'dr', g: 'gr' };

// Todo el CSS que antes se inyectaba por separado, en un único bloque
const STYLE = `
#nv button span{display:inline-flex;align-items:center;justify-content:center;height:22px}
#nv button svg{display:block}
.tb .tag[data-k]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;cursor:pointer}
.tag.tph{background:transparent;border:2px dashed var(--m);box-sizing:border-box;padding:0}
.tag.dragc{position:fixed;margin:0;z-index:40;pointer-events:none;transform:scale(1.08);box-shadow:0 8px 22px #0006}
.tag.ed{padding:0 6px}
.sh .tb .tag input.te{font:inherit;color:inherit;background:transparent;border:0;outline:0;padding:5px 6px;margin:0;min-width:0;width:auto;flex:none;border-radius:99px}
#tr-dock{position:fixed;left:-9999px;top:-9999px;width:320px;height:180px;opacity:.001;pointer-events:none;z-index:-1;overflow:hidden}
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

(() => {
  // Se conecta de antemano solo a los servidores de los tráilers de Apple
  ['https://itunes.apple.com', 'https://video-ssl.itunes.apple.com'].forEach(href => {
    let lk = document.createElement('link');
    lk.rel = 'preconnect';
    lk.href = href;
    document.head.appendChild(lk);
  });
  let st = document.createElement('style');
  st.id = 'tgst';
  st.textContent = STYLE;
  document.head.appendChild(st);
  // El select de años del HTML se sustituye por el selector de décadas
  let ys = $('#ys');
  if (ys) {
    let w = document.createElement('div');
    w.id = 'yw';
    w.setAttribute('onclick', 'event.stopPropagation()');
    ys.replaceWith(w);
  }
})();

/* ---------- 3. Estado ---------- */
let D = [], tab = 'l', f = 'all', sort = 'new', q = '', ed = null, gf = '', yf = '', yd = null, yo = false, hk = 'd', tge = null;

/* ---------- 4. Almacenamiento ----------
   Cada película se guarda por separado y las portadas en otra tabla, así que
   al cambiar una nota solo se escribe esa película (antes se reescribía todo el diario).
   Usa una base nueva (kino2); la antigua (kino_db) queda intacta como copia. */
const idb = (name, ver, up) => new Promise((ok, err) => {
  let r = indexedDB.open(name, ver);
  if (up) r.onupgradeneeded = () => up(r.result);
  r.onsuccess = () => ok(r.result);
  r.onerror = () => err(r.error);
});
const req = r => new Promise((ok, err) => { r.onsuccess = () => ok(r.result); r.onerror = () => err(r.error); });
const txDone = tx => new Promise((ok, err) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => err(tx.error); });

const dbp = idb('kino2', 1, db => ['it', 'cv', 'meta'].forEach(s => db.createObjectStore(s)));
let sigs = new Map(), covs = new Map(), pending = null;

async function legacyData() {
  try {
    let db = await idb('kino_db', 1, d => d.createObjectStore('kv'));
    let v = await req(db.transaction('kv').objectStore('kv').get(K));
    db.close();
    if (Array.isArray(v)) return v;
  } catch (e) {}
  try {
    let o = JSON.parse(localStorage.getItem(K));
    if (Array.isArray(o)) return o;
  } catch (e) {}
  return null;
}

async function loadData() {
  let db = await dbp;
  let tx = db.transaction(['it', 'cv', 'meta']);
  let it = tx.objectStore('it'), cv = tx.objectStore('cv'), mt = tx.objectStore('meta');
  let [items, ck, cvs, order, ready] = await Promise.all([
    req(it.getAll()), req(cv.getAllKeys()), req(cv.getAll()), req(mt.get('order')), req(mt.get('ready'))
  ]);
  if (!ready) return { list: (await legacyData()) || [], migrate: true };
  let cm = new Map(ck.map((k, i) => [k, cvs[i]]));
  items.forEach(x => {
    x.cover = cm.get(x.id) || '';
    sigs.set(x.id, JSON.stringify(strip(x)));
    covs.set(x.id, x.cover);
  });
  if (order) {
    let pos = new Map(order.map((id, i) => [id, i]));
    items.sort((a, b) => (pos.get(a.id) ?? 1e15) - (pos.get(b.id) ?? 1e15));
  }
  return { list: items, migrate: false };
}

const strip = x => { let { cover, ...rest } = x; return rest; };

// Guardar: se agrupan las llamadas y solo se escribe lo que ha cambiado
const save = () => pending || (pending = Promise.resolve().then(flush));

async function flush() {
  pending = null;
  try {
    let db = await dbp;
    let tx = db.transaction(['it', 'cv', 'meta'], 'readwrite');
    let it = tx.objectStore('it'), cv = tx.objectStore('cv'), mt = tx.objectStore('meta');
    let ids = new Set();
    for (let x of D) {
      ids.add(x.id);
      let s = JSON.stringify(strip(x));
      if (sigs.get(x.id) !== s) { it.put(JSON.parse(s), x.id); sigs.set(x.id, s); }
      let c = x.cover || '';
      if (covs.get(x.id) !== c) { c ? cv.put(c, x.id) : cv.delete(x.id); covs.set(x.id, c); }
    }
    for (let id of [...sigs.keys()]) {
      if (!ids.has(id)) { it.delete(id); cv.delete(id); sigs.delete(id); covs.delete(id); }
    }
    mt.put(D.map(x => x.id), 'order');
    mt.put(1, 'ready');
    await txDone(tx);
  } catch (e) {
    sigs.clear();
    covs.clear();
    toast('No se pudo guardar');
  }
}

/* ---------- 5. Notas ---------- */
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
const mainGenre = x => (x.genre || '').split(',')[0]?.trim() || '';
const cov = (x, lazy) => x.cover
  ? `<img src="${x.cover}" alt=""${lazy ? ' loading="lazy" decoding="async"' : ''}>`
  : `<div class="ph" style="background:linear-gradient(145deg,hsl(240,3%,${30 + x.id * 37 % 18}%),hsl(240,4%,${14 + x.id * 37 % 10}%))"><span>${E(x.title.slice(0, 1))}</span></div>`;

function toast(t) {
  let e = $('#to');
  e.textContent = t;
  e.className = 'on';
  setTimeout(() => e.className = '', 1800);
}

/* ---------- 6. Filtro de años por décadas ---------- */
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
  let w = $('#yw');
  if (!w) return;
  let cur = D.filter(x => (tab == 'p') == (x.st == 'p') && (f == 'all' || x.type == f));
  let yrs = cur.map(x => parseInt(String(x.year || '').trim(), 10)).filter(y => !isNaN(y));
  let decs = [...new Set(yrs.map(y => Math.floor(y / 10) * 10))].sort((a, b) => b - a);
  if (!decs.length) decs = [Math.floor(new Date().getFullYear() / 10) * 10];
  let cntYr = y => yrs.filter(v => v === y).length;
  let cntDec = d => yrs.filter(v => v >= d && v <= d + 9).length;

  let menu = '';
  if (yo && yd === null) {
    menu = `<div class="ym">
        ${yf ? `<button type="button" class="ym-it" onclick="yf='';yo=false;R()"><span>Todos los años</span></button>` : ''}
        <div class="ym-lb">Décadas</div>
        ${decs.map(d => `<button type="button" class="ym-it${yf == d + 's' ? ' act' : ''}" onclick="yd=${d};RYS()"><b>${d}s</b><span>${cntDec(d)} ›</span></button>`).join('')}
      </div>`;
  } else if (yo) {
    menu = `<div class="ym">
        <button type="button" class="ym-bk" onclick="yd=null;RYS()">← Todas las décadas</button>
        <button type="button" class="ym-all${yf == yd + 's' ? ' act' : ''}" onclick="yf='${yd}s';yo=false;R()">Toda la década (${yd}s) <span>${cntDec(yd)}</span></button>
        <div class="ym-lb">Años (${yd}–${yd + 9})</div>
        <div class="ym-gr">
          ${Array.from({ length: 10 }, (_, i) => yd + i).map(y => {
            let c = cntYr(y);
            return `<button type="button" class="ym-yr${yf == String(y) ? ' on' : ''}${c ? '' : ' emp'}"${c ? '' : ' disabled'} onclick="yf='${y}';yo=false;R()">${y}${c ? `<small>(${c})</small>` : ''}</button>`;
          }).join('')}
        </div>
      </div>`;
  }
  setHTML(w, `<button type="button" id="yb" class="yb${yf ? ' on' : ''}" onclick="TGY()"><span>${yf || 'Años'}</span><i>${yo ? '▴' : '▾'}</i></button>${menu}`);
}

/* ---------- 7. Vistas ---------- */
function R() {
  chrome();
  view();
}

function chrome() {
  let l = tab == 'l' || tab == 'p';
  $('#h').style.display = $('#fab').style.display = l ? '' : 'none';
  setHTML($('#nv'), NAV.map(([k, t]) => `<button class="${tab == k || (k == 't' && tab == 'h') ? 'on' : ''}" onclick="tab='${k}';yo=false;R()"><span>${NAV_ICONS[k]}</span>${t}</button>`).join(''));
  if (!l) return;
  setHTML($('#ch'), [['all', 'Todo'], ['m', 'Películas'], ['s', 'Series']]
    .map(([k, t]) => `<button class="chip${f == k ? ' on' : ''}" onclick="f='${k}';R()">${t}</button>`).join(''));

  let gm = new Map();
  D.map(mainGenre).filter(Boolean).forEach(g => { if (!gm.has(g.toLowerCase())) gm.set(g.toLowerCase(), g); });
  let G = [...gm.values()].sort((a, b) => a.localeCompare(b, 'es'));
  if (!G.some(k => k.toLowerCase() === gf.toLowerCase())) gf = '';
  setHTML($('#gs'), '<option value="">Géneros</option>' + G.map(k => `<option value="${E(k)}"${k.toLowerCase() == gf.toLowerCase() ? ' selected' : ''}>${E(k)}</option>`).join(''));
  RYS();
}

function view() {
  let v = $('#v');
  if (tab == 'l' || tab == 'p') return LS(v);
  v._ls = null;
  setHTML(v, tab == 't' ? ST() : tab == 'h' ? HS() : CP());
}

// Lista: las tarjetas se crean una vez y se reutilizan (buscar o filtrar solo las muestra, oculta o reordena)
const cards = new Map();

function card(x) {
  let c = cards.get(x.id), s = [x.title, x.dir, x.year, x.type, sc(x)].join('|');
  if (c && c.s === s && c.cv === x.cover) return c.el;
  let t = document.createElement('div');
  t.innerHTML = `<div class="cd" onpointerenter="prewarmTrailer(${x.id})" onpointerdown="prewarmTrailer(${x.id})" onclick="op(${x.id})"><div class="cv">${cov(x, true)}${sc(x) != null ? `<b class="bd">${fm(sc(x))}</b>` : ''}${x.type == 's' ? '<i class="tg">Serie</i>' : ''}</div><p class="ti">${E(x.title)}</p><p class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</p></div>`;
  let el = t.firstChild;
  cards.set(x.id, { el, s, cv: x.cover });
  return el;
}

function LS(v) {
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

  if (!v._ls) {
    v.innerHTML = '<p class="su" style="margin-bottom:10px"></p><div class="g"></div><p class="em">Nada por aquí todavía. Pulsa + para añadir un título.</p>';
    v._h = null;
    v._ls = { n: v.children[0], g: v.children[1], e: v.children[2] };
  }
  let { n: cnt, g, e } = v._ls;
  cnt.style.display = g.style.display = L.length ? '' : 'none';
  e.style.display = L.length ? 'none' : '';
  cnt.textContent = L.length + ' títulos';

  let els = L.map(card), i = 0;
  for (let el of els) {
    if (g.children[i] !== el) g.insertBefore(el, g.children[i] || null);
    i++;
  }
  while (g.children.length > els.length) g.lastChild.remove();
  if (cards.size > D.length + 40) {
    let ids = new Set(D.map(x => x.id));
    for (let id of cards.keys()) if (!ids.has(id)) cards.delete(id);
  }
}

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

const TC = (k, t) => `<div onclick="hk='${k}';tab='h';R()" style="cursor:pointer"><b style="font-size:18px">${t ? E(t[0]) : '–'}</b>${k == 'd' ? 'Director' : 'Actor'} que más has visto${t ? ` (${t[1].length})` : ''}<br><small>Ver historial</small></div>`;

const HS = () => `<button class="sm" onclick="tab='t';R()">← Estadísticas</button><h1>Historial de ${hk == 'd' ? 'directores' : 'actores'}</h1>${cnt(hk).map(([a, L, p, c, r]) => `<details class="ro" style="display:block"><summary style="display:flex;justify-content:space-between;cursor:pointer"><span>${E(a)}${p || c ? ` <small>(${p} prot. · ${c} co-prot.)</small>` : ''}</span><b>${L.length} ${L.length > 1 ? 'veces' : 'vez'}</b></summary>${L.map((x, j) => `<p class="su" style="margin:6px 0 0 8px">${E(x.title)}${sc(x) != null ? ' · ' + fm(sc(x)) : ''}${r[j] ? ` <span class="tag ${r[j]}" style="font-size:11px;padding:1px 9px">${RL[r[j]]}</span>` : ''}</p>`).join('')}</details>`).join('') || '<p class="em">Todavía no hay datos.</p>'}`;

const TT = L => {
  if (!L.length) return '';
  let g = {};
  L.forEach(x => { let k = sc(x); g[k] = (g[k] || 0) + 1; });
  return `<h3>Mejor valoradas</h3>${L.map((x, i) => `<div class="ro rt" data-id="${x.id}" data-s="${sc(x)}"${g[sc(x)] > 1 ? ' data-t="1"' : ''}><span>${i + 1}. ${E(x.title)}</span><b>${fm(sc(x))}</b></div>`).join('')}`;
};

function ST() {
  let V = D.filter(x => x.st != 'p' && sc(x) != null);
  let top = [...V].sort((a, b) => sc(b) - sc(a) || (a.ro ?? 1e9) - (b.ro ?? 1e9)).slice(0, 10);
  return `<h1>Estadísticas</h1><div class="kp" style="grid-template-columns:repeat(3,1fr)"><div><b>${V.length}</b>valoradas</div><div><b>${D.filter(x => x.type == 's').length}</b>series</div><div><b>${D.filter(x => x.st == 'p').length}</b>pendientes</div></div><div class="kp">${TC('d', cnt('d')[0])}${TC('a', cnt('a')[0])}</div>` + TT(top);
}

const CP = () => `<h1>Copia de seguridad</h1><p class="su" style="margin-bottom:10px">Tus datos se guardan en este dispositivo. Haz copias de seguridad de vez en cuando.</p><p class="su">Genera la copia, guárdala (por ejemplo en Notas) y pégala aquí para restaurarla.</p><textarea id="bk" rows="8"></textarea><div class="row2"><button class="btn" onclick="ex()">Generar y copiar</button><button class="btn alt" onclick="im()">Importar y reemplazar</button></div><div class="row2" style="margin-top:8px"><button class="btn" onclick="dw()">Descargar archivo</button><button class="btn alt" onclick="$('#fi').click()">Cargar archivo</button><input id="fi" type="file" accept=".json,application/json" hidden onchange="lf(this)"></div><h3>Versión</h3><p class="su">Kino ${VER}</p><button class="btn alt" onclick="upd()">Buscar actualización</button><p class="su" style="font-size:12px;margin-top:6px">Borra la copia guardada de la app y la vuelve a descargar. No toca tus datos.</p><h3>Instalar en el iPhone</h3><p class="su">En Safari: Compartir → Añadir a pantalla de inicio.</p>`;

const home = () => {
  tab = 'l'; f = 'all'; gf = ''; yf = ''; yd = null; yo = false; q = '';
  $('#s').value = '';
  R();
  scrollTo({ top: 0, behavior: 'smooth' });
};

/* ---------- 8. Copia de seguridad ---------- */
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

function restore(text, okMsg, badMsg) {
  try {
    let a = JSON.parse(text);
    if (!Array.isArray(a)) throw 0;
    D = a;
    save();
    tab = 'l';
    R();
    toast(okMsg);
  } catch (e) {
    toast(badMsg);
  }
}
const im = () => restore($('#bk').value, 'Copia importada', 'Los datos no son válidos');

function lf(i) {
  let file = i.files[0];
  if (!file) return;
  let r = new FileReader();
  r.onload = () => restore(r.result, 'Copia importada', 'El archivo no es válido');
  r.readAsText(file);
  i.value = '';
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

async function upd() {
  toast('Actualizando…');
  try {
    if ('serviceWorker' in navigator) for (let r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    if (window.caches) for (let k of await caches.keys()) await caches.delete(k);
  } catch (e) {}
  location.reload();
}

/* ---------- 9. TMDB y tráilers (solo vídeos de Apple: sin anuncios) ---------- */
let tmdbTimer = null, trWantMute = isTouchMobile, prewarmId = 0, vidClearing = false;

const getTmdbToken = () =>
  (typeof TMDB_TOKEN !== 'undefined' && TMDB_TOKEN) || localStorage.getItem('kino_tmdb_token') || '';

const tmdb = (path, tk) => fetch(`https://api.themoviedb.org/3/${path}`, { headers: { Authorization: `Bearer ${tk}` } });

function prioritizeGenres(list) {
  let seen = new Set();
  let unique = list.map(g => g.toLowerCase() === 'música' ? 'Musical' : g).filter(g => {
    let k = g.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const isMain = g => MAIN_GENRES.some(m => m.toLowerCase() === g.toLowerCase());
  let arr = [...unique.filter(isMain), ...unique.filter(g => !isMain(g))];
  const promote = t => {
    let i = arr.findIndex(g => g.toLowerCase() === t);
    if (i > 0) arr.unshift(arr.splice(i, 1)[0]);
  };
  const has = t => arr.some(g => g.toLowerCase() === t);
  if (has('terror') && has('comedia')) promote('comedia');
  if (has('anime')) promote('anime');
  if (has('animación')) promote('animación');
  if (has('documental')) promote('documental');
  return arr;
}

function itunesJsonp(url) {
  return new Promise(resolve => {
    let cb = '_itcb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    let sc = document.createElement('script'), done = false, timer;
    const finish = data => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      delete window[cb];
      sc.remove();
      resolve(data);
    };
    timer = setTimeout(() => finish(null), 4500);
    window[cb] = finish;
    sc.onerror = () => finish(null);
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
  const regionBonus = c => c === 'es' ? 8 : (c === 'us' || c === 'gb') ? 5 : (c === 'au' || c === 'nz' || c === 'ca' || c === 'ie') ? 4 : 2;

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
      if (fullTargets.includes(cand)) titleScore = Math.max(titleScore, 60);
      else if (baseTargets.includes(cand)) titleScore = Math.max(titleScore, 48);
      else if (cand.length >= 5 && baseTargets.some(t => t.length >= 5 && (cand.includes(t) || t.includes(cand)))) titleScore = Math.max(titleScore, 26);
    }
    if (!titleScore) return -1;

    let yearScore = 0;
    if (!isNaN(targetYear) && !isNaN(rYear)) {
      let diff = Math.abs(rYear - targetYear);
      if (type === 's') {
        if (rYear < targetYear - 1 || rYear > targetYear + 12) return -1;
        yearScore = diff === 0 ? 42 : diff === 1 ? 30 : 16;
      } else {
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

  let enTerm = cleanOrig || cleanEs;
  let primary = [];
  if (cleanEs) primary.push({ country: 'es', term: cleanEs });
  if (enTerm) primary.push({ country: 'us', term: enTerm }, { country: 'gb', term: enTerm });

  let hits = [];
  const evalPairs = async pairs => {
    let res = await Promise.all(pairs.map(p => itunesJsonp(buildUrl(p.term, p.country)).then(data => ({ data, country: p.country }))));
    for (let { data, country } of res) {
      for (let r of (data && Array.isArray(data.results) ? data.results : [])) {
        let s = scoreItem(r, country);
        if (s >= 65) hits.push({ url: String(r.previewUrl).replace(/^http:\/\//i, 'https://'), score: s });
      }
    }
  };

  await evalPairs(primary);
  if (!hits.some(h => h.score >= 85) && enTerm) {
    await evalPairs(['au', 'nz', 'ca', 'ie'].map(country => ({ country, term: enTerm })));
  }

  hits.sort((a, b) => b.score - a.score);
  let seen = new Set(), urls = [];
  for (let h of hits) {
    let key = h.url.split('?')[0].split('/').pop() || h.url;
    if (!seen.has(key)) { seen.add(key); urls.push(h.url); }
  }
  return urls.slice(0, 4);
}

// --- Reproductor: un único <video> que se reutiliza entre fichas ---
function ensureTrailerHost() {
  let dock = $('#tr-dock');
  if (!dock) {
    dock = document.createElement('div');
    dock.id = 'tr-dock';
    dock.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dock);
  }
  let host = $('#trw-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'trw-host';
    host.className = 'trw';
    host.onclick = () => trTap();
    host.innerHTML = `<video id="tr-vid" loop playsinline webkit-playsinline preload="auto"></video><button type="button" id="tr-cyc" class="trc" onclick="event.stopPropagation();trCycle()" aria-label="Cambiar tráiler" title="Cambiar tráiler">${SVG_CYCLE}</button><button type="button" id="tr-mut" class="trm" data-m="${trWantMute ? '1' : '0'}" onclick="event.stopPropagation();trMute()" aria-label="Activar o silenciar sonido">${trWantMute ? SVG_MUTE : SVG_UNMUTE}</button>`;
    dock.appendChild(host);
    let vid = $('#tr-vid');
    vid.onloadeddata = () => startTrailerPlayback();
    vid.onvolumechange = () => syncTrBtn();
    vid.onerror = () => trVidErr();
  }
  return host;
}

function parkTrailerHost(clear = true) {
  let dock = $('#tr-dock'), host = $('#trw-host'), vid = $('#tr-vid');
  if (dock && host && host.parentNode !== dock) dock.appendChild(host);
  if (!vid) return;
  vidClearing = true;
  try {
    vid.pause();
    if (clear) {
      vid.removeAttribute('src');
      vid.load();
    }
  } catch (e) {}
  setTimeout(() => { vidClearing = false; }, 0);
}

const hasMp4 = x => !!((Array.isArray(x.mp4Trailers) && x.mp4Trailers.length) || x.mp4Trailer);

function getTrailerCandidates(x) {
  let list = Array.isArray(x.mp4Trailers) && x.mp4Trailers.length ? x.mp4Trailers : (x.mp4Trailer ? [x.mp4Trailer] : []);
  let bad = x._badMp4 || [];
  return list.filter(u => u && !bad.includes(u)).map(url => ({ url }));
}

function updateMuteUi(muted) {
  let btn = $('#tr-mut');
  if (!btn) return;
  btn.dataset.m = muted ? '1' : '0';
  btn.innerHTML = muted ? SVG_MUTE : SVG_UNMUTE;
}

function syncTrBtn() {
  let vid = $('#tr-vid');
  if (vid) updateMuteUi(vid.muted);
}

function startTrailerPlayback() {
  let vid = $('#tr-vid');
  if (!vid || !vid.getAttribute('src')) return;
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
  let first = (Array.isArray(item.mp4Trailers) && item.mp4Trailers[0]) || item.mp4Trailer;
  if (first) {
    let lk = $('#tr-pre');
    if (!lk) {
      lk = document.createElement('link');
      lk.id = 'tr-pre';
      lk.rel = 'preload';
      lk.as = 'video';
      document.head.appendChild(lk);
    }
    if (lk.href !== first) lk.href = first;
    let vid = $('#tr-vid');
    if (!ed && vid && vid.getAttribute('src') !== first) {
      vidClearing = true;
      vid.defaultMuted = true;
      vid.muted = true;
      vid.src = first;
      vid.load();
      setTimeout(() => { vidClearing = false; }, 0);
    }
  } else if (item.title && item._trv !== TR_VER) {
    tmdbAutoTrailer(item, true);
  }
}

function trVidErr() {
  if (vidClearing || !ed) return;
  let vid = $('#tr-vid');
  let bad = vid?.getAttribute('src') || ed.mp4Trailer;
  if (bad) ed._badMp4 = [...new Set([...(ed._badMp4 || []), bad])];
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

function trTap() {
  let vid = $('#tr-vid');
  if (!vid) return;
  if (vid.muted) {
    trWantMute = false;
    vid.defaultMuted = false;
    vid.muted = false;
    vid.volume = 1;
    syncTrBtn();
  }
  vid.play().catch(() => {});
}

function trMute() {
  let vid = $('#tr-vid');
  if (!vid) return;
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
  if (host.parentNode !== cvr) cvr.insertBefore(host, $('#fl') || null);

  let cur = cands[Math.max(0, Math.min(item._trIdx || 0, cands.length - 1))];
  let cyc = $('#tr-cyc');
  if (cyc) cyc.style.display = cands.length > 1 ? 'flex' : 'none';
  updateMuteUi(trWantMute);

  let vid = $('#tr-vid');
  if (!vid) return;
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

// --- Búsqueda de tráilers: una sola consulta por película aunque la pidan varios sitios a la vez ---
const lookups = new Map();

function findMedia(item) {
  let key = item.id + '|' + item.title + '|' + item.year;
  if (!lookups.has(key)) lookups.set(key, doFindMedia(item).finally(() => lookups.delete(key)));
  return lookups.get(key);
}

async function doFindMedia(item) {
  let year = item.year || '', origTitle = '', tk = getTmdbToken();
  if (tk) {
    let mediaType = item.type === 's' ? 'tv' : 'movie';
    let clean = item.title.includes(':') ? item.title.split(':')[0].trim() : item.title;
    let hit = null;
    for (let sq of [...new Set([item.title, clean].filter(Boolean))]) {
      try {
        let yr = item.year ? `&${mediaType === 'movie' ? 'primary_release_year' : 'first_air_date_year'}=${encodeURIComponent(item.year)}` : '';
        let res = await tmdb(`search/${mediaType}?query=${encodeURIComponent(sq)}&language=es-ES${yr}`, tk);
        if (!res.ok) continue;
        let results = (await res.json()).results || [];
        hit = item.year
          ? results.find(r => {
              let ry = parseInt((r.release_date || r.first_air_date || '').slice(0, 4), 10);
              return !isNaN(ry) && Math.abs(ry - parseInt(item.year, 10)) <= 1;
            }) || results[0]
          : results[0];
        if (hit) break;
      } catch (e) {}
    }
    if (hit) {
      origTitle = hit.original_title || hit.original_name || '';
      if (!year) year = (hit.release_date || hit.first_air_date || '').slice(0, 4);
    }
  }
  return { origTitle, year, mp4s: await fetchAppleTrailers(item.title, year, item.type, origTitle) };
}

async function tmdbAutoTrailer(item, silent = false) {
  if (!item || !item.title) return;
  let orig = D.find(x => x.id == item.id), hadMp4 = hasMp4(item);
  let r = await findMedia(item);
  if (!item.year && r.year) item.year = r.year;
  item.mp4Trailers = r.mp4s;
  item.mp4Trailer = r.mp4s[0] || '';
  item._trv = TR_VER;
  item._trIdx = 0;
  if (orig) {
    orig.mp4Trailers = item.mp4Trailers;
    orig.mp4Trailer = item.mp4Trailer;
    orig._trv = TR_VER;
    orig._trIdx = 0;
    save();
  }
  if (!silent && ed && ed.id == item.id) {
    ed.mp4Trailers = item.mp4Trailers;
    ed.mp4Trailer = item.mp4Trailer;
    ed._trv = TR_VER;
    ed._trIdx = 0;
    if (!hadMp4 && item.mp4Trailer) mountTrailerSlot(ed);
  }
}

// Busca tráilers de las películas que aún no tienen, con calma y solo con la app visible
async function preloadTrailers() {
  let missing = D.filter(x => x.title && x.type !== 's' && x._trv !== TR_VER);
  for (let item of missing) {
    while (ed || document.hidden) await sleep(1200);
    if (item._trv !== TR_VER) {
      await tmdbAutoTrailer(item, true);
      await sleep(4200);
    }
  }
}

// --- Buscador TMDB al escribir el título ---
function tmdbSearch(val) {
  clearTimeout(tmdbTimer);
  let dd = $('#tmdb-dd');
  if (!dd) return;
  let txt = val.trim();
  if (txt.length < 2) {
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
      let res = await tmdb(`search/multi?query=${encodeURIComponent(txt)}&language=es-ES`, tk);
      if (!res.ok) throw 0;
      let items = ((await res.json()).results || []).filter(x => x.media_type === 'movie' || x.media_type === 'tv').slice(0, 8);
      if (!items.length) {
        dd.style.display = 'none';
        dd.innerHTML = '';
        return;
      }
      dd.innerHTML = items.map(it => {
        let yr = (it.release_date || it.first_air_date || '').slice(0, 4);
        let img = it.poster_path ? `<img src="https://image.tmdb.org/t/p/w92${it.poster_path}" alt="">` : '<div class="tmdb-ph"></div>';
        return `<div class="tmdb-it" onclick="tmdbPick(${it.id},'${it.media_type}')">${img}<div class="tmdb-tx"><b>${E(it.title || it.name || '')}</b><small>${it.media_type === 'tv' ? 'Serie' : 'Película'}${yr ? ' · ' + yr : ''}</small></div></div>`;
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
    let res = await tmdb(`${mediaType}/${tmdbId}?language=es-ES&append_to_response=credits,images&include_image_language=es,en,null`, tk);
    if (!res.ok) throw 0;
    let d = await res.json();

    ed.st = $('#fs')?.value || ed.st;
    ed.rev = $('#fr')?.value || ed.rev;
    ed.type = mediaType === 'tv' ? 's' : 'm';
    ed.title = d.title || d.name || '';
    let origTitle = d.original_title || d.original_name || '';
    ed.year = (d.release_date || d.first_air_date || '').slice(0, 4);

    ed.gr = prioritizeGenres((d.genres || []).map(g => g.name)).map(n => ({ n, r: '' }));
    ed.genre = ed.gr.map(g => g.n).join(', ');

    let dirs = mediaType === 'movie'
      ? (d.credits?.crew || []).filter(p => p.job === 'Director').map(p => p.name)
      : (d.created_by || []).map(p => p.name);
    ed.dr = [...new Set(dirs)].map(n => ({ n, r: '' }));
    ed.ca = (d.credits?.cast || []).slice(0, 8).map(a => ({ n: a.name, r: '' }));

    let posters = (d.images?.posters || []).slice(0, 18).map(p => `https://image.tmdb.org/t/p/w500${p.file_path}`);
    if (!posters.length && d.poster_path) posters = [`https://image.tmdb.org/t/p/w500${d.poster_path}`];
    ed.tmdbPosters = posters;
    if (posters.length) ed.cover = posters[0];

    ed.trailers = [];
    ed.trailer = '';
    ed.mp4Trailers = await fetchAppleTrailers(ed.title, ed.year, ed.type, origTitle);
    ed.mp4Trailer = ed.mp4Trailers[0] || '';
    ed._trv = TR_VER;
    ed._trIdx = 0;
    delete ed._badMp4;
    trWantMute = isTouchMobile;

    if (ed.type === 's') {
      let valid = (d.seasons || []).filter(s => s.season_number > 0 && s.episode_count > 0);
      ed.seasons = valid.length
        ? valid.map(s => ({ m: null, eps: Array.from({ length: s.episode_count }, () => ({ s: null })) }))
        : [{ m: null, eps: [] }];
    }
    E2();
    toast('Datos cargados');
  } catch (e) {
    toast('No se pudo cargar la ficha');
  }
}

function tmdbSetPoster(url) {
  ed.cover = url;
  pvr();
  document.querySelectorAll('.tmdb-ps img').forEach(img => img.classList.toggle('on', img.src === url));
}

/* ---------- 10. Editor ---------- */
function op(id) {
  trWantMute = isTouchMobile;
  ed = id
    ? JSON.parse(JSON.stringify(D.find(x => x.id == id)))
    : { id: 0, type: 'm', title: '', dir: '', year: '', genre: '', cast: '', rev: '', score: null, m: null, seasons: [], cover: '', trailer: '', trailers: [], mp4Trailer: '', mp4Trailers: [], st: tab == 'p' ? 'p' : 'v', t: Date.now() };
  let refresh = !!(id && ed.title && ed._trv !== TR_VER);
  E2();
  if (refresh) tmdbAutoTrailer(ed, false);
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
  parkTrailerHost(false);
  if (!ed.ca) ed.ca = AC(ed).map(a => ({ ...a }));
  if (!ed.dr) ed.dr = (ed.dir || '').split('/').map(s => s.trim()).filter(Boolean).map(n => ({ n, r: '' }));
  if (!ed.gr) ed.gr = (ed.genre || '').split(',').map(s => s.trim()).filter(Boolean).map(n => ({ n, r: '' }));
  let x = ed, s = x.type == 's';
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
      c.width = w;
      c.height = Math.round(i.height * w / i.width);
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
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

function sv() {
  rd();
  if (!ed.title.trim()) return toast('Falta el título');
  ['ca', 'dr', 'gr', 'tmdbPosters', '_badYt', '_badMp4'].forEach(k => delete ed[k]);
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
  cl();
  R();
}

/* ---------- 11. Burbujas de directores, géneros y actores ---------- */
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

// Menú de géneros
let gmCatState = null, gmAnchor = null;
function gmClose() {
  let g = $('#gm');
  if (g) g.remove();
  gmCatState = null;
  gmAnchor = null;
}
function gmPlace() {
  let d = $('#gm');
  if (!d || !gmAnchor) return;
  let r = gmAnchor.getBoundingClientRect();
  let w = Math.min(Math.max(r.width, 250), Math.min(620, innerWidth - 16));
  d.style.width = w + 'px';
  d.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
  let h = d.offsetHeight, top = r.bottom + 6;
  if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
  d.style.top = top + 'px';
}
function gmRender() {
  let d = $('#gm');
  if (!d || !ed) return;
  if (!gmCatState) {
    d.innerHTML = `<div class="gm-lb">Añadir género</div>
      <div class="gm-cats">
        <button type="button" class="gm-cat" onclick="gmCat('main')"><span>Géneros principales</span><small>${MAIN_GENRES.length} ›</small></button>
        <button type="button" class="gm-cat" onclick="gmCat('sub')"><span>Subgéneros</span><small>${SUB_GENRES.length} ›</small></button>
      </div>`;
  } else {
    let list = gmCatState === 'main' ? MAIN_GENRES : SUB_GENRES;
    d.innerHTML = `<div class="gm-hd">
        <button type="button" class="gm-bk" onclick="gmCat(null)">← Categorías</button>
        <span class="gm-lb" style="padding:0">${gmCatState === 'main' ? 'Géneros principales' : 'Subgéneros'}</span>
      </div>
      <div class="gm-ls">${list.map(g => `<button type="button" class="gm-it${ed.gr.some(a => a.n.toLowerCase() === g.toLowerCase()) ? ' on' : ''}" onclick="gmPick('${E(g)}')">${E(g)}</button>`).join('')}</div>`;
  }
  gmPlace();
}
function gmOpen(e) {
  if (e) e.stopPropagation();
  if (!ed) return;
  if ($('#gm')) return gmClose();
  tmClose();
  gmCatState = null;
  gmAnchor = $('.gtb');
  let d = document.createElement('div');
  d.id = 'gm';
  d.className = 'gm';
  document.body.appendChild(d);
  gmRender();
}
const gmCat = cat => { gmCatState = cat; gmRender(); };
function gmPick(v) {
  if (!v || !ed) return;
  let idx = ed.gr.findIndex(a => a.n.toLowerCase() === v.toLowerCase());
  if (idx >= 0) ed.gr.splice(idx, 1);
  else ed.gr.push({ n: v, r: '' });
  tg('g');
  gmClose();
}

// Menú de roles de un actor
function tmClose() {
  let t = $('#tm');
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
  let w = d.offsetWidth, h = d.offsetHeight, top = r.bottom + 6;
  if (top + h > innerHeight - 8) top = Math.max(8, r.top - h - 6);
  d.style.left = Math.min(Math.max(8, r.left), innerWidth - w - 8) + 'px';
  d.style.top = top + 'px';
};

// Arrastrar burbujas para reordenar y tocar para abrir menús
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
    let t = $('#tm');
    tmPrev = t ? +t.dataset.i : -1;
    if (t && !e.target.closest('#tm')) t.remove();
    let g = $('#gm');
    if (g && !e.target.closest('#gm') && !e.target.closest('.gtb')) gmClose();
    let dd = $('#tmdb-dd');
    if (dd && !e.target.closest('.tmdb-w')) dd.style.display = 'none';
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

/* ---------- 12. Mejor valoradas: orden manual entre empates ---------- */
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
    let len = st.G.length;
    let dy = Math.max(-st.i * st.h, Math.min((len - 1 - st.i) * st.h, e.clientY - st.y));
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
    ids.splice(s.j, 0, ids.splice(s.i, 1)[0]);
    ids.forEach((id, k) => {
      let x = D.find(a => a.id == id);
      if (x) x.ro = k;
    });
    save();
    R();
  };

  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  v.addEventListener('touchmove', e => { if (st && st.on) e.preventDefault(); }, { passive: false });
  v.addEventListener('contextmenu', e => { if (e.target.closest('.rt')) e.preventDefault(); });
})();

/* ---------- 13. Arranque ---------- */
document.addEventListener('click', () => {
  if (yo) {
    yo = false;
    RYS();
  }
});

(async () => {
  chrome();
  let migrate = false;
  try {
    let r = await loadData();
    D = r.list;
    migrate = r.migrate;
  } catch (e) {}
  R();
  if (migrate) {
    await save();
    try { localStorage.removeItem(K); } catch (e) {}
  }
  idle(preloadTrailers);
  try {
    if (localStorage.getItem('kino_ver') !== VER) {
      localStorage.setItem('kino_ver', VER);
      toast('Kino actualizada · ' + VER);
    }
  } catch (e) {}
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
