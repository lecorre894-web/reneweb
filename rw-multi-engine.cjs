'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const names=Object.freeze({edge:'Microsoft Edge (Blink)',google:'Google — recherche',opera:'Opera (Blink)',firefox:'Firefox (Gecko)',webkit:'WebKit (famille Safari)'});
function url(value){
 if(typeof value!=='string'||value.length>4096)throw Error('Adresse invalide');
 const u=new URL(value.trim());
 if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Adresse HTTP(S) sans identifiants requise');
 return u.href;
}
function locate(id,env=process.env,exists=p=>{try{return fs.statSync(p).isFile()}catch{return false}}){
 if(!Object.hasOwn(names,id))throw Error('Moteur inconnu');
 const pf=[env.ProgramFiles,env['ProgramFiles(x86)'],env.LOCALAPPDATA].filter(Boolean);
 const paths=(rel)=>pf.map(p=>path.win32.join(p,rel));
 let candidates=[];
 if(id==='edge')candidates=paths('Microsoft/Edge/Application/msedge.exe');
 if(id==='google')candidates=paths('Google/Chrome/Application/chrome.exe');
 if(id==='opera')candidates=[...paths('Opera/launcher.exe'),...paths('Opera/Opera.exe'),...paths('Programs/Opera/launcher.exe'),...paths('Programs/Opera GX/launcher.exe')];
 if(id==='firefox')candidates=[...paths('Mozilla Firefox/firefox.exe'),...paths('Programs/Mozilla Firefox/firefox.exe')];
 if(id==='webkit'){
   if(!env.LOCALAPPDATA)return null;
   const folder=path.win32.join(env.LOCALAPPDATA,'ReneWeb-MultiEngine');
   const cli=path.win32.join(folder,'node_modules','playwright','cli.js');
   const nodes=[path.win32.join(env.LOCALAPPDATA,'ReneChromium-tools','node-v22.24.0-win-x64','node.exe'),...paths('nodejs/node.exe')];
   const exe=nodes.find(exists);
   return exe&&exists(cli)?{exe,prefix:[cli,'open','--browser','webkit'],cwd:folder}:null;
 }
 const exe=candidates.find(exists);
 return exe?{exe,prefix:[],cwd:path.win32.dirname(exe)}:null;
}
function allowed(event,w,root,sensitive){
 return !sensitive&&!!w&&!w.isDestroyed()&&event.sender===w.webContents&&event.senderFrame===event.sender.mainFrame&&event.senderFrame?.url===pathToFileURL(path.join(root,'index.html')).href;
}
async function launch(id,value,{env=process.env,spawnFn=spawn,exists,openExternal}={}){
 const address=id==='google'?'https://www.google.com/':url(value),found=locate(id,env,exists);
 if(id==='google'&&!found&&typeof openExternal==='function'){
   await openExternal(address);
   return {ok:true,message:'Google ouvert via le navigateur Windows par défaut.'};
 }
 if(!found)return Promise.resolve({ok:false,message:'Moteur absent : '+names[id]+'. Installation séparée nécessaire.'});
 return new Promise(resolve=>{
   let child;
   try{child=spawnFn(found.exe,[...found.prefix,address],{cwd:found.cwd,detached:true,stdio:'ignore',shell:false,windowsHide:id==='webkit',env:{...env,ELECTRON_RUN_AS_NODE:undefined}});}
   catch(e){return resolve({ok:false,message:e.message});}
   child.once('error',e=>resolve({ok:false,message:e.message}));
   child.once('spawn',()=>{child.unref();resolve({ok:true,message:'Processus lancé : '+names[id]+'. Vérifier la fenêtre.'});});
 });
}
function install({ipcMain,getMain,root,isSensitive,openExternal}){
 const auth=e=>allowed(e,getMain(),root,isSensitive());
 ipcMain.handle('rw-multi-status',e=>auth(e)?Object.entries(names).map(([id,label])=>({id,label,available:id==='google'&&typeof openExternal==='function'||!!locate(id)})):[]);
 ipcMain.handle('rw-multi-open',async(e,id,address)=>{
  if(!auth(e))return {ok:false,message:'Accès refusé'};
  try{return await launch(id,address,{openExternal})}catch(err){return {ok:false,message:err.message}}
 });
}
module.exports={url,locate,allowed,launch,install};
