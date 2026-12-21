/* Pont MAIN YGPIE1 : lecture du résultat natif et filtres de consultation.
 * Aucune commande de rapprochement, de sauvegarde ou de modification de pièce.
 * Les sessions et les données restent uniquement en mémoire de cet onglet. */
(() => {
  'use strict';
  const REQUEST = 'opale:ygpie1Request', RESPONSE = 'opale:ygpie1Response';
  const sessions = new WeakMap(), capturing = new WeakSet();
  const UUID = /^[a-f0-9-]{36}$/;
  const MAX_ROWS = 30000;
  const FIELDS = ['NUMOCPIE', 'NECOCPIE', 'TIEOCPIE', 'CPTOCPIE', 'SLDOCPIE', 'SLCOCPIE', 'ETSOCPIE'];
  const fail = code => { throw Error(code); };
  const clone = value => JSON.parse(JSON.stringify(value));
  const text = (value, max = 300) => {
    if (value == null) return '';
    if (!['string', 'number'].includes(typeof value)) fail('structure');
    const result = String(value).trim();
    if (result.length > max) fail('structure');
    return result;
  };
  function cents(value) {
    const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(String(value));
    if (!match || (match[3] || '').slice(2).replace(/0/g, '')) fail('balances');
    const n = Number(match[2]) * 100 + Number((match[3] || '').slice(0, 2).padEnd(2, '0'));
    if (!Number.isSafeInteger(n)) fail('balances');
    return match[1] === '-' ? -n : n;
  }
  function value(record, field, optional = false) {
    const item = record.fields?.getField?.('BOCPIE', field);
    if (!item || typeof item.getServerValue !== 'function') {
      if (optional) return '';
      fail('structure');
    }
    return item.getServerValue();
  }
  function rowsOf(lines) {
    if (typeof lines.getDisplayedLines !== 'function') fail('structure');
    const rows = lines.getDisplayedLines(Infinity, true);
    if (!Array.isArray(rows) || rows.length > MAX_ROWS) fail('volume');
    return rows;
  }
  function confirmedRows(t, lines) {
    const rows = rowsOf(lines);
    const total = /Ligne\s*:\s*\d+\s*\/\s*(\d+)/i.exec(t.querySelector('.StatusBar')?.textContent || '');
    if (lines.endOfData === false || !total || Number(total[1]) !== rows.length) fail('partial');
    const filtered = lines.getFilteredLines?.(lines.filterValues);
    if (!Array.isArray(filtered)) fail('structure');
    const expected = new Set(filtered), members = new Set(lines.recordList);
    if (expected.size !== rows.length || new Set(rows).size !== rows.length ||
        rows.some(r => !expected.has(r) || !members.has(r))) fail('stale');
    return rows;
  }
  function context(t) {
    if (!t.isConnected || !t.getClientRects().length || getComputedStyle(t).visibility === 'hidden') fail('closed');
    if (t.querySelector('[data-action-name="GO_CANCELQRY"]')) fail('editing');
    const grids = [...t.querySelectorAll('.Records-grid')].filter(g => g.closest('.Transaction') === t && g.getClientRects().length);
    if (grids.length !== 1) fail('structure');
    const modules = window.loadedModules;
    const view = modules?.getView?.(grids[0]);
    const space = view?.mixinTransactionSpace, lines = space?.linesObject;
    const Fields = modules?.Fields || (typeof lines?.filterValues?.forEachSimultaneous === 'function' ? lines.filterValues.constructor : null);
    if (view?.constructor?.name !== 'RecordsGrid' || !lines ||
        !Array.isArray(lines.recordList) || !Array.isArray(view.columns) ||
        (lines.filterValues !== null && typeof lines.filterValues?.forEachSimultaneous !== 'function') ||
        typeof Fields?.prototype?.forEachSimultaneous !== 'function' ||
        typeof modules?.CommandManager?.add !== 'function') fail('structure');
    if (space.inEditionMode !== false) fail('editing');
    if (lines.hasSomeModifiedRecords?.()) fail('editing');
    // Les pages de colonnes ne contiennent qu'un sous-ensemble de la grille.
    // Le schéma du modèle natif, lui, décrit tous les champs indépendamment de cette page.
    if (typeof lines.modelDataFields?.getField !== 'function' || FIELDS.some(f => !lines.modelDataFields.getField('BOCPIE', f))) fail('structure');
    return { view, space, lines, modules, Fields };
  }
  // Comparaison exacte en mémoire, sans empreinte persistée ni journal de données.
  function criticalStamp(records) {
    return JSON.stringify(records.map(r => {
      if (r.mode !== 'BASED' || !Number.isSafeInteger(r.position)) fail('editing');
      // Le tri natif renumérote record.position : l'objet pièce reste la référence.
      return [...FIELDS.map(f => value(r, f)), value(r, 'TASOCPIE', true), value(r, 'DOSOCPIE', true)];
    }));
  }
  const LABEL_FIELDS = ['YNOMTP', 'WNORTIE', 'YNOMTASS', 'WNORTIETAS'];
  // Identité immuable de la pièce ; les soldes sont relus après une opération native.
  const recordKey = r => JSON.stringify([...FIELDS.filter(f => !['SLDOCPIE', 'SLCOCPIE'].includes(f)).map(f => value(r, f)), value(r, 'TASOCPIE', true), value(r, 'DOSOCPIE', true)]);
  const stamp = records => JSON.stringify(records.map(r => LABEL_FIELDS.map(f => nameText(r, f))));
  function nameText(record, field) {
    try {
      const raw = value(record, field, true);
      if (!['string', 'number'].includes(typeof raw)) return '';
      const label = String(raw).trim();
      return label.length <= 300 ? label : '';
    } catch (_) { return ''; }
  }
  function readNames(record, row) {
    row.nativeLabel = nameText(record, 'WNORTIE'); row.label = nameText(record, 'YNOMTP');
    row.nativeResponsibleLabel = nameText(record, 'WNORTIETAS'); row.responsibleLabel = nameText(record, 'YNOMTASS');
  }
  const normalizedName = s => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLocaleUpperCase('fr-FR');
  function confirmNames(rows) {
    for (const [key, label, native, issue] of [['tier', 'label', 'nativeLabel', 'labelIssue'], ['responsible', 'responsibleLabel', 'nativeResponsibleLabel', 'responsibleLabelIssue']]) {
      const groups = new Map();
      for (const r of rows) {
        if (!r[key]) continue;
        if (!groups.has(r[key])) groups.set(r[key], { names: new Set(), native: new Set(), bad: false, label: '' });
        const g = groups.get(r[key]), n = normalizedName(r[native]), display = normalizedName(r[label] || r[native]);
        g.bad ||= !n || !display || !(' ' + display + ' ').includes(' ' + n + ' ');
        g.names.add(display); g.native.add(n);
        // Le nom retenu vient du champ associé au numéro ; le libellé de grille
        // sert de contrôle complémentaire et ne remplace pas cette source.
        g.label ||= r[native];
      }
      for (const r of rows) {
        const g = groups.get(r[key]);
        r[issue] = !!g && (g.bad || g.names.size !== 1 || g.native.size !== 1);
        // Jamais de premier intitulé arbitraire pour une identité contradictoire.
        r[label] = r[issue] ? '' : g?.label || '';
        delete r[native];
      }
    }
  }
  function filterStamp(lines) { return JSON.stringify(lines.filterValues); }
  function sortState(lines) {
    return { client: clone(lines.clientSorters ?? null), data: clone(lines.dataSorters ?? null), base: clone(lines.baseSorters ?? null) };
  }
  const sortStamp = lines => JSON.stringify([sortState(lines), lines.getSorters?.() || []]);
  function verify(t, s, requireHydration = true) {
    const c = context(t);
    if (s.applied && c.lines.endOfData === false) fail('pending');
    const shown = confirmedRows(t, c.lines);
    if (!s.applied && (shown.length !== s.records.length || shown.some((r, i) => r !== s.records[i]))) fail('stale');
    if (s.lines !== c.lines || s.recordList !== c.lines.recordList || c.lines.recordList.length !== s.sourceMembers.size ||
        c.lines.recordList.some(r => !s.sourceMembers.has(r)) ||
        criticalStamp(s.records) !== s.critical || filterStamp(c.lines) !== s.expectedFilter ||
        sortStamp(c.lines) !== s.expectedSort || JSON.stringify(s.records.map(r => r.position)) !== s.layout) fail('stale');
    if (requireHydration && s.records.some(r => r.displayedOnce !== true)) fail('hydration');
    if (stamp(s.records) !== s.stamp) {
      s.rows.forEach((row, i) => readNames(s.records[i], row));
      confirmNames(s.rows); s.stamp = stamp(s.records); s.namesRevision++;
    }
    return c;
  }
  function color(s, grouping, id) {
    const key = JSON.stringify([grouping, id]);
    if (!s.colors.has(key)) s.colors.set(key, s.colors.size % 6);
    return s.colors.get(key);
  }
  function workingBands(c, s) {
    if (!s.active) return [];
    const field = s.active.grouping === 'responsible' ? 'TASOCPIE' : 'TIEOCPIE';
    let previous = null;
    return rowsOf(c.lines).map(r => {
      const id = text(value(r, field), 80), first = previous !== id; previous = id;
      return { position: r.position, band: color(s, s.active.grouping, id), first };
    });
  }
  async function synchronize(t, s) {
    try { return verify(t, s); }
    catch (error) { if (!['stale', 'hydration'].includes(error.message) || !s.applied) throw error; }
    const c = context(t);
    // Une nouvelle recherche, un filtre/tri manuel ou une identité inconnue
    // ne peuvent jamais être adoptés comme la suite d'un rapprochement.
    if (c.lines !== s.lines || filterStamp(c.lines) !== s.expectedFilter || sortStamp(c.lines) !== s.expectedSort) fail('stale');
    const members = [...c.lines.recordList], keys = members.map(recordKey);
    if (new Set(keys).size !== keys.length || keys.some(k => !s.identities.has(k))) fail('stale');
    if (members.some(r => r.mode !== 'BASED')) fail('editing');
    const original = s.originalFilter === null ? null : new c.Fields(clone(s.originalFilter));
    const source = c.lines.getFilteredLines(original), memberSet = new Set(members);
    if (!Array.isArray(source) || source.some(r => !memberSet.has(r) || !s.sourceOrder.has(recordKey(r)))) fail('stale');
    const records = [...source];
    records.sort((a, b) => s.sourceOrder.get(recordKey(a)) - s.sourceOrder.get(recordKey(b)));
    s.progress?.({ loaded: records.filter(r => r.displayedOnce === true).length, total: records.length });
    const critical = criticalStamp(records), current = c.lines.currentRecord;
    const validate = () => {
      const now = context(t), shown = rowsOf(now.lines), expected = new Set(now.lines.getFilteredLines(now.lines.filterValues));
      if (now.lines !== c.lines || now.lines.recordList.length !== members.length || now.lines.recordList.some(r => !memberSet.has(r)) ||
          filterStamp(now.lines) !== s.expectedFilter || sortStamp(now.lines) !== s.expectedSort || criticalStamp(records) !== critical || now.lines.currentRecord !== current) fail('pending');
      const total = /Ligne\s*:\s*\d+\s*\/\s*(\d+)/i.exec(t.querySelector('.StatusBar')?.textContent || '');
      if (now.lines.endOfData === false || !total || Number(total[1]) !== shown.length || shown.length !== expected.size || shown.some(r => !expected.has(r))) fail('pending');
    };
    validate();
    if (window.OC_GRID_HYDRATION?.ensureRecords) await window.OC_GRID_HYDRATION.ensureRecords(c.view, records, { validate, progress: s.progress });
    else if (records.some(r => r.displayedOnce !== true)) fail('hydration');
    validate();
    const rows = readRows(records);
    // Adoption atomique seulement après lecture complète et stabilité confirmée.
    s.records = records; s.rows = rows; s.recordList = c.lines.recordList; s.sourceMembers = memberSet;
    s.critical = criticalStamp(records); s.layout = JSON.stringify(records.map(r => r.position)); s.stamp = stamp(records); s.namesRevision++; s.dataRevision++;
    s.identities = new Set(keys); // Une piece retiree exige une nouvelle recherche avant toute readmission.
    s.currentRecord = members.find(r => recordKey(r) === s.currentKey) || null;
    return verify(t, s);
  }
  function readRows(records) {
    const positions = new Set();
    const rows = records.map(r => {
      if (r.mode !== 'BASED' || !Number.isSafeInteger(r.position) || positions.has(r.position)) fail('structure');
      positions.add(r.position);
      const tier = text(value(r, 'TIEOCPIE'), 80);
      if (!tier) fail('identity');
      return {
        position: r.position, tier, account: text(value(r, 'CPTOCPIE'), 80),
        responsible: text(value(r, 'TASOCPIE', true), 80), dossier: text(value(r, 'DOSOCPIE', true), 80),
        nativeResponsibleLabel: nameText(r, 'WNORTIETAS'), responsibleLabel: nameText(r, 'YNOMTASS'), piece: text(value(r, 'NUMOCPIE'), 80), part: text(value(r, 'NECOCPIE'), 30),
        nativeLabel: nameText(r, 'WNORTIE'), label: nameText(r, 'YNOMTP'),
        description: text(value(r, 'LIBOCPIE', true)), reference: text(value(r, 'PIXOCPIE', true), 100),
        debit: cents(value(r, 'SLDOCPIE')), credit: cents(value(r, 'SLCOCPIE'))
      };
    });
    confirmNames(rows);
    if (JSON.stringify(rows).length > 12000000) fail('volume');
    return rows;
  }
  async function capture(t, progress) {
    const c = context(t), records = confirmedRows(t, c.lines);
    const members = new Set(c.lines.recordList), originalFilter = filterStamp(c.lines), originalSort = sortStamp(c.lines), critical = criticalStamp(records), current = c.lines.currentRecord;
    const validate = () => {
      const now = context(t), shown = confirmedRows(t, now.lines);
      if (now.lines !== c.lines || now.lines.recordList.length !== members.size || now.lines.recordList.some(r => !members.has(r)) ||
          shown.length !== records.length || shown.some((r, i) => r !== records[i]) || criticalStamp(records) !== critical ||
          filterStamp(now.lines) !== originalFilter || sortStamp(now.lines) !== originalSort || now.lines.currentRecord !== current) fail('stale');
    };
    if (window.OC_GRID_HYDRATION?.ensureRecords) await window.OC_GRID_HYDRATION.ensureRecords(c.view, records, { validate, progress });
    else if (records.some(r => r.displayedOnce !== true)) fail('hydration');
    validate();
    if (records.some(r => r.displayedOnce !== true)) fail('hydration');
    const rows = readRows(records);
    const s = {
      lines: c.lines, recordList: c.lines.recordList, sourceMembers: new Set(c.lines.recordList), records, critical: criticalStamp(records), stamp: stamp(records), namesRevision: 0, dataRevision: 0,
      identities: new Set(c.lines.recordList.map(recordKey)), sourceOrder: new Map(records.map((r, i) => [recordKey(r), i])),
      currentKey: c.lines.currentRecord ? recordKey(c.lines.currentRecord) : null, colors: new Map(), layout: JSON.stringify(records.map(r => r.position)),
      originalFilter: clone(c.lines.filterValues), expectedFilter: filterStamp(c.lines),
      originalSort: sortState(c.lines), expectedSort: sortStamp(c.lines), currentRecord: c.lines.currentRecord,
      filterWasOpen: !!c.view.filterBtn?.classList.contains('button--pushed'), applied: false, busy: false,
      accounts: new Set(rows.map(r => r.account)), dossiers: new Set(rows.map(r => r.dossier)),
      dossiersAvailable: records.every(r => !!r.fields.getField('BOCPIE', 'DOSOCPIE')),
      responsibleAvailable: !!c.lines.modelDataFields.getField('BOCPIE', 'TASOCPIE') && records.every(r => !!r.fields.getField('BOCPIE', 'TASOCPIE')),
      rows, sorted: false
    };
    sessions.set(t, s);
    return { rows, namesRevision: s.namesRevision, dataRevision: s.dataRevision, responsibleAvailable: s.responsibleAvailable, dossiersAvailable: s.dossiersAvailable, applied: false };
  }
  async function command(c, name, params) {
    await c.modules.CommandManager.add({ name, params, transactionSpace: c.space,
      origin: c.modules.commandOrigins?.grid, isOriginCommand: true }, 'now');
  }
  function scope(s, grouping = 'principal', accounts = null, dossiers = null) {
    if (!['principal', 'responsible'].includes(grouping) || (grouping === 'responsible' && !s.responsibleAvailable)) fail('identity');
    if (accounts !== null && (!Array.isArray(accounts) || !accounts.length || accounts.length > 2000 ||
        new Set(accounts).size !== accounts.length || accounts.some(a => typeof a !== 'string' || !s.accounts.has(a)))) fail('identity');
    if (dossiers !== null && (!s.dossiersAvailable || !Array.isArray(dossiers) || !dossiers.length || dossiers.length > 2000 ||
        new Set(dossiers).size !== dossiers.length || dossiers.some(d => typeof d !== 'string' || !s.dossiers.has(d)))) fail('identity');
    const selected = accounts === null ? s.accounts : new Set(accounts), selectedDossiers = dossiers === null ? s.dossiers : new Set(dossiers);
    return { grouping, accounts, dossiers, selected, selectedDossiers, key: grouping === 'principal' ? 'tier' : 'responsible', field: grouping === 'principal' ? 'TIEOCPIE' : 'TASOCPIE' };
  }
  function eligible(s, mode, selection) {
    if (!['both', 'multiple'].includes(mode)) fail('identity');
    const groups = new Map();
    for (const row of s.rows) {
      const id = row[selection.key];
      if (!selection.selected.has(row.account) || !selection.selectedDossiers.has(row.dossier) || !id) continue;
      if (!groups.has(id)) groups.set(id, { n: 0, d: false, c: false });
      const g = groups.get(id); g.n++; g.d ||= row.debit !== 0; g.c ||= row.credit !== 0;
    }
    return [...groups].filter(([, g]) => mode === 'both' ? g.d && g.c : g.n > 1).map(([tier]) => tier);
  }
  async function apply(t, s, mode, tier = null, grouping = 'principal', accounts = null, dossiers = null) {
    await synchronize(t, s);
    const c = verify(t, s), selection = scope(s, grouping, accounts, dossiers);
    if (c.lines.recordList.some(r => r.selected)) fail('selection');
    const retained = eligible(s, mode, selection);
    const tiers = tier === null ? retained : retained.filter(id => id === tier);
    if (!tiers.length) fail('empty');
    if (tiers.some(id => /[&;%><=!|]/.test(id))) fail('identity');
    const fields = clone(s.originalFilter) || {};
    fields.BOCPIE ||= {};
    const expression = tiers.join('&&');
    if (expression.length > 180000) fail('volume');
    fields.BOCPIE[selection.field] = { displayedValue: expression, serverValue: expression, errorMess: null };
    if (accounts !== null) {
      if (accounts.some(a => !a || /[&;%><=!|]/.test(a))) fail('identity');
      const accountExpression = accounts.join('&&');
      if (accountExpression.length > 180000) fail('volume');
      fields.BOCPIE.CPTOCPIE = { displayedValue: accountExpression, serverValue: accountExpression, errorMess: null };
    }
    if (dossiers !== null) {
      if (dossiers.some(d => /[&;%><=!|]/.test(d))) fail('identity');
      // NULL exprime une valeur vide native ; une liste && peut aussi contenir une entrée vide.
      const dossierExpression = dossiers.length === 1 && dossiers[0] === '' ? 'NULL' : dossiers.join('&&');
      if (dossierExpression.length > 180000) fail('volume');
      fields.BOCPIE.DOSOCPIE = { displayedValue: dossierExpression, serverValue: dossierExpression, errorMess: null };
    }
    if (!c.view.filterBtn || typeof c.lines.getFilteredLines !== 'function' || typeof c.lines.refreshOrderedList !== 'function' ||
        typeof c.space.viewsManager?.refreshDataModelPartOnObservers !== 'function') fail('structure');
    const tierSet = new Set(tiers), filter = new c.Fields(fields), expected = s.records.filter((r, i) => tierSet.has(s.rows[i][selection.key]) && selection.selected.has(s.rows[i].account) && selection.selectedDossiers.has(s.rows[i].dossier));
    const records = new Set(expected);
    const same = rows => rows.length === expected.length && rows.every(r => records.has(r));
    // Précontrôle sur le moteur OP@LE avant toute modification du filtre affiché.
    if (!same(c.lines.getFilteredLines(filter)) || filter.BOCPIE[selection.field].errorMess || filter.BOCPIE.CPTOCPIE?.errorMess || filter.BOCPIE.DOSOCPIE?.errorMess) fail('native');
    if (!c.view.filterBtn.classList.contains('button--pushed'))
      c.view.filterBtn.dispatchEvent(new Event('tap', { bubbles: true, cancelable: true }));
    if (!c.view.filterBtn.classList.contains('button--pushed')) fail('structure');
    await command(c, 'filterRecords', { filterValues: filter });
    s.expectedFilter = filterStamp(c.lines); s.applied = true;
    if (!same(rowsOf(c.lines))) fail('native');
    s.sorted = true;
    try {
      await command(c, 'ADD_SORT', { clientSorter: { idBlock: 'BOCPIE', idField: selection.field, order: 'asc' } });
    } finally { s.expectedSort = sortStamp(c.lines); s.layout = JSON.stringify(s.records.map(r => r.position)); }
    if (!same(rowsOf(c.lines))) fail('native');
    if (window.OC_GRID_HYDRATION?.ensureRecords) await window.OC_GRID_HYDRATION.ensureRecords(c.view, rowsOf(c.lines), { validate: () => verify(t, s) });
    verify(t, s);
    s.active = { mode, tier, grouping, accounts, dossiers };
    for (const id of retained) color(s, grouping, id);
    const bands = workingBands(c, s);
    return { bands, colors: [...s.colors].map(([key, band]) => ({ key, band })), applied: true, count: expected.length, tierCount: tiers.length, mode, tier, grouping, accounts, dossiers };
  }
  async function restore(t, s) {
    await synchronize(t, s);
    const c = verify(t, s, false);
    if (s.applied) {
      if (c.lines.recordList.some(r => r.selected)) fail('selection');
      await command(c, 'filterRecords', { filterValues: s.originalFilter === null ? null : new c.Fields(clone(s.originalFilter)) });
      s.expectedFilter = filterStamp(c.lines);
      if (rowsOf(c.lines).length !== s.records.length) fail('native');
      if (s.sorted) {
        // Restitution des seuls tris de présentation. Aucun champ de pièce n'est écrit.
        c.lines.clientSorters = clone(s.originalSort.client);
        c.lines.dataSorters = clone(s.originalSort.data);
        c.lines.baseSorters = clone(s.originalSort.base);
        c.lines.refreshOrderedList();
        c.space.viewsManager.refreshDataModelPartOnObservers('sortRecords', [c.lines.getSorters()]);
        s.expectedSort = sortStamp(c.lines); s.layout = JSON.stringify(s.records.map(r => r.position)); s.sorted = false;
      }
      if (!rowsOf(c.lines).every((r, i) => r === s.records[i])) fail('native');
      // Rétablir aussi la ligne courante, donc la page, par une commande de consultation.
      if (s.currentRecord && s.records.includes(s.currentRecord) && Number.isSafeInteger(s.currentRecord.position))
        await command(c, 'ROW_GOTO', { posRecord: s.currentRecord.position });
      if (window.OC_GRID_HYDRATION?.ensureRecords) await window.OC_GRID_HYDRATION.ensureRecords(c.view, s.records, { validate: () => verify(t, s, false) });
      s.applied = false;
      if (!s.filterWasOpen && c.view.filterBtn?.classList.contains('button--pushed'))
        c.view.filterBtn.dispatchEvent(new Event('tap', { bubbles: true, cancelable: true }));
      verify(t, s, false);
    }
    return { applied: false };
  }
  window.addEventListener(REQUEST, async event => {
    let q, t;
    try {
      if (typeof event.detail !== 'string' || event.detail.length > 180000) return;
      q = JSON.parse(event.detail);
      if (!UUID.test(q.token) || !UUID.test(q.id) || !['capture', 'status', 'apply', 'applyAnalysis', 'restore', 'release'].includes(q.action)) return;
      const ts = [...document.querySelectorAll('.Transaction[data-mnemo="YGPIE1"]')].filter(e => e.dataset.ocYgpieToken === q.token);
      if (ts.length !== 1) fail('closed');
      t = ts[0];
      const s = sessions.get(t);
      if (capturing.has(t)) fail('busy');
      if (q.action === 'release') { if (s?.applied) fail('restore'); sessions.delete(t); return reply(q, { released: true }); }
      if (q.action !== 'restore' && document.documentElement.getAttribute('data-opale-confort-grid-hydration') !== 'enabled') fail('disabled');
      if (s?.busy) fail('busy');
      if (q.action === 'capture') {
        if (s?.applied) fail('restore');
        capturing.add(t);
        try { return reply(q, await capture(t, progress => reply(q, { progress }))); }
        finally { capturing.delete(t); }
      }
      if (!s) fail('stale');
      s.busy = true;
      s.progress = progress => reply(q, { progress, working: true });
      try {
        let data;
        if (q.action === 'status') { await synchronize(t, s); data = { applied: s.applied }; }
        else data = ['apply', 'applyAnalysis'].includes(q.action) ? await apply(t, s, q.mode || 'both', q.action === 'apply' ? q.tier : null, q.grouping ?? 'principal', q.accounts ?? null, q.dossiers ?? null) : await restore(t, s);
        if (q.dataRevision !== s.dataRevision && s.dataRevision > 0) data.analysisUpdate = {
          revision: s.dataRevision, namesRevision: s.namesRevision, rows: s.rows,
          bands: s.applied ? workingBands(context(t), s) : [],
          count: rowsOf(s.lines).length, tierCount: s.applied ? new Set(rowsOf(s.lines).map(r => value(r, s.active.grouping === 'responsible' ? 'TASOCPIE' : 'TIEOCPIE'))).size : 0,
          colors: [...s.colors].map(([key, band]) => ({ key, band }))
        };
        if (!data.analysisUpdate && q.namesRevision !== s.namesRevision) data.nameUpdate = { revision: s.namesRevision, rows: s.rows.map(r => ({
          label: r.label, responsibleLabel: r.responsibleLabel, labelIssue: r.labelIssue, responsibleLabelIssue: r.responsibleLabelIssue
        })) };
        reply(q, data);
      } finally { s.busy = false; delete s.progress; }
    } catch (error) {
      // Codes fermés seulement : jamais de message ou de pile provenant des données OP@LE.
      const code = ['structure', 'balances', 'volume', 'closed', 'editing', 'selection', 'stale', 'identity', 'partial', 'native', 'disabled', 'busy', 'restore', 'empty', 'hydration', 'labels', 'pending'].includes(error.message) ? error.message : 'native';
      if (code === 'stale' || code === 'closed') sessions.delete(t);
      if (q?.id) reply(q, { applied: !!sessions.get(t)?.applied }, code);
    }
  });
  function reply(q, data, error) {
    window.dispatchEvent(new CustomEvent(RESPONSE, { detail: JSON.stringify({ id: q.id, token: q.token, data, error }) }));
  }
})();
