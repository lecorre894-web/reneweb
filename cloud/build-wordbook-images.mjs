// WordBook World Images. Index references only, no downloading images or scraping arbitrary sites.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dest=process.argv[2]||'wordbook-image-data';
const taxonomy=JSON.parse(await readFile(new URL('./lib/wordbook-domains.json',import.meta.url),'utf8'));
const topics={
 mathematics:'mathematical diagram',physics:'physics experiment',chemistry:'molecular structure',astronomy:'astronomical objects',earth_environment:'earth satellite map',biology:'botanical illustration',health:'human anatomy diagram',computing:'computer architecture diagram',engineering:'engineering drawing',agriculture:'agriculture machinery',economics:'economic statistics chart',law:'courthouse architecture',history:'historical manuscript',geography:'geographic map',social_sciences:'anthropology museum',philosophy:'philosophy manuscript',language:'writing systems',arts:'art museum paintings',education:'classroom blackboard',society_daily:'traditional crafts',media_information:'radio broadcasting equipment',interdisciplinary:'scientific illustration'
};
const hash=s=>createHash('sha256').update(s).digest('hex');
const clean=(s,n=250)=>String(s??'').replace(/<[^>]*>/g,' ').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safe(s,hosts){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&hosts.includes(u.hostname)?u.href:''}catch{return ''}}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function retrieve(query){
 const u=new URL('https://commons.wikimedia.org/w/api.php');
 for(const [k,v] of Object.entries({action:'query',format:'json',formatversion:'2',generator:'search',gsrnamespace:'6',gsrsearch:query+' filetype:bitmap',gsrlimit:'30',prop:'imageinfo',iiprop:'url|size|mime|sha1|extmetadata',iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl|ImageDescription|AttributionRequired',iiextmetadatalanguage:'fr',maxlag:'5'}))u.searchParams.set(k,v);
 for(let i=0;i<2;i++){
  const r=await fetch(u,{redirect:'error',headers:{'User-Agent':'ReneWebWordBook/1.0 (https://github.com/lecorre894-web/reneweb; public reference index)'},signal:AbortSignal.timeout(30000)});
  if(r.status===429||r.status===503){const seconds=Number(r.headers.get('retry-after')||5);if(seconds>30||i===1)throw Error('Source rate limit');await delay(Math.max(5,seconds)*1000);continue}
  if(!r.ok||!r.body)throw Error('HTTP '+r.status);
  const reader=r.body.getReader(),pieces=[];let n=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>5*1024*1024)throw Error('Evidence size limit');pieces.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
  const bytes=Buffer.concat(pieces).toString('utf8'),d=JSON.parse(bytes);
  if(d.error)throw Error('Source API: '+d.error.code);
  return {pages:d.query?.pages||[],url:u.href,sha256:hash(bytes)};
 }
 throw Error('Source unavailable');
}
const rows=new Map(),reports=[];
for(const domain of taxonomy.domains){
 const query=topics[domain.id];if(!query)throw Error('Missing domain topic');
 try{
  const result=await retrieve(query);let accepted=0;
  for(const p of result.pages){
   const i=p.imageinfo?.[0],m=i?.extmetadata||{},v=k=>clean(m[k]?.value);
   if(!i||!/^image\/(?:jpeg|png|gif|webp|tiff)$/.test(i.mime||'')||!Number.isSafeInteger(i.width)||!Number.isSafeInteger(i.height))continue;
   const page=safe(i.descriptionurl,['commons.wikimedia.org']),file=safe(i.url,['upload.wikimedia.org']),license=v('LicenseShortName'),license_url=safe(m.LicenseUrl?.value,['creativecommons.org','www.creativecommons.org','commons.wikimedia.org','www.gnu.org']);
   if(!page||!file||!license||!license_url||!v('Artist')||!(/^(CC BY(?:-SA)?\s|CC0|Public domain)/i.test(license)))continue;
   const id='commons:'+p.pageid;
   if(rows.has(id)){if(!rows.get(id).domains.includes(domain.id))rows.get(id).domains.push(domain.id)}
   else rows.set(id,{id,title:clean(p.title.replace(/^File:/,'')),description:clean(m.ImageDescription?.value,500),domains:[domain.id],source_page:page,image_url:file,creator:v('Artist'),license,license_url,width:i.width,height:i.height,mime:i.mime,source_sha1:i.sha1,licenseStatus:'declared_by_source_not_independently_verified',source:'Wikimedia Commons'});
   accepted++;
  }
  reports.push({domain:domain.id,query,status:'retrieved',accepted,sourceUrl:result.url,sha256:result.sha256});
 }catch(e){reports.push({domain:domain.id,query,status:'unavailable',accepted:0,reason:clean(e.message,150)})}
 await delay(1100);
}
const images=[...rows.values()].sort((a,b)=>a.id.localeCompare(b.id));
assert.ok(images.length>0,'No source images obtained; do not generate fake entries');
assert.equal(new Set(images.map(x=>x.id)).size,images.length);
assert.ok(images.every(x=>x.source_page.startsWith('https://commons.wikimedia.org/')&&x.image_url.startsWith('https://upload.wikimedia.org/')&&x.license&&x.creator));
await mkdir(dest,{recursive:true});
const manifest={version:'wordbook-world-images-v1',generatedAt:new Date().toISOString(),images:images.length,domainsRequested:taxonomy.domains.length,domainsWithImages:reports.filter(x=>x.accepted>0).length,reports,scope:'Bounded public reference sample. Source-declared licenses, not legal guarantees. No image bytes downloaded, no arbitrary site crawling. Not all web images.'};
await writeFile(dest+'/manifest.json',JSON.stringify(manifest,null,2)+'\n');
await writeFile(dest+'/images.json',JSON.stringify(images,null,2)+'\n');
const html=(title,body)=>'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>body{font:16px/1.6 system-ui;max-width:950px;margin:20px auto;padding:0 12px}a{color:#1688ad}article{border-bottom:1px solid #8885;padding:12px 0}</style></head><body><h1>'+esc(title)+'</h1>'+body+'</body></html>';
for(const d of taxonomy.domains){const subset=images.filter(x=>x.domains.includes(d.id));await writeFile(dest+'/'+d.id+'.json',JSON.stringify(subset)+'\n');await writeFile(dest+'/'+d.id+'.html',html(d.fr+' — images publiques','<p><a href="index.html">Index images</a> · '+subset.length+' références. La fiche source indique les droits et fournit l’image. Aucune copie locale.</p>'+subset.map(x=>'<article><h2><a href="'+esc(x.source_page)+'">'+esc(x.title)+'</a></h2><p>'+esc(x.description)+'</p><p>Auteur déclaré : '+esc(x.creator)+' · <a href="'+esc(x.license_url)+'">'+esc(x.license)+'</a> · '+x.width+' × '+x.height+' px</p></article>').join('')))}
await writeFile(dest+'/index.html',html('WordBook — images du monde','<p>'+images.length+' références uniques provenant de Wikimedia Commons, relevé '+esc(manifest.generatedAt)+'. Les droits sont déclarés par la source et doivent être vérifiés avant réutilisation. Cet index n’est pas exhaustif.</p><p><a href="manifest.json">Manifeste</a> · <a href="images.json">Données JSON</a></p><ul>'+taxonomy.domains.map(d=>'<li><a href="'+d.id+'.html">'+esc(d.fr)+'</a> — '+images.filter(x=>x.domains.includes(d.id)).length+'</li>').join('')+'</ul>'));
console.log('RW_IMAGES '+JSON.stringify({images:manifest.images,domainsRequested:manifest.domainsRequested,domainsWithImages:manifest.domainsWithImages,reports:reports.map(x=>({domain:x.domain,status:x.status,accepted:x.accepted,reason:x.reason})),generatedAt:manifest.generatedAt}));
