import fs from 'node:fs/promises';
await fs.mkdir('assets',{recursive:true});
await fs.mkdir('p',{recursive:true});
const cat=JSON.parse(await fs.readFile('data/catalog.json','utf8'));
const _all=cat.products.flatMap(p=>Object.values(p.offers).flat().map(o=>Date.parse(o.readAt||cat.builtAt))).filter(n=>!isNaN(n));
const readAt=new Date(_all.length?Math.max(..._all):Date.parse(cat.builtAt));
const fmt=d=>new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(d);
const STORES={noon:{ar:'نون',cls:'noon'},jumia:{ar:'جوميا',cls:'jumia'},amazon:{ar:'أمازون مصر',cls:'amazon'}};
const AR_BRAND={Apple:'آيفون',Samsung:'سامسونج',Redmi:'ريدمي',POCO:'بوكو',OPPO:'أوبو',realme:'ريلمي',Infinix:'إنفينكس',HONOR:'هونر',TECNO:'تكنو',Xiaomi:'شاومي','أخرى':'أخرى'};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const products=cat.products.map(p=>{
  const offers=[];
  for(const [store,list] of Object.entries(p.offers)){
    for(const o of list){ if(!(o.price>2000 && o.price<5e6)) continue; offers.push({...o,store,storeAr:STORES[store]?.ar||store}); }
  }
  const gone=offers.filter(o=>o.inStock===false);
  const live=offers.filter(o=>o.inStock!==false);
  offers.length=0; offers.push(...live);
  const byVersion={};
  for(const o of offers){ (byVersion[o.versionLabel] ||= []).push(o); }
  for(const k of Object.keys(byVersion)) byVersion[k].sort((a,b)=>a.price-b.price);
  const cheapest=offers.slice().sort((a,b)=>a.price-b.price)[0];
  const stores=[...new Set(offers.map(o=>o.store))];
  return {...p,gone,id:slug(`${p.brand}-${p.model}-${p.storage}`),offers,byVersion,cheapest,stores,
    nameAr:`${AR_BRAND[p.brand]||p.brand} ${(p.brand==='Apple'?p.model.replace(/^iphone\s*/i,''):p.model).replace(/\b\w/g,c=>c.toUpperCase())} · ${p.storage} جيجا`.replace(/\s+/g,' '),
    brandAr:AR_BRAND[p.brand]||p.brand};
}).filter(p=>p.offers.length).sort((a,b)=>b.stores.length-a.stores.length || a.cheapest.price-b.cheapest.price);

