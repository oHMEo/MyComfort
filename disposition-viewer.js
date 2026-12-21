/* Pont MAIN borné au seul masque d'affichage Visionneur de GTIDOC.
 * Pas d'appel de transaction ni de commande métier, pas de stockage. */
(() => {
  'use strict';
  window.addEventListener('opale:dispositionViewer', async event => {
    let token;
    try { token = JSON.parse(event.detail).token; } catch (_) { return; }
    if (typeof token !== 'string' || !/^[\w-]{36}$/.test(token)) return;
    let ok = false;
    try {
      const w = [...document.querySelectorAll('#transactionsSpace .window.window--movable')].find(w => w.dataset.ocDispositionViewer === token);
      const t = w?.querySelector('.Transaction[data-mnemo]');
      if (document.documentElement.getAttribute('data-opale-confort-grid-hydration') !== 'enabled' || t?.dataset.mnemo !== 'GTIDOC' || !w.getClientRects().length) return;
      const choices = t.querySelectorAll('.ChoiceMask');
      if (choices.length !== 1 || typeof window.loadedModules?.getView !== 'function') return;
      const view = window.loadedModules.getView(choices[0]);
      const masks = view?.masksList?.filter(m => m.label === 'Visionneur' && m.idForm === 'GTIDOC');
      const form = view?.getNonDecoratorElmt?.();
      // Ne pas reconstruire un formulaire en cours de saisie/import.
      if (masks?.length !== 1 || form?.mixinTransactionSpace?.inEditionMode !== false || typeof form.mixin_changeMask !== 'function' || typeof form.mixin_getMaskNumber !== 'function') return;
      if (form.mixin_getMaskNumber() !== masks[0].number) await form.mixin_changeMask(masks[0].number);
      ok = true;
    } catch (_) {
      // Une interface native inconnue reste intégralement sous la main d'OP@LE.
    } finally {
      window.dispatchEvent(new CustomEvent('opale:dispositionViewerDone', { detail: JSON.stringify({ token, ok }) }));
    }
  });
})();
