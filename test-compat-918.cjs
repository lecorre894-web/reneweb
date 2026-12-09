'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),E=require('node:events'),h=require('./rw-compat-918.cjs');
test('client hints: real version, native headers untouched, cookies only allowlist normal mode',()=>{let x=h.headers({'Sec-GPC':'1','DNT':'1','accept-language':'fr'},'https://example.org','156.0.1.2','win32','mainFrame');a.equal(x['Sec-CH-UA'],'"Chromium";v="156", "Not_A Brand";v="24"');a.equal(x['accept-language'],'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7');a.equal(x.DNT,'1');let y={'sec-ch-ua':'original','Sec-CH-UA-Mobile':'native','Accept-Language':'en-US'};h.headers(y,'https://example.org','156.0.1.2','win32','mainFrame');a.equal(y['sec-ch-ua'],'original');a.equal(y['Sec-CH-UA-Mobile'],'native');a.equal(y['Accept-Language'],'en-US');a.deepEqual(h.headers({},'http://example.org','156'),{});a.ok(h.cookies('www.hcaptcha.com'));a.ok(!h.cookies('hcaptcha.com.evil.example'));a.ok(!h.cookies('hcaptcha.com',true));a.ok(!h.cookies('doubleclick.net'))});
test('HTTPS origin and permissions scoped to origin, embedded origin and media type',()=>{a.equal(h.origin('http://example.org'),null);a.equal(h.origin('file:///x'),null);a.ok(!h.keys('https://a.org','https://b.org','unknown'));a.ok(!h.keys('https://a.org','https://b.org','media',['unknown']));a.notDeepEqual(h.keys('https://a.org','https://b.org','media',['audio']),h.keys('https://a.org','https://b.org','media',['video']));a.notDeepEqual(h.keys('https://a.org','https://b.org','media',['audio']),h.keys('https://c.org','https://b.org','media',['audio']))});
test('permission prompt, explicit denial, private no stored grant, one-time and unknown silent check allowed',async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw918-'));try{let req,check,privateMode=false,choice=0,prompts=0;const ses={setPermissionRequestHandler:f=>req=f,setPermissionCheckHandler:f=>check=f};const win={isDestroyed:()=>false,isVisible:()=>true,isMinimized:()=>false,isFocused:()=>true};const wc={id:1,isDestroyed:()=>false,getURL:()=> 'https://a.org'};h.installPermissions(ses,{app:{getPath:()=>dir},dialog:{showMessageBox:async()=>{prompts++;return {response:choice}}},BrowserWindow:{fromWebContents:()=>win},privateMode:()=>privateMode});
 const ask=(p,t)=>new Promise(r=>req(wc,p,r,{requestingUrl:'https://a.org',mediaTypes:t}));const tick=()=>new Promise(r=>setImmediate(r));
 a.equal(await ask('media',['audio']),true);await tick();a.equal(check(wc,'media','https://a.org',{mediaType:'audio'}),true);a.equal(check(wc,'media','https://a.org',{mediaType:'video'}),false);a.equal(check(wc,'serial','https://a.org',{}),true);a.equal(await ask('serial'),false);a.equal(prompts,1);
 const before=fs.readFileSync(path.join(dir,'permissions.json'),'utf8');privateMode=true;a.equal(check(wc,'media','https://a.org',{mediaType:'audio'}),false);choice=1;a.equal(await ask('media',['video']),true);await tick();a.equal(fs.readFileSync(path.join(dir,'permissions.json'),'utf8'),before);a.equal(check(wc,'media','https://a.org',{mediaType:'video'}),false);a.equal(prompts,2);a.equal(await ask('openExternal'),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}});
test('legacy HTTP never after TLS or certificate failure; explicit original upgrade only',async()=>{a.equal(h.legacyError(-202),false);a.equal(h.legacyError(-107),false);a.equal(h.legacyError(-102),true);const app=new E();let priv=false,choice=0,prompts=0;const win={isDestroyed:()=>false,isVisible:()=>true,isMinimized:()=>false,isFocused:()=>true};const ses={};const wc=new E();wc.id=7;wc.isDestroyed=()=>false;wc.getURL=()=> 'https://old.example/';let loaded=[];wc.loadURL=async u=>loaded.push(u);const L=h.legacyController({app,dialog:{showMessageBox:async()=>{prompts++;return {response:choice}}},BrowserWindow:{fromWebContents:()=>win},privateMode:()=>priv});app.emit('web-contents-created',null,wc);const req={url:'http://old.example/',method:'GET',resourceType:'mainFrame',webContentsId:7};const tick=()=>new Promise(r=>setImmediate(r));a.equal(L.before(ses,req),'https://old.example/');wc.emit('did-fail-load',null,-202,'cert','https://old.example/',true);await tick();a.equal(prompts,0);a.equal(L.before(ses,req),'https://old.example/');wc.emit('did-fail-load',null,-102,'refused','https://old.example/',true);await tick();a.equal(prompts,1);a.deepEqual(loaded,[]);choice=1;L.before(ses,req);wc.emit('did-fail-load',null,-102,'refused','https://old.example/',true);await tick();a.deepEqual(loaded,[req.url]);a.equal(L.before(ses,req),null);priv=true;a.equal(L.before(ses,req),'https://old.example/');a.equal(L.before(ses,{...req,resourceType:'media'}),null)});