const brands=[...new Set(products.map(p=>p.brandAr))];
const stores=[...new Set(products.flatMap(p=>p.stores))];
const css=`*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
:root{--ink:#0B1220;--paper:#F5F6F8;--card:#fff;--brand:#0E7C66;--brand2:#12B886;--accent:#F59E0B;--muted:#5B6577;--line:#E4E7EC;--r:16px}
body{margin:0;background:var(--paper);color:var(--ink);font-family:"Tajawal","Segoe UI",system-ui,-apple-system,sans-serif;line-height:1.6}
a{color:inherit;text-decoration:none}
.wrap{max-width:1180px;margin:0 auto;padding:0 18px}
header.site{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.92);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.nav{display:flex;align-items:center;gap:14px;height:64px}
.logo{display:flex;align-items:center;gap:9px;font-weight:800;font-size:20px;letter-spacing:-.2px}
.logo .mark{width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,var(--brand),var(--brand2));display:grid;place-items:center;color:#fff;font-weight:900;font-size:15px}
.nav .sp{flex:1}
.pill{font-size:12.5px;color:var(--muted);background:#fff;border:1px solid var(--line);padding:6px 11px;border-radius:999px;white-space:nowrap}
.pill b{color:var(--ink)}
.hero{background:radial-gradient(1100px 380px at 80% -10%,#D8F3EA 0,transparent 60%),linear-gradient(180deg,#fff,var(--paper));border-bottom:1px solid var(--line);padding:34px 0 26px}
h1{font-size:clamp(24px,4vw,38px);line-height:1.25;margin:0 0 8px;letter-spacing:-.5px}
.lede{color:var(--muted);font-size:16px;margin:0 0 18px;max-width:640px}
.search{position:relative;max-width:720px}
.search input{width:100%;padding:16px 52px 16px 18px;border-radius:14px;border:1.5px solid var(--line);background:#fff;font:inherit;font-size:16.5px;box-shadow:0 6px 24px rgba(11,18,32,.06)}
.search input:focus{outline:none;border-color:var(--brand2);box-shadow:0 0 0 4px rgba(18,184,134,.14)}
.search .ic{position:absolute;inset-inline-start:16px;top:50%;transform:translateY(-50%);color:var(--muted);font-size:18px}
.sugg{position:absolute;z-index:30;inset-inline:0;top:calc(100% + 8px);background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 50px rgba(11,18,32,.14);overflow:hidden;display:none}
.sugg.on{display:block}
.sugg a{display:flex;justify-content:space-between;gap:10px;padding:11px 15px;border-bottom:1px solid #F1F3F6;font-size:14.5px}
.sugg a:last-child{border:0}.sugg a:hover{background:#F8FAFB}
.sugg .p{color:var(--brand);font-weight:800;white-space:nowrap}
.sugg .none{padding:14px 15px;color:var(--muted);font-size:14px}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.chip{border:1px solid var(--line);background:#fff;border-radius:999px;padding:7px 13px;font-size:13.5px;color:#243043;cursor:pointer}
.chip[aria-pressed="true"]{background:var(--ink);color:#fff;border-color:var(--ink)}
section.body{padding:26px 0 60px}
.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:18px}
.bar .lbl{font-size:13px;color:var(--muted);margin-inline-end:2px}
select{font:inherit;font-size:14px;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:#fff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;display:flex;flex-direction:column;transition:.18s}
.card:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(11,18,32,.10)}
.thumb{aspect-ratio:1/1;background:#fff;display:grid;place-items:center;border-bottom:1px solid #F1F3F6}
.thumb img{width:82%;height:82%;object-fit:contain;mix-blend-mode:multiply}
.card .in{padding:13px 14px 15px;display:flex;flex-direction:column;gap:8px;flex:1}
.name{font-size:15px;font-weight:700;line-height:1.45;min-height:44px}
.tags{display:flex;gap:6px;flex-wrap:wrap}
.tag{font-size:11.5px;padding:3px 8px;border-radius:999px;background:#EEF2F6;color:#39465A}
.tag.v{background:#FFF6E5;color:#8A5A00}
.price{display:flex;align-items:baseline;gap:7px;margin-top:auto}
.price b{font-size:20px;letter-spacing:-.3px}
.price span{font-size:12.5px;color:var(--muted)}
.diff{font-size:12.5px;color:var(--brand);font-weight:700}
.stores{display:flex;gap:5px;align-items:center;font-size:11.5px;color:var(--muted)}
.sbadge{font-size:11px;font-weight:700;padding:2px 7px;border-radius:6px;border:1px solid var(--line);background:#fff}
.s-noon{background:#FFE94A;color:#111;border-color:#E9D63F}
.s-jumia{background:#F68B1E;color:#fff;border-color:#E07F19}
.s-amazon{background:#232F3E;color:#fff;border-color:#232F3E}
.empty{background:#fff;border:1px dashed #CBD5E1;border-radius:var(--r);padding:34px;text-align:center}
.empty h3{margin:0 0 6px;font-size:18px}
.empty p{color:var(--muted);margin:0 auto;max-width:520px}
.btn{display:inline-block;margin-top:14px;background:var(--ink);color:#fff;padding:11px 18px;border-radius:11px;font-weight:700;font-size:14px}
footer.site{border-top:1px solid var(--line);background:#fff;padding:22px 0;color:var(--muted);font-size:13px}
footer .row{display:flex;gap:16px;flex-wrap:wrap;justify-content:space-between}
/* product page */
.pdp{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:26px;align-items:start}
@media(max-width:820px){.pdp{grid-template-columns:1fr}}
.pdp .heroimg{background:#fff;border:1px solid var(--line);border-radius:var(--r);padding:18px;display:grid;place-items:center}
.pdp .heroimg img{width:100%;max-height:380px;object-fit:contain;mix-blend-mode:multiply}
.crumbs{font-size:13px;color:var(--muted);margin-bottom:14px}
.crumbs a{color:var(--brand)}
h2.pt{font-size:clamp(20px,3vw,28px);margin:0 0 6px;letter-spacing:-.3px}
.offers{display:flex;flex-direction:column;gap:10px;margin-top:14px}
.verhead{display:flex;align-items:center;gap:8px;margin:18px 0 2px;font-size:13.5px;color:var(--muted)}
.more{margin-top:12px}.more summary{cursor:pointer;font-size:13.5px;font-weight:700;color:var(--brand);padding:10px 0}.more .offers{margin-top:8px}.offer.small{padding:9px 12px;opacity:.92}.offer.small .pr{font-size:15.5px}.offer .vtag{font-size:11.5px;color:#8A5A00;background:#FFF6E5;display:inline-block;padding:1px 7px;border-radius:6px;margin-top:3px}
.verhead b{color:var(--ink);font-size:14.5px}
.offer{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:13px 15px}
.offer.best{border-color:#BFE9D9;background:linear-gradient(180deg,#F4FCF9,#fff)}
.offer .st{font-weight:800;font-size:13.5px;padding:6px 10px;border-radius:9px;min-width:92px;text-align:center}
.offer .mid{flex:1;min-width:0}
.offer .ttl{font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.offer .pr{font-size:19px;font-weight:800;letter-spacing:-.3px}
.offer .pr small{font-size:12px;color:var(--muted);font-weight:600}
.offer .gap{font-size:12.5px;color:#B45309;background:#FFF6E5;padding:4px 8px;border-radius:8px;white-space:nowrap}
.offer .go{background:var(--ink);color:#fff;padding:9px 14px;border-radius:10px;font-size:13.5px;font-weight:700;white-space:nowrap}
.best-badge{font-size:11.5px;font-weight:800;color:#0B7A5B;background:#DFF7EE;border:1px solid #BFE9D9;padding:2px 8px;border-radius:999px}
.note{background:#FFFBF0;border:1px solid #FDE7B0;color:#7A5200;border-radius:12px;padding:12px 14px;font-size:13.5px;margin-top:16px}
.meta{font-size:12.5px;color:var(--muted);margin-top:10px}
`;
const storeBadge=s=>`<span class="sbadge s-${s}">${STORES[s]?.ar||s}</span>`;
const cardHtml=(p,base='')=>`<a class="card" href="${base}p/${p.id}.html">
  <div class="thumb"><img src="${p.cheapest.image||''}" alt="${p.nameAr}" loading="lazy"></div>
  <div class="in">
    <div class="name">${p.nameAr}</div>
    <div class="tags"><span class="tag v">${p.cheapest.versionLabel}</span>${p.stores.length>1?`<span class="tag">${p.stores.length} متاجر</span>`:'<span class="tag">متجر واحد</span>'}</div>
    <div class="price"><b>${p.cheapest.price.toLocaleString('ar-EG')}</b><span>جنيه · ${STORES[p.cheapest.store]?.ar||p.cheapest.store}</span></div>
    <div class="stores">${p.stores.map(storeBadge).join('')}</div>
  </div></a>`;
