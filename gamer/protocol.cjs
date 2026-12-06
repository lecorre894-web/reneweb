/* René Gamer: separate, read-only local origin, no renderer IPC or network. MIT. */
'use strict';
const {app,protocol,session}=require('electron'),fs=require('node:fs/promises'),path=require('node:path');
const scheme='rg-game',origin=scheme+'://app',partNormal='persist:rene-gamer',partPrivate='rene-gamer-private';
const publicFiles=new Set(['index.html','play.html','style.css','chip8.js','state.js','pet.js','systems.js','games.js','ui.js','play.js','LICENSE.txt','THIRD_PARTY.md','nes.html','nes-core.js','nes-game.js','nes-ui.js','nes-license.txt','nes-authors.txt','nes-homebrew-falling.nes','nes-homebrew-space-shooter.nes','nes-homebrew-licenses.txt']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8','.wasm':'application/wasm','.data':'application/octet-stream','.zip':'application/zip','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.gif':'image/gif','.ico':'image/x-icon','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'};
protocol.registerSchemesAsPrivileged([{scheme,privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}]);
const root=()=>path.join(app.getPath('userData'),'gamer-engines');
function local(u){try{const x=new URL(u);return x.protocol===scheme+':'&&x.hostname==='app'&&!x.port&&!x.username&&!x.password}catch{return false}}
function contained(a,b){const r=path.relative(a,b);return r!==''&&!r.startsWith('..'+path.sep)&&r!=='..'&&!path.isAbsolute(r)}
const reply=(status,text)=>new Response(text,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function handler(req){
 try{
  if(req.method!=='GET'||!local(req.url))return reply(403,'Interdit');
  const p=decodeURIComponent(new URL(req.url).pathname);
  if(!p.startsWith('/gamer/')||p.includes('\\')||p.includes('\0'))return reply(404,'Introuvable');
  const name=p.slice(7);const parts=name.split('/');
  if(parts.some(x=>!x||x==='.'||x==='..'||!/^[a-zA-Z0-9_.-]+$/.test(x)))return reply(404,'Introuvable');
  let file;const ext=path.extname(name).toLowerCase();
  if(publicFiles.has(name))file=path.join(__dirname,name);
  else if(name==='vendor/manifest.json'||name.startsWith('vendor/data/')){
   if(!mime[ext])return reply(404,'Format refusé');
   const dir=await fs.realpath(root());
   file=await fs.realpath(path.join(dir,name.slice(7)));
   if(!contained(dir,file))return reply(403,'Interdit');
  }else return reply(404,'Introuvable');
  const st=await fs.stat(file);if(!st.isFile()||st.size>96*1024*1024)return reply(404,'Introuvable');
  const bytes=await fs.readFile(file);return new Response(bytes,{headers:{'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return reply(404,'Introuvable')}
}
let ready=false;
function init(){if(ready)return;ready=true;for(const p of [partNormal,partPrivate]){
 const s=session.fromPartition(p);s.protocol.handle(scheme,handler);
 s.webRequest.onBeforeRequest({urls:['<all_urls>']},(d,cb)=>cb({cancel:!local(d.url)&&!/^blob:rg-game:\/\/app\/|^data:|^about:blank$/.test(d.url)}));
 s.setPermissionRequestHandler((wc,permission,cb)=>cb(permission==='fullscreen'&&local(wc.getURL())));
 s.setPermissionCheckHandler((wc,permission)=>permission==='fullscreen'&&!!wc&&local(wc.getURL()));
}}
function isGameSession(s){return [session.fromPartition(partNormal),session.fromPartition(partPrivate)].includes(s)}
function attach(w){
 w.webContents.on('will-attach-webview',(e,prefs,params)=>{
  const game=local(params.src),partition=params.partition;
  if(!game&&[partNormal,partPrivate].includes(partition)){e.preventDefault();return}
  if(!game)return;
  if(![partNormal,partPrivate].includes(partition)){e.preventDefault();return}
  delete prefs.preload;delete prefs.preloadURL;Object.assign(prefs,{nodeIntegration:false,nodeIntegrationInSubFrames:false,nodeIntegrationInWorker:false,contextIsolation:true,sandbox:true,webSecurity:true,allowRunningInsecureContent:false,plugins:false});
  delete params.allowpopups;
 });
 w.webContents.on('did-attach-webview',(_e,wc)=>{if(!isGameSession(wc.session))return;
  wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-navigate',(e,u)=>{if(!local(u))e.preventDefault()});wc.on('will-redirect',(e,u)=>{if(!local(u))e.preventDefault()});
 });
}
module.exports={init,attach,root,local,partNormal,partPrivate};