test('p919: no artificial client hints outside page navigation or on excluded Google/YouTube hosts, language and native headers preserved',()=>{
 const domains=['youtube.com','youtube-nocookie.com','youtu.be','googlevideo.com','ytimg.com','ggpht.com','google.com','google.fr','gstatic.com','googleapis.com','googleusercontent.com','doubleclick.net'];
 const types=['mainFrame','subFrame','media','xhr','image','script','other'];
 const count=o=>Object.keys(o).filter(k=>/^sec-ch-ua/i.test(k)).length;
 for(const d of domains)for(const host of [d,'cdn.'+d,d+'.'])for(const type of types){
  const v=h.headers({'Accept-Language':'fr','DNT':'1'},'https://'+host+'/video','156.0.1.2','win32',type);a.equal(count(v),0,host+' '+type);a.equal(v['Accept-Language'],'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7');a.equal(v.DNT,'1');
 }
 for(const type of [...types,undefined]){const v=h.headers({},'https://example.org/','156.0.1.2','win32',type);a.equal(count(v),['mainFrame','subFrame'].includes(type)?3:0)}
 const native={'sec-ch-ua':'original','Sec-CH-UA-Mobile':'native','Sec-CH-UA-Platform':'native','Accept-Language':'fr-FR'};
 for(const url of ['https://youtube.com/','https://example.org/'])a.deepEqual(h.headers({...native},url,'156.0.1.2','win32','mainFrame'),native);
 a.equal(count(h.headers({},'https://youtube.com.example.org/','156','win32','mainFrame')),3);
 a.deepEqual(h.headers({},'http://example.org/','156','win32','mainFrame'),{});
 const source=fs.readFileSync(path.join(__dirname,'main.js'),'utf8');a.ok(source.includes('RW918.headers(H,d.url,process.versions.chrome,process.platform,d.resourceType)'));
});

test('p920: no added Accept-Language, only bare fr is expanded',()=>{
 for(const url of ['https://r1.googlevideo.com/videoplayback','https://youtube.com/watch','https://example.org/'])for(const type of ['mainFrame','subFrame','media','xhr','image','script','other',undefined]){
  const header=h.headers({},url,'156','win32',type);a.ok(!Object.keys(header).some(k=>k.toLowerCase()==='accept-language'));
  for(const lang of ['fr-FR','en-US','fr;q=0.9','de-DE',''])a.equal(h.headers({'accept-language':lang},url,'156','win32',type)['accept-language'],lang);
  a.equal(h.headers({'accept-language':'fr'},url,'156','win32',type)['accept-language'],'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7');
 }
 a.deepEqual(h.headers({},'https://r1.googlevideo.com/videoplayback','156','win32','media'),{});
});

test('p920: each listed permission still prompts, stores scoped grants or denials, or remains one-time',async()=>{
 const tick=()=>new Promise(r=>setImmediate(r));
 for(const [p,mediaType,transient] of [['media','audio',false],['media','video',false],['geolocation',undefined,false],['notifications',undefined,false],['display-capture',undefined,true],['midi',undefined,false],['clipboard-read',undefined,true],['openExternal',undefined,true]]){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw920-'));
  try{let req,check,choice=transient?1:0,dialogs=[];
   const ses={setPermissionRequestHandler:f=>req=f,setPermissionCheckHandler:f=>check=f};
   const win={isDestroyed:()=>false,isVisible:()=>true,isMinimized:()=>false,isFocused:()=>true};
   const wc={id:1,isDestroyed:()=>false,getURL:()=> 'https://a.org'};
   h.installPermissions(ses,{app:{getPath:()=>dir},dialog:{showMessageBox:async(_w,d)=>{dialogs.push(d);return {response:choice}}},BrowserWindow:{fromWebContents:()=>win}});
   const ask=(site='https://a.org')=>new Promise(r=>req(wc,p,r,{requestingUrl:site,mediaTypes:mediaType?[mediaType]:undefined,externalURL:'mailto:info@example.org'}));
   const checked=(site='https://a.org')=>check(wc,p,site,{mediaType});
   a.equal(checked(),false,p);a.equal(await ask(),true,p);await tick();a.equal(dialogs.length,1,p);
   a.match(dialogs[0].title,/autorisation/);a.ok(dialogs[0].buttons.includes('Refuser'));a.ok(dialogs[0].buttons.includes('Autoriser cette fois seulement'));
   a.equal(checked(),!transient,p);a.equal(checked('https://b.org'),false,p);
   a.equal(await ask(),true,p);await tick();a.equal(dialogs.length,transient?2:1,p);
   choice=transient?0:1;a.equal(await ask('https://b.org'),false,p);await tick();a.equal(checked('https://b.org'),false,p);
   const n=dialogs.length;a.equal(await ask('https://b.org'),false,p);await tick();a.equal(dialogs.length,n+(transient?1:0),p);
   if(transient)a.equal(fs.existsSync(path.join(dir,'permissions.json')),false,p);
   else{const stored=JSON.parse(fs.readFileSync(path.join(dir,'permissions.json'),'utf8'));a.ok(Object.values(stored).includes(true));a.ok(Object.values(stored).includes(false));}
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
 }
});
