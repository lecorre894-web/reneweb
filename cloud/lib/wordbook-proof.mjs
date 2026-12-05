// WordBook proof kernel v1. Typed facts only; prose outside the grammar remains UNKNOWN.
// No LLM vote, arbitrary URL fetching, code execution or access to personal data.
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const keys=(a,k)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===k.length&&k.every(x=>Object.hasOwn(a,x));
const source='https://reneweb-ai-bridge.vercel.app/open/catalogue.json';
export function verifySnapshot(bytes){
 if(typeof bytes!=='string'||Buffer.byteLength(bytes)>500000)throw Error('Invalid evidence size');
 const d=JSON.parse(bytes);
 if(d.mode!=='bounded_public_snapshot'||typeof d.availabilityVerified!=='boolean'||!Number.isFinite(Date.parse(d.generatedAt))||!d.countries||typeof d.countries!=='object')throw Error('Invalid snapshot schema');
 const countries=Object.keys(d.countries).sort();
 if(!countries.length||countries.length>250||countries.some(c=>!/^[A-Z]{2}$/.test(c)))throw Error('Invalid countries');
 let total=0;
 for(const c of countries)for(const t of ['tv','radio']){
  const b=d.countries[c]?.[t];
  if(!b||!['retrieved','unavailable'].includes(b.status)||!Array.isArray(b.entries)||b.entries.length>40||b.entries.some(e=>!e||typeof e.name!=='string'||e.name.length>120||typeof e.group!=='string'||e.group.length>120))throw Error('Invalid media block');
  if(b.status==='unavailable'&&b.entries.length)throw Error('Inconsistent unavailable block');
  total+=b.entries.length;
 }
 return {source,sha256:hash(bytes),generatedAt:d.generatedAt,countries,total,data:d};
}
export function evaluate(e,claim){
 const unknown=reason=>({verdict:'UNKNOWN',reason});
 if(!claim||typeof claim!=='object'||Array.isArray(claim))return unknown('Unsupported claim');
 let observed,render;
 if(claim.kind==='entry_count'&&keys(claim,['kind','value'])&&Number.isSafeInteger(claim.value)&&claim.value>=0){observed=e.total;render='The dated snapshot contains '+observed+' TV/radio metadata entries.'}
 else if(claim.kind==='country_count'&&keys(claim,['kind','value'])&&Number.isSafeInteger(claim.value)&&claim.value>=0){observed=e.countries.length;render='The dated snapshot covers '+observed+' countries.'}
 else if(claim.kind==='playback_verified'&&keys(claim,['kind','value'])&&typeof claim.value==='boolean'){observed=e.data.availabilityVerified;render='The snapshot declares playback verification: '+observed+'.'}
 else if(claim.kind==='contains_entry'&&keys(claim,['kind','country','media','name','value'])&&e.countries.includes(claim.country)&&['tv','radio'].includes(claim.media)&&typeof claim.name==='string'&&claim.name.length>0&&claim.name.length<=120&&typeof claim.value==='boolean'){
  const b=e.data.countries[claim.country][claim.media];
  if(b.status!=='retrieved')return unknown('Source unavailable');
  observed=b.entries.some(x=>x.name===claim.name);
  render='The dated '+claim.country+' '+claim.media+' sample '+(observed?'contains ':'does not contain ')+JSON.stringify(claim.name)+'. This is not a claim about the complete catalogue or real playback.';
 }
 else return unknown('Outside the supported fact grammar; no inference from absence');
 const verdict=observed===claim.value?'SUPPORTED':'CONTRADICTED';
 return {verdict,observed,statement:render,source:e.source,evidenceSha256:e.sha256,generatedAt:e.generatedAt};
}
export function prove(e,claims){
 if(!Array.isArray(claims)||claims.length<1||claims.length>8)throw Error('One to eight typed claims required');
 const results=claims.map(c=>evaluate(e,c));
 return {version:'wordbook-proof-v1',status:results.some(r=>r.verdict==='CONTRADICTED')?'CONTRADICTED':results.every(r=>r.verdict==='SUPPORTED')?'SUPPORTED':'UNKNOWN',results,source:e.source,evidenceSha256:e.sha256,scope:'Exact facts about a dated snapshot, not external-world truth',scientificCertification:false};
}