const head=(title,desc,extra='',base='')=>`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${base}assets/site.css"><script src="${base}assets/config.js"></script>${extra}</head><body>`;
const nav=(base='')=>`<header class="site"><div class="wrap nav"><a class="logo" href="${base}index.html"><span class="mark">ق</span>قارنلي</a>
<span class="sp"></span><span class="pill">آخر تحديث: <b>${fmt(readAt)}</b></span></div>
${(Date.now()-readAt.getTime()>24*36e5)?`<div style="background:#FEF3C7;border-top:1px solid #FDE68A;color:#7C2D12;font-size:13px"><div class="wrap" style="padding:8px 18px">التحديث التلقائي للأسعار متوقف مؤقتًا — أحدث سعر مقروء بتاريخ <b>${fmt(readAt)}</b>. كل سعر معروض بتاريخ قراءته، وأي سعر أقدم من ٣ أيام معلَّم «سعر قديم».</div></div>`:''}</header>`;

// index
const idx=head('قارنلي — أسعار الموبايلات من نون وجوميا وأمازون مصر','مقارنة أسعار الموبايلات في مصر من ثلاثة متاجر، بأسعار حقيقية وتاريخ قراءة لكل سعر. نسخة الشرق الأوسط والدولية مفصولة عن بعضها.')
+nav()+`<div class="hero"><div class="wrap"><h1>قارن سعر الموبايل قبل ما تشتري</h1>
<p class="lede">أسعار من ${stores.map(s=>STORES[s].ar).join(' و')}، كل سعر مكتوب جنبه المتجر وتاريخ قراءته. النسخ المختلفة (شرق أوسط / دولية) متقارنةش مع بعضها.</p>
<div class="search"><span class="ic">⌕</span><input id="q" type="search" placeholder="اكتب اسم الموبايل… مثل: آيفون 15، ريدمي نوت 13" autocomplete="off" aria-label="بحث"><div class="sugg" id="sugg"></div></div>
<div class="chips" id="chips">${brands.map(b=>`<button class="chip" data-brand="${b}" aria-pressed="false">${b}</button>`).join('')}</div>
</div></div>
<section class="body"><div class="wrap">
<div class="bar"><span class="lbl">ترتيب:</span>
<select id="sort"><option value="stores">الأكثر متاجر</option><option value="price">الأرخص</option><option value="name">الاسم</option></select>
<span class="lbl">النسخة:</span><select id="ver"><option value="">الكل</option>${[...new Set(products.map(p=>p.cheapest.versionLabel))].map(v=>`<option>${v}</option>`).join('')}</select>
<span class="lbl">الذاكرة:</span><select id="stor"><option value="">الكل</option>${[...new Set(products.map(p=>p.storage))].sort((a,b)=>a-b).map(s=>`<option>${s}</option>`).join('')}</select>
</div>
<div class="grid" id="grid">${products.map(p=>cardHtml(p)).join('')}</div>
<div class="empty" id="none" style="display:none"><h3>مش عندنا المنتج ده</h3>
<p>مفيش نتايج مطابقة في الكتالوج الحالي (${products.length} موديل). اضغط الزرار وهنبعت الطلب لطابور البحث، والدورة الجاية تقراه من المتاجر وتنشر النتيجة بوقتها.</p>
<div style="margin-top:14px"><button class="btn" id="liveBtn" type="button" style="border:0;cursor:pointer">ابحث الآن في المتاجر</button>
<a class="btn" id="reqBtn" style="background:#fff;color:var(--ink);border:1px solid var(--line)" href="mailto:titotarek909050@gmail.com?subject=%5Bqarenly%5D%20%D8%B7%D9%84%D8%A8%20%D8%A8%D8%AD%D8%AB&body=%D8%A7%D9%83%D8%AA%D8%A8%20%D8%A7%D8%B3%D9%85%20%D8%A7%D9%84%D9%85%D9%86%D8%AA%D8%AC%20%D9%87%D9%86%D8%A7">أو اطلب بحث في الدورة الجاية</a></div>
<div id="liveOut" style="margin-top:16px"></div></div>
<p class="meta">عدد الموديلات: ${products.length} · المتاجر: ${stores.map(s=>STORES[s].ar).join(' · ')} · آخر قراءة للأسعار: ${fmt(readAt)}</p>
</div></section>
<footer class="site"><div class="wrap row"><span>قارنلي — مقارنة أسعار، مش متجر. الشراء بيتم على موقع المتجر.</span><span>الأسعار بالجنيه المصري كما تظهر على المتجر وقت القراءة.</span></div></footer>
<script>
const DATA=${JSON.stringify(products.map(p=>({id:p.id,n:p.nameAr,b:p.brandAr,s:p.storage,v:p.cheapest.versionLabel,p:p.cheapest.price,st:p.cheapest.store,im:p.cheapest.image,c:p.stores.length}))).replace(/</g,'\\u003c')};
const norm=s=>(s||'').toString().toLowerCase()
 .replace(/[\\u064B-\\u0652\\u0670\\u0640]/g,'')
 .replace(/[\\u0623\\u0625\\u0622\\u0671]/g,'\\u0627').replace(/\\u0649/g,'\\u064A').replace(/\\u0629/g,'\\u0647')
 .replace(/\\u0624/g,'\\u0648').replace(/\\u0626/g,'\\u064A')
 .replace(/[\\u0660-\\u0669]/g,d=>String.fromCharCode(d.charCodeAt(0)-1584))
 .replace(/[\\u06F0-\\u06F9]/g,d=>String.fromCharCode(d.charCodeAt(0)-1728))
 .replace(/\\bال/g,'').replace(/[^\\w\\u0600-\\u06FF]+/g,' ').trim();
const EN2AR={'iphone':'ايفون','apple':'ايفون','samsung':'سامسونج','galaxy':'جالكسي','redmi':'ريدمي','note':'نوت','poco':'بوكو','oppo':'اوبو','reno':'رينو','realme':'ريلمي','infinix':'انفينكس','honor':'هونر','tecno':'تكنو','spark':'سبارك','hot':'هوت'};
DATA.forEach(d=>{d.hay=norm(d.n+' '+(EN2AR[d.n.split(' ')[0].toLowerCase()]||''))});
const $=s=>document.querySelector(s), grid=$('#grid'), sugg=$('#sugg'), none=$('#none');
let brand=null;
function render(){
  const q=norm($('#q').value), sort=$('#sort').value, ver=$('#ver').value, stor=$('#stor').value;
  let list=DATA.filter(d=>(!brand||d.b===brand)&&(!ver||d.v===ver)&&(!stor||String(d.s)===stor)&&(!q||d.hay.includes(q)));
  list.sort((a,b)=>sort==='price'?a.p-b.p:sort==='name'?a.n.localeCompare(b.n,'ar'):b.c-a.c||a.p-b.p);
  grid.innerHTML=list.map(d=>\`<a class="card" href="p/\${d.id}.html"><div class="thumb"><img src="\${d.im||''}" alt="\${d.n}" loading="lazy"></div>
  <div class="in"><div class="name">\${d.n}</div><div class="tags"><span class="tag v">\${d.v}</span>\${d.c>1?\`<span class="tag">\${d.c} متاجر</span>\`:''}</div>
  <div class="price"><b>\${d.p.toLocaleString('ar-EG')}</b><span>جنيه</span></div><div class="diff">\${d.st}</div></div></a>\`).join('');
  none.style.display=list.length?'none':'block';
}
function suggest(){
  const q=norm($('#q').value); if(!q){sugg.classList.remove('on');return;}
  const hits=DATA.filter(d=>d.hay.includes(q)).slice(0,6);
  sugg.innerHTML=hits.length?hits.map(d=>\`<a href="p/\${d.id}.html"><span>\${d.n}</span><span class="p">\${d.p.toLocaleString('ar-EG')} جنيه</span></a>\`).join('')
   :\`<div class="none">مش عندنا «\${$('#q').value}» في الكتالوج. مبنعرضش سعر مش مقروء من مصدره.</div>\`;
  sugg.classList.add('on');
}
$('#q').addEventListener('input',()=>{render();suggest();});
$('#q').addEventListener('blur',()=>setTimeout(()=>sugg.classList.remove('on'),180));
$('#q').addEventListener('focus',suggest);
['#sort','#ver','#stor'].forEach(s=>$(s).addEventListener('change',render));
document.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{
  const b=c.dataset.brand; brand=(brand===b)?null:b;
  document.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.brand===brand)));
  render();
}));
render();
const liveBtn=document.getElementById('liveBtn'), liveOut=document.getElementById('liveOut');
const API=(window.QARENLY_API||'').trim();
if(!API){ liveBtn.style.display='none'; }
liveBtn.addEventListener('click',async()=>{
  const q=document.getElementById('q').value.trim(); if(!q) return;
  liveBtn.disabled=true; liveBtn.textContent='بنقرأ من المتاجر…';
  const t0=Date.now();
  try{
    const r=await fetch(API+'/?q='+encodeURIComponent(q),{headers:{'accept':'application/json'}});
    if(!r.ok) throw new Error('http '+r.status);
    const j=await r.json();
    const ms=j.ms||(Date.now()-t0);
    if(!j.groups||!j.groups.length){
      liveOut.innerHTML='<div class="empty"><h3>ملقيناش المنتج ده في المتاجر التلاتة</h3><p>بحثنا دلوقتي وملقيناش موبايل مطابق لاسم «'+q+'». مش بنعرض سعر مش مقروء.</p></div>';
    } else {
      liveOut.innerHTML='<p class="meta">قرأناه الآن من المتاجر · '+ms.toLocaleString('ar-EG')+' مللي ثانية · '+new Date(j.readAt).toLocaleTimeString('ar-EG')+'</p>'+
        j.groups.map(g=>'<div class="verhead">النسخة: <b>'+g.version+'</b> <span class="tag">'+g.results.length+' متجر</span></div><div class="offers">'+
          g.results.map((o,i)=>'<div class="offer '+(i===0&&g.results.length>1?'best':'')+'"><span class="st s-'+o.store+'">'+o.storeLabel+'</span>'+
            '<div class="mid"><div class="pr">'+o.price.toLocaleString('ar-EG')+' <small>جنيه</small></div><div class="ttl">'+o.title+'</div></div>'+
            '<a class="go" href="'+o.url+'" target="_blank" rel="noopener nofollow">اذهب للمتجر</a></div>').join('')+'</div>').join('');
    }
  }catch(e){
    liveOut.innerHTML='<div class="note">البحث اللحظي مش متاح دلوقتي، استخدم زرار «اطلب بحث في الدورة الجاية» وهنقراه وننشره.</div>';
  }finally{ liveBtn.disabled=false; liveBtn.textContent='ابحث الآن في المتاجر'; }
});
</script></body></html>`;
await fs.writeFile('index.html',idx);
await fs.writeFile('assets/site.css',css);

