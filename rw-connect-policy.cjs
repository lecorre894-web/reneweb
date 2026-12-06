'use strict';
const STORE='https://apps.microsoft.com/detail/9pm4md5dl8g0';
function origin(input,{local=false}={}){const u=new URL(String(input));if(u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('Adresse de serveur invalide');if(u.protocol!=='https:'&&!(local&&u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('HTTPS requis');return u.origin}
function invite(input,allowed,{local=false}={}){const u=new URL(String(input));if(u.username||u.password||u.search||u.pathname!=='/'||u.origin!==origin(allowed,{local})||!/^[A-Za-z0-9_-]{32}$/.test(u.hash.slice(1)))throw Error('Lien de groupe non valide pour ce serveur');return u.href}
module.exports={STORE,origin,invite};

const PROVIDERS=['Oracle','Railway','Render','Koyeb','Cloudflare','Autre'];
function registry(input,opts={}){if(!Array.isArray(input))return [];const seen=new Set(),out=[];for(const e of input.slice(0,10)){try{if(!e||!PROVIDERS.includes(e.provider)||e.freeConfirmed!==true)continue;const o=origin(e.origin,opts);if(seen.has(o))continue;seen.add(o);out.push({provider:e.provider,origin:o,freeConfirmed:true})}catch{}}return out}
function route(value,entries,opts={}){if(!value)return null;const u=new URL(String(value));const e=entries.find(x=>x.origin===u.origin);if(!e)throw Error('Serveur absent de votre liste de confiance');return {entry:e,url:invite(value,e.origin,opts)}}
async function probe(entry,{fetcher=fetch,timeout=4000}={}){const started=Date.now();try{const r=await fetcher(entry.origin+'/health',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(timeout)});if(!r.ok)return {...entry,state:'indisponible'};const j=await r.json();if(j.service!=='rene-connect'||j.ok!==true||typeof j.available!=='boolean')return {...entry,state:'incompatible'};return {...entry,state:j.available?'disponible':'sature',latency:Date.now()-started}}catch{return {...entry,state:'indisponible'}}}
async function choose(entries,opts){for(const e of entries){const p=await probe(e,opts);if(p.state==='disponible')return p}return null}
Object.assign(module.exports,{PROVIDERS,registry,route,probe,choose});
