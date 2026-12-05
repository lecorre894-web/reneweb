// Read-only access to the staged WorldBook media inventory. No credential, no arbitrary fetch.
const base='https://raw.githubusercontent.com/lecorre894-web/reneweb/wordbook-media-data/media/';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function load(file){
 if(!/^(manifest|youtube|(?:francophone|[A-Z]{2})-(?:tv|radio))\.json$/.test(file))throw Error('Invalid data path');
 const r=await fetch(base+file,{redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!r.ok||!r.body)throw Error('Inventory unavailable');
 const reader=r.body.getReader(),pieces=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>8*1024*1024)throw Error('Inventory size limit');pieces.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 return JSON.parse(Buffer.concat(pieces).toString('utf8'));
}
export async function searchWorldMedia(a={},get=load){
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!['scope','type','q','page'].includes(k)))throw Error('Invalid query');
 const {scope='world',type='tv',q='',page=1}=a;
 if(!/^(world|francophone|[A-Z]{2})$/.test(scope)||!['tv','radio','youtube'].includes(type)||typeof q!=='string'||q.length>100||!Number.isSafeInteger(page)||page<1||page>10000)throw Error('Invalid query');
 const m=await get('manifest.json');
 if(m.version!=='wordbook-world-media-v1'||!Array.isArray(m.countries))throw Error('Inventory unavailable');
 const term=q.trim().toLowerCase();
 if(type==='youtube'){
  const y=await get('youtube.json');const rows=[...y.channels.map(x=>({...x,kind:'channel'})),...y.videos.map(x=>({...x,kind:'video'}))].filter(x=>(scope!=='francophone'||x.language==='fr')&&[x.title,x.name,x.channel,x.domain_id].join(' ').toLowerCase().includes(term));
  return {type,scope,page,total:rows.length,entries:rows.slice((page-1)*50,page*50),notice:'Seed references only, not a complete video inventory.'};
 }
 if(scope==='world')return {type,scope,generatedAt:m.generatedAt,counts:m.counts,countries:m.countries.filter(x=>x.key!=='francophone'&&x[type]>0&&x.label.toLowerCase().includes(term)),notice:m.scope};
 if(!m.countries.some(x=>x.key===scope))throw Error('Invalid query');
 const rows=(await get(scope+'-'+type+'.json')).filter(x=>[x.name,x.country,...x.languages,...x.categories].join(' ').toLowerCase().includes(term));
 return {type,scope,page,total:rows.length,generatedAt:m.generatedAt,entries:rows.slice((page-1)*50,page*50),notice:m.scope};
}
export default async function handler(req,res){
 if(req.method!=='GET'){res.statusCode=405;return res.end('GET only')}
 try{
  const u=new URL(req.url,'https://reneweb-ai-bridge.vercel.app');
  const scope=u.searchParams.get('scope')||'world',type=u.searchParams.get('type')||'tv',q=u.searchParams.get('q')||'',page=Number(u.searchParams.get('page')||1);
  const d=await searchWorldMedia({scope,type,q,page});
  res.setHeader('Cache-Control','public, max-age=60, s-maxage=300');res.setHeader('X-Content-Type-Options','nosniff');
  if(u.searchParams.get('format')==='json'){res.setHeader('Content-Type','application/json; charset=utf-8');return res.end(JSON.stringify(d))}
  res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'");
  const link=(s,t,p=1)=>'/api/world-media?scope='+encodeURIComponent(s)+'&amp;type='+encodeURIComponent(t)+'&amp;page='+p+'&amp;q='+encodeURIComponent(q);
  const rows=d.countries?'<ul>'+d.countries.map(x=>'<li><a href="'+link(x.key,type)+'">'+esc(x.label)+'</a> — '+x[type]+'</li>').join('')+'</ul>':'<p>'+esc(d.total)+' références correspondant à la recherche.</p><ol start="'+((page-1)*50+1)+'">'+d.entries.map(x=>'<li>'+esc(x.title||x.name)+' — '+esc(x.country||x.channel||x.language||'')+' '+esc(x.website||x.url||'')+'</li>').join('')+'</ol><p>'+(page>1?'<a href="'+link(scope,type,page-1)+'">Précédent</a> · ':'')+(page*50<d.total?'<a href="'+link(scope,type,page+1)+'">Suivant</a>':'')+'</p>';
  res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>WordBook — médias du monde</title><style>body{font:16px/1.5 system-ui;max-width:900px;margin:20px auto;padding:0 12px}a{color:#1688ad}</style><h1>WordBook — médias du monde</h1><p><a href="/open/wordbook.html">WordBook</a> · <a href="'+link('world','tv')+'">TV mondiale</a> · <a href="'+link('world','radio')+'">Radio mondiale</a> · <a href="'+link('francophone','tv')+'">TV francophone</a> · <a href="'+link('francophone','radio')+'">Radio francophone</a> · <a href="'+link('world','youtube')+'">YouTube</a></p><p>'+esc(d.notice)+'</p><form method="get" action="/api/world-media"><input type="hidden" name="scope" value="'+esc(scope)+'"><input type="hidden" name="type" value="'+esc(type)+'"><input name="q" maxlength="100" value="'+esc(q)+'"><button>Rechercher</button></form>'+rows)
 }catch(e){res.statusCode=e.message==='Invalid query'?400:503;res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/plain; charset=utf-8');res.end(res.statusCode===400?'Invalid query':'Inventory temporarily unavailable')}
}
