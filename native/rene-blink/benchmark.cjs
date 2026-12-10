'use strict';
// Same deterministic workload for both engines. No live websites or accounts.
const {app,BrowserWindow,contentTracing}=require('electron');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const pins=require('./versions.json');
const mode=process.env.RW_BENCH_MODE,output=process.env.RW_BENCH_OUTPUT;
assert.ok(['reference','native'].includes(mode));assert.ok(output&&path.isAbsolute(output));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw-blink-ab-'));app.setPath('userData',dir);
const css='.row{display:grid;grid-template-columns:repeat(4,1fr);color:rgb(17,34,51)} .row.alt{color:rgb(51,34,17);padding:2px} .item{border:1px solid transparent;min-width:0}';
const html='<!doctype html><meta charset="utf-8"><style>'+css+'</style><main>'+Array.from({length:2500},(_,i)=>'<section id="r'+i+'" class="row"><span class="item">A</span><span class="item">B</span><span class="item">C</span><span class="item">D</span></section>').join('')+'</main>';
const workload=String.raw`(()=>{
 const rows=[...document.querySelectorAll('.row')];
 const t=performance.now();let sum=0;
 for(let j=0;j<20;j++){
   for(let i=0;i<rows.length;i+=7)rows[i].classList.toggle('alt');
   sum+=document.body.offsetHeight;
 }
 const ms=performance.now()-t;
 const style=getComputedStyle(rows[0]).color;
 return {ms,sum,style,nodes:document.querySelectorAll('*').length,navMs:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd};
})()`;
let server,win;const watchdog=setTimeout(()=>{console.error('Benchmark timeout');app.exit(2)},150000);
async function run(){
 assert.equal(process.versions.electron,pins.electron.version);
 assert.equal(process.versions.chrome,pins.chromium.version);
 server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)});
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 const url='http://127.0.0.1:'+server.address().port+'/';
 win=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 // Prove the engine identity outside timed repetitions to avoid trace overhead.
 await contentTracing.startRecording({included_categories:['blink']});
 await win.loadURL(url);
 assert.equal(await win.webContents.executeJavaScript("getComputedStyle(document.querySelector('.row')).color"),'rgb(17, 34, 51)');
 const tracePath=await contentTracing.stopRecording(path.join(dir,'trace.json'));
 const trace=JSON.parse(fs.readFileSync(tracePath,'utf8'));
 const patched=trace.traceEvents.some(e=>e.name==='ReneStylePreDOM');
 assert.equal(patched,mode==='native','Unexpected native engine marker');
 const samples=[];
 for(let i=0;i<8;i++){
   await win.loadURL(url+'?trial='+i);
   const v=await win.webContents.executeJavaScript(workload);
   assert.equal(v.style,'rgb(17, 34, 51)');assert.ok(v.nodes>10000&&v.sum>0);
   const metrics=app.getAppMetrics();
   const rendererKiB=metrics.filter(x=>x.type==='Tab').reduce((n,x)=>n+(x.memory?.workingSetSize||0),0);
   assert.ok(rendererKiB>0,'Renderer memory unavailable');
   if(i>0)samples.push({...v,rendererKiB});
 }
 fs.writeFileSync(output,JSON.stringify({mode,patched,versions:{electron:process.versions.electron,chrome:process.versions.chrome},samples},null,2));
 console.log('RW_BENCH_PASS',mode,samples.length);
}
runOnReady();
function runOnReady(){app.whenReady().then(run).then(()=>finish(0),e=>{console.error(e);finish(1)})}
function finish(code){clearTimeout(watchdog);try{win?.destroy();server?.close()}catch{}app.exit(code)}
