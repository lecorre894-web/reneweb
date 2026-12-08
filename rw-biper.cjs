'use strict';
const path=require('node:path'),{pathToFileURL}=require('node:url'),{shell}=require('electron'),{international}=require('./rw-biper-core.cjs');
exports.install=({BrowserWindow,ipcMain,session,getMain,contact})=>{
 const page=path.join(__dirname,'biper.html'),url=pathToFileURL(page).href,main=pathToFileURL(path.join(__dirname,'index.html')).href;let win;
 const trusted=(e,w,u)=>w&&!w.isDestroyed()&&e.sender===w.webContents&&e.senderFrame===e.sender.mainFrame&&e.senderFrame?.url===u;
 function open(){if(global.RW_ZS)return false;if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.show();win.focus();return true}
 const ses=session.fromPartition('persist:rene-biper');
 const allow=(wc,p)=>!global.RW_ZS&&p==='media'&&wc===win?.webContents&&wc.getURL()===url;
 ses.setPermissionRequestHandler((wc,p,cb,d)=>cb(allow(wc,p)&&(!d?.mediaTypes||d.mediaTypes.every(x=>x==='audio'))));
 ses.setPermissionCheckHandler((wc,p,o,d)=>allow(wc,p)&&(!d?.mediaType||d.mediaType==='audio'));
 win=new BrowserWindow({width:470,height:820,minWidth:360,minHeight:560,title:'René Biper',autoHideMenuBar:true,backgroundColor:'#191c1e',webPreferences:{session:ses,preload:path.join(__dirname,'rw-biper-preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webviewTag:false,backgroundThrottling:false}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',(e,u)=>{if(u!==url)e.preventDefault()});win.loadFile(page);win.on('closed',()=>{win=null});return true}
 ipcMain.handle('rw-biper-open',e=>trusted(e,getMain(),main)?open():false);
 ipcMain.handle('rw-biper-from-contact',e=>contact?.owns(e)?open():false);
 ipcMain.handle('rw-biper-to-contact',e=>!global.RW_ZS&&trusted(e,win,url)&&contact?contact.open():false);
 ipcMain.handle('rw-biper-dial',async(e,value)=>{if(global.RW_ZS||!trusted(e,win,url))return {ok:false};const n=international(value);if(!n)return {ok:false,error:'Numéro international invalide'};try{await shell.openExternal('tel:'+n);return {ok:true,delegated:true}}catch{return {ok:false,error:'Aucune application téléphonique compatible disponible'}}});
};
