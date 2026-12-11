'use strict';
// A standard Electron must fail this probe: the event exists only in the patch.
const {app,BrowserWindow,contentTracing}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const http=require('node:http');
const pins=require('./versions.json');
const {nativeMarker,rendererMarker}=require('./trace_marker.cjs');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'rene-blink-probe-'));
app.setPath('userData',root);
let win,server;
const timeout=setTimeout(()=>{console.error('Native probe timeout');app.exit(2)},150000);
app.whenReady().then(async()=>{
 if(process.versions.electron!==pins.electron.version||process.versions.chrome!==pins.chromium.version)throw Error('Unexpected native engine version '+JSON.stringify(process.versions));
 server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<!doctype html><style>.probe{color:rgb(17,34,51)}</style><div class="probe" id="proof">René Blink</div>')});
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 await contentTracing.startRecording({included_categories:['blink','renderer']});
 win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
 await win.loadURL('http://127.0.0.1:'+server.address().port+'/');
 const value=await win.webContents.executeJavaScript("getComputedStyle(document.getElementById('proof')).color");
 if(value!=='rgb(17, 34, 51)')throw Error('CSS cascade changed: '+value);
 const trace=await contentTracing.stopRecording(path.join(root,'trace.pftrace'));
 if(!nativeMarker(trace))throw Error('Native Blink trace missing: official/unpatched engine rejected');
 if(!rendererMarker(trace))throw Error('Native Electron Renderer traces missing');
 console.log('RENE_NATIVE_RENDERER=PASS');
 console.log('RENE_NATIVE_BLINK=PASS '+process.versions.electron+' '+process.versions.chrome);
}).then(()=>finish(0),e=>{console.error(e);finish(1)});
function finish(code){clearTimeout(timeout);try{win?.destroy();server?.close()}catch{}app.exit(code)}
