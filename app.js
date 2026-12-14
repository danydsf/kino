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
    ['l', '🎞️', 'Vistas'],
    ['p', '🍿', 'Pendientes'],
    ['t', '📊', 'Stats'],
    ['c', '💾', 'Copia']
  ].map(([k, i, t]) => `<button class="${tab == k || (k == 't' && tab == 'h') ? 'on' : ''}" onclick="tab='${k}';yo=false;R()"><span>${i}</span>${t}</button>`).join('');

  $('#ch').innerHTML = [
    ['all', 'Todo'],
    ['m', 'Películas'],
    ['s', 'Series']
  ].map(([k, t]) => `<button class="chip${f == k ? ' on' : ''}" onclick="f='${k}';R()">${t}</button>`).join('');

  let G = [...new Set(D.flatMap(x => (x.genre || '').split(',').map(s => s.trim()).filter(Boolean)))].sort((a, b) => a.localeCompare(b, 'es'));
  if (!G.includes(gf)) gf = '';
  $('#gs').innerHTML = '<option value="">Géneros</option>' + G.map(k => `<option${k == gf ? ' selected' : ''}>${E(k)}</option>`).join('');

  RYS();

  $('#v').innerHTML = (tab == 'l' || tab == 'p' || tab == 'c' ? BN() : '') + (tab == 't' ? ST() : tab == 'h' ? HS() : tab == 'c' ? CP() : LS());
}

function LS() {
  let L = D.filter(x =>
    (tab == 'p') == (x.st == 'p') &&
    (f == 'all' || x.type == f) &&
    (!gf || (x.genre || '').split(',').map(s => s.trim()).includes(gf)) &&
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
    ? `<p class="su" style="margin-bottom:10px">${L.length} títulos</p><div class="g">${L.map(x => `<div class="cd" onclick="op(${x.id})"><div class="cv">${cov(x)}${sc(x) != null ? `<b class="bd">${fm(sc(x))}</b>` : ''}${x.type == 's' ? '<i class="tg">Serie</i>' : ''}</div><p class="ti">${E(x.title)}</p><p class="su">${E([x.dir, x.year].filter(Boolean).join(' · '))}</p></div>`).join('')}</div>`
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

// ===== Integración TMDB =====
let tmdbTimer = null;

const getTmdbToken = () =>
  (typeof TMDB_TOKEN !== 'undefined' && TMDB_TOKEN) ||
  localStorage.getItem('kino_tmdb_token') ||
  '';

function ITMDB() {
  if ($('#tmdbst')) return;
  let st = document.createElement('style');
  st.id = 'tmdbst';
  st.textContent = `
    .tmdb-w{position:relative;margin-top:12px}
    .tmdb-in{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--l);background:var(--c);color:var(--t);font:inherit;font-size:14px}
    .tmdb-dd{position:absolute;left:0;right:0;top:calc(100% + 6px);background:var(--c);border:1px solid var(--l);border-radius:14px;box-shadow:0 12px 28px #0006;max-height:290px;overflow-y:auto;z-index:60;display:none}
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
    if (!tk) return toast('Falta el token de TMDB');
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
        dd.innerHTML = '<div style="padding:12px;font-size:13px;color:var(--m)">Sin resultados</div>';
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
      dd.innerHTML = '<div style="padding:12px;font-size:13px;color:var(--m)">Error al conectar con TMDB</div>';
    }
  }, 350);
}

async function tmdbPick(tmdbId, mediaType) {
  let tk = getTmdbToken();
  if (!tk) return toast('Falta el token de TMDB');
  let dd = $('#tmdb-dd');
  if (dd) dd.style.display = 'none';
  toast('Cargando ficha…');

  try {
    let res = await fetch(`https://api.themoviedb.org/3/${mediaType}/${tmdbId}?language=es-ES&append_to_response=credits,images&include_image_language=es,en,null`, {
      headers: { Authorization: `Bearer ${tk}` }
    });
    if (!res.ok) throw 0;
    let f = await res.json();

    ed.st = $('#fs')?.value || ed.st;
    ed.rev = $('#fr')?.value || ed.rev;
    ed.type = mediaType === 'tv' ? 's' : 'm';
    ed.title = f.title || f.name || '';
    ed.year = (f.release_date || f.first_air_date || '').slice(0, 4);
    ed.genre = (f.genres || []).map(g => g.name).join(', ');

    let dirs = mediaType === 'movie'
      ? (f.credits?.crew || []).filter(p => p.job === 'Director').map(p => p.name)
      : (f.created_by || []).map(p => p.name);
    ed.dr = [...new Set(dirs)].map(n => ({ n, r: '' }));

    ed.ca = (f.credits?.cast || []).slice(0, 8).map(a => ({ n: a.name, r: '' }));

    let posters = (f.images?.posters || []).slice(0, 18).map(p => `https://image.tmdb.org/t/p/w500${p.file_path}`);
    if (!posters.length && f.poster_path) posters = [`https://image.tmdb.org/t/p/w500${f.poster_path}`];
    ed.tmdbPosters = posters;
    if (posters.length) ed.cover = posters[0];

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

function tmdbSetPoster(url) {
  ed.cover = url;
  pvr();
  document.querySelectorAll('.tmdb-ps img').forEach(img => {
    img.classList.toggle('on', img.src === url);
  });
}
// ===== Fin integración TMDB =====

function op(id) {
  ed = id
    ? JSON.parse(JSON.stringify(D.find(x => x.id == id)))
    : { id: 0, type: 'm', title: '', dir: '', year: '', genre: '', cast: '', rev: '', score: null, m: null, seasons: [], cover: '', st: tab == 'p' ? 'p' : 'v', t: Date.now() };
  E2();
}

function rd() {
  tec();
  let g = i => $('#' + i)?.value;
  ed.title = g('ft');
  ed.year = g('fy');
  ed.genre = g('fg');
  ab('a');
  ab('d');
  ed.act = ed.ca;
  ed.cast = ed.ca.map(a => a.n).join(', ');
  ed.dir = ed.dr.map(a => a.n).join(' / ');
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
  if (!ed.ca) ed.ca = AC(ed).map(a => ({ ...a }));
  if (!ed.dr) ed.dr = (ed.dir || '').split('/').map(s => s.trim()).filter(Boolean).map(n => ({ n, r: '' }));
  let x = ed;
  let s = x.type == 's';
  let I = (i, l, v, e = '') => `<label>${l}<input id="${i}" value="${E(v)}" ${e}></label>`;
  let postersHtml = (x.tmdbPosters && x.tmdbPosters.length > 1)
    ? `<div class="tmdb-ps">${x.tmdbPosters.map(u => `<img src="${u}" class="${x.cover === u ? 'on' : ''}" onclick="tmdbSetPoster('${u}')" alt="">`).join('')}</div>`
    : '';

  $('#m').innerHTML = `<div class="sh"><div class="hd" style="justify-content:flex-end"><button class="x" onclick="cl()">✕</button></div>
<div class="tmdb-w"><input id="tmdb-q" class="tmdb-in" type="search" placeholder="🔎 Autocompletar desde TMDB…" oninput="tmdbSearch(this.value)" autocomplete="off"><div id="tmdb-dd" class="tmdb-dd"></div></div>
${x.id ? '' : `<div class="row2" style="margin-top:1
