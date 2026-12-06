// Bulk discovery / author provenance / ROM structure; quarantined evidence, no native execution or publication.
import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),systems=JSON.parse(await fs.readFile(path.join(here,'multiconsole-config.json'),'utf8'));
const index=Number(process.argv[2]);if(!Number.isInteger(index)||index<0||index>=6)throw Error('group 0..5 required');
const group=systems.filter((s,i)=>i%6===index),out=path.resolve('hybrid-standard-report');await fs.mkdir(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const good=/^(MIT|BSD-[23]-Clause|Zlib|Apache-2\.0|ISC|Unlicense|CC0-1\.0|GPL-[23]\.0(?:-only|-or-later)?|MPL-2\.0)$/i;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),memo=new Map();
async function api(route){
 if(!memo.has(route))memo.set(route,(async()=>{for(let i=0;i<3;i++){const r=await fetch('https://api.github.com/'+route,{headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+process.env.GH_TOKEN},signal:AbortSignal.timeout(30000)});if(r.ok)return r.json();if((r.status===403||r.status===429)&&i<2){await sleep(65000);continue}throw Error('GitHub API '+r.status)} })());
 return memo.get(route);
}
function format(b,e){
 const magic=(s,o=0)=>b.subarray(o,o+s.length).equals(Buffer.from(s,'latin1'));
 if(e==='nes')return b.length>=16&&magic('NES\x1a')?'INES_HEADER_PASS':'FORMAT_REVIEW';
 if(['gb','gbc'].includes(e)){if(b.length<32768||b.length%16384)return 'FORMAT_REVIEW';let n=0;for(let i=0x134;i<=0x14c;i++)n=(n-b[i]-1)&255;return n===b[0x14d]?'GB_HEADER_CHECKSUM_PASS':'FORMAT_REVIEW'}
 if(e==='gba'){if(b.length<192||b[0xb2]!==0x96)return 'FORMAT_REVIEW';let n=0;for(let i=0xa0;i<=0xbc;i++)n=(n-b[i])&255;return ((n-0x19)&255)===b[0xbd]?'GBA_HEADER_CHECKSUM_PASS':'FORMAT_REVIEW'}
 if(e==='neo'){if(b.length<4096||!magic('NEO\x01'))return 'FORMAT_REVIEW';const n=Array.from({length:6},(_,i)=>b.readUInt32LE(4+i*4));return n[0]&&n[1]&&n[2]&&n[5]&&4096+n.reduce((a,b)=>a+b,0)===b.length?'NEO_LAYOUT_PASS':'FORMAT_REVIEW'}
 if(['md','gen'].includes(e))return b.length>=512&&magic('SEGA',0x100)?'GENESIS_HEADER_PASS':'FORMAT_REVIEW';
 if(e==='lnx')return b.length>=64&&magic('LYNX')?'LYNX_HEADER_PASS':'FORMAT_REVIEW';
 if(e==='a78')return b.length>=128&&magic('ATARI7800',1)?'A78_HEADER_PASS':'FORMAT_REVIEW';
 if(e==='exe'||e==='ps-exe')return magic('PS-X EXE')?'PSX_HEADER_PASS':'FORMAT_REVIEW';
 if(e==='elf')return magic('\x7fELF')?'ELF_HEADER_ONLY':'FORMAT_REVIEW';
 if(e==='pbp')return magic('\x00PBP')?'PBP_HEADER_ONLY':'FORMAT_REVIEW';
 if(e==='xbe')return magic('XBEH')?'XBE_HEADER_ONLY':'FORMAT_REVIEW';
 if(e==='xex')return magic('XEX2')||magic('XEX1')?'XEX_HEADER_ONLY':'FORMAT_REVIEW';
 if(e==='tzx')return magic('ZXTape!\x1a')?'TZX_HEADER_PASS':'FORMAT_REVIEW';
 if(e==='chd')return magic('MComprHD')?'CHD_HEADER_ONLY':'FORMAT_REVIEW';
 if(e==='sfc'||e==='smc'){let skip=b.length%1024===512?512:0;for(const h of [0x7fc0,0xffc0,0x40ffc0]){const i=h+skip;if(i+32<=b.length&&(b.readUInt16LE(i+28)^b.readUInt16LE(i+30))===65535&&b.readUInt16LE(i+30)!==0)return 'SNES_HEADER_CHECKSUM_PAIR_PASS'}return 'FORMAT_REVIEW'}
 return 'UNRECOGNIZED_LAYOUT_HASH_ONLY';
}
const archive=new Set(['zip','vpk','iso','chd','cue','cso','pkg','appx','msix','self']);
async function readBinary(repo,rev,f){
 const r=await fetch('https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+f.path.split('/').map(encodeURIComponent).join('/'),{signal:AbortSignal.timeout(60000)});if(!r.ok||!r.body)throw Error('HTTP '+r.status);
 let n=0;const chunks=[];for await(const c of r.body){n+=c.byteLength;if(n>f.size)throw Error('size exceeded');chunks.push(Buffer.from(c))}
 const b=Buffer.concat(chunks);if(n!==f.size||blob(b)!==f.sha)throw Error('git blob mismatch');return b;
}
async function inspect(system){
 const row={...system,engine:null,repositories:[],files:[],status:'RESEARCH_ONLY',approved:0,errors:[]};
 if(system.engineRepo){try{const e=await api('repos/'+system.engineRepo);const rev=(await api('repos/'+system.engineRepo+'/commits/'+encodeURIComponent(e.default_branch))).sha;row.engine={repo:e.full_name,revision:rev,license:e.license?.spdx_id||null,status:'SOURCE_IDENTIFIED_NOT_COMPILED'}}catch(e){row.engine={repo:system.engineRepo,status:'ENGINE_REVIEW',error:String(e.message)}}}else row.engine={status:'NO_VALIDATED_ENGINE_SELECTED'};
 try{
 // Search all platforms even if no usable results. Query targets original homebrew, not commercial ROM sets.
 const aliases=JSON.parse(await fs.readFile(path.join(here,'hybrid-aliases.json'),'utf8'))[system.id]||[system.search];
 const matches=[];row.queryResults=[];for(const alias of aliases){try{const q='"'+alias+'" homebrew game fork:false archived:false';const search=await api('search/repositories?q='+encodeURIComponent(q)+'&sort=stars&per_page=12');matches.push(...(search.items||[]));row.queryResults.push({q,total:search.total_count,incomplete:search.incomplete_results});}catch(e){row.errors.push(String(e.message))}await sleep(2500)}
 const repos=[...new Map(matches.map(r=>[r.full_name.toLowerCase(),r])).values()];row.searchTotal=null;row.searchIncomplete=row.queryResults.some(x=>x.incomplete);row.indexed=0;
 let remaining=64*1024*1024;
 for(const r of repos){
  const rr={repo:r.full_name,declaredLicense:r.license?.spdx_id||null,status:'LICENSE_OR_AUTHOR_REVIEW',files:0};
  row.repositories.push(rr);
  // Only author source repositories with explicitly free license; do not download collections or emulators.
  if(!good.test(rr.declaredLicense||'')||/collection|romset|rom pack|archive of|emulator|bios|firmware|sdk|toolchain|database|preservation|dump/i.test((r.name||'')+' '+(r.description||'')))continue;
  try{
   const rev=(await api('repos/'+r.full_name+'/commits/'+encodeURIComponent(r.default_branch))).sha;
   const [t,l]=await Promise.all([api('repos/'+r.full_name+'/git/trees/'+rev+'?recursive=1'),api('repos/'+r.full_name+'/license?ref='+rev)]);
   if(t.truncated||!l.content)throw Error('Incomplete tree or license');
   rr.revision=rev;rr.licenseSha256=sha(Buffer.from(l.content,'base64'));rr.status='DECLARED_LICENSE_AUTHOR_ASSETS_REVIEW_REQUIRED';
   const found=t.tree.filter(f=>f.type==='blob'&&system.extensions.includes(f.path.split('.').pop().toLowerCase())&&f.size>0);
   rr.files=found.length;row.indexed+=found.length;
   for(const f of found.slice(0,12)){
    const ext=f.path.split('.').pop().toLowerCase(),item={repo:r.full_name,revision:rev,path:f.path,size:f.size,gitBlob:f.sha,status:'CANDIDATE',approved:false};
    row.files.push(item);
    if(archive.has(ext)||f.size>16*1024*1024||f.size>remaining){item.status='ARCHIVE_OR_SIZE_REVIEW';continue}
    if(/(^|\/)(bios|firmware|commercial|testroms|romset|third_party|vendor|deps)(\/|$)/i.test(f.path)){item.status='PROVENANCE_REVIEW';continue}
    remaining-=f.size;
    try{const b=await readBinary(r.full_name,rev,f);item.sha256=sha(b);item.layout=format(b,ext);item.status='HASH_VERIFIED';item.execution='NOT_TESTED'}catch(e){item.status='DOWNLOAD_REVIEW';item.error=String(e.message)}
   }
   if(found.length>12)rr.unprocessed=found.length-12;
  }catch(e){rr.status='REPOSITORY_REVIEW';rr.error=String(e.message)}
 }
 }catch(e){row.errors.push(String(e.message));row.status='SEARCH_INCOMPLETE'}
 const stats={id:system.id,searchTotal:row.searchTotal??null,repos:row.repositories.length,indexed:row.indexed||0,downloaded:row.files.filter(f=>f.status==='HASH_VERIFIED').length,headerPass:row.files.filter(f=>/_PASS$/.test(f.layout||'')).length,engine:row.engine.status,errors:row.errors.length,approved:0};
 await fs.writeFile(path.join(out,system.id+'.json'),JSON.stringify({stats,row},null,2));console.log('RG_HYBRID_STANDARD '+JSON.stringify(stats));
 return stats;
}
const results=[];for(const s of group){results.push(await inspect(s));await sleep(2500)}
await fs.writeFile(path.join(out,'group-'+index+'.json'),JSON.stringify(results,null,2));
