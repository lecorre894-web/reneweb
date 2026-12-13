'use strict';
const os=require('node:os'),path=require('node:path'),{pathToFileURL}=require('node:url');
const GiB=1073741824;
function memoryPolicy(total,free){
 if(!Number.isFinite(total)||!Number.isFinite(free)||free<0||free>total||total<16*GiB||free<8*GiB||free<total*.2)return null;
 return total>=32*GiB&&free>=16*GiB?{oldMiB:4096,semiMiB:32}:{oldMiB:2048,semiMiB:16};
}
function allowNetwork(s){
 if(!s||s.pending>=16)return false;
 const media=s.types?.media;
 if(media&&(media.completed+media.errors)>=4&&(media.meanMs>2500||media.errors/(media.completed+media.errors)>=.2))return false;
 const x=s.types?.mainFrame;
 return !x||((x.completed||0)<4)||((x.meanMs??0)<2500&&(x.errors||0)/(x.completed+x.errors)<.2);
}
function summary(s){
 const x=Object.values(s?.types||{});const sum=k=>x.reduce((n,v)=>n+(v[k]||0),0);
 const completed=sum('completed'),cached=sum('cached');
 return {completed,cached,errors:sum('errors'),cacheHitPercent:completed?Math.round(cached/completed*1000)/10:null,pending:s?.pending??null};
}
function startup(app,sensitive){
 if(sensitive)return {memory:null,quic:'native default'};
 const networkProfile=require('./rw-repair-network.cjs').startup(app);
 const m=memoryPolicy(os.totalmem(),os.freemem());
 if(m&&!app.commandLine.hasSwitch('js-flags'))app.commandLine.appendSwitch('js-flags','--max-old-space-size='+m.oldMiB+' --max-semi-space-size='+m.semiMiB);
 const quic=!app.commandLine.hasSwitch('disable-quic');
 if(quic&&!app.commandLine.hasSwitch('enable-quic'))app.commandLine.appendSwitch('enable-quic');
 return {networkProfile,memory:m,jsFlags:app.commandLine.getSwitchValue('js-flags')||null,quic:quic?'enabled; negotiated by Chromium':'explicitly disabled'};
}
const pageCode=String.raw`(()=>{
 const p=performance,rs=p.getEntriesByType('resource').slice(-200),nav=p.getEntriesByType('navigation')[0];
 const all=nav?[nav,...rs]:rs,protocols={};
 let bytes=0,visible=0,ttfb=0,n=0;
 for(const e of all){const k=['h3','h2','http/1.1'].includes(e.nextHopProtocol)?e.nextHopProtocol:e.nextHopProtocol?.startsWith('h3-')?'h3':'unknown';protocols[k]=(protocols[k]||0)+1;
 if(e.transferSize>0){bytes+=e.transferSize;visible++}if(e.responseStart>0&&e.requestStart>0&&e.responseStart>=e.requestStart){ttfb+=e.responseStart-e.requestStart;n++}}
 const m=p.memory,v=document.querySelector('video,audio');let media=null;
 if(v){let ahead=0;for(let i=0;i<v.buffered.length;i++)if(v.currentTime>=v.buffered.start(i)&&v.currentTime<=v.buffered.end(i))ahead=v.buffered.end(i)-v.currentTime;
 const q=v.getVideoPlaybackQuality?.();media={bufferSeconds:Math.round(ahead*10)/10,paused:v.paused,readyState:v.readyState,width:v.videoWidth||0,height:v.videoHeight||0,frames:q?.totalVideoFrames??null,dropped:q?.droppedVideoFrames??null}}
 return {heap:m?{used:m.usedJSHeapSize,total:m.totalJSHeapSize,limit:m.jsHeapSizeLimit}:null,domNodes:document.getElementsByTagName('*').length,protocols,visibleTransferBytes:bytes,visibleTransfers:visible,meanTTFBms:n?Math.round(ttfb/n):null,media};
})()`;
function install({app,ipcMain,session,webContents,getMain,root,sensitive,scheduler,engine,settings,cacheMiB}){
 let busy=false;
 const trusted=e=>{const w=getMain();return !sensitive()&&w&&!w.isDestroyed()&&e.sender===w.webContents&&e.senderFrame===w.webContents.mainFrame&&e.senderFrame?.url===pathToFileURL(path.join(root,'index.html')).href};
 ipcMain.handle('rw-turbo-plus',async e=>{
  if(!trusted(e)||busy||scheduler.refresh()==='private')return null;busy=true;
  try{
   const normal=session.defaultSession,tv=session.fromPartition('persist:webtv'),tabs=[];
   const guests=webContents.getAllWebContents().filter(w=>!w.isDestroyed()&&w.getType()==='webview'&&(w.session===normal||w.session===tv)).slice(0,12);
   for(const w of guests){
    if(!trusted(e)||scheduler.refresh()==='private')return null;
    let timer;try{
      const data=await Promise.race([w.executeJavaScriptInIsolatedWorld(1001,[{code:pageCode}]),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),1500)})]);
      tabs.push({id:w.id,partition:w.session===tv?'TV/radio':'Web',...data});
    }catch{tabs.push({id:w.id,unavailable:true})}finally{clearTimeout(timer)}
   }
   const cache=await Promise.all([normal,tv].map(s=>Promise.resolve().then(()=>s.getCacheSize()).catch(()=>null)));
   if(!trusted(e)||scheduler.refresh()==='private')return null;
   const net=engine.networkSnapshot();
   return {scope:'session aggregates and page-visible timing; no URLs; heap may be rounded/shared; not Oilpan bytes',settings,system:{totalBytes:os.totalmem(),freeBytes:os.freemem()},processes:app.getAppMetrics().map(m=>({type:m.type,pid:m.pid,cpu:m.cpu?.percentCPUUsage??null,workingSetKiB:m.memory?.workingSetSize??null})),network:{web:summary(net.normal),tv:summary(net.tv),details:net},cache:{configuredMiB:cacheMiB(),webBytes:cache[0],tvBytes:cache[1]},tabs};
  }finally{busy=false}
 });
}
module.exports={memoryPolicy,allowNetwork,summary,startup,install};
