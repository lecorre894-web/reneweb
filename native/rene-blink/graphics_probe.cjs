'use strict';
// Deterministic local V8, Canvas/Skia and compositor correctness probes; no speed claim.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),a=require('node:assert/strict');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'rw-graphics-'));app.setPath('userData',root);
let win;
const timeout=setTimeout(()=>finish(2),90000);
function finish(code){clearTimeout(timeout);try{win?.destroy()}catch{}app.exit(code)}
app.whenReady().then(async()=>{
 win=new BrowserWindow({show:false,width:640,height:480,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 await win.loadURL('data:text/html,'+encodeURIComponent('<!doctype html><body style="margin:0;background:rgb(17,34,51)"><canvas id="c" width="64" height="64"></canvas>'));
 const r=await win.webContents.executeJavaScript(String.raw`(()=>{const t=performance.now();let hash=0;for(let i=0;i<100000;i++)hash=(hash+Math.imul(i,31))>>>0;const c=document.querySelector('canvas'),x=c.getContext('2d');x.fillStyle='rgb(255,0,0)';x.fillRect(0,0,64,64);const pixels=[...x.getImageData(32,32,1,1).data];return {hash,pixels,ms:performance.now()-t}})()`);
 a.equal(r.hash,(31*99999*100000/2)>>>0);a.deepEqual(r.pixels,[255,0,0,255]);a.ok(Number.isFinite(r.ms));
 const img=await win.webContents.capturePage();a.ok(!img.isEmpty());
 const b=img.toBitmap(),size=img.getSize(),offset=(100*size.width+100)*4;
 a.ok(size.width>100&&size.height>100&&b.length>=offset+4);
 a.deepEqual([...b.subarray(offset,offset+4)],[51,34,17,255]);
 console.log('RENE_GRAPHICS=PASS '+JSON.stringify({js:r,gpu:app.getGPUFeatureStatus(),size}));
}).then(()=>finish(0),e=>{console.error(e);finish(1)});
