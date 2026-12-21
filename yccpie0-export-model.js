/* Export : lecture d'un instantané et enrichissement natif, sans écriture métier. */
// Fonction autonome sérialisée par Firefox, lancée par le relais interne de l’extension.
async function runReceivablesExport(q) {
  'use strict';
  if (!/^https:\/\/opale\.(?:in\.)?phm\.education\.gouv\.fr\/opale-pr\//.test(location.href)) return {error:'stale'};
  const codes=new Set(['structure','balances','stale','editing','partial','identity','empty','disabled','hydration','cancelled','native','cleanup','timeout','busy']);
  const safeError=error=>({error:codes.has(error.message)?error.message:'native'});
  const targets = [...document.querySelectorAll('.Transaction[data-mnemo="YCCPIE0"][data-oc-yccpie0-owned]')]
    .filter(t => t.dataset.ocExportSource === q.source);
  if (window.top !== window || targets.length !== 1) return {error:'stale'};
  const target = targets[0];
  const controlKey = 'ocExportControl_' + q.job;
  if (q.action !== 'prepare') {
    const control = target[controlKey];
    if (!control) return {error:'stale'};
    try { return control(q.action); } catch (error) { return safeError(error); }
  }
  if (document.documentElement.dataset.ocConfortReadBusy) return {error:'busy'};
  const FIELDS=['NUMOCPIE','DOSOCPIE','TIEOCPIE','YNOMPRENOMTIERSP','SLDOCPIE','SLCOCPIE','PIXOCPIE','LIBOCPIE','DECOCPIE','TASOCPIE','YNOMPRENOMTIERSASSO'];
  const CORE=['NUMOCPIE','DOSOCPIE','NECOCPIE','ETSOCPIE','TIEOCPIE','SLDOCPIE','SLCOCPIE','PIXOCPIE','LIBOCPIE','DECOCPIE','TASOCPIE','TAAOCPIE'];
  const rne=()=>document.querySelector('.Toolbar__working-environment .Environment__first-label')?.textContent.trim()||'';
  const fail=code=>{throw Error(code);};
  const enabled=()=>document.documentElement.getAttribute('data-opale-confort-grid-hydration')==='enabled';
  function value(record,block,key){
    const f=record.fields?.getField?.(block,key);if(!f?.getServerValue)fail('structure');
    const v=f.getServerValue();if(v==null)return '';
    if(!['string','number'].includes(typeof v)||String(v).length>5000)fail('structure');return String(v).trim();
  }
  function cents(s){
    const match=/^([+-]?)(\d+)(?:\.(\d{0,2})0*)?$/.exec(s);if(!match)fail('balances');
    const n=Number(match[2])*100+Number((match[3]||'').padEnd(2,'0'));if(!Number.isSafeInteger(n))fail('balances');return match[1]==='-'?-n:n;
  }
  function source(j){
    if(!enabled())fail('disabled');if(!j.t?.isConnected||j.t.dataset.ocYccpie0Owned!==j.rne||rne()!==j.rne)fail('stale');
    const m=window.loadedModules,g=[...j.t.querySelectorAll('.Records-grid')].find(g=>g.closest('.Transaction')===j.t),view=m?.getView?.(g),space=view?.mixinTransactionSpace,lines=space?.linesObject;
    if(!lines||!Array.isArray(lines.recordList)||typeof lines.getDisplayedLines!=='function')fail('structure');
    if(space.inEditionMode||lines.hasSomeModifiedRecords?.()||j.t.querySelector('[data-action-name="GO_CANCELQRY"]'))fail('editing');
    if(lines.endOfData!==true||lines.recordList.length>=2500)fail('partial');
    if(space.freezedSearchFields?.getField('BQRYOCPIE','IDSOCPIE')?.getServerValue()!=='NNN')fail('stale');
    const count=/Ligne\s*:\s*\d+\s*\/\s*(\d+)/i.exec(j.t.querySelector('.StatusBar')?.textContent||'');
    const rows=lines.getDisplayedLines(Infinity,true);
    if(!Array.isArray(rows)||rows.length>=2500||rows.some(r=>r.mode!=='BASED'||!lines.recordList.includes(r)))fail('structure');
    if(rows.length&&(!count||Number(count[1])!==rows.length))fail('partial');
    return {m,view,space,lines,rows};
  }
  const stamp=(rows,fields)=>JSON.stringify(rows.map(r=>fields.map(k=>value(r,'BOCPIE',k))));
  function check(j,full=true){
    if(j.cancelled)fail('cancelled');const c=source(j);
    if(c.lines!==j.lines||c.rows.length!==j.records.length||c.rows.some((r,i)=>r!==j.records[i])||
      JSON.stringify(c.space.freezedSearchFields)!==j.criteria||JSON.stringify(c.lines.filterValues)!==j.filter||
      JSON.stringify([c.lines.baseSorters,c.lines.dataSorters,c.lines.clientSorters])!==j.sort||stamp(c.rows,CORE)!==j.core)fail('stale');
    if(full&&j.full&&stamp(c.rows,FIELDS)!==j.full)fail('stale');return c;
  }
  function progress(j,phase,done,total) {
    j.t.dataset.ocExportProgress = [phase,done,total].join('/');
  }
  async function wait(fn,guard=()=>{},timeout=30000){
    const start=Date.now();while(true){guard();const result=fn();if(result)return result;if(Date.now()-start>timeout)fail('timeout');await new Promise(r=>setTimeout(r,70));}
  }
  const tap=e=>{if(!e||e.disabled||e.getAttribute('aria-disabled')==='true')fail('native');e.dispatchEvent(new Event('tap',{bubbles:true,cancelable:true}));};
  async function command(j,s,name){
    j.commandPending=true;
    try{await j.m.CommandManager.add({name,params:{},transactionSpace:s,origin:j.m.commandOrigins.grid,isOriginCommand:true},'now');}
    finally{j.commandPending=false;}
  }
  async function openWorker(j){
    await wait(()=>!j.m.CommandManager.__hasCommandsInProgress__?.(),()=>check(j),10000);
    // Ne pas provoquer de navigation depuis une fiche contenant des saisies.
    for(const t of document.querySelectorAll('.Transaction[data-mnemo="YGTIA"],.Transaction[data-mnemo="YIDELEVE"]')){
      const root=t.closest('.window');const members=root?[...root.querySelectorAll('.Transaction')]:[t];
      if(members.some(e=>j.m.getView(e)?.mixinTransactionSpace?.linesObject?.hasSomeModifiedRecords?.()))fail('editing');
    }
    const existing=new Set(document.querySelectorAll('.Transaction[data-mnemo="YGTIA"]'));
    const f=document.querySelector('.Finder__input'),go=document.querySelector('.Finder__get-actions');if(!f||!go)fail('structure');
    const previous=f.value,set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    set.call(f,'YGTIA');f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}));
    j.opening=true;tap(go);
    // Capturer aussi une ouverture arrivée après une demande d'annulation.
    try{await wait(()=>{
      const fresh=[...document.querySelectorAll('.Transaction[data-mnemo="YGTIA"]')].filter(t=>!existing.has(t));
      if(fresh.length>1)fail('native');if(fresh.length){j.worker=fresh[0];j.workerWindow=j.worker.closest('.window');}
      return j.worker&&j.m.getView(j.worker)?.mixinTransactionSpace?.searchFields?.getField('BQRYOETIA','TIEOETIA');
    });}finally{
      j.opening=false;if(f.value==='YGTIA'){set.call(f,previous);f.dispatchEvent(new Event('input',{bubbles:true}));}
    }
    check(j);j.workerSpace=j.m.getView(j.worker).mixinTransactionSpace;
  }
  function nativeMessages(j){
    for(const e of document.querySelectorAll('.error__msg')){
      const text=e.textContent;
      if(/maximum|plafond|premi[èe]res?\s*\d+|nombre.+(lignes|enregistrements)|trop.+(lignes|r[ée]sultats)/i.test(text))j.warning=true;
      else if(/aucune ligne de donn[ée]es ne r[ée]pond|aucun enregistrement|aucun r[ée]sultat/i.test(text))j.empty=true;
      else if(text.trim())j.nativeError=true;
    }
  }
  async function query(j,ids,address){
    check(j);const s=j.workerSpace;if(!j.worker?.isConnected)fail('native');
    if(s.linesObject.hasSomeModifiedRecords?.())fail('editing');
    if(s.status.focusInfos.transactionMode!=='QUERY')await command(j,s,'GO_QUERY');check(j);
    for(const [key,v]of Object.entries({TIEOETIA:ids.join('&&'),NUMOETIA:address})){
      const f=s.searchFields.getField('BQRYOETIA',key);if(!f?.setServerValue)fail('structure');f.setServerValue(v);
      j.worker.querySelectorAll(`[data-id-block="BQRYOETIA"][data-id-field="${key}"]`).forEach(e=>j.m.getView(e).fieldsValuesChange(s.searchFields));
    }
    j.warning=false;j.nativeError=false;j.empty=false;
    const observer=new MutationObserver(()=>nativeMessages(j));observer.observe(document.body,{subtree:true,childList:true,characterData:true});
    try{await command(j,s,'QRY_SUBMIT');nativeMessages(j);}finally{observer.disconnect();}
    check(j);if(j.warning)fail('partial');if(j.nativeError||s.status?.lastFieldsError?.length)fail('native');
    const records=s.linesObject.recordList,limit=Number(s.status?.maxRow)||2500;
    if(s.linesObject.endOfData!==true||records.length>=Math.min(limit,2500))fail('partial');
    if(!records.length&&!j.empty)fail('native');
    const rows=records.map(r=>({tier:value(r,'BOETIA','TIEOETIA'),address:value(r,'BOETIA','NUMOETIA'),gsm:value(r,'BOETIA','GSMOETIA'),mail:value(r,'BOETIA','EMLOETIA')}));
    if(rows.some(r=>!ids.includes(r.tier)||r.address!==address))fail('identity');
    for(const id of ids){
      const matched=rows.filter(r=>r.tier===id&&r.address===address);
      j.contacts.set(JSON.stringify([id,address]),matched.length===1?{gsm:matched[0].gsm,mail:matched[0].mail,status:'found'}:{gsm:'',mail:'',status:matched.length?'ambiguous':'missing'});
    }
  }
  async function cleanup(j){
    if(j.worker?.isConnected&&!j.commandPending){
      const s=j.m.getView(j.worker)?.mixinTransactionSpace;
      if(s?.linesObject?.hasSomeModifiedRecords?.())fail('cleanup');
      const old=j.worker;tap(j.workerWindow?.querySelector('[data-window-action="close"]'));
      await wait(()=>!old.isConnected,()=>{},10000);
    }
    if(j.t?.dataset.ocExportBusy===j.q.job)delete j.t.dataset.ocExportBusy;
    if(document.documentElement.dataset.ocConfortReadBusy===j.q.job)delete document.documentElement.dataset.ocConfortReadBusy;
    j.contacts?.clear();delete j.worker;delete j.workerSpace;
  }
  async function prepare(q,j){
    try{
      const c=source(j);if(!c.rows.length)fail('empty');
      Object.assign(j,{m:c.m,lines:c.lines,records:[...c.rows],criteria:JSON.stringify(c.space.freezedSearchFields),filter:JSON.stringify(c.lines.filterValues),sort:JSON.stringify([c.lines.baseSorters,c.lines.dataSorters,c.lines.clientSorters]),core:stamp(c.rows,CORE),contacts:new Map()});
      j.t.dataset.ocExportBusy=q.job;
      const keys=c.rows.map(r=>JSON.stringify(['ETSOCPIE','NUMOCPIE','NECOCPIE'].map(k=>value(r,'BOCPIE',k))));if(new Set(keys).size!==keys.length)fail('structure');
      progress(j,'rows',0,c.rows.length);
      if(c.rows.some(r=>r.displayedOnce!==true)){
        if(!window.OC_GRID_HYDRATION?.ensureRecords)fail('hydration');
        await window.OC_GRID_HYDRATION.ensureRecords(c.view,c.rows,{validate:()=>check(j,false),progress:p=>progress(j,'rows',p.loaded,p.total)});
      }
      check(j,false);if(c.rows.some(r=>r.displayedOnce!==true))fail('hydration');j.full=stamp(c.rows,FIELDS);
      j.t.dataset.ocExportBusy=q.job;
      const sourceRows=c.rows.map(r=>{
        const cells=FIELDS.map(k=>value(r,'BOCPIE',k));cells[4]=cents(cells[4]);cells[5]=cents(cells[5]);
        return {cells,tier:cells[9],address:value(r,'BOCPIE','TAAOCPIE')};
      });
      const groups=new Map();for(const r of sourceRows){
        if(!r.tier||!r.address)continue;
        if(!/^[\p{L}\p{N}_. /-]{1,80}$/u.test(r.tier)||!/^[\p{L}\p{N}_. /-]{1,80}$/u.test(r.address))fail('identity');
        if(!groups.has(r.address))groups.set(r.address,new Set());groups.get(r.address).add(r.tier);
      }
      const total=[...groups.values()].reduce((n,s)=>n+s.size,0);let done=0;progress(j,'contacts',0,total);
      if(total)await openWorker(j);
      for(const [address,ids]of groups){const list=[...ids];for(let i=0;i<list.length;i+=12){const batch=list.slice(i,i+12);await query(j,batch,address);done+=batch.length;progress(j,'contacts',done,total);}}
      check(j);
      const counts={contacts:total,missingKeys:0,missing:0,ambiguous:0,noGsm:0,noMail:0};
      const rows=sourceRows.map(r=>{
        const contact=j.contacts.get(JSON.stringify([r.tier,r.address]));let gsm='',mail='';
        if(!r.tier||!r.address){counts.missingKeys++;gsm=mail='[Tiers/adresse non renseigné]';}
        else if(contact?.status==='missing'){counts.missing++;gsm=mail='[Contact introuvable]';}
        else if(contact?.status==='ambiguous'){counts.ambiguous++;gsm=mail='[Correspondance ambiguë]';}
        else if(contact?.status==='found'){gsm=contact.gsm;mail=contact.mail;if(!gsm)counts.noGsm++;if(!mail)counts.noMail++;}
        else fail('structure');return [...r.cells,gsm,mail];
      });
      const field=k=>String(c.space.freezedSearchFields.getField('BQRYOCPIE',k)?.getServerValue()??'');
      const data={rows,meta:{rne:j.rne,count:rows.length,createdAt:new Date().toISOString(),from:field('WPERDEB'),to:field('WPERFIN'),counts}};
      await cleanup(j);check(j);j.ready=true;
      return {data};
    } catch(error) {
      try { await cleanup(j); } catch { error=Error('cleanup'); }
      delete target[controlKey];
      return safeError(error);
    }
  }
  const job={q,t:target,rne:rne(),cancelled:false};
  let expiry;
  target[controlKey] = action => {
    if (action === 'cancel') job.cancelled=true;
    if (action === 'check') {
      if (!job.ready) fail('stale');
      check(job);
    }
    if (action === 'release' && job.ready) {
      clearTimeout(expiry);
      delete target[controlKey];
    }
    return {data:{valid:true}};
  };
  document.documentElement.dataset.ocConfortReadBusy=q.job;
  const result=await prepare(q,job);
  delete target.dataset.ocExportProgress;
  if (job.ready) expiry=setTimeout(()=>{delete target[controlKey];},300000);
  return result;
}
