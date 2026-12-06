// Real browser test of the actual René Gamer launcher, using only original test cartridges.
import {createServer} from 'node:http';
import {readFile,stat,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(resolve('.gamer-install/package.json'));
const {chromium}=require('playwright'),{PNG}=require('pngjs');
const root=resolve('gamer');
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.data':'application/octet-stream','.zip':'application/zip'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');const p=resolve(root,'.'+decodeURIComponent(u.pathname));if(!p.startsWith(root+sep)||!(await stat(p)).isFile())throw Error('not found');res.setHeader('Content-Type',mime[extname(p)]||'application/octet-stream');res.end(await readFile(p))}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--no-sandbox']});
const results=[];const target=process.argv[2];if(!['snes','megadrive','gba'].includes(target))throw Error('Choose a single test');await mkdir('gamer/proofs',{recursive:true});const watchdog=setTimeout(()=>{console.error('RG_WATCHDOG '+target);process.exit(2)},55000);
try{
 for(const [system,rom] of ({snes:[['snes','rene-snes.sfc']],megadrive:[['megadrive','rene-megadrive.md']],gba:[['gba','rene-gba.gba']]}[target])){
  const page=await browser.newPage({viewport:{width:1000,height:800}}),failed=[],logs=[];page.setDefaultTimeout(5000);console.log('RG_TRY '+system+' '+rom);
  await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(origin+'/')||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();failed.push('external blocked: '+u);return r.abort()});
  page.on('console',m=>{const t=m.text().slice(0,300);if(m.type()==='error'||m.type()==='warning'){logs.push(t);console.log('RG_BROWSER '+t)}});page.on('pageerror',e=>logs.push(e.message));page.on('response',r=>{if(r.url().includes('/cores/'))console.log('RG_CORE '+r.status()+' '+r.url());if(r.status()>=400)failed.push(r.status()+' '+r.url())});
  try{
   await page.goto(origin+'/play.html?system='+system);
   await page.locator('#rom').setInputFiles(resolve('gamer/diagnostics',rom));await page.locator('#form button').click();
   console.log('RG_LAUNCH '+system);await page.waitForFunction(()=>document.body.dataset.started==='1',{},{timeout:20000});console.log('RG_STARTED '+system);
   await page.waitForTimeout(1500);
   const cv=page.locator('#game canvas').first();await cv.waitFor({state:'visible',timeout:10000});
   if(system==='neogeo')throw Error('Invalid Neo Geo content unexpectedly reported game started');
   const size=await cv.evaluate(x=>({width:x.width,height:x.height}));
   const shot=await cv.screenshot({timeout:5000,animations:'disabled'});await writeFile('gamer/proofs/'+target+'.png',shot);const png=PNG.sync.read(shot);let nonBlack=0,blue=0,red=0,light=0,dark=0,green=0,magenta=0;
   for(let i=0;i<png.data.length;i+=4){const [r,g,b]=png.data.subarray(i,i+3);if(r+g+b>45)nonBlack++;if(b>r+20&&b>g+15)blue++;if(r>g+20&&r>b+15)red++;if(g>r+40&&g>b+40)green++;if(r>g+40&&b>g+40)magenta++;if(r+g+b>450)light++;if(r+g+b<180)dark++}
   const pixels=png.width*png.height;
   assert.ok(size.width>0&&size.height>0&&nonBlack>pixels*.05,'Canvas did not show a nonblack frame');
   // The ROM writes a blue NES palette, a Game Boy patterned tile, or a colored Atari background.
   if(system==='nes')assert.ok(blue>pixels*.1,'Expected blue NES palette not observed');
   if(system==='gb')assert.ok(light>pixels*.05&&dark>pixels*.05,'Expected Game Boy light/dark tile pattern not observed');
   if(system==='atari2600')assert.ok(red>pixels*.1,'Expected Atari colored background not observed');
   if(system==='snes')assert.ok(red>pixels*.2,'Expected red SNES backdrop');if(system==='megadrive')assert.ok(blue>pixels*.2,'Expected blue Genesis backdrop');if(system==='gba')assert.ok(green>pixels*.2,'Expected green GBA bitmap');
   results.push({system,rom,status:'PASS',size,red,blue,green,magenta,pixels});console.log('RG_BOOT '+JSON.stringify(results.at(-1)));
  }catch(e){results.push({system,rom,status:system==='neogeo'?'NEGATIVE_OBSERVED':'FAIL',reason:e.message,logs:logs.slice(-12),failed:failed.slice(-12),pageStatus:await page.locator('#status').textContent().catch(()=>null),started:await page.evaluate(()=>document.body.dataset.started||null),coreResources:await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>x.name).filter(x=>x.includes('/cores/')))});console.log('RG_BOOT '+JSON.stringify(results.at(-1)))}
  finally{await page.close()}
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
clearTimeout(watchdog);console.log('RG_BOOT_SUMMARY '+JSON.stringify(results));if(target==='neo'){const neo=results[0];assert.ok(neo.status==='NEGATIVE_OBSERVED'&&!neo.started&&neo.coreResources.some(x=>x.includes('fbneo')),'Neo Geo negative test not confirmed')}else assert.equal(results[0].status,'PASS');
