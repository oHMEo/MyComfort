/* Génération locale uniquement. Aucun HTML métier interprété, aucun réseau. */
(() => {
  'use strict';
  const headers=['N° PIECE','DOSSIER','TIERS PRINCIPAL','LIBELLE TIERS PRINCIPAL','SOLDE DEBIT','SOLDE CREDIT','REFERENCE','LIBELLE','DATE COMPTABLE','TIERS ASSOCIE','LIBELLE TIERS ASSOCIE','GSM','MAIL'];
  const fail=code=>{throw Error(code);};
  function validate(data){
    if(!data?.meta||!Array.isArray(data.rows)||!data.rows.length||data.rows.length>=2500||data.meta.count!==data.rows.length||!/^\d{7}[A-Z]$|^TEST[\w-]*$/.test(data.meta.rne))fail('format');
    for(const r of data.rows){if(!Array.isArray(r)||r.length!==headers.length||r.some((v,i)=>i===4||i===5?!Number.isSafeInteger(v):typeof v!=='string'||v.length>5000))fail('format');}
  }
  const amount=n=>`${n<0?'-':''}${Math.floor(Math.abs(n)/100)},${String(Math.abs(n)%100).padStart(2,'0')}`;
  function date(value){
    if(!value)return '';
    if(/^\d{8}$/.test(value)){const iso=`${value.slice(0,4)}-${value.slice(4,6)}-${value.slice(6)}`;const d=new Date(iso+'T12:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==iso)fail('format');return `${value.slice(6)}/${value.slice(4,6)}/${value.slice(0,4)}`;}
    fail('format');
  }
  function csv(data){
    validate(data);
    const quote=s=>`"${String(s).replace(/"/g,'""')}"`;
    const text=(v,index)=>{
      // Apostrophe : pas de formule interprétée, ni perte des zéros dans Excel.
      if(v&&([2,9,11].includes(index)||/^\s*[=+\-@\t\r\n]/.test(v)||/^0\d+$/.test(v)||/^\d{16,}$/.test(v)))return "'"+v;
      return v;
    };
    return '\uFEFF'+[headers.map(quote).join(';'),...data.rows.map(r=>r.map((v,i)=>quote(i===4||i===5?amount(v):i===8?date(v):text(v,i))).join(';'))].join('\r\n')+'\r\n';
  }
  const normalise=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,' ').replace(/\r\n?/g,'\n').replace(/\t/g,' ');
  async function pdf(data,options={}){
    validate(data);if(!globalThis.PDFLib)fail('pdf-library');
    const {PDFDocument,StandardFonts,rgb}=PDFLib,doc=await PDFDocument.create();
    // Polices standard PDF : aucun fichier TTF ni moteur de polices ajouté.
    const regular=doc.embedStandardFont(StandardFonts.Helvetica),bold=doc.embedStandardFont(StandardFonts.HelveticaBold);
    const boldCharacters=new Set(bold.getCharacterSet());
    const supported=new Set(regular.getCharacterSet().filter(c=>boldCharacters.has(c)));
    const checkText=s=>{s=normalise(s);for(const ch of s){if(ch!=='\n'&&!supported.has(ch.codePointAt(0)))fail('glyph');}return s;};
    const blue=rgb(0.15,0.275,0.365),muted=rgb(0.34,0.425,0.48),line=rgb(0.83,0.87,0.90),white=rgb(1,1,1),shade=rgb(0.96,0.975,0.98),balance=rgb(0.916,0.945,0.965);
    const pageWidth=1190.55,pageHeight=841.89,left=28,right=28,top=724,bottom=42;
    const weights=[84,80,65,130,65,65,95,150,70,65,130,85,165],widths=weights.map(w=>(pageWidth-left-right)*w/weights.reduce((n,w)=>n+w,0));
    const fontSize=8.6,leading=11.2,padding=6;
    const wrap=(text,font,size,width)=>{
      const result=[];
      for(const paragraph of checkText(text).split('\n')){
        const words=paragraph.split(/\s+/).filter(Boolean);let current='';
        for(const word of words){
          const candidate=current?current+' '+word:word;
          if(font.widthOfTextAtSize(candidate,size)<=width){current=candidate;continue;}
          if(current){result.push(current);current='';}
          if(font.widthOfTextAtSize(word,size)<=width){current=word;continue;}
          for(const ch of word){if(current&&font.widthOfTextAtSize(current+ch,size)>width){result.push(current);current='';}current+=ch;}
        }
        result.push(current);
      }
      return result.length?result:[''];
    };
    const draw=(page,text,x,y,size,font,color)=>page.drawText(checkText(text),{x,y,size,font,color});
    let page,y;
    const counts=data.meta.counts||{},issues=(counts.missingKeys||0)+(counts.missing||0)+(counts.ambiguous||0);
    const banner=issues?`${issues} ligne(s) avec contact à vérifier - voir les mentions dans GSM / MAIL`:`Contacts : ${counts.noGsm||0} ligne(s) sans GSM - ${counts.noMail||0} sans mail`;
    const fictional=data.meta.fictional||data.meta.rne.startsWith('TEST');
    const title=fictional?'Liste des créances - DONNÉES FICTIVES':'Liste des créances';
    const newPage=()=>{
      page=doc.addPage([pageWidth,pageHeight]);draw(page,title,left,pageHeight-32,17,bold,blue);
      draw(page,`Établissement ${data.meta.rne} - ${data.meta.count} pièces - période ${date(data.meta.from)} au ${date(data.meta.to)}`,left,pageHeight-49,9,regular,muted);
      draw(page,banner,left,pageHeight-65,8.5,regular,issues?rgb(0.58,0.22,0.16):muted);
      let x=left;const h=38;
      for(let i=0;i<headers.length;i++){
        page.drawRectangle({x,y:top,width:widths[i],height:h,color:blue});
        const lines=wrap(headers[i],bold,8.3,widths[i]-padding*2);lines.forEach((s,n)=>draw(page,s,x+padding,top+h-14-n*10,8.3,bold,white));x+=widths[i];
      }
      y=top;
    };
    newPage();
    for(let rowIndex=0;rowIndex<data.rows.length;rowIndex++){
      if(options.cancelled?.())fail('cancelled');
      const row=data.rows[rowIndex].map((v,i)=>i===4||i===5?amount(v)+' €':i===8?date(v):v);
      const lines=row.map((v,i)=>wrap(v,i===4||i===5?bold:regular,fontSize,widths[i]-padding*2));
      const height=Math.max(...lines.map(a=>a.length))*leading+14;
      const fullCapacity=Math.floor((top-bottom-14)/leading);
      if(height<=top-bottom&&y-height<bottom)newPage();
      let offset=0,maxLines=Math.max(...lines.map(a=>a.length));
      while(offset<maxLines){
        let available=Math.floor((y-bottom-14)/leading);if(available<1){newPage();available=fullCapacity;}
        const take=Math.min(maxLines-offset,available),h=take*leading+14;let x=left;
        for(let i=0;i<headers.length;i++){
          const bg=i===4||i===5?balance:rowIndex%2?shade:white;page.drawRectangle({x,y:y-h,width:widths[i],height:h,color:bg});
          const content=lines[i].slice(offset,offset+take),font=i===4||i===5?bold:regular;
          if(offset>0&&i===0&&content.length===0)content.push('Suite');
          content.forEach((s,n)=>{const tx=i===4||i===5?x+widths[i]-padding-font.widthOfTextAtSize(s,fontSize):x+padding;draw(page,s,tx,y-13-n*leading,fontSize,font,blue);});
          page.drawLine({start:{x,y:y-h},end:{x:x+widths[i],y:y-h},thickness:0.35,color:line});
          if(i===4||i===5)page.drawLine({start:{x:i===4?x:x+widths[i],y},end:{x:i===4?x:x+widths[i],y:y-h},thickness:0.5,color:line});
          x+=widths[i];
        }
        y-=h;offset+=take;if(offset<maxLines)newPage();
      }
      if(rowIndex%15===0){options.progress?.(rowIndex+1,data.rows.length);await new Promise(r=>setTimeout(r,0));}
    }
    const pages=doc.getPages();pages.forEach((p,i)=>{
      draw(p,`OP@LE Confort - ${fictional?'DONNÉES FICTIVES - ':''}Export du ${new Date(data.meta.createdAt).toLocaleDateString('fr-FR')}`,left,19,8,regular,muted);
      const text=`Page ${i+1} / ${pages.length}`;draw(p,text,pageWidth-right-regular.widthOfTextAtSize(text,8),19,8,regular,muted);
    });
    if(options.cancelled?.())fail('cancelled');options.progress?.(data.rows.length,data.rows.length);
    doc.setTitle('Liste des créances');doc.setProducer('OP@LE Confort');doc.setCreator('OP@LE Confort');
    return await doc.save();
  }
  globalThis.OC_EXPORT_FORMATS=Object.freeze({headers,csv,pdf,validate,date,amount});
})();
