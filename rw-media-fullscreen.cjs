'use strict';
/* Persistent user-initiated native fullscreen. HTML fullscreen is presentation, not intent. */
const path=require('node:path'),{fileURLToPath,pathToFileURL}=require('node:url');
function classify(u){try{const x=new URL(u);if(x.protocol==='file:'&&path.resolve(fileURLToPath(x))===path.join(__dirname,'webtv.html'))return 'tv';if(x.protocol==='https:'&&['www.youtube.com','m.youtube.com','youtube.com'].includes(x.hostname)&&(x.pathname==='/watch'||x.pathname.startsWith('/shorts/')))return 'yt'}catch{}return null}
function sameTarget(a,b,kind=classify){try{if(kind(a)!==kind(b)||!kind(a))return false;const x=new URL(a),y=new URL(b);return x.pathname===y.pathname&&(kind(a)!=='yt'||x.pathname!=='/watch'||x.searchParams.get('v')===y.searchParams.get('v'))}catch{return false}}
const prefix='html[data-rw-fullscreen-lock="1"]:not(:has(:fullscreen)) ';
const common=prefix+'#rwFsExit{display:block!important;position:fixed!important;top:8px;left:8px;z-index:2147483647!important;padding:7px 12px;color:#fff;background:#151515dd;border:1px solid #999;border-radius:6px;font:13px system-ui;cursor:pointer}html:has(:fullscreen) #rwFsExit{display:none!important}';
const cssFor=k=>common+(k==='tv'?
 prefix+'#rwMediaStage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483630!important;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden}'+
 prefix+'#rwMediaStage #ecran{width:100%;height:100%}'+prefix+'#rwMediaStage[data-mode="radio"] #ecran{display:none!important}'+prefix+'#rwMediaStage #lecteur,'+prefix+'#rwMediaStage #cv{width:100%;height:100%;object-fit:contain;aspect-ratio:auto;border-radius:0}'+prefix+'#rwMediaStage #radioimg{width:100%;height:100%;aspect-ratio:auto;border-radius:0}':
 prefix+'#movie_player{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;z-index:2147483630!important;background:#000;transform:none!important}'+
 prefix+'#movie_player video.html5-main-video,'+prefix+'#movie_player video{width:100%!important;height:100%!important;left:0!important;top:0!important;object-fit:contain!important}'+
 /*v9.2.3 le conteneur vidéo YouTube prend tout le lecteur*/prefix+'#movie_player .html5-video-container{position:absolute!important;inset:0!important;width:100%!important;height:100%!important}'+
 ['ytd-watch-flexy','#player','#player-container-outer','#player-container-inner','#player-container','#ytd-player'].map(s=>prefix+s+'{transform:none!important;contain:none!important;overflow:visible!important}').join(''));
