/* Consultation YCCPIE0 : pont MAIN limité aux recherches natives.
 * Aucun appel Générer, RAZ, validation ou modification de pièce. */
(() => {
  'use strict';
  if (window.top !== window || window.__ocYccpie0Bridge === '1.0.90') return;
  window.__ocYccpie0Bridge = '1.0.90';
  const REQUEST = 'opale:yccpie0Request', RESPONSE = 'opale:yccpie0Response';
  const SELECTOR = '.Transaction[data-mnemo="YCCPIE0"]';
  const limitMessage = /maximum|plafond|premi[èe]res?\s+\d+|nombre.+(lignes|enregistrements)|trop.+(lignes|r[ée]sultats)/i;
  const sessions = new Map();
  let busy = false;
  const fail = code => { throw Error(code); };
  const rne = () => document.querySelector('.Toolbar__working-environment .Environment__first-label')?.textContent.trim() || '';
  const tap = e => {
    if (!e || e.disabled || e.getAttribute('aria-disabled') === 'true') fail('native');
    e.dispatchEvent(new Event('tap', { bubbles: true, cancelable: true }));
  };
  const wait = async (check, validate = () => {}, timeout = 30000) => {
    const start = Date.now();
    while (true) {
      validate();
      const value = check();
      if (value) return value;
      if (Date.now() - start > timeout) fail('timeout');
      await new Promise(resolve => setTimeout(resolve, 80));
    }
  };
  function guard(s) {
    if (!s.rne || rne() !== s.rne) fail('establishment');
    if (document.documentElement.getAttribute('data-opale-confort-grid-hydration') === 'disabled') fail('disabled');
  }
  function context(s, queryForm = false) {
    guard(s);
    if (s.pending) fail('busy');
    if (!s.t?.isConnected) fail('closed');
    if (s.t.dataset.ocExportBusy) fail('busy');
    const m = window.loadedModules, space = m?.getView?.(s.t)?.mixinTransactionSpace;
    if (!space || space.mnemo !== (s.mnemo || 'YCCPIE0') || !space.searchFields?.getField || !space.linesObject) fail('structure');
    if (space.linesObject.hasSomeModifiedRecords?.() || space.linesObject.recordList.some(r => r.selected || (!queryForm && r.mode !== 'BASED'))) fail('selection');
    return { m, space, lines: space.linesObject };
  }
  function criteria(q) {
    const validDate = value => {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('criteria');
      const d = new Date(value + 'T12:00:00Z');
      if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== value || value < '1900-01-01' || value > '2199-12-31') fail('criteria');
      return value;
    };
    const from = validDate(q.from), to = validDate(q.to);
    if (from > to) fail('criteria');
    const accountFrom = q.accountFrom || '.', accountTo = q.accountTo || 'ZZZZZZZZZZ';
    if (![accountFrom, accountTo].every(v => typeof v === 'string' && /^[A-Za-z0-9.]{1,10}$/.test(v)) || accountFrom > accountTo) fail('criteria');
    return { from, to, accountFrom, accountTo };
  }
  function fieldValue(record, name) {
    const field = record.fields?.getField?.('BOCPIE', name);
    if (!field || typeof field.getServerValue !== 'function') fail('structure');
    const v = field.getServerValue();
    if (v == null) return '';
    if (!['string', 'number'].includes(typeof v) || String(v).length > 300) fail('structure');
    return String(v).trim();
  }
  function cents(value) {
    const match = /^([+-]?)(\d+)(?:\.(\d{0,2})0*)?$/.exec(value);
    if (!match) fail('balances');
    const n = Number(match[2]) * 100 + Number((match[3] || '').padEnd(2, '0'));
    if (!Number.isSafeInteger(n)) fail('balances');
    return match[1] === '-' ? -n : n;
  }
  const rowKey = row => JSON.stringify([row.establishment, row.piece, row.part]);
  const normalized = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  function balanceFields(t, modules) {
    const grid = t.querySelector('.Records-grid');
    const view = grid && modules.getView(grid);
    const columns = view?.columns || [];
    const headers = grid?.querySelector('.grid__header tr')?.cells || [];
    const field = label => {
      const match = columns.filter((column, i) => column.idBlock === 'BOCPIE' &&
        (label.test(normalized(column.label)) || label.test(normalized(column.title)) ||
         (headers.length === columns.length && label.test(normalized(headers[i].textContent)))));
      return match.length === 1 ? match[0].idField : null;
    };
    return {
      view, tierType: field(/^type (?:de |du )?tiers(?: principal)?$/),
      date: field(/^date (?:de (?:la )?piece|comptable)$/)
    };
  }
  function scopeCode(s) {
    const sphere = new URLSearchParams(location.search).get('MEN_SPHERE') || 'default';
    let entries;
    try { entries = JSON.parse(sessionStorage.getItem('opaleConfort.establishments.' + sphere) || '[]'); }
    catch (_) { entries = []; }
    const codes = new Set((Array.isArray(entries) ? entries : [])
      .filter(item => item?.uai === s.rne && /^P\d{5}$/.test(item.code)).map(item => item.code));
    if (codes.size > 1) fail('identity');
    return [...codes][0] || null;
  }
  function balanceRow(record, fields) {
    const value = name => name && record.fields?.getField?.('BOCPIE', name) ? fieldValue(record, name) : null;
    const typeField = value('YTYPETIERSPRINC') ? 'YTYPETIERSPRINC' : fields.tierType;
    const tierType = value(typeField);
    const metadata = typeField && record.fields.getField('BOCPIE', typeField)?.metaProperties;
    const label = Array.isArray(metadata?.enumerations) ?
      metadata.enumerations.find(item => item?.id === tierType)?.label : null;
    return {
      tierName: value('YNOMPRENOMTIERSP'), tierType,
      tierTypeLabel: typeof label === 'string' && label.length <= 160 ? label.trim() : '',
      responsibleTier: tierType === 'EL' ? value('TASOCPIE') : null,
      responsibleName: tierType === 'EL' ? value('YNOMPRENOMTIERSASSO') : null,
      label: value('LIBOCPIE'), complement: value('LICOCPIE'),
      reference: value('PIXOCPIE'), due: value('ECHOCPIE'), date: value(fields.date) ?? value('DECOCPIE'),
      amountDebit: cents(fieldValue(record, 'MTDOCPIE')), amountCredit: cents(fieldValue(record, 'MTCOCPIE'))
    };
  }
  function checkCeiling(s, space) {
    const configured = Number(space.status?.maxRow);
    const ceiling = configured > 0 ? Math.min(2500, configured) : 2500;
    if (s.warning || space.linesObject.recordList.length >= ceiling) fail('ceiling');
  }
  function read(s, dossierExpression) {
    const { m, space, lines } = context(s);
    // Atteindre la limite ne prouve pas l’exhaustivité, même en fin de liste.
    checkCeiling(s, space);
    if (lines.endOfData !== true) fail('partial');
    const records = lines.recordList;
    if (s.t.querySelector('[data-action-name="GO_CANCELQRY"]') && records.length) fail('partial');
    if (!records.length && s.t.querySelector('[data-action-name="GO_CANCELQRY"]') && !s.empty) fail('native');
    if (space.status?.lastFieldsError?.length) fail('native');
    const count = /Ligne\s*:\s*\d+\s*\/\s*(\d+)/i.exec(s.t.querySelector('.StatusBar')?.textContent || '');
    if (records.length && (!count || +count[1] !== records.length)) fail('partial');
    if (lines.filterValues !== null && Object.values(lines.filterValues).some(block => Object.values(block).some(f => f?.serverValue || f?.displayedValue))) fail('stale');
    const expected = Object.fromEntries(Object.entries(s.expected));
    for (const [key, value] of Object.entries(expected)) {
      if (String(space.freezedSearchFields?.getField('BQRYOCPIE', key)?.getServerValue() ?? '') !== value) fail('native');
    }
    const chosen = !dossierExpression || dossierExpression === '<>NULL' ? null : new Set(dossierExpression.split('&&'));
    const fields = s.balances ? balanceFields(s.t, m) : null;
    const establishment = s.balances ? scopeCode(s) : null;
    const establishments = new Set();
    const rows = records.map(record => {
      if (fieldValue(record, 'IDSOCPIE') !== 'NNN') fail('native');
      const dossier = fieldValue(record, 'DOSOCPIE');
      if (!s.balances && (!dossier || (chosen && !chosen.has(dossier)))) fail('native');
      const row = {
        establishment: fieldValue(record, 'ETSOCPIE'), piece: fieldValue(record, 'NUMOCPIE'), part: fieldValue(record, 'NECOCPIE'),
        dossier, account: fieldValue(record, 'CPTOCPIE'), tier: fieldValue(record, 'TIEOCPIE'),
        debit: cents(fieldValue(record, 'SLDOCPIE')), credit: cents(fieldValue(record, 'SLCOCPIE'))
      };
      if (!row.piece || (!row.debit && !row.credit)) fail('native');
      if (s.balances) {
        if (!row.account || (s.account && row.account !== s.account) || (s.tier && row.tier !== s.tier)) fail('scope');
        if (row.establishment !== s.rne && (establishment ? row.establishment !== establishment : !/^P\d{5}$/.test(row.establishment))) fail('scope');
        establishments.add(row.establishment);
        if (establishments.size > 1) fail('scope');
        if (s.enriched) Object.assign(row, balanceRow(record, fields));
      }
      return row;
    });
    if (new Set(rows.map(rowKey)).size !== rows.length) fail('structure');
    s.members = [...records]; s.stamp = JSON.stringify(rows); s.rows = rows;
    s.queryStamp = JSON.stringify(space.freezedSearchFields);
    return rows;
  }
  function unchanged(s) {
    const { space, lines } = context(s);
    if (s.members && (s.members.length !== lines.recordList.length || s.members.some((r, i) => r !== lines.recordList[i]) ||
        JSON.stringify(space.freezedSearchFields) !== s.queryStamp)) fail('stale');
    const previousStamp = s.stamp;
    if (s.members && JSON.stringify(read(s, s.expression)) !== previousStamp) fail('stale');
  }
  async function close(s, queryForm = false) {
    if (!s.t?.isConnected) return;
    guard(s);
    if (queryForm) context(s, true);
    else unchanged(s);
    const old = s.t;
    tap(old.closest('.window')?.querySelector('[data-window-action="close"]'));
    await wait(() => !old.isConnected, () => guard(s));
    s.t = null;
  }
  async function open(s) {
    guard(s);
    const mnemo = s.mnemo || 'YCCPIE0';
    const selector = s.mnemo ? '.Transaction[data-mnemo="YGPIE1"]' : SELECTOR;
    if (document.querySelector(selector)) fail('existing');
    const finder = document.querySelector('.Finder__input'), go = document.querySelector('.Finder__get-actions');
    if (!finder || !go) fail('structure');
    await wait(() => !window.loadedModules?.CommandManager?.__hasCommandsInProgress__?.(), () => guard(s), 10000);
    if (document.querySelector(selector)) fail('existing');
    const previous = finder.value;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(finder, mnemo); finder.dispatchEvent(new Event('input', { bubbles: true })); finder.dispatchEvent(new Event('change', { bubbles: true }));
    tap(go);
    try {
      s.t = await wait(() => {
        const windows = [...document.querySelectorAll(selector)];
        if (windows.length > 1) fail('existing');
        const t = windows[0];
        return t?.querySelector('[data-action-name="QRY_SUBMIT"]') && window.loadedModules?.getView?.(t)?.mixinTransactionSpace?.searchFields ? t : null;
      }, () => guard(s));
    } finally {
      // Ne pas remplacer une commande saisie entre-temps par l'utilisateur.
      if (finder.value === mnemo) { setter.call(finder, previous); finder.dispatchEvent(new Event('input', { bubbles: true })); }
    }
    s.members = null;
    if (!s.mnemo) s.t.dataset.ocYccpie0Owned = s.rne;
  }
  async function lookupTier(s) {
    // Réutiliser la liste F12 de la borne Tiers de YCCPIE0. La recherche
    // de pièces n'est jamais exécutée pour une sélection de tiers.
    if (document.querySelector('.LoVGrid')) fail('busy');
    await open(s);
    const { m, space, lines } = context(s);
    const idBlock = 'BQRYOCPIE', idField = 'WTIEDEB';
    const input = s.t.querySelector(`[data-id-block="${idBlock}"][data-id-field="${idField}"] input`);
    const value = () => String(space.searchFields.getField(idBlock, idField)?.getServerValue() ?? '').trim();
    if (!input || input.disabled || value()) fail('structure');
    const validate = () => {
      guard(s);
      if (!s.t?.isConnected) fail('closed');
      if (lines.recordList.length || !s.t.querySelector('[data-action-name="QRY_SUBMIT"]')) fail('stale');
    };
    input.focus();
    await m.CommandManager.add({ name: 'LOV_OPEN', params: {}, transactionSpace: space, origin: m.commandOrigins.field }, null);
    const popup = await wait(() => {
      const grid = document.querySelector('.LoVGrid');
      return grid?.closest('.window');
    }, validate, 12000);
    await wait(() => !popup.isConnected, validate, 300000);
    await wait(() => !m.CommandManager.__hasCommandsInProgress__?.(), validate, 10000);
    const tier = value();
    if (tier && !/^[A-Z0-9_.-]{1,20}$/i.test(tier)) fail('identity');
    await close(s);
    return tier;
  }
  async function openPiece(s, q) {
    const validate = () => {
      guard(s);
      if (new URLSearchParams(location.search).get('MEN_SPHERE') !== 'C') fail('sphere');
    };
    validate();
    const keys = { ETSOCPIE: q.establishment, NUMOCPIE: q.piece, NECOCPIE: q.part, CPTOCPIE: q.account };
    if (q.rne !== s.rne || !Object.values(keys).every(v => typeof v === 'string' && /^[A-Z0-9._/-]{1,32}$/i.test(v))) fail('identity');
    const known = scopeCode(s);
    if (q.establishment !== s.rne && (known ? known !== q.establishment : !/^P\d{5}$/.test(q.establishment))) fail('scope');
    await open(s);
    const nativeWindow = s.t.closest('.window');
    if (!nativeWindow) fail('structure');
    const block = 'BQRYOCPIE';
    const ready = () => {
      if (!s.t.isConnected) fail('closed');
      validate();
    };
    let m;
    try {
      const inputs = await wait(() => {
        const fields = Object.keys(keys).map(key => s.t.querySelector(`[data-id-block="${block}"][data-id-field="${key}"] input`));
        return fields.every(input => input && !input.disabled && !input.readOnly) ? fields : null;
      }, ready, 10000);
      const current = context(s, true);
      m = current.m;
      const { space } = current;
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      let index = 0;
      for (const [key, value] of Object.entries(keys)) {
        const input = inputs[index++];
        input.focus();
        setValue.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.blur();
        const field = space.searchFields.getField(block, key);
        if (!field?.setServerValue) fail('structure');
        field.setServerValue(value);
      }
      const matchesKeys = fields => Object.entries(keys).every(([key, value]) =>
        String(fields?.getField(block, key)?.getServerValue() ?? '').trim() === value);
      ready();
      if (!matchesKeys(space.searchFields)) fail('piece');
      const submit = s.t.querySelector('button[data-action-name="QRY_SUBMIT"]');
      const before = space.linesObject.recordList;
      nativeWindow.dataset.ocBalancePieceWindow = q.token;
      tap(submit);
      await wait(() => !m.CommandManager.__hasCommandsInProgress__?.() &&
        matchesKeys(space.freezedSearchFields) && space.linesObject.endOfData === true &&
        (space.linesObject.recordList !== before || space.linesObject.recordList.length || !submit.isConnected), ready, 20000);
      const { lines } = context(s);
      if (lines.recordList.length !== 1 ||
          Number(space.status?.maxRow) === 1 || space.status?.lastFieldsError?.length) fail('piece');
      if (!Object.entries(keys).every(([key, value]) => fieldValue(lines.recordList[0], key) === value)) fail('piece');
      s.t.dataset.ocBalancePiece = q.token;
      return { token: q.token };
    } catch (error) {
      if (!m?.CommandManager.__hasCommandsInProgress__?.() && s.t.isConnected) {
        try { await close(s, true); } catch (_) { /* OP@LE conserve la fenêtre si le contexte a changé. */ }
      }
      if (nativeWindow.isConnected) {
        nativeWindow.dataset.ocBalancePieceWindow = q.token;
        return { token: q.token, error: 'piece' };
      }
      if (error.message === 'timeout') fail('piece');
      throw error;
    }
  }
  async function search(s, spec, expression, onWarning) {
    guard(s);
    if (s.t?.isConnected) await close(s);
    await open(s);
    const { m, space } = context(s);
    s.warning = false; s.nativeError = false; s.empty = false;
    s.expected = {
      WPERDEB: spec.from.replaceAll('-', ''), WPERFIN: spec.to.replaceAll('-', ''),
      WCPTDEB: spec.accountFrom, WCPTFIN: spec.accountTo,
      WTIEDEB: s.tier || '', WTIEFIN: s.tier || 'ZZZZZZZZZZ', WNUMOCLSP: '', INSAFF: 'I', IDSOCPIE: 'NNN', DOSOCPIE: expression
    };
    for (const [key, value] of Object.entries(s.expected)) {
      const field = space.searchFields.getField('BQRYOCPIE', key);
      if (!field?.setServerValue) fail('structure');
      field.setServerValue(value);
      s.t.querySelectorAll(`[data-id-block="BQRYOCPIE"][data-id-field="${key}"]`).forEach(e => {
        const v = m.getView(e);
        if (typeof v?.fieldsValuesChange !== 'function') fail('structure');
        v.fieldsValuesChange(space.searchFields);
      });
    }
    s.expression = expression;
    // Capture même un avertissement refermé avant la fin de la commande.
    const watchMessages = () => {
      const outside = [...document.querySelectorAll('.window:not(:has(.Transaction)),[role="alertdialog"],cegid-dialog,.error__msg')];
      if (!s.warning && outside.some(e => limitMessage.test(e.textContent))) {
        s.warning = true;
        onWarning?.();
      }
      for (const e of document.querySelectorAll('.error__msg')) {
        if (/aucune ligne de donn[ée]es ne r[ée]pond|aucun enregistrement|aucun r[ée]sultat/i.test(e.textContent)) s.empty = true;
        else if (e.textContent.trim() && !limitMessage.test(e.textContent)) s.nativeError = true;
      }
    };
    const observer = new MutationObserver(watchMessages);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    watchMessages();
    let settled = false, error = false;
    s.pending = true;
    Promise.resolve().then(() => m.CommandManager.add({ name: 'QRY_SUBMIT', params: {}, transactionSpace: space,
      origin: m.commandOrigins.grid, isOriginCommand: true }, 'now')).then(() => { settled = true; s.pending = false; }, () => { error = true; settled = true; s.pending = false; });
    try {
      await wait(() => settled, () => { guard(s); if (!s.t?.isConnected) fail('closed'); }, 90000);
      checkCeiling(s, space);
      if (error) fail('native');
      if (s.nativeError) fail('native');
      await wait(() => !s.t.querySelector('[data-action-name="GO_CANCELQRY"]') || !space.linesObject.recordList.length, () => guard(s), 5000);
      s.spec = spec;
      const rows = read(s, expression);
      if (!s.balances) return rows;
      const { view } = balanceFields(s.t, m);
      if (s.members.some(record => record.displayedOnce === false)) {
        if (!view || !window.OC_GRID_HYDRATION?.ensureRecords) fail('structure');
        await window.OC_GRID_HYDRATION.ensureRecords(view, s.members, { validate: () => unchanged(s) });
        unchanged(s);
      }
      s.enriched = true;
      return read(s, expression);
    } finally { observer.disconnect(); }
  }
  function summarize(rows) {
    const groups = new Map();
    for (const row of rows) {
      if (!groups.has(row.dossier)) groups.set(row.dossier, { dossier: row.dossier, count: 0, debit: 0, credit: 0 });
      const g = groups.get(row.dossier); g.count++; g.debit += row.debit; g.credit += row.credit;
      if (!Number.isSafeInteger(g.debit) || !Number.isSafeInteger(g.credit)) fail('balances');
    }
    return [...groups.values()].sort((a, b) => a.dossier.localeCompare(b.dossier, 'fr', { numeric: true }));
  }
  const codes = new Set(['criteria','structure','balances','selection','partial','ceiling','stale','native','timeout','closed','establishment','disabled','existing','busy','identity','scope','sphere','piece']);
  window.addEventListener(REQUEST, async event => {
    let q;
    try {
      if (typeof event.detail !== 'string' || event.detail.length > 50000) return;
      q = JSON.parse(event.detail);
      if (!/^[a-f0-9-]{36}$/.test(q.id) || !/^[a-f0-9-]{36}$/.test(q.token) || !['discover','apply','release','forget','balances','lookupTier','openPiece'].includes(q.action)) return;
      event.stopImmediatePropagation();
      if (q.action === 'forget') { const old=sessions.get(q.token); if(old?.t)delete old.t.dataset.ocYccpie0Owned; sessions.delete(q.token); reply(q, { released: true }); return; }
      if (busy) fail('busy');
      busy = true;
      try {
        let s = sessions.get(q.token);
        if (q.action === 'release') {
          if (s) { await close(s); sessions.delete(q.token); }
          reply(q, { released: true }); return;
        }
        if (q.action === 'lookupTier') {
          if (s) fail('stale');
          s = { rne: rne() };
          try {
            reply(q, { tier: await lookupTier(s) });
          } catch (error) {
            if (s.t?.isConnected && !document.querySelector('.LoVGrid') &&
                s.t.querySelector('[data-action-name="QRY_SUBMIT"]')) {
              try { await close(s); } catch (_) { /* Préserver les fenêtres natives actives. */ }
            }
            throw error;
          }
          return;
        }
        if (q.action === 'openPiece') {
          if (s) fail('stale');
          reply(q, await openPiece({ rne: rne(), mnemo: 'YGPIE1' }, q));
          return;
        }
        const spec = criteria(q);
        if (q.action === 'balances') {
          const account = q.accountFrom || '', tier = q.tier || '';
          if (s || (account && !/^[0-9]{6,10}$/.test(account)) || account !== (q.accountTo || '') ||
              (tier && (typeof tier !== 'string' || !/^[A-Z0-9_.-]{1,20}$/.test(tier)))) fail('criteria');
          s = { rne: rne(), balances: true, account, tier };
          try {
            const rows = await search(s, spec, '', () => reply(q, null, undefined, 'ceiling-warning'));
            await close(s);
            reply(q, { rows });
          } catch (error) {
            // Si OP@LE travaille encore ou si le contexte a changé,
            // la consultation native reste disponible pour contrôle manuel.
            if (s.t?.isConnected && !s.pending) {
              try { await close(s); } catch (_) { /* Préserver la fenêtre native. */ }
            }
            throw error;
          }
          return;
        }
        if (!s) {
          if (q.action !== 'discover') fail('stale');
          // Une seule consultation pilotée, y compris entre deux instances UI.
          if (document.querySelector(SELECTOR)) fail('existing');
          s = { rne: rne() }; sessions.set(q.token, s);
        }
        guard(s);
        if (q.action === 'discover') {
          s.discovery = null;
          const rows = await search(s, spec, '<>NULL');
          s.discovery = rows.map(r => ({ ...r })); s.discoverySpec = JSON.stringify(spec);
          reply(q, { count: rows.length, dossiers: summarize(rows), ceiling: 2500 });
        } else {
          unchanged(s);
          if (!s.discovery || s.discoverySpec !== JSON.stringify(spec)) fail('stale');
          const available = new Set(s.discovery.map(r => r.dossier));
          if (!Array.isArray(q.dossiers) || !q.dossiers.length || q.dossiers.length > 2499 || new Set(q.dossiers).size !== q.dossiers.length ||
              q.dossiers.some(d => typeof d !== 'string' || !available.has(d) || !/^[\p{L}\p{N}_. /-]{1,80}$/u.test(d))) fail('identity');
          const expression = q.dossiers.join('&&');
          if (expression.length > 2000) fail('identity');
          const expected = s.discovery.filter(r => q.dossiers.includes(r.dossier));
          const rows = await search(s, spec, expression);
          const fingerprint = rs => JSON.stringify(rs.map(r => JSON.stringify(r)).sort());
          if (fingerprint(rows) !== fingerprint(expected)) { s.discovery = null; fail('stale'); }
          reply(q, { count: rows.length, dossierCount: new Set(rows.map(r => r.dossier)).size });
        }
      } finally { busy = false; }
    } catch (e) { if (q?.id) reply(q, null, codes.has(e.message) ? e.message : 'native'); }
  }, true);
  function reply(q, data, error, progress) {
    window.dispatchEvent(new CustomEvent(RESPONSE, { detail: JSON.stringify({ id: q.id, token: q.token, data, error, progress }) }));
  }
  setInterval(() => {
    for (const [token, s] of sessions) if (s.rne !== rne()) { if(s.t)delete s.t.dataset.ocYccpie0Owned; sessions.delete(token); }
  }, 1000);
})();
