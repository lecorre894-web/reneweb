'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ENGINES=Object.freeze({
 rene:Object.freeze({family:'Blink',runtime:'René Chromium',provider:'native',role:'primary'}),
 chromium:Object.freeze({family:'Blink',runtime:'Playwright Chromium',provider:'chromium',role:'reference'}),
 opera:Object.freeze({family:'Blink',runtime:'Opera desktop',provider:'chromium',role:'optional-reference'}),
 edge:Object.freeze({family:'Blink',runtime:'Microsoft Edge',provider:'chromium',role:'reference'}),
 firefox:Object.freeze({family:'Gecko',runtime:'Playwright Firefox',provider:'firefox',role:'reference'}),
 safari:Object.freeze({family:'WebKit',runtime:'Playwright WebKit (not Safari)',provider:'webkit',role:'reference'})
});
function resolve(id,operaPath){
 if(!Object.hasOwn(ENGINES,id))throw Error('Unknown engine');
 const engine=ENGINES[id];
 if(id==='rene')throw Error('Use native René Blink proof and benchmark; no substitution');
 const options={headless:true,timeout:30000};
 if(engine.family==='Blink')options.chromiumSandbox=true;
 if(id==='edge')options.channel='msedge';
 if(id==='opera'){
   if(!operaPath||!path.isAbsolute(operaPath)||!fs.statSync(operaPath).isFile())throw Error('Opera needs explicit local executable');
   options.executablePath=operaPath;
 }
 return {id,...engine,options};
}
function choose({mode='normal',requested='rene',privateMode=false,media=false,authenticated=false}={}){
 if(!Object.hasOwn(ENGINES,requested))throw Error('Unknown engine');
 // No automatic alternate renderer for private, authenticated or media sessions.
 if(mode!=='lab'||privateMode||media||authenticated)return 'rene';
 return requested;
}
async function inspect(pw,id,{operaPath,html,check}){
 const desc=resolve(id,operaPath);
 const driver=pw[desc.provider];
 const browser=await driver.launch(desc.options);
 try{
  const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:false,serviceWorkers:'block'});
  try{
   // Deliberately isolated: tests never receive real user pages, cookies or credentials.
   await context.route('**/*',r=>r.abort());
   const page=await context.newPage();
   await page.setContent(html,{waitUntil:'load',timeout:15000});
   const result=await page.evaluate(check);
   assert.equal(result.color,'rgb(17, 34, 51)');
   assert.equal(result.columns,2);
   assert.equal(result.width,100);
   assert.equal(result.domCount,4);
   if(id==='opera')assert.match(result.ua,/\bOPR\//,'Opera identity missing');
   if(id==='edge')assert.match(result.ua,/\bEdg\//,'Edge identity missing');
   if(id==='firefox')assert.match(result.ua,/\bFirefox\//,'Gecko distribution identity missing');
   if(id==='safari')assert.match(result.ua,/\bAppleWebKit\//,'WebKit distribution identity missing');
   return {id,family:desc.family,runtime:desc.runtime,version:browser.version(),result};
  }finally{await context.close()}
 }finally{await browser.close()}
}
module.exports={ENGINES,resolve,choose,inspect};
