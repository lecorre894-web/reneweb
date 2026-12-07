const {app,BrowserWindow,webContents}=require('electron');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw-live-public-'));app.setPath('userData',dir);
const key='0123456789abcdef01234567';fs.writeFileSync(path.join(dir,'telecommande.json'),JSON.stringify({k:key}));
app.disableHardwareAcceleration();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=20000){const t=Date.now();let err;while(Date.now()-t<ms){try{const x=await fn();if(x)return x}catch(e){err=e}await sleep(250)}throw Error('Timeout '+(err?.message||''))}
const base='http://127.0.0.1:8740',state=()=>fetch(base+'/etat?k='+key).then(r=>r.json());
const timer=setTimeout(()=>app.exit(1),450000);
require('./main.js');
(async()=>{await app.whenReady();await until(async()=> (await fetch(base+'/etat?k='+key)).ok);
const main=await until(()=>BrowserWindow.getAllWindows().find(w=>/\/index\.html$/.test(w.webContents.getURL())));
await until(()=>main.webContents.executeJavaScript("!!document.querySelector('#bTV')"));await main.webContents.executeJavaScript("document.querySelector('#bTV').click()");
const guest=await until(()=>webContents.getAllWebContents().find(w=>w.getType()==='webview'&&/webtv\.html/.test(w.getURL())));
guest.setBackgroundThrottling(false);
const g=js=>guest.executeJavaScript(js);
await until(()=>g("typeof TV!=='undefined'&&typeof RADIO!=='undefined'&&document.querySelector('#rw-catalog-progress')?.dataset.percent==='100'"),90000);
console.log('RW_PUBLIC_CATALOG',await g("JSON.stringify({tv:TV.length,radio:RADIO.length})"));
const phone=new BrowserWindow({width:430,height:900,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
await phone.loadURL(base+'/t?k='+key);const p=js=>phone.webContents.executeJavaScript(js);
await until(()=>p("!!document.querySelector('#bVal')"));
const proof=path.join(__dirname,'remote-public-proofs');fs.mkdirSync(proof,{recursive:true});
async function click(sel,hold=0){const pos=await p("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");if(!e)throw Error('Missing target');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);return {x,y,hit:e.contains(document.elementFromPoint(x,y))}})()");assert.ok(pos.hit,'Overlay '+sel);phone.focus();phone.webContents.sendInputEvent({type:'mouseMove',x:pos.x,y:pos.y});phone.webContents.sendInputEvent({type:'mouseDown',x:pos.x,y:pos.y,button:'left',clickCount:1});if(hold)await sleep(hold);phone.webContents.sendInputEvent({type:'mouseUp',x:pos.x,y:pos.y,button:'left',clickCount:1});await sleep(200)}
const sample=kind=>g("(()=>{const m="+(kind==='radio'?"window.__a":"document.querySelector('#lecteur')")+";return {kind:cur?.t,name:cur?.n,url:cur?.u,paused:m?.paused,time:m?.currentTime,ready:m?.readyState,width:m?.videoWidth||0,height:m?.videoHeight||0,error:m?.error?.message||null}})()");
async function moving(kind,name){const a=await until(async()=>{const x=await sample(kind);return x.kind===kind&&x.name===name&&!x.paused&&x.ready>=2&&Number.isFinite(x.time)&&(kind==='radio'||x.width>0&&x.height>0)?x:null},22000);await sleep(2500);const b=await sample(kind);assert.equal(b.name,name);assert.ok(!b.paused&&b.time-a.time>=1,'Playback did not advance '+JSON.stringify({a,b}));return {a,b}}
async function test(kind,queries){const failures=[];for(const q of queries){try{await p("document.querySelector('#q').value='';document.querySelector("+JSON.stringify(kind==='radio'?'#bRad':'#bTV')+").click();document.querySelector('#q').value="+JSON.stringify(q)+";document.querySelector('#qGo').click()");await until(()=>p("!!document.querySelector('#sug [data-i]')"),15000);const name=await p("document.querySelector('#sug [data-i] span').textContent");await click('#sug [data-i]');await click('#bVal',1250);const first=await moving(kind,name);await click('#bPP');await until(async()=>{const x=await sample(kind);return x.name===name&&x.paused});await click('#bPP');const second=await moving(kind,name);const st=await state();console.log('RW_PUBLIC_'+kind.toUpperCase()+'_PASS',JSON.stringify({name,first,second,remote:st.now}));fs.writeFileSync(path.join(proof,kind+'-remote.png'),(await phone.webContents.capturePage()).toPNG());fs.writeFileSync(path.join(proof,kind+'-player.png'),(await guest.capturePage()).toPNG());return true}catch(e){failures.push({q,error:e.message,player:await sample(kind).catch(()=>null)});console.log('RW_PUBLIC_ATTEMPT_FAIL',JSON.stringify(failures.at(-1)))}}console.log('RW_PUBLIC_'+kind.toUpperCase()+'_FAIL',JSON.stringify(failures));return false}
const tv=await test('tv',['France 24','TV5MONDE','Al Jazeera','NASA']);
const radio=await test('radio',['FIP','France Inter','Radio Paradise','RFI']);
clearTimeout(timer);app.exit(tv&&radio?0:1);
})().catch(e=>{console.error(e);clearTimeout(timer);app.exit(1)});
