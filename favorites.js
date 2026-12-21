/* Raccourcis Favoris : lit le groupe « Confort » du menu Mes favoris (CMFAV).
 * Local uniquement : mnémoniques et libellés restent dans cet onglet, le temps de la session.
 * Aucune donnée envoyée à l'extérieur ; aucune écriture comptable. */
(() => {
  'use strict';
  const CACHE = 'opaleConfort.favorites.';
  const TRIED = 'opaleConfort.favoritesTried.';
  const GROUP = 'confort';
  const CODE = /^[A-Z][A-Z0-9_]{1,29}$/;
  const LIMIT = 30;
  const LABEL_MAX = 160;
  const subscribers = new Set();
  let favorites = [];
  let ready = false;
  let enabled = true;
  let preferencesReady = false;
  let busy = false;
  let reading = false;
  let attempted = false;
  let scheduled = null;

  const sphere = () => {
    try { return new URL(location.href).searchParams.get('MEN_SPHERE') || 'default'; } catch (_) { return 'default'; }
  };
  const key = prefix => prefix + sphere();
  const norm = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
  function waitFor(check, timeout = 4000, step = 50) {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const poll = () => {
        let result;
        try { result = check(); } catch (_) { result = null; }
        if (result) return resolve(result);
        if (Date.now() - started >= timeout) return reject(new Error('Délai OP@LE dépassé'));
        setTimeout(poll, step);
      };
      poll();
    });
  }

  function tap(element) {
    if (!element || element.disabled || element.getAttribute('aria-disabled') === 'true') return false;
    element.dispatchEvent(new Event('tap', { bubbles: true, cancelable: true }));
    return true;
  }

  function setNativeInputValue(input, value) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (setter) setter.call(input, value); else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function normalize(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const result = [];
    for (const item of value) {
      if (result.length >= LIMIT) break;
      if (!item || typeof item.code !== 'string' || !CODE.test(item.code) || seen.has(item.code)) continue;
      const label = typeof item.label === 'string' ? item.label.replace(/\s+/g, ' ').trim().slice(0, LABEL_MAX) : '';
      seen.add(item.code);
      result.push({ code: item.code, label });
    }
    return result;
  }

  function visibleTransaction(mnemo) {
    return [...document.querySelectorAll(`.Transaction[data-mnemo="${mnemo}"]`)]
      .find(t => t.getClientRects().length && getComputedStyle(t).visibility !== 'hidden') || null;
  }

  const starButton = () => document.querySelector('.toolbar--main [data-action-name="FAVORITES_OPEN"]') ||
    document.querySelector('[data-action-name="FAVORITES_OPEN"]');

  function summary() {
    if (!enabled) return 'Confort est désactivé.';
    if (!ready) return 'Favoris Confort non chargés : ouvrez Mes favoris dans le bandeau, ou actualisez.';
    if (!favorites.length) return 'Aucun favori dans le groupe « Confort » de Mes favoris.';
    return `${favorites.length} favori${favorites.length > 1 ? 's' : ''} Confort proposé${favorites.length > 1 ? 's' : ''} dans le bandeau.`;
  }

  function state() {
    return { ready, enabled, favorites: favorites.map(f => ({ ...f })) };
  }

  function notify() {
    subscribers.forEach(fn => { try { fn(summary(), state()); } catch (_) { /* Les autres composants restent indépendants. */ } });
  }

  // Lecture du menu CMFAV : articles du groupe affiché, mnémonique et libellé.
  function parseGroup(transaction) {
    const body = transaction.querySelector('.mosaic__body');
    if (!body) return null;
    if (norm(body.querySelector('.high-filter .accordion--action')?.textContent) !== GROUP) return null;
    const items = [], seen = new Set();
    for (const article of body.querySelectorAll('article.mosaic__article')) {
      const code = (article.querySelector('[data-id-field="APLGTOPM"] a, a[data-test-id$="|APLGTOPM"]')?.textContent || '').trim().toUpperCase();
      if (!CODE.test(code) || seen.has(code)) continue;
      const label = (article.querySelector('[data-id-field="INTGTOPM"] a, a[data-test-id$="|INTGTOPM"]')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, LABEL_MAX);
      seen.add(code);
      items.push({ code, label });
      if (items.length >= LIMIT) break;
    }
    return items;
  }

  // Si le groupe « Confort » est replié, l'ouvre le temps de la lecture puis remet le groupe précédent.
  async function readMenu(transaction) {
    const items = parseGroup(transaction);
    if (items) return items;
    const body = transaction.querySelector('.mosaic__body');
    if (!body) return null;
    const previous = norm(body.querySelector('.high-filter .accordion--action')?.textContent);
    const target = [...body.querySelectorAll('.low-filter .accordion--action')].find(h => norm(h.textContent) === GROUP);
    if (!target) return null;
    const confortShown = () => {
      const current = transaction.querySelector('.mosaic__body');
      return current && norm(current.querySelector('.high-filter .accordion--action')?.textContent) === GROUP ? current : null;
    };
    tap(target);
    let shown = await waitFor(confortShown, 700, 40).catch(() => null);
    if (!shown) {
      try { target.click(); } catch (_) { /* Élément remplacé par OP@LE. */ }
      shown = await waitFor(confortShown, 2500, 50).catch(() => null);
    }
    if (!shown) return null;
    const read = parseGroup(transaction) ?? [];
    if (previous && previous !== GROUP) {
      const back = [...transaction.querySelectorAll('.mosaic__body .low-filter .accordion--action')].find(h => norm(h.textContent) === previous);
      if (back) tap(back);
    }
    return read;
  }

  function closeMenu(transaction) {
    const windowEl = transaction.closest('.window');
    const close = windowEl?.querySelector('.window__header [data-window-action="close"]');
    if (close) tap(close);
  }

  async function readOnce(transaction, ours) {
    reading = true;
    try {
      let items = parseGroup(transaction);
      if (!items) {
        if (!ours) return false;
        items = await readMenu(transaction);
        if (items === null) return false;
      }
      items = normalize(items);
      if (!ready || JSON.stringify(items) !== JSON.stringify(favorites)) store(items);
      return true;
    } finally { reading = false; }
  }

  function store(next) {
    favorites = normalize(next);
    ready = true;
    try { sessionStorage.setItem(key(CACHE), JSON.stringify(favorites)); } catch (_) { /* Cache de session facultatif. */ }
    notify();
  }

  function loadCache() {
    try {
      const raw = sessionStorage.getItem(key(CACHE));
      if (!raw) return;
      favorites = normalize(JSON.parse(raw));
      ready = true;
      notify();
    } catch (_) { /* Cache de session facultatif. */ }
  }

  function scheduleRead() {
    if (scheduled !== null) return;
    scheduled = setTimeout(() => {
      scheduled = null;
      if (!enabled || busy || reading) return;
      const transaction = visibleTransaction('CMFAV');
      if (!transaction) return;
      const items = parseGroup(transaction);
      if (!items) return;
      const next = normalize(items);
      if (!ready || JSON.stringify(next) !== JSON.stringify(favorites)) store(next);
    }, 150);
  }

  // Première lecture : ouvre brièvement le menu Mes favoris par son bouton natif, lit, puis le referme.
  async function ensureLoaded() {
    if (attempted || ready || !enabled || !preferencesReady || busy || reading) return;
    const button = starButton();
    if (!button) return;
    attempted = true;
    try {
      if (sessionStorage.getItem(key(TRIED)) === '1') return;
      sessionStorage.setItem(key(TRIED), '1');
    } catch (_) { /* Sans stockage de session, une seule tentative par page. */ }
    try {
      const already = visibleTransaction('CMFAV');
      if (already) { await readOnce(already, false); return; }
      if (!tap(button)) return;
      const opened = await waitFor(() => visibleTransaction('CMFAV'), 4000).catch(() => null);
      if (!opened) return;
      await waitFor(() => opened.querySelector('.mosaic__body .high-filter .accordion--action'), 3000).catch(() => null);
      await readOnce(opened, true);
      closeMenu(opened);
    } catch (_) { /* Le bandeau reste sans raccourci Favoris si la lecture échoue. */ }
  }

  async function refresh() {
    if (!enabled) return { ok: false, message: 'Confort est désactivé.' };
    if (busy || reading) return { ok: false, message: 'Lecture des favoris déjà en cours.' };
    const button = starButton();
    if (!button) return { ok: false, message: 'Bandeau OP@LE indisponible.' };
    let transaction = visibleTransaction('CMFAV');
    let ours = false;
    if (!transaction) {
      if (!tap(button)) return { ok: false, message: 'Menu Mes favoris indisponible.' };
      transaction = await waitFor(() => visibleTransaction('CMFAV'), 4000).catch(() => null);
      if (!transaction) return { ok: false, message: 'Le menu Mes favoris ne s’est pas ouvert.' };
      ours = true;
    }
    reading = true;
    let items = null;
    try {
      await waitFor(() => transaction.querySelector('.mosaic__body .high-filter .accordion--action'), 3000).catch(() => null);
      items = await readMenu(transaction);
    } finally { reading = false; }
    if (ours) closeMenu(transaction);
    if (items === null) return { ok: false, message: 'Groupe « Confort » introuvable dans Mes favoris.' };
    store(items);
    return {
      ok: true,
      message: favorites.length
        ? `${favorites.length} favori${favorites.length > 1 ? 's' : ''} Confort chargé${favorites.length > 1 ? 's' : ''}.`
        : 'Le groupe « Confort » ne contient aucun favori.'
    };
  }

  // Ouvre une transaction par le champ mnémonique natif du bandeau (même chemin que la saisie manuelle).
  async function open(code) {
    const target = String(code || '');
    if (!enabled || !preferencesReady || busy) return false;
    if (!CODE.test(target) || !favorites.some(f => f.code === target)) return false;
    const finder = document.querySelector('.toolbar--main .Finder__input') || document.querySelector('.Finder__input');
    const submit = finder?.closest('.Finder')?.querySelector('.Finder__get-actions');
    if (!finder || !submit) return false;
    const previous = finder.value;
    busy = true;
    try {
      setNativeInputValue(finder, target);
      if (!tap(submit)) return false;
      await waitFor(() => visibleTransaction(target), 4000);
      return true;
    } catch (_) {
      return false;
    } finally {
      if (finder.isConnected && finder.value.trim().toUpperCase() === target) setNativeInputValue(finder, previous);
      busy = false;
    }
  }

  loadCache();

  OC.watchPreferences(value => {
    enabled = value.enabled;
    preferencesReady = true;
    notify();
    if (enabled) ensureLoaded();
  }, () => {
    preferencesReady = false;
    notify();
  });

  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!enabled) return;
      if (starButton()) ensureLoaded();
      scheduleRead();
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  globalThis.OC_FAVORITES = {
    state,
    refresh,
    open,
    subscribe(fn) { subscribers.add(fn); fn(summary(), state()); }
  };
})();
