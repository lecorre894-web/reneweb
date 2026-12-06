const {app,BrowserWindow,webContents}=require('electron'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw-gamer-'));app.setPath('userData',dir);fs.writeFileSync(path.join(dir,'zone-sensible.json'),JSON.stringify({on:true}));app.disableHardwareAcceleration();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));async function until(f,ms=20000){const t=Date.now();while(Date.now()-t<ms){try{const x=await f();if(x)return x}catch(e){}await sleep(100)}throw Error('timeout')}
const watchdog=setTimeout(()=>{console.error('Gamer watchdog');app.exit(1)},90000);require('../main.js');
(async()=>{await app.whenReady();const w=await until(()=>BrowserWindow.getAllWindows().find(x=>x.webContents.getURL().includes('index.html')));const run=js=>w.webContents.executeJavaScript(js);await until(()=>run("!!document.querySelector('#bGamer')"));await run("document.querySelector('#bGamer').click()");
const g=await until(()=>webContents.getAllWebContents().find(x=>x.getType()==='webview'&&x.getURL().split('?')[0].endsWith('/gamer/index.html')));const p=js=>g.executeJavaScript(js);
await until(()=>p("!!window.RGChip8&&document.querySelectorAll('#systems article').length===31"));assert.equal(await p("typeof require"),'undefined');assert.equal(await p("typeof RW"),'undefined');
await p("document.querySelector('#demo').click()");await until(()=>p("cpu&&cpu.pixels.some(Boolean)"));let x=await p("cpu.v[0]");await p("window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))");await sleep(400);await p("window.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight'}))");assert.notEqual(await p("cpu.v[0]"),x);
assert.ok(await p("Array.from(ctx.getImageData(0,0,64,32).data).some((v,i)=>i%4===0&&v===155)"));
await p("document.querySelector('#pause').click()");const pc=await p("cpu.pc");await sleep(300);assert.equal(await p("cpu.pc"),pc);
await g.executeJavaScript("document.querySelector('#full').click()",true);
await until(()=>p("!!document.fullscreenElement"));await g.executeJavaScript("document.exitFullscreen()",true);await until(()=>p("!document.fullscreenElement"));
await p("document.querySelector('#save').click()");const saved=await p("JSON.parse(localStorage.getItem('rg-chip8-save-v1'))");
assert.equal(saved.pc,pc);g.reload();await until(()=>p("!!window.RGState&&!!window.RGGames"));
await p("document.querySelector('#restore').click();running=false");assert.equal(await p("cpu.pc"),saved.pc);assert.equal(await p("cpu.v[0]"),saved.v[0]);
await p("document.querySelector('#stars').click()");await until(()=>p("cpu&&cpu.pixels.some(Boolean)"));
await p("Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{connected:true,axes:[.9,0],buttons:[]}]})");
const padBefore=await p("cpu.v[0]");await sleep(350);assert.notEqual(await p("cpu.v[0]"),padBefore);await p("delete navigator.getGamepads");
assert.equal(await p("fetch('https://example.com').then(()=>false,()=>true)"),true);
assert.equal(await p("fetch('rg-game://app/gamer/protocol.cjs').then(r=>r.status)"),404);
await p("document.querySelector('#pet').click()");await p("document.querySelector('[data-act=feed]').click()");const before=await p("JSON.parse(localStorage.getItem('rg-pet-v1'))");assert.ok(before.food>95);g.reload();await until(()=>p("!!window.RGPet&&document.querySelectorAll('#stats meter').length===4"));assert.equal(await p("JSON.parse(localStorage.getItem('rg-pet-v1')).born"),before.born);
await p("document.querySelector('#library').click()");assert.equal(await p("document.querySelectorAll('#systems article').length"),31);assert.ok(await p("document.querySelector('#systems').textContent.includes('Xbox Series')"));
assert.equal(await p("document.querySelectorAll('#homebrew [data-game]').length"),4);
for(const id of ['meteor','catch','pursuit','stars']){await p("document.querySelector('#library').click()");await p("document.querySelector('[data-game="+id+"]').click()");await until(()=>p("running&&cpu&&cpu.pixels.some(Boolean)"));assert.equal(await p("document.querySelector('#gameSelect').value"),id)}
console.log('RG_LIBRARY_UI_PASS');
const count=await run("document.querySelectorAll('#vues > *').length");await run("document.querySelector('#bGamer').click()");assert.equal(await run("document.querySelectorAll('#vues > *').length"),count);
await p("document.querySelector('#library').click()");await p("document.querySelector('#homebrew a[href=\"nes.html\"]').click()");await until(()=>p("!!window.RGNES&&!!window.RGNESGame"));await p("document.querySelector('#nesStart').click()");await until(()=>p("nes&&running&&nes.cpu.mem[0]===32"));await p("window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))");await until(()=>p("nes.cpu.mem[0]!==32"));await p("window.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight'}))");await p("document.querySelector('#nesSave').click()");assert.ok(await p("!!localStorage.getItem('rg-nes-'+romKey)"));assert.equal(await p("typeof require"),'undefined');console.log('RG_NES_UI_PASS');
console.log('RW_GAMER_UI '+JSON.stringify({platforms:31,canvasRendered:true,keyboardMovesSprite:true,pauseWorks:true,petReloadPersistence:true,reusesTab:true,noNodeBridge:true,saveReload:true,simulatedGamepad:true,originalStarsGame:true,externalNetworkDenied:true,fullscreen:true}));clearTimeout(watchdog);app.exit(0)})().catch(e=>{console.error(e);clearTimeout(watchdog);app.exit(1)});
