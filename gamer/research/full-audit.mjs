import fs from 'node:fs/promises';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),systems=require('../systems.js'),config=JSON.parse(await fs.readFile(new URL('./multiconsole-config.json',import.meta.url))),catalog=require('../rom-library.json');
assert.equal(systems.length,31);assert.equal(new Set(systems.map(s=>s.id)).size,31);assert.deepEqual([...systems.map(s=>s.id)].sort(),[...config.map(s=>s.id)].sort());
const out='full-audit-report';await fs.mkdir(out,{recursive:true});
const installed=['fceumm','gambatte','stella2014','fbneo','pcsx_rearmed','snes9x','genesis_plus_gx','mgba'];
async function get(path){const r=await fetch('https://api.github.com/'+path,{headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+process.env.GH_TOKEN},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
async function inspect(s){const c=config.find(c=>c.id===s.id),row={id:s.id,name:s.name,configuredCore:s.core,nativeRoute:s.native,extensions:s.extensions,upstream:c.engineRepo,coreInLabInstaller:installed.includes(s.core),engineMetadata:'NOT_CHECKED',engineExecution:'NOT_RUN_IN_THIS_JOB',gameExecution:'NOT_RUN_IN_THIS_JOB',distribution:'NOT_APPROVED'};
if(!c.engineRepo){row.engineMetadata='NO_ENGINE_CONFIGURED';return row}
try{const m=await get('repos/'+c.engineRepo),rev=await get('repos/'+c.engineRepo+'/commits/'+encodeURIComponent(m.default_branch));row.engineMetadata='UPSTREAM_PINNED';row.engineCommit=rev.sha;row.license=m.license?.spdx_id??null;row.archived=m.archived;row.upstreamUrl=m.html_url}catch(e){row.engineMetadata='UPSTREAM_REVIEW';row.reason=e.message}return row}
const rows=[];for(let i=0;i<systems.length;i+=4)rows.push(...await Promise.all(systems.slice(i,i+4).map(inspect)));
const gameRows=catalog.map(g=>({title:g.title,platform:g.system,sha256:g.sha256,source:g.url,licenseDeclared:g.license,execution:'SEPARATE_JOB',distribution:'NO_NEW_APPROVAL'}));
const summary={platforms:rows.length,upstreamPinned:rows.filter(r=>r.engineMetadata==='UPSTREAM_PINNED').length,noEngine:rows.filter(r=>r.engineMetadata==='NO_ENGINE_CONFIGURED').length,upstreamReview:rows.filter(r=>r.engineMetadata==='UPSTREAM_REVIEW').length,coreInLabInstaller:rows.filter(r=>r.coreInLabInstaller).length,approved:0};
await fs.writeFile(out+'/platforms.json',JSON.stringify({summary,rows,gameRows},null,2));
for(const r of rows)console.log('RG_PLATFORM '+JSON.stringify(r));console.log('RG_FULL_AUDIT '+JSON.stringify(summary));
