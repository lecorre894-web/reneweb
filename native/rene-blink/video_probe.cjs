'use strict';
const {app,BrowserWindow,contentTracing}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'rene-video-'));
app.setPath('userData',root);
let win,server;
const timeout=setTimeout(()=>finish(2),150000);
function finish(code){clearTimeout(timeout);try{win?.destroy();server?.close()}catch{}app.exit(code)}
const expected='422df3f9d36d322a792be103c5709915624f23cd';
app.whenReady().then(async()=>{
 const mode=process.env.RW_VIDEO_MODE;
 if(!['reference','native'].includes(mode))throw Error('Explicit video mode required');
 const bytes=fs.readFileSync(process.env.RW_VIDEO_FIXTURE);
 const hash=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 if(hash!==expected)throw Error('Unexpected Chromium fixture');
 const html='<!doctype html><meta charset="utf-8"><video id="v" muted playsinline preload="auto" src="/clip.webm"></video>';
 server=http.createServer((req,res)=>{
   if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html)}
   if(req.url!=='/clip.webm'){res.writeHead(404);return res.end()}
   const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
   if(m){
     const a=Number(m[1]),b=m[2]?Math.min(Number(m[2]),bytes.length-1):bytes.length-1;
     if(a>b||a>=bytes.length){res.writeHead(416,{'Content-Range':'bytes */'+bytes.length});return res.end()}
     res.writeHead(206,{'Content-Type':'video/webm','Accept-Ranges':'bytes','Content-Range':'bytes '+a+'-'+b+'/'+bytes.length,'Content-Length':b-a+1});
     return res.end(bytes.subarray(a,b+1))
   }
   res.writeHead(200,{'Content-Type':'video/webm','Content-Length':bytes.length,'Accept-Ranges':'bytes'});res.end(bytes)
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 await contentTracing.startRecording({included_categories:['media']});
 win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 await win.loadURL('http://127.0.0.1:'+server.address().port+'/');
 const metrics=await win.webContents.executeJavaScript("(async()=>{const v=document.querySelector('video');await v.play();await new Promise((ok,fail)=>{const end=Date.now()+15000;const tick=()=>{const q=v.getVideoPlaybackQuality();if(v.currentTime>=0.5&&q.totalVideoFrames>=3)return ok();if(v.error||Date.now()>end)return fail(Error('Video decode/playback timeout'));setTimeout(tick,50)};tick()});v.pause();const q=v.getVideoPlaybackQuality();return {width:v.videoWidth,height:v.videoHeight,frames:q.totalVideoFrames,dropped:q.droppedVideoFrames,time:v.currentTime}})()",true);
 if(metrics.width<=0||metrics.height<=0||metrics.frames<3||metrics.time<0.5)throw Error('Video playback failed');
 const trace=await contentTracing.stopRecording(path.join(root,'media.pftrace'));
 const count=Number(execFileSync(process.env.RW_TRACE_PYTHON||'python',[path.join(__dirname,'video_trace.py'),trace],{encoding:'utf8',timeout:90000,windowsHide:true}).trim());
 if(!Number.isSafeInteger(count)||count<0||(mode==='native'?count===0:count!==0))throw Error('Unexpected native video marker count '+count);
 console.log('RENE_VIDEO_'+mode.toUpperCase()+'=PASS '+JSON.stringify({...metrics,nativeFrames:count}));
}).then(()=>finish(0),e=>{console.error(e);finish(1)});
