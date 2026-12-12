'use strict';
const path=require('node:path'),{pathToFileURL}=require('node:url');
function watch(raw){
 try{const u=new URL(raw);return u.protocol==='https:'&&['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)&&!u.port&&!u.username&&!u.password&&u.pathname==='/watch'&&u.searchParams.get('v')?u:null}catch{return null}
}
function valid(p){return p&&p.visible&&!p.ad&&!p.paused&&!p.ended&&!p.seeking&&Number.isFinite(p.time)&&p.time>=0}
function advance(state,p,now){
 if(!valid(p))return {since:now,time:null,stableSince:null,retries:state.retries||0,action:false};
 if(state.time===null||state.time===undefined||Math.abs(p.time-state.time)>.05){
  const stable=state.stableSince??now;
  return {since:now,time:p.time,stableSince:stable,retries:now-stable>=120000?0:state.retries||0,action:false};
 }
 const since=state.since??now,retries=state.retries||0;
 return {since,time:p.time,stableSince:null,retries,action:now-since>=60000&&retries<2};
}
function target(raw,p){
 const u=watch(raw);if(!u)return null;
 if(Number.isFinite(p.duration)&&p.duration>0&&p.time>=1&&p.time<p.duration){u.searchParams.delete('start');u.searchParams.set('t',Math.floor(p.time)+'s')}
 return u.href
}
const code=String.raw`(()=>{const player=document.querySelector('#movie_player'),v=player?.querySelector('video');if(!v)return null;return {visible:!document.hidden,ad:player.classList.contains('ad-showing')||player.classList.contains('ad-interrupting')||!!player.querySelector('.ytp-ad-player-overlay'),paused:v.paused,ended:v.ended,seeking:v.seeking,time:v.currentTime,duration:Number.isFinite(v.duration)?v.duration:null}})()`;
function install({app,ipcMain,session,webContents,getMain,root,sensitive,scheduler}){
 let enabled=false,busy=false,timer;const states=new Map(),cooldown=new Map();
 function auth(e){const w=getMain();return !sensitive()&&w&&!w.isDestroyed()&&e.sender===w.webContents&&e.senderFrame===w.webContents.mainFrame&&e.senderFrame?.url===pathToFileURL(path.join(root,'index.html')).href}
 const allowed=()=>enabled&&!sensitive()&&scheduler.refresh()!=='private';
 ipcMain.handle('rw-youtube-continuity-state',e=>auth(e)?enabled:null);
 ipcMain.handle('rw-youtube-continuity-set',(e,on)=>{if(!auth(e)||typeof on!=='boolean')return null;enabled=on;states.clear();return enabled});
 async function tick(){
  if(busy||!allowed()){states.clear();return}busy=true;
  try{
   const guests=webContents.getAllWebContents().filter(w=>!w.isDestroyed()&&w.getType()==='webview'&&w.session===session.defaultSession),ids=new Set(guests.map(w=>w.id));
   for(const id of states.keys())if(!ids.has(id))states.delete(id);
   for(const id of cooldown.keys())if(!ids.has(id))cooldown.delete(id);
   for(const w of guests.slice(0,12)){
    if(!allowed())break;
    const url=w.getURL(),u=watch(url);if(!u){states.delete(w.id);continue}
    const key=u.searchParams.get('v');let s=states.get(w.id);if(!s||s.key!==key)s={key,time:null,retries:0};
    let p,timeout;try{p=await Promise.race([w.executeJavaScriptInIsolatedWorld(1002,[{code}]),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('timeout')),1200)})])}catch{states.delete(w.id);continue}finally{clearTimeout(timeout)}
    if(!allowed()||w.isDestroyed()||w.getURL()!==url)continue;
    const now=Date.now(),n=advance(s,p,now);n.key=key;states.set(w.id,n);
    if(!n.action||now-(cooldown.get(w.id)||0)<120000)continue;
    const dest=target(url,p);if(!dest)continue;
    n.retries++;n.since=now;n.time=null;cooldown.set(w.id,now);
    try{const recheck=await w.executeJavaScriptInIsolatedWorld(1002,[{code}]);if(allowed()&&!w.isDestroyed()&&w.getURL()===url&&valid(recheck)&&Math.abs(recheck.time-p.time)<.1)w.loadURL(target(url,recheck)).catch(()=>{})}catch{}
   }
  }finally{busy=false}
 }
 app.whenReady().then(()=>{timer=setInterval(()=>tick().catch(()=>{}),5000);timer.unref?.()});
 app.on('will-quit',()=>{clearInterval(timer);states.clear();cooldown.clear()});
 return {getEnabled:()=>enabled,setEnabled:on=>{if(typeof on!=='boolean'||sensitive())return null;enabled=on;states.clear();return enabled}};
}
module.exports={watch,valid,advance,target,install};
