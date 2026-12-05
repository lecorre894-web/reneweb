// Public, bounded snapshot builder. No account data, no secrets, no arbitrary URLs.
const countries=['FR','GB','US','DE','ES','IT','PT','JP'];
const labels={FR:'France',GB:'United Kingdom',US:'United States',DE:'Deutschland',ES:'España',IT:'Italia',PT:'Portugal',JP:'日本'};
const clean=v=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,120);
async function get(url){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'ReneWeb-Public-Catalogue/0.6'}});
 if(!r.ok||!r.body)throw Error('HTTP '+r.status);
 const reader=r.body.getReader(),pieces=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>3*1024*1024)throw Error('Source too large');pieces.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 return Buffer.concat(pieces).toString('utf8');
}
function unique(a){const seen=new Set();return a.filter(x=>x.name&&!seen.has(x.name.toLowerCase())&&seen.add(x.name.toLowerCase()))}
async function tv(cc){
 const raw=await get('https://iptv-org.github.io/iptv/countries/'+(cc==='GB'?'uk':cc.toLowerCase())+'.m3u');
 let cur=null,rows=[];
 for(const line of raw.split(/\r?\n/)){
  if(line.startsWith('#EXTINF'))cur={name:clean(line.slice(line.lastIndexOf(',')+1)),group:clean((line.match(/group-title="([^"]*)"/)||[])[1]||'General')};
  else if(cur&&/^https?:\/\//.test(line.trim())){rows.push(cur);cur=null}
 }
 rows=unique(rows);
 // Put matching Arte results first in France; no invented entries.
 if(cc==='FR')rows.sort((a,b)=>Number(/arte/i.test(b.name))-Number(/arte/i.test(a.name)));
 return {total:rows.length,entries:rows.slice(0,40)};
}
async function radio(cc){
 for(const host of ['de1','de2','fi1']){
  try{const data=JSON.parse(await get('https://'+host+'.api.radio-browser.info/json/stations/search?hidebroken=true&order=clickcount&reverse=true&limit=100&countrycode='+cc));
   if(!Array.isArray(data))throw Error('Invalid JSON');
   const rows=unique(data.filter(x=>x.countrycode===cc).map(x=>({name:clean(x.name),group:clean(x.tags)})));
   return {total:rows.length,entries:rows.slice(0,40)};
  }catch(e){if(host==='fi1')throw e}
 }
}
const snapshot={version:'0.6.0',generatedAt:new Date().toISOString(),mode:'bounded_public_snapshot',availabilityVerified:false,countries:{}};
await Promise.all(countries.map(async cc=>{
 const [t,r]=await Promise.allSettled([tv(cc),radio(cc)]);
 snapshot.countries[cc]={label:labels[cc],tv:t.status==='fulfilled'?{status:'retrieved',...t.value}:{status:'unavailable',entries:[],total:null},radio:r.status==='fulfilled'?{status:'retrieved',...r.value}:{status:'unavailable',entries:[],total:null}};
}));
const ordered=Object.fromEntries(countries.map(cc=>[cc,snapshot.countries[cc]]));snapshot.countries=ordered;
const {writeFileSync}=await import('node:fs');writeFileSync('public-snapshot.json',JSON.stringify(snapshot,null,2)+'\n');
for(const cc of countries)console.log('RW_SNAPSHOT '+JSON.stringify({country:cc,generatedAt:snapshot.generatedAt,...ordered[cc]}));
if(!Object.values(ordered).some(x=>x.tv.entries.length||x.radio.entries.length))throw Error('No public catalogue data retrieved');
console.log('PASS: bounded public catalogue snapshot; no playback verification');
