'use strict';
/* Native fullscreen independent of document navigation. No remote-control protocol changes. */
const path=require('node:path'),{fileURLToPath,pathToFileURL}=require('node:url');
function classify(u){try{const x=new URL(u);if(x.protocol==='file:'&&path.resolve(fileURLToPath(x))===path.join(__dirname,'webtv.html'))return 'tv';if(x.protocol==='https:'&&['www.youtube.com','m.youtube.com','youtube.com'].includes(x.hostname)&&(x.pathname==='/watch'||x.pathname.startsWith('/shorts/')))return 'yt'}catch{}return null}
function sameTarget(a,b,kind=classify){try{if(kind(a)!==kind(b)||!kind(a))return false;const x=new URL(a),y=new URL(b);if(kind(a)==='yt')return x.pathname===y.pathname&&(x.pathname!=='/watch'||x.searchParams.get('v')===y.searchParams.get('v'));return x.pathname===y.pathname}catch{return false}}
function attach(win,{ipcMain,kind=classify,mainURL=pathToFileURL(path.join(__dirname,'index.html')).href,timeout=18000}={}){
 const host=win.webContents,guests=new Map();let owner=null,pending=null,nativeOwned=false,html=false,leaveTimer=null,loop=null,epoch=0,working=false,closed=false;
 const alive=()=>!closed&&!win.isDestroyed();
 const layout=on=>{if(alive()&&host.getURL()===mainURL)host.executeJavaScript('document.body.classList.toggle("rwMediaFullscreen",'+!!on+');0').catch(()=>{})};
 const clear=()=>{pending=null;clearInterval(loop);loop=null;epoch++};
 const stopLeave=()=>{clearTimeout(leaveTimer);leaveTimer=null};
 const showNative=()=>{if(!alive()||!win.isVisible())return;try{if(!win.isFullScreen()){nativeOwned=true;win.setFullScreen(true)}win.setAlwaysOnTop(true,'screen-saver')}catch{}};
 const release=()=>{stopLeave();clear();owner=null;html=false;layout(false);if(alive())try{win.setAlwaysOnTop(false);if(nativeOwned&&win.isFullScreen())win.setFullScreen(false)}catch{}nativeOwned=false};
 function enter(g){if(!alive()||!win.isVisible())return;stopLeave();html=true;if(g&&kind(g.getURL())){owner=g;layout(true)}showNative()}
 const tick=async()=>{if(!pending||working)return;const p=pending,g=p.g;if(!alive()||!win.isVisible()||g.isDestroyed()){release();return}if(Date.now()>p.deadline){if(html){clear();return}release();return}
 let u;try{u=g.getURL();if(!kind(u)||kind(u)!==p.kind||!sameTarget(u,p.target,kind)||g.isLoadingMainFrame())return}catch{return}
 working=true;const e=epoch;try{const code=p.kind==='tv'?"(async()=>{if(document.fullscreenElement)return true;const el=document.querySelector('#rwMediaStage');if(!el||!el.getBoundingClientRect().width)return false;try{await el.requestFullscreen();return !!document.fullscreenElement}catch{return false}})()":"(async()=>{if(document.fullscreenElement)return true;const el=document.querySelector('#movie_player')||document.querySelector('video.html5-main-video')||document.querySelector('video');if(!el||!el.getBoundingClientRect().width)return false;try{await el.requestFullscreen();return !!document.fullscreenElement}catch{return false}})()";
 const result=await g.executeJavaScript(code,true);if(e!==epoch||pending!==p)return;if(result){html=true;owner=g;stopLeave();clear();layout(true);showNative()}
 }catch{}finally{working=false}};
 function mark(g,target){if(!alive()||!g||g.isDestroyed()||!kind(target)||kind(g.getURL())!==kind(target)||owner!==g||!win.isFullScreen())return false;
 stopLeave();clear();pending={g,target,kind:kind(target),deadline:Date.now()+timeout};layout(true);loop=setInterval(tick,250);return true}
 async function before(g,target){if(!g||!guests.has(g.id)||!kind(target)||kind(g.getURL())!==kind(target)||!alive()||!win.isFullScreen())return false;if(owner!==g){try{if(!await g.executeJavaScript('!!document.fullscreenElement'))return false;owner=g;html=true}catch{return false}}return mark(g,target)}
 function leave(){if(!alive())return;html=false;stopLeave();if(pending){layout(true);return}const g=owner;leaveTimer=setTimeout(async()=>{leaveTimer=null;if(html||pending)return;if(g&&!g.isDestroyed()&&kind(g.getURL())==='tv'){try{const recent=await g.executeJavaScript('Date.now()-(window.__rwMediaTransition||0)<1800');if(recent&&!html&&!pending&&owner===g&&mark(g,g.getURL()))return}catch{}}if(!html&&!pending)release()},250)}
 function escape(e,input){if(input.type==='keyDown'&&input.key==='Escape'&&(owner||pending)){const g=owner;release();if(g&&!g.isDestroyed())g.executeJavaScript('if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});0').catch(()=>{})}}
 host.on('will-attach-webview',(_e,prefs)=>{prefs.disableHtmlFullscreenWindowResize=true});
 host.on('did-attach-webview',(_e,g)=>{guests.set(g.id,g);g.on('enter-html-full-screen',()=>enter(g));g.on('leave-html-full-screen',()=>{if(owner===g)leave()});g.on('before-input-event',escape);
 const nav=(_e,a,inPlace,isMainFrame)=>{const u=typeof a==='object'?a.url:a,main=typeof a==='object'?a.isMainFrame:isMainFrame;if(main===false||owner!==g||!u)return;if(kind(u)&&kind(u)===kind(g.getURL())){if(!pending||!sameTarget(pending.target,u,kind))mark(g,u)}else if(!kind(u))release()};
 g.on('did-start-navigation',nav);g.on('did-navigate-in-page',nav);g.on('did-finish-load',()=>{if(pending?.g===g)void tick()});g.on('destroyed',()=>{guests.delete(g.id);if(owner===g||pending?.g===g)release()});});
 win.on('enter-html-full-screen',()=>enter(null));win.on('leave-html-full-screen',leave);host.on('before-input-event',escape);
 win.on('leave-full-screen',()=>{if(nativeOwned||pending||owner){nativeOwned=false;release()}});win.on('hide',release);win.on('closed',()=>{closed=true;stopLeave();clear()});
 if(ipcMain)ipcMain.handle('rw-media-fullscreen-before',async(e,id,target)=>{if(!alive()||e.sender!==host||e.senderFrame!==host.mainFrame||e.senderFrame?.url!==mainURL||!Number.isInteger(id)||typeof target!=='string')return false;return before(guests.get(id),target)});
 return {before,release,state:()=>({owner:owner?.id||null,html,pending:!!pending,nativeOwned})}
}
module.exports={attach,classify,sameTarget};
