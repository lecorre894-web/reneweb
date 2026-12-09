'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve('dailymotion-proof');fs.mkdirSync(out,{recursive:true});
const port=process.env.RW_CDP_PORT||9337,root='http://127.0.0.1:'+port,wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=30000){const t=Date.now();let error;while(Date.now()-t<ms){try{const x=await fn();if(x)return x}catch(e){error=e.message}await wait(400)}throw Error('Timeout '+(error||''))}
const targets=async()=>await (await fetch(root+'/json/list',{signal:AbortSignal.timeout(3000)})).json();
function cdp(t,method,params={}){return new Promise((ok,no)=>{const ws=new WebSocket(t.webSocketDebuggerUrl);let done=false;const finish=(e,v)=>{if(done)return;done=true;clearTimeout(timer);ws.close();e?no(e):ok(v)};const timer=setTimeout(()=>finish(Error('CDP timeout '+method)),12000);ws.onopen=()=>ws.send(JSON.stringify({id:1,method,params}));ws.onerror=()=>finish(Error('CDP socket'));ws.onmessage=e=>{const x=JSON.parse(e.data);if(x.id!==1)return;if(x.error||x.result?.exceptionDetails)finish(Error(JSON.stringify(x.error||x.result.exceptionDetails)));else finish(null,x.result)}})}
const run=async(t,expression)=> (await cdp(t,'Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true})).result.value;
const dm=t=>{try{return /(^|\.)dailymotion\.com$|(^|\.)dmcdn\.net$/.test(new URL(t.url).hostname)}catch{return false}};
async function shot(t,n){try{const x=await cdp(t,'Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(x.data,'base64'))}catch(e){console.log('Screenshot unavailable',e.message)}}
async function inspect(t){return run(t,"(()=>({url:location.href,ua:navigator.userAgent,title:document.title,links:[...document.querySelectorAll('a[href]')].map(a=>a.href).filter(x=>/dailymotion\\.com\\/video\\//.test(x)).slice(0,20),images:[...document.images].filter(i=>i.complete&&i.naturalWidth>80).length,videos:[...document.querySelectorAll('video')].map(v=>({time:v.currentTime,paused:v.paused,ready:v.readyState,width:v.videoWidth,height:v.videoHeight,error:v.error?.message||null,ad:!!document.querySelector('[data-testid*=ad-playing]')})),text:document.body?.innerText?.slice(0,500)}))()")}
async function consent(t){try{await run(t,"(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^(tout refuser|refuser tout|reject all|decline all|continue without accepting|continuer sans accepter)$/i.test(x.innerText.trim()));if(b)b.click();return !!b})()")}catch{}}
(async()=>{const main=await until(async()=> (await targets()).find(x=>/\/index\.html(?:$|\?)/.test(x.url)&&x.webSocketDebuggerUrl),45000);
await until(()=>run(main,"typeof ouvre==='function'&&!!document.querySelector('#adr')"));
await run(main,"ouvre('https://www.dailymotion.com/fr');true");
const home=await until(async()=> (await targets()).find(x=>dm(x)&&x.webSocketDebuggerUrl),45000);
let hs;for(let i=0;i<15;i++){await consent(home);try{hs=await inspect(home);if(hs.links.length&&hs.images>0)break}catch{}await wait(1000)}
console.log('DM_HOME',JSON.stringify(hs));await shot(main,'01-home');
assert.ok(hs&&/^[\x20-\x7E]+$/.test(hs.ua)&&!/ (?:Electron|Ren\S*\s?Web|rene-web)\/\S+/i.test(hs.ua),'Incorrect UA');
const urls=[...new Set([...(hs.links||[]).filter(u=>/^https:\/\/www\.dailymotion\.com\/video\/[a-z0-9]+(?:[?#]|$)/i.test(u)).slice(0,2),'https://www.dailymotion.com/video/xirk0w','https://www.dailymotion.com/video/xmpggg'])].slice(0,4);
let result=null,attempts=[];
for(const u of urls){try{await run(main,'ouvre('+JSON.stringify(u)+');true');const id=new URL(u).pathname.split('/').pop();const page=await until(async()=> (await targets()).find(t=>dm(t)&&t.url.includes('/video/'+id)&&t.webSocketDebuggerUrl),30000);await consent(page);let first=null;
 const end=Date.now()+30000;while(Date.now()<end&&!result){for(const t of (await targets()).filter(t=>dm(t)&&t.webSocketDebuggerUrl)){try{await consent(t);const s=await inspect(t);if(s.videos.length){await run(t,"(()=>{for(const v of document.querySelectorAll('video'))if(v.paused)v.play().catch(()=>{});return true})()");const v=s.videos.find(v=>v.width>0&&v.ready>=2&&!v.paused&&!v.ad);if(v){if(first&&first.target===t.id&&v.time-first.v.time>=2){result={requested:u,target:t.url,first:first.v,second:v,ua:s.ua};break}if(!first||first.target!==t.id||v.time<first.v.time)first={target:t.id,v}}}}catch{}}
 if(!result)await wait(1000)}
 attempts.push({url:u,observed:await inspect(page).catch(()=>null),result});await shot(main,'video-'+id);if(result)break;
}catch(e){attempts.push({url:u,error:e.message})}}
fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({home:hs,attempts,result},null,2));console.log('DM_RESULT',JSON.stringify(result));assert.ok(result,'No moving video observed in real Dailymotion player');console.log('DM_PLAYBACK_PASS: decoded video and clock progression; ad exclusion not fully verifiable; not proof of all videos');
})().catch(e=>{console.error(e);process.exitCode=1});
