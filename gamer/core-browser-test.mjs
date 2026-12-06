// Real browser test of the actual René Gamer launcher, using only original test cartridges.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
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
const results=[];
try{
 for(const [system,rom] of [['nes','rene-nes.nes'],['gb','rene-gb.gb'],['atari2600','rene-atari.a26']]){
  const page=await browser.newPage({viewport:{width:1000,height:800}}),failed=[],logs=[];
  await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(origin+'/')||u.startsWith('blob:')||u.startsWith('data:'))return r.continue();failed.push('external blocked: '+u);return r.abort()});
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')logs.push(m.text().slice(0,200))});page.on('pageerror',e=>logs.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.status()+' '+r.url())});
  try{
   await page.goto(origin+'/play.html?system='+system);
   await page.locator('#rom').setInputFiles(resolve('gamer/diagnostics',rom));await page.locator('#form button').click();
   await page.waitForFunction(()=>document.body.dataset.started==='1',{},{timeout:35000});
   await page.waitForTimeout(1500);
   const cv=page.locator('#game canvas').first();await cv.waitFor({state:'visible',timeout:10000});
   const size=await cv.evaluate(x=>({width:x.width,height:x.height}));
   const png=PNG.sync.read(await cv.screenshot());let nonBlack=0,blue=0,red=0,light=0,dark=0;
   for(let i=0;i<png.data.length;i+=4){const [r,g,b]=png.data.subarray(i,i+3);if(r+g+b>45)nonBlack++;if(b>r+20&&b>g+15)blue++;if(r>g+20&&r>b+15)red++;if(r+g+b>450)light++;if(r+g+b<180)dark++}
   const pixels=png.width*png.height;
   assert.ok(size.width>0&&size.height>0&&nonBlack>pixels*.05,'Canvas did not show a nonblack frame');
   // The ROM writes a blue NES palette, a Game Boy patterned tile, or a colored Atari background.
   if(system==='nes')assert.ok(blue>pixels*.1,'Expected blue NES palette not observed');
   if(system==='gb')assert.ok(light>pixels*.05&&dark>pixels*.05,'Expected Game Boy light/dark tile pattern not observed');
   if(system==='atari2600')assert.ok(red>pixels*.1,'Expected Atari colored background not observed');
   results.push({system,status:'PASS',size,nonBlack,blue,red,light,dark,pixels});console.log('RG_BOOT '+JSON.stringify(results.at(-1)));
  }catch(e){results.push({system,status:'FAIL',reason:e.message,logs:logs.slice(-12),failed:failed.slice(-12),pageStatus:await page.locator('#status').textContent().catch(()=>null)});console.log('RG_BOOT '+JSON.stringify(results.at(-1)))}
  finally{await page.close()}
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
console.log('RG_BOOT_SUMMARY '+JSON.stringify(results));assert.ok(results.every(x=>x.status==='PASS'),'One or more actual ROM visual tests failed');
