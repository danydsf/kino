const $ = s => document.querySelector(s);
const E = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = 'cine1';
const VER = 'v16 · tmdb';

let D = [], tab = 'l', f = 'all', sort = 'new', q = '', ed = null, gf = '', yf = '', yd = null, yo = false, hk = 'd', dbc = null, sy = 'off', tge = null;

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


/* Estilos de las burbujas (actores y directores). Van aquí dentro para que funcionen
   aunque styles.css no se haya actualizado. */
function ISTY() {
  if ($('#tgst')) return;
  let st = document.createElement('style');
  st.id = 'tgst';
  st.textContent = `
    .tb .tag[data-k]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;cursor:pointer}
    .tag.tph{background:transparent;border:2px dashed var(--m);box-sizing:border-box;padding:0}
    .tag.dragc{position:fixed;margin:0;z-index:40;pointer-events:none;transform:scale(1.08);box-shadow:0 8px 22px #0006}
    .tag.ed{padding:0 6px}
    .sh .tb .tag input.te{font:inherit;color:inherit;background:transparent;border:0;outline:0;padding:5px 6px;margin:0;min-width:0;width:auto;flex:none;border-radius:99px}
    .tm{position:fixed;z-index:50;min-width:190px;background:var(--c);border:1px solid var(--l);border-radius:12px;box-shadow:0 8px 24px #0005;overflow:hidden}
    .tm button{display:flex;justify-content:space-between;align-items:center;width:100%;padding:12px 14px;border:0;background:none;color:var(--t);font:inherit;font-size:14px;text-align:left}
    .tm button+button{border-top:1px solid var(--l)}
  `;
  document.head.appendChild(st);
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
      #gs{-webkit-appearance:none;appearance:none;border-radius:12px;-webkit-border-radius:12px;padding:0 30px 0 12px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23888' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}      .yb{border:1px solid var(--l);border-radius:12px;background:var(--c);color:var(--t);font:inherit;display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer;text-align:left;padding:0 12px}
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

function R
