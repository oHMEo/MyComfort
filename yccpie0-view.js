/* Présentation et accès élève : soldes de la consultation Confort YCCPIE0,
 * bouton Fiche élève sur les fenêtres YCCPIE0, YGPIE et YGPIE1.
 * Aucune sauvegarde, écriture de pièce, sélection native ou copie de contacts. */
(() => {
  'use strict';
  if (window.top !== window || window.__ocYccpie0View) return;
  window.__ocYccpie0View = true;
  const ownedSelector='.Transaction[data-mnemo="YCCPIE0"][data-oc-yccpie0-owned]';
  const toolsSelector='.Transaction[data-mnemo="YCCPIE0"],.Transaction[data-mnemo="YGPIE"],.Transaction[data-mnemo="YGPIE1"]';
  const toolsPrefix=':is(.Transaction[data-mnemo="YCCPIE0"],.Transaction[data-mnemo="YGPIE"],.Transaction[data-mnemo="YGPIE1"])';
  const ownedPrefix=':is(.Transaction[data-mnemo="YCCPIE0"][data-oc-yccpie0-owned])';
  const states=new Map(), decorated=new Set();
  let opening=false;
  const rne=()=>document.querySelector('.Toolbar__working-environment .Environment__first-label')?.textContent.trim()||'';
  const enabled=()=>document.documentElement.getAttribute('data-opale-confort-grid-hydration')==='enabled';
  const fail=code=>{throw Error(code);};
  const messages={
    identity:'La pièce courante ne désigne pas un élève avec un numéro de tiers exploitable.',
    stale:'La pièce courante ou l’établissement a changé. Relancez depuis la pièce souhaitée.',
    editing:'Une saisie est en cours. Terminez-la avant d’ouvrir la fiche élève.',
    timeout:'OP@LE n’a pas terminé la recherche. Vérifiez les messages natifs.',
    result:'Aucune fiche unique correspondant exactement au tiers principal n’a été confirmée.',
    native:'La fiche élève n’a pas pu être ouverte. Vérifiez les messages et les droits OP@LE.'
  };
  const style=document.createElement('style');style.dataset.ocYccpie0View='1.0.88';
  style.textContent=`
    ${toolsPrefix} .oc-student-tools{display:inline-flex;align-items:center;gap:7px;margin:2px 6px;max-width:100%;font:12px/1.3 system-ui,sans-serif}
    ${toolsPrefix} .oc-student-button{padding:4px 9px;border:1px solid var(--oc-border,#9aabba);border-radius:4px;background:var(--oc-surface,#fff);color:var(--oc-text,#30485f);font:600 12px/1.3 system-ui,sans-serif;cursor:pointer;white-space:nowrap}
    ${toolsPrefix} .oc-student-button:disabled{opacity:.55;cursor:default}
    ${toolsPrefix} .oc-student-button:focus-visible{outline:2px solid var(--oc-accent,#466d8e);outline-offset:2px}
    ${toolsPrefix} .oc-student-status{max-width:440px;white-space:normal;color:var(--oc-text,#30485f)}
    ${ownedPrefix} .grid__body td.oc-ycc-amount{font-style:italic}
    ${ownedPrefix} .grid__body td.oc-ycc-amount:not([data-number-sign="negativ"]):not(.has-error):not(.has-warning){color:var(--oc-muted,#5d6b78)!important}
    ${ownedPrefix} .grid__body td.oc-ycc-balance{font-style:normal;font-variant-numeric:tabular-nums}
    ${ownedPrefix} .grid__body td.oc-ycc-balance:not(.has-error):not(.has-warning){background:color-mix(in srgb,var(--oc-selected,#dce8f2) 38%,transparent)!important}
    ${ownedPrefix} .grid__body td.oc-ycc-balance-first{box-shadow:inset 2px 0 var(--oc-border,#9aabba)}
    ${ownedPrefix} .grid__body td.oc-ycc-balance-last{box-shadow:inset -2px 0 var(--oc-border,#9aabba)}
    ${ownedPrefix} .grid__body tr:is(.table--current,.table--ligne-selected,:has(.grid__current-cell))>td.oc-ycc-balance:not(.has-error):not(.has-warning){background:var(--oc-grid-current,var(--oc-selected,#b9d6ee))!important}
  `;
  document.head.append(style);
  const classes=['oc-ycc-amount','oc-ycc-balance','oc-ycc-balance-first','oc-ycc-balance-last'];
  const normalized=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  function visibleGrid(t){
    const grids=[...t.querySelectorAll('.Records-grid')].filter(g=>g.closest('.Transaction')===t);
    return grids.find(g=>g.getClientRects().length)||grids[0]||null;
  }
  function tierType(view,record){
    const field=key=>record.fields?.getField?.('BOCPIE',key);
    if(field('YTYPETIERSPRINC'))return String(field('YTYPETIERSPRINC').getServerValue()??'').trim();
    const columns=Array.isArray(view?.columns)?view.columns:[];
    const match=columns.filter(column=>column.idBlock==='BOCPIE'&&
      (/^type (?:de |du )?tiers(?: principal)?$/.test(normalized(column.label))||
       /^type (?:de |du )?tiers(?: principal)?$/.test(normalized(column.title))));
    if(match.length!==1)return '';
    return String(field(match[0].idField)?.getServerValue()??'').trim();
  }
  function source(t){
    if(t.dataset.ocExportBusy)fail('editing');
    if(!enabled()||!t.isConnected||!t.matches(toolsSelector))fail('stale');
    const m=window.loadedModules,grid=visibleGrid(t);
    const view=m?.getView?.(grid),space=view?.mixinTransactionSpace,lines=space?.linesObject,record=lines?.currentRecord;
    if(!record||!lines.recordList.includes(record)||t.querySelector('[data-action-name="GO_CANCELQRY"]'))fail('identity');
    if(space.inEditionMode||lines.hasSomeModifiedRecords?.()||record.mode!=='BASED')fail('editing');
    const get=k=>String(record.fields?.getField?.('BOCPIE',k)?.getServerValue()??'').trim();
    const principal=get('TIEOCPIE'),type=tierType(view,record);
    if((type&&type!=='EL')||!/^\d{1,20}$/.test(principal))fail('identity');
    return {m,space,lines,record,principal,rne:rne()};
  }
  function validate(t,c){const now=source(t);if(now.record!==c.record||now.lines!==c.lines||now.principal!==c.principal||now.rne!==c.rne)fail('stale');}
  const wait=async(check,guard=()=>{},timeout=30000)=>{
    const start=Date.now();while(true){guard();const v=check();if(v)return v;if(Date.now()-start>timeout)fail('timeout');await new Promise(r=>setTimeout(r,70));}
  };
  const tap=e=>{if(!e||e.disabled||e.getAttribute('aria-disabled')==='true')fail('native');e.dispatchEvent(new Event('tap',{bubbles:true,cancelable:true}));};
  function focus(c,t){const view=c.m.getView(t);return c.m.CommandManager.add({name:'selectView',params:{view,giveFocusOnView:false},transactionSpace:view.mixinTransactionSpace,origin:c.m.commandOrigins.grid,isOriginCommand:true},'now');}
  async function openStudent(t,s){
    if(opening)return;
    if(document.documentElement.dataset.ocConfortReadBusy){s.status.textContent='Une autre consultation Confort est en cours.';return;}
    let target=null,targetWindow=null,previousVisibility='',complete=false,settled=true,completion=null;
    opening=true;document.documentElement.dataset.ocConfortReadBusy='student';refresh();s.status.textContent='Recherche de la fiche élève…';
    try{
      const c=source(t);const guard=()=>validate(t,c);
      await wait(()=>!c.m.CommandManager.__hasCommandsInProgress__?.(),guard,10000);
      const existing=new Set(document.querySelectorAll('.Transaction[data-mnemo="YIDELEVE"]'));
      for(const old of existing){
        const root=old.closest('.window');
        const members=root?[...root.querySelectorAll('.Transaction')]:[old];
        if(members.some(e=>c.m.getView(e)?.mixinTransactionSpace?.linesObject?.hasSomeModifiedRecords?.()))fail('editing');
      }
      const finder=document.querySelector('.Finder__input'),go=document.querySelector('.Finder__get-actions');
      if(!finder||!go)fail('native');
      const initial=finder.value,set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
      set.call(finder,'YIDELEVE');finder.dispatchEvent(new Event('input',{bubbles:true}));finder.dispatchEvent(new Event('change',{bubbles:true}));tap(go);
      // Dès son apparition, ne présenter la nouvelle fiche qu'après vérification.
      const hideNew=()=>{
        if(target)return;
        const candidates=[...document.querySelectorAll('.Transaction[data-mnemo="YIDELEVE"]')].filter(e=>!existing.has(e));
        if(candidates.length!==1)return;
        target=candidates[0];targetWindow=target.closest('.window');
        if(targetWindow){previousVisibility=targetWindow.style.visibility;targetWindow.style.visibility='hidden';}
      };
      const observer=new MutationObserver(hideNew);observer.observe(document.body,{childList:true,subtree:true});hideNew();
      try{await wait(()=>{hideNew();return target&&c.m.getView(target)?.mixinTransactionSpace?.searchFields?.getField('BQRYOETIE','NUMOETIE');},guard);}
      finally{observer.disconnect();if(finder.value==='YIDELEVE'){set.call(finder,initial);finder.dispatchEvent(new Event('input',{bubbles:true}));}}
      guard();
      const ts=c.m.getView(target).mixinTransactionSpace;
      if(ts.status?.focusInfos?.transactionMode!=='QUERY'||ts.linesObject.hasSomeModifiedRecords?.())fail('native');
      const field=ts.searchFields.getField('BQRYOETIE','NUMOETIE');field.setServerValue(c.principal);
      const input=target.querySelector('[data-id-block="BQRYOETIE"][data-id-field="NUMOETIE"]');
      const inputView=c.m.getView(input);if(!inputView?.fieldsValuesChange)fail('native');inputView.fieldsValuesChange(ts.searchFields);
      let error=false;settled=false;
      completion=c.m.CommandManager.add({name:'QRY_SUBMIT',params:{},transactionSpace:ts,origin:c.m.commandOrigins.grid,isOriginCommand:true},'now').then(()=>{settled=true;},()=>{settled=true;error=true;});
      // Attendre la fin native même si la pièce source change entre-temps :
      // ne jamais fermer une transaction pendant que sa recherche travaille.
      await wait(()=>settled,()=>{if(!target.isConnected)fail('native');},90000);
      guard();if(error)fail('native');
      const rows=ts.linesObject.recordList;
      if(rows.length!==1||ts.linesObject.endOfData!==true||String(rows[0].fields?.getField('BOETIE','NUMOETIE')?.getServerValue()??'').trim()!==c.principal||ts.status?.focusInfos?.transactionMode==='QUERY')fail('result');
      targetWindow.style.visibility=previousVisibility;
      complete=true;await focus(c,target);s.status.textContent='Fiche élève ouverte et numéro vérifié.';
    }catch(e){s.status.textContent=messages[e.message]||messages.native;}
    finally{
      if(!complete&&target?.isConnected&&settled){
        const ts=window.loadedModules?.getView?.(target)?.mixinTransactionSpace;
        // Cette fenêtre était masquée et n'a pas été remise à l'utilisateur.
        if(!ts?.linesObject?.hasSomeModifiedRecords?.())tap(targetWindow?.querySelector('[data-window-action="close"]'));
        else targetWindow.style.visibility=previousVisibility;
      }
      if(!settled&&targetWindow){
        // Le verrou subsiste jusqu'à la fin de la commande native.
        completion.then(()=>{
          const ts=window.loadedModules?.getView?.(target)?.mixinTransactionSpace;
          if(target?.isConnected&&!ts?.linesObject?.hasSomeModifiedRecords?.())tap(targetWindow.querySelector('[data-window-action="close"]'));
        }).finally(()=>{opening=false;if(document.documentElement.dataset.ocConfortReadBusy==='student')delete document.documentElement.dataset.ocConfortReadBusy;refresh();}).catch(()=>{});
      }else{opening=false;if(document.documentElement.dataset.ocConfortReadBusy==='student')delete document.documentElement.dataset.ocConfortReadBusy;refresh();}
    }
  }
  function decorate(t){
    for(const g of t.querySelectorAll('.Records-grid')){
      if(g.closest('.Transaction')!==t)continue;
      const cols=window.loadedModules?.getView?.(g)?.columns;if(!Array.isArray(cols))continue;
      const indices=Object.fromEntries(['SLDOCPIE','SLCOCPIE','MTDOCPIE','MTCOCPIE'].map(k=>[k,cols.findIndex(c=>c.idBlock==='BOCPIE'&&c.idField===k)]));
      for(const row of g.querySelectorAll('.grid__body tr')){
        const cells=[...row.cells];
        const wanted=new Map();
        if(cells.length===cols.length){for(const k of ['MTDOCPIE','MTCOCPIE'])if(cells[indices[k]])wanted.set(cells[indices[k]],['oc-ycc-amount']);
          if(cells[indices.SLDOCPIE])wanted.set(cells[indices.SLDOCPIE],['oc-ycc-balance','oc-ycc-balance-first']);
          if(cells[indices.SLCOCPIE])wanted.set(cells[indices.SLCOCPIE],['oc-ycc-balance','oc-ycc-balance-last']);}
        cells.forEach(cell=>classes.forEach(k=>{const on=(wanted.get(cell)||[]).includes(k);if(cell.classList.contains(k)!==on)cell.classList.toggle(k,on);}));
      }
    }
  }
  function refresh(){
    for(const [t,s]of states)if(!t.isConnected||!t.matches(toolsSelector)||!enabled()){
      s.tools.remove();states.delete(t);
    }
    for(const t of decorated)if(!t.isConnected||!t.matches(ownedSelector)||!enabled()){
      t.querySelectorAll('.oc-ycc-amount,.oc-ycc-balance').forEach(c=>c.classList.remove(...classes));decorated.delete(t);
    }
    if(!enabled())return;
    for(const t of document.querySelectorAll(toolsSelector)){
      const grid=visibleGrid(t),tools=grid?.querySelector('.tools');if(!tools)continue;
      let s=states.get(t);
      if(!s){
        const host=document.createElement('span');host.className='oc-student-tools';
        const button=document.createElement('button');button.type='button';button.className='oc-student-button';button.textContent='Fiche élève';
        button.title='Ouvrir la fiche élève du tiers principal de la pièce courante';
        const status=document.createElement('span');status.className='oc-student-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
        host.append(button,status);s={tools:host,button,status};states.set(t,s);
        button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openStudent(t,s);});
      }
      if(s.tools.parentElement!==tools)tools.append(s.tools);
      let valid=true;try{source(t);}catch(_){valid=false;}
      const disabled=opening||!valid;if(s.button.disabled!==disabled)s.button.disabled=disabled;
      if(t.matches(ownedSelector)){decorate(t);decorated.add(t);}
    }
  }
  let scheduled=false;
  new MutationObserver(()=>{if(!scheduled){scheduled=true;setTimeout(()=>{scheduled=false;refresh();},80);}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['data-oc-yccpie0-owned','data-opale-confort-grid-hydration']});
  setInterval(()=>{if(!document.hidden)refresh();},500);refresh();
})();
