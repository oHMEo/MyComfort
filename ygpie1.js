/* Analyse locale YGPIE1. Aucune donnée métier dans storage, console ou réseau. */
(() => {
  'use strict';
  const SELECTOR = '.Transaction[data-mnemo="YGPIE1"]';
  const states = new Map(), pending = new Map();
  const PAGE_GROUPS = 15;
  let enabled = false, scheduled = false;
  const messages = {
    hydration: 'Le chargement des données calculées des pièces n’est pas confirmé. L’analyse reste arrêtée ; actualisez pour réessayer.',
    labels: 'Le contenu affiché dans la grille ne correspond pas aux champs natifs après rafraîchissement. Actualisez l’analyse.',
    structure: 'Cette présentation de YGPIE1 n’est pas reconnue. L’analyse reste arrêtée.',
    balances: 'Un solde ne peut pas être lu avec certitude. L’analyse reste arrêtée.',
    volume: 'Le résultat dépasse la limite de 30 000 pièces. Réduisez la recherche OP@LE.',
    editing: 'Terminez la saisie ou le mode recherche OP@LE avant de continuer.',
    selection: 'Désélectionnez les pièces dans OP@LE avant de changer le filtre. Votre sélection reste intacte.',
    identity: 'Le choix de comptes, de dossiers ou le numéro de tiers n’est pas exploitable. Le filtre actuel est conservé.',
    partial: 'Le résultat complet n’est pas confirmé par OP@LE. Aucune analyse partielle n’est présentée.',
    stale: 'La recherche, les filtres ou les pièces ont changé. Actualisez l’analyse.',
    native: 'OP@LE n’a pas confirmé l’opération. Vérifiez le filtre natif avant de continuer.',
    closed: 'La transaction n’est plus disponible.', disabled: 'OP@LE Confort est désactivé.',
    busy: 'Une opération est déjà en cours.', restore: 'Revenez d’abord à la recherche initiale.',
    timeout: 'OP@LE ne répond pas à l’analyse. Vérifiez l’écran et actualisez.',
    empty: 'Aucun tiers ne répond à ce critère. Le filtre actuel est conservé.'
  };
  const styleText = `
    :host{all:initial;color:var(--oc-text,#20374c);font:13px/1.45 system-ui,sans-serif}
    *{box-sizing:border-box}button,select{font:inherit;color:inherit;background:var(--oc-surface,#fff);border:1px solid var(--oc-border,#839bb1);border-radius:5px;padding:5px 9px}button{cursor:pointer}button:disabled{opacity:.55;cursor:default}button:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--oc-accent,#1970b5);outline-offset:2px}[hidden]{display:none!important}
    .account-scope{margin:10px 0}.account-options{display:flex;flex-wrap:wrap;gap:6px;padding:8px;max-height:145px;overflow:auto}.account-option{display:inline-flex;align-items:center;gap:5px;padding:5px 8px;border-radius:5px;background:var(--oc-subtle,#eef3f7);cursor:pointer}.account-option input{accent-color:var(--oc-accent,#1970b5)}.account-options .account-option:has(input:checked){background:var(--oc-selected,#d7e6f2)}
    .controls{display:inline-flex;gap:6px;align-items:center;margin:2px 6px;white-space:nowrap}.controls button{font-size:12px;padding:3px 7px}.active-count{font-size:12px;font-weight:600;color:var(--oc-text,#20374c)}
    .native-filters{position:fixed;inset:auto;margin:0;padding:12px;width:min(420px,calc(100vw - 24px));max-height:min(620px,75vh);overflow:auto;border:1px solid var(--oc-border,#839bb1);border-radius:8px;background:var(--oc-surface,#fff);color:inherit;box-shadow:0 8px 30px #0004;white-space:normal}.native-filters h3{margin:0 0 8px;font-size:14px}.mode-buttons{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.mode-buttons button[aria-pressed=true]{background:var(--oc-selected,#d7e6f2);font-weight:600}.tier-search{width:100%;font:inherit;margin:10px 0;padding:7px;color:inherit;background:var(--oc-surface,#fff);border:1px solid var(--oc-border,#839bb1);border-radius:5px}.tier-chips{display:grid;gap:6px}.tier-chip{display:block;text-align:left;width:100%;border-left:5px solid var(--tier-tint,#8ebde0);white-space:normal}.tier-chip[aria-pressed=true]{background:var(--oc-selected,#d7e6f2)}.tier-chip small{display:block;color:var(--oc-muted,#5a7186)}.feedback{font-size:12px;margin:6px 0}.primary{background:var(--oc-selected,#d7e6f2);font-weight:600}
    dialog{position:fixed;inset:24px auto auto 24px;margin:0;width:min(1050px,calc(100vw - 48px));height:min(760px,calc(100vh - 48px));min-width:min(360px,calc(100vw - 48px));min-height:240px;max-width:calc(100vw - 16px)!important;max-height:calc(100vh - 16px)!important;resize:both;overflow:auto;padding:0;background:var(--oc-surface,#fff);color:inherit;border:1px solid var(--oc-border,#839bb1);border-radius:9px;box-shadow:0 12px 45px #0005}
    dialog::backdrop{background:#0006}header{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--oc-border,#839bb1);cursor:move;touch-action:none}h2{font-size:17px;margin:0}.body{padding:12px 16px}.actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0}p{margin:7px 0}.scope{color:var(--oc-muted,#5a7186)}.notice[role=alert]{color:var(--oc-text,#20374c);border-left:4px solid var(--oc-accent,#1970b5);padding:6px 10px;background:var(--oc-subtle,#eef3f7)}.summary{font-weight:600}.groups{display:grid;gap:10px}details{border:1px solid var(--oc-border,#839bb1);border-left:5px solid var(--oc-accent,#477c9c);border-radius:6px;overflow:hidden}summary{padding:10px;cursor:pointer;background:var(--oc-subtle,#eef3f7)}details:nth-child(even) summary{background:var(--oc-surface,#fff)}.group-meta{display:inline-block;margin-left:12px;font-weight:400}.group-actions{padding:8px 10px}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;font:inherit}th,td{text-align:left;border-top:1px solid var(--oc-border,#cfdbe6);padding:6px 9px;vertical-align:top}th{background:var(--oc-subtle,#eef3f7)}td.amount,th.amount{text-align:right;white-space:nowrap}.pager{display:flex;gap:10px;align-items:center;margin:12px 0}.empty{padding:18px 0}footer{padding:12px 16px;border-top:1px solid var(--oc-border,#839bb1);color:var(--oc-muted,#5a7186)}@media(max-width:600px){dialog{inset:8px auto auto 8px;width:calc(100vw - 16px);height:calc(100vh - 16px)}.group-meta{display:block;margin:4px 0 0}}@media print{:host{display:none!important}}`;
  function el(tag, text, className) {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (className) e.className = className;
    return e;
  }
  function button(label, action) {
    const b = el('button', label); b.type = 'button'; b.addEventListener('click', action); return b;
  }
  function request(s, action, extra = {}) {
    const work = (s.requestQueue || Promise.resolve()).catch(() => {}).then(() => sendRequest(s, action, extra));
    s.requestQueue = work;
    return work.finally(() => { if (s.requestQueue === work) s.requestQueue = null; });
  }
  function sendRequest(s, action, extra) {
    return new Promise((resolve, reject) => {
      const id = crypto.randomUUID();
      const expire = () => { pending.delete(id); reject(Error('timeout')); };
      const timer = setTimeout(expire, 30000);
      pending.set(id, { s, resolve, reject, timer, expire, started: Date.now() });
      window.dispatchEvent(new CustomEvent('opale:ygpie1Request', { detail: JSON.stringify({ id, token: s.token, action, namesRevision: s.namesRevision, dataRevision: s.dataRevision, ...extra }) }));
    });
  }
  window.addEventListener('opale:ygpie1Response', event => {
    try {
      if (typeof event.detail !== 'string' || event.detail.length > 16000000) return;
      const q = JSON.parse(event.detail), p = pending.get(q.id);
      if (!p || q.token !== p.s.token) return;
      if (q.data?.progress && !q.error) {
        const { loaded, total } = q.data.progress;
        if (!Number.isSafeInteger(loaded) || !Number.isSafeInteger(total) || loaded < 0 || loaded > total || total > 30000) return;
        clearTimeout(p.timer);
        const remaining = 180000 - (Date.now() - p.started);
        if (remaining <= 0) { p.expire(); return; }
        p.timer = setTimeout(p.expire, Math.min(30000, remaining));
        if (q.data.working) statusFailure(p.s, 'pending');
        setNotice(p.s, `Chargement et vérification des données OP@LE : ${loaded} / ${total} pièces…`);
        return;
      }
      clearTimeout(p.timer); pending.delete(q.id);
      if (!q.error && (q.data?.analysisUpdate || q.data?.nameUpdate) && p.s.valid) {
        try { if (q.data.analysisUpdate) acceptAnalysis(p.s, q.data.analysisUpdate); else acceptNames(p.s, q.data.nameUpdate); }
        catch (_) { p.reject(Error('structure')); return; }
      }
      if (q.error) {
        if (typeof q.data?.applied === 'boolean') p.s.applied = q.data.applied;
        p.reject(Error(q.error));
      } else p.resolve(q.data);
    } catch (_) { /* Une réponse inconnue n'est jamais affichée ou exécutée. */ }
  });
  const money = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n / 100);
  function groups(rows, grouping = 'principal', accounts = null, dossiers = null) {
    if (!Array.isArray(rows) || rows.length > 30000) throw Error('structure');
    const map = new Map(), positions = new Set(), accountSet = accounts === null ? null : new Set(accounts), dossierSet = dossiers === null ? null : new Set(dossiers);
    for (const r of rows) {
      if (typeof r.tier !== 'string' || !r.tier || !Number.isSafeInteger(r.position) || positions.has(r.position) ||
          !Number.isSafeInteger(r.debit) || !Number.isSafeInteger(r.credit) ||
          ['piece', 'part', 'label', 'description', 'reference', 'account', 'responsible', 'responsibleLabel', 'dossier'].some(k => typeof r[k] !== 'string') ||
          typeof r.labelIssue !== 'boolean' || typeof r.responsibleLabelIssue !== 'boolean') throw Error('structure');
      positions.add(r.position);
      if (accountSet !== null && !accountSet.has(r.account)) continue;
      if (dossierSet !== null && !dossierSet.has(r.dossier)) continue;
      const id = grouping === 'responsible' ? r.responsible : r.tier, label = grouping === 'responsible' ? r.responsibleLabel : r.label, identityIssue = grouping === 'responsible' ? r.responsibleLabelIssue : r.labelIssue;
      if (!id) continue;
      if (!map.has(id)) map.set(id, { tier: id, label, identityIssue, rows: [], debit: 0, credit: 0, hasDebit: false, hasCredit: false });
      const g = map.get(id);
      g.label ||= label; g.identityIssue ||= identityIssue; g.rows.push(r); g.debit += r.debit; g.credit += r.credit;
      if (!Number.isSafeInteger(g.debit) || !Number.isSafeInteger(g.credit)) throw Error('balances');
      g.hasDebit ||= r.debit !== 0; g.hasCredit ||= r.credit !== 0;
    }
    return [...map.values()];
  }
  function acceptNames(s, update) {
    if (!Number.isSafeInteger(update.revision) || update.revision < s.namesRevision ||
        !Array.isArray(update.rows) || update.rows.length !== s.rows.length || update.rows.some(r =>
          typeof r.label !== 'string' || r.label.length > 300 || typeof r.responsibleLabel !== 'string' || r.responsibleLabel.length > 300 ||
          typeof r.labelIssue !== 'boolean' || typeof r.responsibleLabelIssue !== 'boolean')) throw Error('structure');
    update.rows.forEach((r, i) => { for (const key of ['label', 'responsibleLabel', 'labelIssue', 'responsibleLabelIssue']) s.rows[i][key] = r[key]; });
    s.namesRevision = update.revision;
    s.activeGroups = null;
    if (s.applied) s.activeGroups = selectedGroups(s, s.activeMode, s.activeScope);
    render(s); if (s.applied) { nativeChips(s); setNotice(s, 'Intitulés actualisés. Le filtre par numéro de tiers et les blocs sont conservés.'); }
  }
  function setBands(s, bands) {
    if (!Array.isArray(bands) || bands.length > 30000) throw Error('structure');
    s.rowBands = new Map(bands.map(b => {
      if (!Number.isSafeInteger(b.position) || !Number.isInteger(b.band) || b.band < 0 || b.band >= TINTS.length || typeof b.first !== 'boolean') throw Error('structure');
      return [b.position, b];
    }));
  }
  function acceptAnalysis(s, data) {
    if (!Number.isSafeInteger(data.revision) || data.revision < s.dataRevision || !Number.isSafeInteger(data.namesRevision) ||
        !Number.isSafeInteger(data.count) || data.count < 0 || !Number.isSafeInteger(data.tierCount) || data.tierCount < 0 ||
        !Array.isArray(data.colors) || data.colors.some(c => typeof c.key !== 'string' || !Number.isInteger(c.band) || c.band < 0 || c.band >= TINTS.length)) throw Error('structure');
    groups(data.rows); setBands(s, data.bands);
    s.rows = data.rows; s.total = data.rows.length; s.dataRevision = data.revision; s.namesRevision = data.namesRevision;
    s.colors = new Map(data.colors.map(c => [c.key, c.band])); s.activeGroups = null;
    render(s); nativeChips(s);
    s.activeCount.textContent = `${data.tierCount} tiers ${s.activeScope?.grouping === 'responsible' ? 'responsables' : 'principaux'} · ${data.count} pièces`;
    s.lastCount = s.activeCount.textContent;
    setNotice(s, 'Pièces et soldes actualisés automatiquement. Couleurs et sélection conservées ; filtre natif inchangé.');
  }
  function statusFailure(s, code) {
    if (['editing', 'busy', 'selection', 'hydration', 'pending'].includes(code)) {
      if (!s.waiting) s.lastCount = s.activeCount.textContent;
      s.waiting = true; s.groupList.hidden = true; s.chips.hidden = true;
      s.summary.textContent = 'Actualisation en attente de la fin de l’opération OP@LE…';
      s.activeCount.textContent = 'Actualisation en attente…';
      setNotice(s, 'L’analyse reprendra automatiquement après stabilisation des pièces. Les sélections restent intactes.');
      update(s);
    } else stale(s, code);
  }
  function resume(s) {
    if (!s.waiting) return;
    s.waiting = false; s.groupList.hidden = false; s.chips.hidden = false;
    s.activeCount.textContent = s.lastCount || '';
    render(s); if (s.applied) nativeChips(s);
    if (/reprendra automatiquement|Chargement et vérification/.test(s.notice.textContent)) setNotice(s, 'Analyse à jour. Couleurs et sélection conservées.');
  }
  function setNotice(s, text, error = false) {
    s.notice.textContent = text;
    s.notice.setAttribute('role', error ? 'alert' : 'status');
    s.feedback.textContent = text; s.feedback.setAttribute('role', error ? 'alert' : 'status');
  }
  function stale(s, code) {
    s.waiting = false; s.groupList.hidden = false; s.chips.hidden = true;
    s.chips.replaceChildren(); s.nativeFilters.hidePopover(); s.activeCount.textContent = '';
    s.rowBands = new Map();
    s.valid = false; s.groups = []; s.rows = []; s.activeGroups = null; s.filtered = []; s.groupList.replaceChildren();
    s.identityNotice.hidden = true; s.identityNotice.textContent = '';
    s.summary.textContent = 'Analyse à actualiser';
    setNotice(s, messages[code] || messages.stale, true);
    update(s);
  }
  function update(s) {
    s.launch.disabled = s.busy || !enabled;
    s.refresh.disabled = s.busy || !enabled;
    s.restore.disabled = s.busy || !s.applied;
    s.restore.hidden = !s.applied;
    s.toolbarRestore.hidden = !s.applied;
    s.toolbarRestore.disabled = s.busy;
    s.mode.disabled = s.busy || !s.valid;
    s.grouping.disabled = s.busy || !s.valid;
    s.accountOptions.querySelectorAll('input').forEach(e => { e.disabled = s.busy || !s.valid; });
    s.allAccounts.disabled = s.busy || !s.valid;
    s.dossierOptions.querySelectorAll('input').forEach(e => { e.disabled = s.busy || !s.valid || !s.dossiersAvailable; });
    s.allDossiers.disabled = s.busy || !s.valid || !s.dossiersAvailable;
    s.groupList.querySelectorAll('button').forEach(b => { b.disabled = s.busy || !s.valid || !enabled; });
    s.previous.disabled = s.busy || s.page === 0;
    s.next.disabled = s.busy || (s.page + 1) * PAGE_GROUPS >= s.filtered.length;
    s.control.hidden = !enabled && !s.applied;
    s.launch.hidden = !enabled;
    s.applyAll.disabled = s.busy || s.waiting || !s.valid || !enabled || !s.filtered.length;
    s.filterButton.hidden = !s.applied || !s.valid || !enabled;
    s.activeCount.hidden = !s.applied || !s.valid || !enabled;
    s.filterButton.disabled = s.busy;
    s.nativeFilters.querySelectorAll('button').forEach(b => { b.disabled = s.busy || s.waiting || !s.valid || !enabled; });
    if (s.waiting) s.groupList.querySelectorAll('button').forEach(b => { b.disabled = true; });
    colorRows(s);
  }
  async function run(s, job) {
    if (s.busy) return;
    s.busy = true; update(s);
    try { await job(); }
    catch (error) {
      const code = Object.hasOwn(messages, error.message) || error.message === 'pending' ? error.message : 'native';
      if (code === 'selection') { setNotice(s, messages.selection, true); return; }
      if (s.applied && ['editing', 'busy', 'hydration', 'pending'].includes(code)) { statusFailure(s, code); return; }
      if (['stale', 'partial', 'closed', 'native', 'timeout', 'labels', 'hydration'].includes(code)) stale(s, code);
      else setNotice(s, messages[code], true);
      if (!s.dialog.open && s.applied) showNativeFilters(s);
    } finally { s.busy = false; update(s); }
  }
  async function refresh(s) {
    await run(s, async () => {
      if (s.applied) { await request(s, 'restore'); s.applied = false; }
      s.valid = false; s.groups = []; s.rows = []; s.activeGroups = null; s.filtered = []; s.groupList.replaceChildren();
      s.summary.textContent = 'Lecture en cours…';
      setNotice(s, 'Lecture de l’ensemble des résultats de la recherche OP@LE…');
      const data = await request(s, 'capture');
      groups(data.rows); // Validation de la réponse avant création des choix.
      s.rows = data.rows; s.namesRevision = data.namesRevision; s.dataRevision = data.dataRevision; s.responsibleAvailable = data.responsibleAvailable === true; s.dossiersAvailable = data.dossiersAvailable === true;
      resume(s);
      s.grouping.querySelector('[value=responsible]').disabled = !s.responsibleAvailable;
      if (!s.responsibleAvailable) s.grouping.value = 'principal';
      s.accountValues = [...new Set(s.rows.map(r => r.account))].sort((a, b) => a.localeCompare(b, 'fr'));
      s.accounts = new Set(s.accountValues); accountOptions(s);
      s.dossierValues = [...new Set(s.rows.map(r => r.dossier))].sort((a, b) => a.localeCompare(b, 'fr'));
      s.dossiers = new Set(s.dossierValues); dossierOptions(s);
      s.total = data.rows.length; s.valid = true; s.page = 0;
      render(s);
      setNotice(s, 'Chargement natif terminé. Les filtres utilisent les numéros de tiers ; les intitulés à vérifier sont signalés sans blocage.');
    });
  }
  async function restore(s) {
    await run(s, async () => {
      await request(s, 'restore'); s.applied = false;
      s.nativeFilters.hidePopover();
      setNotice(s, 'Filtres, tri et ligne courante de la recherche initiale rétablis.');
    });
  }
  async function inspect(s, tier) {
    await run(s, async () => {
      if (!s.valid || !enabled) throw Error('stale');
      const data = await request(s, 'apply', { tier, mode: s.dialog.open ? s.mode.value : s.activeMode, ...(s.dialog.open ? draftScope(s) : s.activeScope) });
      applied(s, data);
    });
  }
  const draftScope = s => ({ grouping: s.grouping.value, accounts: s.accounts.size === s.accountValues.length ? null : [...s.accounts], dossiers: s.dossiers.size === s.dossierValues.length ? null : [...s.dossiers] });
  const selectedGroups = (s, mode, scope = s.activeScope || draftScope(s)) => scope === s.activeScope && mode === s.activeMode && s.activeGroups ? s.activeGroups : groups(s.rows, scope.grouping, scope.accounts, scope.dossiers).filter(g => mode === 'both' ? g.hasDebit && g.hasCredit : g.rows.length > 1);
  const scopeLabel = (s, scope) => `${scope.grouping === 'responsible' ? 'Tiers responsable (tiers associé)' : 'Tiers principal'} · ${scope.accounts === null ? 'tous les comptes de la recherche' : scope.accounts.length + ' compte(s)'} · ${scope.dossiers === null ? 'tous les dossiers' : scope.dossiers.length + ' dossier(s)'}`;
  function accountOptions(s) {
    s.accountOptions.replaceChildren();
    for (const account of s.accountValues) {
      const label = el('label', undefined, 'account-option'), input = el('input'); input.type = 'checkbox'; input.value = account; input.checked = s.accounts.has(account);
      input.addEventListener('change', () => { if (input.checked) s.accounts.add(account); else s.accounts.delete(account); s.page = 0; render(s); });
      label.append(input, document.createTextNode(account || 'Compte non renseigné')); s.accountOptions.append(label);
    }
  }
  function dossierOptions(s) {
    s.dossierOptions.replaceChildren();
    for (const account of s.dossierValues) {
      const label = el('label', undefined, 'dossier-option account-option'), input = el('input'); input.type = 'checkbox'; input.value = account; input.checked = s.dossiers.has(account);
      input.addEventListener('change', () => { if (input.checked) s.dossiers.add(account); else s.dossiers.delete(account); s.page = 0; render(s); });
      label.append(input, document.createTextNode(account || 'Sans dossier (non renseigné)')); s.dossierOptions.append(label);
    }
  }
  const TINTS = ['#8ebde0', '#bba5d9', '#d8bb79', '#80bdb5', '#d7a8bd', '#aebd7b'];
  function applied(s, data) {
    if (data.colors) s.colors = new Map(data.colors.map(c => [c.key, c.band]));
    s.applied = true; s.activeMode = data.mode; s.activeTier = data.tier;
    s.activeScope = { grouping: data.grouping, accounts: data.accounts, dossiers: data.dossiers };
    s.activeGroups = null; s.activeGroups = selectedGroups(s, data.mode, s.activeScope);
    s.mode.value = data.mode; s.grouping.value = data.grouping;
    s.accounts = new Set(data.accounts === null ? s.accountValues : data.accounts); accountOptions(s);
    s.dossiers = new Set(data.dossiers === null ? s.dossierValues : data.dossiers); dossierOptions(s); render(s);
    setBands(s, data.bands);
    s.activeScopeLabel.textContent = scopeLabel(s, s.activeScope);
    s.activeCount.textContent = `${data.tierCount} tiers ${data.grouping === 'responsible' ? 'responsables' : 'principaux'} · ${data.count} pièces`;
    s.lastCount = s.activeCount.textContent;
    if (s.dialog.open) s.dialog.close();
    s.nativeFilters.hidePopover();
    nativeChips(s);
    const warnings = s.activeGroups.filter(g => g.identityIssue && (s.activeTier === null || g.tier === s.activeTier)).length;
    setNotice(s, 'Filtre appliqué dans OP@LE · ' + scopeLabel(s, s.activeScope) + ' · couleurs actives.' + (warnings ? ` ${warnings} intitulé(s) à vérifier ; filtrage par numéro maintenu.` : ''));
  }
  async function applyAll(s, mode = s.mode.value, scope = draftScope(s)) {
    await run(s, async () => {
      if (!s.valid || !enabled) throw Error('stale');
      applied(s, await request(s, 'applyAnalysis', { mode, ...scope }));
    });
  }
  function showNativeFilters(s) {
    const r = s.filterButton.getBoundingClientRect();
    s.nativeFilters.style.left = `${Math.max(8, Math.min(innerWidth - 430, r.left))}px`;
    s.nativeFilters.style.top = `${Math.max(8, Math.min(innerHeight - 180, r.bottom + 6))}px`;
    if (!s.nativeFilters.matches(':popover-open')) s.nativeFilters.showPopover();
  }
  function nativeChips(s) {
    const chosen = selectedGroups(s, s.activeMode), search = s.tierSearch.value.trim().toLocaleLowerCase('fr-FR');
    s.chips.hidden = s.waiting; s.chips.replaceChildren();
    s.modeButtons.forEach((b, i) => { b.setAttribute('aria-pressed', String(s.activeMode === (i ? 'multiple' : 'both'))); });
    const all = button('Tous les tiers retenus', () => applyAll(s, s.activeMode, s.activeScope));
    all.setAttribute('aria-pressed', String(s.activeTier === null)); s.chips.append(all);
    chosen.forEach((g, i) => {
      if (search && !`${g.tier} ${g.label}`.toLocaleLowerCase('fr-FR').includes(search)) return;
      const b = button(`${g.tier}${g.label ? ' — ' + g.label : ''}`, () => inspect(s, g.tier));
      if (g.identityIssue) b.append(document.createTextNode(' — Intitulé à vérifier'));
      b.className = 'tier-chip'; b.style.setProperty('--tier-tint', TINTS[s.colors?.get(JSON.stringify([s.activeScope.grouping, g.tier])) ?? i % TINTS.length]);
      b.setAttribute('aria-pressed', String(s.activeTier === g.tier));
      b.append(el('small', `${g.rows.length} pièces · ${money(g.debit)} D / ${money(g.credit)} C`)); s.chips.append(b);
    });
  }
  function colorRows(s) {
    const active = enabled && s.valid && s.applied;
    if (active) { if (!s.t.hasAttribute('data-oc-ygpie-active')) s.t.setAttribute('data-oc-ygpie-active', ''); }
    else s.t.removeAttribute('data-oc-ygpie-active');
    const headers = [...s.t.querySelectorAll('.grid__header td')];
    const header = s.activeScope?.grouping === 'responsible' ? 'Tiers associé' : 'Tiers principal';
    const index = headers.findIndex(td => td.querySelector('input')?.placeholder === header || td.querySelector('.column--sort')?.textContent.trim() === header);
    const bands = new Map(selectedGroups(s, s.activeMode || s.mode.value).map((g, i) => [g.tier, String(i % TINTS.length)]));
    let previous = null;
    s.t.querySelectorAll('.grid__body tr').forEach(row => {
      const cell = row.cells?.[index];
      const tier = cell ? (cell.querySelector('input')?.value || cell.textContent).trim() : '';
      const position = row.getAttribute('data-record-position'), modelBand = position !== null && Number.isSafeInteger(Number(position)) ? s.rowBands?.get(Number(position)) : null;
      const band = active && (tier || !s.waiting) ? (tier ? s.colors?.get(JSON.stringify([s.activeScope.grouping, tier])) ?? bands.get(tier) : modelBand?.band) : undefined;
      if (band !== undefined) {
        if (row.dataset.ocYgpieBand !== String(band)) row.dataset.ocYgpieBand = String(band);
        if (modelBand ? modelBand.first || previous === null : previous !== tier) { if (!row.hasAttribute('data-oc-ygpie-first')) row.setAttribute('data-oc-ygpie-first', ''); }
        else row.removeAttribute('data-oc-ygpie-first');
      } else { row.removeAttribute('data-oc-ygpie-band'); row.removeAttribute('data-oc-ygpie-first'); }
      previous = modelBand ? band : tier;
    });
  }
  function render(s) {
    s.groups = groups(s.rows, s.grouping.value, draftScope(s).accounts, draftScope(s).dossiers);
    s.filtered = s.groups.filter(g => s.mode.value === 'both' ? g.hasDebit && g.hasCredit : g.rows.length > 1);
    s.accountCount.textContent = `${s.accounts.size} / ${s.accountValues.length} comptes de la recherche`;
    s.allAccounts.checked = s.accounts.size === s.accountValues.length && s.accountValues.length > 0;
    s.allAccounts.indeterminate = s.accounts.size > 0 && s.accounts.size < s.accountValues.length;
    s.dossierCount.textContent = s.dossiersAvailable ? `${s.dossiers.size} / ${s.dossierValues.length} dossiers de la recherche` : 'champ Dossier indisponible';
    s.allDossiers.checked = s.dossiers.size === s.dossierValues.length && s.dossierValues.length > 0;
    s.allDossiers.indeterminate = s.dossiers.size > 0 && s.dossiers.size < s.dossierValues.length;
    const scoped = s.rows.filter(r => s.accounts.has(r.account) && s.dossiers.has(r.dossier));
    const missing = s.grouping.value === 'responsible' ? scoped.filter(r => !r.responsible).length : 0;
    s.scopeDescription.textContent = scopeLabel(s, draftScope(s)) + (missing ? ` · ${missing} pièce(s) sans responsable exclue(s)` : '') + (s.accounts.size ? '' : ' · sélectionnez au moins un compte') + (s.dossiers.size ? '' : ' · sélectionnez au moins un dossier');
    const issues = s.filtered.filter(g => g.identityIssue).length;
    s.identityNotice.hidden = !issues;
    s.identityNotice.textContent = issues ? `${issues} tiers avec intitulé à vérifier. Le filtrage reste disponible par numéro ; aucun nom arbitraire n’est affiché.` : '';
    s.page = Math.min(s.page, Math.max(0, Math.ceil(s.filtered.length / PAGE_GROUPS) - 1));
    const selectedRows = s.filtered.reduce((sum, g) => sum + g.rows.length, 0);
    s.summary.textContent = `${s.filtered.length} tiers · ${selectedRows} pièces retenues sur ${s.total} analysées`;
    s.pageLabel.textContent = `Groupes : ${s.filtered.length ? s.page + 1 : 0} / ${Math.ceil(s.filtered.length / PAGE_GROUPS)}`;
    s.groupList.replaceChildren();
    if (!s.filtered.length) s.groupList.append(el('p', 'Aucun tiers ne répond à ce critère dans la recherche analysée.', 'empty'));
    s.filtered.slice(s.page * PAGE_GROUPS, (s.page + 1) * PAGE_GROUPS).forEach((g, index) => {
      const d = el('details'), summary = el('summary');
      summary.append(el('strong', `Groupe ${s.page * PAGE_GROUPS + index + 1} · ${g.tier}${g.identityIssue ? ' — Intitulé à vérifier' : g.label ? ' — ' + g.label : ''}`),
        el('span', `${g.rows.length} pièces · Soldes ${money(g.debit)} D / ${money(g.credit)} C`, 'group-meta'));
      d.append(summary);
      // Les pièces ne sont rendues qu'à l'ouverture du groupe, sans nouvel appel OP@LE.
      d.addEventListener('toggle', () => {
        if (!d.open || d.childElementCount > 1) return;
        const actions = el('div', undefined, 'group-actions'), see = button('Voir dans OP@LE', () => inspect(s, g.tier));
        actions.append(see);
        const scroll = el('div', undefined, 'scroll'), table = el('table'), head = el('thead'), hr = el('tr'), body = el('tbody');
        ['Pièce / n° échéance', 'Compte', 'Dossier', 'Tiers principal', 'Référence', 'Libellé', 'Solde débit', 'Solde crédit'].forEach((label, i) => {
          const th = el('th', label, i >= 6 ? 'amount' : ''); th.scope = 'col'; hr.append(th);
        }); head.append(hr);
        for (const r of g.rows) {
          const tr = el('tr');
          [r.piece + (r.part ? ' / ' + r.part : ''), r.account, r.dossier || 'Sans dossier', r.tier, r.reference, r.description, money(r.debit), money(r.credit)].forEach((label, i) => tr.append(el('td', label, i >= 6 ? 'amount' : '')));
          body.append(tr);
        }
        table.append(head, body); scroll.append(table); d.append(actions, scroll); update(s);
      }); s.groupList.append(d);
    }); update(s);
  }
  async function open(s) {
    if (!s.dialog.open) s.dialog.showModal();
    if (!s.valid && !s.applied) await refresh(s);
    else if (s.valid) {
      try { await request(s, 'status'); resume(s); }
      catch (error) { statusFailure(s, error.message); }
    }
  }
  function create(t) {
    const token = crypto.randomUUID(), s = { t, token, namesRevision: 0, dataRevision: 0, colors: new Map(), busy: false, applied: false, valid: false, groups: [], rows: [], accounts: new Set(), accountValues: [], dossiers: new Set(), dossierValues: [], filtered: [], page: 0, total: 0, activeMode: 'both', activeTier: null };
    t.dataset.ocYgpieToken = token;
    s.control = el('span'); s.control.dataset.ocYgpieControl = '';
    const root = s.control.attachShadow({ mode: 'closed' }), style = el('style', styleText), controls = el('span', undefined, 'controls');
    s.launch = button('Analyser les tiers', () => open(s));
    s.toolbarRestore = button('Retour à ma recherche', () => restore(s));
    s.filterButton = button('Filtrer les tiers ▾', () => showNativeFilters(s));
    s.activeCount = el('span', '', 'active-count');
    s.nativeFilters = el('section', undefined, 'native-filters'); s.nativeFilters.setAttribute('popover', 'auto');
    s.nativeFilters.setAttribute('aria-label', 'Filtres graphiques des tiers analysés');
    s.modeButtons = [button('Débit ET crédit', () => applyAll(s, 'both', s.activeScope)), button('Plusieurs pièces', () => applyAll(s, 'multiple', s.activeScope))];
    const modes = el('div', undefined, 'mode-buttons'); modes.append(...s.modeButtons);
    s.tierSearch = el('input'); s.tierSearch.type = 'search'; s.tierSearch.className = 'tier-search'; s.tierSearch.placeholder = 'Numéro ou nom du tiers'; s.tierSearch.setAttribute('aria-label', 'Chercher un tiers dans l’analyse');
    s.tierSearch.addEventListener('input', () => nativeChips(s));
    s.chips = el('div', undefined, 'tier-chips'); s.feedback = el('p', '', 'feedback'); s.feedback.setAttribute('aria-live', 'polite');
    s.activeScopeLabel = el('p', '', 'scope');
    s.nativeFilters.append(el('h3', 'Tiers issus de l’analyse'), s.activeScopeLabel, button('Modifier comptes / dossiers / regroupement', () => { s.nativeFilters.hidePopover(); open(s); }), modes, s.feedback, s.tierSearch, s.chips);
    controls.append(s.launch, s.activeCount, s.filterButton, s.toolbarRestore); root.append(style, controls, s.nativeFilters);
    s.panel = el('div'); s.panel.dataset.ocYgpiePanel = '';
    const panelRoot = s.panel.attachShadow({ mode: 'closed' }); panelRoot.append(el('style', styleText));
    s.dialog = el('dialog'); s.dialog.setAttribute('aria-label', 'Analyse des tiers — YGPIE1');
    const header = el('header'), close = button('Fermer', () => s.dialog.close());
    header.append(el('h2', 'Pièces non soldées · analyse par tiers'), close);
    const body = el('div', undefined, 'body');
    s.scopeDescription = el('p', 'Recherche OP@LE courante', 'scope'); body.append(s.scopeDescription);
    const actions = el('div', undefined, 'actions'), label = el('label', 'Afficher : ');
    s.mode = el('select'); s.mode.setAttribute('aria-label', 'Critère de sélection des tiers');
    for (const [value, name] of [['both', 'Débit ET crédit'], ['multiple', 'Plusieurs pièces']]) {
      const option = el('option', name); option.value = value; s.mode.append(option);
    }
    s.mode.addEventListener('change', () => { s.page = 0; render(s); }); label.append(s.mode);
    s.refresh = button('Actualiser l’analyse', () => refresh(s)); s.restore = button('Retour à ma recherche', () => restore(s));
    s.applyAll = button('Afficher ces tiers dans YGPIE1', () => applyAll(s)); s.applyAll.className = 'primary';
    const groupingLabel = el('label', 'Regrouper par : '); s.grouping = el('select'); s.grouping.setAttribute('aria-label', 'Regrouper par');
    for (const [value, name] of [['principal', 'Tiers principal'], ['responsible', 'Tiers responsable (tiers associé)']]) { const option = el('option', name); option.value = value; s.grouping.append(option); }
    s.grouping.addEventListener('change', () => { s.page = 0; render(s); }); groupingLabel.append(s.grouping);
    const accountDetails = el('details', undefined, 'account-scope'), accountSummary = el('summary', 'Comptes à analyser · ');
    s.accountCount = el('span'); accountSummary.append(s.accountCount); accountDetails.append(accountSummary);
    const allLabel = el('label', undefined, 'account-option'); s.allAccounts = el('input'); s.allAccounts.type = 'checkbox';
    s.allAccounts.addEventListener('change', () => { s.accounts = new Set(s.allAccounts.checked ? s.accountValues : []); accountOptions(s); s.page = 0; render(s); });
    allLabel.append(s.allAccounts, document.createTextNode('Tous les comptes de cette recherche'));
    s.accountOptions = el('div', undefined, 'account-options'); accountDetails.append(allLabel, s.accountOptions);
    const dossierDetails = el('details', undefined, 'dossier-scope account-scope'), dossierSummary = el('summary', 'Dossiers à analyser · ');
    s.dossierCount = el('span'); dossierSummary.append(s.dossierCount); dossierDetails.append(dossierSummary);
    const allDossiersLabel = el('label', undefined, 'account-option'); s.allDossiers = el('input'); s.allDossiers.type = 'checkbox';
    s.allDossiers.addEventListener('change', () => { s.dossiers = new Set(s.allDossiers.checked ? s.dossierValues : []); dossierOptions(s); s.page = 0; render(s); });
    allDossiersLabel.append(s.allDossiers, document.createTextNode('Tous les dossiers de cette recherche, y compris sans dossier'));
    s.dossierOptions = el('div', undefined, 'dossier-options account-options'); dossierDetails.append(allDossiersLabel, s.dossierOptions);
    actions.append(label, groupingLabel, s.applyAll, s.refresh, s.restore); body.append(actions, accountDetails, dossierDetails);
    s.notice = el('p', '', 'notice'); s.notice.setAttribute('aria-live', 'polite');
    s.identityNotice = el('p', '', 'notice identity-notice'); s.identityNotice.hidden = true; s.identityNotice.setAttribute('role', 'status');
    s.summary = el('p', 'Aucune analyse effectuée.', 'summary'); s.groupList = el('div', undefined, 'groups');
    const pager = el('div', undefined, 'pager');
    s.previous = button('Groupes précédents', () => { s.page--; render(s); });
    s.next = button('Groupes suivants', () => { s.page++; render(s); }); s.pageLabel = el('span', '');
    pager.append(s.previous, s.pageLabel, s.next); body.append(s.notice, s.identityNotice, s.summary, s.groupList, pager);
    s.dialog.append(header, body, el('footer', 'Les soldes débit et crédit restent séparés. Cette vue aide à examiner les pièces ; les rapprochements s’effectuent dans OP@LE. Les résultats restent en mémoire de cet onglet.'));
    panelRoot.append(s.dialog); document.body.append(s.panel);
    s.dialog.addEventListener('close', () => s.launch.focus());
    // Déplacement libre du panneau, sans verrouiller les fenêtres natives.
    header.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button')) return;
      const r = s.dialog.getBoundingClientRect(), x = event.clientX, y = event.clientY;
      header.setPointerCapture(event.pointerId);
      const move = e => {
        s.dialog.style.left = `${Math.max(0, Math.min(innerWidth - 80, r.left + e.clientX - x))}px`;
        s.dialog.style.top = `${Math.max(0, Math.min(innerHeight - 50, r.top + e.clientY - y))}px`;
      };
      const end = () => { header.removeEventListener('pointermove', move); header.removeEventListener('pointerup', end); header.removeEventListener('pointercancel', end); };
      header.addEventListener('pointermove', move); header.addEventListener('pointerup', end); header.addEventListener('pointercancel', end);
    });
    states.set(t, s); update(s); return s;
  }
  function mount() {
    scheduled = false;
    for (const [t, s] of states) if (!t.isConnected) {
      s.dialog.close(); s.panel.remove(); s.control.remove(); states.delete(t);
      // Le WeakMap MAIN libère sa session avec la transaction ; aucune restauration sur une autre recherche.
    }
    if (!enabled) return;
    document.querySelectorAll(SELECTOR).forEach(t => {
      const tools = t.querySelector('.Records-grid .tools');
      if (!tools || !t.getClientRects().length) return;
      const s = states.get(t) || create(t);
      if (s.control.parentElement !== tools) tools.append(s.control);
      colorRows(s);
    });
  }
  function schedule() { if (!scheduled) { scheduled = true; setTimeout(mount, 100); } }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  OC.watchPreferences(preferences => {
    enabled = preferences.enabled;
    for (const s of states.values()) {
      if (!enabled) {
        s.dialog.close(); s.valid = false; s.groups = []; s.rows = []; s.activeGroups = null; s.filtered = []; s.groupList.replaceChildren();
        // Un filtre visible reste réversible via Retour, même si Confort vient d'être désactivé.
        if (s.applied) restore(s); else request(s, 'release').catch(() => {});
      }
      update(s);
    }
    schedule();
  }, () => { enabled = false; for (const s of states.values()) update(s); });
  // Aucun polling du réseau : contrôle local du modèle, seulement pendant une revue.
  setInterval(async () => {
    if (document.hidden) return;
    for (const s of states.values()) if ((s.dialog.open || s.applied) && s.valid && !s.busy && !s.checking) {
      s.checking = true;
      try { const data = await request(s, 'status'); resume(s); if (data.bands) setBands(s, data.bands); } catch (error) { statusFailure(s, error.message); }
      finally { s.checking = false; }
    }
  }, 750);
})();
