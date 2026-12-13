// qarenly live search worker
// GET /?q=<query>  -> {query, readAt, ms, results:[{store,title,price,url,version,image}]}
const STORES = {
  noon:  { base: 'https://api.api.sh/noon/v1/search',  label: 'نون' },
  jumia: { base: 'https://api.api.sh/jumia/v1/search', label: 'جوميا' },
  amazon:{ base: 'https://api.api.sh/amazon/v1/search',label: 'أمازون مصر' }
};
const ACC = /(case|cover|protector|tempered|\bglass\b|cable|charger|earbud|headphone|earphone|speaker|\bwatch\b|strap|holder|\bskin\b|pouch|sleeve|adapter|power ?bank|battery|stylus|keyboard|mouse|mount|tripod|\blens\b|\bfilm\b|wallet|card slot|\bshell\b|usb|flash drive|memory card|compatible|suitable|\bfits\b|for iphone|for samsung|for xiaomi|for redmi|for oppo|for realme|for infinix|for honor|for tecno)/i;
const AR_ACC = /(كفر|جراب|حافظة|غطاء|واقي|شاحن|كابل|فلاشة|ذاكرة|ميموري|سماعة|سكرين|حماية|متوافق|يناسب)/;
const START = /^(apple\s+)?iphone\b|^(samsung\s+)?galaxy\b|^samsung\b|^(xiaomi\s+)?(redmi|poco)\b|^redmi\b|^poco\b|^oppo\b|^realme\b|^infinix\b|^honor\b|^tecno\b|^vivo\b|^huawei\b/i;
const MODEL = [
  [/iphone\s*(\d{1,2})\s*(pro max|pro|plus|mini)?/i, m=>`iphone ${m[1]}${m[2]?' '+m[2].toLowerCase():''}`],
  [/galaxy\s*([a-z]\d{1,3})\s*(ultra|plus|\+)?/i, m=>`galaxy ${m[1].toLowerCase()}${m[2]?' '+m[2].toLowerCase():''}`],
  [/redmi\s*note\s*(\d{1,2})\s*(pro max|pro|plus)?/i, m=>`redmi note ${m[1]}${m[2]?' '+m[2].toLowerCase():''}`],
  [/redmi\s*(\d{1,2})\s*c\b/i, m=>`redmi ${m[1]}c`], [/redmi\s*(\d{1,2})\b/i, m=>`redmi ${m[1]}`],
  [/poco\s*([a-z]\d{1,2})\s*(pro)?/i, m=>`poco ${m[1].toLowerCase()}${m[2]?' pro':''}`],
  [/reno\s*(\d{1,2})\s*(pro)?/i, m=>`reno ${m[1]}${m[2]?' pro':''}`],
  [/oppo\s*a(\d{1,3})/i, m=>`a${m[1]}`], [/realme\s*(\d{1,2})\s*(pro)?/i, m=>`realme ${m[1]}${m[2]?' pro':''}`],
  [/infinix\s*hot\s*(\d{1,2})\s*(pro)?/i, m=>`hot ${m[1]}${m[2]?' pro':''}`],
  [/honor\s*x(\d{1,2})\s*(b)?/i, m=>`x${m[1]}${m[2]?'b':''}`], [/tecno\s*spark\s*(\d{1,2})/i, m=>`spark ${m[1]}`]
];
function classify(title){
  const low=title.toLowerCase().replace(/\s+/g,' ').trim();
  if(ACC.test(low)||AR_ACC.test(title)) return null;
  if(!START.test(low)) return null;
  if(/\bfor\b/.test(low.slice(0,40))) return null;
  const st=low.match(/(\d{2,4})\s?gb/g)||[]; if(!st.length) return null;
  const storage=Math.max(...st.map(s=>parseInt(s))); if(storage<32||storage>2048) return null;
  let model=null; for(const [re,fn] of MODEL){ const m=low.match(re); if(m){model=fn(m);break;} }
  if(!model) return null;
  let version='غير محددة';
  if(/middle ?east/.test(low)) version='شرق أوسط';
  else if(/international/.test(low)) version='دولية';
  else if(/\busa\b|e-?sim/.test(low)) version='أمريكية eSIM';
  return {model,storage,version};
}
const AR2EN = {'ايفون':'iphone','آيفون':'iphone','ابل':'apple','سامسونج':'samsung','جالكسي':'galaxy','جالاكسي':'galaxy',
 'شاومي':'xiaomi','ريدمي':'redmi','نوت':'note','بوكو':'poco','اوبو':'oppo','رينو':'reno','ريلمي':'realme',
 'انفينكس':'infinix','هونر':'honor','تكنو':'tecno','سبارك':'spark','هوت':'hot','برو':'pro','ماكس':'max','بلس':'plus','الترا':'ultra'};
