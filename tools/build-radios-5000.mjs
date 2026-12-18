/* Catalogue public WordBook, sans jeton ni contournement de restriction.
   Station lastcheckok=1 : contrôle de l'annuaire, pas garantie de lecture en France. */
import fs from 'node:fs/promises';
const hosts=['de1','de2','fi1','all'].map(h=>'https://'+h+'.api.radio-browser.info');
const page=2000,maximum=70000,dir=process.argv[2]||'media';
const url=v=>{try{const u=new URL(String(v||''));return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}};
const primary=(s)=>({id:String(s.stationuuid||s.id||''),n:String(s.name||s.n||'').trim().slice(0,200),u:url(s.url_resolved||s.url||s.u),f:url(s.favicon||s.f),cc:String(s.countrycode||s.cc||'').toUpperCase()});
function merge(...lists){const knownIds=new Set(),knownUrls=new Set(),out=[];for(const list of lists)for(const x of list||[]){const s=primary(x);if(!s.n||!s.u||knownUrls.has(s.u)||s.id&&knownIds.has(s.id))continue;knownUrls.add(s.u);if(s.id)knownIds.add(s.id);out.push(s);if(out.length>=maximum)return out}return out}
async function request(host,params){const r=await fetch(host+'/json/stations/search?'+params,{headers:{'User-Agent':'ReneWeb-WordBook/1.1 (+https://lecorre894-web.github.io/reneweb/)'},signal:AbortSignal.timeout(25000)});if(!r.ok||!r.body)throw Error('HTTP '+r.status);const chunks=[];let n=0;for await(const b of r.body){n+=b.length;if(n>12*1024*1024)throw Error('taille');chunks.push(b)}const rows=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!Array.isArray(rows))throw Error('format');return rows}
async function prior(file){try{const p=dir+'/'+file;if((await fs.stat(p)).size>32*1024*1024)return [];const j=JSON.parse(await fs.readFile(p,'utf8'));return j?.v===1&&j.total===j.stations?.length&&Array.isArray(j.stations)?j.stations:[]}catch{return []}}
async function save(file,stations){const j={v:1,source:'Radio Browser (lastcheckok=1), références',genere:new Date().toISOString(),total:stations.length,france:stations.filter(s=>s.cc==='FR').length,stations};const str=JSON.stringify(j);if(Buffer.byteLength(str)>32*1024*1024)throw Error('snapshot >32 Mio');const p=dir+'/'+file,tmp=p+'.tmp-'+process.pid;await fs.writeFile(tmp,str);await fs.rename(tmp,p)}
const q='hidebroken=true&lastcheckok=1';
let host,fr=[],popular=[];
for(const h of hosts){try{const a=await request(h,q+'&order=clickcount&reverse=true&countrycode=FR&limit=2000'),b=await request(h,q+'&order=clickcount&reverse=true&limit=8000');if(a.length&&b.length){host=h;fr=a;popular=b;break}}catch(e){console.warn(h,e.message)}}
const live=arr=>arr.filter(s=>s?.lastcheckok===1);
const old5000=await prior('radios-5000.json'),oldWorld=await prior('radios-monde.json');
let first=merge(live(fr),live(popular),old5000,oldWorld).slice(0,5000);
if(first.length<5000)throw Error('Moins de 5000 radios distinctes ; fichiers non remplacés');
await fs.mkdir(dir,{recursive:true});await save('radios-5000.json',first);
let all=merge(first,oldWorld),collected=[],completed=false;
if(host){
 for(let off=0;off<maximum;off+=page){try{
  const rows=await request(host,q+'&order=name&limit='+page+'&offset='+off);
  if(!rows.length){completed=true;break}
  collected.push(...live(rows));if(rows.length<page){completed=true;break}
  if(off%10000===0)console.log('Monde : '+(off+rows.length)+' lignes reçues');
 }catch(e){console.warn('Page interrompue, cache conservé',e.message);break}}
 all=merge(first,collected,oldWorld);
}
await save('radios-monde.json',all);
console.log('WORDBOOK_RADIOS_5000 =',first.length,'; MONDE =',all.length,'; pagination terminée =',completed);
