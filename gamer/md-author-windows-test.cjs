/* Actual Electron renderer + optional engines, no external traffic, temp profile. */
const {app,BrowserWindow,webContents}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'rw-gamer-cores-'));app.setPath('userData',root);fs.writeFileSync(path.join(root,'zone-sensible.json'),JSON.stringify({on:true}));
fs.cpSync(path.join(__dirname,'vendor'),path.join(root,'gamer-engines'),{recursive:true});
app.disableHardwareAcceleration();const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f,label,ms=20000){const t=Date.now();while(Date.now()-t<ms){try{let x=await f();if(x)return x}catch{}await sleep(100)}throw Error('timeout '+label)}
const cases={nes:['rene-nes.nes','blue'],gb:['rene-gb.gb','pattern'],atari2600:['rene-atari.a26','red'],psx:['rene-psx-green.exe','green'],snes:['rene-snes.sfc','red'],megadrive:['rene-megadrive.md','blue'],gba:['rene-gba.gba','green']};
const target='megadrive';const rom=process.argv.find(x=>require('./rom-library.json').some(g=>g.file===x));if(!rom)throw Error('choose a verified catalogue ROM');const color='game';const watchdog=setTimeout(()=>{console.error('RG_WIN_WATCHDOG '+target);app.exit(2)},60000);
require('../main.js');
(async()=>{await app.whenReady();const w=await until(()=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('/index.html')),'main');
const run=s=>w.webContents.executeJavaScript(s);await until(()=>run("!!document.querySelector('#bGamer')"),'toolbar');
await run("document.querySelector('#bGamer').click()");const g=await until(()=>webContents.getAllWebContents().find(x=>x.getType()==='webview'&&x.getURL()==='rg-game://app/gamer/index.html'),'gamer');
const p=s=>g.executeJavaScript(s);await until(()=>p("!!window.RGChip8"),'arcade scripts');
assert.equal(await p("typeof require"),'undefined');assert.equal(await p("typeof RW"),'undefined');
assert.ok(await p("fetch('vendor/manifest.json').then(r=>r.json()).then(m=>m.cores.length===8)"));
assert.equal(await p("fetch('https://example.com').then(()=>false,()=>true)"),true);
assert.equal(await p("fetch('rg-game://app/gamer/vendor/../protocol.cjs').then(r=>r.status)"),404);
await g.loadURL('rg-game://app/gamer/play.html?system='+target);
await until(()=>p("!!document.querySelector('#rom')&&!!window.RGSystems"),'player');
const b64=fs.readFileSync(path.join(__dirname,'diagnostics',rom)).toString('base64');
await p("(()=>{const b=Uint8Array.from(atob("+JSON.stringify(b64)+"),c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([b],"+JSON.stringify(rom)+"));document.querySelector('#rom').files=dt.files;document.querySelector('#form button').click();return true})()");
await until(()=>p("document.body.dataset.started==='1'"),'game started',30000);
await sleep(1800);const rect=await until(()=>p("(()=>{const c=document.querySelector('#game canvas');if(!c)return null;const r=c.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.floor(r.width),height:Math.floor(r.height)}})()"),'canvas');
assert.ok(rect.width>100&&rect.height>100);const frames=[];const crypto=require('node:crypto');for(let i=0;i<8;i++){if(i===2||i===4||i===6){g.sendInputEvent({type:'keyDown',keyCode:i===2?'Enter':i===4?'Right':'Z'});await sleep(160);g.sendInputEvent({type:'keyUp',keyCode:i===2?'Enter':i===4?'Right':'Z'})}await sleep(600);const im=await g.capturePage(rect);const bytes=im.toBitmap();const palette=new Set();for(let j=0;j<bytes.length;j+=16)palette.add(bytes.readUInt32LE(j));frames.push({hash:crypto.createHash('sha256').update(bytes).digest('hex'),colors:palette.size,image:im})}const image=frames.reduce((a,b)=>a.colors>=b.colors?a:b).image;const bmp=image.toBitmap();let red=0,blue=0,green=0,light=0,dark=0;
for(let i=0;i<bmp.length;i+=4){const b=bmp[i],gg=bmp[i+1],r=bmp[i+2];if(r>gg+40&&r>b+40)red++;if(b>gg+20&&b>r+20)blue++;if(gg>r+40&&gg>b+40)green++;if(r+b+gg>450)light++;if(r+b+gg<180)dark++}
const count=bmp.length/4;const good=color==='red'?red:color==='blue'?blue:color==='green'?green:Math.min(light,dark);
fs.mkdirSync(path.join(__dirname,'proofs'),{recursive:true});fs.writeFileSync(path.join(__dirname,'proofs','windows-md-'+rom+'.png'),image.toPNG());
const samples=frames.map(({hash,colors})=>({hash,colors}));const changes=new Set(samples.map(s=>s.hash)).size,maxColors=Math.max(...samples.map(s=>s.colors));const result={rom,target,samples,changes,maxColors,isolated:true,inputSent:true,inputEffectVerified:false,audioVerified:false,stateVerified:false,approved:false,status:maxColors>2&&changes>1?'FRAME_SMOKE_PASS':'FRAME_REVIEW'};fs.writeFileSync(path.join(__dirname,'proofs','md-'+rom+'.json'),JSON.stringify(result,null,2));console.log('RG_MD_GAME '+JSON.stringify(result));assert.equal(result.status,'FRAME_SMOKE_PASS');
clearTimeout(watchdog);app.exit(0)})().catch(e=>{console.error(e);clearTimeout(watchdog);app.exit(1)});