const norm = t => t.toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
  .replace(/[\u0623\u0625\u0622\u0671]/g,'ا').replace(/\u0649/g,'ي').replace(/\u0629/g,'ه')
  .replace(/[\u0660-\u0669]/g,d=>String.fromCharCode(d.charCodeAt(0)-1584))
  .replace(/[^\w\u0600-\u06FF]+/g,' ').trim();
function queryTokens(q){
  return norm(q).split(/\s+/).filter(Boolean).map(w=>AR2EN[w]||w);
}
const ALIAS = { samsung:['samsung','galaxy'], apple:['apple','iphone'], xiaomi:['xiaomi','redmi','poco'],
  realme:['realme'], oppo:['oppo','reno'], honor:['honor'], infinix:['infinix'], tecno:['tecno'], vivo:['vivo'], huawei:['huawei'] };
function titleMatches(title, tokens){
  const t = norm(title);
  return tokens.every(tok=>{
    if(/^\d+$/.test(tok)) return new RegExp('(^|[^0-9])'+tok+'([^0-9]|$)').test(t);
    const alts = ALIAS[tok];
    if(alts) return alts.some(a=>t.includes(a));
    return t.includes(tok);
  });
}
const cors = (origin) => ({
  'Access-Control-Allow-Origin': origin || '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Max-Age': '86400'
});
export default {
  async fetch(request, env, ctx){
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    if(request.method === 'OPTIONS') return new Response(null,{headers:cors(origin)});
    const q = (url.searchParams.get('q')||'').trim().slice(0,80);
    if(q.length < 2) return Response.json({error:'missing q'},{status:400,headers:cors(origin)});
    const cacheKey = 'q:'+q.toLowerCase();
    if(env.QARENLY_KV){
      const hit = await env.QARENLY_KV.get(cacheKey,{type:'json'});
      if(hit) return Response.json({...hit,cached:true},{headers:{...cors(origin),'Cache-Control':'public, max-age=300'}});
    }
    const t0 = Date.now();
    const tokens = queryTokens(q);
    const fetchStore = async (store, s, queryText) => {
      const u = `${s.base}?q=${encodeURIComponent(queryText)}&country=eg&limit=24` + (store==='amazon'?'&domain=amazon.eg':'');
      try{
        const r = await fetch(u,{headers:{'x-api-key':env.APISH_KEY}});
        if(!r.ok) return {store, error:r.status, rows:[]};
        const j = await r.json();
        const rows = [];
        for(const p of (j.products||[])){
          const title=(p.name||p.title||'').trim(); if(!title) continue;
          const price = typeof p.price==='number'?p.price:parseFloat(String(p.price||'').replace(/[^0-9.]/g,''));
          if(!(price>3000)) continue;
          const meta = classify(title); if(!meta) continue;
          if(!titleMatches(title, tokens)) continue;
          rows.push({store, storeLabel:s.label, title, price, url:p.url||p.link, image:p.image,
                     version:meta.version, model:meta.model, storage:meta.storage});
        }
        return {store, rows};
      }catch(e){ return {store, error:String(e).slice(0,120), rows:[]}; }
    };
    let settled = await Promise.all(Object.entries(STORES).map(([k,v])=>fetchStore(k,v,q)));
    let retried = false;
    if(!settled.some(s=>s.rows.length) && !/\d+\s?(gb|جيجا)/i.test(q)){
      retried = true;
      settled = await Promise.all(Object.entries(STORES).map(([k,v])=>fetchStore(k,v,q+' 128gb')));
    }
    const rows = settled.flatMap(s=>s.rows);
    const byVersion = {};
    for(const r of rows){ (byVersion[r.version] ||= []).push(r); }
    const groups = Object.entries(byVersion).map(([version,list])=>{
      const perStore = {};
      for(const r of list){ if(!perStore[r.store] || r.price < perStore[r.store].price) perStore[r.store]=r; }
      const results = Object.values(perStore).sort((a,b)=>a.price-b.price);
      return {version, results, min:results[0].price, offers:list.length};
    }).sort((a,b)=>a.min-b.min);
    const payload = { query:q, tokens, readAt:new Date().toISOString(), ms:Date.now()-t0,
                      groups, total:rows.length, retried, errors:settled.filter(s=>s.error).map(s=>s.store) };
    if(env.QARENLY_KV && rows.length) ctx.waitUntil(env.QARENLY_KV.put(cacheKey, JSON.stringify(payload), {expirationTtl:1800}));
    return Response.json(payload,{headers:{...cors(origin),'Cache-Control':'public, max-age=300'}});
  }
};
