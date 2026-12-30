// Amigos, privacidad, perfiles y Novedades.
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
  const {rows:L}=selectShelfRows(list.items,list,false);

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

document.currentScript.dataset.ready='1';
