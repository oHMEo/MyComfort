/* YGSMF1QS uniquement. Les contrôles agissent sur le modèle de présentation natif. */
(() => {
  'use strict';
  const docs = globalThis.OC_DP_DOCUMENTS;
  const selector = '.Transaction[data-mnemo="YGSMF1QS"] .mosaic__container';
  const active = new Map();
  const value = (r,b,f) => r?.fields?.getField(b,f)?.getServerValue();
  const node = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
  const show = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  const enabled = () => document.documentElement.getAttribute('data-opale-confort-grid-hydration') === 'enabled';
  const visible = e => e?.isConnected && e.getClientRects().length && getComputedStyle(e).visibility === 'visible';
  function context(mosaic) {
    const view = window.loadedModules?.getView?.(mosaic);
    const space = view?.mixinTransactionSpace;
    return space?.linesObject?.currentRecord && view.mixinChangePaginationSelect ? {view,space,lines:space.linesObject} : null;
  }
  function command(c, name, params) {
    return window.loadedModules.CommandManager.add({name, params, transactionSpace:c.space,
      origin:window.loadedModules.commandOrigins?.grid, isOriginCommand:true}, 'now');
  }
  function buttons(s, label, fn) {
    const b = node('button',label);
    b.type = 'button';
    b.addEventListener('click', async e => {
      e.preventDefault(); e.stopPropagation();
      const c = context(s.mosaic);
      if (!c || s.busy || !enabled()) return;
      if (c.lines.hasSomeModifiedRecords?.()) { show(s.note,'Terminer la saisie en cours'); return; }
      s.busy = true;
      try { show(s.note,''); await fn(c); } catch { show(s.note,'Commande indisponible'); }
      finally { s.busy = false; queue(); }
    });
    s.bar.append(b);
    return b;
  }
  function setup(mosaic) {
    const bar = node('div',''), count = node('span',''), note = node('span',''), status = node('output','');
    bar.className = 'oc-dp-bar'; status.className = 'oc-dp-status'; status.setAttribute('aria-live','polite'); status.setAttribute('aria-label','Comparaison de l’IBAN de l’échéance');
    note.setAttribute('role','status');
    const s = {mosaic, bar, count, note, status, sort:[], options:[]};
    mosaic.prepend(bar); bar.append(count,node('span','Critère de tri'));
    for (const [field,label] of [['YNOMTIERS','Fournisseur'],['QS1MNT02','Montant TTC']]) {
      const b = buttons(s,label,async c => {
        const records = c.lines.getDisplayedLines(Infinity,true);
        if (records.some(r => value(r,'BSADSM',field) == null)) { show(note,'Tri indisponible sur le résultat incomplet'); return; }
        const current = c.lines.getSorters()[0];
        const order = current?.idField === field && current.order === 'asc' ? 'desc' : 'asc';
        const selected = c.lines.currentRecord;
        const previous = structuredClone(c.lines.clientSorters);
        const refresh = async () => {
          c.lines.refreshOrderedList();
          c.space.viewsManager.refreshDataModelPartOnObservers('sortRecords',[c.lines.getSorters()]);
          await command(c,'changeCurrentRecord',{nextPosRecord:selected.position,originAction:'refresh',preventSynchro:true});
        };
        try {
          c.lines.addClientSorter({idBlock:'BSADSM',idField:field,order});
          await refresh();
        } catch (error) {
          c.lines.clientSorters = previous;
          if (c.lines.currentRecord === selected) await refresh();
          throw error;
        }
      });
      s.sort.push({field,label,b});
    }
    bar.append(note,status);
    return s;
  }
  function list(s,c) {
    const menu = c.view.mixinChangePaginationSelect.selectMenuNode;
    if (menu && !menu.querySelector('[data-value="50"]')) {
      const base = menu.querySelector('[data-value="20"]');
      if (base) for (const n of ['50','100']) {
        const item = base.cloneNode(false);
        Object.assign(item.dataset,{id:n,value:n,text:n}); item.textContent=n;
        item.setAttribute('selected','false'); menu.append(item); s.options.push(item);
      }
    }
    const rows = c.lines.getDisplayedLines(Infinity,true), current = c.lines.currentRecord;
    const pos = rows.indexOf(current);
    const size = Number(c.lines.mosaicOptions?.mosaicPagination);
    const first = Math.floor(pos/size)*size;
    const text = pos >= 0 && size > 0 ? (first+1)+'–'+Math.min(first+size,rows.length)+' sur '+rows.length+' DP' : rows.length+' DP';
    show(s.count,text+' · '+[value(current,'BSADSM','NUMSAFAA'),value(current,'BSADSM','YNOMTIERS')].filter(Boolean).join(' · '));
    const heading = [...s.mosaic.querySelectorAll('.mosaic__header h2')].find(h=>h.textContent.includes('Fournisseur') && h.textContent.includes('Montant TTC'));
    if (heading && !heading.children.length && heading.firstChild?.nodeType === Node.TEXT_NODE) {
      const original = heading.textContent;
      const parts = original.split(/(Fournisseur|Montant TTC)/);
      if (parts.length === 5) {
        s.heading = heading; s.originalTitle = original;
        heading.replaceChildren(...parts.map(part=>{
          const control = s.sort.find(x=>x.label===part);
          if (!control) return document.createTextNode(part);
          const button=node('button',part);
          button.type='button'; button.className='oc-dp-column'; button.title='Trier par '+part;
          button.addEventListener('click',e=>{e.stopPropagation(); control.b.click();});
          return button;
        }));
      }
    }
    const sorter = c.lines.getSorters()[0];
    for (const {field,label,b} of s.sort) show(b,label+(sorter?.idField===field ? (sorter.order==='asc'?' ↑':' ↓') : ''));
  }
  // Repère visuel uniquement : OP@LE conserve ses cellules et ses événements.
  function placeStatus(s) {
    const grid = s.mosaic.closest('.window')?.querySelector('.Transaction[data-mnemo="GCAE"] .Records-grid');
    const row = grid?.querySelector('tr.table--current[data-record-position]');
    const header = row && [...grid.querySelectorAll('tr:not([data-record-position]) > :is(td,th)')]
      .find(el => el.textContent.trim().toUpperCase() === 'IBAN');
    const cell = header && row.cells[header.cellIndex];
    const rect = cell?.getBoundingClientRect();
    const x = rect && (Math.max(0,rect.left)+Math.min(innerWidth,rect.right))/2;
    const y = rect && (Math.max(0,rect.top)+Math.min(innerHeight,rect.bottom))/2;
    const exposed = visible(cell) && x >= 0 && x < innerWidth && y >= 0 && y < innerHeight &&
      cell.contains(document.elementFromPoint(x,y));
    if (!exposed || typeof s.status.showPopover !== 'function') {
      if (s.status.hasAttribute('popover')) s.status.removeAttribute('popover');
      if (s.status.parentNode !== s.bar) s.bar.append(s.status);
      return;
    }
    if (!s.status.hasAttribute('popover')) s.status.setAttribute('popover','manual');
    if (!s.status.matches(':popover-open')) s.status.showPopover();
    const box = s.status.getBoundingClientRect();
    const left = Math.max(4, Math.min(rect.left, innerWidth-box.width-4));
    const top = rect.bottom+box.height+6 <= innerHeight ? rect.bottom+4 : Math.max(4,rect.top-box.height-4);
    s.status.style.left = left+'px';
    s.status.style.top = top+'px';
  }
  function attachment(s,c) {
    const win = s.mosaic.closest('.window'), find = mn => win?.querySelector('.Transaction[data-mnemo="'+mn+'"] .Records-grid');
    const grid = find('GCAE'), docGrid = find('GTIDOC'), get = el => el && window.loadedModules.getView(el);
    const g = get(grid)?.mixinTransactionSpace, d = get(docGrid)?.mixinTransactionSpace, dp = c.lines.currentRecord;
    if (!grid) return null;

    const linked = sp => sp?._parent===c.space && ['NUMSAFAA','ETSSAFAA'].every((f,i)=>{
      const a=value(dp,'BSADSM',f), b=sp.parentSyncParamsout?.[i?'NUMGTETS':'NUMSAFAA'];
      return a!=null && b!=null && String(a)===String(b);
    });
    if (!linked(g)||!linked(d)) return null;
    const due=g.linesObject.currentRecord, attachments=d.linesObject.recordList;
    // Le parent peut changer avant que les deux sous-transactions aient fini de se synchroniser.
    s.owners ||= new WeakMap();
    for (const record of [due,d.linesObject.currentRecord]) {
      if (!record || (s.owners.has(record) && s.owners.get(record)!==dp)) return null;
    }
    for (const record of [due,d.linesObject.currentRecord]) s.owners.set(record,dp);
    const target=docs.clean(value(due,'BSACAE','YIBAOETID'));
    const names=attachments.map(r=>value(r,'BGTDOC','FICGTDOC'));
    const xmlNames=names.filter(n=>/\.xml$/i.test(n)), pdfNames=names.filter(n=>/\.pdf$/i.test(n));
    const txn=docGrid.closest('.Transaction');
    const links=[...txn.querySelectorAll('[data-id-field="FICGTDOC"]')].filter(e=>xmlNames.includes(e.querySelector('input')?.value));
    const url=xmlNames.length===1 && links.length===1 ? links[0].querySelector('[data-url]')?.dataset.url : '';
    const viewer=get(txn.querySelector('.PdfViewer'));
    const displayed=viewer?.pdfName?.textContent;
    const selected=value(d.linesObject.currentRecord,'BGTDOC','FICGTDOC');
    // Pendant le changement de ligne, l’ancien canvas peut encore être visible.
    const identified=displayed && pdfNames.filter(name=>name===displayed).length===1 &&
      (pdfNames.length===1 || selected===displayed);
    const pdf=identified && viewer.pdf?._transport?._fullReader?._filename===displayed &&
      viewer.canvas?.isConnected ? viewer.pdf : null;
    return {dp,due,target,url,pdf,viewer:pdf ? viewer : null,xmlCount:xmlNames.length,pdfCount:pdfNames.length,docRecord:d.linesObject.currentRecord};
  }
  const same = (a,b) => a && b && Object.keys(a).every(k=>a[k]===b[k]);
  function clearMarks(s) {
    docs.clearMarks(s);
    s.markPage=null; s.markCanvas=null;
  }
  function paintPage(s) {
    const job=s.job, viewer=job?.viewer, page=viewer?.currentPage, canvas=viewer?.canvas;
    if (!s.status.dataset.result || !page || !visible(canvas) || viewer.pdf!==job.pdf ||
        viewer.currentDisplayPage!==page.pageNumber) { clearMarks(s); return; }
    if (page!==s.markPage || canvas!==s.markCanvas) {
      clearMarks(s);
      s.markPage=page; s.markCanvas=canvas;
      job.pdf.getPage(page.pageNumber).then(owned=>owned===page ? docs.marksForPage(page) : []).then(marks=>{
        if (!marks.length || job!==s.job || page!==s.markPage || viewer.currentPage!==page ||
            viewer.pdf!==job.pdf || canvas!==viewer.canvas || !canvas.isConnected || !enabled()) return;
        docs.drawMarks(s,canvas,marks); paintPage(s);
      }).catch(()=>{ /* Le repérage visuel est facultatif. */ });
    }
    docs.alignMarks(s,canvas);
  }
  function stop(s,msg) {
    clearMarks(s);
    s.abort?.abort(); s.job=null; s.abort=null; clearTimeout(s.timer);
    delete s.status.dataset.result;
    show(s.status,msg ? 'IBAN · '+msg : '');
  }
  function compare(s,c) {
    const a=attachment(s,c);
    if (!a) { stop(s,'? À vérifier · échéance et documents en attente'); return; }
    if (same(a,s.job)) { paintPage(s); return; }
    stop(s,'Comparaison en cours…');
    s.job=a;
    const ctl=new AbortController(); s.abort=ctl;
    s.timer=setTimeout(async()=>{
      let result='? À vérifier · lecture du justificatif indisponible';
      try {
        if (!docs.valid(a.target)) result='? À vérifier · IBAN de l’échéance absent ou non reconnu';
        else if (a.xmlCount>1 && !a.pdf) result='? À vérifier · plusieurs justificatifs XML';
        else {
          let xml=null;
          if (a.url) try { xml=docs.xmlResult(await docs.readXml(a.url,ctl.signal),a.target); } catch { ctl.signal.throwIfAborted(); }
          if (xml) result=xml;
          else if (a.pdfCount>1 && !a.pdf) result='? À vérifier · PDF affiché en attente ou non identifié';
          else {
            result=await docs.pdfResult(a.pdf,a.target,ctl.signal);
            if (a.pdfCount>1) result+=' · justificatif affiché';
          }
        }
      } catch { /* Ne jamais journaliser le document ou une erreur du lecteur. */ }
      const now=context(s.mosaic);
      if (!ctl.signal.aborted && now && enabled() && visible(s.mosaic) && same(a,attachment(s,now))) {
        s.status.dataset.result=docs.resultKind(result);
        show(s.status,'IBAN · '+result); paintPage(s);
      }
    },180);
  }
  function sync() {
    for (const [m,s] of active) if (!enabled() || !visible(m)) {
      stop(s,'');
      if (s.heading?.querySelector('.oc-dp-column')) s.heading.textContent=s.originalTitle;
      s.status.remove(); s.bar.remove(); s.options.forEach(e=>e.remove()); active.delete(m);
    }
    if (!enabled() || document.hidden) return;
    for (const m of document.querySelectorAll(selector)) {
      if (!visible(m)) continue;
      let s=active.get(m); if (!s) { s=setup(m); active.set(m,s); }
      placeStatus(s);
      const c=context(m);
      if (!c) { stop(s,'? À vérifier · attente de la DP active'); continue; }
      try { list(s,c); } catch { show(s.note,'Liste en attente'); }
      try { compare(s,c); } catch { stop(s,'? À vérifier · contexte indisponible'); }
    }
  }
  let scheduled=false;
  function queue() {
    if (!scheduled) { scheduled=true; queueMicrotask(()=>{scheduled=false;sync();}); }
  }
  new MutationObserver(queue).observe(document.documentElement,{childList:true,subtree:true,attributes:true,
    attributeFilter:['data-opale-confort-grid-hydration','data-record-position','data-url']});
  let frame = 0;
  function follow() {
    if (!frame && active.size) frame=requestAnimationFrame(()=>{
      frame=0;
      for (const s of active.values()) placeStatus(s);
    });
  }
  document.addEventListener('scroll',follow,true);
  window.addEventListener('resize',follow);
  document.addEventListener('visibilitychange',queue);
  setInterval(()=>{if(active.size)queue();},500);
  queue();
})();
