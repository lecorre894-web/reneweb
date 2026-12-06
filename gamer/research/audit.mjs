// Read-only collection of public homebrew metadata. No ROM binaries fetched or distributed.
import {readFile,mkdir,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),{sources,summary}=JSON.parse(await readFile(path.join(here,'sources.json'),'utf8'));
const temp=await mkdtemp(path.join(tmpdir(),'rg-rom-audit-')),out=path.resolve('gamer-research-report');await mkdir(out,{recursive:true});
const git=(cwd,...args)=>execFileSync('git',args,{cwd,stdio:['ignore','pipe','pipe'],maxBuffer:32*1024*1024,timeout:180000});
const licenseOk=/^(MIT|BSD(?:-2-Clause|-3-Clause)?|Zlib|Apache-2\.0|ISC|Unlicense|CC0(?:-1\.0)?|GPL(?:-2\.0|-3\.0)(?:-only|-or-later)?|MPL-2\.0)$/i;
const rows=[],errors=[],seen=new Set();let duplicates=0;
try{
 for(const source of sources){
  const inv=JSON.parse(await readFile(path.join(here,source.inventory),'utf8'));
  const dir=path.join(temp,source.inventory.replace('.json',''));await mkdir(dir);
  if(inv.metadata.length){
   try{
    git(dir,'init','-q');git(dir,'remote','add','origin','https://github.com/'+source.repository+'.git');
    git(dir,'-c','protocol.version=2','fetch','--depth=1','--filter=blob:none','origin',source.commit);
    git(dir,'sparse-checkout','init','--no-cone');
    git(dir,'sparse-checkout','set','--no-cone','/entries/*/game.json');
    git(dir,'checkout','--detach','FETCH_HEAD');
    if(git(dir,'rev-parse','HEAD').toString().trim()!==source.commit)throw Error('Unexpected source commit');
   }catch(e){errors.push({source:source.repository,error:String(e.message)});continue}
  }
  const byEntry=new Map();for(const candidate of inv.candidates){
   const parts=candidate.path.split('/');if(parts[0]==='entries'&&parts.length>=3){const key=parts.slice(0,2).join('/');if(!byEntry.has(key))byEntry.set(key,[]);byEntry.get(key).push(candidate)}
  }
  for(const name of inv.metadata){
   try{
    const g=JSON.parse(await readFile(path.join(dir,name),'utf8')),key=name.slice(0,-10),files=byEntry.get(key)||[];
    const declared=typeof g.license==='string'?g.license.trim():null,repo=typeof g.repository==='string'?g.repository:null;
    const type=g.typetag||null;
    const playable=(Array.isArray(g.files)?g.files:[]).filter(f=>f?.playable===true&&typeof f.filename==='string').map(f=>f.filename);
    const matches=files.filter(f=>playable.some(n=>f.path===key+'/'+n));
    for(const f of matches){if(seen.has(f.gitBlob))duplicates++;seen.add(f.gitBlob)}
    const status=type!=='game'?'NON_GAME_OR_UNKNOWN':!matches.length?'NO_MATCHING_PLAYABLE_FILE':!declared?'LICENSE_UNKNOWN':!licenseOk.test(declared)?'LICENSE_REVIEW':!repo?'AUTHOR_SOURCE_REQUIRED':'CANDIDATE_LICENSE_DECLARED';
    rows.push({source:source.repository,commit:source.commit,entry:name,title:g.title,platform:g.platform,developer:g.developer,type,declaredLicense:declared,authorRepository:repo,matchingFiles:matches,status,approved:false});
   }catch(e){errors.push({source:source.repository,entry:name,error:String(e.message)})}
  }
  if(!inv.metadata.length)for(const f of inv.candidates){if(seen.has(f.gitBlob))duplicates++;seen.add(f.gitBlob);rows.push({source:source.repository,commit:source.commit,file:f.path,gitBlob:f.gitBlob,status:'AUTHOR_AND_LICENSE_REVIEW',approved:false})}
 }
 const totals={inventory:summary,rows:rows.length,duplicateMatches:duplicates,errors:errors.length,byStatus:{},byPlatform:{},approved:0};
 for(const r of rows){totals.byStatus[r.status]=(totals.byStatus[r.status]||0)+1;const platform=r.platform||'UNKNOWN';totals.byPlatform[platform]=(totals.byPlatform[platform]||0)+1}
 await writeFile(path.join(out,'audit.json'),JSON.stringify({totals,rows,errors},null,2));
 await writeFile(path.join(out,'summary.json'),JSON.stringify(totals,null,2));console.log('RG_ROM_RESEARCH '+JSON.stringify(totals));
 if(errors.length)process.exitCode=1;
}finally{await rm(temp,{recursive:true,force:true})}
