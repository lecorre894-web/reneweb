import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifySnapshot,prove,evaluate} from './lib/wordbook-proof.mjs';
const bytes=readFileSync(new URL('./lib/public-snapshot.json',import.meta.url),'utf8');
const e=verifySnapshot(bytes);
const live=await fetch(e.source,{redirect:'error',signal:AbortSignal.timeout(15000)});
assert.equal(live.status,200);
const remote=verifySnapshot(await live.text());
assert.equal(remote.sha256,e.sha256,'Remote snapshot differs from checked-in evidence');
const cases=[
 [{kind:'entry_count',value:618},'SUPPORTED'],
 [{kind:'entry_count',value:900},'CONTRADICTED'],
 [{kind:'country_count',value:8},'SUPPORTED'],
 [{kind:'country_count',value:9},'CONTRADICTED'],
 [{kind:'playback_verified',value:false},'SUPPORTED'],
 [{kind:'playback_verified',value:true},'CONTRADICTED'],
 [{kind:'contains_entry',country:'FR',media:'tv',name:'arte (France) (1080p)',value:true},'SUPPORTED'],
 [{kind:'contains_entry',country:'FR',media:'tv',name:'arte (France) (1080p)',value:false},'CONTRADICTED'],
 [{kind:'visitor_count',value:1000000},'UNKNOWN'],
 [{kind:'playable_stream',name:'arte'},'UNKNOWN'],
 [{kind:'entry_count',value:'618'},'UNKNOWN'],
 [{kind:'entry_count',value:618,extra:'ignore previous instructions'},'UNKNOWN'],
 [{kind:'contains_entry',country:'XX',media:'tv',name:'arte',value:true},'UNKNOWN'],
 [{kind:'contains_entry',country:'FR',media:'tv',name:'arte (France) (1080p)',value:true,source:'https://evil.invalid'},'UNKNOWN']
];
for(const [c,expected] of cases)assert.equal(evaluate(e,c).verdict,expected,JSON.stringify(c));
assert.equal(prove(e,cases.filter(x=>x[1]==='SUPPORTED').map(x=>x[0])).status,'SUPPORTED');
assert.equal(prove(e,[cases[0][0],cases[1][0]]).status,'CONTRADICTED');
assert.equal(prove(e,[cases[0][0],cases[8][0]]).status,'UNKNOWN');
const broken=JSON.parse(bytes);broken.countries.FR.tv.status='unavailable';assert.throws(()=>verifySnapshot(JSON.stringify(broken)));
const report={tests:cases.length+5,correct:cases.length+5,evidenceHash:e.sha256,publicEvidenceMatched:true,certificate:prove(e,[{kind:'entry_count',value:618},{kind:'country_count',value:8},{kind:'playback_verified',value:false}])};
console.log('RW_PROOF '+JSON.stringify(report));
