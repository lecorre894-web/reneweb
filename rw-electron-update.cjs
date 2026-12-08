'use strict';
/* Resolve Electron's stable npm dist-tag once, pin identical versions in all CI jobs. */
const fs=require('node:fs'),path=require('node:path');
const stable=v=>typeof v==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(v)&&v.split('.').every(x=>Number.isSafeInteger(Number(x)));
function compare(a,b){if(!stable(a)||!stable(b))throw Error('Stable version required');const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i]?1:-1}return 0}
async function resolve(min,fetcher=global.fetch){if(!stable(min))throw Error('Invalid baseline Electron');const r=await fetcher('https://registry.npmjs.org/electron/latest',{redirect:'error',signal:AbortSignal.timeout(20000),headers:{Accept:'application/json'}});if(!r.ok)throw Error('Registry HTTP '+r.status);const j=await r.json();if(j.name!=='electron'||!stable(j.version)||compare(j.version,min)<0)throw Error('Invalid, prerelease or older Electron latest');return j.version}
function pin(file,v){const p=JSON.parse(fs.readFileSync(file,'utf8'));if(!stable(v)||compare(v,p.devDependencies.electron)<0)throw Error('Invalid Electron version or downgrade');p.devDependencies.electron=v;fs.writeFileSync(file,JSON.stringify(p,null,2)+'\n');return v}
function verify(file,installed){const v=JSON.parse(fs.readFileSync(file,'utf8')).devDependencies.electron;if(!stable(v)||installed!==v)throw Error('Electron mismatch: expected '+v+', installed '+installed);return v}
async function main(){const file=path.join(__dirname,'package.json'),p=JSON.parse(fs.readFileSync(file,'utf8'));const mode=process.argv[2];if(mode==='--resolve'){const v=await resolve(p.devDependencies.electron);if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'version='+v+'\n');console.log('Electron stable selected: '+v);return}
 if(mode==='--pin'){console.log('Electron pinned: '+pin(file,process.env.RW_ELECTRON_VERSION||process.argv[3]));return}
 if(mode==='--latest'){console.log('Electron pinned: '+pin(file,await resolve(p.devDependencies.electron)));return}
 if(mode==='--verify'){console.log('Electron installed: '+verify(file,require('electron/package.json').version));return}
 throw Error('Use --resolve, --pin, --latest or --verify')}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={stable,compare,resolve,pin,verify};
