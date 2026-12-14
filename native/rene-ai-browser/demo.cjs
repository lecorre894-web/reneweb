'use strict';
const {Browser}=require('./browser.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const targets=[
 {name:'EXAMPLE',url:'https://example.com/',host:'example.com',check:p=>p.title==='Example Domain'&&p.text.includes('Example Domain')},
 {name:'GOOGLE',url:'https://www.google.com/',host:'www.google.com',check:p=>/Google/i.test(p.title)&&p.items.some(x=>x.tag==='input'||x.tag==='textarea')}
];
async function internet(b,t){
 try{
  await b.navigate(t.url);
  const end=Date.now()+45000;let last=null;
  while(Date.now()<end){
   try{
    const p=await b.snapshot();
    const d=await b.evaluate('(()=>{const n=performance.getEntriesByType("navigation")[0];return {url:location.href,ready:document.readyState,status:n?.responseStatus??null,protocol:n?.nextHopProtocol??null}})()');
    if(d.url!==p.url){await sleep(500);continue}
    const u=new URL(p.url);last={host:u.hostname,title:p.title,ready:d.ready,status:d.status,protocol:d.protocol};
    if(u.hostname===t.host&&u.protocol==='https:'&&d.ready!=='loading'&&d.status>=200&&d.status<300&&t.check(p)){
     console.log(b.engine.toUpperCase()+'_'+t.name+'_HTTPS=PASS '+JSON.stringify(last));return true;
    }
    if(d.ready==='complete'&&d.status>=400)break;
   }catch(e){last={error:String(e.message).slice(0,200)}}
   await sleep(500);
  }
  console.error(b.engine.toUpperCase()+'_'+t.name+'_HTTPS=NOT_VALIDATED '+JSON.stringify(last));return false;
 }catch(e){console.error(b.engine.toUpperCase()+'_'+t.name+'_HTTPS=NOT_VALIDATED '+e.message);return false}
}
(async()=>{
 let failed=false;
 for(const engine of ['chrome','edge']){
  const b=new Browser(engine,undefined,'compatibility'),prefix=engine.toUpperCase();
  try{
   await b.start();console.log(prefix+'_CDP=PASS '+b.version);
   // Fixed synthetic document in a fresh about:blank tab, no network,
   // no externally exposed tool for injecting arbitrary HTML.
   const tree=await b.call('Page.getFrameTree');
   await b.call('Page.setDocumentContent',{frameId:tree.frameTree.frame.id,html:'<!doctype html><title>ReneAI local probe</title><p id="probe">RENE_AI_LOCAL_12</p>'});
   const value=await b.evaluate('document.querySelector("#probe")?.textContent');
   if(value!=='RENE_AI_LOCAL_12')throw Error('Local DOM probe failed');
   console.log(prefix+'_LOCAL_DOM=PASS');
   let ok=false;
   for(const t of targets)if(await internet(b,t))ok=true;
   console.log(prefix+'_REAL_NAVIGATION='+(ok?'PASS':'NOT_VALIDATED'));
   if(!ok)failed=true;
  }catch(e){failed=true;console.error(prefix+'_PROBE=NOT_VALIDATED '+e.message)}
  finally{await b.close()}
 }
 if(failed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
