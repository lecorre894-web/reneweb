'use strict';
/* Candidate-only, opt-in, local aggregate telemetry. No URLs, page text or credentials. */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const MEDIA="(()=>{const v=document.querySelector('video,audio');if(!v)return null;let b=0;for(let i=0;i<v.buffered.length;i++)if(v.currentTime>=v.buffered.start(i)&&v.currentTime<=v.buffered.end(i))b=v.buffered.end(i)-v.currentTime;const q=v.getVideoPlaybackQuality?.();return {paused:!!v.paused,ready:v.readyState,buffer:Math.round(b*10)/10,frames:q?.totalVideoFrames??null,dropped:q?.droppedVideoFrames??null,error:v.error?.code??null}})()";
const MAX=2*1024*1024;
function aggregate(rows){
 const active=rows.filter(x=>x&&!x.paused);
 return {media:rows.filter(Boolean).length,active:active.length,bufferLow:active.filter(x=>x.ready<3&&x.buffer<1).length,
  errors:rows.filter(x=>x&&x.error).length,frames:rows.reduce((n,x)=>n+(x?.frames||0),0),dropped:rows.reduce((n,x)=>n+(x?.dropped||0),0)};
}
function enabled(root){try{const p=path.join(root,'repair-observer.json');return fs.statSync(p).size<=4096&&JSON.parse(fs.readFileSync(p,'utf8')).on===true}catch{return false}}
function write(root,row){
 const file=path.join(root,'repair-metrics.jsonl'),prev=file+'.previous';
 try{if(fs.statSync(file).size>=MAX){fs.rmSync(prev,{force:true});fs.renameSync(file,prev)}}catch(e){if(e.code!=='ENOENT')throw e}
 fs.appendFileSync(file,JSON.stringify(row)+'\n',{mode:0o600});
}
function install({app,session,webContents,engine,privateMode}){
 const root=app.getPath('userData');
 let busy=false,failures=0,crashes=0;
 const permitted=()=>{try{return enabled(root)&&!privateMode()}catch{return false}};
 const scope=w=>!w.isDestroyed()&&w.getType()==='webview'&&(w.session===session.defaultSession||w.session===session.fromPartition('persist:webtv'));
 app.on('web-contents-created',(_e,w)=>{
   w.on('did-fail-load',(_ev,code,_desc,_url,isMain)=>{try{if(permitted()&&scope(w)&&isMain&&code!==-3)failures++}catch{}});
   w.on('render-process-gone',()=>{try{if(permitted()&&scope(w))crashes++}catch{}});
 });
 const tick=async()=>{
  if(!permitted()){failures=0;crashes=0;return}
  if(busy)return;busy=true;
  try{
   const rows=[];
   for(const w of webContents.getAllWebContents().filter(scope).slice(0,12)){
    if(!permitted())return;
    let timer;try{const x=await Promise.race([w.executeJavaScriptInIsolatedWorld(1003,[{code:MEDIA}]),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),1000)})]);if(x)rows.push(x)}catch{}finally{clearTimeout(timer)}
   }
   if(!permitted())return;
   const net=engine.networkSnapshot(),sum=s=>Object.values(s?.types||{}).reduce((a,v)=>({completed:a.completed+(v.completed||0),errors:a.errors+(v.errors||0),cached:a.cached+(v.cached||0)}),{completed:0,errors:0,cached:0});
   write(root,{time:new Date().toISOString(),networkProfile:require('./rw-repair-network.cjs').mode(app.commandLine.hasSwitch('disable-http2')&&app.commandLine.hasSwitch('disable-quic')?'http1':app.commandLine.hasSwitch('disable-quic')?'compatibility':'standard'),media:aggregate(rows),navigationFailures:failures,rendererCrashes:crashes,network:{web:sum(net.normal),tv:sum(net.tv)},freeBytes:os.freemem(),processCount:app.getAppMetrics().length});
   failures=0;crashes=0;
  }catch{}finally{busy=false}
 };
 const timer=setInterval(tick,60000);timer.unref();app.once('before-quit',()=>clearInterval(timer));
 return {stop:()=>clearInterval(timer)};
}
module.exports={aggregate,enabled,install};
