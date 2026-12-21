/* Comparaison de la domiciliation et de la page affichée dans sa transaction liée. */
(() => {
  'use strict';
  const docs=window.OC_DP_DOCUMENTS, states=new Map();
  const field=(record,block,id)=>record?.fields?.getField(block,id)?.getServerValue();
  const enabled=()=>document.documentElement.getAttribute('data-opale-confort-grid-hydration')==='enabled';
  function context(el) {
    if (!enabled() || document.hidden || !el.isConnected || !el.getClientRects().length) return null;
    const view=e=>e && window.loadedModules?.getView?.(e);
    const txn=el.closest('.Transaction'), viewer=view(el);
    const child=view(txn.querySelector('.Records-grid'))?.mixinTransactionSpace;
    const parent=child?._parent;
    if (!parent) return null;
    for (const iban of document.querySelectorAll('.Transaction[data-mnemo="YGTIDV"] .form [data-id-field="IBAOETID"]')) {
      if (view(iban)?.mixinTransactionSpace!==parent) continue;
      const record=parent.linesObject?.currentRecord, childRecord=child.linesObject?.currentRecord;
      const linked=[['NUMOETID','NUMOETID'],['TIEOETID','NUMOETIE']].every(([id,key])=>{
        const a=field(record,'BOETID',id), b=child.parentSyncParamsout?.[key];
        return a!=null && String(a).trim()!=='' && String(a)===String(b);
      });
      const target=docs.clean(field(record,'BOETID','IBAOETID'));
      const name=field(childRecord,'BGTDOC','FICGTDOC'),pdf=viewer?.pdf,page=viewer?.currentPage;
      if (!linked || !docs.valid(target) || docs.clean(iban.querySelector('input')?.value)!==target ||
          !name || !/\.pdf$/i.test(name) || viewer?.pdfName?.textContent!==name ||
          pdf?._transport?._fullReader?._filename!==name || !page ||
          page.pageNumber!==viewer.currentDisplayPage || !viewer.canvas?.isConnected ||
          child.linesObject.recordList.filter(r=>field(r,'BGTDOC','FICGTDOC')===name).length!==1) return null;
      // Un même nom (p. ex. rib.pdf) peut désigner deux fichiers différents.
      const key=link=>{
        if (!link) return null;
        try {
          const u=new URL(link,document.baseURI);
          return u.origin===location.origin && u.pathname==='/opale-pr/gui/openFile' ? u.searchParams.get('key') : null;
        } catch {return null;}
      };
      const source=key(pdf._transport._fullReader._stream?.source?.url);
      const links=[...txn.querySelectorAll('[data-id-field="FICGTDOC"]')].filter(e=>e.querySelector('input')?.value===name);
      if(!source || key(viewer.getFormatedValue?.())!==source || links.length!==1 ||
        key(links[0].querySelector('[data-url]')?.dataset.url)!==source)return null;
      return {record,childRecord,target,pdf,page,canvas:viewer.canvas};
    }
    return null;
  }
  const same=(a,b)=>a && b && Object.keys(a).every(k=>a[k]===b[k]);
  function valid(s,c){return states.get(s.el)===s && s.ctx===c && same(c,context(s.el));}
  function reset(s) {
    docs.clearMarks(s);
    clearTimeout(s.timer);
    s.ctx=null;
    delete s.panel.dataset.result;
  }
  function sync() {
    for (const [el,s] of states) if (!enabled() || !el.isConnected || !el.getClientRects().length || document.hidden) {
      reset(s);s.panel.remove();states.delete(el);
    }
    if (!enabled() || document.hidden) return;
    for (const el of document.querySelectorAll('.Transaction[data-mnemo="GTIDOC"] .PdfViewer')) {
      if (!el.getClientRects().length) continue;
      const linked=window.loadedModules?.getView?.(el)?.mixinTransactionSpace?._parent;
      const iban=linked && [...document.querySelectorAll('.Transaction[data-mnemo="YGTIDV"] .form [data-id-field="IBAOETID"]')]
        .find(f=>window.loadedModules.getView(f)?.mixinTransactionSpace===linked);
      const frame=iban && iban.closest('.form').querySelector('.RadioGroup[data-id-field="ETAOETID"] > .secondary-block');
      if (!frame) {
        const old=states.get(el);
        if (old) {reset(old);old.panel.remove();states.delete(el);}
        continue;
      }
      let s=states.get(el);
      if (!s) {
        const panel=document.createElement('output');panel.className='oc-dp-status oc-tidv-result';
        panel.setAttribute('aria-live','polite');s={el,panel};states.set(el,s);
      }
      if (s.panel.parentElement!==frame.parentElement) frame.after(s.panel);
      if (frame.offsetWidth) {
        s.panel.style.left=frame.offsetLeft+'px';
        s.panel.style.top=(frame.offsetTop+frame.offsetHeight+4)+'px';
        s.panel.style.width=frame.offsetWidth+'px';
      }
      const c=context(el);
      if (!c) {
        reset(s);const msg='IBAN · ? À vérifier · fiche ou PDF lié en attente';
        if(s.panel.textContent!==msg)s.panel.textContent=msg;
        continue;
      }
      if (same(c,s.ctx)) {
        docs.alignMarks(s,c.canvas);
        continue;
      }
      reset(s);s.ctx=c;s.panel.textContent='IBAN · Comparaison en cours…';
      s.timer=setTimeout(async()=>{
        try {
          if(await c.pdf.getPage(c.page.pageNumber)!==c.page || !valid(s,c))return;
          const numbers=await docs.pageIbans(c.page);
          if (!valid(s,c)) return;
          const result=numbers.size ? docs.compareNumbers([...numbers],c.target,'PDF · page '+c.page.pageNumber) : docs.noPdfIban;
          s.panel.dataset.result=docs.resultKind(result);
          s.panel.textContent='IBAN · '+result;
          if (numbers.size) {
            const marks=await docs.marksForPage(c.page);
            if (marks.length && valid(s,c)) {
              docs.drawMarks(s,c.canvas,marks);
              docs.alignMarks(s,c.canvas);
            }
          }
        } catch {
          if(valid(s,c)) {
            s.panel.dataset.result='unknown';
            s.panel.textContent='IBAN · ? À vérifier · lecture du justificatif indisponible';
          }
        }
      },250);
    }
  }
  let queued=false;
  function queue(){if(!queued){queued=true;queueMicrotask(()=>{queued=false;sync();});}}
  new MutationObserver(queue).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['data-opale-confort-grid-hydration','data-record-position']});
  setInterval(()=>{if(states.size || document.querySelector('[data-mnemo="YGTIDV"]'))queue();},500);
  queue();
})();
