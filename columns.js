/* L'ordre DOM appartient à OP@LE : ne jamais déplacer ses cellules/colgroup.
 * Les lignes sont recyclées par index par le moteur natif. Seul l'ordre CSS
 * change ; la même règle s'applique aux en-têtes et aux lignes futures. */
(() => {
  'use strict';
  const layouts = new Map();
  let sequence = 0;
  const rows = ':scope > tbody > tr, :scope > thead > tr, :scope > tr';
  const slugify = text => text.trim().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'col';

  function collectGrids(scope) {
    return [...scope.querySelectorAll('.grid')].flatMap((element, gridIndex) => {
      const header = element.querySelector(':scope > .grid__header > table');
      const row = header?.querySelector(rows);
      if (!row || row.cells.length < 2) return [];
      const used = new Set();
      const columns = [...row.cells].map((cell, index) => {
        const label = cell.textContent.trim();
        const base = slugify(label);
        let colId = base, occurrence = 1;
        while (used.has(colId)) colId = `${base}-${++occurrence}`;
        used.add(colId);
        return { colId, label, index };
      });
      return [{ gridIndex: String(gridIndex), element, columns }];
    });
  }

  function orderedIds(columns, saved) {
    const ids = columns.map(column => column.colId);
    const result = [];
    for (const id of Array.isArray(saved) ? saved : []) {
      if (ids.includes(id) && !result.includes(id)) result.push(id);
    }
    for (const id of ids) if (!result.includes(id)) result.push(id);
    return result;
  }

  function clear(element) {
    layouts.get(element)?.style.remove();
    layouts.delete(element);
    element.removeAttribute('data-opale-columns');
  }

  function apply(grid, visibility, savedOrder, enabled = true) {
    const { element, columns } = grid;
    const order = orderedIds(columns, savedOrder);
    const hidden = columns.map(column => visibility?.[column.colId] === false);
    const reordered = order.some((id, index) => id !== columns[index].colId);
    if (!enabled || (!reordered && !hidden.includes(true))) { clear(element); return; }

    const header = element.querySelector(':scope > .grid__header > table');
    const row = header?.querySelector(rows);
    const cols = [...(header?.querySelectorAll(':scope > colgroup > col') || [])];
    if (!row || cols.length !== columns.length) { clear(element); return; }
    // Les deux tables OP@LE partagent les largeurs des <col>. Leur attribut
    // width est mis à jour au redimensionnement ; aucun contenu métier lu.
    const widths = cols.map(col => {
      const value = col.style.width || col.getAttribute('width') || col.dataset.originalWidth;
      return /^\d+(?:\.\d+)?(?:px)?$/.test(value || '') ? parseFloat(value) : NaN;
    });
    if (widths.some(width => !Number.isFinite(width))) { clear(element); return; }
    let layout = layouts.get(element);
    if (!layout) {
      const style = document.createElement('style');
      style.dataset.opaleColumnsStyle = '1.0.7';
      layout = { id: `oc-columns-${++sequence}`, style };
      layouts.set(element, layout);
    }
    const selector = `.grid[data-opale-columns="${layout.id}"] > :is(.grid__header,.grid__body) > table`;
    const rowSelector = `${selector} > :is(thead,tbody,tfoot) > tr, ${selector} > tr`;
    // Ne pas attribuer de colonnes à une ligne de chargement / cellule fusionnée.
    const regularRow = `:is(${rowSelector}):has(> :nth-child(${columns.length})):not(:has(> :nth-child(${columns.length + 1}))):not(:has(> [colspan]:not([colspan="1"])))`;
    const total = widths.reduce((sum, width, index) => sum + (hidden[index] ? 0 : width), 0);
    const rules = [
      `${selector}{display:block!important;width:${total}px!important;min-width:0!important;max-width:none!important;}`,
      `${selector} > colgroup{display:none!important;}`,
      `${selector} > :is(thead,tbody,tfoot){display:block!important;}`,
      `:is(${rowSelector}){display:block!important;width:${total}px!important;}`,
      `${regularRow}{display:flex!important;flex-wrap:nowrap!important;}`
    ];
    columns.forEach((column, index) => {
      rules.push(`${regularRow} > :nth-child(${index + 1}){order:${order.indexOf(column.colId)}!important;flex:0 0 ${widths[index]}px!important;width:${widths[index]}px!important;min-width:0!important;max-width:none!important;box-sizing:border-box!important;${hidden[index] ? 'display:none!important;' : ''}}`);
    });
    const css = rules.join('\n');
    if (layout.style.textContent !== css) layout.style.textContent = css;
    if (element.getAttribute('data-opale-columns') !== layout.id) element.setAttribute('data-opale-columns', layout.id);
    if (!layout.style.isConnected) document.documentElement.append(layout.style);
  }

  function prune() {
    for (const element of layouts.keys()) if (!element.isConnected) clear(element);
  }

  globalThis.OC_COLUMNS = Object.freeze({ collectGrids, orderedIds, apply, prune });
})();
