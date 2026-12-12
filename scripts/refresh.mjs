import fs from 'node:fs/promises';
const KEY=process.env.APISH_KEY;
if(!KEY){console.error('missing APISH_KEY');process.exit(1);}
const cat=JSON.parse(await fs.readFile('data/catalog.json','utf8'));
const STORE_BASE={noon:'https://api.api.sh/noon/v1/search',jumia:'https://api.api.sh/jumia/v1/search',amazon:'https://api.api.sh/amazon/v1/search'};
const q=(p)=>{const b={Apple:'apple iphone',Samsung:'samsung galaxy',Redmi:'redmi',POCO:'poco',OPPO:'oppo',realme:'realme',Infinix:'infinix',HONOR:'honor',TECNO:'tecno'}[p.brand]||p.brand;
  return `${b} ${p.model.replace(/^(iphone|galaxy)\s*/i,'')} ${p.storage}gb`.replace(/\s+/g,' ');};
const now=new Date().toISOString();
let credits=0, updated=0, dropped=0;
// rotate: multi-store products daily; single-store ones on a weekly slice
const multi=cat.products.filter(p=>Object.keys(p.offers).length>1);
const single=cat.products.filter(p=>Object.keys(p.offers).length===1);
const dow=new Date().getUTCDay();
const slice=single.filter((_,i)=>i%7===dow%7).slice(0,6);
for(const p of [...multi,...slice]){
  for(const [store,list] of Object.entries(p.offers)){
    const o=list[0]; if(!STORE_BASE[store]) continue;
    const url=`${STORE_BASE[store]}?q=${encodeURIComponent(q(p))}&country=eg&limit=40`+(store==='amazon'?'&domain=amazon.eg':'');
    try{
      const r=await fetch(url,{headers:{'x-api-key':KEY}}); credits++;
      const j=await r.json();
      const norm=u=>(u||'').split('?')[0].replace(/\/$/,'');
      const hit=(j.products||[]).find(x=>norm(x.url||x.link)===norm(o.url));
      if(hit){
        const price=typeof hit.price==='number'?hit.price:parseFloat(String(hit.price||'').replace(/[^0-9.]/g,''));
        if(price>3000){o.price=price;o.readAt=now;updated++;
          if(hit.in_stock===false||hit.buyable===false){o.inStock=false;} else {o.inStock=true;}
        }
      } else { dropped++; o.inStock=false; o.readAt=now; }
    }catch(e){ console.error('fetch failed',store,p.model,e.message); }
    await new Promise(r=>setTimeout(r,350));
  }
}
cat.builtAt=now; cat.refreshedAt=now; cat.lastRunCredits=credits;
await fs.writeFile('data/catalog.json',JSON.stringify(cat,null,1));
console.log(JSON.stringify({credits,updated,dropped,products:multi.length+slice.length}));