const install="(()=>{const root=document.documentElement;if(!root||!document.body)return false;root.dataset.rwFullscreenLock='1';if(!window.__rwFsLock){const state={exit:false};window.__rwFsLock=state;const leave=e=>{if(root.dataset.rwFullscreenLock!=='1'||!e.isTrusted)return;const t=e.target?.closest?.('#rwFsExit,#bPlein,.ytp-fullscreen-button');const dbl=e.type==='dblclick'&&e.target?.closest?.('#movie_player video');if(!t&&!dbl)return;e.preventDefault();e.stopImmediatePropagation();state.exit=true};document.addEventListener('click',leave,true);document.addEventListener('dblclick',leave,true)}let b=document.getElementById('rwFsExit');if(!b){b=document.createElement('button');b.id='rwFsExit';b.type='button';b.textContent='⛶ Quitter plein écran (Échap)';b.style.display='none';document.body.append(b)}document.dispatchEvent(new Event('rw-fullscreen-lock'));return true})()";
const clean="(()=>{delete document.documentElement.dataset.rwFullscreenLock;document.getElementById('rwFsExit')?.remove();if(window.__rwFsLock)window.__rwFsLock.exit=false;document.dispatchEvent(new Event('rw-fullscreen-lock'));if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});return true})()";
function attach(win,{ipcMain,kind=classify,mainURL=pathToFileURL(path.join(__dirname,'index.html')).href}={}){
 const host=win.webContents,guests=new Map();let owner=null,locked=false,html=false,nativeOwned=false,normalHtml=false,closed=false,epoch=0,loop=null,busy=false;
 const alive=()=>!closed&&!win.isDestroyed();
 const layout=on=>{if(alive()&&host.getURL()===mainURL)host.executeJavaScript('document.body.classList.toggle("rwMediaFullscreen",'+!!on+');0').catch(()=>{})};
 const native=()=>{if(!alive()||!win.isVisible()||win.isMinimized())return;try{if(!win.isFullScreen()){nativeOwned=true;win.setFullScreen(true)}if(!locked&&!win.isAlwaysOnTop())win.setAlwaysOnTop(false)/*v9.2.2*/}catch{}};
 const cleanup=g=>{if(!g||g.isDestroyed())return;g.executeJavaScript(clean).catch(()=>{})};
 /* Claude : le document hôte doit sortir aussi, mais seulement sur sortie volontaire. */
 function exitHost(e){if(!alive()||locked||e!==epoch)return Promise.resolve();return host.executeJavaScript("(async()=>{if(document.fullscreenElement)try{await document.exitFullscreen()}catch{}return !document.fullscreenElement})()").catch(()=>{})}
 function release(){const g=owner,meta=g&&guests.get(g.id);if(meta)meta.presented=false;locked=false;owner=null;html=false;normalHtml=false;const e=++epoch;clearInterval(loop);loop=null;layout(false);
 const done=g&&!g.isDestroyed()?g.executeJavaScript(clean).catch(()=>{}):Promise.resolve();void done.then(()=>exitHost(e));
 if(alive())try{win.setAlwaysOnTop(false);if(nativeOwned&&win.isFullScreen())win.setFullScreen(false)}catch{}nativeOwned=false}

 async function tick(){const g=owner;if(!locked||!g||busy||!alive()||!win.isVisible()||win.isMinimized()||g.isDestroyed())return;const k=kind(g.getURL());if(!k||g.isLoadingMainFrame())return;const e=epoch,meta=guests.get(g.id);if(!meta)return;busy=true;try{
 const s=await g.executeJavaScript('({html:!!document.fullscreenElement,exit:!!window.__rwFsLock?.exit,marker:document.documentElement?.dataset.rwFullscreenLock==="1"})');if(e!==epoch||owner!==g||!locked)return;if(s.exit){release();return}html=s.html;if(html)meta.presented=true;
 if(!s.marker||!meta.css){if(!meta.css){await g.insertCSS(cssFor(k),{cssOrigin:'user'});if(e!==epoch||owner!==g||!locked)return;meta.css=true}await g.executeJavaScript(install);if(e!==epoch||owner!==g||!locked){if(owner!==g||!locked)cleanup(g);return}}
 /* Vrai plein écran Chromium en priorité. Une tentative par document une fois le lecteur visible.
    Si la page refuse ou sort spontanément, le verrou natif et la présentation CSS restent actifs. */
 if(!html&&!meta.presented){
 const selector=k==='tv'?'#rwMediaStage':'#movie_player';
 const present=await g.executeJavaScript("(async()=>{if(document.fullscreenElement)return 'entered';const el=document.querySelector("+JSON.stringify(selector)+");if(!el||!el.getBoundingClientRect().width)return 'waiting';try{await el.requestFullscreen();return document.fullscreenElement?'entered':'refused'}catch{return 'refused'}})()",true).catch(()=> 'refused');
 if(e!==epoch||owner!==g||!locked)return;if(present!=='waiting')meta.presented=true;if(present==='entered')html=true;
 }native();
 }catch{}finally{busy=false}}
 function lock(g){if(!alive()||!g||g.isDestroyed()||!guests.has(g.id)||!kind(g.getURL())||!win.isVisible())return false;
 if(owner!==g){const previous=owner;epoch++;owner=g;const pm=previous&&guests.get(previous.id);if(pm)pm.presented=false;cleanup(previous)}if(!locked){try{win.setAlwaysOnTop(false)}catch{}}locked=true;normalHtml=false;layout(true);native();if(!loop)loop=setInterval(()=>void tick(),400);void tick();return true}
 function select(g){if(!locked)return false;if(g&&!g.isDestroyed()&&!kind(g.getURL())&&(g.isLoadingMainFrame()||!g.getURL()||g.getURL()==='about:blank'))return false;if(!g||g.isDestroyed()||!kind(g.getURL())){release();return false}return lock(g)}
 function toggle(g){if(!g||!guests.has(g.id)||g.isDestroyed()||!kind(g.getURL()))return null;if(locked){release();return 'sortie'}return lock(g)?'entree':null}
 async function before(g,target){if(!locked||!g||!guests.has(g.id)||g.isDestroyed()||!kind(target))return false;if(owner!==g&&kind(g.getURL()))lock(g);return owner===g}
 function escape(e,input){if(input.type==='keyDown'&&['Escape','F11'].includes(input.key)&&locked){e.preventDefault();release()}}
 function genericEnter(){if(locked)return;normalHtml=true;native()}
 function genericLeave(){if(locked)return;if(normalHtml){normalHtml=false;void exitHost(epoch);if(alive())try{win.setAlwaysOnTop(false);if(nativeOwned&&win.isFullScreen())win.setFullScreen(false)}catch{}nativeOwned=false}}
 host.on('will-attach-webview',(_e,prefs)=>{prefs.disableHtmlFullscreenWindowResize=true});
 host.on('did-attach-webview',(_e,g)=>{const meta={css:false,presented:false,g};guests.set(g.id,meta);
 g.on('enter-html-full-screen',()=>{if(kind(g.getURL())){if(!locked||owner===g){html=true;meta.presented=true;lock(g)}}else genericEnter()});
 g.on('leave-html-full-screen',()=>{if(owner===g){html=false;void tick()}else genericLeave()});g.on('before-input-event',escape);
 g.on('did-start-navigation',(_e,a,inPlace,isMainFrame)=>{const main=typeof a==='object'?a.isMainFrame:isMainFrame,inside=typeof a==='object'?a.isSameDocument:inPlace;if(main===false||inside)return;meta.css=false;meta.presented=false;if(owner===g){epoch++;html=false}});
 g.on('did-finish-load',()=>{if(owner===g&&locked){if(!kind(g.getURL()))release();else void tick()}});
 g.on('did-navigate-in-page',()=>{if(owner===g&&locked){if(!kind(g.getURL()))release();else void tick()}});
 g.on('destroyed',()=>{guests.delete(g.id);if(owner===g)release()});});
 win.on('enter-html-full-screen',()=>{if(locked)return;const g=[...guests.values()].map(m=>m.g).find(x=>!x.isDestroyed()&&x.isFocused?.()&&kind(x.getURL()));if(g)lock(g);else genericEnter()});
 win.on('leave-html-full-screen',()=>{if(locked){html=false;void tick()}else genericLeave()});
 host.on('before-input-event',escape);
 win.on('leave-full-screen',()=>{if(locked){setTimeout(()=>{if(locked&&alive()&&win.isVisible()&&!win.isMinimized())native()},120)}else{nativeOwned=false;genericLeave()}});
 win.on('hide',release);win.on('restore',()=>{if(locked)native()});win.on('closed',()=>{closed=true;clearInterval(loop);loop=null});
 const trusted=e=>alive()&&e.sender===host&&e.senderFrame===host.mainFrame&&e.senderFrame?.url===mainURL;
 if(ipcMain){ipcMain.handle('rw-media-fullscreen-before',async(e,id,target)=>trusted(e)&&Number.isInteger(id)&&typeof target==='string'?before(guests.get(id)?.g,target):false);
 ipcMain.handle('rw-media-fullscreen-select',(e,id)=>trusted(e)?select(Number.isInteger(id)?guests.get(id)?.g:null):false)}
 return {before,release,toggle,select,state:()=>({owner:owner?.id||null,html,locked,nativeOwned,pending:false})}
}
module.exports={attach,classify,sameTarget};
