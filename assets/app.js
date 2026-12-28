{
const $=(s,r=document)=>r.querySelector(s), app=$('#app'), OLD='https://www.kaktus-koehres.de/shop/';
const store=(k,v)=>{try{return v===undefined?JSON.parse(localStorage.getItem(k)):localStorage.setItem(k,JSON.stringify(v))}catch{return null}};
let lang=store('kk-lang')||'de', cart=store('kk-cart')||[];
const t=(d,e)=>lang==='de'?d:e;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const eur=n=>n.toLocaleString(lang==='de'?'de-DE':'en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const int=n=>n.toLocaleString(lang==='de'?'de-DE':'en-GB');

/* Katalog */
const norm=s=>s.toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const SEC=[['kakteen','Kakteen','Cacti'],['sukkulenten','Sukkulenten','Succulents'],['topfpflanzen','Topf- und Kübelpflanzen','Pot and container plants'],['mesembryanthemum','Mesembryanthemum','Mesembryanthemum']];
const items=DATA.map(a=>({no:a[0],s:a[1],g:a[2],n:a[3],k:a[4],p:a.slice(5),q:norm(a[2]+' '+a[3])}));
const by=new Map(items.map(i=>[i.no,i])), gen=SEC.map(()=>new Map());
for(const i of items)gen[i.s].set(i.g,(gen[i.s].get(i.g)||0)+1);
const secN=n=>t(SEC[n][1],SEC[n][2]);
const size=(i,z)=>z?int([0,100,1000,10000][z])+' '+t('Korn','seeds'):i.k?`Portion, ${i.k} ${t('Korn','seeds')}`:'Portion';
const name=i=>`<i>${esc(i.g)}</i>${i.n[0]==='-'?'':' '}${esc(i.n)}`;
const gl=(s,g)=>`#/katalog/${SEC[s][0]}/${encodeURIComponent(g)}`;

function search(q){
  const w=norm(q).split(/[\s,]+/).filter(Boolean); if(!w.length)return[];
  const r=[]; for(const i of items){let sc=0,ok=true;
    for(const x of w){const p=i.q.indexOf(x);
      if(String(i.no)===x)sc-=100; else if(p<0){ok=false;break} else sc+=p===0?0:/[a-z0-9]/.test(i.q[p-1])?20:3}
    if(ok)r.push([sc,i])}
  return r.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
}

/* Warenkorb: [Nr, Sortierung, Anzahl] */
const count=()=>cart.reduce((a,c)=>a+c[2],0);
const inCart=(n,z)=>cart.find(c=>c[0]===n&&c[1]===z)?.[2]||0;
function put(n,z,d){
  const c=cart.find(c=>c[0]===n&&c[1]===z);
  if(c)c[2]=Math.min(999,c[2]+d); else if(d>0)cart.push([n,z,d]);
  cart=cart.filter(c=>c[2]>0&&by.get(c[0])?.p[c[1]]); store('kk-cart',cart); bag();
}
function bag(){const b=$('#bag');if(b){b.innerHTML=`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6"/></svg><span>${t('Warenkorb','Basket')}</span> ${count()}`;b.setAttribute('aria-label',`${t('Warenkorb','Basket')}: ${count()}`)}}
let tt;function toast(h){const e=$('#toast');e.innerHTML=h;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3500)}
const added=(i,z,q)=>toast(`${q} × ${name(i)}, ${size(i,z)} <a href="#/warenkorb">${t('Zum Warenkorb','View basket')}</a>`);

/* Bausteine */
const chips=i=>i.p.map((p,z)=>{if(!p)return'';const n=inCart(i.no,z);
  return`<button class="${n?'in':''}" data-add="${i.no},${z}" aria-label="${esc(i.g+' '+i.n)}, ${size(i,z)}, ${eur(p)}, ${t('in den Warenkorb','add to basket')}"><small>${z?int([0,100,1000,10000][z])+' '+t('Korn','seeds'):i.k?i.k+' '+t('Korn','seeds'):'Portion'}</small><strong>${eur(p)}</strong>${n?`<em>${n}×</em>`:''}</button>`}).join('');
const row=i=>`<div class="row"><span class="no">${i.no}</span><span class="nm">${name(i)}</span><div class="sz" data-row="${i.no}">${chips(i)}</div></div>`;
function list(el,arr){let n=0;const step=()=>{const h=arr.slice(n,n+50).map(row).join('');n+=50;$('.rows',el).insertAdjacentHTML('beforeend',h);
    const m=$('.more',el);m.hidden=n>=arr.length;m.textContent=t(`Weitere ${Math.min(50,arr.length-n)} von ${int(arr.length)} zeigen`,`Show ${Math.min(50,arr.length-n)} more of ${int(arr.length)}`)};
  el.innerHTML=`<div class="rows"></div><button class="b o more"></button>`;$('.more',el).onclick=step;step()}
const legend=()=>`<p class="hint">${t('Ein Klick auf den Preis legt die Größe in den Warenkorb.','Tap a price to add that size to your basket.')}</p>`;

const quick=()=>`<form id="quick"><label class="t" for="qn">${t('Mit Artikelnummer bestellen','Order by article number')}</label>
 <div class="quick"><input id="qn" inputmode="numeric" autocomplete="off" placeholder="${t('z. B. 70','e.g. 70')}">
 <select id="qz" aria-label="${t('Sortierung','Size')}"><option>Portion</option></select>
 <input id="qq" inputmode="numeric" value="1" aria-label="${t('Anzahl','Quantity')}">
 <button class="b" disabled>${t('Hinzufügen','Add')}</button></div><p class="hint" id="qh" aria-live="polite"></p></form>`;
function bindQuick(after){
  const n=$('#qn'),z=$('#qz'),q=$('#qq'),h=$('#qh'),b=$('#quick .b');
  const idle=()=>h.innerHTML=$('#ta')?t('Name und Größen erscheinen, sobald die Nummer stimmt.','Name and sizes appear once the number matches.'):`<a href="#/artikelnummern">${t('Mehrere Nummern auf einmal eingeben','Enter several numbers at once')}</a>`;
  const upd=()=>{const i=by.get(+n.value.trim());b.disabled=!i;
    if(i){const o=z.value;z.innerHTML=i.p.map((p,k)=>p?`<option value="${k}">${size(i,k)} · ${eur(p)}</option>`:'').join('');if(i.p[o])z.value=o;h.innerHTML=`<b>${name(i)}</b>`}
    else{z.innerHTML='<option>Portion</option>';n.value.trim()?h.textContent=t('Diese Nummer steht nicht in der Liste.','This number is not in the list.'):idle()}};
  n.oninput=upd;upd();
  $('#quick').onsubmit=e=>{e.preventDefault();const i=by.get(+n.value.trim());if(!i)return;const k=Math.max(1,parseInt(q.value)||1);put(i.no,+z.value,k);added(i,+z.value,k);n.value='';q.value=1;upd();n.focus();after?.()};
}

/* Seiten */
const V={};
V.home=()=>{
  const top=[...gen.flatMap((m,s)=>[...m].map(([g,c])=>[g,c,s]))].sort((a,b)=>b[1]-a[1]).slice(0,12);
  const eg=['Astrophytum, Mammillaria, Echinocereus','Aloe, Echeveria, Commiphora','Eucalyptus, Ornithogalum, Boswellia','Lithops, Conophytum, Titanopsis'];
  app.innerHTML=`<div class="hero w"><img src="assets/img/hero.jpg" alt="" fetchpriority="high">
   <h1>${t('Samen für Kakteen und Sukkulenten','Cactus and succulent seeds')}</h1>
   <p class="lead">${t(`${int(items.length)} Sorten von Köhres in Erzhausen, ab einer Portion bestellbar.`,`${int(items.length)} varieties from Köhres in Erzhausen, Germany, from a single packet.`)}</p>
   <div class="duo"><form class="box" id="find"><label class="t" for="s">${t('Sorte suchen','Find a variety')}</label><div class="f"><input id="s" type="search" autocomplete="off" placeholder="${t('Gattung oder Art','Genus or species')}"><button class="b g">${t('Suchen','Search')}</button></div><p class="hint" id="sh" aria-live="polite"></p></form>
   <div class="box">${quick()}</div></div></div>
  <section class="w"><div class="head"><h2>${t('Vier Bereiche','Four sections')}</h2></div><div class="cats">${SEC.map((x,n)=>`<a href="#/katalog/${x[0]}"><img src="assets/img/${x[0]}.jpg" alt="" loading="lazy" width="640" height="640"><h3>${secN(n)}</h3><span>${int(items.filter(i=>i.s===n).length)} ${t('Sorten','varieties')}<br>${eg[n]}</span></a>`).join('')}</div></section>
  <section class="w tint"><div class="head"><h2>${t('Gattungen mit der größten Auswahl','Genera with the widest choice')}</h2><p>${t('Anzahl der Sorten','Number of varieties')}</p></div><ul class="bars">${top.map(([g,c,s])=>`<li><a href="${gl(s,g)}"><i>${esc(g)}</i><u style="width:${c/top[0][1]*100}%"></u><b>${c}</b></a></li>`).join('')}</ul></section>
  <div class="sow dark"><img src="assets/img/aussaat.jpg" alt="${t('Junge Kakteensämlinge in heller, mineralischer Erde','Young cactus seedlings in pale mineral grit')}" loading="lazy"><div><h2>${t('So keimen Kakteensamen','How cactus seeds germinate')}</h2>${facts()}<a class="b" href="#/aussaat">${t('Zur Aussaatanleitung','Read the sowing guide')}</a></div></div>
  <section class="w cols"><div><h2>${t('Versand','Shipping')}</h2><p style="margin-top:16px">${t('Lieferzeit je nach Bestelleingang 8 Tage bis 4 Wochen. Verpackung wird nicht berechnet.','Delivery takes 8 days to 4 weeks depending on order volume. Packaging is free.')}</p><a href="#/versand">${t('Alle Versandkosten','All shipping costs')}</a></div>
   <div><h2>${t('Fragen zur Bestellung','Questions about an order')}</h2><p style="margin-top:16px">Bettina Köhres<br><a href="tel:+4961507241">06150 / 7241</a><br><a href="mailto:koehres@t-online.de">koehres@t-online.de</a></p></div></section>`;
  const s=$('#s'),h=$('#sh');
  s.oninput=()=>{const r=search(s.value);if(!s.value.trim()){h.innerHTML=t('Zum Beispiel ','For example ')+['Lithops','Astrophytum asterias'].map(x=>`<a href="#/suche/${encodeURIComponent(x)}">${x}</a>`).join(', ');return}
    const g=new Map();for(const i of r)g.set(i.g,[i.s,(g.get(i.g)?.[1]||0)+1]);
    h.innerHTML=r.length?`<b>${int(r.length)}</b> ${t('Treffer','results')}: `+[...g].slice(0,3).map(([k,[x,c]])=>`<a href="#/suche/${encodeURIComponent(s.value.trim())}">${esc(k)} (${c})</a>`).join(', '):t('Keine Treffer. Bitte Schreibweise prüfen.','No results. Please check the spelling.')};
  s.oninput();
  $('#find').onsubmit=e=>{e.preventDefault();if(s.value.trim())location.hash='#/suche/'+encodeURIComponent(s.value.trim())};
  bindQuick();
};
const facts=()=>`<dl class="facts"><div><dt>15–35 °C</dt><dd>${t('günstiger Temperaturbereich','suitable temperature range')}</dd></div><div><dt>${t('Nicht bedecken','Do not cover')}</dt><dd>${t('Kakteen sind Lichtkeimer, nur leicht andrücken','cacti need light to germinate, just press seeds in')}</dd></div><div><dt>${t('4 Wochen','4 weeks')}</dt><dd>${t('mindestens geschlossen halten','keep the container closed at least this long')}</dd></div><div><dt>${t('2 Wochen','2 weeks')}</dt><dd>${t('bis die Mehrzahl der Samen keimt','until most seeds have germinated')}</dd></div></dl>`;

V.katalog=(sec,g)=>{
  let n=SEC.findIndex(x=>x[0]===sec);if(n<0)n=0;
  if(g&&gen[n].has(g)){const a=items.filter(i=>i.s===n&&i.g===g);
    app.innerHTML=`<div class="page w"><div class="crumb"><a href="#/katalog/${SEC[n][0]}">${secN(n)}</a></div><div class="head"><h1><i>${esc(g)}</i></h1><p>${int(a.length)} ${t(a.length===1?'Sorte':'Sorten',a.length===1?'variety':'varieties')}</p></div>
    ${a.length>12?`<input id="ff" type="search" placeholder="${t('In '+g+' suchen','Search in '+g)}" aria-label="${t('Filtern','Filter')}" style="max-width:440px">`:''}${legend()}<div id="l"></div></div>`;
    list($('#l'),a);const f=$('#ff');if(f)f.oninput=()=>{const w=norm(f.value).split(/\s+/).filter(Boolean);list($('#l'),a.filter(i=>w.every(x=>i.q.includes(x)||String(i.no)===x)))};return}
  let L='';app.innerHTML=`<div class="page w"><h1>${t('Katalog','Catalogue')}</h1><nav class="tabs" aria-label="${t('Bereiche','Sections')}">${SEC.map((x,k)=>`<a href="#/katalog/${x[0]}" ${k===n?'aria-current="page"':''}>${secN(k)}</a>`).join('')}</nav>
   <input id="gf" type="search" placeholder="${t('Gattung filtern','Filter genera')}" aria-label="${t('Gattung filtern','Filter genera')}" style="max-width:440px;margin-bottom:18px"><ul class="gen" id="gl"></ul></div>`;
  const draw=q=>{L='';$('#gl').innerHTML=[...gen[n]].sort((a,b)=>a[0].localeCompare(b[0])).filter(([k])=>norm(k).includes(norm(q))).map(([k,c])=>{const f=k[0]!==L?`<li class="L">${L=k[0]}</li>`:'';return`${f}<li><a href="${gl(n,k)}"><i>${esc(k)}</i><span>${c}</span></a></li>`}).join('')||`<li>${t('Keine Gattung gefunden.','No genus found.')}</li>`};
  draw('');$('#gf').oninput=e=>draw(e.target.value);
};
V.suche=q=>{q=q||'';
  app.innerHTML=`<div class="page w"><h1>${t('Suche','Search')}</h1><form id="find" class="f" style="max-width:640px;margin:20px 0 6px"><input id="s" type="search" value="${esc(q)}" aria-label="${t('Sorte suchen','Find a variety')}" placeholder="${t('Gattung oder Art','Genus or species')}"><button class="b g">${t('Suchen','Search')}</button></form><p id="n" aria-live="polite"></p><div id="l"></div></div>`;
  const s=$('#s');let d;const go=()=>{const r=search(s.value);$('#n').textContent=s.value.trim()?`${int(r.length)} ${t('Treffer. Ein Klick auf den Preis legt die Größe in den Warenkorb.','results. Tap a price to add that size to your basket.')}`:'';r.length?list($('#l'),r):$('#l').innerHTML=s.value.trim()?`<p>${t('Bitte Schreibweise prüfen oder ein kürzeres Wort versuchen. Der ','Check the spelling or try a shorter word. The ')}<a href="#/katalog/kakteen">${t('Katalog von A bis Z','A to Z catalogue')}</a>${t(' zeigt alle Gattungen.',' lists every genus.')}</p>`:''};
  s.oninput=()=>{clearTimeout(d);d=setTimeout(()=>{history.replaceState(null,'','#/suche/'+encodeURIComponent(s.value.trim()));go()},150)};
  $('#find').onsubmit=e=>{e.preventDefault();clearTimeout(d);go();s.blur()};go();if(!q)s.focus();
};
/* Zeile: Nummer, dann Korn (100/1000/10000) und Anzahl in beliebiger Reihenfolge */
function parse(l){const m=l.replace(/(\d)\.(\d{3})\b/g,'$1$2').match(/\d+/g);if(!m)return null;const no=+m[0];let z=0,q=1;for(const x of m.slice(1)){const k=[100,1000,10000].indexOf(+x);k>=0?z=k+1:q=+x}
  const i=by.get(no);return{no,z,q,i,err:!i?t('nicht in der Liste','not in the list'):!i.p[z]?t('in dieser Größe nicht erhältlich','not sold in this size'):!q||q>999?t('Anzahl prüfen','check quantity'):''}}
V.artikelnummern=()=>{
  app.innerHTML=`<div class="page w"><h1>${t('Mit Artikelnummern bestellen','Order by article number')}</h1><div class="cols" style="margin-top:28px"><div>${`<div class="box tint" style="margin-bottom:26px">${quick()}</div>`}
   <label for="ta"><b>${t('Ganze Liste einfügen','Paste a whole list')}</b></label><p class="hint" style="margin:2px 0 8px">${t('Eine Sorte pro Zeile: Nummer, Korn, Anzahl. Ohne Kornzahl gilt eine Portion.','One variety per line: number, seeds, quantity. With no seed count you get a packet.')}</p>
   <textarea id="ta" spellcheck="false" placeholder="70 100&#10;1902 1000 2&#10;88"></textarea></div><div><h3>${t('Erkannt','Recognised')}</h3><div id="pv" aria-live="polite"></div></div></div></div>`;
  bindQuick();const a=$('#ta');
  const draw=()=>{const r=a.value.split('\n').map(parse).filter(Boolean),ok=r.filter(x=>!x.err),sum=ok.reduce((s,x)=>s+x.i.p[x.z]*x.q,0);
    $('#pv').innerHTML=r.length?r.map(x=>`<div class="line"><span>${x.i?name(x.i):t('Nummer ','Number ')+x.no}<small>${x.err?`<span class="err">${x.no}: ${x.err}</span>`:`${x.no}, ${size(x.i,x.z)}`}</small></span><span>${x.q} ×</span><b>${x.err?'':eur(x.i.p[x.z]*x.q)}</b></div>`).join('')+`<button class="b" id="all" style="margin-top:20px" ${ok.length?'':'disabled'}>${t(`${ok.length} ${ok.length===1?'Zeile':'Zeilen'} für ${eur(sum)} in den Warenkorb`,`Add ${ok.length} ${ok.length===1?'line':'lines'}, ${eur(sum)}`)}</button>`:`<p class="hint">${t('Hier erscheinen Name und Preis zu jeder Nummer.','Name and price for each number appear here.')}</p>`;
    const b=$('#all');if(b)b.onclick=()=>{ok.forEach(x=>put(x.no,x.z,x.q));a.value=r.filter(x=>x.err).map(x=>x.no).join('\n');location.hash='#/warenkorb'}};
  a.oninput=draw;draw();
};

/* Versandkosten laut Seite "Liefer- und Versandkosten" */
const ZONE=[['de','Deutschland','Germany'],['eu','EU','EU'],['xe','Europa außerhalb der EU (Schweiz, UK …)','Europe outside the EU (Switzerland, UK …)'],['us','USA','USA'],['ww','Weltweit','Rest of the world']];
const INT=['Warenpost International, mit Sendungsverfolgung, ohne Versicherung, bis 500 g','International letter post, tracked, uninsured, up to 500 g',8.7];
const PK=['Paket bis 1 kg, versichert bis 500 €','Parcel up to 1 kg, insured up to €500'];
const SHIP={de:[['Warensendung','Standard letter post',2.99],['Einschreiben DHL, versichert bis 500 €','DHL registered, insured up to €500',4.99],['Einschreiben DHL, versichert bis 2.500 €','DHL registered, insured up to €2,500',10.99]],eu:[INT,[...PK,15.5]],xe:[INT,[...PK,22.5]],us:[INT,[...PK,30]],ww:[INT,[...PK,36.5]]};
let opt=Object.assign({z:'de',s:0,c:false},store('kk-opt'));
const total=()=>{const g=cart.reduce((a,c)=>a+by.get(c[0]).p[c[1]]*c[2],0),m=g<10?4:g<25?2.5:0,v=SHIP[opt.z][opt.s][2],c=opt.c&&opt.z!=='de'?36.2:0;return{g,m,v,c,sum:g+m+v+c}};
const sums=()=>{const x=total();return`<table><tr><td>${t('Samen','Seeds')}</td><td>${eur(x.g)}</td></tr>${x.m?`<tr><td>${t('Mindermengenzuschlag','Small order surcharge')}</td><td>${eur(x.m)}</td></tr>`:''}<tr><td>${t('Versand','Shipping')}</td><td>${eur(x.v)}</td></tr>${x.c?`<tr><td>${t('Pflanzenschutzzeugnis','Phytosanitary certificate')}</td><td>${eur(x.c)}</td></tr>`:''}<tr class="tot"><td>${t('Gesamt','Total')}</td><td>${eur(x.sum)}</td></tr></table>${x.m?`<p class="note">${x.g<10?t(`Ab 10,00 € sinkt der Zuschlag auf 2,50 €, ab 25,00 € entfällt er. Noch ${eur(25-x.g)}.`,`The surcharge drops to €2.50 from €10 and to nothing from €25. ${eur(25-x.g)} to go.`):t(`Noch ${eur(25-x.g)}, dann entfällt der Zuschlag.`,`${eur(25-x.g)} more and the surcharge is dropped.`)}</p>`:''}`};
const empty=()=>`<div class="page w"><h1>${t('Ihr Warenkorb ist leer','Your basket is empty')}</h1><p style="margin:16px 0 22px">${t('Suchen Sie eine Sorte oder geben Sie Ihre Artikelnummern ein.','Search for a variety or enter your article numbers.')}</p><a class="b" href="#/suche/">${t('Sorte suchen','Find a variety')}</a> <a class="b o" href="#/artikelnummern">${t('Artikelnummern','Article numbers')}</a></div>`;
V.warenkorb=()=>{
  if(!cart.length){app.innerHTML=empty();return}
  app.innerHTML=`<div class="page w"><h1>${t('Warenkorb','Basket')}</h1><div class="order" style="margin-top:22px"><div><div id="ln"></div>
   <p style="margin-top:22px"><button class="b o" id="cp">${t('Link zu dieser Liste kopieren','Copy a link to this list')}</button></p><p class="hint">${t('Praktisch zum Nachbestellen: Der Link füllt den Warenkorb später mit denselben Nummern.','Handy for reordering: the link refills the basket with the same numbers later.')}</p></div>
   <aside class="sum"><label for="zn"><b>${t('Lieferung nach','Deliver to')}</b></label><select id="zn" style="margin:6px 0 10px">${ZONE.map(z=>`<option value="${z[0]}">${t(z[1],z[2])}</option>`).join('')}</select><div id="sm"></div><a class="b" href="#/kasse">${t('Zur Kasse','Checkout')}</a></aside></div></div>`;
  $('#zn').value=opt.z;
  const draw=()=>{if(!cart.length)return V.warenkorb();
    $('#ln').innerHTML=cart.map(([n,z,q])=>{const i=by.get(n);return`<div class="line"><span class="d">${name(i)}<small>${n}, ${size(i,z)}, ${eur(i.p[z])}</small></span><span class="q"><button data-q="${n},${z},-1" aria-label="${t('Weniger','Fewer')}: ${esc(i.g+' '+i.n)}">−</button><span>${q}</span><button data-q="${n},${z},1" aria-label="${t('Mehr','More')}: ${esc(i.g+' '+i.n)}">+</button></span><b>${eur(i.p[z]*q)}</b></div>`}).join('');
    $('#sm').innerHTML=sums();
    for(const b of document.querySelectorAll('[data-q]'))b.onclick=()=>{const k=b.dataset.q,[n,z,d]=k.split(',').map(Number);put(n,z,d);draw();$(`[data-q="${k}"]`)?.focus()}};
  draw();
  $('#zn').onchange=e=>{opt.z=e.target.value;opt.s=0;store('kk-opt',opt);$('#sm').innerHTML=sums()};
  $('#cp').onclick=async()=>{const u=location.href.split('#')[0]+'#/liste/'+cart.map(c=>c.join('.')).join('-');try{await navigator.clipboard.writeText(u);toast(t('Link kopiert','Link copied'))}catch{prompt(t('Link kopieren','Copy link'),u)}};
};
V.liste=code=>{const l=(code||'').split('-').map(x=>x.split('.').map(Number)).filter(x=>x[2]>0&&x[2]<1000&&Number.isInteger(x[2])&&by.get(x[0])?.p[x[1]]);
  if(!l.length){app.innerHTML=empty();return}
  app.innerHTML=`<div class="page w"><h1>${t('Gespeicherte Liste','Saved list')}</h1><div style="max-width:760px;margin:20px 0">${l.map(([n,z,q])=>`<div class="line"><span>${name(by.get(n))}<small>${n}, ${size(by.get(n),z)}</small></span><span>${q} ×</span><b>${eur(by.get(n).p[z]*q)}</b></div>`).join('')}</div><button class="b" id="tk">${t('In den Warenkorb legen','Add to basket')}</button></div>`;
  $('#tk').onclick=()=>{l.forEach(x=>put(...x));location.replace('#/warenkorb')}};
V.kasse=()=>{
  if(!cart.length){app.innerHTML=empty();return}
  const inp=(id,l,x='')=>`<label class="${x.includes('full')?'full':''}" for="${id}">${l}<input id="${id}" required ${x.replace('full','')}></label>`;
  app.innerHTML=`<div class="page w"><div class="crumb"><a href="#/warenkorb">${t('Zurück zum Warenkorb','Back to basket')}</a></div><h1>${t('Kasse','Checkout')}</h1><div class="order" style="margin-top:24px"><form id="ks"><p class="note" style="background:var(--sun)">${t('Entwurf: Hier wird nichts gesendet oder gespeichert. Bitte nur Beispieldaten eingeben.','Draft: nothing is sent or saved here. Please use sample details only.')}</p>
   </form><aside class="sum"><h3 style="margin-bottom:8px">${count()} ${t('Artikel','items')}</h3><div id="sm">${sums()}</div></aside></div></div>`;
  $('#ks').insertAdjacentHTML('beforeend',`<h3 style="margin:22px 0 12px">${t('Lieferadresse','Delivery address')}</h3><div class="k">${inp('fn','Name','full autocomplete="name"')}${inp('fs',t('Straße und Hausnummer','Street and number'),'full autocomplete="street-address"')}${inp('fz',t('Postleitzahl','Postcode'),'autocomplete="postal-code"')}${inp('fo',t('Ort','Town'),'autocomplete="address-level2"')}
   <label class="full" for="zn">${t('Land','Country')}<select id="zn">${ZONE.map(z=>`<option value="${z[0]}">${t(z[1],z[2])}</option>`).join('')}</select></label>${inp('fe','E-Mail','full type="email" autocomplete="email"')}</div>
   <h3 style="margin:28px 0 4px">${t('Versandart','Shipping method')}</h3><div id="sv"></div><button class="b" style="margin-top:18px">${t('Bestellung ansehen','Review order')}</button>`);
  $('#zn').value=opt.z;
  const ship=()=>{$('#sv').innerHTML=SHIP[opt.z].map((s,k)=>`<label class="chk"><input type="radio" name="sv" value="${k}" ${k===opt.s?'checked':''}><span>${t(s[0],s[1])}<br><b>${eur(s[2])}</b></span></label>`).join('')+(opt.z!=='de'?`<label class="chk"><input type="checkbox" id="pz" ${opt.c?'checked':''}><span>${t('Pflanzenschutzzeugnis dazubestellen','Add a phytosanitary certificate')}<br><b>${eur(36.2)}</b></span></label>`:'');$('#sm').innerHTML=sums();store('kk-opt',opt)};ship();
  $('#zn').onchange=e=>{opt.z=e.target.value;opt.s=0;ship()};
  $('#sv').onchange=e=>{if(e.target.id==='pz')opt.c=e.target.checked;else opt.s=+e.target.value;$('#sm').innerHTML=sums();store('kk-opt',opt)};
  $('#ks').onsubmit=e=>{e.preventDefault();const x=total();app.innerHTML=`<div class="page w"><h1>${t('So sähe die Bestätigung aus','This is how the confirmation would look')}</h1><p style="margin:16px 0">${t('Es wurde keine Bestellung ausgelöst.','No order has been placed.')}</p><div style="max-width:760px">${cart.map(([n,z,q])=>`<div class="line"><span>${name(by.get(n))}<small>${n}, ${size(by.get(n),z)}</small></span><span>${q} ×</span><b>${eur(by.get(n).p[z]*q)}</b></div>`).join('')}<div style="margin:16px 0 24px">${sums()}</div></div><a class="b" href="#/">${t('Zur Startseite','Back to home')}</a></div>`;scrollTo(0,0)};
};
V.aussaat=()=>{app.innerHTML=`<div class="sow dark"><img src="assets/img/samen.jpg" alt=""><div><h1>${t('Aussaatanleitung','Sowing guide')}</h1><p style="margin-top:14px">${t('Kakteensamen brauchen Licht, Wärme und Feuchtigkeit. Nach den Erfahrungen von Gerhard Köhres.','Cactus seeds need light, warmth and moisture. Based on the experience of Gerhard Köhres.')}</p>${facts()}</div></div>
 <section class="w cols">${[
 [t('Substrat','Growing mix'),t('Durchlässige Mischung verwenden: Torf und Sand, fein gesiebter Bimskies oder fein gesiebte Aussaaterde mit etwa 10 % Sand. Vorher in einem Einweckglas keimfrei dämpfen.','Use a free-draining mix: peat and sand, finely sieved pumice, or finely sieved seed compost with about 10% sand. Steam it in a preserving jar first to sterilise it.')],
 [t('Aussäen','Sowing'),t('Samen aufstreuen und leicht andrücken, nicht bedecken. Zwischen den Samen das Zwei- bis Dreifache ihrer Stärke frei lassen.','Scatter the seeds and press them in lightly without covering them. Leave gaps of two to three times the seed’s thickness.')],
 [t('Licht','Light'),t('Hell, aber ohne direkte Sonne. In den ersten 4 bis 8 Wochen mit Papier abdunkeln, das bremst auch Algen.','Bright but out of direct sun. Shade with paper for the first 4 to 8 weeks, which also slows algae.')],
 [t('Wasser','Water'),t('In den ersten zwei Wochen gut feucht, aber nicht nass halten. Von unten bewässern, damit die Oberfläche nicht verkrustet.','Keep well moist but not wet for the first two weeks. Water from below so the surface does not crust over.')],
 [t('Pilze vermeiden','Avoiding fungus'),t('Über 25 °C ist günstig, nachts darf es kurz kühler werden. Den Behälter mindestens 4 Wochen verschlossen halten und täglich kontrollieren.','Above 25 °C is best, with brief cooler spells at night. Keep the container closed for at least 4 weeks and check it daily.')],
 [t('Düngen','Feeding'),t('Nach etwa 2 Wochen mit Volldünger, ungefähr 0,01 %.','After about 2 weeks, with a complete fertiliser at roughly 0.01%.')]].map(x=>`<div><h3>${x[0]}</h3><p style="margin-top:8px">${x[1]}</p></div>`).join('')}</section>
 <section class="w tint"><h2>${t('Gattungen mit eigenen Regeln','Genera with their own rules')}</h2><table style="margin-top:20px"><tbody>${[
 ['Mammillaria',t('Keimt in Schüben mit langen Pausen. M. goldii, haudeana, luethyi, theresae und saboe haben eine Keimsperre: später erneut versuchen.','Germinates in bursts with long gaps. M. goldii, haudeana, luethyi, theresae and saboe are dormant when fresh: try again later.')],
 ['Lithops, Conophytum, Echeveria',t('Bis zum Keimen nicht über 20 °C und nicht abdecken.','Keep below 20 °C until they germinate and do not cover.')],
 ['Dinteranthus',t('Braucht bis zu 3 Monate.','Takes up to 3 months.')],
 ['Pachypodium',t('25 bis 30 °C und sehr hohe Luftfeuchtigkeit.','25 to 30 °C and very high humidity.')],
 ['Euphorbia',t('Wie Kakteen, nach dem Keimen mehr Luft und Licht.','As for cacti, with more air and light once germinated.')],
 ['Tillandsia',t('Auf Kunststoffgewebe legen, mindestens zweimal täglich mit weichem Wasser besprühen.','Lay on plastic mesh and mist with soft water at least twice a day.')]].map(([a,b])=>`<tr><th style="width:34%"><i>${a}</i></th><td style="text-align:left;white-space:normal">${b}</td></tr>`).join('')}</tbody></table><p style="margin-top:22px"><a href="https://www.kaktus-koehres.de/Downloads/Aussaatanleitung.pdf">${t('Vollständige Anleitung als PDF','Full guide as a PDF, in German')}</a></p></section>`};
V.versand=()=>{app.innerHTML=`<div class="page w"><h1>${t('Lieferung und Versand','Delivery and shipping')}</h1><p style="margin:16px 0 30px">${t('Die Lieferzeit beträgt je nach Bestelleingang 8 Tage bis 4 Wochen. Der Versand erfolgt in druckfesten Kartons, die Verpackung wird nicht berechnet.','Delivery takes 8 days to 4 weeks depending on order volume. Orders ship in sturdy boxes and packaging is free.')}</p><div class="cols">
 <div><h3>${t('Deutschland','Germany')}</h3><table>${SHIP.de.map(s=>`<tr><td>${t(s[0],s[1])}</td><td>${eur(s[2])}</td></tr>`).join('')}</table></div>
 <div><h3>${t('International','International')}</h3><table><tr><td>${t(INT[0],INT[1])}</td><td>${eur(INT[2])}</td></tr>${ZONE.slice(1).map(z=>`<tr><td>${t(z[1],z[2])}: ${t(...PK)}</td><td>${eur(SHIP[z[0]][1][2])}</td></tr>`).join('')}<tr><td>${t('Jedes weitere kg','Each additional kg')}</td><td>+ ${eur(8.1)}</td></tr><tr><td>${t('Versicherung bis 2.500 €','Insurance up to €2,500')}</td><td>+ ${eur(8)}</td></tr><tr><td>${t('Pflanzenschutzzeugnis','Phytosanitary certificate')}</td><td>${eur(36.2)}</td></tr></table></div>
 <div><h3>${t('Kleine Bestellungen','Small orders')}</h3><table><tr><td>${t('Unter 10,00 €','Under €10')}</td><td>+ ${eur(4)}</td></tr><tr><td>${t('10,00 € bis unter 25,00 €','€10 to under €25')}</td><td>+ ${eur(2.5)}</td></tr><tr><td>${t('Ab 25,00 €','From €25')}</td><td>${t('kein Zuschlag','no surcharge')}</td></tr></table></div></div></div>`};

/* Rahmen und Navigation */
function frame(){
  document.documentElement.lang=lang;
  $('#draft').textContent=t('Unverbindlicher Entwurf, nicht der echte Shop. Bestellungen werden nicht ausgeführt. Preise: Liste vom 03.11.2026.','Design draft, not the real shop. Orders are not processed. Prices from the list of 3 November 2026.');
  $('#top').innerHTML=`<a class="brand" href="#/">Köhres-Kakteen</a><nav id="nav" aria-label="${t('Hauptmenü','Main menu')}">${[['katalog/kakteen',t('Katalog','Catalogue')],['suche/',t('Suche','Search')],['artikelnummern',t('Artikelnummern','Article numbers')],['aussaat',t('Aussaat','Sowing')],['versand',t('Versand','Shipping')]].map(x=>`<a href="#/${x[0]}" data-v="${x[0].split('/')[0]}">${x[1]}</a>`).join('')}</nav>
   <button class="lang" id="lg" aria-label="${t('Switch to English','Auf Deutsch umschalten')}">${t('EN','DE')}</button><a class="bag" id="bag" href="#/warenkorb"></a><button class="lang menu" id="mn" aria-expanded="false" aria-controls="nav">${t('Menü','Menu')}</button>`;
  $('#foot').innerHTML=`<p><b>Köhres-Kakteen</b><br>Bettina Köhres<br>Wingertstr. 33<br>64390 Erzhausen</p><div><a href="tel:+4961507241">06150 / 7241</a><a href="mailto:koehres@t-online.de">koehres@t-online.de</a><a href="https://www.instagram.com/koehreskakteen/">Instagram</a></div><div><a href="${OLD}Impressum-_-4.html">Impressum</a><a href="${OLD}Datenschutz-_-12.html">${t('Datenschutz','Privacy')}</a><a href="${OLD}Widerrufsrecht-_-9.html">${t('Widerrufsrecht','Right of withdrawal')}</a><a href="${OLD}Unsere-AGBs-_-3.html">${t('AGB','Terms')}</a></div>`;
  bag();$('#lg').onclick=()=>{lang=t('en','de');store('kk-lang',lang);frame();route()};
  $('#mn').onclick=e=>e.target.setAttribute('aria-expanded',$('#nav').classList.toggle('open'));
}
function route(){
  let p;try{p=location.hash.replace(/^#\/?/,'').split('/').map(decodeURIComponent)}catch{p=['']}
  const v=p[0]&&Object.hasOwn(V,p[0])?p[0]:'home';V[v](p[1],p[2]);$('#nav').classList.remove('open');$('#mn').setAttribute('aria-expanded',false);
  for(const a of document.querySelectorAll('#nav a'))a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;const[n,z]=b.dataset.add.split(',').map(Number),i=by.get(n);put(n,z,1);added(i,z,1);const r=b.parentNode;r.innerHTML=chips(i);$(`[data-add="${n},${z}"]`,r).focus()});
addEventListener('hashchange',()=>{$('#toast').hidden=true;route();scrollTo(0,0)});
cart=cart.filter(c=>Array.isArray(c)&&c[2]>0&&by.get(c[0])?.p[c[1]]);if(!SHIP[opt.z]?.[opt.s])opt={z:'de',s:0,c:false};
frame();route();
}
