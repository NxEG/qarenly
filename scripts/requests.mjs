import fs from 'node:fs/promises';
const KEY=process.env.APISH_KEY;
const B={noon:'https://api.api.sh/noon/v1/search',jumia:'https://api.api.sh/jumia/v1/search',amazon:'https://api.api.sh/amazon/v1/search'};
const ACC=/(case|cover|protector|tempered|\bglass\b|cable|charger|earbud|headphone|\bwatch\b|strap|holder|\bskin\b|pouch|adapter|power ?bank|battery|stylus|keyboard|mount|\blens\b|\bfilm\b|wallet|\bshell\b|usb|flash drive|memory card|compatible|fits|for iphone|for samsung)/i;
const START=/^(apple\s+)?iphone\b|^(samsung\s+)?galaxy\b|^samsung\b|^(xiaomi\s+)?(redmi|poco)\b|^redmi\b|^poco\b|^oppo\b|^realme\b|^infinix\b|^honor\b|^tecno\b|^vivo\b|^huawei\b/i;
const slug=s=>s.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
const fmt=d=>new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(d);
const STORES={noon:'نون',jumia:'جوميا',amazon:'أمازون مصر'};
let db={requests:[]};
try{ db=JSON.parse(await fs.readFile('data/requests.json','utf8')); }catch{ }
const pending=db.requests.filter(r=>r.status==='pending').slice(0,4);
let credits=0;
for(const r of pending){
  const started=new Date();
  const found=[];
  for(const [store,base] of Object.entries(B)){
    const url=`${base}?q=${encodeURIComponent(r.query)}&country=eg&limit=20`+(store==='amazon'?'&domain=amazon.eg':'');
    try{
      const res=await fetch(url,{headers:{'x-api-key':KEY}}); credits++;
      if(res.status===402){ console.error('no credits: leaving request pending'); r.status='pending'; r.lastError='no_credits'; continue; }
      const j=await res.json();
      for(const p of (j.products||[])){
        const title=(p.name||p.title||'').trim(); const low=title.toLowerCase();
        if(!title||ACC.test(low)||!START.test(low)) continue;
        const price=typeof p.price==='number'?p.price:parseFloat(String(p.price||'').replace(/[^0-9.]/g,''));
        if(!(price>3000)) continue;
        found.push({store,title,price,url:p.url||p.link,image:p.image,readAt:new Date().toISOString()});
      }
    }catch(e){ console.error('fail',store,r.query,e.message); }
    await new Promise(x=>setTimeout(x,300));
  }
  // cheapest per store
  const per={};
  for(const f of found) if(!per[f.store]||f.price<per[f.store].price) per[f.store]=f;
  const rows=Object.values(per).sort((a,b)=>a.price-b.price);
  const id='live-'+slug(r.query);
  const html=`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${r.query} — نتيجة بحث لحظي | قارنلي</title><link rel="stylesheet" href="../assets/site.css"></head><body>
<header class="site"><div class="wrap nav"><a class="logo" href="../index.html"><span class="mark">ق</span>قارنلي</a><span class="sp"></span><span class="pill">بحث لحظي: <b>${fmt(started)}</b></span></div></header>
<section class="body"><div class="wrap"><div class="crumbs"><a href="../index.html">الرئيسية</a> / بحث لحظي</div>
<h2 class="pt">نتيجة البحث عن: ${r.query}</h2>
<p class="meta">مطلوب في ${fmt(new Date(r.requestedAt))} · اتقرأ في ${fmt(new Date())} · المصدر: صفحات المتاجر عبر مزود القراءة</p>
<div class="offers">${rows.length?rows.map((o,i)=>`<div class="offer ${i===0?'best':''}"><span class="st s-${o.store}">${STORES[o.store]||o.store}</span>
<div class="mid"><div class="pr">${o.price.toLocaleString('ar-EG')} <small>جنيه</small> ${i===0&&rows.length>1?'<span class="best-badge">أرخص</span>':''}</div>
<div class="ttl">${o.title}</div></div><a class="go" href="${o.url}" target="_blank" rel="noopener nofollow sponsored">اذهب للمتجر</a></div>`).join(''):'<div class="empty"><h3>مفيش نتيجة مطابقة</h3><p>بحثنا في المتاجر التلاتة وملقيناش موبايل مطابق للاسم ده.</p></div>'}</div>
<div class="note">النتيجة دي اتقرأت لحظة الطلب من المتاجر، والسعر ممكن يتغير بعدها. مفيش أسعار مخزنة من غير تاريخ.</div>
</div></section></body></html>`;
  await fs.writeFile(`p/${id}.html`,html);
  if(r.status==='pending'){ continue; }
  r.status='done'; r.respondedAt=new Date().toISOString(); r.pageId=id; r.ms=Date.now()-started.getTime(); r.rows=rows.length;
  console.log('request',r.query,'rows',rows.length,'ms',r.ms,'credits',credits);
}
await fs.writeFile('data/requests.json',JSON.stringify(db,null,1));
console.log(JSON.stringify({pending:pending.length,credits}));
