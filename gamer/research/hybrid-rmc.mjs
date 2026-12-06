import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),out=path.resolve('hybrid-rmc-report');await fs.mkdir(out,{recursive:true});
const load=n=>fs.readFile(path.join(here,n),'utf8').then(JSON.parse);
const root=await load('sources.json'),extra=await load('hybrid-extra-index.json'),neo=await load('neo-inventory.json'),nes=await load('nes-inventory.json');
const sources=[];for(const s of root.sources){const j=await load(s.inventory);sources.push({repository:j.repository,commit:j.commit,files:j.candidates})}
sources.push(...extra,{repository:neo.repository,commit:neo.commit,files:neo.files},nes.archive);
const entries=[];for(const s of sources)for(const f of s.files){if(!/^[a-f0-9]{40}$/.test(f.gitBlob))throw Error('Missing blob '+f.path);entries.push({...f,repository:s.repository,revision:s.commit,mode:'RMC',approved:false})}
const counts={sources:sources.length,references:entries.length,unique:new Set(entries.map(f=>f.gitBlob)).size,approved:0};
await fs.writeFile(path.join(out,'rmc.json'),JSON.stringify({counts,entries},null,2));console.log('RG_HYBRID_RMC '+JSON.stringify(counts));