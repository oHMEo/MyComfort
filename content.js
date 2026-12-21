(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  const selector = '.Transaction:is([data-mnemo="YGTID2"],[data-mnemo="YGTIDV"]) .form [data-id-field="IBAOETID"] input';
  let preferences = OC.defaults;
  let preferencesReady = false;
  let active = null;
  let hovered = null;
  let timer = null;
  let applying = false;
  const theme = document.createElement('style');
  document.documentElement.setAttribute('data-opale-confort-load', 'starting');
  theme.dataset.opaleConfort = '1.0.88';
  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = ':host{all:initial;position:fixed!important;z-index:2147483647!important;pointer-events:none!important;width:max-content!important;max-width:calc(100vw - 24px)!important}section{box-sizing:border-box;background:#fff;color:#15283b;border:2px solid #345570;border-radius:8px;padding:10px 14px;box-shadow:0 4px 20px #0003;max-width:calc(100vw - 24px);font:13px Arial,sans-serif}small{display:block;margin-bottom:6px}output{display:block;font:600 16px/1.5 Consolas,monospace;overflow-wrap:anywhere} @media print{:host{display:none!important}}';
  const panel = document.createElement('section');
  const label = document.createElement('small');
  label.textContent = 'OP@LE Confort · Lecture de l’IBAN';
  const output = document.createElement('output');
  panel.append(label, output);
  shadow.append(style, panel);

  function hide() {
    host.remove();
    output.textContent = '';
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }
  function renderIban() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    const field = active || hovered;
    if (!preferences.enabled || !preferences.iban || document.hidden || !field?.isConnected || !field.matches(selector) || !field.getClientRects().length || getComputedStyle(field).visibility !== 'visible') {
      hide();
      return;
    }
    const rect = field.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) {
      hide();
      return;
    }
    const formatted = OC.formatIban(field.value);
    if (formatted) {
      if (output.textContent !== formatted) output.textContent = formatted;
      if (!host.isConnected) document.documentElement.append(host);
      const box = host.getBoundingClientRect();
      const below = innerHeight - rect.bottom - 8;
      const above = rect.top - 8;
      const top = below >= box.height + 12 ? rect.bottom + 8 :
        above >= box.height + 12 ? rect.top - box.height - 8 :
        Math.max(12, Math.min(innerHeight - box.height - 12, rect.bottom + 8));
      host.style.setProperty('left', `${Math.max(12, Math.min(rect.left, innerWidth - box.width - 12))}px`, 'important');
      host.style.setProperty('top', `${top}px`, 'important');
    } else {
      host.remove();
      output.textContent = '';
    }
    // Une application peut changer input.value sans événement DOM.
    // Vérification bornée au seul champ actuellement consulté.
    timer = setTimeout(renderIban, 250);
  }
  function apply(value) {
    preferences = OC.normalize(value);
    preferencesReady = true;
    const root = document.documentElement;
    if (preferences.enabled) root.dataset.ocMotion = preferences.motion ? 'on' : 'off';
    else root.removeAttribute('data-oc-motion');
    document.documentElement.setAttribute('data-opale-confort-grid-hydration', preferences.enabled ? 'enabled' : 'disabled');
    if (preferences.enabled) {
      const palette = preferences.warmContrast && ['olive', 'terracotta'].includes(preferences.palette)
        ? `${preferences.palette}-contrast` : preferences.palette;
      theme.textContent = OC_THEME.body.replace('/*[[opale-table-font]]*/', preferences.font).replace('/*[[opale-palette]]*/', OC_THEME.palettes[palette]);
      if (!theme.isConnected) document.documentElement.append(theme);
    } else theme.remove();
    runEnhancements();
  }
  document.addEventListener('focusin', event => {
    active = event.target.matches?.(selector) ? event.target : null;
    renderIban();
  }, true);
  document.addEventListener('focusout', () => { active = null; renderIban(); }, true);
  document.addEventListener('mouseover', event => {
    hovered = event.target.matches?.(selector) ? event.target : null;
    renderIban();
  }, true);
  document.addEventListener('mouseout', event => {
    if (event.target === hovered) { hovered = null; renderIban(); }
  }, true);
  document.addEventListener('input', event => {
    if (event.target === active || event.target === hovered) renderIban();
  }, true);
  document.addEventListener('visibilitychange', renderIban);
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', renderIban);
  window.addEventListener('resize', renderIban);
  document.addEventListener('scroll', renderIban, true);
  OC.watchPreferences(apply, () => document.documentElement.setAttribute('data-opale-confort-load', 'storage-error'));

  const COL_STORAGE = 'opaleColumnsVisibility';
  const ORD_STORAGE = 'opaleColumnOrder';

  function readColumnState() {
    try { const state = JSON.parse(localStorage.getItem(COL_STORAGE) || '{}'); return state && typeof state === 'object' && !Array.isArray(state) ? state : {}; } catch (e) { return {}; }
  }
  function writeColumnState(state) {
    try { localStorage.setItem(COL_STORAGE, JSON.stringify(state)); } catch (e) {}
  }
  function readColumnOrder() {
    try { const state = JSON.parse(localStorage.getItem(ORD_STORAGE) || '{}'); return state && typeof state === 'object' && !Array.isArray(state) ? state : {}; } catch (e) { return {}; }
  }
  function writeColumnOrder(state) {
    try { localStorage.setItem(ORD_STORAGE, JSON.stringify(state)); } catch (e) {}
  }

  function getActiveTransaction() {
    const focused = document.querySelector('.window--focused');
    if (!focused) return null;
    const mnemoEl = focused.querySelector('[data-mnemo]');
    const code = (mnemoEl && mnemoEl.getAttribute('data-mnemo')) || '';
    const titleEl = focused.querySelector('.window__title, .window__header h1, .window__header');
    const title = (titleEl && titleEl.textContent.trim()) || '';
    return { code, title };
  }

  const collectGrids = OC_COLUMNS.collectGrids;

  function collectActiveState() {
    const tx = getActiveTransaction();
    if (!tx) return { tx: null, grids: [] };
    const grids = collectGrids(document.querySelector('.window--focused'));
    return { tx, grids };
  }

  function applyColVisibility() {
    if (applying) return;
    applying = true;
    try {
      const state = readColumnState();
      const orderState = readColumnOrder();
      OC_COLUMNS.prune();
      document.querySelectorAll('.window').forEach(windowEl => {
        const code = windowEl.querySelector('[data-mnemo]')?.getAttribute('data-mnemo');
        if (!code) return;
        const txState = state[code] || {};
        const txOrder = orderState[code] || {};
        collectGrids(windowEl).forEach(grid => {
          OC_COLUMNS.apply(grid, txState[grid.gridIndex], txOrder[grid.gridIndex], preferences.enabled);
        });
      });
    } finally {
      applying = false;
    }
  }

  window.addEventListener('opale:getColumns', () => {
    const { tx, grids } = collectActiveState();
    const state = readColumnState();
    const orderState = readColumnOrder();
    const txState = tx ? (state[tx.code] || {}) : {};
    const txOrder = tx ? (orderState[tx.code] || {}) : {};
    const payload = {
      tx,
      grids: grids.map((g) => ({ gridIndex: g.gridIndex, columns: g.columns })),
      state: txState,
      order: txOrder
    };
    window.dispatchEvent(new CustomEvent('opale:columns', { detail: payload }));
  });

  window.addEventListener('opale:setColumns', (event) => {
    const payload = event.detail || {};
    const state = readColumnState();
    const tx = getActiveTransaction();
    if (!tx || payload.gridIndex === undefined) return;
    if (!state[tx.code]) state[tx.code] = {};
    state[tx.code][String(payload.gridIndex)] = payload.value || {};
    writeColumnState(state);
    applyColVisibility();
  });

  window.addEventListener('opale:resetColumns', () => {
    const tx = getActiveTransaction();
    if (!tx) return;
    const state = readColumnState();
    delete state[tx.code];
    writeColumnState(state);
    const order = readColumnOrder();
    delete order[tx.code];
    writeColumnOrder(order);
    applyColVisibility();
  });

  window.addEventListener('opale:setColumnOrder', (event) => {
    const payload = event.detail || {};
    const order = readColumnOrder();
    const tx = getActiveTransaction();
    if (!tx || payload.gridIndex === undefined) return;
    if (!order[tx.code]) order[tx.code] = {};
    order[tx.code][String(payload.gridIndex)] = payload.order || [];
    writeColumnOrder(order);
    applyColVisibility();
  });

  api.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === 'requestColumns') {
      const { tx, grids } = collectActiveState();
      const state = readColumnState();
      const result = {};
      grids.forEach((g) => {
        const gridState = tx ? (state[tx.code] || {})[g.gridIndex] : undefined;
        result[`table-${g.gridIndex}`] = { tx, columns: g.columns, state: gridState || {} };
      });
      sendResponse(result);
    } else if (message && message.type === 'setColumns') {
      const tx = getActiveTransaction();
      if (tx && tx.code === message.txCode && message.gridIndex !== undefined) {
        const state = readColumnState();
        if (!state[tx.code]) state[tx.code] = {};
        state[tx.code][String(message.gridIndex)] = message.value || {};
        writeColumnState(state);
        applyColVisibility();
        sendResponse({ ok: true });
      }
    }
  });

  window.addEventListener('storage', event => {
    if (event.key === null || event.key === COL_STORAGE || event.key === ORD_STORAGE) applyColVisibility();
  });

  let columnsQueued = false;
  function scheduleColumns() {
    if (columnsQueued) return;
    columnsQueued = true;
    requestAnimationFrame(() => { columnsQueued = false; applyColVisibility(); });
  }
  new MutationObserver(records => {
    if (records.some(record => record.type !== 'attributes' ||
      record.target.matches('col, .window, .grid'))) scheduleColumns();
  }).observe(document.documentElement, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['width', 'style', 'class', 'data-original-width']
  });
  window.addEventListener('resize', scheduleColumns);

  applyColVisibility();

  const SNAP_DISTANCE = 14;
  const SNAP_GAP = 8;
  let drag = null;

  function nearest(value, candidates) {
    let result = value;
    let distance = SNAP_DISTANCE + 1;
    for (const candidate of candidates) {
      const delta = Math.abs(candidate - value);
      if (delta <= SNAP_DISTANCE && delta < distance) {
        result = candidate;
        distance = delta;
      }
    }
    return result;
  }

  function snapWindow(windowEl) {
    if (!preferences.enabled || !preferences.snap || !windowEl?.isConnected ||
      windowEl.matches('.window--full, .window--reduced, .WindowSpace--home-window')) return;
    const workspace = document.querySelector('#transactionsSpace');
    if (!workspace) return;
    const workspaceRect = workspace.getBoundingClientRect();
    const rect = windowEl.getBoundingClientRect();
    const left = rect.left - workspaceRect.left + workspace.scrollLeft;
    const top = rect.top - workspaceRect.top + workspace.scrollTop;
    const maxLeft = Math.max(0, workspace.clientWidth - rect.width);
    const maxTop = Math.max(0, workspace.clientHeight - rect.height);
    const leftCandidates = [0, maxLeft];
    const topCandidates = [0, maxTop];

    workspace.querySelectorAll('.window.window--movable').forEach(other => {
      if (other === windowEl || !other.getClientRects().length || other.matches('.window--reduced, .WindowSpace--home-window')) return;
      const otherRect = other.getBoundingClientRect();
      const otherLeft = otherRect.left - workspaceRect.left + workspace.scrollLeft;
      const otherTop = otherRect.top - workspaceRect.top + workspace.scrollTop;
      const otherRight = otherLeft + otherRect.width;
      const otherBottom = otherTop + otherRect.height;
      leftCandidates.push(otherLeft, otherRight - rect.width, otherRight + SNAP_GAP, otherLeft - rect.width - SNAP_GAP);
      topCandidates.push(otherTop, otherBottom - rect.height, otherBottom + SNAP_GAP, otherTop - rect.height - SNAP_GAP);
    });

    const snappedLeft = Math.max(0, Math.min(maxLeft, nearest(left, leftCandidates)));
    const snappedTop = Math.max(0, Math.min(maxTop, nearest(top, topCandidates)));
    if (Math.abs(snappedLeft - left) > 0.5) windowEl.style.left = `${Math.round(snappedLeft)}px`;
    if (Math.abs(snappedTop - top) > 0.5) windowEl.style.top = `${Math.round(snappedTop)}px`;
  }

  document.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !preferences.enabled || !preferences.snap) return;
    const header = event.target.closest?.('#transactionsSpace .window.window--movable > .window__header');
    if (!header || event.target.closest('button,input,select,textarea,a,[role="button"],.window__resize')) return;
    const windowEl = header.parentElement;
    if (windowEl.matches('.window--full, .window--reduced, .WindowSpace--home-window')) return;
    drag = { windowEl, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  }, true);

  document.addEventListener('pointerup', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const finished = drag;
    drag = null;
    if (Math.hypot(event.clientX - finished.x, event.clientY - finished.y) < 3) return;
    requestAnimationFrame(() => snapWindow(finished.windowEl));
  }, true);
  document.addEventListener('pointercancel', () => { drag = null; }, true);

  const pdfWheelTimes = new WeakMap();
  let hoveredPdfViewer = null;
  let hoveredGrid = null;
  let pdfPan = null;
  function pdfZoomButton(viewer, zoomIn) {
    const expected = zoomIn ? 'zoom_in' : 'zoom_out';
    const label = zoomIn ? 'Zoom avant' : 'Zoom arrière';
    return Array.from(viewer.querySelectorAll('.PdfViewer__toolbar button')).find(button => {
      const use = button.querySelector('use');
      const icon = use?.getAttribute('href') || use?.getAttribute('xlink:href') || '';
      return icon.includes(expected) || button.textContent.trim() === label;
    });
  }

  function keepPdfPoint(area, xRatio, yRatio, localX, localY) {
    if (!area.isConnected) return;
    area.scrollLeft = Math.max(0, xRatio * area.scrollWidth - localX);
    area.scrollTop = Math.max(0, yRatio * area.scrollHeight - localY);
  }

  function tap(button) {
    if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return false;
    button.dispatchEvent(new Event('tap', { bubbles: true, cancelable: true }));
    return true;
  }

  function pdfNavigationButton(viewer, next) {
    const expected = next ? 'chevron_right' : 'chevron_left';
    return Array.from(viewer.querySelectorAll('.PdfViewer__toolbar button')).find(button => {
      const use = button.querySelector('use');
      const icon = use?.getAttribute('href') || use?.getAttribute('xlink:href') || '';
      return icon.includes(expected);
    });
  }

  const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

  const ESTABLISHMENT_CACHE_PREFIX = 'opaleConfort.establishments.';
  let establishmentUi = null;
  let establishmentBusy = false;

  function waitForCondition(check, timeout = 5000) {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      const poll = () => {
        const result = check();
        if (result) return resolve(result);
        if (Date.now() - started >= timeout) return reject(new Error('Délai OP@LE dépassé'));
        setTimeout(poll, 50);
      };
      poll();
    });
  }

  function setNativeInputValue(input, value) {
    if (!input) return;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (setter) setter.call(input, value); else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function currentEstablishmentCode() {
    return document.querySelector('.Toolbar__working-environment .Environment__first-label')?.textContent.trim() || '';
  }

  function establishmentSphere() {
    try { return new URL(location.href).searchParams.get('MEN_SPHERE') || 'default'; } catch (_) { return 'default'; }
  }

  function readEstablishmentCache() {
    try {
      const value = JSON.parse(sessionStorage.getItem(ESTABLISHMENT_CACHE_PREFIX + establishmentSphere()) || '[]');
      return Array.isArray(value) ? value.filter(item => item && item.code && item.uai) : [];
    } catch (_) { return []; }
  }

  function writeEstablishmentCache(items) {
    try { sessionStorage.setItem(ESTABLISHMENT_CACHE_PREFIX + establishmentSphere(), JSON.stringify(items)); window.dispatchEvent(new CustomEvent('opale:establishmentsUpdated')); } catch (_) { /* cache facultatif */ }
  }

  function enhanceJobsShortcut() {
    const bell = document.querySelector('.notificationButton > .Notification__button');
    const existing = document.querySelector('button.oc-jobs-shortcut');
    if (!preferences.enabled || !bell) { existing?.remove(); return; }
    if (existing?.previousElementSibling === bell.parentElement) return;
    existing?.remove();
    const shortcut = document.createElement('button');
    shortcut.type = 'button';
    shortcut.className = 'oc-jobs-shortcut';
    const label = document.createElement('span');
    label.textContent = 'Travaux';
    const code = document.createElement('small');
    code.textContent = 'CJOBU';
    shortcut.append(label, code);
    shortcut.setAttribute('aria-label', 'Travaux CJOBU');
    shortcut.title = 'Consulter tous mes travaux (CJOBU)';
    shortcut.addEventListener('click', async () => {
      if (shortcut.disabled) return;
      shortcut.disabled = true;
      try {
        const job = () => document.querySelector('.Notification__center .notification-consult-job');
        if (!job() && !tap(document.querySelector('.notificationButton > .Notification__button'))) return;
        const action = await waitForCondition(job, 1500);
        if (preferences.enabled && shortcut.isConnected) tap(action);
      } catch (_) { /* Le centre natif reste disponible si la commande manque. */ }
      finally { shortcut.disabled = false; }
    });
    bell.parentElement.after(shortcut);
  }

  async function openTmndm() {
    const existing = document.querySelector('.Transaction[data-mnemo="TMNDM"]');
    if (existing) return { transaction: existing, opened: false };
    const finder = document.querySelector('.Finder__input');
    const submit = document.querySelector('.Finder__get-actions');
    if (!finder || !submit) throw new Error('Barre de transaction indisponible');
    const previous = finder.value;
    try {
      setNativeInputValue(finder, 'TMNDM');
      tap(submit);
      const transaction = await waitForCondition(() => document.querySelector('.Transaction[data-mnemo="TMNDM"]'));
      return { transaction, opened: true };
    } finally {
      if (finder.value === 'TMNDM') setNativeInputValue(finder, previous);
    }
  }

  async function openEstablishmentLov(transaction) {
    const action = transaction.querySelector('[data-id-field="WNUMGTETS"] .InputString__action');
    if (!action) throw new Error('Liste des établissements indisponible');
    const existing = new Set(document.querySelectorAll('.window--popuped:has(.LoVGrid)'));
    tap(action);
    const lov = await waitForCondition(() => Array.from(document.querySelectorAll('.window--popuped:has(.LoVGrid)')).find(windowEl => !existing.has(windowEl)));
    try {
      await waitForCondition(() => lov.querySelector('.LoVGrid .grid__body tbody tr'));
    } catch (error) {
      closeNativeWindow(lov);
      throw error;
    }
    return lov;
  }

  function closeNativeWindow(windowEl) {
    const close = windowEl?.querySelector(':scope > .window__header [data-window-action="close"]');
    if (close) tap(close);
  }

  function establishmentsFromLov(windowEl) {
    return Array.from(windowEl.querySelectorAll('.LoVGrid .grid__body tbody tr')).map(row => {
      const cells = row.cells;
      return cells?.length >= 3 ? {
        code: cells[0].textContent.trim(),
        uai: cells[1].textContent.trim(),
        name: cells[2].textContent.replace(/\s+/g, ' ').trim()
      } : null;
    }).filter(item => item?.code && item.uai);
  }

  function updateEstablishmentButton() {
    if (!establishmentUi) return;
    const code = currentEstablishmentCode();
    const title = code ? `Changer d’établissement · ${code}` : 'Changer d’établissement';
    if (establishmentUi.button.textContent) establishmentUi.button.textContent = '';
    if (establishmentUi.button.title !== title) establishmentUi.button.title = title;
    if (establishmentUi.button.getAttribute('aria-label') !== title) establishmentUi.button.setAttribute('aria-label', title);
  }

  function positionEstablishmentTrigger() {
    if (!establishmentUi?.host.isConnected) return;
    const label = document.querySelector('.Toolbar__working-environment .Environment__first-label');
    if (!label?.getClientRects().length) return;
    const rect = label.getBoundingClientRect();
    const height = Math.max(16, rect.height);
    const values = {
      left: `${rect.left}px`,
      top: `${rect.top + (rect.height - height) / 2}px`,
      width: `${rect.width + 17}px`,
      height: `${height}px`
    };
    Object.entries(values).forEach(([name, value]) => {
      if (establishmentUi.host.style[name] !== value) establishmentUi.host.style[name] = value;
    });
  }

  function positionEstablishmentMenu() {
    if (!establishmentUi?.host.isConnected) return;
    const rect = establishmentUi.button.getBoundingClientRect();
    const panelWidth = Math.min(440, innerWidth - 24);
    establishmentUi.panel.style.width = `${panelWidth}px`;
    establishmentUi.panel.style.left = `${Math.max(12, Math.min(rect.left, innerWidth - panelWidth - 12))}px`;
    establishmentUi.panel.style.top = `${Math.min(innerHeight - 12, rect.bottom + 7)}px`;
  }

  function closeEstablishmentMenu() {
    if (!establishmentUi) return;
    establishmentUi.panel.hidden = true;
    establishmentUi.button.setAttribute('aria-expanded', 'false');
  }

  function establishmentMessage(message, error = false) {
    if (!establishmentUi) return;
    establishmentUi.message.textContent = message;
    establishmentUi.message.classList.toggle('error', error);
  }

  function showEstablishmentConfirmation(item) {
    const { list, confirm, confirmText, confirmChange } = establishmentUi;
    list.hidden = true;
    confirm.hidden = false;
    confirmText.textContent = `Passer à ${item.uai} — ${item.name} ? Les transactions ouvertes pourront devoir être rouvertes.`;
    confirmChange.onclick = async () => {
      confirmChange.disabled = true;
      try { await changeEstablishment(item); }
      finally { confirmChange.disabled = false; }
    };
  }

  function renderEstablishments(items) {
    if (!establishmentUi) return;
    const current = currentEstablishmentCode();
    const { list, confirm } = establishmentUi;
    list.replaceChildren();
    confirm.hidden = true;
    list.hidden = false;
    items.forEach(item => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'choice';
      button.disabled = item.uai === current;
      const mark = document.createElement('span'); mark.className = 'mark'; mark.textContent = item.uai === current ? '✓' : '';
      const labels = document.createElement('span'); labels.className = 'labels';
      const main = document.createElement('strong'); main.textContent = `${item.uai} — ${item.name}`;
      const code = document.createElement('small'); code.textContent = `Code établissement : ${item.code}`;
      labels.append(main, code); button.append(mark, labels);
      button.addEventListener('click', () => showEstablishmentConfirmation(item));
      list.append(button);
    });
    if (!items.length) establishmentMessage('Aucun établissement disponible.', true);
    else establishmentMessage(`${items.length} établissement${items.length > 1 ? 's' : ''} autorisé${items.length > 1 ? 's' : ''} dans cette sphère.`);
  }

  async function loadEstablishments(force = false, expectedRne = '') {
    if (establishmentBusy) return;
    const cached = force ? [] : readEstablishmentCache();
    if (cached.length) return renderEstablishments(cached);
    establishmentBusy = true;
    establishmentUi.refresh.disabled = true;
    establishmentMessage('Chargement de la liste native TMNDM…');
    let opened;
    let lov;
    try {
      opened = await openTmndm();
      if (expectedRne && currentEstablishmentCode() !== expectedRne) return;
      lov = await openEstablishmentLov(opened.transaction);
      if (expectedRne && currentEstablishmentCode() !== expectedRne) return;
      const items = establishmentsFromLov(lov);
      if (!items.length) throw new Error('La liste TMNDM est vide');
      writeEstablishmentCache(items);
      renderEstablishments(items);
    } catch (error) {
      establishmentMessage(`${error.message}. Utilisez « Ouvrir TMNDM » ci-dessous.`, true);
    } finally {
      if (lov?.isConnected) closeNativeWindow(lov);
      if (opened?.opened && opened.transaction.isConnected) closeNativeWindow(opened.transaction.closest('.window'));
      establishmentBusy = false;
      establishmentUi.refresh.disabled = false;
    }
  }

  globalThis.OC_ESTABLISHMENTS = {
    loadFromHome(rne) {
      const space = document.querySelector('#transactionsSpace');
      if (!preferences.enabled || !establishmentUi?.panel.hidden || establishmentBusy ||
          document.hidden || currentEstablishmentCode() !== rne ||
          !space?.querySelector('.WindowSpace--home-window .Transaction[data-mnemo="YMENACC"]') ||
          space.querySelector('.window:not(.WindowSpace--home-window)') ||
          document.querySelector('.window--popuped, [role="dialog"]:not([hidden])') ||
          document.activeElement?.matches('input, textarea, [contenteditable="true"]') ||
          !document.querySelector('.Finder__get-actions') || !document.querySelector('.Finder__input')) return false;
      void loadEstablishments(true, rne);
      return true;
    },
    load: () => preferences.enabled && establishmentUi ? loadEstablishments(true) : Promise.reject(new Error('Confort indisponible'))
  };

  async function changeEstablishment(item) {
    if (establishmentBusy) return;
    establishmentBusy = true;
    establishmentMessage(`Changement vers ${item.uai}…`);
    let lov;
    try {
      const { transaction } = await openTmndm();
      const permanent = transaction.querySelector('input[data-test-id="BGTMND|WSVGGTETS"]');
      if (permanent?.checked) {
        const control = permanent.closest('label') || permanent;
        control.click();
        await waitForCondition(() => !permanent.checked, 1500).catch(() => null);
        if (permanent.checked) throw new Error('Impossible de désactiver le changement permanent');
      }
      lov = await openEstablishmentLov(transaction);
      const row = Array.from(lov.querySelectorAll('.LoVGrid .grid__body tbody tr')).find(candidate => candidate.cells?.[0]?.textContent.trim() === item.code);
      if (!row) throw new Error('Établissement absent de la liste TMNDM actualisée');
      tap(row);
      await waitForCondition(() => transaction.querySelector('input[data-test-id="BGTMND|WNUMGTETS"]')?.value === item.code);
      const validate = transaction.querySelector('[data-test-id="BGTMND|VALIDER"]');
      if (!validate) throw new Error('Commande Valider indisponible');
      tap(validate);
      await waitForCondition(() => currentEstablishmentCode() === item.uai, 8000);
      updateEstablishmentButton();
      closeEstablishmentMenu();
    } catch (error) {
      establishmentMessage(`${error.message}. TMNDM reste disponible pour terminer manuellement.`, true);
      establishmentUi.confirm.hidden = true;
      establishmentUi.list.hidden = false;
    } finally {
      if (lov?.isConnected) closeNativeWindow(lov);
      establishmentBusy = false;
    }
  }

  async function openTmndmFallback() {
    closeEstablishmentMenu();
    try { await openTmndm(); } catch (_) { /* le message natif OP@LE reste prioritaire */ }
  }

  function createEstablishmentSwitcher() {
    const host = document.createElement('span');
    host.className = 'oc-establishment-switcher';
    host.dataset.opaleConfortEstablishments = '1.0.88';
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = ':host{all:initial;position:fixed!important;z-index:2147483646!important;display:block!important;pointer-events:none!important;font:12px system-ui,sans-serif}*{box-sizing:border-box}.oc-establishment-button{pointer-events:auto;position:absolute;inset:0;display:block;width:100%;height:100%;border:0;background:transparent;color:transparent;padding:0;border-radius:3px;cursor:pointer}.oc-establishment-button::after{content:"▾";position:absolute;right:1px;top:50%;transform:translateY(-50%);color:#fff;font:700 10px/1 system-ui,sans-serif}.oc-establishment-button:hover,.oc-establishment-button:focus-visible{background:#ffffff24;outline:1px solid #fff;outline-offset:-1px}.panel{pointer-events:auto;position:fixed;z-index:2147483647;background:#fff;color:#20374c;border:1px solid #829bb3;border-radius:8px;box-shadow:0 8px 28px #0005;padding:12px;max-height:calc(100vh - 60px);overflow:auto}.panel[hidden],.confirm[hidden],.list[hidden]{display:none!important}header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}h2{font-size:15px;margin:0}.icon{width:28px;height:26px;padding:0;border:1px solid #9badbd;background:#f8fafc;color:#20374c;border-radius:4px;cursor:pointer}.message{font-size:12px;color:#52687d;margin:6px 0 9px}.message.error{color:#9b2131}.list{display:grid;gap:5px}.choice{display:flex;align-items:center;width:100%;gap:8px;text-align:left;border:1px solid #cbd6df;border-radius:5px;background:#fff;color:#20374c;padding:8px;cursor:pointer}.choice:hover{background:#e8f0f6;border-color:#7795b0}.choice:disabled{cursor:default;background:#e8eef3;color:#29465f;border-color:#7795b0}.mark{width:16px;color:#176b35;font-weight:800}.labels{min-width:0;display:grid}.labels strong{font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.labels small{font-size:11px;color:#607286}.footer{display:flex;justify-content:space-between;gap:8px;margin-top:10px;padding-top:9px;border-top:1px solid #d7e0e8}.footer button,.confirm button{font:12px system-ui,sans-serif;border:1px solid #9badbd;border-radius:4px;background:#fff;color:#20374c;padding:6px 9px;cursor:pointer}.confirm p{font-size:13px;line-height:1.4}.confirm-actions{display:flex;justify-content:flex-end;gap:7px}.confirm .primary{background:#345570;color:#fff;border-color:#345570}@media print{:host{display:none!important}}';
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'oc-establishment-button'; button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-expanded', 'false');
    const panel = document.createElement('section'); panel.className = 'panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Changer d’établissement');
    const header = document.createElement('header');
    const title = document.createElement('h2'); title.textContent = 'Changer d’établissement';
    const refresh = document.createElement('button'); refresh.type = 'button'; refresh.className = 'icon'; refresh.textContent = '↻'; refresh.title = 'Actualiser depuis TMNDM'; refresh.setAttribute('aria-label', refresh.title);
    header.append(title, refresh);
    const message = document.createElement('p'); message.className = 'message'; message.setAttribute('role', 'status'); message.setAttribute('aria-live', 'polite');
    const list = document.createElement('div'); list.className = 'list';
    const confirm = document.createElement('div'); confirm.className = 'confirm'; confirm.hidden = true;
    const confirmText = document.createElement('p');
    const confirmActions = document.createElement('div'); confirmActions.className = 'confirm-actions';
    const confirmCancel = document.createElement('button'); confirmCancel.type = 'button'; confirmCancel.textContent = 'Annuler';
    const confirmChange = document.createElement('button'); confirmChange.type = 'button'; confirmChange.className = 'primary'; confirmChange.textContent = 'Changer';
    confirmActions.append(confirmCancel, confirmChange); confirm.append(confirmText, confirmActions);
    const footer = document.createElement('div'); footer.className = 'footer';
    const fallback = document.createElement('button'); fallback.type = 'button'; fallback.textContent = 'Ouvrir TMNDM…';
    const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Fermer';
    footer.append(fallback, close); panel.append(header, message, list, confirm, footer); root.append(style, button, panel);
    establishmentUi = { host, root, button, panel, message, list, confirm, confirmText, confirmChange, refresh };
    button.addEventListener('click', () => {
      const open = panel.hidden;
      panel.hidden = !open; button.setAttribute('aria-expanded', String(open));
      if (open) { positionEstablishmentTrigger(); positionEstablishmentMenu(); loadEstablishments(); }
    });
    refresh.addEventListener('click', () => loadEstablishments(true));
    fallback.addEventListener('click', openTmndmFallback);
    close.addEventListener('click', closeEstablishmentMenu);
    confirmCancel.addEventListener('click', () => { confirm.hidden = true; list.hidden = false; });
    document.addEventListener('pointerdown', event => {
      if (!panel.hidden && !event.composedPath().includes(host)) closeEstablishmentMenu();
    }, true);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); closeEstablishmentMenu(); button.focus(); }
    }, true);
    return host;
  }

  function enhanceEstablishmentSwitcher() {
    const label = document.querySelector('.Toolbar__working-environment .Environment__first-label');
    if (!preferences.enabled || !label) {
      establishmentUi?.host.remove();
      return;
    }
    if (!establishmentUi) createEstablishmentSwitcher();
    if (establishmentUi.host.parentElement !== document.documentElement) document.documentElement.append(establishmentUi.host);
    updateEstablishmentButton();
    positionEstablishmentTrigger();
  }

  async function waitForPdfWidth(canvas, previousWidth) {
    for (let attempt = 0; attempt < 12; attempt++) {
      await delay(50);
      const width = canvas.getBoundingClientRect().width || canvas.width;
      if (Math.abs(width - previousWidth) > .5) return width;
    }
    return canvas.getBoundingClientRect().width || canvas.width;
  }
  async function fitPdfWidth(viewer) {
    const area = viewer?.querySelector('.PdfViewer__pdf-canvas');
    const canvas = area?.querySelector('.canvas__pdf, canvas');
    if (!area || !canvas || viewer.dataset.ocPdfFitting === 'true') return;
    const target = Math.max(80, area.clientWidth - 20);
    let width = canvas.getBoundingClientRect().width || canvas.width;
    if (!target || !width) return;
    viewer.dataset.ocPdfFitting = 'true';
    try {
      let previousDistance = Math.abs(width - target);
      for (let step = 0; step < 10 && previousDistance > Math.max(12, target * .06); step++) {
        const zoomIn = width < target;
        if (!tap(pdfZoomButton(viewer, zoomIn))) break;
        const nextWidth = await waitForPdfWidth(canvas, width);
        if (!nextWidth || nextWidth === width) break;
        const distance = Math.abs(nextWidth - target);
        if (distance > previousDistance) {
          tap(pdfZoomButton(viewer, !zoomIn));
          await waitForPdfWidth(canvas, nextWidth);
          break;
        }
        width = nextWidth;
        previousDistance = distance;
      }
      area.scrollLeft = Math.max(0, (area.scrollWidth - area.clientWidth) / 2);
    } finally {
      delete viewer.dataset.ocPdfFitting;
      updatePdfPannable(viewer);
    }
  }

  function setPdfReadingMode(viewer, enabled) {
    if (!viewer) return;
    document.querySelectorAll('.PdfViewer.oc-pdf-reading-mode').forEach(other => {
      if (other !== viewer) other.classList.remove('oc-pdf-reading-mode');
    });
    viewer.classList.toggle('oc-pdf-reading-mode', enabled);
    const button = viewer.querySelector('.oc-pdf-reading-button');
    if (button) {
      button.setAttribute('aria-pressed', String(enabled));
      button.title = enabled ? 'Quitter le mode lecture (Échap)' : 'Mode lecture';
    }
    requestAnimationFrame(() => updatePdfPannable(viewer));
  }

  function updatePdfPannable(viewer) {
    const area = viewer?.querySelector('.PdfViewer__pdf-canvas');
    if (!area) return;
    const overflow = area.scrollWidth > area.clientWidth + 1 || area.scrollHeight > area.clientHeight + 1;
    area.classList.toggle('oc-pdf-pannable', overflow);
  }

  const gtidocSplits = new Map();
  function enhanceGtidocSplits() {
    // Ne convertir que le partage natif fixe observé de 500 px. Une valeur
    // personnalisée ou restaurée par une disposition reste prioritaire.
    for (const [form, state] of gtidocSplits) {
      if (!form.isConnected || !state.grid.isConnected) { gtidocSplits.delete(form); continue; }
      if (!preferences.enabled || !form.querySelector('.PdfViewer')) {
        for (const [el, prop, before, after] of state.styles) if (el.style[prop] === after) el.style[prop] = before;
        gtidocSplits.delete(form);
      }
    }
    if (!preferences.enabled) return;
    document.querySelectorAll('.Transaction[data-mnemo="GTIDOC"] > .space-to-add-children').forEach(host => {
      const form = host.querySelector(':scope > .Resizing:has(.PdfViewer)');
      const grid = host.querySelector(':scope > .Records-grid');
      if (!form || !grid || gtidocSplits.has(form) || !form.getClientRects().length || host.clientHeight < 160 || form.style.height !== '500px' || grid.style.top !== '500px' || grid.style.height.replace(/\s/g, '') !== 'calc(100%-500px)') return;
      const reserve = 'clamp(80px, 30%, 280px)';
      const share = `calc(100% - ${reserve})`;
      const styles = [[form, 'height', form.style.height, share], [grid, 'top', grid.style.top, share], [grid, 'height', grid.style.height, reserve]];
      styles.forEach(([el, prop, , value]) => { el.style[prop] = value; });
      // La sérialisation CSS peut normaliser les espaces : mémoriser sa sortie.
      styles.forEach(item => { item[3] = item[0].style[item[1]]; });
      gtidocSplits.set(form, { grid, styles });
    });
  }
  function enhancePdfViewers(root = document) {
    enhanceGtidocSplits();
    const viewers = [];
    if (root instanceof Element && root.matches('.PdfViewer')) viewers.push(root);
    root.querySelectorAll?.('.PdfViewer').forEach(viewer => viewers.push(viewer));
    viewers.forEach(viewer => {
      const toolbar = viewer.querySelector('.PdfViewer__toolbar');
      if (toolbar && !toolbar.querySelector('.oc-pdf-fit-button')) {
        const fit = document.createElement('button');
        fit.type = 'button'; fit.className = 'Button button--neutral button--icon-only oc-pdf-tool oc-pdf-fit-button';
        fit.textContent = '↔'; fit.title = 'Ajuster à la largeur (Ctrl+0)'; fit.setAttribute('aria-label', fit.title);
        fit.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); fitPdfWidth(viewer); });
        const reading = document.createElement('button');
        reading.type = 'button'; reading.className = 'Button button--neutral button--icon-only oc-pdf-tool oc-pdf-reading-button';
        reading.textContent = '⛶'; reading.title = 'Mode lecture'; reading.setAttribute('aria-label', reading.title);
        reading.setAttribute('aria-pressed', 'false');
        reading.addEventListener('click', event => {
          event.preventDefault(); event.stopPropagation();
          setPdfReadingMode(viewer, !viewer.classList.contains('oc-pdf-reading-mode'));
        });
        toolbar.append(fit, reading);
      }
      updatePdfPannable(viewer);
    });
  }

  document.addEventListener('wheel', event => {
    if (!preferences.enabled || !event.ctrlKey || event.deltaY === 0) return;
    const area = event.target.closest?.('.PdfViewer__pdf-canvas');
    const viewer = area?.closest('.PdfViewer');
    if (!viewer) return;
    const button = pdfZoomButton(viewer, event.deltaY < 0);
    if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;

    event.preventDefault();
    const now = performance.now();
    if (now - (pdfWheelTimes.get(viewer) || 0) < 180) return;
    pdfWheelTimes.set(viewer, now);

    const rect = area.getBoundingClientRect();
    const localX = Math.max(0, event.clientX - rect.left);
    const localY = Math.max(0, event.clientY - rect.top);
    const xRatio = (area.scrollLeft + localX) / Math.max(1, area.scrollWidth);
    const yRatio = (area.scrollTop + localY) / Math.max(1, area.scrollHeight);
    tap(button);
    const restorePoint = () => keepPdfPoint(area, xRatio, yRatio, localX, localY);
    requestAnimationFrame(() => requestAnimationFrame(restorePoint));
    setTimeout(restorePoint, 120);
  }, { capture: true, passive: false });

  document.addEventListener('wheel', event => {
    if (!preferences.enabled || event.ctrlKey || !event.shiftKey || event.deltaY === 0) return;
    const grid = event.target.closest?.('.grid__body');
    if (!grid || grid.scrollWidth <= grid.clientWidth + 1) return;
    event.preventDefault();
    grid.scrollLeft += event.deltaY;
  }, { capture: true, passive: false });

  document.addEventListener('pointerover', event => {
    const viewer = event.target.closest?.('.PdfViewer');
    if (viewer) hoveredPdfViewer = viewer;
    const grid = event.target.closest?.('.grid__body');
    if (grid) hoveredGrid = grid;
  }, true);
  document.addEventListener('pointerout', event => {
    if (hoveredPdfViewer && !hoveredPdfViewer.contains(event.relatedTarget)) hoveredPdfViewer = null;
    if (hoveredGrid && !hoveredGrid.contains(event.relatedTarget)) hoveredGrid = null;
  }, true);

  document.addEventListener('pointerdown', event => {
    if (!preferences.enabled || event.button !== 0) return;
    const area = event.target.closest?.('.PdfViewer__pdf-canvas');
    if (!area || event.target.closest('button,a,input,select,textarea,[role="button"]')) return;
    if (area.scrollWidth <= area.clientWidth + 1 && area.scrollHeight <= area.clientHeight + 1) return;
    pdfPan = {
      area, pointerId: event.pointerId, x: event.clientX, y: event.clientY,
      left: area.scrollLeft, top: area.scrollTop, moved: false
    };
    area.classList.add('oc-pdf-panning');
    try { area.setPointerCapture(event.pointerId); } catch (_) { /* capture facultative */ }
  }, true);
  document.addEventListener('pointermove', event => {
    if (!pdfPan || event.pointerId !== pdfPan.pointerId) return;
    const dx = event.clientX - pdfPan.x;
    const dy = event.clientY - pdfPan.y;
    if (!pdfPan.moved && Math.hypot(dx, dy) < 3) return;
    pdfPan.moved = true;
    event.preventDefault();
    pdfPan.area.scrollLeft = pdfPan.left - dx;
    pdfPan.area.scrollTop = pdfPan.top - dy;
  }, { capture: true, passive: false });
  function finishPdfPan(event) {
    if (!pdfPan || (event && event.pointerId !== pdfPan.pointerId)) return;
    const finished = pdfPan;
    pdfPan = null;
    finished.area.classList.remove('oc-pdf-panning');
    try { finished.area.releasePointerCapture(finished.pointerId); } catch (_) { /* capture facultative */ }
    if (finished.moved) {
      document.addEventListener('click', click => { click.preventDefault(); click.stopPropagation(); }, { capture: true, once: true });
    }
  }
  document.addEventListener('pointerup', finishPdfPan, true);
  document.addEventListener('pointercancel', finishPdfPan, true);

  const observedScrollAreas = new WeakSet();
  function updateScrollCues(area) {
    if (!area?.isConnected) return;
    const xOverflow = area.scrollWidth > area.clientWidth + 2;
    const yOverflow = area.scrollHeight > area.clientHeight + 2;
    area.classList.toggle('oc-scroll-more-left', xOverflow && area.scrollLeft > 2);
    area.classList.toggle('oc-scroll-more-right', xOverflow && area.scrollLeft + area.clientWidth < area.scrollWidth - 2);
    area.classList.toggle('oc-scroll-more-top', yOverflow && area.scrollTop > 2);
    area.classList.toggle('oc-scroll-more-bottom', yOverflow && area.scrollTop + area.clientHeight < area.scrollHeight - 2);
  }
  function enhanceScrollCues(root = document) {
    const areas = [];
    if (root instanceof Element && root.matches('.grid__body,.PdfViewer__pdf-canvas')) areas.push(root);
    root.querySelectorAll?.('.grid__body,.PdfViewer__pdf-canvas').forEach(area => areas.push(area));
    areas.forEach(area => {
      if (!observedScrollAreas.has(area)) {
        observedScrollAreas.add(area);
        area.addEventListener('scroll', () => updateScrollCues(area), { passive: true });
      }
      updateScrollCues(area);
    });
  }

  function editableTarget(target) {
    return target instanceof Element && !!target.closest('input,textarea,select,[contenteditable="true"]');
  }
  document.addEventListener('keydown', event => {
    if (!preferences.enabled) return;
    if (editableTarget(event.target)) return;
    const readingViewer = document.querySelector('.PdfViewer.oc-pdf-reading-mode');
    if (event.key === 'Escape' && readingViewer) {
      event.preventDefault(); event.stopPropagation(); setPdfReadingMode(readingViewer, false); return;
    }
    const viewer = event.target.closest?.('.PdfViewer') || hoveredPdfViewer || readingViewer;
    if (viewer && event.ctrlKey && !event.altKey && (event.key === '+' || event.key === '=' || event.key === '-')) {
      event.preventDefault(); event.stopPropagation(); tap(pdfZoomButton(viewer, event.key !== '-')); return;
    }
    if (viewer && event.ctrlKey && !event.altKey && event.key === '0') {
      event.preventDefault(); event.stopPropagation(); fitPdfWidth(viewer); return;
    }
    if (viewer && !event.ctrlKey && !event.altKey && (event.key === 'PageUp' || event.key === 'PageDown')) {
      const button = pdfNavigationButton(viewer, event.key === 'PageDown');
      if (button && tap(button)) { event.preventDefault(); event.stopPropagation(); }
      return;
    }
    if (event.ctrlKey && !event.altKey && event.key === 'Home') {
      const grid = event.target.closest?.('.grid__body') || hoveredGrid;
      if (grid) { event.preventDefault(); grid.scrollTop = 0; grid.scrollLeft = 0; }
    }
  });

  function arrangeableWindows() {
    const workspace = document.querySelector('#transactionsSpace');
    if (!workspace) return [];
    let windows = Array.from(workspace.querySelectorAll(':scope > .window.window--movable'));
    if (!windows.length) windows = Array.from(workspace.querySelectorAll('.window.window--movable'));
    return windows.filter(windowEl => windowEl.getClientRects().length &&
      !windowEl.matches('.window--full, .window--reduced, .WindowSpace--home-window'));
  }
  function emitWindowLayoutState(message = '') {
    window.dispatchEvent(new CustomEvent('opale:windowLayoutState', {
      detail: { count: arrangeableWindows().length, message }
    }));
  }
  function arrangeWindows(mode) {
    const workspace = document.querySelector('#transactionsSpace');
    const windows = arrangeableWindows();
    if (!workspace || windows.length < 2) return emitWindowLayoutState('Au moins deux fenêtres sont nécessaires.');
    const gap = 10;
    const width = workspace.clientWidth;
    const height = workspace.clientHeight;
    if (!width || !height) return emitWindowLayoutState('Zone de travail indisponible.');
    if (mode === 'cascade') {
      const offset = Math.min(32, Math.max(18, Math.floor(Math.min(width, height) / (windows.length + 8))));
      const itemWidth = Math.max(280, width - offset * (windows.length - 1));
      const itemHeight = Math.max(220, height - offset * (windows.length - 1));
      windows.forEach((windowEl, index) => {
        Object.assign(windowEl.style, { left: `${index * offset}px`, top: `${index * offset}px`, width: `${Math.min(itemWidth, width - index * offset)}px`, height: `${Math.min(itemHeight, height - index * offset)}px` });
      });
    } else {
      const columns = mode === 'side' ? windows.length : Math.ceil(Math.sqrt(windows.length));
      const rows = Math.ceil(windows.length / columns);
      const itemWidth = Math.max(1, (width - gap * (columns - 1)) / columns);
      const itemHeight = Math.max(1, (height - gap * (rows - 1)) / rows);
      windows.forEach((windowEl, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);
        Object.assign(windowEl.style, { left: `${Math.round(column * (itemWidth + gap))}px`, top: `${Math.round(row * (itemHeight + gap))}px`, width: `${Math.round(itemWidth)}px`, height: `${Math.round(itemHeight)}px` });
      });
    }
    emitWindowLayoutState(mode === 'side' ? 'Fenêtres placées côte à côte.' : mode === 'grid' ? 'Fenêtres réparties.' : 'Fenêtres disposées en cascade.');
  }
  window.addEventListener('opale:getWindowLayoutState', () => emitWindowLayoutState());
  window.addEventListener('opale:arrangeWindows', event => {
    if (preferences.enabled && ['side', 'grid', 'cascade'].includes(event.detail?.mode)) arrangeWindows(event.detail.mode);
  }, true);

  const initializedGraphCheckboxes = new WeakSet();
  const observedYconsdepContainers = new WeakSet();
  const yconsdepLoadTimers = new WeakMap();
  const YCONSDEP_FILTER_KEY = 'opaleConfort.yconsdep.advanced';
  const YCONSDEP_SPLIT_KEY = 'opaleConfort.yconsdep.split';
  const YCONSREC_FILTER_KEY = 'opaleConfort.yconsrec.advanced';
  const YCONSREC_SPLIT_KEY = 'opaleConfort.yconsrec.split';
  const situationConfigs = {
    YCONSDEP: {
      code: 'YCONSDEP', cgr: 'OBCHCGB', other: 'OBCHPOS', amounts: 'OBCHCGB',
      filterKey: YCONSDEP_FILTER_KEY, splitKey: YCONSDEP_SPLIT_KEY,
      collapsed: 'oc-yconsdep-filters-collapsed', advancedOpen: 'oc-yconsdep-advanced-open',
      graphBelow: 'oc-yconsdep-graph-below', loading: 'oc-yconsdep-loading',
      advanced: 'oc-yconsdep-advanced', toggle: 'oc-yconsdep-filter-toggle'
    },
    YCONSREC: {
      code: 'YCONSREC', cgr: 'OBCHCGR', other: 'OBCHPOB', amounts: 'OBCHPOB',
      filterKey: YCONSREC_FILTER_KEY, splitKey: YCONSREC_SPLIT_KEY,
      collapsed: 'oc-yconsrec-filters-collapsed', advancedOpen: 'oc-yconsrec-advanced-open',
      graphBelow: 'oc-yconsrec-graph-below', loading: 'oc-yconsrec-loading',
      advanced: 'oc-yconsrec-advanced', toggle: 'oc-yconsrec-filter-toggle'
    }
  };
  function situationConfig(container) {
    return Object.values(situationConfigs).find(config => container?.querySelector(`.Transaction[data-mnemo="${config.code}"]`));
  }
  const yconsdepResizeObserver = new ResizeObserver(entries => {
    entries.forEach(entry => {
      const config = situationConfig(entry.target);
      if (config) entry.target.classList.toggle(config.graphBelow, entry.contentRect.width >= 900 && entry.contentRect.height >= 760);
    });
  });

  function hierarchyLevel(row) {
    const source = row.querySelector('img.Records-grid__hierarchy-img')?.getAttribute('src') || '';
    return Number(source.match(/_(\d\d)\.png(?:\?|$)/)?.[1] || 99);
  }

  function hierarchyDirection(toggle) {
    const use = toggle?.querySelector('use');
    return use?.getAttribute('href') || use?.getAttribute('xlink:href') || '';
  }

  function visibleHierarchyRows(transaction) {
    return Array.from(transaction.querySelectorAll('.grid__body tr')).filter(row =>
      !row.classList.contains('is-none-display') && row.getClientRects().length
    );
  }

  function hierarchyRowKey(row) {
    return `${hierarchyLevel(row)}|${row.querySelector('td:first-child')?.textContent.replace(/\s+/g, ' ').trim() || ''}`;
  }

  function sessionValue(key, fallback = '') {
    try { return sessionStorage.getItem(key) ?? fallback; } catch (_) { return fallback; }
  }

  function writeSessionValue(key, value) {
    try { sessionStorage.setItem(key, value); } catch (_) { /* stockage de session facultatif */ }
  }

  function setTreeStatus(transaction, message, busy = false) {
    const status = transaction.querySelector('.oc-tree-status');
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('is-busy', busy);
  }

  async function changeCgrHierarchy(transaction, expand, trigger) {
    if (!transaction?.isConnected || transaction.dataset.ocTreeBusy === 'true') return;
    transaction.dataset.ocTreeBusy = 'true';
    const buttons = Array.from(transaction.querySelectorAll('.oc-tree-action'));
    buttons.forEach(button => { button.disabled = true; });
    const container = transaction.closest('.Container');
    const config = situationConfig(container);
    if (config) container?.classList.add(config.loading);
    setTreeStatus(transaction, expand ? 'Développement…' : 'Repli…', true);
    if (trigger) trigger.setAttribute('aria-busy', 'true');
    let changed = 0;
    try {
      const actedRows = new Set();
      for (let step = 0; step < 160; step++) {
        const candidates = visibleHierarchyRows(transaction).map(row => ({
          row, level: hierarchyLevel(row), toggle: row.querySelector('svg.toggle-item'),
          key: hierarchyRowKey(row)
        })).filter(item => item.toggle && item.level < 5 && !actedRows.has(item.key) && hierarchyDirection(item.toggle).includes(expand ? 'arrow_right' : 'arrow_down'))
          .sort((a, b) => expand ? a.level - b.level : b.level - a.level);
        if (!candidates.length) break;
        const target = candidates[0];
        actedRows.add(target.key);
        for (let retry = 0; retry < 3; retry++) {
          const currentRow = Array.from(transaction.querySelectorAll('.grid__body tr')).find(row => hierarchyRowKey(row) === target.key);
          const currentToggle = currentRow?.querySelector('svg.toggle-item');
          const before = expand ? 'arrow_right' : 'arrow_down';
          if (!hierarchyDirection(currentToggle).includes(before)) break;
          tap(currentToggle);
          changed++;
          for (let attempt = 0; attempt < 20; attempt++) {
            await delay(50);
            const updatedRow = Array.from(transaction.querySelectorAll('.grid__body tr')).find(row => hierarchyRowKey(row) === target.key);
            if (!hierarchyDirection(updatedRow?.querySelector('svg.toggle-item')).includes(before)) break;
          }
        }
        await delay(80);
      }
    } finally {
      delete transaction.dataset.ocTreeBusy;
      buttons.forEach(button => { button.disabled = false; });
      if (trigger) trigger.removeAttribute('aria-busy');
      if (config) container?.classList.remove(config.loading);
      setTreeStatus(transaction, changed ? `${changed} niveau${changed > 1 ? 'x' : ''} traité${changed > 1 ? 's' : ''}` : 'Aucun changement');
      setTimeout(() => {
        if (transaction.isConnected && transaction.dataset.ocTreeBusy !== 'true') setTreeStatus(transaction, '');
      }, 2200);
      updateYconsdepScope(container, config);
    }
  }

  function addCgrTreeActions(transaction) {
    const headerRight = transaction.querySelector(':scope > .transaction-contain__header .transaction__header-right');
    if (!headerRight || headerRight.querySelector('.oc-tree-actions')) return;
    const actions = document.createElement('span');
    actions.className = 'oc-tree-actions';
    const expand = document.createElement('button');
    expand.type = 'button'; expand.className = 'oc-tree-action'; expand.textContent = '+';
    expand.title = 'Tout développer jusqu’aux codes activité'; expand.setAttribute('aria-label', expand.title);
    const collapse = document.createElement('button');
    collapse.type = 'button'; collapse.className = 'oc-tree-action'; collapse.textContent = '−';
    collapse.title = 'Tout replier'; collapse.setAttribute('aria-label', collapse.title);
    const status = document.createElement('span');
    status.className = 'oc-tree-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    expand.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); changeCgrHierarchy(transaction, true, expand); });
    collapse.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); changeCgrHierarchy(transaction, false, collapse); });
    actions.append(status, expand, collapse);
    headerRight.prepend(actions);
  }

  function addYconsdepFilterToggle(transaction, container, config) {
    const form = transaction.querySelector('.form');
    if (!form) return;
    const keep = new Set(['T2', 'YANNEE', 'YANNEECONSULT', 'WPOSSEL', 'T1', 'WCHMPOS', 'WLVLPOS', 'WCGRSEL', 'T6', 'WCHMCGR', 'WLVLCGR', 'WETSD', 'WETSF', 'RCHPOS', 'RCHCGR', 'WAFFGHR']);
    Array.from(form.children).forEach(child => {
      const field = child.getAttribute('data-id-field');
      if (field && !keep.has(field)) child.classList.add(config.advanced);
    });
    let button = form.querySelector(`:scope > .${config.toggle}`);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = `oc-situation-filter-toggle ${config.toggle}`;
      button.addEventListener('click', event => {
        event.preventDefault(); event.stopPropagation();
        const expanded = !container.classList.contains(config.advancedOpen);
        container.classList.toggle(config.advancedOpen, expanded);
        container.classList.toggle(config.collapsed, !expanded);
        writeSessionValue(config.filterKey, expanded ? 'open' : 'closed');
        button.setAttribute('aria-expanded', String(expanded));
        button.textContent = expanded ? '▴ Critères avancés' : '▾ Critères avancés';
        requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      });
      form.append(button);
    }
    const expanded = sessionValue(config.filterKey, 'closed') === 'open';
    container.classList.toggle(config.advancedOpen, expanded);
    container.classList.toggle(config.collapsed, !expanded);
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? '▴ Critères avancés' : '▾ Critères avancés';
  }

  function savedYconsdepSplit(config) {
    try {
      const value = JSON.parse(sessionValue(config.splitKey, '{}'));
      return { poste: Math.min(55, Math.max(20, Number(value.poste) || 30)), graph: Math.min(55, Math.max(22, Number(value.graph) || 38)) };
    } catch (_) { return { poste: 30, graph: 38 }; }
  }

  function setYconsdepSplit(container, split, config, persist = false) {
    container.style.setProperty('--oc-yconsdep-poste-width', `${split.poste}%`);
    container.style.setProperty('--oc-yconsdep-graph-ratio', `${split.graph}%`);
    if (persist) writeSessionValue(config.splitKey, JSON.stringify(split));
  }

  function addYconsdepSplitters(container, config) {
    if (container.querySelector(':scope > .oc-yconsdep-vsplit')) return;
    const split = savedYconsdepSplit(config);
    setYconsdepSplit(container, split, config);
    const vertical = document.createElement('div');
    vertical.className = 'oc-yconsdep-splitter oc-yconsdep-vsplit';
    vertical.tabIndex = 0; vertical.setAttribute('role', 'separator'); vertical.setAttribute('aria-orientation', 'vertical');
    vertical.title = 'Ajuster la largeur des hiérarchies';
    const horizontal = document.createElement('div');
    horizontal.className = 'oc-yconsdep-splitter oc-yconsdep-hsplit';
    horizontal.tabIndex = 0; horizontal.setAttribute('role', 'separator'); horizontal.setAttribute('aria-orientation', 'horizontal');
    horizontal.title = 'Ajuster la hauteur du graphique';
    const change = (kind, delta, persist = true) => {
      const current = savedYconsdepSplit(config);
      if (kind === 'poste') current.poste = Math.min(55, Math.max(20, current.poste + delta));
      else current.graph = Math.min(55, Math.max(22, current.graph + delta));
      setYconsdepSplit(container, current, config, persist);
      window.dispatchEvent(new Event('resize'));
    };
    [vertical, horizontal].forEach(handle => {
      handle.addEventListener('keydown', event => {
        const verticalHandle = handle === vertical;
        const previous = verticalHandle ? event.key === 'ArrowLeft' : event.key === 'ArrowUp';
        const next = verticalHandle ? event.key === 'ArrowRight' : event.key === 'ArrowDown';
        if (!previous && !next) return;
        event.preventDefault(); change(verticalHandle ? 'poste' : 'graph', previous ? -2 : 2);
      });
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        event.preventDefault(); event.stopPropagation();
        const move = moveEvent => {
          const rect = container.getBoundingClientRect();
          const current = savedYconsdepSplit(config);
          if (handle === vertical) current.poste = Math.min(55, Math.max(20, (moveEvent.clientX - rect.left) / rect.width * 100));
          else current.graph = Math.min(55, Math.max(22, (rect.bottom - moveEvent.clientY) / rect.height * 100));
          setYconsdepSplit(container, current, config);
        };
        const finish = () => {
          document.removeEventListener('pointermove', move, true);
          document.removeEventListener('pointerup', finish, true);
          const computed = getComputedStyle(container);
          writeSessionValue(config.splitKey, JSON.stringify({
            poste: parseFloat(computed.getPropertyValue('--oc-yconsdep-poste-width')),
            graph: parseFloat(computed.getPropertyValue('--oc-yconsdep-graph-ratio'))
          }));
          window.dispatchEvent(new Event('resize'));
        };
        document.addEventListener('pointermove', move, true);
        document.addEventListener('pointerup', finish, true);
      });
    });
    container.append(vertical, horizontal);
  }

  function selectedCgrPath(transaction) {
    const rows = visibleHierarchyRows(transaction);
    const current = transaction.querySelector('.grid__body tr.table--current, .grid__body tr:has(.grid__current-cell)');
    const index = rows.indexOf(current);
    if (index < 0) return '';
    const path = [current];
    let wanted = hierarchyLevel(current) - 1;
    for (let i = index - 1; i >= 0 && wanted >= 0; i--) {
      const level = hierarchyLevel(rows[i]);
      if (level === wanted) { path.unshift(rows[i]); wanted--; }
    }
    return path.map(row => row.querySelector('td:first-child')?.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' › ');
  }

  function colorYconsdepChart(graph) {
    const rootStyle = getComputedStyle(document.documentElement);
    const colors = {
      budget: '#465d35', engaged: '#a05232', pending: '#c18b25', actual: '#6f5545',
      positive: rootStyle.getPropertyValue('--oc-positive').trim() || '#176b35',
      negative: rootStyle.getPropertyValue('--oc-negative').trim() || '#b42332',
      neutral: rootStyle.getPropertyValue('--oc-muted').trim() || '#6b7280'
    };
    const identify = fill => {
      const value = (fill || '').replace(/\s+/g, '').toLowerCase();
      if (value.includes('0,30,83') || value === '#001e53') return 'budget';
      if (value.includes('174,77,5') || value === '#ae4d05') return 'engaged';
      if (value.includes('0,88,203') || value === '#0058cb') return 'pending';
      if (value.includes('200,149,44') || value === '#c8952c') return 'actual';
      if (value.includes('100,124,180') || value === '#647cb4') return 'available';
      return '';
    };
    graph.querySelectorAll('.Chart__node svg path[fill]').forEach(path => {
      const series = path.dataset.ocSeries || identify(path.getAttribute('fill'));
      if (!series) return;
      path.dataset.ocSeries = series;
      let color = colors[series];
      if (series === 'available') {
        const shape = path.getAttribute('d') || '';
        const points = Array.from(shape.matchAll(/[ML]\s*(-?[\d.]+)\s+(-?[\d.]+)/g));
        if (!/[Aa]/.test(shape) && points.length >= 3) {
          const delta = Number(points[2][2]) - Number(points[0][2]);
          color = Math.abs(delta) < .2 ? colors.neutral : delta < 0 ? colors.positive : colors.negative;
        } else color = colors.positive;
      }
      path.style.setProperty('fill', color, 'important');
    });
    const chart = graph.querySelector('.Chart__node');
    if (chart) chart.title = 'Cliquez sur un libellé de la légende pour afficher ou masquer la série.';
  }

  function colorYconsdepAmounts(transaction) {
    transaction.querySelectorAll('.grid__body tr').forEach(row => {
      const cell = row.cells?.[row.cells.length - 1];
      if (!cell) return;
      const amount = Number(cell.textContent.replace(/[€\s\u00a0\u202f]/g, '').replace(',', '.'));
      cell.classList.remove('oc-amount-positive', 'oc-amount-negative', 'oc-amount-zero');
      if (!Number.isFinite(amount)) return;
      cell.classList.add(amount > 0 ? 'oc-amount-positive' : amount < 0 ? 'oc-amount-negative' : 'oc-amount-zero');
    });
  }

  function markYconsdepUpdating(container, config = situationConfig(container)) {
    if (!container) return;
    if (config) container.classList.add(config.loading);
    clearTimeout(yconsdepLoadTimers.get(container));
    yconsdepLoadTimers.set(container, setTimeout(() => {
      if (!container.isConnected || (config && container.querySelector(`.Transaction[data-mnemo="${config.cgr}"][data-oc-tree-busy="true"]`))) return;
      if (config) container.classList.remove(config.loading);
      updateYconsdepScope(container, config);
    }, 700));
  }

  function updateYconsdepScope(container, config = situationConfig(container)) {
    if (!container || !config) return;
    const cgr = container.querySelector(`.Transaction[data-mnemo="${config.cgr}"]`);
    const graph = container.querySelector('.Transaction[data-mnemo="OECGHI"]');
    if (!graph) return;
    let scope = graph.querySelector('.oc-yconsdep-scope');
    const header = graph.querySelector(':scope > .transaction-contain__header .transaction__title');
    if (header && !scope) {
      scope = document.createElement('span'); scope.className = 'oc-yconsdep-scope'; header.append(scope);
    }
    const path = cgr ? selectedCgrPath(cgr) : '';
    if (scope) { scope.textContent = path; scope.title = path; }
    let status = graph.querySelector('.oc-graph-status');
    const headerRight = graph.querySelector(':scope > .transaction-contain__header .transaction__header-right');
    if (headerRight && !status) {
      status = document.createElement('span'); status.className = 'oc-graph-status'; status.setAttribute('role', 'status'); headerRight.prepend(status);
    }
    const hasGraph = !!graph.querySelector('.Chart__node svg');
    if (status) status.textContent = container.classList.contains(config.loading) ? 'Mise à jour…' : hasGraph ? '' : 'Sélectionnez une ligne CGR';
    colorYconsdepChart(graph);
  }

  function enhanceYconsdep() {
    if (!preferences.enabled) {
      document.querySelectorAll('.oc-tree-actions,.oc-situation-filter-toggle,.oc-yconsdep-splitter,.oc-yconsdep-scope,.oc-graph-status').forEach(element => element.remove());
      document.querySelectorAll('.oc-yconsdep-advanced,.oc-yconsrec-advanced').forEach(element => element.classList.remove('oc-yconsdep-advanced', 'oc-yconsrec-advanced'));
      document.querySelectorAll('.Container.oc-yconsdep-filters-collapsed,.Container.oc-yconsdep-advanced-open,.Container.oc-yconsdep-graph-below,.Container.oc-yconsrec-filters-collapsed,.Container.oc-yconsrec-advanced-open,.Container.oc-yconsrec-graph-below').forEach(container => container.classList.remove('oc-yconsdep-filters-collapsed', 'oc-yconsdep-advanced-open', 'oc-yconsdep-graph-below', 'oc-yconsdep-loading', 'oc-yconsrec-filters-collapsed', 'oc-yconsrec-advanced-open', 'oc-yconsrec-graph-below', 'oc-yconsrec-loading'));
      return;
    }
    Object.values(situationConfigs).forEach(config => {
      document.querySelectorAll(`.Transaction[data-mnemo="${config.code}"] input[data-id-field="WAFFGHR"],.Transaction[data-mnemo="${config.code}"] input[data-test-id$="|WAFFGHR"]`).forEach(checkbox => {
        const container = checkbox.closest('.Container');
        if (container && !observedYconsdepContainers.has(container)) {
          observedYconsdepContainers.add(container);
          yconsdepResizeObserver.observe(container);
          container.classList.toggle(config.graphBelow, container.clientWidth >= 900 && container.clientHeight >= 760);
        }
        if (container) {
          addYconsdepFilterToggle(checkbox.closest('.Transaction'), container, config);
          addYconsdepSplitters(container, config);
          updateYconsdepScope(container, config);
        }
        if (initializedGraphCheckboxes.has(checkbox)) return;
        initializedGraphCheckboxes.add(checkbox);
        if (!checkbox.checked) checkbox.closest('label')?.click();
      });
      document.querySelectorAll(`.Transaction[data-mnemo="${config.cgr}"]`).forEach(transaction => addCgrTreeActions(transaction));
      document.querySelectorAll(`.Transaction[data-mnemo="${config.amounts}"]`).forEach(transaction => colorYconsdepAmounts(transaction));
    });
  }

  document.addEventListener('click', event => {
    const row = event.target.closest?.('.Transaction:is([data-mnemo="OBCHCGB"],[data-mnemo="OBCHCGR"]) .grid__body tr');
    if (row) {
      const container = row.closest('.Container');
      const config = situationConfig(container);
      markYconsdepUpdating(container, config);
      setTimeout(() => updateYconsdepScope(container, config), 80);
    }
  }, true);
  document.addEventListener('tap', event => {
    const row = event.target.closest?.('.Transaction:is([data-mnemo="OBCHCGB"],[data-mnemo="OBCHCGR"]) .grid__body tr');
    if (row) {
      const container = row.closest('.Container');
      const config = situationConfig(container);
      markYconsdepUpdating(container, config);
      setTimeout(() => updateYconsdepScope(container, config), 80);
    }
  }, true);

  const ycrcptInitialPeriods = new WeakMap();
  const initializedYcrcptWindows = new WeakSet();
  function normalizedHeader(cell) {
    return cell?.textContent.replace(/[↑↓]/g, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('fr-FR') || '';
  }
  function parseLocalizedAmount(value) {
    const cleaned = String(value || '').replace(/[€\s\u00a0\u202f]/g, '').replace(/[^\d,.-]/g, '').replace(/\.(?=.*[,.])/g, '').replace(',', '.');
    const amount = Number(cleaned);
    return Number.isFinite(amount) ? amount : 0;
  }
  function ycrcptMainGrid(transaction) {
    return Array.from(transaction.querySelectorAll('.Records-grid')).find(grid =>
      Array.from(grid.querySelectorAll('.grid__header td')).some(cell => normalizedHeader(cell) === 'solde débit')
    );
  }
  function setYcrcptPeriod(transaction, start, end) {
    setNativeInputValue(transaction.querySelector('input[data-test-id="BQRYOCPIE|WPERDEB"]'), start);
    setNativeInputValue(transaction.querySelector('input[data-test-id="BQRYOCPIE|WPERFIN"]'), end);
  }
  function submitYcrcptSearch(transaction) {
    const submit = transaction.querySelector('.QuickSearch__right-part button[data-action-name="QRY_SUBMIT"]');
    if (submit) requestAnimationFrame(() => tap(submit));
  }
  function ensureYcrcptWindowWidth(transaction) {
    const windowEl = transaction.closest('.window');
    const workspace = document.querySelector('#transactionsSpace');
    if (!windowEl || !workspace || initializedYcrcptWindows.has(windowEl)) return;
    initializedYcrcptWindows.add(windowEl);
    const rect = windowEl.getBoundingClientRect();
    const workspaceRect = workspace.getBoundingClientRect();
    const targetWidth = Math.min(1020, Math.max(rect.width, workspaceRect.right - rect.left));
    if (rect.width < targetWidth - 1) {
      windowEl.style.width = `${Math.round(targetWidth)}px`;
      window.dispatchEvent(new Event('resize'));
    }
  }
  function ycrcptButton(label, title = label) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'oc-ycrcpt-button'; button.textContent = label;
    button.title = title; button.setAttribute('aria-label', title);
    return button;
  }
  function addYcrcptPeriodActions(transaction) {
    const start = transaction.querySelector('input[data-test-id="BQRYOCPIE|WPERDEB"]');
    const end = transaction.querySelector('input[data-test-id="BQRYOCPIE|WPERFIN"]');
    const form = start?.closest('.form');
    if (!start || !end || !form) return;
    if (!ycrcptInitialPeriods.has(transaction) && start.value && end.value) ycrcptInitialPeriods.set(transaction, { start: start.value, end: end.value });
    if (form.querySelector(':scope > .oc-ycrcpt-period-actions')) return;
    const actions = document.createElement('span'); actions.className = 'oc-ycrcpt-period-actions';
    const exercise = ycrcptButton('Exercice', 'Restaurer la période proposée à l’ouverture');
    const since = ycrcptButton('Tous exercices', 'Afficher tous les exercices depuis 2020');
    exercise.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      const initial = ycrcptInitialPeriods.get(transaction);
      if (initial) {
        setYcrcptPeriod(transaction, initial.start, initial.end);
        submitYcrcptSearch(transaction);
      }
    });
    since.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      setYcrcptPeriod(transaction, '01/01/2020', `31/12/${new Date().getFullYear()}`);
      submitYcrcptSearch(transaction);
    });
    actions.append(exercise, since); form.append(actions);
  }
  function ycrcptColumns(grid) {
    const headers = Array.from(grid.querySelectorAll('.grid__header td')).map(normalizedHeader);
    return {
      due: headers.indexOf("date d'échéance"), debit: headers.indexOf('solde débit'), credit: headers.indexOf('solde crédit'),
      amountDebit: headers.indexOf('montant débit'), amountCredit: headers.indexOf('montant crédit')
    };
  }
  function updateYcrcpt(transaction) {
    const grid = ycrcptMainGrid(transaction);
    if (!grid) return;
    const columns = ycrcptColumns(grid);
    if (columns.debit < 0 || columns.credit < 0) return;
    const rows = Array.from(grid.querySelectorAll('.grid__body tbody tr'));
    const filterActive = transaction.dataset.ocYcrcptUnsettled === 'true';
    let displayed = 0, unsettled = 0, debitTotal = 0, creditTotal = 0;
    rows.forEach(row => {
      const cells = row.cells;
      if (!cells?.length) return;
      const debit = parseLocalizedAmount(cells[columns.debit]?.textContent);
      const credit = parseLocalizedAmount(cells[columns.credit]?.textContent);
      const isUnsettled = Math.abs(debit) >= .005 || Math.abs(credit) >= .005;
      row.classList.toggle('oc-ycrcpt-sold', !isUnsettled);
      row.classList.toggle('oc-ycrcpt-filtered', filterActive && !isUnsettled);
      row.querySelectorAll('.oc-ycrcpt-balance-first,.oc-ycrcpt-balance-last').forEach(cell => cell.classList.remove('oc-ycrcpt-balance-first', 'oc-ycrcpt-balance-last'));
      cells[columns.debit]?.classList.add('oc-ycrcpt-balance', 'oc-ycrcpt-balance-first');
      cells[columns.credit]?.classList.add('oc-ycrcpt-balance', 'oc-ycrcpt-balance-last');
      cells[columns.amountDebit]?.classList.add('oc-ycrcpt-amount');
      cells[columns.amountCredit]?.classList.add('oc-ycrcpt-amount');
      if (!filterActive || isUnsettled) {
        displayed++;
        if (isUnsettled) unsettled++;
        debitTotal += debit; creditTotal += credit;
      }
    });
    const controls = grid.querySelector('.oc-ycrcpt-controls');
    const toggle = controls?.querySelector('.oc-ycrcpt-unsettled');
    if (toggle) {
      const label = filterActive ? 'Toutes les pièces' : 'Non soldées';
      if (toggle.textContent !== label) toggle.textContent = label;
      toggle.setAttribute('aria-pressed', String(filterActive));
      toggle.classList.toggle('is-active', filterActive);
    }
    const pageText = grid.querySelector('.pagination .page-number')?.textContent || '';
    const partial = /Page\s*:\s*\d+\s*\/\s*([2-9]|\d{2,})/i.test(pageText);
    const format = value => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(value);
    const summary = controls?.querySelector('.oc-ycrcpt-summary');
    if (summary) {
      const text = `${displayed} pièce${displayed > 1 ? 's' : ''} · ${unsettled} non soldée${unsettled > 1 ? 's' : ''} · Soldes ${format(debitTotal)} D / ${format(creditTotal)} C${partial ? ' · lignes chargées' : ''}`;
      if (summary.textContent !== text) summary.textContent = text;
      summary.title = partial ? 'Récapitulatif limité aux lignes chargées dans la page courante' : 'Récapitulatif des résultats affichés';
    }
  }
  function addYcrcptControls(transaction) {
    const grid = ycrcptMainGrid(transaction);
    const tools = grid?.querySelector(':scope > .tools');
    if (!grid || !tools) return;
    let controls = tools.querySelector(':scope > .oc-ycrcpt-controls');
    if (!controls) {
      controls = document.createElement('span'); controls.className = 'oc-ycrcpt-controls';
      const summary = document.createElement('span'); summary.className = 'oc-ycrcpt-summary';
      const unsettled = ycrcptButton('Non soldées', 'Afficher uniquement les pièces dont le solde débiteur ou créditeur est différent de zéro');
      unsettled.classList.add('oc-ycrcpt-unsettled'); unsettled.setAttribute('aria-pressed', 'false');
      unsettled.addEventListener('click', event => {
        event.preventDefault(); event.stopPropagation();
        transaction.dataset.ocYcrcptUnsettled = String(transaction.dataset.ocYcrcptUnsettled !== 'true');
        updateYcrcpt(transaction);
      });
      const reset = ycrcptButton('Réinitialiser', 'Restaurer la période d’exercice et afficher toutes les pièces');
      reset.addEventListener('click', event => {
        event.preventDefault(); event.stopPropagation();
        const initial = ycrcptInitialPeriods.get(transaction);
        if (initial) setYcrcptPeriod(transaction, initial.start, initial.end);
        transaction.dataset.ocYcrcptUnsettled = 'false';
        updateYcrcpt(transaction);
      });
      controls.append(summary, unsettled, reset);
      const right = tools.querySelector(':scope > .flexline:not(.tools--left-part)');
      tools.insertBefore(controls, right || null);
    }
    updateYcrcpt(transaction);
  }
  function enhanceYcrcpt() {
    if (!preferences.enabled) {
      document.querySelectorAll('.oc-ycrcpt-period-actions,.oc-ycrcpt-controls').forEach(element => element.remove());
      document.querySelectorAll('.Transaction[data-mnemo="YCRCPT"] .grid__body tr').forEach(row => row.classList.remove('oc-ycrcpt-sold', 'oc-ycrcpt-overdue', 'oc-ycrcpt-filtered'));
      return;
    }
    document.querySelectorAll('.Transaction[data-mnemo="YCRCPT"]').forEach(transaction => {
      ensureYcrcptWindowWidth(transaction);
      addYcrcptPeriodActions(transaction);
      addYcrcptControls(transaction);
    });
  }

  /* Accueil YMENACC : mise en page compacte des actions natives.
     Le module ne clone, ne remplace et ne déclenche aucun contrôle métier. */
  const ymenactStates = new WeakMap();
  const ymenactObservedHomes = new WeakSet();
  const YMENACT_CLASSES = ['oc-yma-domain', 'oc-yma-subtitle', 'oc-yma-task', 'oc-yma-count'];

  function observeYmenactVisibility(home) {
    if (ymenactObservedHomes.has(home)) return;
    ymenactObservedHomes.add(home);
    let queued = false;
    const nativeClasses = value => (value || '').split(/\s+/).filter(name => name && !name.startsWith('oc-')).sort().join(' ');
    const visibilityStyle = (value, geometry = false) => {
      const style = document.createElement('div').style;
      style.cssText = value || '';
      return [style.display, style.visibility, ...(geometry ? [style.left, style.top, style.width, style.height, style.overflow, style.overflowX] : [])].join('|');
    };
    new MutationObserver(mutations => {
      let changed = false;
      mutations.forEach(mutation => {
        const value = mutation.target.getAttribute(mutation.attributeName);
        if (mutation.attributeName === 'hidden') { changed ||= mutation.oldValue !== value; return; }
        if (mutation.attributeName === 'class') { changed ||= nativeClasses(mutation.oldValue) !== nativeClasses(value); return; }
        const form = mutation.target.closest('.Transaction[data-mnemo="YMENACT"] .form');
        const geometry = form && mutation.target !== form;
        const hostGeometry = !!mutation.target.querySelector(':scope > .Transaction[data-mnemo="YMENACT"]');
        const different = visibilityStyle(mutation.oldValue, geometry || hostGeometry) !== visibilityStyle(value, geometry || hostGeometry);
        if (different && geometry) ymenactStates.delete(form);
        changed ||= different;
      });
      if (!changed || queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; enhanceYmenact(); });
    }).observe(home, { attributes: true, attributeOldValue: true, subtree: true, attributeFilter: ['hidden', 'style', 'class'] });
  }

  function ymenactIsVisible(element) {
    for (let node = element; node instanceof Element; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (node.hidden || style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false;
    }
    return true;
  }

  function ymenactBox(element) {
    const rect = element?.getBoundingClientRect?.();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return null;
    return rect;
  }

  function ymenactText(element) {
    return (element?.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function ymenactPrepareHostHeight(host) {
    if (!host) return;
    const inlineHeight = host.style.getPropertyValue('height').trim();
    if (!inlineHeight || (!inlineHeight.includes('%') && host.getBoundingClientRect().height >= 40)) return;
    host.dataset.ocYmenactHeightPrepared = 'true';
    if (!host.dataset.ocYmenactOriginalHeight) host.dataset.ocYmenactOriginalHeight = inlineHeight;
    host.style.removeProperty('height');
  }

  function ymenactRestoreHostHeight(form) {
    const host = form.closest('.Transaction[data-mnemo="YMENACT"]')?.parentElement;
    if (!host) return;
    const originalHeight = host.dataset.ocYmenactOriginalHeight;
    if (originalHeight && !host.style.getPropertyValue('height')) host.style.setProperty('height', originalHeight);
    delete host.dataset.ocYmenactOriginalHeight;
    delete host.dataset.ocYmenactHeightPrepared;
  }

  function ymenactEnableResize(host) {
    const handle = host?.querySelector('.Transaction[data-mnemo="YMENACT"] .Resizing__bottom-resize');
    if (!handle || handle.dataset.ocYmenactResize === 'true') return;
    handle.dataset.ocYmenactResize = 'true';
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !host.classList.contains('oc-ymenact-host-enhanced')) return;
      const startY = event.clientY;
      const startHeight = host.getBoundingClientRect().height;
      const maxHeight = Math.max(140, window.innerHeight - host.getBoundingClientRect().top - 12);
      const move = moveEvent => {
        const height = Math.max(140, Math.min(maxHeight, startHeight + moveEvent.clientY - startY));
        host.style.setProperty('height', `${Math.round(height)}px`);
      };
      const stop = () => {
        document.removeEventListener('pointermove', move, true);
        document.removeEventListener('pointerup', stop, true);
        document.removeEventListener('pointercancel', stop, true);
        document.documentElement.classList.remove('oc-yma-resizing');
      };
      event.preventDefault();
      document.documentElement.classList.add('oc-yma-resizing');
      document.addEventListener('pointermove', move, true);
      document.addEventListener('pointerup', stop, true);
      document.addEventListener('pointercancel', stop, true);
    }, true);
  }

  function ymenactClear(form, fallback = false) {
    clearTimeout(homeTimers.get(form));
    homeSize.unobserve(form);
    const host = form.closest('.Transaction[data-mnemo="YMENACT"]')?.parentElement;
    host?.classList.remove('oc-ymenact-host-enhanced');
    host?.style.removeProperty('--oc-yma-panel-height');
    form.classList.remove('oc-ymenact-enhanced');
    form.style.removeProperty('--oc-yma-columns');
    form.style.removeProperty('--oc-yma-total-rows');
    form.querySelectorAll(':scope > .oc-yma-domain,:scope > .oc-yma-subtitle,:scope > .oc-yma-task,:scope > .oc-yma-count').forEach(element => {
      element.classList.remove(...YMENACT_CLASSES);
      element.classList.remove('oc-has-tasks','oc-zero');
      delete element.dataset.ocDomain;
      element.style.removeProperty('--oc-yma-column');
      element.style.removeProperty('--oc-yma-row');
      element.style.removeProperty('--oc-yma-row-start');
      element.style.removeProperty('--oc-yma-row-end');
    });
    form.dataset.ocYmenactState = fallback ? 'native' : 'pending';
    if (fallback) ymenactStates.delete(form);
  }

  // Certains compteurs ordonnateur répètent leur identifiant dans un label
  // sans largeur. Conserver la vue native au moindre libellé potentiellement lisible.
  function ymenactHasLabel(element) {
    return Array.from(element.querySelectorAll(':scope > .secondary-block')).some(label => {
      const text = ymenactText(label);
      if (!text) return false;
      return !label.matches('label') || text !== element.dataset.idField ||
        label.childElementCount > 0 || label.style.width !== '0px' ||
        label.getBoundingClientRect().width !== 0 ||
        !['hidden', 'clip'].includes(getComputedStyle(label).overflowX);
    });
  }

  function ymenactSignature(form) {
    return Array.from(form.children).map(element => [
      element.tagName,
      element.getAttribute('data-id-field') || '',
      element.hidden ? 'hidden' : '',
      element.style.getPropertyValue('display'),
      element.style.getPropertyValue('visibility'),
      ymenactIsVisible(element) ? 'visible' : 'masked',
      Array.from(element.querySelectorAll('[hidden],[style]')).map(child =>
        `${child.hidden ? 'hidden' : ''}:${child.style.display}:${child.style.visibility}`).join(','),
      element.matches('.group--framed,.Text,button.Button') ? ymenactText(element) : '',
      element.matches('.InputStringRia') && ymenactText(element.querySelector(':scope > .secondary-block')),
      element.querySelector?.('input[readonly][data-format-type="number"]') ? 'count' : ''
    ].join(':')).join('|');
  }

  function ymenactGroupFor(rect, domains) {
    const center = rect.left + rect.width / 2;
    const inside = domains.filter(domain => center >= domain.rect.left && center <= domain.rect.right);
    if (inside.length === 1) return inside[0];
    const candidates = domains.filter(domain => center >= domain.rect.left - 28 && center <= domain.rect.right + 28);
    return candidates.length === 1 ? candidates[0] : null;
  }

  function analyzeYmenact(form) {
    ymenactClear(form, false);
    const direct = Array.from(form.children);
    const domains = direct
      .filter(element => element.matches('.group--framed') && ymenactText(element))
      .map(element => ({ element, label: ymenactText(element), rect: ymenactBox(element), items: [] }))
      .filter(item => item.rect)
      .sort((a, b) => a.rect.left - b.rect.left);
    const buttons = direct
      .filter(element => element.matches('button.Button') && ymenactText(element))
      .map(element => ({ element, rect: ymenactBox(element), kind: 'task' }))
      .filter(item => item.rect);
    const counters = direct
      .filter(element => element.matches('.InputStringRia'))
      .map(element => ({ element, input: element.querySelector('input[readonly][data-format-type="number"]') }))
      .map(item => ({ ...item, rect: ymenactBox(item.input) }))
      .filter(item => item.input && item.rect);
    const subtitles = direct
      .filter(element => element.matches('.Text') && ymenactText(element))
      .map(element => ({ element, rect: ymenactBox(element), kind: 'subtitle' }))
      .filter(item => item.rect);

    if (!domains.length || domains.length > 6 || !buttons.length || buttons.length !== counters.length) return null;
    // Les decorations compactes ne doivent jamais cacher un libelle ou une action native.
    if (counters.some(({ element }) =>
      ymenactHasLabel(element) ||
      Array.from(element.querySelectorAll('.InputString__action,.InputStringRia__required')).some(child =>
        ymenactBox(child) && (child.matches('.InputString__action') || ymenactText(child)))
    )) return null;
    if (new Set(domains.map(domain => domain.label.toLocaleUpperCase('fr'))).size !== domains.length) return null;
    for (let index = 1; index < domains.length; index++) {
      if (domains[index].rect.left - domains[index - 1].rect.left < 80) return null;
    }

    const recognized = new Set([
      ...domains.map(item => item.element), ...buttons.map(item => item.element),
      ...counters.map(item => item.element), ...subtitles.map(item => item.element)
    ]);
    // Les champs natifs peuvent avoir un conteneur de hauteur nulle et des enfants visibles.
    const unknownVisible = direct.some(element => !recognized.has(element) &&
      (ymenactBox(element) || Array.from(element.querySelectorAll('*')).some(ymenactBox)));
    if (unknownVisible) return null;

    for (const item of [...buttons, ...subtitles]) {
      const domain = ymenactGroupFor(item.rect, domains);
      if (!domain) return null;
      item.domain = domain;
      domain.items.push(item);
    }
    for (const counter of counters) {
      const domain = ymenactGroupFor(counter.rect, domains);
      if (!domain) return null;
      counter.domain = domain;
    }

    const unusedCounters = new Set(counters);
    for (const task of buttons) {
      const centerY = task.rect.top + task.rect.height / 2;
      const candidates = Array.from(unusedCounters)
        .filter(counter => counter.domain === task.domain)
        .map(counter => ({ counter, delta: Math.abs(counter.rect.top + counter.rect.height / 2 - centerY) }))
        .filter(item => item.delta <= 7)
        .sort((a, b) => a.delta - b.delta);
      if (candidates.length !== 1) return null;
      task.counter = candidates[0].counter;
      unusedCounters.delete(task.counter);
    }
    if (unusedCounters.size) return null;

    for (const domain of domains) {
      domain.items.sort((a, b) => a.rect.top - b.rect.top || (a.kind === 'subtitle' ? -1 : 1));
      if (!domain.items.some(item => item.kind === 'task')) return null;
    }
    return { signature: ymenactSignature(form), domains };
  }

  const homeTimers = new WeakMap();
  // La fenêtre OP@LE peut changer de taille sans événement resize du navigateur.
  // La hauteur explicite choisie par l'utilisateur garde priorité sur la variable.
  const homeSize = new ResizeObserver(entries => {
    for (const { target: form } of entries) {
      const state = ymenactStates.get(form);
      if (state && form.isConnected && form.classList.contains('oc-ymenact-enhanced') &&
          form.clientWidth && preferences.enabled) layoutYmenact(form, state);
    }
  });
  const homeMeasure = document.createElement('canvas').getContext('2d');
  // Ne garder que les dimensions. Les valeurs des deux champs restent dans OP@LE.
  function centerWelcome(home) {
    const form = home?.querySelector('.Transaction[data-mnemo="YMENACC"] .form');
    if (!form || !homeMeasure) return;
    const fields = new Map(Array.from(form.children, e => [e.dataset.idField, e]));
    const required = ['YLOGO','YTEXT1','YUTILCO','YTEXT2','YPROFIL','YTEXT3','YETSCO','YMENACT','QS1IMAGE01','QS1TITRE01','QS1BOUTON01'];
    const known = form.children.length === required.length && required.every(id => fields.has(id))
      && ['YUTILCO','YETSCO'].every(id => fields.get(id).querySelector('.principal-block input'));
    form.classList.toggle('oc-welcome', known);
    if (!known) return;
    let longest = 0;
    const measure = el => {
      homeMeasure.font = getComputedStyle(el).font;
      return Math.ceil(homeMeasure.measureText(el.value ?? el.textContent.trim()).width);
    };
    for (const [label, field] of [['YTEXT1','YUTILCO'],['YTEXT2','YPROFIL'],['YTEXT3','YETSCO']]) {
      const left = fields.get(label), right = fields.get(field);
      const input = right.querySelector('input');
      const l = measure(left), r = measure(input || right);
      const width = l + 5 + r;
      longest = Math.max(longest, width);
      for (const [el, offset, size] of [[left,-width/2-4,l+4],[right,width/2-r-(input?12:0),r+(input?34:8)]]) {
        el.style.setProperty('--oc-line-offset', offset+'px');
        el.style.setProperty('--oc-line-width', size+'px');
      }
    }
    form.style.setProperty('--oc-longest', longest+'px');
  }

  // Les compteurs natifs peuvent changer sans mutation DOM, même sans saisie.
  function refreshHome(form, state) {
    clearTimeout(homeTimers.get(form));
    if (!preferences.enabled || !form.isConnected || ymenactStates.get(form) !== state) return;
    if (!document.hidden && form.getClientRects().length) {
      centerWelcome(form.closest('.WindowSpace--home-window'));
      for (const domain of state.domains) for (const item of domain.items) {
        if (!item.counter) continue;
        const value = item.counter.input.value.replace(/\s/g,'');
        item.counter.element.classList.toggle('oc-zero', /^0+$/.test(value));
        item.element.classList.toggle('oc-has-tasks', Number(value) > 0);
      }
    }
    homeTimers.set(form, setTimeout(() => refreshHome(form, state), 1000));
  }

  function layoutYmenact(form, state) {
    const width = form.parentElement.clientWidth || form.closest('.WindowSpace--home-window')?.clientWidth || innerWidth;
    const count = state.domains.length;
    const columns = width >= 1060 ? Math.min(4, count) : width >= 620 ? Math.min(2, count) : 1;
    let baseRow = 1;
    for (let start = 0; start < count; start += columns) {
      const band = state.domains.slice(start, start + columns);
      const bandRows = Math.max(...band.map(domain => domain.items.length + 1));
      band.forEach((domain, offset) => {
        const column = offset + 1;
        const endRow = baseRow + domain.items.length + 1;
        domain.element.classList.add('oc-yma-domain');
        const code = domain.label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
        domain.element.dataset.ocDomain = code;
        domain.element.style.setProperty('--oc-yma-column', column);
        domain.element.style.setProperty('--oc-yma-row-start', baseRow);
        domain.element.style.setProperty('--oc-yma-row-end', endRow);
        domain.items.forEach((item, itemIndex) => {
          const row = baseRow + itemIndex + 1;
          item.element.classList.add(item.kind === 'task' ? 'oc-yma-task' : 'oc-yma-subtitle');
          item.element.dataset.ocDomain = code;
          item.element.style.setProperty('--oc-yma-column', column);
          item.element.style.setProperty('--oc-yma-row', row);
          if (item.counter) {
            item.counter.element.classList.add('oc-yma-count');
            item.counter.element.style.setProperty('--oc-yma-column', column);
            item.counter.element.style.setProperty('--oc-yma-row', row);
          }
        });
      });
      baseRow += bandRows;
    }
    form.style.setProperty('--oc-yma-columns', columns);
    form.style.setProperty('--oc-yma-total-rows', baseRow - 1);
    form.classList.add('oc-ymenact-enhanced');
    refreshHome(form, state);
    const host = form.closest('.Transaction[data-mnemo="YMENACT"]')?.parentElement;
    if (host) {
      const rows = baseRow - 1;
      // Mesure reelle : une ligne longue doit pouvoir agrandir sa rangee.
      const panelHeight = Math.ceil(form.offsetHeight) || (12 + rows * 28 + Math.max(0, rows - 1) * 4);
      host.style.setProperty('--oc-yma-panel-height', `${panelHeight}px`);
      ymenactPrepareHostHeight(host);
      host.classList.add('oc-ymenact-host-enhanced');
      ymenactEnableResize(host);
    }
    form.dataset.ocYmenactState = 'enhanced';
    homeSize.observe(form);
  }

  function enhanceYmenact() {
    document.querySelectorAll('.WindowSpace--home-window .Transaction[data-mnemo^="YMEN"] .form > button.Button').forEach(button => {
      const mnemonic = button.closest('.Transaction')?.dataset.mnemo;
      const excluded = ['YMENACC', 'YMENBUD', 'YMENREC', 'YMENDEP', 'YMENCPT', 'YMENTSV', 'YMENACT'].includes(mnemonic);
      const height = button.style.getPropertyValue('height').trim();
      const tall = /^\d+(?:\.\d+)?px$/.test(height) && parseFloat(height) >= 32;
      button.classList.toggle('oc-home-compact-button', preferences.enabled && !excluded && tall);
      // Un libelle exceptionnel ne doit pas empieter sur la rangee native suivante.
      if (button.classList.contains('oc-home-compact-button') && ymenactIsVisible(button) && button.getBoundingClientRect().height > parseFloat(height)) {
        button.classList.remove('oc-home-compact-button');
      }
    });
    // La geometrie commune de l'accueil n'est autorisee qu'apres validation du menu.
    // Un profil ou sous-ecran inconnu conserve l'ensemble de ses conteneurs natifs.
    document.querySelectorAll('.WindowSpace--home-window').forEach(home => {
      observeYmenactVisibility(home);
      if (!preferences.enabled || !Array.from(home.querySelectorAll('.Transaction[data-mnemo="YMENACT"] .form')).some(ymenactIsVisible)) {
        home.classList.remove('oc-home-layout');
      }
    });
    document.querySelectorAll('.Transaction[data-mnemo="YMENACT"] .form').forEach(form => {
      const home = form.closest('.WindowSpace--home-window');
      const otherScreen = home && Array.from(home.querySelectorAll('.Transaction[data-mnemo]')).some(transaction =>
        !['YMENACC', 'YMENBUD', 'YMENREC', 'YMENDEP', 'YMENCPT', 'YMENTSV', 'YMENACT'].includes(transaction.dataset.mnemo) && ymenactIsVisible(transaction));
      if (!preferences.enabled || !ymenactIsVisible(form) || otherScreen) {
        home?.classList.remove('oc-home-layout');
        ymenactClear(form, false);
        ymenactRestoreHostHeight(form);
        ymenactStates.delete(form);
        return;
      }
      const signature = ymenactSignature(form);
      let state = ymenactStates.get(form);
      if (!state || state.signature !== signature) {
        home?.classList.remove('oc-home-layout');
        ymenactRestoreHostHeight(form);
        state = analyzeYmenact(form);
        if (!state) {
          ymenactClear(form, true);
          return;
        }
        ymenactStates.set(form, state);
      }
      home?.classList.add('oc-home-layout');
      layoutYmenact(form, state);
    });
  }

  /* Sous-menus de l'accueil : moteur générique et réversible.
     Il conserve les contrôles natifs et abandonne la présentation au moindre
     élément visible qui ne peut pas être rattaché sans ambiguïté. */
  const ymenSubmenuStates = new WeakMap();
  const YMEN_SUBMENU_EXCLUDED = new Set(['YMENACC', 'YMENBUD', 'YMENREC', 'YMENDEP', 'YMENCPT', 'YMENTSV', 'YMENACT']);
  const YMEN_SUBMENU_CLASSES = ['oc-ysmenu-title', 'oc-ysmenu-group', 'oc-ysmenu-section', 'oc-ysmenu-subtitle', 'oc-ysmenu-task', 'oc-ysmenu-count', 'oc-ysmenu-field'];

  function ymenSubmenuHost(form) {
    return form.closest('.Transaction[data-mnemo]')?.parentElement || null;
  }

  function clearYmenSubmenu(form, fallback = false) {
    const host = ymenSubmenuHost(form);
    host?.classList.remove('oc-ysmenu-host-enhanced');
    host?.style.removeProperty('--oc-ysmenu-panel-height');
    form.classList.remove('oc-ysmenu-enhanced', 'oc-ysmenu-plain');
    form.style.removeProperty('--oc-ysmenu-columns');
    form.querySelectorAll(':scope > .oc-ysmenu-title,:scope > .oc-ysmenu-group,:scope > .oc-ysmenu-section,:scope > .oc-ysmenu-subtitle,:scope > .oc-ysmenu-task,:scope > .oc-ysmenu-count,:scope > .oc-ysmenu-field').forEach(element => {
      element.classList.remove(...YMEN_SUBMENU_CLASSES);
      ['--oc-ysmenu-column', '--oc-ysmenu-row', '--oc-ysmenu-row-start', '--oc-ysmenu-row-end'].forEach(property => element.style.removeProperty(property));
    });
    form.dataset.ocYmenSubmenuState = fallback ? 'native' : 'pending';
    if (fallback) ymenSubmenuStates.delete(form);
  }

  function ymenSubmenuSignature(form) {
    return Array.from(form.children).map(element => [
      element.tagName,
      element.getAttribute('data-id-field') || '',
      element.matches('.group--framed,.Text,button.Button') ? ymenactText(element) : '',
      element.matches('.InputStringRia') ? (element.querySelector('input[readonly][data-format-type="number"]') ? 'count' : 'field') : ''
    ].join(':')).join('|');
  }

  function ymenSubmenuChildBox(element) {
    const boxes = Array.from(element.querySelectorAll(':scope > .secondary-block,:scope > .principal-block,input')).map(ymenactBox).filter(Boolean);
    if (!boxes.length) return null;
    const left = Math.min(...boxes.map(box => box.left));
    const top = Math.min(...boxes.map(box => box.top));
    const right = Math.max(...boxes.map(box => box.right));
    const bottom = Math.max(...boxes.map(box => box.bottom));
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  function ymenSubmenuContainerFor(rect, groups) {
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const candidates = groups.filter(group =>
      centerX >= group.rect.left - 5 && centerX <= group.rect.right + 5 &&
      centerY >= group.rect.top - 5 && centerY <= group.rect.bottom + 5
    ).sort((a, b) => a.rect.width * a.rect.height - b.rect.width * b.rect.height);
    if (!candidates.length) return null;
    if (candidates.length > 1 && Math.abs(candidates[0].rect.width * candidates[0].rect.height - candidates[1].rect.width * candidates[1].rect.height) < 4) return null;
    return candidates[0];
  }

  function ymenSubmenuGroupContains(outer, inner) {
    return outer !== inner && inner.rect.left >= outer.rect.left - 5 && inner.rect.right <= outer.rect.right + 5 &&
      inner.rect.top >= outer.rect.top - 5 && inner.rect.bottom <= outer.rect.bottom + 5;
  }

  function analyzeYmenSubmenu(form) {
    clearYmenSubmenu(form, false);
    const direct = Array.from(form.children);
    const groups = direct.filter(element => element.matches('.group--framed') && ymenactText(element))
      .map(element => ({ element, rect: ymenactBox(element), items: [] })).filter(item => item.rect)
      .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
    const buttons = direct.filter(element => element.matches('button.Button') && ymenactText(element))
      .map(element => ({ element, rect: ymenactBox(element), kind: 'task' })).filter(item => item.rect);
    const texts = direct.filter(element => element.matches('.Text') && ymenactText(element))
      .map(element => ({ element, rect: ymenactBox(element), kind: 'subtitle' })).filter(item => item.rect);
    const inputItems = direct.filter(element => element.matches('.InputStringRia')).map(element => {
      const input = element.querySelector('input');
      const rect = input ? ymenSubmenuChildBox(element) : null;
      return { element, input, rect, kind: input?.matches('[readonly][data-format-type="number"]') ? 'count' : 'field' };
    }).filter(item => item.input && item.rect);
    const counters = inputItems.filter(item => item.kind === 'count');
    const fields = inputItems.filter(item => item.kind === 'field');
    if (!buttons.length || groups.length > 20 || buttons.length > 60) return null;
    const recognized = new Set([...groups.map(item => item.element), ...buttons.map(item => item.element), ...texts.map(item => item.element), ...direct.filter(element => element.matches('.InputStringRia'))]);
    if (direct.some(element => !recognized.has(element) && ymenactBox(element))) return null;

    let title = null;
    if (groups.length) {
      const top = Math.min(...groups.map(group => group.rect.top));
      const titleCandidates = texts.filter(item => item.rect.bottom <= top + 5);
      if (titleCandidates.length > 1) return null;
      title = titleCandidates[0] || null;
      for (const item of [...buttons, ...texts.filter(candidate => candidate !== title), ...fields, ...counters]) {
        const group = ymenSubmenuContainerFor(item.rect, groups);
        if (!group) return null;
        item.group = group;
        if (item.kind === 'count') continue;
        group.items.push(item);
      }
      const unusedCounters = new Set(counters);
      for (const task of buttons) {
        const centerY = task.rect.top + task.rect.height / 2;
        const matches = Array.from(unusedCounters).filter(counter => counter.group === task.group)
          .map(counter => ({ counter, delta: Math.abs(counter.rect.top + counter.rect.height / 2 - centerY) }))
          .filter(item => item.delta <= 12).sort((a, b) => a.delta - b.delta);
        if (matches.length && (matches.length === 1 || matches[0].delta + 2 < matches[1].delta)) {
          task.counter = matches[0].counter;
          unusedCounters.delete(task.counter);
        }
      }
      if (unusedCounters.size) return null;
      groups.forEach(group => {
        group.parent = groups.filter(candidate => ymenSubmenuGroupContains(candidate, group))
          .sort((a, b) => a.rect.width * a.rect.height - b.rect.width * b.rect.height)[0] || null;
        group.items.sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);
      });
      const topGroups = groups.filter(group => !group.parent);
      for (const topGroup of topGroups) {
        const descendants = groups.filter(group => {
          let current = group.parent;
          while (current && current !== topGroup) current = current.parent;
          return current === topGroup;
        });
        topGroup.rows = [
          ...topGroup.items,
          ...descendants.flatMap(group => [{ element: group.element, rect: group.rect, kind: 'section' }, ...group.items])
        ].sort((a, b) => a.rect.top - b.rect.top || (a.kind === 'section' ? -1 : 1) || a.rect.left - b.rect.left);
      }
      groups.topGroups = topGroups;
    } else {
      if (texts.length > 1 || inputItems.length) return null;
      title = texts[0] || null;
    }
    return { signature: ymenSubmenuSignature(form), groups: groups.topGroups || groups, buttons, title, plain: !groups.length };
  }

  function setYmenSubmenuPosition(element, className, column, row, rowEnd = null) {
    element.classList.add(className);
    element.style.setProperty('--oc-ysmenu-column', column);
    if (rowEnd == null) element.style.setProperty('--oc-ysmenu-row', row);
    else {
      element.style.setProperty('--oc-ysmenu-row-start', row);
      element.style.setProperty('--oc-ysmenu-row-end', rowEnd);
    }
  }

  function layoutYmenSubmenu(form, state) {
    clearYmenSubmenu(form, false);
    const width = form.parentElement.clientWidth || form.closest('.WindowSpace--home-window')?.clientWidth || innerWidth;
    const mnemonic = form.closest('.Transaction[data-mnemo]')?.dataset.mnemo || '';
    const isClosure = mnemonic === 'YMENRECR' || mnemonic === 'YMENDEC';
    const wanted = isClosure ? (width >= 700 ? 2 : 1) : (width >= 1180 ? 4 : width >= 700 ? 2 : 1);
    const columns = state.plain ? Math.min(wanted, Math.max(1, Math.ceil(Math.sqrt(state.buttons.length)))) : Math.min(wanted, state.groups.length);
    let baseRow = state.title ? 2 : 1;
    if (state.title) setYmenSubmenuPosition(state.title.element, 'oc-ysmenu-title', '1 / -1', 1);
    if (state.plain) {
      state.buttons.forEach((item, index) => setYmenSubmenuPosition(item.element, 'oc-ysmenu-task', index % columns + 1, baseRow + Math.floor(index / columns)));
      baseRow += Math.ceil(state.buttons.length / columns);
      form.classList.add('oc-ysmenu-plain');
    } else {
      for (let start = 0; start < state.groups.length; start += columns) {
        const band = state.groups.slice(start, start + columns);
        const bandRows = Math.max(1, ...band.map(group => (group.rows || group.items).length + 1));
        band.forEach((group, offset) => {
          const column = offset + 1;
          setYmenSubmenuPosition(group.element, 'oc-ysmenu-group', column, baseRow, baseRow + bandRows);
          (group.rows || group.items).forEach((item, index) => {
            const row = baseRow + index + 1;
            const className = item.kind === 'task' ? 'oc-ysmenu-task' : item.kind === 'field' ? 'oc-ysmenu-field' : item.kind === 'section' ? 'oc-ysmenu-section' : 'oc-ysmenu-subtitle';
            setYmenSubmenuPosition(item.element, className, column, row);
            if (item.counter) setYmenSubmenuPosition(item.counter.element, 'oc-ysmenu-count', column, row);
          });
        });
        baseRow += bandRows;
      }
    }
    form.style.setProperty('--oc-ysmenu-columns', columns);
    form.classList.add('oc-ysmenu-enhanced');
    form.dataset.ocYmenSubmenuState = 'enhanced';
    const host = ymenSubmenuHost(form);
    if (host) {
      const rows = Math.max(1, baseRow - 1);
      const height = 15 + rows * 34 + Math.max(0, rows - 1) * 5;
      host.style.setProperty('--oc-ysmenu-panel-height', `${height}px`);
      host.classList.add('oc-ysmenu-host-enhanced');
    }
  }

  function enhanceYmenSubmenus() {
    const forms = document.querySelectorAll('.WindowSpace--home-window .Transaction[data-mnemo^="YMEN"] .form');
    forms.forEach(form => {
      const transaction = form.closest('.Transaction[data-mnemo]');
      if (!transaction || YMEN_SUBMENU_EXCLUDED.has(transaction.dataset.mnemo) || form.closest('.Transaction[data-mnemo]') !== transaction) return;
      if (!preferences.enabled) {
        clearYmenSubmenu(form, false);
        ymenSubmenuStates.delete(form);
        return;
      }
      const signature = ymenSubmenuSignature(form);
      let state = ymenSubmenuStates.get(form);
      if (!state || state.signature !== signature) {
        state = analyzeYmenSubmenu(form);
        if (!state) {
          clearYmenSubmenu(form, true);
          return;
        }
        ymenSubmenuStates.set(form, state);
      }
      layoutYmenSubmenu(form, state);
    });
  }

  let enhancementsQueued = false;
  let observedWorkspace = null;
  const workspaceResize = new ResizeObserver(() => scheduleEnhancements());
  function runEnhancements() {
    if (!preferencesReady) return;
    if (preferences.enabled && !theme.isConnected) document.documentElement.append(theme);
    const workspace = document.querySelector('#transactionsSpace');
    if (workspace !== observedWorkspace) {
      if (observedWorkspace) workspaceResize.unobserve(observedWorkspace);
      observedWorkspace = workspace;
      if (workspace) workspaceResize.observe(workspace);
    }
    const failed = [];
    for (const [name, action] of [
      ['iban', renderIban], ['columns', applyColVisibility], ['pdf', enhancePdfViewers],
      ['scroll', enhanceScrollCues], ['situations', enhanceYconsdep], ['tiers', enhanceYcrcpt],
      ['jobs', enhanceJobsShortcut], ['establishments', enhanceEstablishmentSwitcher], ['home', enhanceYmenact], ['windows', emitWindowLayoutState]
    ]) {
      try { action(); } catch (_) {
        failed.push(name);
        if (name === 'home') document.querySelectorAll('.WindowSpace--home-window').forEach(home => {
          home.classList.remove('oc-home-layout');
          home.querySelectorAll('.Transaction[data-mnemo="YMENACT"] .form').forEach(form => {
            try { ymenactClear(form, true); ymenactRestoreHostHeight(form); } catch (_) { /* Géométrie native laissée en place. */ }
          });
        });
      }
    }
    // Diagnostic statique : jamais d'erreur, valeur ou identité issue de la page.
    document.documentElement.setAttribute('data-opale-confort-load', failed.length ? `partial:${failed.join(',')}` : 'ready');
  }
  function scheduleEnhancements() {
    if (enhancementsQueued) return;
    enhancementsQueued = true;
    requestAnimationFrame(() => {
      enhancementsQueued = false;
      runEnhancements();
    });
  }
  new MutationObserver(scheduleEnhancements).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', () => { scheduleEnhancements(); positionEstablishmentMenu(); });
  window.addEventListener('load', scheduleEnhancements);
  window.addEventListener('pageshow', scheduleEnhancements);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) scheduleEnhancements(); });
  scheduleEnhancements();
  [120, 400, 1200].forEach(delay => setTimeout(scheduleEnhancements, delay));
})();




