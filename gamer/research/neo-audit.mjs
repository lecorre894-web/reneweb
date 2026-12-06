// Neo Geo official author files: bulk download into temporary quarantine, inspect .neo structure.
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),inv=JSON.parse(await readFile(path.join(here,'neo-inventory.json'),'utf8'));
const temp=await mkdtemp(path.join(tmpdir(),'rg-neo-')),out=path.resolve('neo-research-report');await mkdir(out,{recursive:true});
const unique=[...new Map(inv.files.map(f=>[f.gitBlob,f])).values()];
function parseNeo(b){
 if(b.length<4096||!b.subarray(0,4).equals(Buffer.from([78,69,79,1])))throw Error('NEO magic mismatch');
 const sizes=Array.from({length:6},(_,i)=>b.readUInt32LE(4+i*4));const expected=4096+sizes.reduce((a,b)=>a+b,0);
 if(!sizes[0]||!sizes[1]||!sizes[2]||!sizes[5]||expected!==b.length)throw Error('Inconsistent P/S/M/V1/V2/C sizes: '+expected+' != '+b.length);
 const field=(i,n)=>b.subarray(i,i+n).toString('utf8').split('\0')[0].trim();
 return {sizes:{P:sizes[0],S:sizes[1],M1:sizes[2],V1:sizes[3],V2:sizes[4],C:sizes[5]},year:b.readUInt32LE(28),ngh:b.readUInt32LE(40),title:field(44,33),manufacturer:field(77,17)}
}
async function check(f){
 try{
 const url='https://raw.githubusercontent.com/'+inv.repository+'/'+inv.commit+'/'+f.path.split('/').map(encodeURIComponent).join('/');
 const response=await fetch(url,{signal:AbortSignal.timeout(180000)});if(!response.ok||!response.body)throw Error('HTTP '+response.status);
 let total=0;const chunks=[];for await(const chunk of response.body){total+=chunk.byteLength;if(total>f.size)throw Error('Unexpected length');chunks.push(Buffer.from(chunk))}
 const b=Buffer.concat(chunks);if(b.length!==f.size)throw Error('Size mismatch');
 const blob=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(blob!==f.gitBlob)throw Error('Git blob mismatch');
 const sha256=createHash('sha256').update(b).digest('hex'),header=parseNeo(b);
 const local=path.join(temp,f.gitBlob+'.neo');await writeFile(local,b);await rm(local);
 return {...f,sha256,header,status:'BINARY_AND_LAYOUT_VERIFIED',approved:false};
 }catch(e){return {...f,status:'REVIEW',reason:String(e.message),approved:false}}
}
try{
 const results=[];
 for(let i=0;i<unique.length;i+=4){const batch=await Promise.all(unique.slice(i,i+4).map(check));results.push(...batch);for(const r of batch)console.log('RG_NEO_ROW '+JSON.stringify({file:r.path,status:r.status,sha256:r.sha256,reason:r.reason}))}
 const verified=results.filter(r=>r.status==='BINARY_AND_LAYOUT_VERIFIED');
 const summary={indexed:inv.files.length,unique:unique.length,projects:inv.projects.length,verified:verified.length,bytesVerified:verified.reduce((s,r)=>s+r.size,0),review:unique.length-verified.length,approved:0,emulationTested:0};
 await writeFile(path.join(out,'neo-audit.json'),JSON.stringify({summary,inventory:inv,results},null,2));console.log('RG_NEO_AUDIT '+JSON.stringify(summary));if(summary.review)process.exitCode=1;
}finally{await rm(temp,{recursive:true,force:true})}
