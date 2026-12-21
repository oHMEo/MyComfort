(() => {
  const api = globalThis.browser || globalThis.chrome;
  const form = document.querySelector('form');
  const status = document.querySelector('#status');
  const controls = Object.fromEntries(Object.keys(OC.defaults).map(key => [key, document.getElementById(key)]));
  function show(value) {
    const settings = OC.normalize(value);
    for (const [key, control] of Object.entries(controls)) {
      if (control.type === 'checkbox') control.checked = settings[key];
      else control.value = settings[key];
    }
    document.querySelector('#options').disabled = !settings.enabled;
    controls.warmContrast.disabled = !['olive', 'terracotta'].includes(settings.palette);
  }
  let pending = Promise.resolve();
  function save(value) {
    show(value);
    pending = pending.then(() => api.storage.local.set({ preferences: OC.normalize(value) })).then(() => {
      status.textContent = 'Réglages enregistrés · application immédiate dans OP@LE.';
    }).catch(() => { status.textContent = 'Échec de l’enregistrement. Réessayez.'; });
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('change', () => save(Object.fromEntries(Object.entries(controls).map(([key, control]) => [key, control.type === 'checkbox' ? control.checked : control.value]))));
  document.querySelector('#reset').addEventListener('click', () => save(OC.defaults));
  document.querySelector('#changes').addEventListener('click', event => OC_INFO.open(event.currentTarget));
  form.inert = true;
  api.storage.local.get('preferences').then(result => {
    show(result.preferences);
    status.textContent = 'Réglages appliqués aux pages OP@LE autorisées.';
    form.inert = false;
  }).catch(() => { status.textContent = 'Impossible de charger les réglages. Rouvrez le menu.'; });

  const colMgr = document.querySelector('#colMgr');
  const colMgrEmpty = document.querySelector('#colMgrEmpty');
  let columns = {};

  function render() {
    colMgr.innerHTML = '';
    const tables = Object.keys(columns);
    if (!tables.length) { colMgr.appendChild(colMgrEmpty); return; }
    for (const tableId of tables) {
      const table = columns[tableId];
      const cols = table.columns || [];
      const gridState = table.state || {};
      const wrap = document.createElement('div');
      wrap.className = 'col-group';
      const title = document.createElement('h3');
      title.textContent = table.tx && table.tx.code ? `${table.tx.code} · Table ${Number(tableId.split('-')[1]) + 1}` : tableId;
      wrap.appendChild(title);
      for (const col of cols) {
        const label = document.createElement('label');
        label.className = 'switch';
        const span = document.createElement('span');
        span.textContent = col.label;
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.dataset.table = tableId;
        chk.dataset.col = col.colId;
        chk.checked = col.colId in gridState ? gridState[col.colId] !== false : true;
        chk.addEventListener('change', () => {
          table.state[col.colId] = chk.checked;
          api.tabs.query({ active: true, currentWindow: true }, tabs => {
            const tabId = tabs && tabs[0] && tabs[0].id;
            if (tabId != null) api.tabs.sendMessage(tabId, {
              type: 'setColumns', txCode: table.tx?.code,
              gridIndex: tableId.slice('table-'.length), value: { ...table.state }
            });
          });
        });
        label.append(span, chk);
        wrap.appendChild(label);
      }
      colMgr.appendChild(wrap);
    }
  }

  api.tabs.query({ active: true, currentWindow: true }, tabs => {
    const tabId = tabs && tabs[0] && tabs[0].id;
    if (tabId == null) return;
    api.tabs.sendMessage(tabId, { type: 'requestColumns' }, response => {
      if (response && Object.keys(response).length) columns = response;
      render();
    });
  });
})();
