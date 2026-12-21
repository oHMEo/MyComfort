/* Dispositions locales : uniquement codes de transactions et géométrie.
 * Aucun appel de transaction, aucune valeur de champ, aucun titre métier.
 * Une application par fenêtre ; jamais de verrouillage de sa position. */
(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  const KEY = 'windowDispositions';
  const LIMIT = 12;
  const WINDOW = '#transactionsSpace .window';
  const CODE = /^[A-Z][A-Z0-9_]{1,29}$/;
  const PROPS = ['left', 'top', 'width', 'height'];
  const SAFE_SIZE = /^(?:-?\d+(?:\.\d+)?(?:px|%)|(?:calc|clamp|min|max)\((?:(?:calc|clamp|min|max)|[\d\s.+%px*/(),-])+\))$/;
  let profiles = [];
  let ready = false;
  let preferencesReady = false, layoutsReady = false, loadError = false;
  let enabled = true;
  let active = null;
  let applied = new WeakSet();
  let attempts = new WeakMap();
  let timer = null;
  let inventoryTimer = null;
  let dialogState = null;
  let observedSpace = null;
  let writing = Promise.resolve();
  let saving = false;
  let generation = 0;
  let notice = '';
  const subscribers = new Set();
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const round = n => Math.round(n * 10000) / 10000;
  const scope = () => `${location.hostname}|${new URL(location.href).searchParams.get('MEN_SPHERE') || '?'}`;
  const validNumber = n => typeof n === 'number' && Number.isFinite(n);
  const transactions = w => [...w.querySelectorAll('.Transaction[data-mnemo]')].filter(t => t.closest('.window') === w);
  const codeOf = w => transactions(w)[0]?.dataset.mnemo || '';
  function visible(w) {
    return w.isConnected && w.getClientRects().length && getComputedStyle(w).visibility !== 'hidden' &&
      !w.matches('.window--popuped,.WindowSpace--home-window');
  }
  function placeable(w) {
    return visible(w) && w.matches('.window--movable') && !w.matches('.window--full,.window--reduced');
  }
  function fullButton(w) {
    const button = w.querySelector(':scope > .window__header [data-window-action="full"]');
    return button && !button.disabled && button.getAttribute('aria-disabled') !== 'true' ? button : null;
  }
  async function normalizeWindow(w) {
    if (!visible(w) || !enabled) return false;
    if (!w.matches('.window--full')) return placeable(w);
    const button = fullButton(w);
    if (!button) return false;
    // Uniquement la commande native d'affichage, jamais suppression manuelle
    // d'une classe de maximisation ni déclenchement d'un bouton métier.
    return new Promise(resolve => {
      let settled = false;
      const finish = ok => { if (settled) return; settled = true; clearTimeout(timeout); observer.disconnect(); resolve(ok); };
      const check = () => { if (!w.isConnected || !enabled) finish(false); else if (placeable(w)) requestAnimationFrame(() => requestAnimationFrame(() => finish(placeable(w)))); };
      const observer = new MutationObserver(check);
      observer.observe(w, { attributes: true, attributeFilter: ['class', 'style'] });
      const timeout = setTimeout(() => finish(false), 1800);
      try { button.dispatchEvent(new Event('tap', { bubbles: true, cancelable: true })); check(); }
      catch (_) { finish(false); }
    });
  }
  function windows() {
    return [...document.querySelectorAll(WINDOW)].filter(w => visible(w) && CODE.test(codeOf(w)));
  }
  function area(w) {
    const parent = w.offsetParent;
    if (!parent || parent === document.body || parent === document.documentElement) return null;
    const rect = parent.getBoundingClientRect();
    const width = Math.min(parent.clientWidth, innerWidth - rect.left);
    const height = Math.min(parent.clientHeight, innerHeight - rect.top);
    return width >= 160 && height >= 120 ? { parent, rect, width, height } : null;
  }
  // Ne lit que quatre propriétés CSS autorisées. Les pixels importants de partage
  // sont proportionnels ; les marges/poignées de 0 à 40 px restent inchangées.
  function geometry(el) {
    const parent = el.parentElement;
    const result = {};
    for (const prop of PROPS) {
      let value = el.style.getPropertyValue(prop).trim();
      if (!SAFE_SIZE.test(value) || value.length > 160) continue;
      const length = /left|width/.test(prop) ? parent.clientWidth : parent.clientHeight;
      if (length > 40) value = value.replace(/(-?\d+(?:\.\d+)?)px/g, (match, n) => Math.abs(+n) > 40 ? `${round(+n / length * 100)}%` : match);
      result[prop] = value;
    }
    return result;
  }
  // Adresses sémantiques et structure exacte, jamais data-qlc-id, index de ligne,
  // contenu de formulaire ou nom de document. Une structure différente est ignorée.
  function parts(w) {
    const items = [];
    [...w.querySelectorAll('.Container__section')].forEach((section, index) => {
      if (section.closest('.window') !== w) return;
      [...section.children].forEach((el, childIndex) => {
        const codes = [...el.querySelectorAll('.Transaction[data-mnemo]')].map(t => t.dataset.mnemo);
        const kind = el.matches('.constraint-horizontal') ? 'h' : el.matches('.constraint-vertical') ? 'v' : codes.length ? 'pane' : null;
        if (kind && codes.every(c => CODE.test(c))) items.push({ key: `section:${index}:${childIndex}:${kind}:${codes.join(',')}`, el });
      });
    });
    transactions(w).forEach(t => {
      [...t.querySelectorAll('.Resizing')].filter(r => r.closest('.Transaction') === t).forEach((r, index) => {
        const siblings = [...r.parentElement.children].filter(el => el.matches('.Resizing,.Records-grid,.QuickSearch'));
        siblings.forEach((el, i) => items.push({ key: `${t.dataset.mnemo}:split:${index}:${i}:${el.classList.contains('Resizing') ? 'form' : el.classList.contains('Records-grid') ? 'grid' : 'search'}`, el }));
      });
    });
    return items;
  }
  function topology(w) {
    return transactions(w).map(t => t.dataset.mnemo).join(',') + '|' + parts(w).map(p => p.key).join('|');
  }
  function capture(w) {
    if (!placeable(w)) return null;
    const a = area(w), r = w.getBoundingClientRect();
    if (!a || r.width < 160 || r.height < 100) return null;
    const codes = transactions(w).map(t => t.dataset.mnemo);
    if (!codes.every(c => CODE.test(c)) || new Set(codes).size !== codes.length) return null;
    const viewer = codeOf(w) === 'GTIDOC' && [...w.querySelectorAll('.PdfViewer')].some(p => p.getClientRects().length && getComputedStyle(p).visibility !== 'hidden');
    return {
      code: codeOf(w), topology: topology(w),
      box: { x: round((r.left - a.rect.left - a.parent.clientLeft + a.parent.scrollLeft) / a.width), y: round((r.top - a.rect.top - a.parent.clientTop + a.parent.scrollTop) / a.height), width: round(r.width), height: round(r.height), areaWidth: a.width, areaHeight: a.height },
      parts: parts(w).map(p => ({ key: p.key, css: geometry(p.el) })), viewer
    };
  }
  function normalize(value) {
    if (value?.version !== 1 || !Array.isArray(value.profiles)) return [];
    const ids = new Set();
    return value.profiles.slice(0, LIMIT).flatMap(p => {
      if (!p || typeof p.id !== 'string' || !/^[\w-]{1,80}$/.test(p.id) || ids.has(p.id) || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 60 || typeof p.scope !== 'string' || p.scope.length > 180 || !Array.isArray(p.entries) || !p.entries.length || p.entries.length > 20) return [];
      const codes = new Set();
      for (const entry of p.entries) {
        if (!entry || !CODE.test(entry.code) || codes.has(entry.code) || typeof entry.topology !== 'string' || entry.topology.length > 12000 || !entry.box || !['x', 'y', 'width', 'height', 'areaWidth', 'areaHeight'].every(k => validNumber(entry.box[k])) || entry.box.width < 160 || entry.box.height < 100 || entry.box.areaWidth < 160 || entry.box.areaHeight < 120 || Math.abs(entry.box.x) > 20 || Math.abs(entry.box.y) > 20 || entry.box.width > 40000 || entry.box.height > 40000 || !Array.isArray(entry.parts) || entry.parts.length > 160) return [];
        const partKeys = new Set();
        for (const part of entry.parts) {
          if (!part || typeof part.key !== 'string' || part.key.length > 500 || partKeys.has(part.key) || !part.css || Object.entries(part.css).some(([k, v]) => !PROPS.includes(k) || typeof v !== 'string' || v.length > 160 || !SAFE_SIZE.test(v))) return [];
          partKeys.add(part.key);
        }
        codes.add(entry.code);
      }
      ids.add(p.id);
      // Reconstruire une liste blanche : aucune propriété inattendue ne survit.
      return [{ id: p.id, name: p.name.trim(), scope: p.scope, entries: p.entries.map(e => ({ code: e.code, topology: e.topology, box: Object.fromEntries(['x', 'y', 'width', 'height', 'areaWidth', 'areaHeight'].map(k => [k, e.box[k]])), parts: e.parts.map(p => ({ key: p.key, css: { ...p.css } })), viewer: e.viewer === true && e.code === 'GTIDOC' })) }];
    });
  }
  function current() { return profiles.find(p => p.id === active && p.scope === scope()); }
  function summary() {
    const p = current();
    return loadError ? 'Dispositions indisponibles : accès au stockage local.' : !ready ? 'Chargement des dispositions…' : !enabled ? 'Confort est désactivé.' : p ? `Disposition active : ${p.name}. ${notice}` : 'Aucune disposition active dans cet onglet.';
  }
  function state() { return { ready, enabled, error: loadError, activeId: current()?.id || null, profiles: profiles.filter(p => p.scope === scope()).map(p => ({ id: p.id, name: p.name, codes: p.entries.map(e => e.code) })) }; }
  function notify() {
    subscribers.forEach(fn => fn(summary(), state()));
    if (dialogState) { dialogState.status.textContent = summary(); dialogState.updateSelection(); }
  }
  function scheduleInventory() {
    if (!dialogState || inventoryTimer !== null) return;
    inventoryTimer = setTimeout(() => {
      inventoryTimer = null;
      if (!saving) dialogState?.refreshWindows();
    }, 120);
  }
  function persist(next) {
    const validated = normalize({ version: 1, profiles: next });
    if (validated.length !== next.length) return Promise.reject(Error('Disposition invalide.'));
    saving = true;
    notify();
    writing = writing.catch(() => {}).then(() => api.storage.local.set({ [KEY]: { version: 1, profiles: validated } })).then(() => {
      profiles = validated;
    }).finally(() => { saving = false; notify(); scheduleInventory(); });
    return writing;
  }
  function stop() {
    active = null; generation++; applied = new WeakSet(); attempts = new WeakMap();
    clearTimeout(timer); timer = null; notice = ''; notify();
  }
  function activate(id) {
    stop();
    if (!ready || !enabled || !profiles.some(p => p.id === id && p.scope === scope())) return false;
    active = id; notify(); schedule();
    return true;
  }
  function schedule(delay = 180) {
    if (!current() || !enabled || document.hidden || timer !== null) return;
    timer = setTimeout(() => { timer = null; restore(); }, delay);
  }
  async function restoreViewer(w, entry) {
    if (!entry.viewer || [...w.querySelectorAll('.PdfViewer')].some(p => p.getClientRects().length && getComputedStyle(p).visibility !== 'hidden')) return true;
    const token = crypto.randomUUID();
    return new Promise(resolve => {
      const finish = ok => { clearTimeout(timeout); window.removeEventListener('opale:dispositionViewerDone', done); if (w.dataset.ocDispositionViewer === token) delete w.dataset.ocDispositionViewer; resolve(ok); };
      const done = e => { try { const data = JSON.parse(e.detail); if (data.token === token) finish(data.ok === true); } catch (_) { /* Réponse étrangère ignorée. */ } };
      const timeout = setTimeout(() => finish(false), 1800);
      window.addEventListener('opale:dispositionViewerDone', done);
      w.dataset.ocDispositionViewer = token;
      window.dispatchEvent(new CustomEvent('opale:dispositionViewer', { detail: JSON.stringify({ token }) }));
    });
  }
  function applyParts(w, entry) {
    if (topology(w) !== entry.topology) return false;
    const actual = parts(w);
    if (actual.length !== entry.parts.length || actual.some((p, i) => p.key !== entry.parts[i].key)) return false;
    actual.forEach((part, i) => Object.entries(entry.parts[i].css).forEach(([k, v]) => part.el.style.setProperty(k, v)));
    return true;
  }
  async function applyWindow(w, entry, revision) {
    const a = area(w);
    if (!a || revision !== generation || !enabled || !placeable(w)) return;
    const width = clamp(entry.box.width * Math.min(1, a.width / entry.box.areaWidth), Math.min(260, a.width), a.width);
    const height = clamp(entry.box.height * Math.min(1, a.height / entry.box.areaHeight), Math.min(160, a.height), a.height);
    const left = clamp(entry.box.x * a.width, 0, a.width - width);
    const top = clamp(entry.box.y * a.height, 0, a.height - height);
    Object.assign(w.style, { left: `${Math.round(left)}px`, top: `${Math.round(top)}px`, width: `${Math.round(width)}px`, height: `${Math.round(height)}px` });
    // Une notification standard d'affichage, jamais une commande métier.
    window.dispatchEvent(new Event('resize'));
    await new Promise(resolve => requestAnimationFrame(resolve));
    if (revision !== generation || !enabled || !placeable(w) || attempts.get(w)?.touched) return;
    const viewer = await restoreViewer(w, entry);
    if (revision !== generation || !enabled || !placeable(w) || attempts.get(w)?.touched) return;
    const restored = applyParts(w, entry);
    if (!viewer || !restored) {
      notice = !viewer ? 'Choisissez Visionneur manuellement dans GTIDOC : interface native indisponible ou saisie en cours.' : 'Les panneaux internes ont changé : leur présentation native est conservée.';
      notify();
    }
  }
  function restore() {
    const profile = current();
    if (!profile || !enabled) return;
    const all = windows();
    let retry = false;
    const statuses = [];
    for (const entry of profile.entries) {
      const matches = all.filter(w => codeOf(w) === entry.code);
      if (matches.length !== 1) { statuses.push(`${entry.code} : ${matches.length ? 'plusieurs fenêtres, ignoré' : 'en attente'}`); continue; }
      const w = matches[0];
      if (applied.has(w)) continue;
      let state = attempts.get(w);
      if (!state) { state = { start: Date.now(), signature: '', since: Date.now(), touched: false }; attempts.set(w, state); }
      if (state.touched) { statuses.push(`${entry.code} : réglage manuel conservé`); continue; }
      if (w.matches('.window--full')) {
        if (!state.unmaximizeAttempted && !fullButton(w)) {
          retry ||= Date.now() - state.start < 10000;
          statuses.push(`${entry.code} : commande de taille normale en attente`);
          continue;
        }
        if (!state.unmaximizeAttempted) {
          state.unmaximizeAttempted = true;
          normalizeWindow(w).then(ok => {
            if (!ok) state.unmaximizeFailed = true;
            else { state.start = Date.now(); state.since = Date.now(); state.signature = ''; }
            schedule();
          });
        }
        statuses.push(`${entry.code} : ${state.unmaximizeFailed ? 'commande de taille normale indisponible, réglage manuel nécessaire' : 'rétablissement de la taille normale'}`);
        continue;
      }
      if (!placeable(w)) { statuses.push(`${entry.code} : rétablissez la fenêtre réduite`); continue; }
      const r = w.getBoundingClientRect();
      const signature = `${topology(w)}|${r.width.toFixed(0)}|${r.height.toFixed(0)}`;
      if (signature !== state.signature) { state.signature = signature; state.since = Date.now(); }
      const compatible = topology(w) === entry.topology && area(w) && r.width >= 160 && r.height >= 100;
      if (!compatible || Date.now() - state.since < 280) {
        if (Date.now() - state.start < 10000) { retry = true; statuses.push(`${entry.code} : initialisation`); }
        else statuses.push(`${entry.code} : structure différente, affichage natif conservé`);
        continue;
      }
      applied.add(w);
      applyWindow(w, entry, generation).catch(() => { notice = `${entry.code} : disposition partiellement appliquée ; affichage natif conservé.`; notify(); });
    }
    notice = statuses.join(' · ') || 'Les fenêtres restent libres après leur placement.';
    notify();
    if (retry) schedule(180);
  }
  // Surveiller uniquement l'espace des fenêtres, pas les champs ni leurs valeurs.
  const observer = new MutationObserver(records => {
    if (records.some(r => r.type === 'childList' || r.attributeName !== 'style' || r.target.matches?.('.window,.Transaction[data-mnemo],#transactionsSpace,.WindowSpace__extended-windows'))) {
      schedule(); scheduleInventory();
    }
  });
  function connect() {
    const space = document.querySelector('#transactionsSpace');
    if (space !== observedSpace) {
      observedSpace = space; observer.disconnect();
      if (space) observer.observe(space, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-mnemo', 'style', 'hidden', 'disabled', 'aria-disabled'] });
      schedule(); scheduleInventory();
    }
  }
  new MutationObserver(connect).observe(document.documentElement, { childList: true, subtree: true });
  connect();
  document.addEventListener('pointerdown', event => {
    const w = event.target.closest?.(WINDOW);
    if (!w || !current() || !placeable(w)) return;
    const state = attempts.get(w) || { start: Date.now(), since: Date.now(), signature: '' };
    state.touched = true; attempts.set(w, state); schedule();
  }, true);
  document.addEventListener('visibilitychange', () => schedule());
  window.addEventListener('pagehide', stop);
  api.storage.onChanged.addListener((changes, store) => {
    if (store !== 'local') return;
    if (changes[KEY]) { profiles = normalize(changes[KEY].newValue); layoutsReady = true; ready = preferencesReady; if (ready) loadError = false; if (active && !current()) stop(); else notify(); }
  });
  OC.watchPreferences(value => {
    enabled = value.enabled; preferencesReady = true; ready = layoutsReady; if (ready) loadError = false;
    if (!enabled) stop(); else notify(); scheduleInventory();
  }, () => { loadError = true; notify(); });
  OC.readLocal(KEY).then(result => {
    profiles = normalize(result[KEY]); layoutsReady = true; ready = preferencesReady; if (ready) loadError = false; dialogState?.fillSaved(); notify(); scheduleInventory();
  }).catch(() => { loadError = true; notify(); });

  function open(returnFocus) {
    if (dialogState) return dialogState.dialog.focus();
    const host = document.createElement('div');
    host.dataset.ocDispositions = '1';
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = ':host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}dialog{width:min(640px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;margin:auto;padding:18px;border:1px solid var(--oc-border,#839bb1);border-radius:10px;background:var(--oc-surface,#fff);color:var(--oc-text,#20374c);font:13px/1.5 system-ui,sans-serif}dialog::backdrop{background:#0007}h2{font-size:17px;margin:0}header{display:flex;justify-content:space-between;align-items:center;gap:10px}p{margin:10px 0}h3{font-size:14px;margin:18px 0 8px}label{display:block;margin:8px 0}input[type=text],select{width:100%;font:inherit;padding:8px;background:var(--oc-surface,#fff);color:inherit;border:1px solid var(--oc-border,#839bb1);border-radius:4px}button{padding:7px 10px;font:inherit;color:inherit;background:var(--oc-surface,#fff);border:1px solid var(--oc-border,#839bb1);border-radius:5px;cursor:pointer}button:disabled{opacity:.55;cursor:default}:focus-visible{outline:3px solid var(--oc-accent,#1970b5);outline-offset:2px}.actions{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.list{max-height:220px;overflow:auto;border-block:1px solid var(--oc-border,#839bb1);padding:6px}.item{display:flex;align-items:flex-start;gap:10px;padding:5px;margin:0}.item input{margin-top:4px;accent-color:var(--oc-accent,#345570)}.muted{color:var(--oc-muted,#5a7186)}.status{border-top:1px solid var(--oc-border,#839bb1);padding-top:10px}small{display:block}';
    const el = (tag, text, parent) => { const e = document.createElement(tag); if (text) e.textContent = text; parent?.append(e); return e; };
    const dialog = el('dialog'); dialog.setAttribute('aria-label', 'Dispositions enregistrées');
    const header = el('header', '', dialog); el('h2', 'Dispositions enregistrées', header);
    const close = el('button', 'Fermer', header); close.type = 'button';
    el('p', 'Ouvrez et disposez vos transactions, puis choisissez les fenêtres à mémoriser. Les fenêtres maximisées sélectionnées seront rétablies en taille normale. Le module n’ouvre aucune transaction.', dialog);
    el('h3', 'Utiliser une disposition', dialog);
    const savedLabel = el('label', 'Disposition conservée sur ce navigateur', dialog);
    const select = el('select', '', savedLabel);
    const entriesText = el('p', '', dialog); entriesText.className = 'muted';
    const actions = el('div', '', dialog); actions.className = 'actions';
    const use = el('button', 'Activer / réappliquer', actions);
    const pause = el('button', 'Mettre en pause', actions);
    const remove = el('button', 'Supprimer', actions);
    el('h3', 'Enregistrer la disposition actuelle', dialog);
    const nameLabel = el('label', 'Nom de la disposition (sans donnée personnelle)', dialog);
    const name = el('input', '', nameLabel); name.type = 'text'; name.maxLength = 60; name.placeholder = 'Ex. RIB des responsables';
    const refresh = el('button', 'Actualiser les fenêtres proposées', dialog);
    const list = el('div', '', dialog); list.className = 'list';
    const save = el('button', 'Enregistrer et activer', dialog);
    const privacy = el('p', 'Sont mémorisés : codes des transactions, positions, dimensions et séparateurs reconnus ; Visionneur pour GTIDOC si déjà affiché. Aucun contenu de champ ou de document. Les fenêtres restent libres. Activation valable pour cet onglet, jusqu’à la déconnexion ou au rechargement.', dialog); privacy.className = 'muted';
    const status = el('p', '', dialog); status.className = 'status'; status.setAttribute('role', 'status');
    let choices = [];
    let preparing = false;
    let selections = new WeakMap();
    function fillSaved(preferred = select.value) {
      select.replaceChildren();
      const empty = el('option', 'Nouvelle disposition'); empty.value = ''; select.append(empty);
      profiles.filter(p => p.scope === scope()).forEach(p => { const option = el('option', p.name); option.value = p.id; select.append(option); });
      if ([...select.options].some(o => o.value === preferred)) select.value = preferred;
      updateSelection();
    }
    function updateSelection() {
      const p = profiles.find(p => p.id === select.value);
      entriesText.textContent = p ? `Fenêtres mémorisées : ${p.entries.map(e => e.code).join(', ')}.` : 'Une disposition peut contenir jusqu’à 20 fenêtres, sans doublon de transaction.';
      use.disabled = remove.disabled = !p || !ready || !enabled || saving || preparing;
      pause.disabled = !active || saving || preparing;
      save.textContent = p ? 'Remplacer par la disposition actuelle et activer' : 'Enregistrer et activer';
      save.disabled = !ready || !enabled || saving || preparing;
    }
    function fillWindows(preserve = false) {
      const all = windows();
      const p = profiles.find(p => p.id === select.value);
      const inventory = all.map(w => {
        const code = codeOf(w), ambiguous = all.filter(other => codeOf(other) === code).length !== 1;
        const entry = ambiguous ? null : w.matches('.window--full') && fullButton(w) ? { pending: true } : capture(w);
        const reason = ambiguous ? 'Plusieurs fenêtres de cette transaction : non mémorisée.' : w.matches('.window--full') ? entry ? 'Fenêtre maximisée : taille normale rétablie lors de l’enregistrement.' : 'Fenêtre maximisée : commande native non reconnue, rétablissez-la manuellement.' : w.matches('.window--reduced') ? 'Fenêtre réduite : rétablissez-la pour la mémoriser.' : entry ? transactions(w).map(t => t.dataset.mnemo).join(' · ') : 'Initialisation, structure ou dimensions non reconnues : affichage natif conservé.';
        return { w, code, entry, reason };
      });
      if (preserve && inventory.length === choices.length && inventory.every((item, i) => item.w === choices[i].w && item.code === choices[i].code && !!item.entry === !choices[i].input.disabled && item.reason === choices[i].reason)) return;
      const focused = choices.find(c => c.input === root.activeElement)?.w;
      if (!preserve) selections = new WeakMap();
      list.replaceChildren(); choices = [];
      inventory.forEach(({ w, code, entry, reason }) => {
        const label = el('label', '', list); label.className = 'item';
        const input = el('input', '', label); input.type = 'checkbox'; input.disabled = !entry;
        input.checked = !!entry && (selections.has(w) ? selections.get(w) : !p || p.entries.some(e => e.code === code));
        input.addEventListener('change', () => selections.set(w, input.checked));
        const text = el('span', code, label);
        el('small', reason, text);
        choices.push({ input, w, code, reason });
      });
      if (!all.length) el('p', 'Aucune fenêtre disponible. Ouvrez les transactions à mémoriser.', list);
      choices.find(c => c.w === focused)?.input.focus();
    }
    select.addEventListener('change', () => { name.value = profiles.find(p => p.id === select.value)?.name || ''; updateSelection(); fillWindows(); });
    refresh.addEventListener('click', () => { fillSaved(); fillWindows(true); });
    use.addEventListener('click', () => { activate(select.value); updateSelection(); });
    pause.addEventListener('click', () => { stop(); updateSelection(); });
    remove.addEventListener('click', async () => {
      const id = select.value;
      if (!id || saving) return;
      remove.disabled = true;
      try { await persist(profiles.filter(p => p.id !== id)); if (active === id) stop(); fillSaved(''); name.value = ''; fillWindows(); status.textContent = 'Disposition supprimée. La position actuelle des fenêtres est conservée.'; }
      catch (_) { status.textContent = 'Échec de la suppression. Réessayez.'; updateSelection(); }
    });
    save.addEventListener('click', async () => {
      if (!ready || !enabled || saving || preparing) return;
      const label = name.value.trim();
      if (!label) { status.textContent = 'Indiquez un nom pour cette disposition.'; return name.focus(); }
      const selected = choices.filter(c => c.input.checked && !c.input.disabled);
      if (!selected.length || selected.length > 20) { status.textContent = 'Choisissez de 1 à 20 fenêtres.'; return; }
      preparing = true; updateSelection();
      try {
        for (const choice of selected) {
          if (!await normalizeWindow(choice.w)) { status.textContent = 'Une fenêtre ne peut pas être rétablie : réglez-la manuellement puis réessayez.'; return; }
        }
      } finally { preparing = false; updateSelection(); }
      if (!dialog.isConnected || !enabled) return;
      const all = windows();
      const entries = selected.map(c => c.w.isConnected && all.filter(w => codeOf(w) === codeOf(c.w)).length === 1 ? capture(c.w) : null);
      if (entries.some(e => !e)) { status.textContent = 'Les fenêtres ont changé : actualisez la liste avant de réessayer.'; return; }
      const id = select.value || crypto.randomUUID();
      if (!select.value && profiles.length >= LIMIT) { status.textContent = `Limite de ${LIMIT} dispositions atteinte. Supprimez-en une ou remplacez-la.`; return; }
      const profile = { id, name: label, scope: scope(), entries };
      const next = profiles.filter(p => p.id !== id).concat(profile);
      save.disabled = true;
      try {
        await persist(next);
        stop(); active = id;
        selected.forEach(c => applied.add(c.w));
        fillSaved(id); notify(); status.textContent = 'Disposition enregistrée et active. Les prochaines fenêtres ouvertes seront placées automatiquement.';
      } catch (_) { status.textContent = 'Échec de l’enregistrement. La disposition précédente est conservée.'; updateSelection(); }
    });
    const finish = () => { clearTimeout(inventoryTimer); inventoryTimer = null; host.remove(); dialogState = null; returnFocus?.focus(); };
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', finish, { once: true });
    root.addEventListener('keydown', event => { if (event.key === 'Escape') event.stopPropagation(); });
    root.append(style, dialog); document.documentElement.append(host);
    dialogState = { dialog, status, fillSaved, updateSelection, refreshWindows: () => fillWindows(true) };
    fillSaved(active || ''); name.value = profiles.find(p => p.id === select.value)?.name || ''; fillWindows(); notify(); dialog.showModal(); close.focus();
  }
  globalThis.OC_DISPOSITIONS = { open, activate, pause: stop, state, subscribe(fn) { subscribers.add(fn); fn(summary(), state()); } };
})();
