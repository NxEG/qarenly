import fs from 'node:fs/promises';
const KEY=process.env.APISH_KEY;
if(!KEY){console.error('missing APISH_KEY');process.exit(1);}
const forced=process.argv[2];
const cat=JSON.parse(await fs.readFile('data/catalog.json','utf8'));
const hoursSince=(Date.now()-Date.parse(cat.builtAt||0))/36e5;
if(forced!=='full' && hoursSince<8){ console.log(JSON.stringify({skipped:true,hoursSince:+hoursSince.toFixed(1),reason:'already refreshed'})); process.exit(0); }
const sinceFull=cat.runsSinceFull||0;
const mode = forced==='full' ? 'full' : forced==='daily' ? 'daily' : (sinceFull>=9 ? 'full' : 'daily');
const BASE={noon:'https://api.api.sh/noon/v1/search',jumia:'https://api.api.sh/jumia/v1/search',amazon:'https://api.api.sh/amazon/v1/search'};
const BRAND_Q={Apple:'iphone',Samsung:'samsung galaxy',Redmi:'redmi',POCO:'poco',OPPO:'oppo',realme:'realme',Infinix:'infinix',HONOR:'honor',TECNO:'tecno'};
const norm=u=>(u||'').split('?')[0].replace(/\/$/,'').toLowerCase();
// index every offer by its url
const byUrl=new Map();
for(const p of cat.products) for(const [store,list] of Object.entries(p.offers)) for(const o of list) byUrl.set(norm(o.url),{p,o,store});
const multiBrands=new Set(cat.products.filter(p=>Object.keys(p.offers).length>1).map(p=>p.brand));
const allBrands=new Set(cat.products.map(p=>p.brand));
const longTailBrands=[...allBrands].filter(b=>!multiBrands.has(b));
// daily: brands that hold multi-store products + one rotating long-tail brand; full: everything
const dow=new Date().getUTCDay();
const brands = mode==='full' ? [...allBrands]
  : [...multiBrands, ...(longTailBrands.length?[longTailBrands[dow%longTailBrands.length]]:[])];
const now=new Date().toISOString();
let credits=0, seen=0, updated=0, changed=0, failed=0; let lastError='';
const touched=new Set(); const swept=new Set();
for(const store of Object.keys(BASE)){
  for(const brand of brands){
    const q=BRAND_Q[brand]||brand;
    const url=`${BASE[store]}?q=${encodeURIComponent(q)}&country=eg&limit=40`+(store==='amazon'?'&domain=amazon.eg':'');
    try{
      swept.add(store+'|'+brand);
      const r=await fetch(url,{headers:{'x-api-key':KEY}}); credits++;
      if(!r.ok){ failed++; lastError=r.status; console.error('http',store,brand,r.status); continue; }
      const j=await r.json();
      for(const item of (j.products||[])){
        const key=norm(item.url||item.link);
        const hit=byUrl.get(key); if(!hit) continue;
        const price=typeof item.price==='number'?item.price:parseFloat(String(item.price||'').replace(/[^0-9.]/g,''));
        if(!(price>3000)) continue;
        seen++;
        if(Math.abs(price-hit.o.price)>0.5){ hit.o.prevPrice=hit.o.price; hit.o.price=price; hit.o.changedAt=now; changed++; }
        hit.o.readAt=now;
        hit.o.inStock=!(item.in_stock===false||item.buyable===false);
        updated++; touched.add(hit);
      }
    }catch(e){ console.error('fail',store,brand,e.message); }
    await new Promise(r=>setTimeout(r,250));
  }
}
// absence in a sweep never delists an offer: the readAt timestamp is what tells the user how old a price is
if(failed && seen===0){
  console.error(JSON.stringify({failed,lastError,note:'no data read; leaving timestamps untouched'}));
  process.exit(2);
}
cat.runsSinceFull = mode==='full' ? 0 : sinceFull+1;
cat.builtAt=now; cat.refreshedAt=now; cat.lastRunCredits=credits; cat.lastMode=mode;
await fs.writeFile('data/catalog.json',JSON.stringify(cat,null,1));
console.log(JSON.stringify({mode,brands:brands.length,calls:credits,seen,updated,changed}));
