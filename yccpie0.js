/* Liste des créances non soldées : accès accueil et choix des dossiers.
 * Données et choix conservés dans cet onglet uniquement. */
(() => {
  'use strict';
  if (window.top !== window || document.querySelector('[data-oc-receivables-panel]')) return;
  const ERRORS = {
    existing: 'Une consultation YCCPIE0 est déjà ouverte. Fermez-la vous-même avant de commencer ; elle reste intacte.',
    criteria: 'Vérifiez les dates et la plage de comptes.',
    ceiling: 'Le plafond de pièces d’OP@LE est atteint. Resserrez la plage de comptes ou avancez la date de fin, puis actualisez les dossiers.',
    partial: 'Le résultat peut être plafonné. Réduisez la période ou la plage de comptes, puis actualisez. Aucune liste partielle de dossiers n’est proposée.',
    stale: 'Les critères, la recherche ou les pièces ont changé. Actualisez les dossiers avant de continuer.',
    selection: 'Une sélection ou une modification existe dans la consultation native. Elle reste intacte. Désélectionnez les pièces avant de continuer.',
    identity: 'Le choix de dossiers est vide, trop long ou contient un caractère de recherche réservé. Réduisez la sélection.',
    establishment: 'L’établissement a changé. Les résultats ont été effacés ; recommencez la recherche.',
    closed: 'La consultation native a été fermée. Fermez le module puis recommencez.',
    disabled: 'OP@LE Confort est désactivé.', busy: 'Une commande OP@LE est en cours. Attendez sa fin.',
    timeout: 'Le délai de réponse est dépassé. Vérifiez les messages OP@LE avant de reprendre ; aucune recherche supplémentaire n’est lancée automatiquement.',
    native: 'OP@LE n’a pas confirmé la recherche. Vérifiez ses messages et les critères natifs.',
    structure: 'La structure de cette consultation n’est pas reconnue. La recherche est arrêtée.',
    balances: 'Un solde ne peut pas être lu avec certitude. La recherche est arrêtée.'
  };
  const panel = document.createElement('div'); panel.dataset.ocReceivablesPanel = '1.0.88';
  const root = panel.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `
    :host{font:13px/1.45 "Segoe UI",system-ui,sans-serif;color:var(--oc-text,#20374c)}*{box-sizing:border-box}[hidden]{display:none!important}
    button,input{font:inherit;color:inherit}button{padding:7px 11px;border:1px solid var(--oc-border,#9badbd);border-radius:5px;background:var(--oc-surface,#fff);cursor:pointer}button:disabled{opacity:.55;cursor:default}button:focus-visible,input:focus-visible{outline:2px solid var(--oc-accent,#3171a4);outline-offset:2px}
    dialog{position:fixed;left:24px;top:90px;margin:0;width:min(900px,calc(100vw - 48px));height:min(700px,calc(100vh - 114px));min-width:min(340px,calc(100vw - 24px));min-height:260px;max-width:calc(100vw - 16px)!important;max-height:calc(100vh - 16px)!important;resize:both;overflow:auto;z-index:100001;padding:0;border:1px solid var(--oc-border,#9badbd);border-radius:9px;background:var(--oc-surface,#fff);color:inherit;box-shadow:0 12px 45px #0004}
    header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:var(--oc-subtle,#eef3f7);border-bottom:1px solid var(--oc-border,#cbd6df);cursor:move;touch-action:none}h2{margin:0;font-size:17px}header small{display:block;font-size:11px;font-weight:400;color:var(--oc-muted,#5a7186)}.body{padding:12px 16px}p{margin:6px 0 12px}.scope{color:var(--oc-muted,#5a7186)}.criteria{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}.criteria label{display:grid;gap:4px}.criteria input{width:150px;padding:6px;border:1px solid var(--oc-border,#9badbd);border-radius:4px;background:var(--oc-surface,#fff)}.actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:12px 0}.primary{background:var(--oc-selected,#d7e6f2);font-weight:600}.notice{padding:9px 11px;background:var(--oc-subtle,#eef3f7);border-left:3px solid var(--oc-accent,#477c9c)}.notice.error{border-left-color:#b84b42}.summary{font-weight:600}.search{width:100%;padding:7px;margin-bottom:8px;border:1px solid var(--oc-border,#9badbd);border-radius:4px;background:var(--oc-surface,#fff)}.table{max-height:310px;overflow:auto;border:1px solid var(--oc-border,#cbd6df);border-radius:5px}table{width:100%;border-collapse:collapse}th,td{padding:7px 9px;text-align:left;border-bottom:1px solid var(--oc-border,#dbe3ea)}th{position:sticky;top:0;background:var(--oc-subtle,#eef3f7)}td.num,th.num{text-align:right;white-space:nowrap}td label{display:flex;gap:9px;align-items:center;cursor:pointer}input[type=checkbox]{accent-color:var(--oc-accent,#3171a4)}.empty{padding:15px}.dock{position:fixed;right:22px;bottom:22px;z-index:100000;box-shadow:0 3px 14px #0003}footer{padding:10px 16px;border-top:1px solid var(--oc-border,#cbd6df);font-size:12px;color:var(--oc-muted,#5a7186)}@media print{:host{display:none!important}}`;
  const node = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
  const button = (text, action, cls) => { const b = node('button', text, cls); b.type = 'button'; b.addEventListener('click', action); return b; };
  const dialog = node('dialog'); dialog.setAttribute('aria-label', 'Liste des créances non soldées');
  const header = node('header'), heading = node('div'); heading.append(node('h2', 'Liste des créances non soldées'), node('small', 'Opale Confort · Consultation YCCPIE0'));
  header.append(heading, button('Fermer', () => dialog.close()));
  const body = node('div', undefined, 'body');
  body.append(node('p', 'Recherchez les pièces non soldées ayant un dossier, puis cochez les dossiers à consulter.'));
  body.append(node('p', 'Le périmètre dépend des dates et des comptes choisis. Les pièces sans dossier sont exclues. Cette liste ne détermine pas, à elle seule, les créances à recouvrer.', 'scope'));
  const criteria = node('div', undefined, 'criteria'), inputs = {};
  for (const [key, label, type] of [['from','Du','date'],['to','Au','date'],['accountFrom','Du compte','text'],['accountTo','Au compte','text']]) {
    const l = node('label', label), input = node('input'); input.type = type; input.name = key;
    if (type === 'text') { input.maxLength = 10; input.placeholder = key === 'accountFrom' ? 'Tous : début' : 'Tous : fin'; }
    input.addEventListener('input', () => { clearResults(); notice('Critères modifiés. Actualisez les dossiers.'); });
    inputs[key] = input; l.append(input); criteria.append(l);
  }
  const startDate = '2020-01-01';
  const localDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  inputs.from.value = startDate;
  inputs.from.readOnly = true;
  let defaultEnd = localDate(new Date());
  inputs.to.value = defaultEnd;
  function refreshDefaultEnd() {
    const today = localDate(new Date());
    if (today !== defaultEnd && inputs.to.value === defaultEnd) {
      inputs.to.value = today;
      clearResults();
    }
    defaultEnd = today;
  }
  const actions = node('div', undefined, 'actions');
  const refresh = button('Actualiser les dossiers', () => discover(), 'primary');
  const release = button('Fermer la consultation native', () => run(async () => { await request('release'); token = crypto.randomUUID(); clearResults(); dock.hidden = true; notice('Consultation fermée. Vous pouvez lancer une nouvelle recherche.'); }));
  actions.append(refresh, release);
  const message = node('p', 'Choisissez le périmètre, puis actualisez les dossiers.', 'notice'); message.setAttribute('role','status'); message.setAttribute('aria-live','polite');
  const summary = node('p', '', 'summary'), choices = node('section'); choices.hidden = true;
  const search = node('input', undefined, 'search'); search.type = 'search'; search.placeholder = 'Rechercher un dossier'; search.setAttribute('aria-label','Rechercher un dossier'); search.addEventListener('input', render);
  const selection = node('div', undefined, 'actions');
  selection.append(button('Tout cocher', () => { dossiers.forEach(d=>selected.add(d.dossier)); render(); }),button('Tout décocher',()=>{selected.clear();render();}));
  const selectedCount = node('span'); selection.append(selectedCount);
  const tableWrap = node('div', undefined, 'table'), table = node('table'), thead = node('thead'), tr = node('tr');
  for (const [text, cls] of [['Dossier',''],['Pièces','num'],['Solde débit','num'],['Solde crédit','num']]) tr.append(node('th', text, cls));
  thead.append(tr); const tbody = node('tbody'); table.append(thead,tbody); tableWrap.append(table);
  const apply = button('Afficher les dossiers cochés dans OP@LE', () => run(async () => {
    const result = await request('apply', { dossiers: [...selected] });
    notice(`${result.count} pièces dans ${result.dossierCount} dossiers. Résultat vérifié dans la grille native OP@LE.`);
    dock.hidden = false; dialog.close();
  }), 'primary');
  choices.append(search, selection, tableWrap, node('div', undefined, 'actions')); choices.lastChild.append(apply);
  body.append(criteria, actions, message, summary, choices);
  dialog.append(header,body,node('footer','Aucune liste comptable n’est créée. Les choix et résultats restent en mémoire de cet onglet. La consultation native conserve ses propres commandes.'));
  const dock = button('Choisir les dossiers · Confort', () => show(), 'dock'); dock.hidden = true;
  root.append(style,dialog,dock); document.documentElement.append(panel);
  let enabled = false, working = false, token = crypto.randomUUID(), dossiers = [], selected = new Set(), scopeRne = '', accessHost = null, accessGroup = null;
  const pending = new Map();
  const currentRne = () => document.querySelector('.Toolbar__working-environment .Environment__first-label')?.textContent.trim() || '';
  const spec = () => Object.fromEntries(Object.entries(inputs).map(([k,e])=>[k,k === 'from' ? startDate : e.value]));
  const money = n => new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n/100);
  function notice(text, error = false) { message.textContent = text; message.classList.toggle('error',error); }
  function clearResults() { dossiers=[]; selected.clear(); choices.hidden=true; tbody.replaceChildren(); summary.textContent=''; apply.disabled=true; }
  function render() {
    tbody.replaceChildren(); const needle=search.value.trim().toLocaleLowerCase('fr');
    const visible=dossiers.filter(d=>d.dossier.toLocaleLowerCase('fr').includes(needle));
    for (const d of visible) {
      const row=node('tr'), cell=node('td'), label=node('label'), check=node('input'); check.type='checkbox'; check.checked=selected.has(d.dossier);
      check.addEventListener('change',()=>{check.checked?selected.add(d.dossier):selected.delete(d.dossier);updateSelection();});
      label.append(check,document.createTextNode(d.dossier));cell.append(label);row.append(cell,node('td',String(d.count),'num'),node('td',money(d.debit),'num'),node('td',money(d.credit),'num'));tbody.append(row);
    }
    if(!visible.length){const cell=node('td','Aucun dossier dans cette recherche.','empty');cell.colSpan=4;const row=node('tr');row.append(cell);tbody.append(row);}
    updateSelection();
  }
  function updateSelection(){selectedCount.textContent=`${selected.size} / ${dossiers.length} dossiers cochés`;apply.disabled=working||!enabled||!selected.size;}
  function request(action, extra={}) {
    return new Promise((resolve,reject)=>{
      const id=crypto.randomUUID(), timer=setTimeout(()=>{pending.delete(id);reject(Error('timeout'));},100000);
      pending.set(id,{token,resolve,reject,timer});
      window.dispatchEvent(new CustomEvent('opale:yccpie0Request',{detail:JSON.stringify({id,token,action,...spec(),...extra})}));
    });
  }
  function forget(){request('forget').catch(()=>{});token=crypto.randomUUID();}
  window.addEventListener('opale:yccpie0Response',event=>{
    try{
      if(typeof event.detail!=='string'||event.detail.length>200000)return;
      const q=JSON.parse(event.detail), p=pending.get(q.id);if(!p||q.token!==p.token)return;
      pending.delete(q.id);clearTimeout(p.timer);
      if(q.token!==token){p.reject(Error('stale'));return;}
      if(q.error)p.reject(Error(q.error));else p.resolve(q.data);
    }catch(_){/* Une réponse inconnue n'est pas affichée. */}
  });
  async function run(action){
    if(working||!enabled)return;
    working=true; root.querySelectorAll('.criteria input,.actions button').forEach(e=>e.disabled=true);updateSelection();notice('Recherche OP@LE en cours…');
    // Les messages natifs doivent pouvoir être lus et refermés par l'utilisateur.
    const wasOpen=dialog.open; if(wasOpen)dialog.close(); dock.hidden=false;dock.disabled=true;dock.textContent='Recherche OP@LE en cours…';
    try{await action();}catch(e){clearResults();notice(ERRORS[e.message]||ERRORS.native,true);if(enabled)show();}
    finally{working=false;root.querySelectorAll('.criteria input,.actions button').forEach(e=>e.disabled=!enabled);dock.disabled=false;dock.textContent='Choisir les dossiers · Confort';updateSelection();}
  }
  function discover(){return run(async()=>{
    refreshDefaultEnd();
    const requestedRne=currentRne(), result=await request('discover');
    if(!enabled)throw Error('disabled');
    if(requestedRne!==currentRne())throw Error('establishment');
    if(!Array.isArray(result.dossiers)||!Number.isSafeInteger(result.count)||result.count<0||result.count>=2500)throw Error('structure');
    const ids=new Set();let total=0;
    for(const d of result.dossiers){if(typeof d.dossier!=='string'||!d.dossier||d.dossier.length>300||ids.has(d.dossier)||!Number.isSafeInteger(d.count)||d.count<1||!Number.isSafeInteger(d.debit)||!Number.isSafeInteger(d.credit))throw Error('structure');ids.add(d.dossier);total+=d.count;}
    if(total!==result.count)throw Error('structure');
    scopeRne=requestedRne; dossiers=result.dossiers;selected=new Set(ids);search.value='';choices.hidden=false;
    summary.textContent=`${result.count} pièces non soldées · ${dossiers.length} dossiers dans le périmètre choisi`;
    notice('Cochez les dossiers à afficher. Le choix porte uniquement sur les pièces non soldées de cette période et de cette plage de comptes.');render();show();
  });}
  function show(){if(enabled&&!dialog.open)dialog.show();}
  function openSearch(){if(!working)refreshDefaultEnd();show();}
  // Accès commun aux deux sphères, indépendant de la présence de YMENACT.
  window.addEventListener('opale:openReceivables',openSearch);
  header.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.target.closest('button'))return;
    const r=dialog.getBoundingClientRect(),x=event.clientX,y=event.clientY;header.setPointerCapture(event.pointerId);
    const move=e=>{dialog.style.left=`${Math.max(0,Math.min(innerWidth-80,r.left+e.clientX-x))}px`;dialog.style.top=`${Math.max(0,Math.min(innerHeight-50,r.top+e.clientY-y))}px`;};
    const end=()=>{header.removeEventListener('pointermove',move);header.removeEventListener('pointerup',end);header.removeEventListener('pointercancel',end);};
    header.addEventListener('pointermove',move);header.addEventListener('pointerup',end);header.addEventListener('pointercancel',end);
  });
  const accessStyle=document.createElement('style');accessStyle.dataset.ocReceivablesAccess='1.0.88';
  accessStyle.textContent='#transactionsSpace .oc-ymenact-enhanced > .oc-receivables-domain{grid-row-end:calc(var(--oc-yma-row-end) + 5)!important;}';
  let motion=false;
  const accessLayout=new ResizeObserver(()=>queueMount());
  function mount(){
    if(accessGroup&&!accessGroup.isConnected){accessHost?.remove();accessHost=null;accessGroup=null;}
    if(!enabled){accessHost?.remove();accessGroup?.classList.remove('oc-receivables-domain');accessStyle.remove();return;}
    const group=document.querySelector('.Transaction[data-mnemo="YMENACT"] [data-id-field="YTITRETRANS"]');
    // Le cadre existe dans les deux sphères ; YMENBT60 est propre à
    // certains profils ordonnateurs et ne doit pas conditionner cet accès.
    if(!group)return;
    if(!accessHost){
      accessHost=node('div');accessHost.dataset.ocReceivablesAccess='1.0.88';const ar=accessHost.attachShadow({mode:'open'}),as=node('style');
      as.textContent = `
        :host {
          position:absolute;display:block;left:8px;right:8px;top:70px;pointer-events:auto;
          --paper:var(--oc-surface,#fff);--ink:var(--oc-text,#103558);
          --edge:color-mix(in srgb,var(--oc-border,#bfdbef) 72%,#95d4ff);
          font-family:var(--home-font,"Segoe UI",system-ui,sans-serif);color:var(--ink);
        }
        *{box-sizing:border-box}
        h3{display:flex;align-items:center;gap:9px;margin:0 0 6px;font:600 13px/17px var(--home-font,"Segoe UI",system-ui,sans-serif)}
        h3::after{content:"";flex:1;height:1px;background:var(--edge)}
        img{width:36px;height:36px;flex:none}
        button{
          display:flex;align-items:center;gap:9px;width:100%;min-height:34px;padding:5px 11px;
          color:var(--ink);background:color-mix(in srgb,var(--paper) 89%,#59baff);
          border:1px solid var(--edge);border-radius:6px;cursor:pointer;pointer-events:auto;
          font:600 11px/15px var(--home-font,"Segoe UI",system-ui,sans-serif);text-align:left;overflow-wrap:anywhere;
        }
        button+button{margin-top:5px}
        svg{width:18px;height:18px;flex:none;pointer-events:none}
        button::after{content:"";margin:0 3px 0 auto;flex:none;border:solid currentColor;
          border-width:1.6px 1.6px 0 0;width:5px;height:5px;transform:rotate(45deg)}
        button:hover{background:color-mix(in srgb,var(--paper) 80%,#59baff);box-shadow:0 2px 5px #12385c20}
        button:focus-visible{outline:2px solid var(--oc-accent,#466d8e);outline-offset:1px}
        button:active{box-shadow:var(--oc-press,none)}
        @media (prefers-reduced-motion:no-preference){:host([data-motion]) button{transition:background-color .15s,box-shadow .15s}}
      `;
      const title=node('h3','OP@LE Confort');
      if(globalThis.OC_THEME?.logo){
        const logo=node('img');logo.alt='';logo.src=globalThis.OC_THEME.logo;
        title.prepend(logo);
      }
      ar.append(as,title,button('Liste des créances non soldées',event=>{event.stopPropagation();openSearch();}),
        button('Développement des soldes', event => {
          event.stopPropagation();
          window.dispatchEvent(new CustomEvent('opale:openBalances', { detail: event.currentTarget }));
        }));

      for(const control of ar.querySelectorAll('button')){
        const ns='http://www.w3.org/2000/svg', star=document.createElementNS(ns,'svg');
        star.setAttribute('viewBox','0 0 24 24');star.setAttribute('aria-hidden','true');
        for(const [fill,d] of [['#2479ac','M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0'],['#80dafa','M12 4 14 10 20 12 14 14 12 20 10 14 4 12 10 10Z']]){
          const path=document.createElementNS(ns,'path');
          path.setAttribute('fill',fill);path.setAttribute('d',d);star.append(path);
        }
        control.prepend(star);
      }
    }
    accessHost.toggleAttribute('data-motion',motion);
    if(accessGroup!==group){accessLayout.disconnect();accessLayout.observe(group);if(group.parentElement)accessLayout.observe(group.parentElement);}
    accessGroup=group;if(accessHost.parentElement!==group)group.append(accessHost);
    if(!group.classList.contains('oc-receivables-domain'))group.classList.add('oc-receivables-domain');
    if(!accessStyle.isConnected)document.head.append(accessStyle);
    // Placer l'encart après les actions Transverse propres au profil.
    const box=group.getBoundingClientRect(),form=group.closest('.form')||group.parentElement;
    const column=group.style.getPropertyValue('--oc-yma-column'),start=Number(group.style.getPropertyValue('--oc-yma-row-start')),end=Number(group.style.getPropertyValue('--oc-yma-row-end'));
    let bottom=38;
    for(const task of form.querySelectorAll(':scope > button')){
      const rect=task.getBoundingClientRect();if(!rect.width||!rect.height)continue;
      const row=Number(task.style.getPropertyValue('--oc-yma-row'));
      const belongs=column?task.style.getPropertyValue('--oc-yma-column')===column&&row>=start&&row<end:rect.left>=box.left-2&&rect.right<=box.right+2&&rect.top>=box.top&&rect.bottom<=box.bottom;
      if(belongs)bottom=Math.max(bottom,rect.bottom-box.top+10);
    }
    const top=`${Math.ceil(bottom)}px`;if(accessHost.style.top!==top)accessHost.style.top=top;
  }
  let scheduled=false;function queueMount(){if(!scheduled){scheduled=true;setTimeout(()=>{scheduled=false;mount();},100);}}
  new MutationObserver(queueMount).observe(document.documentElement,{childList:true,subtree:true});
  OC.watchPreferences(p=>{motion=!!p.motion;enabled=p.enabled;if(!enabled){dialog.close();dock.hidden=true;clearResults();forget();}mount();});
  setInterval(()=>{
    if(scopeRne&&scopeRne!==currentRne()){
      scopeRne='';clearResults();forget();dock.hidden=true;notice(ERRORS.establishment,true);
    }
  },750);
})();
