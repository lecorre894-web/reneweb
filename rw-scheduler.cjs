'use strict';
// René Scheduler V1: conservative application coordinator, not OS/Chromium scheduler replacement.
const os=require('node:os'),fs=require('node:fs');
const MiB=1048576,GiB=1024*MiB;
function cacheMiB(freeBytes){
 if(!Number.isFinite(freeBytes)||freeBytes<0)return 512;
 if(freeBytes<2*GiB)return 128;
 if(freeBytes<10*GiB)return 256;
 if(freeBytes<50*GiB)return 512;
 if(freeBytes<100*GiB)return 1024;
 return 2047;
}
function diskBudget(dir){try{const s=fs.statfsSync(dir);return cacheMiB(s.bavail*s.bsize)}catch{return 512}}
function mode({total,free,media=false,privateMode=false,battery=false}={}){
 if(privateMode)return 'private';
 if(!Number.isFinite(total)||total<=0||!Number.isFinite(free)||free<0||free>total)return 'conserve';
 if(free<Math.max(512*MiB,total*.08))return 'pressure';
 if(media)return 'media';
 if(battery)return 'conserve';
 return 'normal';
}
function hysteresis(){
 let current='normal',normal=0;
 return next=>{
   if(next!=='normal'){current=next;normal=0}
   else if(++normal>=3){current='normal';normal=3}
   return current;
 }
}
function create({app,webContents,session,privateMode,role,powerMonitor,mem=()=>({total:os.totalmem(),free:os.freemem()})}){
 const stable=hysteresis();let current='normal',timer=null,stopped=false;
 function refresh(){
  try{
   if(privateMode())return current=stable('private');
   // Do not inspect URLs, sound or other state of private/unknown partitions.
   const normal=session.defaultSession,tv=session.fromPartition('persist:webtv');
   let media=false,privateGuest=false;
   for(const w of webContents.getAllWebContents()){
    if(w.getType()!=='webview'||w.isDestroyed())continue;
    if(w.session!==normal&&w.session!==tv){privateGuest=true;continue}
    if(w.isCurrentlyAudible()||['TV/radio','YouTube','Connect/Biper'].includes(role(w.getURL())))media=true;
   }
   return current=stable(mode({...mem(),media,privateMode:privateGuest,battery:powerMonitor.isOnBatteryPower()}));
  }catch{return current=stable('conserve')}
 }
 app.whenReady().then(()=>{if(stopped)return;refresh();timer=setInterval(refresh,5000);timer.unref?.()});
 app.on('will-quit',()=>{stopped=true;clearInterval(timer)});
 return {refresh,allowSpeculation:()=>refresh()==='normal',snapshot:()=>current==='private'?null:{mode:current},stop(){stopped=true;clearInterval(timer)}};
}
module.exports={MiB,GiB,cacheMiB,diskBudget,mode,hysteresis,create};
