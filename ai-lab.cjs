'use strict';
// A separate Electron entry point: never opens the personal René Web profile.
const {app,BrowserWindow,session}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const root=__dirname, profileArg=process.argv.find(x=>x.startsWith('--rw-profile='));
const temp=profileArg?path.resolve(profileArg.slice(13)):fs.mkdtempSync(path.join(os.tmpdir(),'reneweb-ai-'));
if(profileArg)fs.mkdirSync(temp,{recursive:false});
app.setPath('userData',temp);
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');
const opts=new Map(process.argv.filter(x=>x.startsWith('--rw-')).map(x=>{const i=x.indexOf('=');return i<0?[x.slice(5),'1']:[x.slice(5,i),x.slice(i+1)]}));
const mode=opts.get('mode')||'fixture';
const fixture=opts.get('fixture')||path.join(root,'ai-fixture');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(fn,label,ms=20000){const end=Date.now()+ms;while(Date.now()<end){try{const x=await fn();if(x)return x}catch(e){}await sleep(250)}throw Error('Timeout: '+label)}
const allowedWeb=new Set(['https://example.com','https://www.iana.org','https://en.wikipedia.org','https://fr.wikipedia.org','https://www.arte.tv']);
const catalogs=new Set(['iptv-org.github.io','de1.api.radio-browser.info','de2.api.radio-browser.info','fi1.api.radio-browser.info','nl1.api.radio-browser.info','at1.api.radio-browser.info','all.api.radio-browser.info']);
const fixtureHost='https://rw-fixture.test';
const defaultJob=[{op:'web.open',url:'https://example.com/'},{op:'web.read'},{op:'catalog.search',q:'Fixture',country:'GB'},{op:'wordbook.search',q:'Fixture'},{op:'media.play_fixture'},{op:'pico.status'}];
const windows=new Set(), results=[];
let web, tv, book, seq=0, tvCountry=null;
const validWeb=u=>{try{const x=new URL(u);return allowedWeb.has(x.origin)&&!x.username&&!x.password&&!x.search&&!x.hash&&x.pathname.length<500}catch(e){return false}};
const fixtureM3U='#EXTM3U\n#EXTINF:-1 tvg-id="FixtureTV.gb" group-title="General",Fixture TV UK\n'+fixtureHost+'/sample.m3u8\n#EXTINF:-1 tvg-id="FixtureFrance.fr" group-title="General",Fixture TV FR\n'+fixtureHost+'/sample.m3u8\n';
const radioFixture=[{name:'Fixture Radio UK',url_resolved:fixtureHost+'/sample.m3u8',countrycode:'GB',favicon:''}];
function response(body,type='text/plain'){return new Response(body,{status:200,headers:{'Content-Type':type,'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}})}
function fileResponse(req){
 const u=new URL(req.url), name=u.pathname.slice(1);
 if(!/^(sample\.m3u8|seg[0-9]+\.ts)$/.test(name))return new Response('',{status:404});
 const f=path.join(fixture,name);
 if(!fs.existsSync(f))return new Response('',{status:404});
 return response(fs.readFileSync(f),name.endsWith('.m3u8')?'application/vnd.apple.mpegurl':'video/mp2t');
}
function windowFor(kind){
 const s=session.fromPartition('rw-ai-'+kind+'-'+(++seq));
 s.setPermissionRequestHandler((_w,_p,cb)=>cb(false));s.setPermissionCheckHandler(()=>false);
 s.on('will-download',e=>e.preventDefault());
 const w=new BrowserWindow({show:false,width:1100,height:750,webPreferences:{session:s,sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false,backgroundThrottling:false,spellcheck:false}});
 windows.add(w);w.on('closed',()=>windows.delete(w));w.webContents.setAudioMuted(true);
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 w.webContents.on('will-attach-webview',e=>e.preventDefault());
 for(const event of ['will-navigate','will-redirect'])w.webContents.on(event,(e,url)=>{if(kind!=='web'||!validWeb(url))e.preventDefault()});
 s.webRequest.onBeforeRequest((d,cb)=>{
   let ok=false;
   try{const u=new URL(d.url);
     if(kind==='web')ok=validWeb(d.url)&&['mainFrame','subFrame','stylesheet','image','font','script','xhr','other'].includes(d.resourceType);
     else if(u.protocol==='file:'){const f=require('node:url').fileURLToPath(u);const rel=path.relative(root,f);ok=(!rel.startsWith('..')&&!path.isAbsolute(rel))&&(kind==='tv'?['webtv.html','rw-international.js','radios-secours.js','hls.min.js'].includes(rel):rel==='wordbook-page.html');if(kind==='book'&&f===path.join(temp,'wordbook.html'))ok=true}
     else if(u.protocol==='https:')ok=kind==='tv'&&(catalogs.has(u.hostname)||u.origin===fixtureHost);
     else ok=['blob:','data:'].includes(u.protocol);
   }catch(e){}
   cb({cancel:!ok});
 });
 if(kind==='tv')s.protocol.handle('https',async req=>{
   const u=new URL(req.url);
   if(u.origin===fixtureHost)return fileResponse(req);
   if(!catalogs.has(u.hostname))return new Response('',{status:403});
   if(mode==='fixture')return u.hostname==='iptv-org.github.io'?response(fixtureM3U):response(JSON.stringify(radioFixture),'application/json');
   try{
     if(u.hostname==='iptv-org.github.io'&&!/^\/iptv\/(?:countries\/[a-z]{2}|languages\/[a-z]{3}|index)\.m3u$/.test(u.pathname))return new Response('',{status:403});
     if(u.hostname!=='iptv-org.github.io'&&!/^\/json\/stations\/(?:search|byname\/[^/]+)$/.test(u.pathname))return new Response('',{status:403});
     const r=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok)return new Response('',{status:r.status});
     const body=await r.arrayBuffer();if(body.byteLength>16*1024*1024)return new Response('',{status:413});
     return response(body,r.headers.get('content-type')||'text/plain');
   }catch(e){return new Response('',{status:502})}
 });
 return w;
}
async function tvPage(country='GB'){
 if(!/^[A-Z]{2}$/.test(country))throw Error('Invalid country');
 if(tv&&!tv.isDestroyed()&&tvCountry!==country)tv.destroy();
 if(!tv||tv.isDestroyed()){tvCountry=country;tv=windowFor('tv');await tv.loadURL(pathToFileURL(path.join(root,'webtv.html')).href+'?rwlang=en&rwcountry='+country)}
 await wait(()=>tv.webContents.executeJavaScript("typeof TV!=='undefined' && typeof RADIO!=='undefined' && TV.length>0 && !!document.querySelector('#liste .carte')"),'WebTV catalogue',45000);
 return tv;
}
async function catalog(q='',country='GB'){
 const t=await tvPage(country);
 const data=await t.webContents.executeJavaScript("tout().map(c=>({name:c.n,type:c.t,country:c.cc||'',group:c.g||'',id:c.t+c.no}))");
 return data.filter(c=>(!q||c.name.toLowerCase().includes(q.toLowerCase()))&&(!country||c.country===country)).slice(0,100);
}
async function wordbook(q){
 const t=await tvPage();
 const data=await t.webContents.executeJavaScript("tout().slice(0,500).map(c=>({t:c.n,y:c.t,c:c.g||'',p:c.cc||'',e:'?',u:'',l:''}))");
 // Build the real WordBook template from public catalogue metadata only. No personal robots or history.
 const html=fs.readFileSync(path.join(root,'wordbook-page.html'),'utf8').replace('/*__RW_INTL_INLINE__*/',()=>fs.readFileSync(path.join(root,'rw-international.js'),'utf8').replace(/<\/script/gi,'<\\/script')).replace('__DONNEES__',()=>JSON.stringify(data).replace(/<\//g,'<\\/')).replace('__DATE__',()=>new Date().toISOString()).replace('__TV__','');
 const file=path.join(temp,'wordbook.html');fs.writeFileSync(file,html);
 if(book&&!book.isDestroyed())book.destroy();book=windowFor('book');
 await book.loadURL(pathToFileURL(file).href+'?rwlang=en&rwcountry=GB');
 await wait(()=>book.webContents.executeJavaScript("!!document.querySelector('#m .it')"),'WordBook');
 return book.webContents.executeJavaScript("(()=>{document.querySelector('#f').value="+JSON.stringify(q)+";document.querySelector('#f').dispatchEvent(new Event('input'));return {count:document.querySelector('#n').textContent,entries:[...document.querySelectorAll('#m .it')].slice(0,30).map(x=>x.textContent.trim())}})()");
}
async function execute(c){
 if(!c||typeof c!=='object'||Array.isArray(c))throw Error('Invalid command');
 const q=typeof c.q==='string'?c.q.slice(0,200):'';
 switch(c.op){
 case 'web.open':
   if(!validWeb(c.url))throw Error('URL outside public allowlist');
   if(!web||web.isDestroyed()){web=windowFor('web');
   if(mode==='fixture')web.webContents.session.protocol.handle('https',req=>response('<!doctype html><title>René Web AI fixture</title><h1>René Web AI bridge</h1><p>Deterministic navigation test.</p>','text/html'));}
   await web.loadURL(c.url);return {url:web.webContents.getURL(),title:web.webContents.getTitle(),source:mode};
 case 'web.read':
   if(!web||web.isDestroyed())throw Error('Open a public page first');
   return web.webContents.executeJavaScript("({title:document.title,text:(document.body?.innerText||'').slice(0,12000)})");
 case 'catalog.search':return catalog(q,c.country||'GB');
 case 'wordbook.search':return wordbook(q);
 case 'media.play_fixture':{
   if(mode!=='fixture')throw Error('Fixture playback only in fixture mode');
   const t=await tvPage();
   await t.webContents.executeJavaScript("(()=>{const c=TV.find(x=>x.n==='Fixture TV UK');if(!c)throw Error('fixture absent');if(!RWPicoV4.enabled())document.dispatchEvent(new KeyboardEvent('keydown',{key:'F9',bubbles:true}));regarde(c);return true})()");
   await wait(()=>t.webContents.executeJavaScript("(()=>{const v=document.querySelector('#lecteur');return v.videoWidth>0&&v.currentTime>1})()"),'real HLS playback',35000);
   return {playing:true,source:'synthetic HLS fixture'};
 }
 case 'pico.status':{
   if(!tv||tv.isDestroyed())throw Error('Open WebTV first');
   return tv.webContents.executeJavaScript("(()=>{const v=document.querySelector('#lecteur'),q=v.getVideoPlaybackQuality();return {resolution:[v.videoWidth,v.videoHeight],time:v.currentTime,frames:q.totalVideoFrames,dropped:q.droppedVideoFrames,adaptive:RWPicoV4.enabled(),phase:RWPicoV4.status(),monitor:document.querySelector('#reneweb-pico-monitor')?.textContent||null}})()");
 }
 default:throw Error('Unknown or forbidden command');
 }
}
app.whenReady().then(async()=>{
 let failure=false;
 try{
  if(!['fixture','public'].includes(mode))throw Error('Invalid mode');
  const job=opts.has('job')?JSON.parse(fs.readFileSync(opts.get('job'),'utf8')):mode==='fixture'?defaultJob:[{op:'web.open',url:'https://example.com/'},{op:'web.read'},{op:'catalog.search',q:'',country:'GB'},{op:'wordbook.search',q:'Arte'}];
  if(!Array.isArray(job)||job.length>20)throw Error('Expected up to 20 commands');
  for(const c of job){try{const value=await execute(c);results.push({op:c.op,ok:true,value})}catch(e){failure=true;results.push({op:c?.op,ok:false,error:String(e.message).slice(0,300)})}}
  if(mode==='fixture'&&!opts.has('job')){
    assert.equal(failure,false,JSON.stringify(results));
    assert.match(results[1].value.text,/Deterministic navigation/);
    assert.ok(results[2].value.some(x=>x.name==='Fixture TV UK'));
    assert.ok(results[3].value.entries.length>0);
    assert.ok(results[5].value.frames>0);
    assert.equal(results[5].value.adaptive,true);
    for(const c of [{op:'shell.exec'},{op:'web.open',url:'file:///etc/passwd'},{op:'web.open',url:'http://127.0.0.1/'}]){
      await assert.rejects(execute(c));
    }
    console.log('PASS: navigation, public-catalogue interface, WordBook, actual HLS, PICO, forbidden commands');
  }
 }catch(e){failure=true;results.push({ok:false,error:String(e.message).slice(0,1000)})}
 finally{
  const report={version:'AI bridge 0.1',mode,generatedAt:new Date().toISOString(),success:!failure,results};
  const json=JSON.stringify(report,null,2);console.log(json);
  if(opts.has('report'))fs.writeFileSync(opts.get('report'),json);
  for(const w of windows)if(!w.isDestroyed())w.destroy();
  app.exit(failure?1:0);
 }
});
setTimeout(()=>{console.error('AI lab hard timeout');app.exit(1)},150000).unref();
