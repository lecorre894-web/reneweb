// Phase 2: author-provenance checks; quarantine only, never automatic publication.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const out=path.resolve('gamer-research-report');
const audit=JSON.parse(await readFile(path.join(out,'audit.json'),'utf8'));
const candidates=audit.rows.filter(r=>r.status==='CANDIDATE_LICENSE_DECLARED');
const token=process.env.GH_TOKEN;
const sha256=b=>createHash('sha256').update(b).digest('hex');
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const memo=new Map();
async function api(route){
 const url='https://api.github.com/'+route;
 if(!memo.has(url))memo.set(url,(async()=>{const r=await fetch(url,{headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(token?{Authorization:'Bearer '+token}:{})},signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('GitHub API '+r.status);return r.json()})());
 return memo.get(url);
}
function repoName(url){try{const u=new URL(url);if(u.protocol!=='https:'||u.hostname!=='github.com'||u.username||u.password)return null;const p=u.pathname.replace(/\/$/,'').replace(/\.git$/,'');return /^\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(p)?p.slice(1):null}catch{return null}}
const normalize=s=>String(s||'').trim().toLowerCase();
function validateFormat(b,ext){
 if(ext==='nes')return b.length>=16&&b.subarray(0,4).equals(Buffer.from([0x4e,0x45,0x53,0x1a]))&&(b[4]>0||b[5]>0);
 if(['gb','gbc','cgb'].includes(ext)){if(b.length<32768||b.length%16384!==0)return false;let sum=0;for(let i=0x134;i<=0x14c;i++)sum=(sum-b[i]-1)&255;return sum===b[0x14d]}
 if(ext==='gba'){if(b.length<192||b[0xb2]!==0x96)return false;let sum=0;for(let i=0xa0;i<=0xbc;i++)sum=(sum-b[i])&255;return ((sum-0x19)&255)===b[0xbd]}
 return false;
}
async function raw(repo,commit,p,size){
 if(!/^[a-f0-9]{40}$/.test(commit)||size<1||size>32*1024*1024)throw Error('Unsupported file size or revision');
 const url='https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+p.split('/').map(encodeURIComponent).join('/');
 const r=await fetch(url,{signal:AbortSignal.timeout(60000)});if(!r.ok||!r.body)throw Error('Official file '+r.status);
 const chunks=[];let n=0;for await(const c of r.body){n+=c.byteLength;if(n>size)throw Error('Size exceeded');chunks.push(Buffer.from(c))}
 if(n!==size)throw Error('Size mismatch');return Buffer.concat(chunks);
}
async function check(row){
 const result={title:row.title,platform:row.platform,author:row.developer,declaredLicense:row.declaredLicense,authorRepository:row.authorRepository,source:row.source,entry:row.entry,status:'AUTHOR_REVIEW',files:[],approved:false};
 const repo=repoName(row.authorRepository);if(!repo){result.status='NON_GITHUB_OR_COMPLEX_AUTHOR_URL';return result}
 try{
 const project=await api('repos/'+repo);
 result.authorLicense=project.license?.spdx_id||null;result.authorUrl=project.html_url;
 if(normalize(result.authorLicense)!==normalize(row.declaredLicense)){result.status='AUTHOR_LICENSE_MISMATCH_OR_UNKNOWN';return result}
 const commit=(await api('repos/'+repo+'/commits/'+encodeURIComponent(project.default_branch))).sha;
 result.authorCommit=commit;
 const [tree,license]=await Promise.all([api('repos/'+repo+'/git/trees/'+commit+'?recursive=1'),api('repos/'+repo+'/license?ref='+commit)]);
 if(!license.content||license.encoding!=='base64')throw Error('No license text');
 const licenseBytes=Buffer.from(license.content,'base64');result.licenseFile=license.path;result.licenseSha256=sha256(licenseBytes);
 if(tree.truncated){result.status='AUTHOR_TREE_TRUNCATED';return result}
 for(const f of row.matchingFiles){
  const ext=f.path.split('.').pop().toLowerCase();
  if(!['nes','gb','gbc','cgb','gba'].includes(ext)){result.files.push({catalogFile:f.path,status:'FORMAT_REVIEW'});continue}
  const source=tree.tree.find(x=>x.type==='blob'&&x.sha===f.gitBlob&&x.size===f.size);
  if(!source){result.files.push({catalogFile:f.path,status:'NO_IDENTICAL_AUTHOR_BLOB'});continue}
  try{
   const bytes=await raw(repo,commit,source.path,source.size);
   if(gitBlob(bytes)!==f.gitBlob||!validateFormat(bytes,ext))throw Error('Blob or format mismatch');
   result.files.push({catalogFile:f.path,authorFile:source.path,bytes:bytes.length,sha256:sha256(bytes),gitBlob:f.gitBlob,status:'AUTHOR_BINARY_AND_HEADER_VERIFIED'});
  }catch(e){result.files.push({catalogFile:f.path,status:'BINARY_REVIEW',reason:String(e.message)})}
 }
 result.status=result.files.some(f=>f.status==='AUTHOR_BINARY_AND_HEADER_VERIFIED')?'AUTHOR_BINARY_VERIFIED_ASSET_LICENSE_REVIEW_REQUIRED':'AUTHOR_LICENSE_CONFIRMED_BINARY_UNCONFIRMED';
 }catch(e){result.status='AUTHOR_CHECK_INCOMPLETE';result.reason=String(e.message)}
 return result;
}
const results=[];
for(let i=0;i<candidates.length;i+=4)results.push(...await Promise.all(candidates.slice(i,i+4).map(check)));
const totals={candidates:candidates.length,byStatus:{},binaryMatches:0,approved:0};
for(const r of results){totals.byStatus[r.status]=(totals.byStatus[r.status]||0)+1;totals.binaryMatches+=r.files.filter(f=>f.status==='AUTHOR_BINARY_AND_HEADER_VERIFIED').length}
await writeFile(path.join(out,'author-audit.json'),JSON.stringify({totals,results},null,2));
console.log('RG_AUTHOR_AUDIT '+JSON.stringify(totals));
for(const r of results)console.log('RG_AUTHOR_ROW '+JSON.stringify({title:r.title,platform:r.platform,authorLicense:r.authorLicense||null,status:r.status,repo:r.authorUrl||r.authorRepository,files:r.files.filter(f=>f.status==='AUTHOR_BINARY_AND_HEADER_VERIFIED').map(f=>({path:f.authorFile,sha256:f.sha256,bytes:f.bytes}))}));
