'use strict';
const {app,BrowserWindow,session}=require('electron'),a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{clean,signature}=require('./test-user-agent.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw-ua-'));app.setPath('userData',dir);
const original=app.userAgentFallback;app.userAgentFallback=clean(original);
/* Keep the process and previous windows alive until all session checks finish. */
app.on('window-all-closed',()=>{});
const windows=[];let server;const timer=setTimeout(()=>app.exit(1),45000);
app.whenReady().then(async()=>{
 server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/plain; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(req.headers['user-agent']||'')});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const endpoint='http://127.0.0.1:'+server.address().port+'/ua';
 const parts=['','persist:webtv','banc-rene','persist:rene-contact','persist:rene-biper'];
 for(const [i,p] of parts.entries()){
 const ses=p?session.fromPartition(p):session.defaultSession;
 // Same cleaning expression as main.js; exercise the real session APIs, not a mock.
 if(i<3)ses.setUserAgent(clean(ses.getUserAgent()));
 const w=new BrowserWindow({show:false,webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false}});
 windows.push(w);console.log('Checking UA session: '+(p||'default'));
 await w.loadURL(endpoint+'?session='+i);const header=await w.webContents.executeJavaScript('document.body.innerText.trim()');const ua=await w.webContents.executeJavaScript('navigator.userAgent');
 for(const s of [header,ua]){a.match(s,/^[\x20-\x7E]+$/);a.ok(s.endsWith(signature));a.equal(s.split(' ReneWeb/').length-1,1);a.doesNotMatch(s.slice(0,-signature.length),/ (?:rene-web|Rene-Web-2|Electron|Ren\S*\s?Web)\/\S+/i);a.match(s,/Chrome\/\d+\.\d+\.\d+\.\d+/);a.equal(s,clean(s))}
 console.log('PASS actual HTTP UA: '+(p||'default')+' '+header);
 }
 clearTimeout(timer);for(const w of windows)w.destroy();server.close();app.exit(0);
}).catch(e=>{console.error(e);clearTimeout(timer);server?.close();app.exit(1)});
