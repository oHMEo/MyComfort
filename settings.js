/* Préférences locales uniquement ; aucune donnée de la page n'est enregistrée. */
globalThis.OC = {
  defaults: { enabled: true, loadingProtection: false, palette: 'gray', warmContrast: false, font: '13px', iban: true, snap: true, motion: true },
  normalize(value = {}) {
    if (!value || typeof value !== 'object') value = {};
    return {
      enabled: value.enabled !== false,
      loadingProtection: value.loadingProtection === true,
      palette: ['gray', 'contrast', 'dark', 'olive', 'terracotta', 'mocha'].includes(value.palette) ? value.palette : 'gray',
      warmContrast: value.warmContrast === true,
      font: value.font === '12px' ? '12px' : '13px',
      iban: value.iban !== false,
      snap: value.snap !== false,
      motion: value.motion !== false
    };
  },
  formatIban(value) {
    const compact = String(value).replace(/\s/g, '');
    return compact.match(/.{1,4}/g)?.join(' ') || '';
  }
};

// Lecture locale bornée et préférences partagées entre les composants de la page.
// Une notification récente prend toujours le pas sur une ancienne lecture.
(() => {
  const api = globalThis.browser || globalThis.chrome;
  OC.readLocal = async keys => {
    let last;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await new Promise(resolve => setTimeout(resolve, attempt === 1 ? 200 : 800));
      let timeout;
      try {
        return await Promise.race([api.storage.local.get(keys), new Promise((_, reject) => { timeout = setTimeout(() => reject(Error('Local storage timeout')), 2500); })]);
      } catch (error) { last = error; }
      finally { clearTimeout(timeout); }
    }
    throw last;
  };
  let started = false, revision = 0, snapshot = null, failed = false;
  const listeners = new Set();
  function deliver(subscriber) {
    if (!listeners.has(subscriber)) return;
    try {
      if (snapshot) subscriber.value({ ...snapshot });
      else if (failed) subscriber.error?.();
    } catch (_) { try { subscriber.error?.(); } catch (_) { /* Les autres composants restent indépendants. */ } }
  }
  OC.watchPreferences = (value, error) => {
    const subscriber = { value, error }; listeners.add(subscriber);
    if (!started) {
      started = true;
      api.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !changes.preferences) return;
        revision++; snapshot = OC.normalize(changes.preferences.newValue); failed = false;
        listeners.forEach(deliver);
      });
      const initialRevision = revision;
      OC.readLocal('preferences').then(result => {
        if (revision !== initialRevision) return;
        snapshot = OC.normalize(result.preferences); listeners.forEach(deliver);
      }).catch(() => { if (!snapshot) { failed = true; listeners.forEach(deliver); } });
    } else queueMicrotask(() => deliver(subscriber));
    return () => listeners.delete(subscriber);
  };
})();
