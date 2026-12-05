// WordBook World Media: public metadata only, no stream URLs, no video copies.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dest=process.argv[2]||'wordbook-media-data';
const base='https://iptv-org.github.io/api/';
const clean=(s,n=180)=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n);
const country=s=>/^[A-Z]{2}$/.test(s)?(s==='UK'?'GB':s):'ZZ';
const french=s=>/^(fr|fra|fre|french|français|francais)$/i.test(String(s).trim());
const safeURL=s=>{try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname.includes('.')&&!/^[\d.]+$/.test(u.hostname)&&!u.hostname.endsWith('.local')?u.origin+u.pathname:''}catch{return ''}};
const sha=s=>createHash('sha256').update(s).digest('hex');
async function get(url,cap=64*1024*1024){const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(90000),headers:{'User-Agent':'ReneWeb-WordBook-World/1.0'}});if(!r.ok||!r.body)throw Error('HTTP '+r.status);const reader=r.body.getReader(),chunks=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>cap)throw Error('Source too large');chunks.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}const bytes=Buffer.concat(chunks).toString('utf8');const data=JSON.parse(bytes);if(!Array.isArray(data))throw Error('Expected array');return {data,hash:sha(bytes),url}}
const [ch,feeds,blocked,co]=await Promise.all(['channels.json','feeds.json','blocklist.json','countries.json'].map(f=>get(base+f)));
const deny=new Set(blocked.data.map(x=>x.channel));
const lang=new Map();
for(const f of feeds.data){if(!lang.has(f.channel))lang.set(f.channel,new Set());for(const l of f.languages||[])lang.get(f.channel).add(clean(l,40))}
const tv=[],tvSeen=new Set();
for(const x of ch.data){if(!x.id||!x.name||x.is_nsfw===true||x.closed||deny.has(x.id)||tvSeen.has(x.id))continue;tvSeen.add(x.id);const languages=[...lang.get(x.id)||[]].sort();tv.push({id:'tv:'+x.id,name:clean(x.name),country:country(x.country),languages,french:languages.some(french),categories:(x.categories||[]).map(t=>clean(t,40)).slice(0,20),website:safeURL(x.website)})}
let radioSource,radioError;
const hosts=['de1','de2','fi1','nl1','at1'];
// Read public pages on a single mirror, using documented order and pagination.
for(const host of hosts){
 try{
  const origin='https://'+host+'.api.radio-browser.info/json/stations/search';
  const all=[],hashes=[];
  for(let offset=0;offset<100000;offset+=2000){
   const p=await get(origin+'?order=name&limit=2000&offset='+offset+'&hidebroken=false',8*1024*1024);
   all.push(...p.data);hashes.push(p.hash);
   if(p.data.length<2000)break;
  }
  if(all.length<10000)throw Error('Incomplete directory');
  radioSource={data:all,hash:sha(hashes.join('\n')),url:origin,hashMethod:'SHA256 of ordered per-page SHA256 hashes',pages:hashes.length};
  break;
 }catch(e){radioError=e.message;console.log('Radio mirror '+host+': '+e.message)}
}
if(!radioSource)throw Error('Radio Browser unavailable: '+radioError);
const radio=[],radioSeen=new Set();
for(const x of radioSource.data){if(!x.stationuuid||!x.name||radioSeen.has(x.stationuuid))continue;const tags=String(x.tags||'').split(',').map(t=>clean(t,60)).filter(Boolean);if(tags.some(t=>/^(adult|porn|xxx|erotic)$/i.test(t)))continue;radioSeen.add(x.stationuuid);const languages=[...new Set((String(x.language||'')+','+String(x.languagecodes||'')).split(',').map(t=>clean(t,50)).filter(Boolean))];radio.push({id:'radio:'+x.stationuuid,name:clean(x.name),country:country(x.countrycode),languages,french:languages.some(french),categories:tags.slice(0,20),website:safeURL(x.homepage),sourceLastCheckOk:x.lastcheckok===1})}
assert.ok(tv.length>5000);assert.ok(radio.length>10000);assert.ok(tv.some(x=>x.french));assert.ok(radio.some(x=>x.french));
const seeds=JSON.parse(await readFile(new URL('./wordbook-youtube-seeds.json',import.meta.url),'utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const page=(title,body)=>'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>body{font:16px/1.5 system-ui;max-width:1000px;margin:24px auto;padding:0 12px}a{color:#1688ad}td,th{padding:5px;border-bottom:1px solid #8885;text-align:left}table{width:100%;border-collapse:collapse}</style></head><body><h1>'+esc(title)+'</h1>'+body+'</body></html>';
const counts={tv:tv.length,radio:radio.length,frenchTv:tv.filter(x=>x.french).length,frenchRadio:radio.filter(x=>x.french).length,youtubeChannels:seeds.channels.length,youtubeVideos:seeds.videos.length};
const cc=[...new Set([...tv,...radio].map(x=>x.country))].sort();
const countryNames=new Map(co.data.map(x=>[country(x.code),x.name]));
const manifest={version:'wordbook-world-media-v1',generatedAt:new Date().toISOString(),counts,countries:[],sources:[ch,feeds,blocked,co,radioSource].map(x=>({url:x.url,sha256:x.hash,rows:x.data.length,hashMethod:x.hashMethod||'SHA256 of response bytes',pages:x.pages||1})),radioLimitReached:radioSource.data.length>=100000,scope:'Source directory coverage, not all existing stations; no playback verification; French based on declared language, not country. YouTube seed references only, not a complete video inventory.'};
await mkdir(dest,{recursive:true});
const save=async(name,data)=>writeFile(dest+'/'+name,JSON.stringify(data)+'\n');
const table=rows=>'<table><thead><tr><th>Nom</th><th>Pays</th><th>Langues déclarées</th><th>Site déclaré</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.country)+'</td><td>'+esc(x.languages.join(', '))+'</td><td>'+(x.website?'<a rel="nofollow noreferrer" href="'+esc(x.website)+'">Site</a>':'—')+'</td></tr>').join('')+'</tbody></table>';
const groups=[{key:'francophone',label:'Francophonie mondiale',tv:tv.filter(x=>x.french),radio:radio.filter(x=>x.french)},...cc.map(c=>({key:c,label:countryNames.get(c)||c,tv:tv.filter(x=>x.country===c),radio:radio.filter(x=>x.country===c)}))];
for(const g of groups){const rec={key:g.key,label:g.label,tv:g.tv.length,radio:g.radio.length};manifest.countries.push(rec);for(const type of ['tv','radio']){const rows=g[type].sort((a,b)=>a.name.localeCompare(b.name));await save(g.key+'-'+type+'.json',rows);const links=[];for(let i=0;i<rows.length;i+=200){const name=g.key+'-'+type+'-'+(i/200+1)+'.html';links.push('<a href="'+name+'">'+(i+1)+'–'+Math.min(i+200,rows.length)+'</a>');await writeFile(dest+'/'+name,page(g.label+' — '+type+' — '+(i+1)+' à '+Math.min(i+200,rows.length),'<p><a href="index.html">Index mondial</a>. Métadonnées de sources publiques. Ni lecture ni droits de diffusion vérifiés.</p>'+table(rows.slice(i,i+200))))}rec[type+'Pages']=links.length;await writeFile(dest+'/'+g.key+'-'+type+'.html',page(g.label+' — '+type,'<p>'+rows.length+' références. <a href="'+g.key+'-'+type+'.json">JSON complet</a> · <a href="index.html">Index mondial</a></p><p>'+links.join(' · ')+'</p>'))}}
await save('youtube.json',seeds);await writeFile(dest+'/youtube.html',page('YouTube — références publiques','<p>Références initiales, pas une copie de YouTube. Les liens permettent de consulter les chaînes et vidéos d’origine. Les vidéos privées, supprimées ou restreintes ne sont pas accessibles.</p><h2>Chaînes</h2><ul>'+seeds.channels.map(x=>'<li><a href="'+esc(x.url)+'">'+esc(x.name)+'</a></li>').join('')+'</ul><h2>Vidéos</h2><ul>'+seeds.videos.map(x=>'<li><a href="'+esc(x.url)+'">'+esc(x.title)+'</a></li>').join('')+'</ul>'));
await save('manifest.json',manifest);
await writeFile(dest+'/index.html',page('WordBook — médias du monde','<p>Relevé '+esc(manifest.generatedAt)+'. '+counts.tv+' chaînes TV, '+counts.radio+' stations radio. Aucun flux ni vidéo copié. Les données source peuvent contenir des erreurs.</p><p><a href="francophone-tv.html">TV francophones ('+counts.frenchTv+')</a> · <a href="francophone-radio.html">Radios francophones ('+counts.frenchRadio+')</a> · <a href="youtube.html">YouTube</a> · <a href="manifest.json">Manifeste</a></p><table><tr><th>Pays</th><th>TV</th><th>Radio</th></tr>'+manifest.countries.map(g=>'<tr><td>'+esc(g.label)+'</td><td><a href="'+g.key+'-tv.html">'+g.tv+'</a></td><td><a href="'+g.key+'-radio.html">'+g.radio+'</a></td></tr>').join('')+'</table><p>Sources : <a href="https://github.com/iptv-org/database">IPTV-org</a>, <a href="https://www.radio-browser.info/">Radio Browser</a>. Francophonie déterminée par les langues déclarées. Aucune garantie de couverture mondiale exhaustive.</p>'));
console.log('RW_WORLD '+JSON.stringify({counts,countries:cc.length,radioLimitReached:manifest.radioLimitReached,sourceRows:manifest.sources.map(x=>({url:x.url,rows:x.rows})),generatedAt:manifest.generatedAt}));
