(() => {
  'use strict';
  const api = globalThis.browser || globalThis.chrome;
  const buttonHost = document.createElement('span');
  buttonHost.dataset.opaleConfortMenu = api.runtime?.getManifest?.().version || 'pilot';
  const buttonRoot = buttonHost.attachShadow({ mode: 'closed' });
  const buttonStyle = document.createElement('style');
  buttonStyle.textContent = ':host{display:inline-flex!important;flex:0 0 auto!important;margin-left:6px!important;align-self:center!important;align-items:center!important;gap:6px!important}button{font:600 13px system-ui,sans-serif;border:1px solid #829bb3;border-radius:5px;background:#eef4fa;color:#19364f;padding:4px 10px;cursor:pointer;white-space:nowrap}button:focus-visible{outline:3px solid #81c6ff;outline-offset:2px}@media print{:host{display:none!important}}';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Confort';
  button.title = 'Réglages OP@LE Confort';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-expanded', 'false');
  // Raccourcis du bandeau : favoris Confort, dispositions de cet onglet et pause.
  // Ils restent dans l'hôte du bouton Confort : la barre native garde ses seuls enfants d'origine.
  const shortcutsWrap = document.createElement('span');
  shortcutsWrap.className = 'shortcuts';
  const shortcutsStyle = document.createElement('style');
  shortcutsStyle.textContent = '.shortcuts{display:inline-flex;align-items:center;gap:4px}.shortcuts select,.shortcuts button{box-sizing:border-box;height:26px;font:600 13px system-ui,sans-serif;border:1px solid #829bb3;border-radius:5px;background:#eef4fa;color:#19364f;cursor:pointer}.shortcuts select{max-width:180px;min-width:0;padding:2px 6px}.shortcuts select.favorites{max-width:220px}.shortcuts select[hidden]{display:none!important}.shortcuts button{display:inline-flex;align-items:center;justify-content:center;width:26px;padding:0;flex:0 0 auto}.shortcuts button svg{display:block;width:15px;height:15px;fill:currentColor}.shortcuts :is(select,button):disabled{opacity:.55;cursor:default}.shortcuts :is(select,button):focus-visible{outline:3px solid #81c6ff;outline-offset:2px}@media print{.shortcuts{display:none!important}}';
  const layoutSelect = document.createElement('select');
  layoutSelect.setAttribute('aria-label', 'Appliquer une disposition enregistrée');
  layoutSelect.title = 'Appliquer une disposition enregistrée';
  const pauseButton = document.createElement('button');
  pauseButton.type = 'button';
  const favoritesSelect = document.createElement('select');
  favoritesSelect.className = 'favorites';
  favoritesSelect.hidden = true;
  favoritesSelect.disabled = true;
  favoritesSelect.setAttribute('aria-label', 'Ouvrir un favori OP@LE Confort');
  favoritesSelect.title = 'Ouvrir un favori du groupe Confort de Mes favoris';
  shortcutsWrap.append(layoutSelect, pauseButton, favoritesSelect);
  buttonRoot.append(buttonStyle, shortcutsStyle, shortcutsWrap, button);

  const host = document.createElement('div');
  host.dataset.ocSettingsPanel = '';
  const root = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host{all:initial;position:fixed;z-index:2147483646;width:min(328px,calc(100vw - 24px))}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    section{font:13px/1.35 system-ui,sans-serif;color:var(--oc-text,#20374c);background:var(--oc-surface,#f8fafc);
      border:1px solid var(--oc-border,#839bb1);border-radius:9px;box-shadow:0 6px 24px #0003;padding:10px 12px;overflow:auto}
    header,.check,.palette,.submenu-launcher,.quick-disposition{display:flex;align-items:center;justify-content:space-between;gap:8px}
    header{margin-bottom:6px}
    header label.check{margin:0 0 0 auto;gap:5px}
    header>button:last-child{padding:0;width:28px;height:28px;font-size:18px}
    h2{font-size:15px;margin:0}
    label{display:block;margin:6px 0}
    .check{min-height:28px;cursor:pointer}
    .home>.check{margin:0}
    .palette{margin:3px 0 10px;flex-wrap:wrap}
    .palette select{flex:1 1 152px;min-width:0;margin:0}
    button,select{font:inherit;background:var(--oc-surface,#fff);color:inherit;border:1px solid var(--oc-border,#839bb1);
      border-radius:5px;padding:5px 8px;cursor:pointer;min-height:28px}
    select{display:block;width:100%;margin-top:4px;padding:4px 5px}
    input[type=checkbox]{width:17px;height:17px;margin:0;accent-color:var(--oc-accent,#345570);flex-shrink:0;cursor:pointer}
    button:disabled,fieldset:disabled,.check:has(input:disabled){opacity:.6;cursor:default}
    :focus-visible{outline:2px solid var(--oc-accent,#1970b5);outline-offset:1px}
    p{font-size:12px;margin:5px 0 0;overflow-wrap:anywhere}
    p:empty,.quick-dispositions:empty{display:none}
    fieldset{min-width:0;border:0;padding:0;margin:0}
    legend{padding:0;font-weight:600;margin-bottom:5px}
    .coltx,.window-status,section>p[role=status]{color:var(--oc-muted,#4e667c)}
    .colgrid{border:1px solid var(--oc-border,#cfdbe6);border-radius:6px;margin:6px 0;overflow:hidden}
    .colgrid summary{cursor:pointer;padding:6px 8px;background:var(--oc-query,#eaf1f7);font-weight:600}
    .colgrid[open] summary{border-bottom:1px solid var(--oc-border,#cfdbe6)}
    .collist{max-height:200px;overflow:auto;padding:3px 8px}
    .colitem{display:flex;align-items:center;gap:6px;margin:4px 0}
    .colitem .collabel{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .colitem button{width:26px;height:26px;min-height:26px;padding:0;flex:0 0 auto;font-weight:700;line-height:1}
    .window-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
    .window-actions button{padding:4px 2px;font-size:12px}
    .quick-dispositions{display:grid;gap:4px;max-height:155px;overflow:auto;margin:5px 0}
    .quick-disposition{text-align:left}
    .quick-disposition>span:first-child{overflow-wrap:anywhere}
    .dispositions-button{width:100%;text-align:left;margin-top:5px}
    nav{display:grid;gap:1px;margin:8px 0 3px;padding:4px 0;border-block:1px solid var(--oc-border,#cfdbe6)}
    .submenu-launcher{width:100%;text-align:left;padding:4px 6px;background:transparent;border-color:transparent;font-weight:600}
    .submenu-launcher>span:last-child{font-size:18px;line-height:1}
    button:enabled:hover,.quick-disposition[aria-pressed=true]{background:var(--oc-hover,#e5edf6);border-color:var(--oc-border,#839bb1)}
    .changes-button{padding:2px 0;min-height:24px;background:transparent;border:0;text-decoration:underline;font-size:12px}
    .submenu-panel{overflow:visible;padding:0;border:0;box-shadow:none;background:transparent}
    .submenu-panel header{justify-content:flex-start}
    .submenu-panel header button{white-space:nowrap;font-size:12px}
    .submenu-panel header h2{font-size:14px}
    .submenu-panel details>summary{cursor:pointer;padding:6px 0;font-weight:600}
    .submenu-panel details+details{margin-top:4px;border-top:1px solid var(--oc-border,#cfdbe6)}
    @media print{:host{display:none!important}}
  `;
  const motionStyle = `@media (prefers-reduced-motion: no-preference) {
    :host([data-motion]) button:enabled { transition: background-color 120ms ease-out, box-shadow 90ms ease-out }
    :host([data-motion]) button:enabled:active { box-shadow: inset 0 2px 4px #102a4140 }
  }`;
  buttonStyle.textContent += motionStyle;
  style.textContent += motionStyle;
  const panel = document.createElement('section');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Réglages OP@LE Confort');
  const header = document.createElement('header');
  const title = document.createElement('h2');
  title.textContent = 'OP@LE Confort';
  const close = document.createElement('button');
  close.type = 'button'; close.textContent = '×'; close.setAttribute('aria-label', 'Fermer les réglages');
  header.append(title, close); panel.append(header);
  const controls = {};
  function checkbox(key, text, parent) {
    const label = document.createElement('label'); label.className = 'check'; label.append(document.createTextNode(text));
    const input = document.createElement('input'); input.type = 'checkbox'; input.dataset.setting = key;
    controls[key] = input; label.append(input); parent.append(label);
  }
  checkbox('enabled', 'Activé', header);
  header.append(close);
  const group = document.createElement('fieldset');
  checkbox('loadingProtection', 'Protection pendant le chargement', group);
  controls.loadingProtection.closest('label').title = 'Bloquer les clics et afficher un voile tant que la roue bleue d’OP@LE est visible.';
  function select(key, text, choices) {
    const label = document.createElement('label'); label.textContent = text;
    const input = document.createElement('select'); input.dataset.setting = key;
    for (const [value, text] of choices) { const option = document.createElement('option'); option.value = value; option.textContent = text; input.append(option); }
    controls[key] = input; label.append(input); group.append(label);
  }
  select('palette', 'Palette de couleurs', [['gray', 'Gris bleuté / neutre'], ['contrast', 'Contraste renforcé'], ['dark', 'Mode sombre'], ['olive', 'Lin & olive'], ['terracotta', 'Sable & terracotta'], ['mocha', 'Mocha (sombre doux)']]);
  checkbox('warmContrast', 'Renforcer le contraste des palettes chaudes', group);
  const contrastHelp = document.createElement('p');
  contrastHelp.textContent = 'Disponible avec Lin & olive et Sable & terracotta. Décochez pour retrouver le rendu habituel.';
  group.append(contrastHelp);
  select('font', 'Texte des tableaux', [['13px', 'Confort · 13 px'], ['12px', 'Compact · 12 px']]);
  checkbox('motion', 'Micro-interactions visuelles', group);
  checkbox('iban', 'Lecture des IBAN par groupes de quatre', group);
  const help = document.createElement('p'); help.textContent = 'Survolez ou sélectionnez le champ IBAN : la lecture apparaît à proximité.'; group.append(help);
  checkbox('snap', 'Aimantation douce des fenêtres', group);
  const snapHelp = document.createElement('p'); snapHelp.textContent = 'Rapproche les fenêtres des bords et entre elles à la fin du déplacement, sans les verrouiller.'; group.append(snapHelp);
  const pdfHelp = document.createElement('p'); pdfHelp.textContent = 'Visionneuse : Ctrl + molette ou Ctrl +/- règle le zoom ; Ctrl+0 ajuste la largeur ; Page précédente/suivante change de page ; glissez le document agrandi pour vous déplacer.'; group.append(pdfHelp);
  const colSection = document.createElement('fieldset');
  const colLegend = document.createElement('legend');
  colLegend.textContent = 'Gestion des colonnes';
  const colInfo = document.createElement('p');
  colInfo.className = 'coltx';
  colInfo.textContent = 'Affichez ou masquez les colonnes de la transaction active. Le choix est mémorisé pour cette transaction.';
  const colBox = document.createElement('div');
  colBox.hidden = true;
  const colTx = document.createElement('p');
  colTx.className = 'coltx';
  const colReset = document.createElement('button');
  colReset.type = 'button';
  colReset.textContent = 'Rétablir toutes les colonnes';
  colReset.hidden = true;
  const colGrids = document.createElement('div');
  colBox.append(colTx, colGrids, colReset);
  colSection.append(colLegend, colInfo, colBox);
  panel.append(colSection);
  const windowSection = document.createElement('fieldset');
  const windowLegend = document.createElement('legend');
  windowLegend.textContent = 'Fenêtres ouvertes';
  const windowInfo = document.createElement('p');
  windowInfo.className = 'coltx';
  windowInfo.textContent = 'Applique une disposition une seule fois. Les fenêtres restent ensuite libres.';
  const windowActions = document.createElement('div');
  windowActions.className = 'window-actions';
  const layoutButtons = {};
  for (const [mode, label] of [['side', 'Côte à côte'], ['grid', 'Répartir'], ['cascade', 'Cascade']]) {
    const action = document.createElement('button');
    action.type = 'button'; action.textContent = label; action.dataset.layout = mode;
    action.addEventListener('click', () => window.dispatchEvent(new CustomEvent('opale:arrangeWindows', { detail: { mode } })));
    layoutButtons[mode] = action; windowActions.append(action);
  }
  const windowStatus = document.createElement('p');
  windowStatus.className = 'window-status'; windowStatus.setAttribute('role', 'status');
  windowStatus.textContent = 'Détection des fenêtres…';
  windowSection.append(windowLegend, windowInfo, windowActions, windowStatus);
  const savedLayouts = document.createElement('button');
  savedLayouts.type = 'button'; savedLayouts.textContent = 'Gérer les dispositions…';
  savedLayouts.className = 'dispositions-button';
  savedLayouts.setAttribute('aria-haspopup', 'dialog');
  const savedStatus = document.createElement('p'); savedStatus.className = 'window-status';
  savedLayouts.addEventListener('click', () => { dismiss(); globalThis.OC_DISPOSITIONS?.open(button); });
  windowSection.append(savedStatus);
  panel.append(windowSection);
  // Un menu court, puis un seul volet de reglages a la fois.
  const readingGroup = document.createElement('fieldset');
  readingGroup.append(controls.iban.closest('label'), help, pdfHelp);
  const subpanel = document.createElement('section');
  subpanel.className = 'submenu-panel'; subpanel.hidden = true;
  const subheader = document.createElement('header');
  const back = document.createElement('button');
  back.type = 'button'; back.textContent = '‹ Retour';
  const subtitle = document.createElement('h2');
  subheader.append(back, subtitle);
  const subcontent = document.createElement('div');
  subpanel.append(subheader, subcontent);
  const dispositionSection = document.createElement('fieldset');
  const dispositionLegend = document.createElement('legend'); dispositionLegend.textContent = 'Appliquer une disposition';
  const quickList = document.createElement('div'); quickList.className = 'quick-dispositions';
  const quickEmpty = document.createElement('p'); quickEmpty.className = 'coltx';
  const quickPause = document.createElement('button'); quickPause.type = 'button'; quickPause.textContent = 'Mettre en pause';
  quickPause.addEventListener('click', () => globalThis.OC_DISPOSITIONS?.pause());
  const quickStatus = document.createElement('p'); quickStatus.className = 'window-status'; quickStatus.setAttribute('role', 'status');
  dispositionSection.append(dispositionLegend, quickList, quickEmpty, quickPause, savedLayouts, quickStatus);
  let quickSignature = '';
  function renderQuickDispositions(message, model = globalThis.OC_DISPOSITIONS?.state()) {
    if (!model) return;
    if (message !== undefined && quickStatus.textContent !== message) quickStatus.textContent = message;
    quickStatus.hidden = !model.profiles.length && !model.error;
    quickPause.hidden = !model.activeId;
    quickPause.disabled = !model.activeId || !model.enabled;
    const signature = JSON.stringify(model);
    if (signature === quickSignature) return;
    quickSignature = signature; quickList.replaceChildren();
    quickEmpty.textContent = model.error ? 'Stockage local indisponible.' : !model.ready ? 'Chargement…' : !model.profiles.length ? 'Aucune disposition enregistrée.' : '';
    quickEmpty.hidden = !quickEmpty.textContent;
    model.profiles.forEach(profile => {
      const action = document.createElement('button'); action.type = 'button'; action.className = 'quick-disposition';
      action.disabled = !model.ready || !model.enabled;
      action.setAttribute('aria-label', `Appliquer ${profile.name}`);
      action.setAttribute('aria-pressed', String(model.activeId === profile.id));
      const label = document.createElement('span'); label.textContent = profile.name;
      const mark = document.createElement('span'); mark.textContent = model.activeId === profile.id ? '✓' : ''; mark.setAttribute('aria-hidden', 'true');
      action.append(label, mark); action.title = profile.codes.join(', ');
      action.addEventListener('click', () => { if (globalThis.OC_DISPOSITIONS?.activate(profile.id)) dismiss(true); });
      quickList.append(action);
    });
  }
  const favoritesSection = document.createElement('fieldset');
  const favoritesLegend = document.createElement('legend'); favoritesLegend.textContent = 'Favoris Confort';
  const favoritesInfo = document.createElement('p'); favoritesInfo.className = 'coltx';
  favoritesInfo.textContent = 'Les raccourcis Favoris du bandeau reprennent les entrées du groupe « Confort » du menu Mes favoris d’OP@LE. Un choix ouvre la transaction par le champ mnémonique natif.';
  const favoritesList = document.createElement('p'); favoritesList.className = 'coltx';
  const favoritesRefresh = document.createElement('button'); favoritesRefresh.type = 'button'; favoritesRefresh.textContent = 'Actualiser depuis Mes favoris';
  const favoritesStatus = document.createElement('p'); favoritesStatus.className = 'window-status'; favoritesStatus.setAttribute('role', 'status');
  favoritesSection.append(favoritesLegend, favoritesInfo, favoritesList, favoritesRefresh, favoritesStatus);
  let favoritesBusy = false;
  function renderFavoritesPage(message) {
    const model = globalThis.OC_FAVORITES?.state();
    if (!model) return;
    if (message !== undefined && favoritesStatus.textContent !== message) favoritesStatus.textContent = message;
    favoritesList.textContent = model.favorites.length
      ? model.favorites.map(f => f.label ? `${f.code} · ${f.label}` : f.code).join(' ; ')
      : model.ready ? 'Aucun favori dans le groupe « Confort ».' : 'Favoris non chargés.';
    favoritesRefresh.disabled = favoritesBusy || !model.enabled;
  }
  favoritesRefresh.addEventListener('click', async () => {
    if (favoritesBusy || !globalThis.OC_FAVORITES) return;
    favoritesBusy = true; renderFavoritesPage();
    try {
      const result = await globalThis.OC_FAVORITES.refresh();
      renderFavoritesPage(result.message || '');
    } catch (_) {
      renderFavoritesPage('Lecture des favoris impossible.');
    } finally { favoritesBusy = false; renderFavoritesPage(); }
  });
  const identitySection = globalThis.OC_IDENTITY?.createSettings();
  const windowsPage = document.createElement('div');
  windowsPage.append(windowSection);
  windowSection.append(controls.snap.closest('label'), snapHelp);
  const settingsPage = document.createElement('div');
  for (const [label, fields] of [['Affichage', group], ['Établissement', identitySection], ['Lecture', readingGroup]]) {
    if (!fields) continue;
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = label;
    details.append(summary, fields);
    settingsPage.append(details);
  }
  const categories = [
    ['Fenêtres', windowsPage], ['Favoris', favoritesSection], ['Colonnes', colSection], ['Mes réglages', settingsPage]
  ];
  const navigation = document.createElement('nav');
  navigation.setAttribute('aria-label', 'Rubriques Confort');
  let activeCategory = null;

  const launchers = new Map();
  categories.forEach(([name, section]) => {
    section.remove(); section.hidden = true; subcontent.append(section);
    const action = document.createElement('button');
    action.type = 'button'; action.className = 'submenu-launcher';
    const label = document.createElement('span'); label.textContent = name;
    const arrow = document.createElement('span'); arrow.textContent = '›'; arrow.setAttribute('aria-hidden', 'true');
    action.append(label, arrow); action.setAttribute('aria-expanded', 'false');
    section.id = `oc-submenu-${launchers.size}`;
    action.setAttribute('aria-controls', section.id);
    action.addEventListener('click', () => openSubmenu(name, true));

    action.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') { event.preventDefault(); openSubmenu(name, true); }
    });
    launchers.set(name, action); navigation.append(action);
  });
  const changes = document.createElement('button');
  changes.type = 'button'; changes.className = 'changes-button';
  changes.textContent = 'Nouveautés de la version';
  changes.addEventListener('click', () => { dismiss(); OC_INFO.open(button); });
  const status = document.createElement('p'); status.setAttribute('role', 'status'); status.textContent = 'Chargement…';
  const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = 'Rétablir les réglages';
  settingsPage.append(reset);
  const homePage = document.createElement('div');
  dispositionSection.insertBefore(windowActions, quickList);
  homePage.className = 'home';
  const paletteLabel = controls.palette.closest('label');
  paletteLabel.className = 'palette';
  homePage.append(controls.loadingProtection.closest('label'), paletteLabel, dispositionSection, navigation, changes);
  panel.append(homePage, subpanel, status);
  root.append(style, panel);

  const SVG_NS = 'http://www.w3.org/2000/svg';
  function dispositionIcon(paused) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    if (paused) {
      const play = document.createElementNS(SVG_NS, 'path');
      play.setAttribute('d', 'M5 3.2v9.6L13 8z'); svg.append(play);
    } else {
      for (const x of [4, 9.4]) {
        const bar = document.createElementNS(SVG_NS, 'rect');
        bar.setAttribute('x', x); bar.setAttribute('y', '3.2'); bar.setAttribute('width', '2.6'); bar.setAttribute('height', '9.6'); bar.setAttribute('rx', '0.7'); svg.append(bar);
      }
    }
    return svg;
  }
  let shortcutOptionsSignature = '';
  let shortcutStateSignature = '';
  let shortcutPaused = null;
  let shortcutApplying = false;
  function renderShortcutDispositions(model = globalThis.OC_DISPOSITIONS?.state()) {
    if (!model) return;
    // La liste n'est reconstruite que si son contenu change : pas de reconstruction des options pendant la sélection.
    const optionsSignature = JSON.stringify([model.ready, model.enabled, model.error, model.profiles]);
    const optionsChanged = optionsSignature !== shortcutOptionsSignature;
    if (optionsChanged) {
      shortcutOptionsSignature = optionsSignature;
      const option = (value, text, disabled) => { const item = document.createElement('option'); item.value = value; item.textContent = text; item.disabled = disabled; layoutSelect.append(item); };
      layoutSelect.replaceChildren();
      if (model.error) option('', 'Dispositions indisponibles', true);
      else if (!model.ready) option('', 'Chargement…', true);
      else if (!model.profiles.length) option('', 'Aucune disposition', true);
      else {
        option('', 'Dispositions…', true);
        model.profiles.forEach(profile => option(profile.id, profile.name, false));
      }
    }
    const stateSignature = JSON.stringify([model.ready, model.enabled, model.error, model.activeId, model.profiles.length]);
    if (optionsChanged || stateSignature !== shortcutStateSignature) {
      shortcutStateSignature = stateSignature;
      const blocked = !model.ready || !model.enabled;
      layoutSelect.disabled = blocked || !model.profiles.length;
      pauseButton.disabled = blocked || !model.activeId;
      const paused = !model.activeId;
      if (paused !== shortcutPaused) { shortcutPaused = paused; pauseButton.replaceChildren(dispositionIcon(paused)); }
      const label = paused ? 'Aucune disposition active' : 'Mettre en pause la disposition active';
      pauseButton.setAttribute('aria-label', label); pauseButton.title = label;
    }
    if (!shortcutApplying) {
      const wanted = model.activeId || '';
      if (layoutSelect.value !== wanted) layoutSelect.value = wanted;
    }
  }
  layoutSelect.addEventListener('change', () => {
    const id = layoutSelect.value;
    if (!id) { renderShortcutDispositions(); return; }
    shortcutApplying = true;
    let applied = false;
    try { applied = !!globalThis.OC_DISPOSITIONS?.activate(id); } finally { shortcutApplying = false; }
    if (!applied) renderShortcutDispositions();
  });
  pauseButton.addEventListener('click', () => globalThis.OC_DISPOSITIONS?.pause());
  let favoritesSignature = '';
  let favoriteOpening = false;
  function renderFavoriteOptions(model = globalThis.OC_FAVORITES?.state()) {
    if (!model) return;
    const signature = JSON.stringify([model.enabled, model.favorites]);
    if (signature !== favoritesSignature) {
      favoritesSignature = signature;
      const placeholder = document.createElement('option');
      placeholder.value = ''; placeholder.textContent = 'Favoris Confort…';
      favoritesSelect.replaceChildren(placeholder);
      for (const favorite of model.favorites) {
        const option = document.createElement('option');
        option.value = favorite.code;
        option.textContent = favorite.label ? `${favorite.label} (${favorite.code})` : favorite.code;
        option.title = favorite.label ? `${favorite.code} · ${favorite.label}` : favorite.code;
        favoritesSelect.append(option);
      }
    }
    const visible = model.enabled && model.favorites.length > 0;
    favoritesSelect.hidden = !visible;
    favoritesSelect.disabled = !visible || favoriteOpening;
    if (!visible || favoriteOpening) favoritesSelect.value = '';
  }
  favoritesSelect.addEventListener('change', async () => {
    const code = favoritesSelect.value;
    if (!code || favoriteOpening) return;
    favoriteOpening = true; renderFavoriteOptions();
    try { await globalThis.OC_FAVORITES?.open(code); }
    finally { favoriteOpening = false; renderFavoriteOptions(); }
  });

  let ready = false;
  let preferences = OC.defaults;
  let pending = Promise.resolve();
  function show(value) {
    preferences = OC.normalize(value);
    for (const [key, control] of Object.entries(controls)) {
      if (control.type === 'checkbox') control.checked = preferences[key]; else control.value = preferences[key];
    }
    for (const element of [host, buttonHost]) element.toggleAttribute('data-motion', preferences.enabled && preferences.motion);
    controls.enabled.closest('label').firstChild.textContent = preferences.enabled ? 'Activé' : 'Désactivé';
    controls.enabled.disabled = !ready; reset.disabled = !ready;
    controls.loadingProtection.disabled = !ready || !preferences.enabled;
    controls.palette.disabled = !ready || !preferences.enabled;
    group.disabled = !ready || !preferences.enabled;
    controls.warmContrast.disabled = !['olive', 'terracotta'].includes(preferences.palette);
    readingGroup.disabled = !ready || !preferences.enabled;
    windowSection.disabled = !ready || !preferences.enabled;
    savedLayouts.disabled = !ready || !preferences.enabled;
    dispositionSection.disabled = !ready || !preferences.enabled;
    favoritesSection.disabled = !ready || !preferences.enabled;
  }
  function save(value) {
    show(value);
    pending = pending.then(() => api.storage.local.set({ preferences: OC.normalize(value) })).then(() => {
      status.textContent = 'Réglages enregistrés sur ce navigateur.';
    }).catch(() => { status.textContent = 'Échec de l’enregistrement. Réessayez.'; });
  }
  root.addEventListener('change', event => {
    if (!event.target.dataset.setting) return;
    save(Object.fromEntries(Object.entries(controls).map(([key, c]) => [key, c.type === 'checkbox' ? c.checked : c.value])));
  });
  reset.addEventListener('click', () => save(OC.defaults));
  function position() {
    if (!host.isConnected) return;
    const rect = buttonHost.getBoundingClientRect();
    const width = host.getBoundingClientRect().width;
    const top = Math.max(12, Math.min(rect.bottom + 8, innerHeight - 100));
    host.style.setProperty('left', `${Math.max(12, Math.min(rect.right - width, innerWidth - width - 12))}px`, 'important');
    host.style.setProperty('top', `${top}px`, 'important');
    panel.style.maxHeight = `${Math.max(80, innerHeight - top - 12)}px`;
  }
  function closeSubmenu(restoreFocus = false) {
    const previous = activeCategory;
    activeCategory = null; subpanel.hidden = true; homePage.hidden = false;
    launchers.forEach(action => action.setAttribute('aria-expanded', 'false'));
    position();
    if (restoreFocus && previous) launchers.get(previous).focus();
  }
  function openSubmenu(name, focus = false) {
    activeCategory = name;
    categories.forEach(([label, section]) => { section.hidden = label !== name; });
    launchers.forEach((action, label) => action.setAttribute('aria-expanded', String(label === name)));
    homePage.hidden = true;
    subtitle.textContent = launchers.get(name).firstChild.textContent; subpanel.setAttribute('aria-label', name); subpanel.hidden = false;
    if (name === 'Colonnes') {
      colBox.hidden = false;
      window.dispatchEvent(new CustomEvent('opale:getColumns'));
    }
    if (name === 'Fenêtres') window.dispatchEvent(new CustomEvent('opale:getWindowLayoutState'));
    position();
    if (focus) back.focus();
  }
  back.addEventListener('click', () => closeSubmenu(true));
  function dismiss(restoreFocus = false) {
    closeSubmenu();
    host.remove(); button.setAttribute('aria-expanded', 'false');
    if (restoreFocus) button.focus();
  }
  button.addEventListener('click', () => {
    if (host.isConnected) return dismiss();
    document.documentElement.append(host); button.setAttribute('aria-expanded', 'true'); position(); close.focus();
    renderQuickDispositions();
    launchers.get('Colonnes').hidden = true;
    window.dispatchEvent(new CustomEvent('opale:getColumns'));
    window.dispatchEvent(new CustomEvent('opale:getWindowLayoutState'));
  });
  close.addEventListener('click', () => dismiss(true));
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (activeCategory) closeSubmenu(true); else dismiss(true); }
    if (event.key === 'ArrowLeft' && event.target === back) { event.preventDefault(); closeSubmenu(true); }
  });
  document.addEventListener('pointerdown', event => {
    if (!event.composedPath().includes(host) && !event.composedPath().includes(buttonHost)) dismiss();
  }, true);
  document.addEventListener('focusin', event => {
    if (!event.composedPath().includes(host) && !event.composedPath().includes(buttonHost)) dismiss();
  }, true);
  window.addEventListener('resize', position);
  document.addEventListener('scroll', position, true);
  function mount() {
    const bell = document.querySelector('.toolbar--main .notificationButton');
    const toolbar = document.querySelector('.toolbar--main .toolbar__section');
    if (bell) {
      const anchor = bell.nextElementSibling?.matches('.oc-jobs-shortcut') ? bell.nextElementSibling : bell;
      if (anchor.nextElementSibling !== buttonHost) anchor.after(buttonHost);
    } else if (toolbar && buttonHost.parentElement !== toolbar) toolbar.append(buttonHost);
    else if (!toolbar) { buttonHost.remove(); dismiss(); }
    position();
  }
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; mount(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  mount(); show(preferences);
  OC.watchPreferences(value => {
    ready = true; show(value); status.textContent = 'Réglages conservés sur ce navigateur.';
  }, () => { status.textContent = 'Impossible de charger les réglages. Rechargez OP@LE.'; });
  globalThis.OC_DISPOSITIONS?.subscribe((message, model) => {
    if (savedStatus.textContent !== message) savedStatus.textContent = message;
    renderQuickDispositions(message, model);
    renderShortcutDispositions(model);
  });
  globalThis.OC_FAVORITES?.subscribe((message, model) => {
    renderFavoriteOptions(model);
    renderFavoritesPage(message);
  });

  window.addEventListener('opale:windowLayoutState', event => {
    const count = Number(event.detail?.count || 0);
    Object.values(layoutButtons).forEach(action => { action.disabled = count < 2 || !preferences.enabled; });
    windowStatus.textContent = event.detail?.message || (count === 0 ? 'Aucune fenêtre de transaction ouverte.' : `${count} fenêtre${count > 1 ? 's' : ''} disponible${count > 1 ? 's' : ''}.`);
  });

  let columnData = null;
  function orderedColIds(grid) {
    const saved = columnData && columnData.order && columnData.order[grid.gridIndex];
    return OC_COLUMNS.orderedIds(grid.columns, saved);
  }
  function renderColumns(payload) {
    columnData = payload;
    const { tx, grids, state } = payload || { tx: null, grids: [], state: {} };
    colTx.textContent = tx && tx.code
      ? `Transaction active : ${tx.code}${tx.title ? ' · ' + tx.title : ''}`
      : 'Aucune transaction active.';
    colGrids.innerHTML = '';
    if (grids.length) {
      grids.forEach((grid) => {
        const details = document.createElement('details');
        details.className = 'colgrid';
        details.open = grids.length === 1;
        const summary = document.createElement('summary');
        summary.textContent = `Table ${Number(grid.gridIndex) + 1}`;
        const list = document.createElement('div');
        list.className = 'collist';
        const items = new Map();
        const gridState = state[grid.gridIndex] || {};
        const order = orderedColIds(grid);
        const emitOrder = () => {
          if (columnData) {
            if (!columnData.order) columnData.order = {};
            columnData.order[grid.gridIndex] = order;
          }
          window.dispatchEvent(new CustomEvent('opale:setColumnOrder', { detail: { gridIndex: grid.gridIndex, order: order.slice() } }));
          order.forEach(id => list.append(items.get(id)));
        };
        order.forEach((colId) => {
          const col = grid.columns.find((c) => c.colId === colId);
          if (!col) return;
          const item = document.createElement('div');
          item.className = 'colitem';
          const up = document.createElement('button');
          up.type = 'button'; up.textContent = '↑'; up.setAttribute('aria-label', `Déplacer ${col.label} vers le haut`);
          const span = document.createElement('span');
          span.className = 'collabel'; span.textContent = col.label || '(colonne)';
          const down = document.createElement('button');
          down.type = 'button'; down.textContent = '↓'; down.setAttribute('aria-label', `Déplacer ${col.label} vers le bas`);
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.dataset.grid = grid.gridIndex;
          chk.dataset.col = col.colId;
          chk.checked = col.colId in gridState ? gridState[col.colId] !== false : true;
          chk.addEventListener('change', () => {
            const current = columnData ? { ...(columnData.state[grid.gridIndex] || {}) } : {};
            current[col.colId] = chk.checked;
            if (columnData) columnData.state[grid.gridIndex] = current;
            window.dispatchEvent(new CustomEvent('opale:setColumns', { detail: { gridIndex: grid.gridIndex, value: current } }));
          });
          up.addEventListener('click', (e) => {
            e.preventDefault();
            const i = order.indexOf(col.colId);
            if (i <= 0) return;
            order.splice(i, 1); order.splice(i - 1, 0, col.colId);
            emitOrder();
          });
          down.addEventListener('click', (e) => {
            e.preventDefault();
            const i = order.indexOf(col.colId);
            if (i === -1 || i >= order.length - 1) return;
            order.splice(i, 1); order.splice(i + 1, 0, col.colId);
            emitOrder();
          });
          item.append(up, span, down, chk);
          items.set(colId, item);
          list.append(item);
        });
        details.append(summary, list);
        colGrids.append(details);
      });
    } else {
      const empty = document.createElement('p');
      empty.className = 'coltx';
      empty.textContent = 'Aucune grille détectée dans la transaction active.';
      colGrids.append(empty);
    }
    colReset.hidden = !tx || !grids.length;
  }
  window.addEventListener('opale:columns', (event) => {
    const {tx, grids} = event.detail;
    const launcher = launchers.get('Colonnes');
    launcher.hidden = !grids.length;
    launcher.firstChild.textContent = tx?.code ? 'Colonnes · ' + tx.code : 'Colonnes';
    if (activeCategory === 'Colonnes') {
      subtitle.textContent = launcher.firstChild.textContent;
      renderColumns(event.detail);
    }
  });
  colReset.addEventListener('click', () => {
    window.dispatchEvent(new CustomEvent('opale:resetColumns'));
    if (columnData && columnData.tx && columnData.tx.code) {
      columnData.state = {};
      columnData.order = {};
      renderColumns(columnData);
    }
  });
})();



