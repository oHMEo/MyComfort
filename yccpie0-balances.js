/* Développement des soldes : consultation locale du résultat natif YCCPIE0. */
(() => {
  'use strict';
  if (window.top !== window || document.querySelector('[data-oc-balances]')) return;

  const create = (tag, text) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const host = create('div');
  host.dataset.ocBalances = '';
  const root = host.attachShadow({ mode: 'open' });
  const style = create('style', `
    :host{font:13px/1.45 "Segoe UI",system-ui,sans-serif;color:var(--oc-text,#20374c)}
    *{box-sizing:border-box}[hidden]{display:none}
    dialog{position:fixed;inset:72px auto auto 16px;margin:0;width:min(1240px,calc(100vw - 32px));height:min(740px,calc(100vh - 88px));max-width:calc(100vw - 16px)!important;max-height:calc(100vh - 16px)!important;resize:both;overflow:auto;z-index:100001;padding:0;border:1px solid var(--oc-border,#9badbd);border-radius:8px;background:var(--oc-surface,#fff);color:inherit;box-shadow:0 12px 45px #0004}
    header{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:var(--oc-subtle,#eef3f7);border-bottom:1px solid var(--oc-border,#cbd6df);touch-action:none;cursor:move}
    h2{font-size:18px;margin:0}main{padding:12px 16px}p{margin:6px 0 12px}
    small,.scope{color:var(--oc-muted,#5a7186)}form,.filters{display:flex;flex-wrap:wrap;align-items:end;gap:10px;margin-bottom:12px}
    label{display:grid;gap:4px;font-weight:600}input,select,button{font:inherit;color:inherit;background:var(--oc-surface,#fff);border:1px solid var(--oc-border,#9badbd);border-radius:4px;padding:7px 9px;min-width:0}
    label:first-child input{width:min(270px,75vw)}button,summary{cursor:pointer}button[type=submit]{font-weight:600;background:var(--oc-selected,#d7e6f2)}button:disabled{opacity:.55;cursor:default}
    :focus-visible{outline:2px solid var(--oc-accent,#3171a4);outline-offset:2px}
    .status{padding:8px 10px;background:var(--oc-subtle,#eef3f7);border-left:3px solid var(--oc-accent,#477c9c)}
    .control-totals{width:auto;margin:0 0 12px;border:1px solid var(--oc-border,#cbd6df);border-radius:6px;overflow:hidden}
    .control-totals :is(th,td){position:static;min-width:0;padding:5px 8px;white-space:normal;overflow-wrap:normal}
    .control-totals tr:last-child>*{border-bottom:0}
    .filters .export{min-height:30px;padding:4px 8px;margin-inline-start:auto;white-space:nowrap;font-weight:600}
    .errors{color:inherit;border-left:3px solid #ba4f46;padding:6px 9px 6px 28px}
    details{margin-bottom:6px;border:1px solid var(--oc-border,#cbd6df);border-radius:4px}
    summary{padding:8px 10px;background:var(--oc-subtle,#eef3f7);overflow-wrap:anywhere}
    .table{overflow:auto;max-height:340px}table{width:100%;border-collapse:separate;border-spacing:0;font-size:12px}
    th,td{padding:6px 8px;text-align:left;border-bottom:1px solid var(--oc-border,#dbe3ea);vertical-align:top}
    th{position:sticky;top:0;background:var(--oc-subtle,#eef3f7);white-space:nowrap}td{min-width:82px;overflow-wrap:anywhere}
    .text{min-width:155px}.number{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
    dialog{border-radius:12px;scroll-padding-top:72px}
    header{box-shadow:inset 4px 0 var(--oc-accent,#3171a4)}
    main{padding:16px}
    form{gap:7px 8px;padding:8px;background:var(--oc-subtle,#eef3f7);border:1px solid var(--oc-border,#cbd6df);border-radius:8px}
    form>label,.filters>label{gap:3px;font-size:12px}
    form>label,.filters>label,.type-picker{max-inline-size:100%}
    form>label>input,form>button,.type-picker>summary,.filters select,.filters input{block-size:30px;padding:4px 8px;font-size:12px;line-height:20px}
    .filters input[type=search]{inline-size:260px;max-inline-size:100%}
    th .sort{display:inline-flex;align-items:center;gap:5px;padding:0 2px;background:transparent;border:0;border-radius:3px;font-weight:inherit}
    .sort span{color:var(--oc-muted,#5a7186)}
    th[aria-sort] .sort span{color:var(--oc-accent,#3171a4)}
    form input[name=accounts]{inline-size:152px;max-inline-size:100%}
    form input[name=tier]{inline-size:147px;max-inline-size:100%}
    .tier-lookup,.search-action{white-space:nowrap}
    label{min-width:0}select{max-width:100%}input[type=checkbox]{accent-color:var(--oc-accent,#3171a4)}
    dialog{
      --oc-balances-hover:color-mix(in srgb,var(--oc-hover,#e2eef8) 74%,var(--oc-accent,#3171a4));
      --oc-column-rule:color-mix(in srgb,var(--oc-border,#cbd6df) 45%,transparent);
      --oc-balance-tint:color-mix(in srgb,var(--oc-selected,#d7e6f2) 38%,transparent)
    }
    button,summary,.type-option,td{transition:background-color .12s,border-color .12s}
    button:not(:disabled):hover,summary:hover,.type-option:hover{
      background:var(--oc-balances-hover)
    }
    button:not(:disabled):hover{border-color:var(--oc-accent,#3171a4)}
    tbody tr:nth-child(even)>td{background:var(--oc-subtle,#eef3f7)}
    tbody tr:hover>td{background:var(--oc-balances-hover)}
    :is(th,td):not(:last-child){border-inline-end:1px solid var(--oc-column-rule)}
    .balance{font-weight:700}
    td.balance{box-shadow:inset 0 0 0 100vmax var(--oc-balance-tint)}
    tbody tr:hover>td.balance{box-shadow:none}
    .amount{color:var(--oc-muted,#5a7186)}
    td.amount{font-style:italic}
    details[open]>summary{background:var(--oc-selected,#d7e6f2);font-weight:600}
    details[open]>summary:hover{background:var(--oc-balances-hover)}
    summary{border-inline-start:3px solid transparent}
    details[open]>summary,summary:hover{border-inline-start-color:var(--oc-accent,#3171a4)}
    .type-picker{position:relative;margin:0;inline-size:194px;min-inline-size:0;border:0}
    .type-picker>summary{background:var(--oc-surface,#fff);border:1px solid var(--oc-border,#9badbd);border-radius:4px;white-space:nowrap}
    .type-picker[open]>summary,.type-picker>summary:hover{border-color:var(--oc-accent,#3171a4)}
    .type-menu{position:absolute;z-index:3;inset:calc(100% + 4px) 0 auto;max-block-size:min(320px,50vh);overflow:auto;padding:8px;background:var(--oc-surface,#fff);border:1px solid var(--oc-border,#9badbd);border-radius:6px;box-shadow:0 6px 16px #0002}
    .type-list{display:grid;gap:2px;margin:0 0 8px;padding:0;border:0}
    .type-option{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:start;gap:6px;padding:3px 6px;border-radius:4px;cursor:pointer;font-size:11px;font-weight:400}
    .type-option:has(input:checked){background:var(--oc-selected,#d7e6f2)}
    .type-option:has(input:checked):hover{background:var(--oc-balances-hover)}
    .type-option input{margin:2px 0 0}
    .type-menu>label input{width:100%}
    .type-menu>button{margin-top:8px}
    th.piece,td.piece{position:sticky;inset-inline-start:0;background:var(--oc-surface,#fff);z-index:1;white-space:nowrap}
    th.piece{z-index:2;background:var(--oc-subtle,#eef3f7)}
    td.piece button{padding:0 6px;margin-inline-start:6px;min-height:22px}
    .settled{display:flex;align-items:center;justify-content:space-between;gap:6px;white-space:nowrap;font-variant-numeric:tabular-nums}
    .settled meter{appearance:none;inline-size:48px;block-size:7px;border:0;border-radius:4px;background:var(--oc-selected,#d7e6f2);overflow:hidden}
    .settled meter::-moz-meter-bar{background:var(--oc-accent,#3171a4)}
    .settled meter::-webkit-meter-bar{background:var(--oc-selected,#d7e6f2);border:0}
    .settled meter::-webkit-meter-optimum-value{background:var(--oc-accent,#3171a4)}
    .subgroups{padding:8px 8px 2px 12px;border-inline-start:1px solid var(--oc-border,#cbd6df)}
    @media(prefers-reduced-motion:reduce){button,summary,.type-option,td{transition:none}}
    @media print{:host{display:none!important}}
  `);
  const dialog = create('dialog');
  dialog.setAttribute('aria-labelledby', 'oc-balances-title');
  const header = create('header'), title = create('h2', 'Développement des soldes');
  title.id = 'oc-balances-title';
  const heading = create('div');
  heading.append(title, create('small', 'Opale Confort · Consultation YCCPIE0'));
  const close = create('button', 'Fermer');
  close.type = 'button';
  close.onclick = () => dialog.close();
  header.append(heading, close);

  const main = create('main'), scope = create('p'), form = create('form'), filters = create('div');
  scope.className = 'scope';
  filters.className = 'filters';
  function control(container, label, element) {
    const wrapper = create('label', label);
    element.setAttribute('aria-label', label);
    wrapper.append(element);
    container.append(wrapper);
    return element;
  }
  function input(container, label, name, type) {
    const element = control(container, label, create('input'));
    element.name = name;
    element.type = type;
    return element;
  }
  const accounts = input(form, 'Comptes (facultatif)', 'accounts', 'text');
  accounts.placeholder = '411200, 411300';
  accounts.title = 'Séparez les numéros complets par une virgule ou un espace.';
  const from = input(form, 'Pièces depuis', 'from', 'date');
  from.required = true;
  from.min = from.value = '1900-01-01';
  const tier = input(form, 'N° de tiers (facultatif)', 'tier', 'text');
  tier.placeholder = 'Numéro exact OP@LE';
  tier.maxLength = 20;
  const findTier = create('button', 'Trouver un tiers');
  findTier.type = 'button';
  findTier.className = 'tier-lookup';
  findTier.title = 'Rechercher par nom dans la liste de valeurs OP@LE';
  form.append(findTier);
  const typePicker = create('details'), typeSummary = create('summary');
  typePicker.className = 'type-picker';
  typeSummary.append(create('strong', 'Types de tiers'), document.createTextNode(' · '));
  const typeCount = create('span');
  typeSummary.append(typeCount);
  const typeMenu = create('div'), typeList = create('fieldset');
  typeMenu.className = 'type-menu';
  typeList.className = 'type-list';
  typeList.setAttribute('aria-label', 'Types de tiers');
  typeMenu.append(typeList);
  const customType = input(typeMenu, 'Autre code de type', 'customType', 'text');
  customType.maxLength = 20;
  const clearTypes = create('button', 'Tous les types');
  clearTypes.type = 'button';
  typeMenu.append(clearTypes);
  typePicker.append(typeSummary, typeMenu);
  dialog.addEventListener('pointerdown', event => {
    if (typePicker.open && !typePicker.contains(event.target)) typePicker.open = false;
  });
  typePicker.addEventListener('keydown', event => {
    if (!typePicker.open || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    typePicker.open = false;
    typeSummary.focus();
  });
  form.append(typePicker);
  const submit = create('button', 'Rechercher');
  submit.className = 'search-action';
  submit.type = 'submit';
  form.append(submit);
  const grouping = control(filters, 'Regrouper par', create('select'));
  grouping.name = 'grouping';
  const subGrouping = control(filters, 'Puis par', create('select'));
  subGrouping.name = 'subGrouping';
  const pieceSearch = input(filters, 'Chercher dans les pièces', 'pieceSearch', 'search');
  pieceSearch.placeholder = 'N° de pièce, tiers, libellé, référence…';
  const age = control(filters, 'Ancienneté', create('select'));
  const exportButton = create('button', 'Exporter Excel');
  exportButton.className = 'export';
  exportButton.type = 'button';
  exportButton.disabled = true;
  filters.append(exportButton);
  const setOptions = (select, values) => select.replaceChildren(...values.map(([value, label]) => {
    const option = create('option', label);
    option.value = value;
    return option;
  }));
  const groupingOptions = [['account','Compte'], ['tier','Tiers'], ['tierType','Type de tiers']];
  setOptions(age, [['','Toutes les échéances'], ['0','Échues avant aujourd’hui'], ['30','Plus de 30 jours'],
    ['90','Plus de 90 jours'], ['365','Plus de 365 jours'], ['missing','Sans date valide']]);
  setOptions(grouping, groupingOptions);
  function updateSubGrouping() {
    const previous = subGrouping.value;
    setOptions(subGrouping, [['','Aucun'], ...groupingOptions.filter(([value]) => value !== grouping.value)]);
    subGrouping.value = previous === grouping.value ? '' : previous;
  }
  updateSubGrouping();
  // Référentiel OP@LE YGKTIE, liste native BQRYOETIE.TYPOETIE
  // (S_OCCGTPAR1), relevé le 6 décembre 2026.
  const defaultTypes = [
    ['AS', 'ASSOCIATION SANS SIRET'],
    ['E', 'Etablissement'],
    ['EL', 'ELEVE'],
    ['ME', 'ENTREPRISE-ORGANISME ETRANGER'],
    ['MO', 'ENTREPRISE-ORGANISME PRIVE'],
    ['OP', 'ORGANISME PUBLIC'],
    ['PH', 'AUTRE PERSONNE PHYSIQUE'],
    ['R', 'Régie'],
    ['RE', 'RESPONSABLE'],
    ['SA', 'Salarié']
  ];
  let typeLabels;
  function formatTierType(code) {
    const label = typeLabels.get(code);
    return label ? `${code} — ${label}` : code;
  }
  const initialMessage = 'Choisissez les critères. Les types de tiers filtrent les pièces lues dans OP@LE.';
  const checkedTypes = new Set();
  function selectedTierTypes() {
    const selection = new Set(checkedTypes);
    const code = customType.value.trim().toUpperCase();
    if (code) selection.add(code);
    return selection;
  }
  function refreshTypeCount() {
    const count = selectedTierTypes().size;
    typeCount.textContent = count ? `${count} sélectionné${count > 1 ? 's' : ''}` : 'Tous';
    typeSummary.setAttribute('aria-label', `Types de tiers · ${typeCount.textContent}`);
  }
  function updateTypes(records) {
    const labels = new Map(defaultTypes);
    const seen = new Map();
    for (const row of records) {
      if (!row.tierType) continue;
      if (!labels.has(row.tierType)) labels.set(row.tierType, '');
      if (!row.tierTypeLabel) continue;
      if (!seen.has(row.tierType)) seen.set(row.tierType, new Set());
      seen.get(row.tierType).add(row.tierTypeLabel);
    }
    for (const [code, names] of seen) {
      if (names.size === 1 && !labels.get(code)) labels.set(code, [...names][0]);
    }
    for (const code of checkedTypes) {
      if (!labels.has(code)) labels.set(code, typeLabels?.get(code) || '');
    }
    typeLabels = labels;
    typeList.replaceChildren(...[...labels.keys()].sort((a,b) => a.localeCompare(b,'fr')).map(code => {
      const label = create('label');
      label.className = 'type-option';
      const box = create('input');
      box.type = 'checkbox';
      box.value = code;
      box.checked = checkedTypes.has(code);
      box.addEventListener('change', () => {
        if (box.checked) checkedTypes.add(code);
        else checkedTypes.delete(code);
        refreshTypeCount();
        render();
      });
      const caption = create('span');
      caption.append(create('strong', code));
      if (labels.get(code)) caption.append(document.createTextNode(` — ${labels.get(code)}`));
      label.append(box, caption);
      return label;
    }));
    refreshTypeCount();
  }
  updateTypes([]);
  const status = create('p', initialMessage);
  status.className = 'status';
  status.setAttribute('role', 'status');
  const errors = create('ul');
  errors.className = 'errors';
  const controlTotals = create('table');
  controlTotals.className = 'control-totals';
  controlTotals.setAttribute('aria-label', 'Récapitulatif des soldes');
  const totalsHead = controlTotals.createTHead().insertRow();
  for (const label of ['Périmètre', 'Pièces', 'Solde débit', 'Solde crédit']) {
    const th = create('th', label);
    th.scope = 'col';
    totalsHead.append(th);
  }
  const totalsBody = controlTotals.createTBody();
  const results = create('div');
  controlTotals.hidden = filters.hidden = errors.hidden = true;
  main.append(scope, form, status, errors, controlTotals, filters, results);
  dialog.append(header, main);
  root.append(style, dialog);
  document.documentElement.append(host);

  const comptable = () => new URLSearchParams(location.search).get('MEN_SPHERE') === 'C';
  const sessionScope = () => document.querySelector('.Toolbar__working-environment .Environment__first-label')?.textContent.trim() || '';
  const today = () => {
    const date = new Date();
    return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  };
  const format = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
  const money = n => format.format(n / 100);
  const day = 86_400_000;
  function dateStamp(value) {
    if (typeof value !== 'string') return null;
    const iso = value.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const time = Date.parse(iso);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === iso ? time : null;
  }
  function balanceTotals(pieces) {
    let debit = 0n, credit = 0n;
    for (const row of pieces) {
      debit += BigInt(row.debit);
      credit += BigInt(row.credit);
    }
    return { debit, credit };
  }
  function totalMoney(cents) {
    const absolute = cents < 0n ? -cents : cents;
    const fraction = String(absolute % 100n).padStart(2, '0');
    const units = absolute / 100n;
    const amount = cents < 0n ? (units ? -units : -0) : units;
    return format.formatToParts(amount).map(p => p.type === 'fraction' ? fraction : p.value).join('');
  }
  const order = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr');
  const fields = [
    ['piece','Pièce','piece'], ['account','Compte'], ['tierName','Tiers principal'], ['responsible','Tiers responsable','text'],
    ['debit','Solde débit','number','balance'], ['settledDebit','Part soldée débit'],
    ['credit','Solde crédit','number','balance'], ['settledCredit','Part soldée crédit'],
    ['amountDebit','Montant débit','number','amount'], ['amountCredit','Montant crédit','number','amount'],
    ['label','Libellé', 'text'], ['complement','Libellé complémentaire', 'text'], ['reference','Référence'],
    ['tier','Code tiers principal'], ['tierType','Type de tiers'], ['part','Échéance n°'],
    ['date','Date de pièce'], ['due','Date d’échéance']
  ];
  const messages = {
    scope: 'Le compte, le tiers ou l’établissement renvoyé ne correspond pas au périmètre de la recherche.',
    ceiling: 'Le plafond OP@LE est encore atteint. Réduisez la période, indiquez un numéro de tiers exact ou précisez les comptes.',
    partial: 'OP@LE a renvoyé un résultat incomplet. Relancez la recherche avec des critères plus précis.',
    existing: 'Une fenêtre YCCPIE0 est déjà ouverte. Fermez-la pour reprendre.',
    stale: 'Le résultat natif a changé pendant sa lecture.',
    establishment: 'L’établissement a changé.',
    timeout: 'Le délai de lecture est dépassé.',
    structure: 'Structure ou identifiants de pièces non confirmés.',
    identity: 'Le répertoire natif renvoie plusieurs codes pour l’établissement actif.',
    balances: 'Un montant ne peut pas être lu avec certitude.',
    type: 'Aucun des résultats reçus ne contient de type de tiers renseigné.',
    native: 'OP@LE n’a pas confirmé le résultat.'
  };
  let enabled = false, generation = 0, working = false, current = '', rows = [], failures = [], searched = false;
  let returnFocus = null, resultDate = '';
  let pending = null;
  let verifiedTotals, exportState = null, exporting = false;
  const tableSorts = new Map();
  let groupsBeforeText = null;
  const openGroups = () => new Set([...results.querySelectorAll('details[open]')].map(e => e.dataset.groupKey));

  function clear(message) {
    generation++;
    rows = [];
    failures = [];
    searched = false;
    resultDate = '';
    exportState = null;
    exportButton.disabled = true;
    results.replaceChildren();
    errors.replaceChildren();
    totalsBody.replaceChildren();
    controlTotals.hidden = filters.hidden = errors.hidden = true;
    updateTypes([]);
    status.textContent = message;
  }

  window.addEventListener('opale:yccpie0Response', event => {
    try {
      if (!pending || typeof event.detail !== 'string' || event.detail.length > 10_000_000) return;
      const response = JSON.parse(event.detail);
      if (response.id !== pending.id || response.token !== pending.token) return;
      if (response.progress === 'ceiling-warning') {
        if (dialog.open) dialog.hidden = pending.hidDialog = true;
        return;
      }
      const { resolve, reject, timer } = pending;
      if (pending.hidDialog) dialog.hidden = false;
      pending = null;
      clearTimeout(timer);
      if (response.error) reject(Error(response.error));
      else resolve(response.data);
    } catch (_) { /* Réponse non reconnue. */ }
  });
  function query(action, criteria = {}) {
    return new Promise((resolve, reject) => {
      const id = crypto.randomUUID(), token = crypto.randomUUID();
      const timer = setTimeout(() => {
        if (pending?.hidDialog) dialog.hidden = false;
        pending = null;
        reject(Error('timeout'));
      }, action === 'lookupTier' ? 350000 : 180000);
      pending = { id, token, timer, resolve, reject };
      window.dispatchEvent(new CustomEvent('opale:yccpie0Request', { detail: JSON.stringify({
        action, id, token, ...criteria
      }) }));
    });
  }

  async function readAccount(account, criteria, valid) {
    const periods = [{ from: criteria.from, to: criteria.to }];
    const complete = [];
    const isoDate = time => new Date(time).toISOString().slice(0, 10);
    // Borner les consultations natives si les sous-périodes restent denses.
    for (let attempt = 0; periods.length && valid(); attempt++) {
      if (attempt === 31) throw Error('ceiling');
      const period = periods.pop();
      if (attempt) status.textContent = `Lecture ${account || 'de tous les comptes'} · ${period.from} au ${period.to}`;
      let batch;
      try {
        ({ rows: batch } = await query('balances', { ...criteria, ...period, accountFrom: account, accountTo: account }));
      } catch (error) {
        if (error.message !== 'ceiling' || period.from === period.to) throw error;
        const first = Date.parse(period.from), last = Date.parse(period.to);
        const middle = first + Math.floor((last - first) / day / 2) * day;
        periods.push({ from: isoDate(middle + day), to: period.to }, { from: period.from, to: isoDate(middle) });
        continue;
      }
      if (!valid()) return [];
      if (!Array.isArray(batch) || !batch.every(row => row?.account && (!account || row.account === account) && row.piece && row.establishment &&
        ['debit','credit','amountDebit','amountCredit'].every(key => Number.isSafeInteger(row[key])))) throw Error('structure');
      complete.push(...batch);
    }
    return complete;
  }

  async function search(event, restore) {
    event?.preventDefault();
    if (!enabled || working) return;
    if (!restore) {
      tableSorts.clear();
      groupsBeforeText = null;
    }
    clear('Recherche en cours.');
    const selection = [...new Set(accounts.value.trim().split(/[\s,;]+/).filter(Boolean))];
    if (!selection.length) selection.push('');
    const tierCode = tier.value.trim().toUpperCase();
    if (customType.value.trim() && !/^[A-Z0-9_.-]{1,20}$/.test(customType.value.trim().toUpperCase())) {
      status.textContent = 'Saisissez le code du type de tiers.';
      return;
    }
    current = sessionScope();
    if (!current) {
      status.textContent = 'Établissement actif indisponible.';
      return;
    }
    if (tierCode && !/^[A-Z0-9_.-]{1,20}$/.test(tierCode)) {
      status.textContent = 'Saisissez le numéro exact du tiers, sans espace.';
      return;
    }
    if (selection.some(account => account && !/^\d{6,10}$/.test(account))) {
      status.textContent = 'Saisissez les numéros complets des comptes, séparés par des espaces ou des virgules.';
      return;
    }
    const criteria = { from: from.value, to: today(), tier: tierCode };
    const active = generation, requestedScope = current;
    const valid = () => enabled && active === generation && requestedScope === sessionScope() && criteria.to === today();
    typePicker.open = false;
    working = submit.disabled = findTier.disabled = true;
    const collected = [], problems = [];
    try {
      for (const [index, account] of selection.entries()) {
        if (!valid()) return;
        status.textContent = account ? `Lecture du compte ${account} (${index + 1}/${selection.length})` : 'Lecture des pièces sur tous les comptes.';
        try {
          const batch = await readAccount(account, criteria, valid);
          if (!valid()) return;
          for (const row of batch) collected.push(row);
        } catch (error) {
          if (!valid()) return;
          problems.push([account, error.message]);
          if (['timeout','existing','busy','disabled','establishment','closed','stale','selection'].includes(error.message)) {
            for (const remaining of selection.slice(index + 1)) problems.push([remaining, 'skipped']);
            break;
          }
        }
      }
      if (!valid()) return;
      // Une même identité native sur plusieurs comptes signale un résultat ambigu.
      const owner = new Map(), conflicts = new Set(), identities = new Map();
      for (const row of collected) {
        const key = JSON.stringify([row.establishment, row.piece, row.part]);
        if (owner.has(key)) { conflicts.add(owner.get(key)); conflicts.add(row.account); }
        owner.set(key, row.account);
        if (!row.tier) continue;
        if (!identities.has(row.tier)) identities.set(row.tier, { names: new Set(), types: new Set(), accounts: new Set() });
        const identity = identities.get(row.tier);
        if (row.tierName) identity.names.add(normalize(row.tierName.trim()));
        if (row.tierType) identity.types.add(row.tierType);
        identity.accounts.add(row.account);
      }
      for (const identity of identities.values()) {
        if (identity.types.size > 1 || identity.names.size > 1) identity.accounts.forEach(account => conflicts.add(account));
      }
      const establishments = new Set(collected.map(row => row.establishment));
      if (establishments.size > 1) {
        problems.push(['', 'scope']);
        collected.forEach(row => conflicts.add(row.account));
      } else {
        conflicts.forEach(account => problems.push([account, 'structure']));
      }
      rows = collected.filter(row => !conflicts.has(row.account));
      verifiedTotals = balanceTotals(rows);
      failures = [...problems];
      searched = true;
      resultDate = criteria.to;
      updateTypes(rows);
      if (rows.length && !rows.some(row => row.tierType) && selectedTierTypes().size) {
        problems.push(['', 'type']);
      }
      filters.hidden = !rows.length;
      errors.replaceChildren(...problems.map(issue => create('li', issueText(issue))));
      errors.hidden = !problems.length;
      render(restore);
    } finally { working = false; submit.disabled = findTier.disabled = !enabled; }
  }

  function displayValue(key, value, css) {
    if (css === 'number') return money(value);
    if (value === null) return 'Indisponible';
    if (key === 'tierType' && value) return formatTierType(value);
    if (key === 'date' || key === 'due') {
      const time = dateStamp(value);
      if (time === null) return value ? 'Indisponible' : '—';
      const [year, month, dayOfMonth] = new Date(time).toISOString().slice(0, 10).split('-');
      return `${dayOfMonth}/${month}/${year}`;
    }
    return value || '—';
  }
  const pieceKey = row => JSON.stringify([row.establishment, row.piece, row.part, row.account]);

  function settlement(row, debitSide) {
    const initial = debitSide ? row.amountDebit : row.amountCredit;
    const remaining = debitSide ? row.debit : row.credit;
    const otherInitial = debitSide ? row.amountCredit : row.amountDebit;
    const otherRemaining = debitSide ? row.credit : row.debit;
    if (!initial && !remaining) return undefined;
    if (!initial || otherInitial || otherRemaining || (remaining && Math.sign(initial) !== Math.sign(remaining)) ||
        Math.abs(remaining) > Math.abs(initial)) return null;
    const original = Math.abs(initial), balance = Math.abs(remaining);
    return { original, balance };
  }

  function settledCell(row, debitSide) {
    const amounts = settlement(row, debitSide);
    if (!amounts) return amounts === null ? create('span', '—') : null;
    const { original, balance } = amounts;
    const settled = original - balance;
    const percentage = balance ? Math.min(99.9, Math.round(1000 * settled / original) / 10) : 100;
    const caption = `${money(settled)} soldés sur ${money(original)} · reste ${money(balance)}`;
    const indicator = create('span');
    indicator.className = 'settled';
    indicator.title = caption;
    const bar = create('meter');
    bar.max = original;
    bar.value = settled;
    bar.setAttribute('aria-label', `Part soldée ${debitSide ? 'débit' : 'crédit'} · ${caption}`);
    indicator.append(bar, create('span', `${percentage.toLocaleString('fr-FR')} %`));
    return indicator;
  }

  async function openPiece(row, button) {
    if (!enabled || working || !comptable()) return;
    const requestedScope = sessionScope();
    if (!requestedScope || requestedScope !== current) return;
    const active = generation;
    const restore = {
      groups: openGroups(),
      piece: pieceKey(row), top: dialog.scrollTop, left: button.closest('.table').scrollLeft
    };
    working = submit.disabled = findTier.disabled = true;
    dialog.hidden = true;
    const valid = () => enabled && dialog.open && generation === active && requestedScope === sessionScope() && comptable();
    try {
      const { token, error } = await query('openPiece', {
        rne: requestedScope, piece: row.piece, part: row.part, establishment: row.establishment, account: row.account
      });
      if (!valid()) return;
      if (!/^[-a-f0-9]{36}$/.test(token)) throw Error('piece');
      const target = document.querySelector(`[data-oc-balance-piece-window="${token}"]`);
      if (target) {
        await new Promise(resolve => {
          const observer = new MutationObserver(() => {
            if (target.isConnected && valid()) return;
            observer.disconnect();
            resolve();
          });
          observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true });
        });
      }
      if (!valid()) return;
      if (error) throw Error(error);
      working = false;
      dialog.hidden = false;
      await search(null, restore);
    } catch (error) {
      if (valid()) {
        status.textContent = ({
          existing: 'Une fenêtre YGPIE1 est déjà ouverte. Fermez-la avant de reprendre.',
          piece: 'OP@LE n’a pas confirmé une correspondance unique avec cette échéance.',
          sphere: 'Action réservée à la sphère comptable.'
        })[error.message] || messages[error.message] || messages.native;
        dialog.hidden = false;
        button.focus();
      }
    } finally {
      working = false;
      submit.disabled = findTier.disabled = !enabled;
      dialog.hidden = false;
    }
  }

  function responsibleText(row) {
    return [row.responsibleName, row.responsibleTier].filter(Boolean).join(' · ');
  }

  function issueText([account, code]) {
    return `${account || 'Tous les comptes'} — ${code === 'skipped' ? 'Compte non consulté.' : messages[code] || messages.native}`;
  }

  function renderTotals(pieces, displayedTotals) {
    totalsBody.replaceChildren();
    for (const [label, count, totals] of [
      ['Vérifiées', rows.length, verifiedTotals], ['Affichées', pieces.length, displayedTotals]
    ]) {
      const tr = totalsBody.insertRow();
      const heading = create('th', label);
      heading.scope = 'row';
      tr.append(heading);
      for (const value of [count.toLocaleString('fr-FR'), totalMoney(totals.debit), totalMoney(totals.credit)]) {
        const cell = tr.insertCell();
        cell.className = 'number';
        cell.textContent = value;
      }
    }
    controlTotals.hidden = false;
  }

  function excelAmount(cents) {
    const limit = 999_999_999_999_999n;
    if (cents > limit || cents < -limit) return totalMoney(BigInt(cents));
    return { value: Number(cents) / 100, style: 2 };
  }

  function excelDate(value) {
    const time = dateStamp(value);
    if (time === null) return '';
    if (time < Date.UTC(1900, 0, 1)) return new Date(time).toISOString().slice(0, 10);
    const serial = time / day + 25569 - Number(time < Date.UTC(1900, 2, 1));
    return { value: serial, style: 3 };
  }

  function exportValue(row, key, css) {
    if (css === 'number') return excelAmount(row[key]);
    if (key === 'date' || key === 'due') return excelDate(row[key]);
    if (key === 'tierType') return formatTierType(row.tierType);
    const value = sortValue(row, key);
    if (key === 'settledDebit' || key === 'settledCredit') return value === null ? '' : { value, style: 4 };
    return value;
  }

  exportButton.addEventListener('click', async event => {
    if (!event.isTrusted || !enabled || exporting || !exportState?.pieces.length || current !== sessionScope() ||
        resultDate !== today()) return;
    const { pieces, displayedTotals, selectedTypes, missingType } = exportState;
    const active = generation, rne = current, consultation = resultDate;
    const control = [
      ['Périmètre', 'Pièces / critère', 'Solde débit (€)', 'Solde crédit (€)'],
      ['Pièces vérifiées', rows.length, excelAmount(verifiedTotals.debit), excelAmount(verifiedTotals.credit)],
      ['Pièces affichées', pieces.length, excelAmount(displayedTotals.debit), excelAmount(displayedTotals.credit)],
      ['Établissement', rne],
      ['Date de consultation', excelDate(consultation)],
      ['Pièces depuis le', excelDate(from.value)],
      ['Comptes recherchés', accounts.value.trim() || 'Tous les comptes'],
      ['N° de tiers recherché', tier.value.trim() || 'Tous les tiers'],
      ['Types de tiers', [...selectedTypes].map(formatTierType).join(' · ') || 'Tous les types'],
      ['Recherche dans les pièces', pieceSearch.value.trim()],
      ['Ancienneté', age.selectedOptions[0].textContent],
      ['Couverture', failures.length ? 'Recherche incomplète. Les comptes signalés sont exclus.' : 'Périmètre de recherche vérifié.'],
      ...failures.map(issue => ['Exclusion', issueText(issue)]),
      ...(missingType ? [['Filtre par type', 'Les pièces sans type confirmé sont exclues par le filtre.']] : [])
    ];
    exporting = exportButton.disabled = true;
    exportButton.textContent = 'Export en cours…';
    try {
      const details = [fields.map(([, label, css]) => css === 'number' ? label + ' (€)' : label),
        ...pieces.map(row => fields.map(([key, , css]) => exportValue(row, key, css)))];
      const widths = fields.map(([key, label, css]) => css === 'text' || key === 'tierName' ? 32 : Math.max(14, label.length + 4));
      const bytes = await globalThis.OC_BALANCES_XLSX(control, details, widths);
      if (!enabled || generation !== active || rne !== sessionScope() || consultation !== today()) return;
      const file = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = create('a');
      link.href = URL.createObjectURL(file);
      link.download = `Developpement_des_soldes_${rne.replace(/[^a-z0-9_-]/gi, '_')}_${consultation}.xlsx`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch (_) {
      if (generation === active) status.textContent = 'Le fichier Excel n’a pas pu être créé.';
    } finally {
      exporting = false;
      exportButton.disabled = !exportState?.pieces.length;
      exportButton.textContent = 'Exporter Excel';
    }
  });

  function sortValue(row, key) {
    if (key === 'responsible') return responsibleText(row);
    if (key === 'date' || key === 'due') return dateStamp(row[key]);
    if (key === 'settledDebit' || key === 'settledCredit') {
      const amounts = settlement(row, key === 'settledDebit');
      return amounts ? 1 - amounts.balance / amounts.original : null;
    }
    return row[key];
  }

  function detailTable(group, groupKey) {
    const wrap = create('div'), table = create('table');
    wrap.className = 'table';
    const head = table.createTHead().insertRow();
    const headers = new Map(), entries = [];
    const body = table.createTBody();
    function sortRows({ key, direction }) {
      for (const [field, { th, arrow }] of headers) {
        th.removeAttribute('aria-sort');
        arrow.textContent = '↕';
        if (field !== key) continue;
        th.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
        arrow.textContent = direction === 1 ? '↑' : '↓';
      }
      const sorted = entries.map(({ item, tr }) => ({ tr, value: sortValue(item, key) }));
      sorted.sort((a, b) => {
        const missingA = a.value == null || a.value === '', missingB = b.value == null || b.value === '';
        if (missingA || missingB) return Number(missingA) - Number(missingB);
        const comparison = typeof a.value === 'number' && typeof b.value === 'number' ?
          a.value - b.value : order.compare(a.value, b.value);
        return direction * comparison;
      });
      const sortedRows = document.createDocumentFragment();
      for (const { tr } of sorted) sortedRows.append(tr);
      body.append(sortedRows);
    }
    for (const [key, label, css, emphasis] of fields) {
      const th = create('th'), button = create('button', label), arrow = create('span', '↕');
      th.scope = 'col';
      button.type = 'button';
      button.className = 'sort';
      arrow.setAttribute('aria-hidden', 'true');
      button.append(arrow);
      th.append(button);
      headers.set(key, { th, arrow });
      button.addEventListener('click', () => {
        const previous = tableSorts.get(groupKey);
        const sort = { key, direction: previous?.key === key ? -previous.direction : 1 };
        tableSorts.set(groupKey, sort);
        sortRows(sort);
      });
      if (css) th.className = css;
      if (emphasis) th.classList.add(emphasis);
      head.append(th);
    }
    for (const item of group) {
      const tr = body.insertRow();
      entries.push({ item, tr });
      tr.dataset.pieceKey = pieceKey(item);
      for (const [key, , css, emphasis] of fields) {
        const cell = tr.insertCell(), value = item[key];
        if (css) cell.className = css;
        if (emphasis) cell.classList.add(emphasis);
        if (key === 'settledDebit' || key === 'settledCredit') {
          const indicator = settledCell(item, key === 'settledDebit');
          if (indicator) cell.append(indicator);
          continue;
        }
        if (key === 'responsible') {
          if (item.tierType === 'EL') {
            cell.textContent = responsibleText(item) ||
              (item.responsibleTier === null && item.responsibleName === null ? 'Indisponible' : '—');
          }
          continue;
        }
        cell.textContent = displayValue(key, value, css);
        if (key === 'piece' && item.part && comptable()) {
          const link = create('button', '↗');
          link.type = 'button';
          link.title = 'Ouvrir cette pièce dans YGPIE1';
          link.setAttribute('aria-label', `Ouvrir ${item.piece}, échéance ${item.part}, dans YGPIE1`);
          link.addEventListener('click', () => openPiece(item, link));
          cell.append(link);
        }
      }
    }
    const previousSort = tableSorts.get(groupKey);
    if (previousSort) sortRows(previousSort);
    wrap.append(table);
    return wrap;
  }
  function render(restore) {
    if (!searched) return;
    results.replaceChildren();
    if (!rows.length && failures.length) {
      status.textContent = 'Recherche incomplète. Aucun résultat vérifié dans ce périmètre.';
      return;
    }
    const selectedTypes = selectedTierTypes();
    const text = normalize(pieceSearch.value).trim();
    const words = text ? text.split(/\s+/) : [];
    const asOf = dateStamp(resultDate);
    const ageFilter = age.value;
    const filtered = Boolean(tier.value.trim() || selectedTypes.size || words.length || ageFilter);
    const matching = rows.filter(row => {
      if (selectedTypes.size && !selectedTypes.has(row.tierType)) return false;
      if (ageFilter) {
        const due = dateStamp(row.due);
        const matchesAge = ageFilter === 'missing' ? due === null : due !== null && (asOf - due) / day > Number(ageFilter);
        if (!matchesAge) return false;
      }
      if (!words.length) return true;
      const haystack = normalize([row.piece, row.account, row.tierName, row.tier, responsibleText(row),
        row.label, row.complement, row.reference, row.part, formatTierType(row.tierType)].join(' '));
      return words.every(word => haystack.includes(word));
    });
    const missingType = selectedTypes.size && rows.some(row => !row.tierType);
    const displayedTotals = matching.length === rows.length ? verifiedTotals : balanceTotals(matching);
    renderTotals(matching, displayedTotals);
    exportState = { pieces: matching, displayedTotals, selectedTypes, missingType };
    exportButton.disabled = exporting || !matching.length;
    status.textContent = `${matching.length} pièce(s) ${filtered ? 'après filtrage' : 'affichée(s)'}` +
      (failures.length ? ' · Recherche incomplète. Les comptes signalés sont exclus.' : '') +
      (missingType ? ' · Certaines pièces sans type confirmé sont exclues par le filtre.' : '') +
      (rows.some(row => row.complement === null) ? ' · Libellé complémentaire indisponible sur certaines lignes.' : '');
    const visibleGroups = { groups: restore?.groups, reveal: words.length > 0 && matching.length === 1 };
    renderGroups(results, matching, grouping.value, subGrouping.value, filtered, visibleGroups);
    if (restore?.piece) {
      dialog.scrollTop = restore.top;
      const row = [...results.querySelectorAll('tr[data-piece-key]')].find(e => e.dataset.pieceKey === restore.piece);
      if (row) {
        row.closest('.table').scrollLeft = restore.left;
        row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        row.querySelector('button')?.focus({ preventScroll: true });
      } else if (!failures.length) {
        status.textContent += ' · La pièce ouverte ne figure plus dans les résultats.';
      }
    }
  }

  function renderGroups(container, pieces, by, thenBy, filtered, visibleGroups, parentKey = '') {
    const groups = new Map();
    for (const row of pieces) {
      // Un nom peut être homonyme, absent ou discordant : seul le code groupe.
      const key = row[by] || '';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    for (const [key, group] of [...groups].sort(([a],[b]) => order.compare(a,b))) {
      const names = new Set(group.map(row => row.tierName).filter(Boolean));
      const label = (by === 'tierType' ? formatTierType(key) || 'Type non renseigné' : key || 'Tiers non renseigné') +
        (key && by === 'tier' && names.size === 1 ? ' · ' + [...names][0] : '') +
        (by === 'tier' && names.size > 1 ? ' · Intitulés tiers discordants' : '');
      const { debit, credit } = balanceTotals(group);
      const details = create('details');
      details.dataset.groupKey = JSON.stringify([parentKey, by, key]);
      const qualifier = filtered || by !== 'account' || container !== results ? ' · Sous-total des résultats affichés' : ' · Sous-total de la recherche';
      const totals = qualifier + ` · Solde débit ${totalMoney(debit)} · Solde crédit ${totalMoney(credit)}`;
      details.append(create('summary', `${label} · ${group.length} pièce(s)${totals}`));
      function toggle() {
        if (!details.open) {
          details.children[1]?.remove();
        } else if (details.children.length === 1) {
          if (thenBy) {
            const subgroups = create('div');
            subgroups.className = 'subgroups';
            renderGroups(subgroups, group, thenBy, '', filtered, visibleGroups, details.dataset.groupKey);
            details.append(subgroups);
          } else {
            details.append(detailTable(group, details.dataset.groupKey));
          }
        }
      }
      details.addEventListener('toggle', toggle);
      container.append(details);
      if (visibleGroups.reveal || visibleGroups.groups?.has(details.dataset.groupKey)) {
        details.open = true;
        toggle();
      }
    }
  }

  findTier.addEventListener('click', async () => {
    if (!enabled || working) return;
    const requestedScope = sessionScope();
    if (!requestedScope) {
      status.textContent = 'Établissement actif indisponible.';
      return;
    }
    const active = generation;
    working = submit.disabled = findTier.disabled = true;
    dialog.hidden = true;
    try {
      const result = await query('lookupTier');
      if (!enabled || !dialog.open || generation !== active || requestedScope !== sessionScope()) return;
      if (result?.tier) {
        tier.value = result.tier;
        clear(`Tiers ${result.tier} sélectionné. Lancez la recherche.`);
      }
    } catch (error) {
      if (enabled && dialog.open && generation === active) status.textContent = messages[error.message] || messages.native;
    } finally {
      working = false;
      submit.disabled = findTier.disabled = !enabled;
      dialog.hidden = false;
      if (enabled && dialog.open) tier.focus();
    }
  });
  form.addEventListener('submit', search);
  age.addEventListener('change', () => render({ groups: openGroups() }));
  pieceSearch.addEventListener('input', () => {
    const groups = openGroups();
    if (pieceSearch.value.trim()) {
      groupsBeforeText ??= groups;
      render({ groups });
    } else {
      render({ groups: groupsBeforeText || groups });
      groupsBeforeText = null;
    }
  });
  for (const field of [accounts, from, tier]) {
    field.addEventListener('input', () => clear('Critères modifiés. Relancez la recherche.'));
  }
  clearTypes.addEventListener('click', () => {
    checkedTypes.clear();
    customType.value = '';
    updateTypes(rows);
    render();
  });
  customType.addEventListener('input', () => {
    refreshTypeCount();
    render();
  });
  grouping.addEventListener('change', () => {
    updateSubGrouping();
    render();
  });
  subGrouping.addEventListener('change', () => render());
  function refreshScope() {
    const next = sessionScope();
    if (resultDate && resultDate !== today()) clear('Date modifiée. Relancez la recherche.');
    if (current && current !== next) {
      checkedTypes.clear();
      customType.value = '';
      pieceSearch.value = '';
      age.value = '';
      groupsBeforeText = null;
      tableSorts.clear();
      clear('Établissement modifié. Relancez la recherche.');
    }
    current = next;
    scope.textContent = next ? `${next} · Pièces non soldées · Recherche native au ${today()}` : 'Établissement OP@LE indisponible.';
    from.max = today();
  }
  window.addEventListener('opale:openBalances', event => {
    if (!enabled) return;
    if (dialog.open) { accounts.focus(); return; }
    returnFocus = event.detail || document.activeElement;
    refreshScope();
    dialog.show();
    accounts.focus();
  });
  dialog.addEventListener('close', () => {
    checkedTypes.clear();
    customType.value = '';
    pieceSearch.value = '';
    age.value = '';
    groupsBeforeText = null;
    tableSorts.clear();
    clear(initialMessage);
    returnFocus?.focus?.();
  });
  const environment = new MutationObserver(refreshScope);
  environment.observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  // Le statut ne doit pas engendrer de nouvelles mutations hors du Shadow DOM.
  refreshScope();
  setInterval(() => { if (dialog.open) refreshScope(); }, 15000);
  OC.watchPreferences(preferences => {
    enabled = preferences.enabled;
    submit.disabled = findTier.disabled = !enabled || working;
    if (!enabled) {
      clear('OP@LE Confort est désactivé.');
      if (dialog.open) dialog.close();
    }
  });

  header.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    const rect = dialog.getBoundingClientRect(), x = event.clientX, y = event.clientY;
    header.setPointerCapture(event.pointerId);
    const move = next => {
      dialog.style.left = `${Math.max(0, Math.min(innerWidth - 80, rect.left + next.clientX - x))}px`;
      dialog.style.top = `${Math.max(0, Math.min(innerHeight - 48, rect.top + next.clientY - y))}px`;
    };
    header.addEventListener('pointermove', move);
    header.addEventListener('lostpointercapture', () => header.removeEventListener('pointermove', move), { once: true });
  });
})();
