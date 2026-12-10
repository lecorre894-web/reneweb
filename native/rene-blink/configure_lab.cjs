'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function configure(root,dist,output){
 const file=path.join(root,'package.json'),mainFile=path.join(root,'main.js');
 const p=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.equal(p.version,'9.2.4');assert.equal(p.devDependencies.electron,'45.6.1');
 assert.ok(path.isAbsolute(dist)&&fs.statSync(dist).isDirectory());
 assert.ok(path.isAbsolute(output));
 p.name='rene-web-blink-lab';p.productName='Rene Web Blink Lab';
 p.build.appId='org.reneweb.blink.lab';p.build.productName=p.productName;
 p.build.electronDist=dist;p.build.electronVersion=p.devDependencies.electron;
 p.build.directories={...p.build.directories,output};
 p.build.win.target=['dir'];p.build.files.push('!native/**');
 delete p.build.publish;delete p.build.nsis;
 const main=fs.readFileSync(mainFile,'utf8');
 const guard="if(!app.isPackaged||global.RW_ZS)return;let U;";
 assert.equal(main.split(guard).length,2,'Updater guard changed');
 fs.writeFileSync(mainFile,main.replace(guard,"if(true)return;let U;"));
 fs.writeFileSync(file,JSON.stringify(p,null,2)+'\n');
}
if(require.main===module)configure(...process.argv.slice(2));
module.exports={configure};
