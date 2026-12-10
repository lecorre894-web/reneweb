'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {configure}=require('./configure_lab.cjs');
test('native lab uses explicit distribution and cannot update production',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'rene-lab-'));
 try{
 const dist=path.join(root,'engine');fs.mkdirSync(dist);
 fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({name:'rene-web',version:'9.2.4',devDependencies:{electron:'45.6.1'},build:{win:{},files:[],publish:{provider:'github'},nsis:{}}}));
 fs.writeFileSync(path.join(root,'main.js'),"if(!app.isPackaged||global.RW_ZS)return;let U;");
 configure(root,dist,path.join(root,'out'));
 const p=JSON.parse(fs.readFileSync(path.join(root,'package.json')));
 a.equal(p.build.electronDist,dist);a.equal(p.build.appId,'org.reneweb.blink.lab');a.equal(p.build.publish,undefined);a.equal(p.build.nsis,undefined);a.deepEqual(p.build.win.target,['dir']);a.match(fs.readFileSync(path.join(root,'main.js'),'utf8'),/if\(true\)return/);
 }finally{fs.rmSync(root,{recursive:true,force:true})}
});
