// Read-only bounded image index, staging candidate. No arbitrary URL fetches.
const base='https://raw.githubusercontent.com/lecorre894-web/reneweb/wordbook-image-data/images/';
import taxonomy from '../lib/wordbook-domains.json' with {type:'json'};
const domains=new Set(taxonomy.domains.map(x=>x.id));
async function get(file){
 if(file!=='manifest.json'&&file!=='images.json'&&!domains.has(file.slice(0,-5)))throw Error('Invalid query');
 const r=await fetch(base+file,{redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok||!r.body)throw Error('Index unavailable');
 let n=0;const chunks=[];const reader=r.body.getReader();
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>5*1024*1024)throw Error('Index limit');chunks.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export async function searchImages(a={},load=get){
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!['domain_id','q','page'].includes(k)))throw Error('Invalid query');
 const {domain_id='all',q='',page=1}=a;
 if((domain_id!=='all'&&!domains.has(domain_id))||typeof q!=='string'||q.length>100||!Number.isSafeInteger(page)||page<1||page>10000)throw Error('Invalid query');
 const data=await load(domain_id==='all'?'images.json':domain_id+'.json');
 if(!Array.isArray(data))throw Error('Index unavailable');
 const query=q.trim().toLowerCase();
 const found=data.filter(x=>[x.title,x.description,x.creator,x.license,...x.domains].join(' ').toLowerCase().includes(query));
 return {domain_id,page,total:found.length,entries:found.slice((page-1)*25,page*25),notice:'Public image references, not image copies or a complete Web inventory. Licenses declared by source; check the original file page before reuse.'};
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function original(s){try{const u=new URL(s);return u.protocol==='https:'&&u.hostname==='commons.wikimedia.org'&&!u.username&&!u.password?u.href:''}catch{return ''}}
export default async function handler(req,res){
 if(req.method!=='GET'){res.statusCode=405;return res.end('GET only')}
 try{
  const u=new URL(req.url,'https://reneweb-ai-bridge.vercel.app');
  const domain_id=u.searchParams.get('domain_id')||'all',q=u.searchParams.get('q')||'',page=Number(u.searchParams.get('page')||1);
  const d=await searchImages({domain_id,q,page});
  res.setHeader('Cache-Control','public, max-age=60, s-maxage=300');res.setHeader('X-Content-Type-Options','nosniff');
  if(u.searchParams.get('format')==='json'){res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(JSON.stringify(d))}
  res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'");
  const link=p=>'/api/world-images?domain_id='+encodeURIComponent(domain_id)+'&amp;q='+encodeURIComponent(q)+'&amp;page='+p;
  const rows=d.entries.map(x=>'<article><h2><a href="'+esc(original(x.source_page))+'">'+esc(x.title)+'</a></h2><p>'+esc(x.description)+'</p><p>'+esc(x.creator)+' · '+esc(x.license)+' · '+esc(x.width)+' × '+esc(x.height)+' px</p></article>').join('');
  res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WordBook — images du monde</title><style>body{font:16px/1.6 system-ui;max-width:900px;margin:20px auto;padding:0 12px}a{color:#1688ad}article{border-bottom:1px solid #8885}</style><h1>WordBook — images du monde</h1><p><a href="/open/wordbook.html">WordBook</a></p><p>'+esc(d.notice)+'</p><form method="get" action="/api/world-images"><select name="domain_id"><option value="all">Tous les domaines</option>'+taxonomy.domains.map(x=>'<option value="'+esc(x.id)+'"'+(domain_id===x.id?' selected':'')+'>'+esc(x.fr)+'</option>').join('')+'</select><input name="q" value="'+esc(q)+'" maxlength="100"><button>Rechercher</button></form><p>'+d.total+' références</p>'+rows+'<p>'+(page>1?'<a href="'+link(page-1)+'">Précédent</a> · ':'')+(page*25<d.total?'<a href="'+link(page+1)+'">Suivant</a>':'')+'</p>')
 }catch(e){res.statusCode=e.message==='Invalid query'?400:503;res.setHeader('Cache-Control','no-store');res.end(res.statusCode===400?'Invalid query':'Image index temporarily unavailable')}
}
