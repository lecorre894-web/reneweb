// Isolated test installation of pinned upstream packages. No game downloads.
import {mkdir,readFile,writeFile,readdir,cp,stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join,resolve,basename,dirname} from 'node:path';
import {createHash} from 'node:crypto';
const version='4.2.3',cores=['fceumm','gambatte','stella2014','fbneo','pcsx_rearmed','snes9x','genesis_plus_gx','mgba'];
const arg=process.argv.indexOf('--destination');
if(arg>=0&&!process.argv.includes('--accept-licenses'))throw Error('Read gamer/THIRD_PARTY.md and pass --accept-licenses for your own installation');
if(arg>=0&&!process.argv[arg+1])throw Error('Destination missing');
const base=resolve(arg>=0?process.argv[arg+1]:'gamer/vendor'),temp=resolve('.gamer-install');
function packNpm(args){if(process.platform==='win32'){const cli=join(dirname(process.execPath),'node_modules','npm','bin','npm-cli.js');return execFileSync(process.execPath,[cli,...args],{encoding:'utf8'})}return execFileSync('npm',args,{encoding:'utf8'})}
await mkdir(temp,{recursive:true});await mkdir(join(base,'data','cores'),{recursive:true});
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else if(e.isFile())out.push(p)}return out}
const receipts=[];
for(const name of ['emulatorjs',...cores.map(c=>'core-'+c)]){
 const spec='@emulatorjs/'+name+'@'+version;
 const pack=JSON.parse(packNpm(['pack',spec,'--ignore-scripts','--json','--pack-destination',temp]))[0];
 const archive=join(temp,pack.filename),bytes=await readFile(archive),integrity='sha512-'+createHash('sha512').update(bytes).digest('base64');
 if(integrity!==pack.integrity)throw Error('Integrity mismatch');
 const dest=join(temp,name);await mkdir(dest,{recursive:true});execFileSync('tar',['-xzf',archive,'-C',dest]);
 const files=await walk(join(dest,'package'));
 if(name==='emulatorjs'){const loader=files.find(p=>basename(p)==='loader.js');if(!loader)throw Error('Loader missing');await cp(join(loader,'..'),join(base,'data'),{recursive:true})}
 else{const core=name.slice(5),matches=files.filter(p=>basename(p).startsWith(core+'-')&&p.endsWith('.data'));if(!matches.length)throw Error('Core data missing '+core);for(const p of matches)await cp(p,join(base,'data','cores',basename(p)))}
 const licenses=files.filter(p=>/^(license|copying|notice)(\.|$)/i.test(basename(p)));await mkdir(join(base,'licenses',name),{recursive:true});for(const [i,p] of licenses.entries())await cp(p,join(base,'licenses',name,i+'-'+basename(p)));
 receipts.push({spec,integrity,bytes:bytes.length,licenses:licenses.length});console.log('RG_INSTALLED '+JSON.stringify(receipts.at(-1)));
}
await writeFile(join(base,'manifest.json'),JSON.stringify({version,cores,receipts},null,2));
console.log('RG_INSTALL_PASS '+JSON.stringify({cores,version,scope:'test-only; upstream license and redistribution review required'}));
