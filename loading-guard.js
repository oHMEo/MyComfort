// Protection facultative de la page OP@LE, sans accès aux commandes ni aux données.
(() => {
  'use strict';
  if (window.top !== window) return;

  // Collection native actualisée par le navigateur, sans parcourir les grilles.
  const wheels = document.getElementsByClassName('circular-progress');
  const veil = document.createElement('div');
  veil.className = 'oc-loading-veil';
  veil.setAttribute('role', 'status');
  const message = document.createElement('span');
  message.textContent = 'Traitement en cours…';
  veil.append(message);

  function visible(element) {
    if (!element.matches('.Loading.loader svg.circular-progress')) return false;
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.bottom > 0 &&
      rect.left < innerWidth && rect.top < innerHeight;
  }

  let enabled = false, frame = 0;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; refresh(); });
  }
  function refresh() {
    const busy = enabled && Array.prototype.some.call(wheels, visible);
    if (busy) {
      if (!veil.isConnected) document.documentElement.append(veil);
      // Une animation CSS peut masquer la roue sans nouvelle mutation du DOM.
      schedule();
    } else if (veil.isConnected) veil.remove();
    return busy;
  }

  // Le voile laisse passer les événements. Seules les actions de l'utilisateur
  // hors des dialogues et des réglages sont interceptées, jamais rejouées.
  const exceptions = [
    '[data-opale-confort-menu]', '[data-oc-settings-panel]', 'dialog[open]',
    '[role="dialog"]', '[role="alertdialog"]', '.window--popuped',
    '.Popup--popuped :is(button,input,select,textarea,a[href],[role="button"],[tabindex])'
  ].join(',');
  function protect(event) {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    if (event.type === 'keydown' && event.key !== 'Enter' &&
        !(event.key === ' ' && event.target.closest('button,[role="button"]'))) return;
    if (event.target.closest(exceptions) || !refresh()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  const events = ['pointerdown', 'mousedown', 'click', 'auxclick', 'dblclick', 'keydown'];
  const observer = new MutationObserver(() => {
    if (wheels.length || veil.isConnected) schedule();
  });
  function configure(active) {
    if (active === enabled) return;
    enabled = active;
    if (enabled) {
      observer.observe(document.documentElement, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden']
      });
      window.addEventListener('resize', schedule);
      for (const type of events) window.addEventListener(type, protect, true);
    } else {
      observer.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener('resize', schedule);
      for (const type of events) window.removeEventListener(type, protect, true);
    }
    refresh();
  }
  OC.watchPreferences(p => configure(p.enabled && p.loadingProtection === true), () => configure(false));
})();
