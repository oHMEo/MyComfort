(() => {
  'use strict';

  const ENABLE_ATTRIBUTE = 'data-opale-confort-grid-hydration';
  const MAX_RECORDS_PER_BATCH = 100;
  const PRESAS_GRID = '#transactionsSpace .Transaction[data-mnemo="YGTFBAC"] .Records-grid.current-mask';

  function isEnabled() {
    return document.documentElement.getAttribute(ENABLE_ATTRIBUTE) === 'enabled';
  }

  function isVisible(element) {
    if (!element?.isConnected || !element.getClientRects().length) return false;
    const style = getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  const queues = new WeakMap();
  function loadFirstDisplay(modules, space, positions) {
    return modules.CommandManager.add({
      name: 'callPrograms', params: { calls: positions.map(recordPosition => ({
        programName: 'onFirstDisplayRecord', programParams: null, recordPosition, idBlock: null, idField: null
      })) }, transactionSpace: space, origin: modules.commandOrigins?.grid
    }, 'now');
  }

  function refreshVisibleRecords(view) {
    if (typeof view._refreshRowValues !== 'function' || !Array.isArray(view.mixinRelRecordsChilds)) return;
    const children = view.mixinRelRecordsChilds;
    const lines = view.mixinTransactionSpace.linesObject;
    const displayed = new Set(lines.getDisplayedLines(Infinity, true));
    const positions = new Map(lines.recordList.map(record => [record.position, record]));
    if (positions.size !== lines.recordList.length) throw Error('stale');
    for (const { recordNode: row, record } of children) {
      if (!row?.isConnected || record?.displayedOnce !== true) continue;
      if (!view.el.contains(row) || !displayed.has(record) || positions.get(record.position) !== record ||
          row.dataset.recordPosition !== String(record.position)) throw Error('stale');
    }
    children.forEach((child, index) => {
      if (!child.recordNode?.isConnected || child.record?.displayedOnce !== true) return;
      if (!Array.isArray(child.__displayedValues)) throw Error('structure');
      // Cache de présentation uniquement : forcer le moteur OP@LE à repeindre
      // depuis les champs de la pièce, sans toucher à leur valeur ni à la sélection.
      child.__displayedValues.length = 0;
      view._refreshRowValues(index);
      if (Number(child.recordNode.dataset.recordPosition) !== child.record.position) throw Error('labels');
      view.columns.forEach((column, i) => {
        if (column.idBlock !== 'BOCPIE' || !['NUMOCPIE', 'NECOCPIE', 'TIEOCPIE', 'TASOCPIE', 'YNOMTP', 'YNOMTASS', 'SLDOCPIE', 'SLCOCPIE'].includes(column.idField)) return;
        const cell = child.recordNode.children[i], field = child.record.fields.getField(column.idBlock, column.idField);
        if (!cell || !field) throw Error('structure');
        const shown = cell.querySelector('input,textarea')?.value ?? cell.textContent;
        if (String(shown ?? '').trim() !== String(field.displayedValue ?? '').trim()) throw Error('labels');
      });
    });
  }
  async function ensureRecords(view, records, options = {}) {
    const space = view.mixinTransactionSpace, modules = window.loadedModules;
    const owner = view.el?.closest('.Transaction');
    const allowed = '.Transaction[data-mnemo="YGPIE1"],.Transaction[data-mnemo="YCCPIE0"][data-oc-yccpie0-owned]';
    if (!owner?.matches(allowed)) throw Error('structure');
    const lines = space.linesObject, list = lines?.recordList;
    const positions = records.map(record => record.position);
    const previous = queues.get(space) || Promise.resolve();
    const work = previous.catch(() => {}).then(async () => {
      const validate = () => {
        if (!isEnabled()) throw Error('disabled');
        if (!view.el || modules.getView?.(view.el) !== view || !Array.isArray(space.linesObject?.recordList)) throw Error('stale');
        if (view.el.closest('.Transaction') !== owner || !owner.matches(allowed) ||
            view.mixinTransactionSpace !== space || space.linesObject !== lines || lines.recordList !== list ||
            records.some((r,i) => r.position !== positions[i])) throw Error('stale');
        const members = new Set(list);
        if (new Set(list.map(r => r.position)).size !== list.length) throw Error('stale');
        if (records.some(r => !members.has(r))) throw Error('stale');
        if (!isVisible(view.el || view.filterBtn?.closest('.Records-grid')) || space.inEditionMode !== false || space.linesObject.hasSomeModifiedRecords?.()) throw Error('editing');
        if (records.some(r => r.mode !== 'BASED' || !Number.isSafeInteger(r.position) || typeof r.displayedOnce !== 'boolean')) throw Error('structure');
        options.validate?.();
      };
      validate();
      let pending = records.filter(r => !r.displayedOnce);
      const progress = () => options.progress?.({ loaded: records.filter(r => r.displayedOnce).length, total: records.length });
      progress();
      while (pending.length) {
        validate();
        if (space.linesObject.recordList.some(r => r.selected)) throw Error('selection');
        const batch = pending.slice(0, MAX_RECORDS_PER_BATCH);
        await loadFirstDisplay(modules, space, batch.map(record => record.position));
        validate();
        if (batch.some(r => r.displayedOnce !== true)) throw Error('hydration');
        progress(); pending = records.filter(r => !r.displayedOnce);
      }
      validate();
      if (owner.dataset.mnemo === 'YGPIE1') refreshVisibleRecords(view);
      validate();
    });
    queues.set(space, work);
    try { await work; } finally { if (queues.get(space) === work) queues.delete(space); }
  }
  // API MAIN strictement limitée au programme natif de premier affichage.
  window.OC_GRID_HYDRATION = Object.freeze({ ensureRecords });

  const attemptedPresas = new WeakSet();
  let observedPresas = null;
  let refusedPresas = null;
  let loadingPresas = false;

  function presasSnapshot() {
    if (!isEnabled() || document.hidden) return null;
    const grids = [...document.querySelectorAll(PRESAS_GRID)].filter(isVisible);
    if (grids.length !== 1) return null;
    const [grid] = grids;
    const modules = window.loadedModules;
    const manager = modules?.CommandManager;
    if (typeof manager?.add !== 'function' || typeof manager.__hasCommandsInProgress__ !== 'function' ||
        manager.__hasCommandsInProgress__() || modules.commandOrigins?.grid == null) return null;
    const view = modules.getView?.(grid);
    const space = view?.mixinTransactionSpace;
    const lines = space?.linesObject;
    const list = lines?.recordList;
    if (view?.el !== grid || space?.mnemo !== 'YGTFBAC' || space.inEditionMode !== false ||
        space.status?.focusInfos?.transactionMode === 'QUERY' ||
        !Array.isArray(list) || typeof lines.getDisplayedLines !== 'function' ||
        typeof lines.hasSomeModifiedRecords !== 'function' || lines.hasSomeModifiedRecords() ||
        !Array.isArray(view.mixinRelRecordsChilds) || list.some(record => record.selected)) return null;
    const establishment = document.querySelector('.Toolbar__working-environment .Environment__first-label')?.textContent.trim();
    if (!establishment) return null;
    const displayed = lines.getDisplayedLines(Infinity, true);
    if (!Array.isArray(displayed)) return null;
    const members = new Map(list.map(record => [record.position, record]));
    if (members.size !== list.length) return null;
    const gridRect = grid.getBoundingClientRect();
    const displayedMembers = new Set(displayed);
    const rows = [];
    for (const { record, recordNode: row } of view.mixinRelRecordsChilds) {
      if (!grid.contains(row) || !isVisible(row)) continue;
      const rect = row.getBoundingClientRect();
      if (rect.bottom <= Math.max(0, gridRect.top) || rect.top >= Math.min(innerHeight, gridRect.bottom)) continue;
      const position = record?.position;
      if (!Number.isSafeInteger(position) || members.get(position) !== record || !displayedMembers.has(record) ||
          row.dataset.recordPosition !== String(position) || record.mode !== 'BASED' ||
          typeof record.displayedOnce !== 'boolean') return null;
      rows.push({ row, record, position, fields: record.fields });
    }
    if (!rows.length || new Set(rows.map(item => item.position)).size !== rows.length) return null;
    return { modules, grid, view, space, lines, list, establishment, rows, displayed: [...displayed],
      query: space.freezedSearchFields, criteria: JSON.stringify(space.freezedSearchFields ?? null),
      filter: JSON.stringify(lines.filterValues ?? null) };
  }

  function samePresas(before, after) {
    if (!before || !after) return false;
    return ['modules', 'grid', 'view', 'space', 'lines', 'list', 'establishment', 'query', 'criteria', 'filter']
      .every(key => before[key] === after[key]) &&
      before.displayed.length === after.displayed.length &&
      before.displayed.every((record, i) => record === after.displayed[i]) &&
      before.rows.length === after.rows.length &&
      before.rows.every(({ row, record, position, fields }, i) => {
        const other = after.rows[i];
        return row === other.row && record === other.record && position === other.position && fields === other.fields;
      });
  }

  async function checkPresas() {
    if (loadingPresas) return;
    let before;
    try {
      before = presasSnapshot();
      const stable = samePresas(observedPresas, before);
      observedPresas = before;
      if (!stable || samePresas(refusedPresas, before)) return;
      refusedPresas = null;
      const batch = before.rows.filter(({ record }) => !record.displayedOnce && !attemptedPresas.has(record))
        .slice(0, MAX_RECORDS_PER_BATCH);
      if (!batch.length) return;
      loadingPresas = true;
      batch.forEach(({ record }) => attemptedPresas.add(record));
      await loadFirstDisplay(before.modules, before.space, batch.map(({ position }) => position));
      if (!samePresas(before, presasSnapshot())) observedPresas = null;
      if (batch.some(({ record }) => !record.displayedOnce)) refusedPresas = before;
      // Le moteur natif rend les champs. Confort ne repeint aucune cellule du pré-sas.
    } catch (_) {
      if (loadingPresas) refusedPresas = before;
      observedPresas = null;
    } finally {
      loadingPresas = false;
    }
  }

  setInterval(checkPresas, 400);
})();
