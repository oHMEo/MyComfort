/* Lecture locale de justificatifs. Aucun identifiant ni texte de facture dans les résultats. */
(() => {
  'use strict';
  const clean = text => String(text || '').replace(/\s/g, '').toUpperCase();
  const lengths = Object.fromEntries(
    'AD24 AE23 AL28 AT20 AZ28 BA20 BE16 BG22 BH22 BR29 BY28 CH21 CR22 CY28 CZ24 DE22 DK18 DO28 EE20 EG29 ES24 FI18 FO18 FR27 GB22 GE22 GI23 GL18 GR27 GT28 HR21 HU28 IE22 IL23 IQ23 IS26 IT27 JO30 KW30 KZ20 LB28 LC32 LI21 LT20 LU20 LV21 MC27 MD24 ME22 MK19 MR27 MT31 MU30 NL18 NO15 OM23 PK24 PL28 PS29 PT25 QA29 RO24 RS22 SA24 SC31 SE24 SI19 SK24 SM27 ST25 SV28 TL23 TN24 TR26 UA29 VA22 VG24 XK20'.split(' ').map(s => [s.slice(0, 2), Number(s.slice(2))])
  );
  function valid(s) {
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(s) || lengths[s.slice(0, 2)] !== s.length) return false;
    let mod = 0;
    for (const c of s.slice(4) + s.slice(0, 4)) {
      const digit = c.charCodeAt(0);
      mod = digit >= 65 ? (mod * 100 + digit - 55) % 97 : (mod * 10 + digit - 48) % 97;
    }
    return mod === 1;
  }
  function decide(numbers, target, source) {
    const unique = [...new Set(numbers)];
    if (unique.length !== 1 || !valid(unique[0])) return '⚠ À vérifier · ' + source + ' · compte ambigu ou illisible';
    return (unique[0] === target ? '✓ Concordance' : '⚠ Écart') + ' · ' + source;
  }
  function xmlResult(xml, target) {
    if (/<!DOCTYPE/i.test(xml)) return null;
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror') || !['Invoice','CreditNote','CrossIndustryInvoice'].includes(doc.documentElement.localName)) return null;
    const fields = [...doc.getElementsByTagNameNS('*', 'ID')].filter(e =>
      e.parentElement?.localName === 'PayeeFinancialAccount' && e.parentElement.parentElement?.localName === 'PaymentMeans');
    fields.push(...[...doc.getElementsByTagNameNS('*', 'IBANID')].filter(e => e.parentElement?.localName === 'PayeePartyCreditorFinancialAccount'));
    const numbers = fields.map(e => clean(e.textContent)).filter(Boolean);
    return numbers.length ? decide(numbers, target, 'XML') : null;
  }
  async function readXml(url, signal) {
    const u = new URL(url, document.baseURI);
    if (u.origin !== location.origin || u.pathname !== '/opale-pr/gui/openFile' ||
        u.username || u.password || u.searchParams.get('extension')?.toUpperCase() !== 'XML' ||
        u.searchParams.get('action') !== 'CNX_CONTROL') throw Error('source');
    const r = await fetch(u, {mode:'same-origin', redirect:'error', credentials:'same-origin', cache:'no-store', referrerPolicy:'no-referrer', signal});
    if (!r.ok || !r.body) throw Error('lecture');
    const reader = r.body.getReader(), decoder = new TextDecoder();
    let size = 0, text = '';
    for (;;) {
      const {done, value} = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > 8 * 1024 * 1024) { await reader.cancel(); throw Error('volume'); }
      text += decoder.decode(value, {stream:true});
    }
  }
  const pageMarks = new WeakMap();
  // Coordonnées normalisées dans la page PDF, indépendantes du zoom du canvas.
  function polygon(page, item, style, start, end) {
    if (!page.getViewport || !item.transform || item.dir==='rtl' || style?.vertical) return null;
    const vp=page.getViewport({scale:1});
    const [a,b,c,d,x,y]=item.transform, norm=Math.hypot(a,b);
    if (!norm || !item.width || !item.str.length) return null;
    const up=Number.isFinite(style?.ascent) ? style.ascent : 0.8;
    const down=Number.isFinite(style?.descent) ? style.descent : -0.2;
    const points=[[start,up],[end,up],[end,down],[start,down]].map(([index,h])=>{
      const advance=item.width*index/item.str.length/norm;
      const [px,py]=vp.convertToViewportPoint(x+a*advance+c*h,y+b*advance+d*h);
      return [px/vp.width,py/vp.height];
    });
    return points.flat().every(Number.isFinite) ? points.map(p=>p.join(',')).join(' ') : null;
  }
  async function inspectPage(page) {
    const {items,styles}=await page.getTextContent();
    const text=items.map(i=>i.str||'').join(' ').replace(/[a-z]/g,c=>c.toUpperCase());
    const numbers=new Set(), marks=[];
    let itemIndex=0, offset=0;
      for (const match of text.matchAll(/\b([A-Z]{2})\s*\d\s*\d/g)) {
        const len = lengths[match[1]];
        if (!len) continue;
        const fragment = text.slice(match.index, match.index + 110);
        let pos = 0, candidate = '';
        while (pos < fragment.length && candidate.length < len) {
          const ch = fragment[pos++];
          if (/[A-Z0-9]/.test(ch)) candidate += ch;
          else if (!/\s/.test(ch)) break;
        }
        if (/[A-Z0-9]/.test(fragment[pos] || ' ')) continue;
        if (!valid(candidate)) continue;
        numbers.add(candidate);
        const begin=match.index, end=begin+pos;
        while (itemIndex<items.length && offset+(items[itemIndex].str||'').length<=begin) {
          offset+=(items[itemIndex++].str||'').length+1;
        }
        let at=offset;
        for (let j=itemIndex;j<items.length && at<end;j++) {
          const item=items[j], length=(item.str||'').length;
          if (length && marks.length<256) {
            const points=polygon(page,item,styles?.[item.fontName],Math.max(0,begin-at),Math.min(length,end-at));
            if (points) marks.push(points);
          }
          at+=length+1;
        }
      }
    pageMarks.set(page,marks);
    return numbers;
  }
  async function marksForPage(page) {
    if (!pageMarks.has(page)) await inspectPage(page);
    return pageMarks.get(page);
  }
  const noPdfIban='⚠ À vérifier · aucun IBAN reconnu dans le texte du PDF';
  const resultKind=result=>result.startsWith('✓') ? 'match' : result.includes('Écart') ? 'difference' : 'unknown';
  async function pdfResult(pdf, target, signal) {
    if (!pdf || !pdf.numPages || pdf.numPages > 80) return '⚠ À vérifier · PDF texte indisponible ou trop volumineux';
    const hits = new Map();
    for (let n=1;n<=pdf.numPages;n++) {
      signal.throwIfAborted();
      const page=await pdf.getPage(n);
      for (const number of await inspectPage(page)) if (!hits.has(number)) hits.set(number,n);
    }
    return hits.size ? decide([...hits.keys()], target, hits.size === 1 ? 'PDF · page ' + hits.values().next().value : 'PDF') : noPdfIban;
  }
  function clearMarks(s) {
    s.overlay?.remove();
    s.overlay=null;
    s.markParent?.classList.remove('oc-dp-mark-parent');
    s.markParent=null;
  }
  function drawMarks(s,canvas,marks) {
    const parent=canvas.parentElement;
    if (getComputedStyle(parent).position==='static') {
      parent.classList.add('oc-dp-mark-parent'); s.markParent=parent;
    }
    const ns='http://www.w3.org/2000/svg';
    const overlay=document.createElementNS(ns,'svg');
    overlay.classList.add('oc-dp-pdf-marks');
    overlay.setAttribute('aria-hidden','true');
    overlay.setAttribute('viewBox','0 0 1 1');
    overlay.setAttribute('preserveAspectRatio','none');
    for (const points of marks) {
      const box=document.createElementNS(ns,'polygon');
      box.setAttribute('points',points); overlay.append(box);
    }
    s.overlay=overlay; parent.append(overlay);
  }
  function alignMarks(s,canvas) {
    if (s.overlay) {
      const style=s.overlay.style;
      style.left=canvas.offsetLeft+'px'; style.top=canvas.offsetTop+'px';
      style.width=canvas.clientWidth+'px'; style.height=canvas.clientHeight+'px';
    }
  }
  globalThis.OC_DP_DOCUMENTS = Object.freeze({clearMarks, drawMarks, alignMarks, noPdfIban, resultKind, clean, valid, xmlResult, readXml, pdfResult, marksForPage, pageIbans:inspectPage, compareNumbers:decide});
})();