// product pages
await fs.mkdir('p',{recursive:true});
for(const p of products){
  const all=p.offers.slice().sort((a,b)=>a.price-b.price);
  const best=all[0];
  const vers=[...new Set(all.map(o=>o.versionLabel))];
  // one section per version class: never rank an international unit against a Middle East one
  const sections=vers.map(v=>{
    const list=all.filter(o=>o.versionLabel===v);
    const perStore={};
    for(const o of list) if(!perStore[o.store]) perStore[o.store]=o;
    const rows=Object.values(perStore).sort((a,b)=>a.price-b.price);
    return {v,list,rows,min:rows[0].price,nStores:rows.length};
  }).sort((a,b)=>a.min-b.min);
  const row=(o,isBest,small,refPrice)=>{
    const gap=o.price-refPrice;
    return `<div class="offer ${isBest?'best':''} ${small?'small':''}">
      <span class="st s-${o.store}">${STORES[o.store]?.ar||o.store}</span>
      <div class="mid"><div class="pr">${o.price.toLocaleString('ar-EG')} <small>جنيه</small> ${isBest?'<span class="best-badge">أفضل عرض</span>':''}${(Date.now()-Date.parse(o.readAt)>3*864e5)?'<span class="tag" style="background:#FEF2F2;color:#B91C1C">سعر قديم</span>':''}</div>
      <div class="ttl">${o.title}</div><div class="vtag">آخر قراءة: ${fmt(new Date(o.readAt))}</div></div>
      ${gap>0?`<span class="gap">+${gap.toLocaleString('ar-EG')} جنيه</span>`:''}
      <a class="go" href="${o.url}" target="_blank" rel="noopener nofollow sponsored">اذهب للمتجر</a>
    </div>`;};
  const sectionsHtml=sections.map(sec=>{
    const picked=new Set(sec.rows.map(o=>o.url));
    const rest=sec.list.filter(o=>!picked.has(o.url));
    return `<div class="verhead">النسخة: <b>${sec.v}</b> <span class="tag">${sec.rows.length} ${sec.rows.length>1?'متاجر':'متجر'}</span>${sec.nStores<2?'<span class="tag">مفيش بديل مقارن في النسخة دي</span>':''}</div>
    <div class="offers">${sec.rows.map((o,i)=>row(o,i===0&&sec.nStores>1,false,sec.min)).join('')}</div>
    ${rest.length?`<details class="more"><summary>باقي عروض النسخة دي (${rest.length})</summary><div class="offers">${rest.slice(0,40).map(o=>row(o,false,true,sec.min)).join('')}</div></details>`:''}`;
  }).join('');
  const page=head(`${p.nameAr} — مقارنة أسعار | قارنلي`,`سعر ${p.nameAr} في نون وجوميا وأمازون مصر، مع تاريخ قراءة كل سعر وفرق السعر بين المتاجر.`,'','../')
   +nav('../')+`<section class="body"><div class="wrap">
   <div class="crumbs"><a href="../index.html">الرئيسية</a> / ${p.brandAr} / ${p.nameAr}</div>
   <div class="pdp">
     <div class="heroimg"><img src="${best.image||''}" alt="${p.nameAr}"></div>
     <div>
       <h2 class="pt">${p.nameAr}</h2>
       <div class="tags"><span class="tag">${p.storage} جيجا</span><span class="tag">${p.stores.length} ${p.stores.length>1?'متاجر':'متجر واحد'}</span>${vers.length>1?`<span class="tag v">${vers.length} نسخ مختلفة</span>`:`<span class="tag v">${vers[0]}</span>`}</div>
       <div class="price" style="margin-top:12px"><b>${best.price.toLocaleString('ar-EG')}</b><span>جنيه — أرخص سعر (${STORES[best.store]?.ar||best.store} · ${best.versionLabel})</span></div>
       <div class="meta">آخر قراءة للسعر: ${fmt(new Date(best.readAt))}</div>
       ${sectionsHtml}
       <div class="note">كل نسخة ليها مقارنتها لوحدها: بنقارن أرخص عرض لكل متجر جوّه نفس النسخة، ومش بنحط نسخة دولية قصاد نسخة شرق أوسط في نفس الترتيب.${p.stores.length<2?' والموديل ده متاح في متجر واحد دلوقتي، فمفيش مقارنة حقيقية فيه.':''}</div>
       ${p.gone&&p.gone.length?`<div class="note">مش لاقيينه دلوقتي على: ${[...new Set(p.gone.map(o=>STORES[o.store]?.ar||o.store))].join('، ')} — الإعلان اتشال أو خلص من المتجر، فمش بنعرض سعره القديم.</div>`:''}
       <div class="meta">الأسعار مأخوذة من صفحات المنتج على المتاجر وقت القراءة، وممكن تتغير في أي وقت. الشراء بيتم على موقع المتجر.</div>
     </div>
   </div></div></section>
   <footer class="site"><div class="wrap row"><span>قارنلي — مقارنة أسعار، مش متجر.</span><span>آخر تحديث للكتالوج: ${fmt(readAt)}</span></div></footer></body></html>`;
  await fs.writeFile(`p/${p.id}.html`,page);
}
// sitemap + robots
// loc must be a fully qualified URL: this project site is served from /qarenly/, so a
// relative "/p/x.html" pointed at the nxeg.github.io root and every one of the 43 locs was
// outside this sitemap's own path (24 Dec 2026).
const SITE = 'https://nxeg.github.io/qarenly';
await fs.writeFile('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}/</loc></url>${products.map(p=>`<url><loc>${SITE}/p/${p.id}.html</loc></url>`).join('')}</urlset>`);
await fs.writeFile('robots.txt','User-agent: *\nAllow: /\n');
console.log('pages',products.length+1,'stores',stores.join(','),'built',fmt(readAt));
console.log(products.slice(0,8).map(p=>p.nameAr+' | '+p.cheapest.price).join('\n'));
