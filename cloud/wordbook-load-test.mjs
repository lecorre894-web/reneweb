// Load test of pure read operations; no production traffic or database mutations.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {executePublic} from './api/public-mcp.mjs';
import {normalize} from './lib/wordbook.mjs';
import {createHash} from 'node:crypto';
const countries=['FR','GB','US','DE','ES','IT','PT','JP'];
const n=100000;
const times=[];let total=0;let failures=0;
const start=performance.now();
for(let i=0;i<n;i++){
 const before=performance.now();
 try{
  const c=countries[i%countries.length];
  const r=executePublic('reneweb_public_catalog_search',{country:c,q:i%3===0?'':i%3===1?'a':'radio',type:'all'});
  assert.equal(r.country,c);assert.ok(r.entries.length<=60);total+=r.entries.length;
  if(i%10===0)normalize({title:'Public reference',summary:'A public factual reference for documentation.',source_url:'https://www.iana.org/domains/reserved',language:'en'});
 }catch{failures++}
 times.push(performance.now()-before);
}
const elapsed=performance.now()-start;
times.sort((a,b)=>a-b);
const digest=createHash('sha256').update(JSON.stringify({n,total,failures})).digest('hex');
console.log('RW_LOAD '+JSON.stringify({scope:'in-process public snapshot queries; not HTTP or database',operations:n,elapsedMs:elapsed,operationsPerSecond:n*1000/elapsed,p50Ms:times[Math.floor(n*.5)],p95Ms:times[Math.floor(n*.95)],p99Ms:times[Math.floor(n*.99)],failures,total,digest}));
assert.equal(failures,0);
