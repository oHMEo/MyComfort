/* Signature de l'établissement. Seuls le code et la couleur choisis sont mémorisés. */
(() => {
  'use strict';
  if (window.top !== window) return;
  const api = globalThis.browser || globalThis.chrome;
  const storageKey = 'establishmentAppearance';
  const sphere = new URL(location.href).searchParams.get('MEN_SPHERE') || 'default';
  const numberPrefix = 'establishmentNumber.' + location.origin + '|' + sphere + '|';
  const scope = `${storageKey}.${location.origin}|${sphere}|`;
  const host = document.createElement('span');
  host.dataset.opaleConfortIdentity = '1.0.88';
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `:host{display:inline-flex!important;align-self:center!important;flex:0 1 auto!important;min-width:180px!important;max-width:min(650px,50vw)!important;margin-left:12px!important;color:inherit!important;font:12px/1.2 system-ui,sans-serif!important}
    .signature{display:flex;align-items:center;gap:10px;min-width:0;border-left:1px solid #ffffff45;padding-left:12px;padding-block:3px}.mark{width:3px;align-self:stretch;min-height:23px;border-radius:3px;flex:none;background:var(--identity-color,#b9d6ee)}.labels{display:grid;gap:2px;min-width:0}.name{font-size:12px;font-weight:600;white-space:normal;overflow-wrap:anywhere}.codes{font-size:11px;white-space:normal;opacity:.9;font-variant-numeric:tabular-nums;letter-spacing:.025em}@media(max-width:760px){:host{max-width:45vw!important;margin-left:6px!important}.signature{padding-left:6px;gap:6px}}@media print{:host{display:none!important}}`;
  const signature = document.createElement('span'); signature.className = 'signature';
  const mark = document.createElement('span'); mark.className = 'mark'; mark.setAttribute('aria-hidden', 'true');
  const labels = document.createElement('span'); labels.className = 'labels';
  const name = document.createElement('span'); name.className = 'name';
  const codes = document.createElement('span'); codes.className = 'codes';
  labels.append(name, codes); signature.append(mark, labels); shadow.append(style, signature);
  const favicon = document.createElement('link'); favicon.rel = 'icon'; favicon.type = 'image/svg+xml';
  let records = {}, enabled = true, ready = false, revision = 0;
  let current = null, nativeTitle = document.title, appliedTitle = '', previousRne = '';
  let titleRne = '', timer;
  const knownNames = new Map();
  const attempted = new Set();
  const subscribers = new Set();
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  function readDirectory(rne) {
    try {
      const entries = JSON.parse(sessionStorage.getItem(`opaleConfort.establishments.${sphere}`) || '[]');
      if (!Array.isArray(entries)) return null;
      const matches = entries.filter(item => item?.uai === rne && /^P\d{5}$/.test(item.code));
      return matches.length === 1 ? matches[0] : null;
    } catch (_) { return null; }
  }
  function choice() {
    const value = records?.[scope + current?.rne];
    return {
      color: /^#[0-9a-f]{6}$/i.test(value?.color) ? value.color : '',
      code: /^P\d{5}$/.test(value?.code) ? value.code : ''
    };
  }
  function refresh() {
    const rne = clean(document.querySelector('.Toolbar__working-environment .Environment__first-label')?.textContent).toUpperCase();
    if (document.title !== appliedTitle) {
      nativeTitle = document.title;
      titleRne = rne;
    }
    const valid = /^\d{7}[A-Z]$/.test(rne);
    if (valid && (!previousRne || rne === titleRne)) {
      const label = clean(nativeTitle.replace(/\s+-\s+\[[^\]]*\]\s*$/, ''));
      if (label && label !== 'OP@LE' && nativeTitle.includes(' - [')) knownNames.set(rne, label);
    }
    previousRne = rne;
    const directory = valid ? readDirectory(rne) : null;
    current = valid ? { rne, name: clean(directory?.name) || knownNames.get(rne) || '' } : null;
    const menu = document.querySelector('[data-opale-confort-menu]');
    if (!enabled || !ready || !current || !menu) {
      host.remove(); favicon.remove();
      if (appliedTitle && document.title === appliedTitle) document.title = nativeTitle;
      appliedTitle = '';
    } else {
      const saved = choice();
      const storedNumber = records[numberPrefix + rne];
      const code = saved.code || directory?.code || (/^P\d{5}$/.test(storedNumber) ? storedNumber : '');
      if (!code && !attempted.has(rne) && globalThis.OC_ESTABLISHMENTS?.loadFromHome?.(rne)) attempted.add(rne);
      if (directory?.code && storedNumber !== directory.code) {
        records[numberPrefix + rne] = directory.code;
        api.storage.local.set({ [numberPrefix + rne]: directory.code }).catch(() => { delete records[numberPrefix + rne]; });
      }
      name.textContent = current.name || 'Établissement courant';
      codes.textContent = rne + ' · ' + (code || 'N° OP@LE à charger');
      signature.title = [current.name, rne, code].filter(Boolean).join(' · ');
      mark.style.setProperty('--identity-color', saved.color || '#b9d6ee');
      if (menu.nextElementSibling !== host) menu.after(host);
      appliedTitle = [rne, current.name].filter(Boolean).join(' · ');
      if (document.title !== appliedTitle) document.title = appliedTitle;
      if (saved.color) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="3" y="3" width="26" height="26" rx="8" fill="${saved.color}"/><path d="M11 10h10v12H11z" fill="none" stroke="white" stroke-width="2"/></svg>`;
        const href = 'data:image/svg+xml,' + encodeURIComponent(svg);
        if (favicon.getAttribute('href') !== href) favicon.setAttribute('href', href);
        if (!favicon.isConnected) document.head.append(favicon);
      } else favicon.remove();
    }
    subscribers.forEach(update => update());
  }
  function schedule() { if (timer) return; timer = setTimeout(() => { timer = null; refresh(); }, 150); }
  new MutationObserver(schedule).observe(document.documentElement, { subtree: true, childList: true, characterData: true });
  window.addEventListener('storage', schedule);
  document.addEventListener('focusout', schedule);
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('opale:establishmentsUpdated', schedule);
  OC.watchPreferences(value => { enabled = value.enabled; schedule(); });
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const relevant = Object.keys(changes).filter(key => (key.startsWith(scope) || key.startsWith(numberPrefix)));
    if (!relevant.length) return;
    revision++;
    relevant.forEach(key => { records[key] = changes[key].newValue; });
    ready = true; schedule();
  });
  const initialRevision = revision;
  OC.readLocal(null).then(result => {
    const saved = Object.fromEntries(Object.entries(result).filter(([key]) => (key.startsWith(scope) || key.startsWith(numberPrefix))));
    records = revision === initialRevision ? saved : { ...saved, ...records };
    ready = true; refresh();
  }).catch(() => { ready = false; refresh(); });
  function createSettings() {
    const section = document.createElement('fieldset');
    const legend = document.createElement('legend'); legend.textContent = 'Personnalisation'; legend.hidden = true;
    const summary = document.createElement('p');
    const codeLabel = document.createElement('label'); codeLabel.textContent = 'Numéro OP@LE';
    const code = document.createElement('input'); code.type = 'text'; code.maxLength = 6; code.placeholder = 'P00000';
    code.style.cssText = 'display:block;width:100%;box-sizing:border-box;padding:8px;margin-top:5px;font:inherit';
    codeLabel.append(code);
    const colorLabel = document.createElement('label'); colorLabel.textContent = 'Couleur de cet établissement';
    const color = document.createElement('input'); color.type = 'color'; color.style.cssText = 'display:block;width:64px;height:34px;margin-top:5px'; colorLabel.append(color);
    const save = document.createElement('button'); save.type = 'button'; save.textContent = 'Enregistrer';
    const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = 'Couleur par défaut'; reset.style.marginLeft = '8px';
    const loadNumber = document.createElement('button'); loadNumber.type = 'button'; loadNumber.textContent = 'Lire le numéro dans OP@LE';
    loadNumber.addEventListener('click', async () => {
      if (!globalThis.OC_ESTABLISHMENTS?.load) { message.textContent = 'Le lecteur d’établissement est indisponible.'; return; }
      loadNumber.disabled = true;
      try { await OC_ESTABLISHMENTS.load(); refresh(); code.value = choice().code || readDirectory(current?.rne)?.code || records[numberPrefix + current?.rne] || ''; message.textContent = code.value ? 'Numéro repris de la liste native.' : 'Lecture incomplète. Vous pouvez renseigner le numéro.'; }
      catch (_) { message.textContent = 'Lecture indisponible. Réessayez ou renseignez le numéro.'; }
      finally { loadNumber.disabled = false; }
    });
    const message = document.createElement('p'); message.setAttribute('role', 'status');
    const help = document.createElement('p'); help.textContent = 'La couleur repère l’établissement dans le bandeau et l’icône de l’onglet. Le numéro OP@LE est repris de la liste des établissements lorsqu’elle a été chargée.';
    section.append(legend, summary, codeLabel, loadNumber, colorLabel, save, reset, message, help);
    let editingKey = '';
    function update() {
      const key = current ? scope + current.rne : '';
      summary.textContent = current ? [current.name, current.rne].filter(Boolean).join(' · ') : 'Établissement courant indisponible';
      if (key !== editingKey) {
        editingKey = key; message.textContent = '';
        const saved = choice(); code.value = saved.code || readDirectory(current?.rne)?.code || records[numberPrefix + current?.rne] || ''; color.value = saved.color || '#527e9b';
      }
      loadNumber.disabled = save.disabled = reset.disabled = code.disabled = color.disabled = !ready || !enabled || !current;
    }
    async function store(clearColor) {
      const key = editingKey;
      if (!current || key !== scope + current.rne || !ready || !enabled) return;
      const number = code.value.trim().toUpperCase();
      if (number && !/^P\d{5}$/.test(number)) { message.textContent = 'Saisissez un numéro tel que P00000.'; return; }
      save.disabled = reset.disabled = true;
      try {
        const saved = { code: number, color: clearColor ? '' : color.value };
        await api.storage.local.set({ [key]: saved });
        records[key] = saved; refresh();
        if (key === editingKey) message.textContent = 'Personnalisation enregistrée.';
      } catch (_) { message.textContent = 'Enregistrement impossible. Réessayez.'; }
      finally { update(); }
    }
    save.addEventListener('click', () => store(false)); reset.addEventListener('click', () => store(true));
    subscribers.add(update); update();
    return section;
  }
  globalThis.OC_IDENTITY = { createSettings };
})();
