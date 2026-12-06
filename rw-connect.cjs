'use strict';
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{shell}=require('electron'),policy=require('./rw-connect-policy.cjs');
exports.install=({app,BrowserWindow,ipcMain,session})=>{
 const launcher=path.join(__dirname,'connect-launcher.html'),launcherURL=pathToFileURL(launcher).href,mainURL=pathToFileURL(path.join(__dirname,'index.html')).href;let win,remote;const local=!app.isPackaged&&process.env.RW_CONNECT_DEV==='1';
 const cfg=()=>path.join(app.getPath('userData'),'connect-endpoint.json');const read=()=>{try{return policy.origin(JSON.parse(fs.readFileSync(cfg(),'utf8')).origin,{local})}catch{return ''}};
 function trusted(e,url){return e.senderFrame?.url===url&&e.senderFrame===e.sender.mainFrame}
 function launch(){if(win&&!win.isDestroyed()){win.focus();return}win=new BrowserWindow({width:830,height:680,minWidth:390,minHeight:500,title:'René Connect — Groupes',backgroundColor:'#101526',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'rw-connect-preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());win.loadFile(launcher);win.on('closed',()=>{win=null})}
 ipcMain.handle('rw-connect-launcher',e=>{if(!trusted(e,mainURL))return false;launch();return true});
 ipcMain.handle('rc-config',e=>trusted(e,launcherURL)?read():'');
 ipcMain.handle('rc-save',(e,value)=>{if(!trusted(e,launcherURL))return {ok:false};try{const o=policy.origin(value,{local});fs.writeFileSync(cfg(),JSON.stringify({origin:o}),{mode:0o600});return {ok:true,origin:o}}catch(err){return {ok:false,error:String(err.message)}}});
 ipcMain.handle('rc-store',e=>{if(trusted(e,launcherURL))return shell.openExternal(policy.STORE)});
 ipcMain.handle('rc-open',async(e,value)=>{if(!trusted(e,launcherURL))return {ok:false};try{const o=read();if(!o)throw Error('Configurez le serveur HTTPS de confiance.');const url=value?policy.invite(value,o,{local}):o+'/';if(remote&&!remote.isDestroyed()){if(remote.webContents.getURL()===url){remote.focus();return {ok:true}}throw Error('Fermez la fenêtre Connect actuelle avant de rejoindre un autre lien.')}
 const ses=session.fromPartition('persist:rene-connect-isolated');const allow=(wc,p,details)=>{try{return ['media','display-capture'].includes(p)&&new URL(details.requestingUrl||wc.getURL()).origin===o&&wc===remote?.webContents}catch{return false}};
 ses.setPermissionRequestHandler((wc,p,cb,d)=>cb(allow(wc,p,d||{})));ses.setPermissionCheckHandler((wc,p,origin,details)=>allow(wc,p,{requestingUrl:origin}));
 remote=new BrowserWindow({width:1420,height:950,minWidth:390,minHeight:500,title:'René Connect',autoHideMenuBar:true,backgroundColor:'#0b0e19',webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false}});
 remote.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 const guard=(ev,url)=>{try{const u=new URL(url);if(u.origin===o)return;ev.preventDefault();if(u.protocol==='mailto:'&&url.length<12000&&!u.searchParams.has('attachment'))shell.openExternal(url).catch(()=>{})}catch{ev.preventDefault()}};
 remote.webContents.on('will-navigate',guard);remote.webContents.on('will-redirect',guard);remote.on('closed',()=>{remote=null});await remote.loadURL(url);return {ok:true}
 }catch(err){return {ok:false,error:String(err.message).replace(/#[A-Za-z0-9_-]{32}/g,'#…')}}});
};
