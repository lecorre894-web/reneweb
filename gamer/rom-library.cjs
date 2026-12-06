/* Official homebrew releases, local installation, no commercial ROMs. */
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),catalog=require('./rom-library.json');
const licenseFile=path.join(__dirname,'rom-library-license.txt');
function verify(b,g){return b.length===g.size&&crypto.createHash('sha256').update(b).digest('hex')===g.sha256}
async function installGame(root,id,fetcher=fetch){
 const g=catalog.find(g=>g.file===id);if(!g)throw Error('Jeu inconnu');
 const dir=path.join(root,'homebrew','megadrive');await fs.mkdir(dir,{recursive:true});
 const file=path.join(dir,g.file);try{if(verify(await fs.readFile(file),g)){await fs.copyFile(licenseFile,path.join(dir,'LICENSE-Luis-Montes.txt'));return file}}catch(e){if(e.code!=='ENOENT')throw e}
 const r=await fetcher(g.url,{redirect:'follow',signal:AbortSignal.timeout(60000)});if(!r.ok||!r.body)throw Error('Source officielle indisponible : '+r.status);
 const chunks=[];let total=0;for await(const c of r.body){total+=c.byteLength;if(total>g.size)throw Error('ROM trop volumineuse');chunks.push(Buffer.from(c))}
 const b=Buffer.concat(chunks);if(!verify(b,g))throw Error('Intégrité de la ROM incorrecte');
 const temp=await fs.mkdtemp(path.join(dir,'.rom-'));try{const p=path.join(temp,g.file);await fs.writeFile(p,b);await fs.copyFile(licenseFile,path.join(dir,'LICENSE-Luis-Montes.txt'));await fs.rename(p,file);return file}finally{await fs.rm(temp,{recursive:true,force:true})}
}
module.exports={catalog,verify,installGame};
