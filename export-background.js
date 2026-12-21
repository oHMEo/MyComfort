/* Seul un script interne de l'extension, dans la page OP@LE principale,
 * peut demander cette lecture. Firefox renvoie le résultat au demandeur. */
browser.runtime.onMessage.addListener((message,sender)=>{
  if (message?.type!=='receivables-export') return;
  const allowed = sender.id===browser.runtime.id && sender.frameId===0 &&
    Number.isInteger(sender.tab?.id) &&
    /^https:\/\/opale\.(?:in\.)?phm\.education\.gouv\.fr\/opale-pr\//.test(sender.url);
  const uuid = value => typeof value==='string' && /^[0-9a-f-]{36}$/.test(value);
  if (!allowed || !uuid(message.job) || !uuid(message.source) ||
      !['prepare','check','cancel','release'].includes(message.action)) {
    return Promise.resolve({error:'stale'});
  }
  const {job,source,action}=message;
  return browser.scripting.executeScript({
    target:{tabId:sender.tab.id,frameIds:[0]}, world:'MAIN',
    func:runReceivablesExport, args:[{job,source,action}]
  }).then(results=>results[0]?.result || {error:'native'},()=>({error:'native'}));
});
