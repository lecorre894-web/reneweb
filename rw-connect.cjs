'use strict';
/* René Contact 9.0 — messagerie et appels pair-à-pair (Trystero/Nostr), sans serveur ni compte */
const path=require('node:path'),{pathToFileURL}=require('node:url'),{shell,desktopCapturer}=require('electron');
exports.install=({app,BrowserWindow,ipcMain,session})=>{
 const page=path.join(__dirname,'contact.html'),pageURL=pathToFileURL(page).href,mainURL=pathToFileURL(path.join(__dirname,'index.html')).href;let win;
 const fromPage=u=>{try{const x=new URL(u);x.hash='';x.search='';return x.href===pageURL}catch{return false}};
 function launch(){if(win&&!win.isDestroyed()){if(win.isMinimized())win.restore();win.focus();return}
  const ses=session.fromPartition('persist:rene-contact');
  const ok=new Set(['media','display-capture','notifications','clipboard-sanitized-write','fullscreen']);
  ses.setPermissionRequestHandler((wc,p,cb,d)=>cb(ok.has(p)&&fromPage(d?.requestingUrl||wc.getURL())));
  ses.setPermissionCheckHandler((wc,p,origin)=>ok.has(p)&&!!wc&&fromPage(wc.getURL()));
  ses.setDisplayMediaRequestHandler((req,cb)=>{const allowed=()=>{try{const f=req.frame;return !!f&&f===f.top&&fromPage(f.url)&&req.userGesture===true&&req.videoRequested===true&&!req.audioRequested}catch{return false}};if(!allowed())return cb(null);
   desktopCapturer.getSources({types:['screen']}).then(s=>cb(allowed()&&s[0]?{video:s[0]}:null),()=>cb(null))});
  win=new BrowserWindow({width:1280,height:820,minWidth:380,minHeight:520,title:'René Contact',autoHideMenuBar:true,backgroundColor:'#070b1a',webPreferences:{session:ses,preload:path.join(__dirname,'rw-contact-bridge-preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webviewTag:false,backgroundThrottling:false}});
  win.webContents.setWindowOpenHandler(({url})=>{if(/^https:\/\//i.test(url))shell.openExternal(url).catch(()=>{});return{action:'deny'}});
  win.webContents.on('will-navigate',(e,url)=>{if(!fromPage(url))e.preventDefault()});
  win.loadFile(page);win.on('closed',()=>{win=null})}
 ipcMain.handle('rw-connect-launcher',e=>{if(e.senderFrame?.url!==mainURL||e.senderFrame!==e.sender.mainFrame)return false;launch();return true});
 return {open:()=>{launch();return true},owns:e=>!!win&&!win.isDestroyed()&&e.sender===win.webContents&&e.senderFrame===e.sender.mainFrame&&fromPage(e.senderFrame?.url)};
};
