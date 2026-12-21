/* Boutons d'export de la seule consultation Confort ; fichiers locaux. */
(() => {
  'use strict';
  if(window.top!==window||document.querySelector('[data-oc-export-panel]'))return;
  const selector='.Transaction[data-mnemo="YCCPIE0"][data-oc-yccpie0-owned]';
  const states=new Map();let enabled=false,active=null,chosen=null;
  const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
  const host=el('div');host.dataset.ocExportPanel='1.0.88';const root=host.attachShadow({mode:'open'}),style=el('style');
  style.textContent=':host{font:13px/1.45 system-ui,sans-serif;color:var(--oc-text,#20374c)}*{box-sizing:border-box}[hidden]{display:none!important}.panel{position:fixed;right:18px;bottom:18px;z-index:2147483000;width:min(460px,calc(100vw - 36px));max-height:70vh;overflow:auto;background:var(--oc-surface,#fff);color:inherit;border:1px solid var(--oc-border,#9badbd);border-radius:8px;box-shadow:0 5px 28px #0004;padding:14px}h3{font-size:15px;margin:0 0 8px}p{margin:7px 0}progress{width:100%}button{font:inherit;background:var(--oc-surface,#fff);color:inherit;border:1px solid var(--oc-border,#9badbd);border-radius:4px;padding:6px 10px;cursor:pointer}button:disabled{opacity:.55;cursor:default}button:focus-visible{outline:2px solid var(--oc-accent,#3171a4);outline-offset:2px}.actions{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}';
  const panel=el('section');panel.className='panel';panel.hidden=true;panel.setAttribute('aria-label','Export des créances');
  const heading=el('h3','Export des créances'),message=el('p'),bar=el('progress');bar.max=1;bar.value=0;message.setAttribute('role','status');message.setAttribute('aria-live','polite');
  const note=el('p','La recherche reste dans OP@LE. Le fichier est créé sur cet ordinateur.'),actions=el('div');actions.className='actions';
  const formats=el('div');formats.className='actions';
  for(const format of ['csv','pdf']){const b=el('button',format.toUpperCase());b.type='button';b.addEventListener('click',e=>{if(e.isTrusted && e.target===b && chosen && !panel.hidden)start(chosen,format);});formats.append(b);}
  const cancel=el('button','Annuler'),close=el('button','Fermer');cancel.type=close.type='button';cancel.disabled=true;actions.append(cancel,close);panel.append(heading,formats,message,bar,note,actions);root.append(style,panel);document.documentElement.append(host);
  const nativeStyle=el('style');nativeStyle.dataset.ocExportButtons='1.0.88';nativeStyle.textContent=`${selector} .oc-export-controls{display:inline-flex;gap:4px;margin:2px 6px;flex:none}${selector} .oc-export-controls button{font:600 12px/1.3 system-ui,sans-serif;white-space:nowrap;border:1px solid var(--oc-border,#9badbd);border-radius:4px;background:var(--oc-surface,#fff);color:var(--oc-text,#30485f);padding:4px 8px;cursor:pointer}${selector} .oc-export-controls button:disabled{opacity:.55;cursor:default}${selector} .oc-export-controls button:focus-visible{outline:2px solid var(--oc-accent,#3171a4);outline-offset:2px}`;document.head.append(nativeStyle);
  const errors={cancelled:'Export annulé. Aucun fichier créé.',stale:'La recherche ou l’établissement a changé. Relancez l’export sur le résultat souhaité.',editing:'Une saisie est en cours. Terminez-la avant l’export.',partial:'Le résultat est incomplet ou atteint le plafond. Réduisez la recherche puis recommencez.',empty:'Aucune pièce à exporter.',busy:'Une autre opération Confort est en cours.',disabled:'Confort est désactivé.',hydration:'Les libellés de toutes les pièces n’ont pas pu être chargés avec certitude.',structure:'La structure du résultat n’est pas reconnue.',balances:'Un solde ne peut pas être lu avec certitude.',identity:'Un identifiant contient une syntaxe de recherche non exploitable.',native:'OP@LE n’a pas confirmé la recherche des contacts. Vérifiez ses messages.',cleanup:'La consultation de travail n’a pas pu être fermée. Vérifiez OP@LE avant de recommencer.',timeout:'Le délai est dépassé. L’annulation attend la fin de la commande OP@LE en cours.',format:'Les données ne peuvent pas être mises en forme avec certitude.',glyph:'Un caractère ne peut pas être rendu par la police PDF. Vous pouvez utiliser le CSV.', 'pdf-library':'Le moteur PDF local n’est pas disponible.'};
  async function request(s,action) {
    const response=await browser.runtime.sendMessage({type:'receivables-export',job:s.job,source:s.source,action});
    if (!response || response.error) throw Error(response?.error || 'native');
    return response.data;
  }
  cancel.addEventListener('click',()=>{if(!active)return;active.cancelled=true;cancel.disabled=true;message.textContent='Annulation demandée ; attente de la fin de la commande OP@LE…';request(active,'cancel').catch(()=>{});});
  close.addEventListener('click',()=>{if(!active)panel.hidden=true;});
  function download(bytes,type,name){const blob=new Blob([bytes],{type}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  async function start(t,format){
    if(active||!enabled)return;const s={job:crypto.randomUUID(),source:t.dataset.ocExportSource,cancelled:false};active=s;panel.hidden=false;close.disabled=true;cancel.disabled=false;bar.value=0;heading.textContent=`Export ${format.toUpperCase()} des créances`;message.textContent='Préparation de la recherche…';mount();
    formats.querySelectorAll('button').forEach(b=>b.disabled=true);let data,bytes;
    const progress=new MutationObserver(()=>{
      const [phase,done,total]=(t.dataset.ocExportProgress || '').split('/');
      if(s.cancelled || !['rows','contacts'].includes(phase) || !/^\d{1,4}$/.test(done) || !/^\d{1,4}$/.test(total) || +done>+total || +total>2500)return;
      bar.max=Math.max(1,+total);bar.value=+done;
      message.textContent=(phase==='rows'?'Chargement des pièces':'Lecture des contacts')+' : '+done+' / '+total;
    });
    progress.observe(t,{attributes:true,attributeFilter:['data-oc-export-progress']});
    const timeout=setTimeout(()=>{s.cancelled=true;message.textContent=errors.timeout;request(s,'cancel').catch(()=>{});},600000);
    try{
      data=await request(s,'prepare');if(s.cancelled)throw Error('cancelled');OC_EXPORT_FORMATS.validate(data);
      message.textContent=`Création du ${format.toUpperCase()} : ${data.meta.count} pièces…`;bar.max=data.meta.count;bar.value=0;
      bytes=format==='csv'?OC_EXPORT_FORMATS.csv(data):await OC_EXPORT_FORMATS.pdf(data,{cancelled:()=>s.cancelled,progress:(done,total)=>{bar.max=total;bar.value=done;}});
      if(s.cancelled)throw Error('cancelled');await request(s,'check');if(s.cancelled||!enabled)throw Error('cancelled');
      const suffix=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
      download(bytes,format==='csv'?'text/csv;charset=utf-8':'application/pdf',`creances_${data.meta.rne}_${suffix}.${format}`);
      bar.value=bar.max;const c=data.meta.counts;message.textContent=`${data.meta.count} pièces exportées. ${c.noGsm} ligne(s) sans GSM, ${c.noMail} sans mail. ${c.missing+c.ambiguous+c.missingKeys} ligne(s) avec coordonnées à vérifier, signalées dans le fichier.`;
    }catch(e){message.textContent=errors[e.message]||errors.native;}
    finally{clearTimeout(timeout);progress.disconnect();data=null;bytes=null;request(s,'release').catch(()=>{});active=null;cancel.disabled=true;close.disabled=false;formats.querySelectorAll('button').forEach(b=>b.disabled=false);mount();}
  }
  function mount(){
    for(const [t,s]of states)if(!t.isConnected||!t.matches(selector)||!enabled){s.remove();states.delete(t);}
    if(!enabled)return;
    for(const t of document.querySelectorAll(selector)){
      const tools=t.querySelector('.Records-grid > .tools');if(!tools)continue;
      if(!t.dataset.ocExportSource)t.dataset.ocExportSource=crypto.randomUUID();let s=states.get(t);
      if(!s){s=el('span');s.className='oc-export-controls';const b=el('button','Exporter');b.type='button';b.title='Exporter les créances et les contacts en CSV ou PDF';b.addEventListener('click',e=>{if(!e.isTrusted || e.target!==b)return;e.preventDefault();e.stopPropagation();if(active){panel.hidden=false;return;}chosen=t;panel.hidden=false;heading.textContent='Exporter les créances';message.textContent='Choisissez le format. Chaque ligne indique le dossier de la créance et les coordonnées du tiers associé.';bar.value=0;cancel.disabled=true;close.disabled=false;});s.append(b);states.set(t,s);}
      const student=t.querySelector('.oc-student-tools'),target=student||tools;
      if(s.parentElement!==target){if(student)student.insertBefore(s,student.querySelector('.oc-student-status'));else target.append(s);}
      s.querySelectorAll('button').forEach(b=>b.disabled=!!active||!!t.dataset.ocExportBusy);
    }
  }
  let scheduled=false;new MutationObserver(()=>{if(!scheduled){scheduled=true;setTimeout(()=>{scheduled=false;mount();},100);}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['data-oc-yccpie0-owned','data-oc-export-busy']});
  OC.watchPreferences(p=>{enabled=p.enabled;if(!enabled&&active){active.cancelled=true;request(active,'cancel').catch(()=>{});}mount();});
})();
