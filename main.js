// René Web v3 — navigateur maison, sans Google : Bouclier (pubs, pisteurs, cookies tiers), HTTPS forcé, onglet privé, favoris, historique, téléchargements
const {app,BrowserWindow,ipcMain,session,webContents}=require('electron');/*v9.1.7 UA propre pour toutes les fenêtres*/try{app.userAgentFallback=app.userAgentFallback.replace(/ (rene-web|Rene-Web-2|Electron|Ren\S*\s?Web)\/\S+/gi,'').replace(/[^\x20-\x7E]/g,'')+' ReneWeb/'+app.getVersion()/*v9.2.0*/}catch(e){}/*v8.4*/global.RW_ZS=(()=>{try{return JSON.parse(require('fs').readFileSync(require('path').join(app.getPath('userData'),'zone-sensible.json'),'utf8')).on===true}catch(e){return false}})();const path=require('path');const {spawn,execFile}=require('child_process');
// ---------- DOUBLE ROBOT (explorateur + préchargeur) dans WSL ----------
const wsl=(cmd,args=[])=>['-e','bash','-c',cmd,'_',...args];let robotProc=null;
/*v8.1 René Robot en JavaScript*/const robotCherche=q=>Promise.resolve().then(()=>{try{return require('./robot.js').cherche(app.getPath('userData'),q)}catch(x){return 'muet (robot absent)'}});
ipcMain.on('robot',(e,mode,mo)=>{const lg=l=>W?.webContents.send('robot-ligne',l);require('./robot.js').robot(app.getPath('userData'),mode,mo||20,lg).finally(()=>W?.webContents.send('robot-fin'))});
ipcMain.on('robot-stop',()=>require('./robot.js').stop());
app.commandLine.appendSwitch('disable-features','SpellcheckService,MediaRouter,OptimizationHints,Translate,AutofillServerCommunication,InterestFeedContentSuggestions,PrivacySandboxSettings4');
app.commandLine.appendSwitch('disable-background-networking');/*v9.2.2*/app.commandLine.appendSwitch('disable-direct-composition-video-overlays');/*v3.5 video*/app.commandLine.appendSwitch('use-angle','d3d11');/* René GPU+: respect Chromium driver safety blocklist. *//* René GPU+: native raster selection. */ /* René GPU+: native compositor selects copy strategy. */app.commandLine.appendSwitch('lang','fr');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
// ---------- BOUCLIER : liste maison des régies pub et pisteurs ----------
const PISTEURS=`doubleclick.net googlesyndication.com googleadservices.com google-analytics.com googletagmanager.com googletagservices.com adservice.google.com analytics.google.com
2mdn.net admob.com app-measurement.com firebaseinstallations.googleapis.com facebook.net connect.facebook.net graph.facebook.com pixel.facebook.com
amazon-adsystem.com adsystem.amazon.com scorecardresearch.com quantserve.com quantcount.com criteo.com criteo.net taboola.com outbrain.com
adnxs.com rubiconproject.com pubmatic.com openx.net casalemedia.com indexww.com smartadserver.com teads.tv adform.net adsrvr.org
bidswitch.net media.net yieldmo.com sharethrough.com triplelift.com 3lift.com rlcdn.com crwdcntrl.net bluekai.com demdex.net omtrdc.net
everesttech.net krxd.net exelator.com mathtag.com contextweb.com sonobi.com spotxchange.com spotx.tv tremorhub.com advertising.com
hotjar.com hotjar.io mouseflow.com fullstory.com clarity.ms bat.bing.com ads.linkedin.com px.ads.linkedin.com snap.licdn.com
ads-twitter.com static.ads-twitter.com analytics.twitter.com ads.tiktok.com analytics.tiktok.com business-api.tiktok.com
mixpanel.com segment.io segment.com amplitude.com heap.io heapanalytics.com newrelic.com nr-data.net optimizely.com
chartbeat.com chartbeat.net parsely.com xiti.com ati-host.net at-internet.com eulerian.net weborama.fr weborama.com
yandex.ru/metrika mc.yandex.ru adriver.ru moatads.com doubleverify.com adsafeprotected.com iasds01.com
zemanta.com revcontent.com mgid.com adblade.com propellerads.com popads.net popcash.net exoclick.com juicyads.com
trafficjunky.net adcash.com hilltopads.net onclickads.net zedo.com serving-sys.com sizmek.com flashtalking.com
branch.io adjust.com appsflyer.com kochava.com onesignal.com pushwoosh.com cdn.onesignal.com
consensu.org quantcast.com cookielaw.org onetrust.com trustarc.com didomi.io sp-prod.net
addthis.com sharethis.com disqusads.com tynt.com bounceexchange.com cxense.com piano.io tinypass.com
ligatus.com plista.com smartclip.net stickyadstv.com nativeads.com adskeeper.com lijit.com sovrn.com
gumgum.com kargo.com undertone.com yieldlab.net adition.com theadex.com emetriq.de
sentry-cdn.com browser.sentry-cdn.com bugsnag.com loggly.com`.split(/\s+/).filter(Boolean);
const LISTE=new Set(PISTEURS.map(d=>d.split('/')[0]));
const estPisteur=h=>{h=(h||'').toLowerCase();while(h.includes('.')){if(LISTE.has(h))return true;h=h.slice(h.indexOf('.')+1)}return false};
const racine=h=>{const p=(h||'').split('.');return p.slice(-2).join('.')};
const hote=u=>{try{return new URL(u).hostname}catch(e){return ''}};
let baisses=new Set(),httpsForce=true;const YTLIBRE=/(^|\.)(youtube\.com|youtube-nocookie\.com)$/;/*v9.2.1 YouTube sans bloqueur*/const compte=new Map();
/*v9.1.8 passe-partout — Claude, garde-fous de confidentialité*/
const RW918=require('./rw-compat-918.cjs');
const rw918Private=ses=>global.RW_ZS||ses===session.fromPartition('prive');
const rw918Legacy=RW918.legacyController({app,dialog:require('electron').dialog,BrowserWindow,privateMode:rw918Private,httpsEnabled:()=>httpsForce});
const RWTurboPlus=require('./rw-turbo-plus.cjs');
const rwPlusSettings=RWTurboPlus.startup(app,!!global.RW_ZS);
const RWEngine=require('./rw-engine.cjs');
const RWScheduler=require('./rw-scheduler.cjs');
const rwScheduler=RWScheduler.create({app,webContents,session,privateMode:()=>!!global.RW_ZS,role:RWEngine.role,powerMonitor:require('electron').powerMonitor});
const rwEngine=RWEngine.install({app,ipcMain,session,webContents,host:()=>W,privateMode:()=>!!global.RW_ZS,scheduler:rwScheduler});
function arme(ses){
 ses.setSpellCheckerEnabled(false);ses.setUserAgent(ses.getUserAgent().replace(/ (rene-web|Rene-Web-2|Electron|Ren\S*\s?Web)\/\S+/gi,'').replace(/[^\x20-\x7E]/g,'')+' ReneWeb/'+app.getVersion()/*v9.2.0*/,RW918.LANG);/*v3.4 UA vrai moteur*/
 ses.webRequest.onBeforeRequest({urls:['*://*/*']},(d,cb)=>{
   rwEngine.begin(ses,d);
  const h=hote(d.url),page=hote(d.referrer||'')||h;
  if(d.resourceType==='mainFrame'){
   const redirectURL=rw918Legacy.before(ses,d);if(redirectURL)return cb({redirectURL});
   return cb({})}
  if(global.RW_BD&&d.resourceType==='image')return cb({cancel:true});if(!(baisses.has(racine(page))||/*v9.2.1*/YTLIBRE.test(page))&&estPisteur(h)){const id=d.webContentsId;compte.set(id,(compte.get(id)||0)+1);envoie(id);return cb({cancel:true})}
  cb({})});
 ses.webRequest.onBeforeSendHeaders({urls:['*://*/*']},(d,cb)=>{const H=d.requestHeaders;H['Sec-GPC']='1';H['DNT']='1';/*v9.1.9*/RW918.headers(H,d.url,process.versions.chrome,process.platform,d.resourceType);
  const page=hote(d.referrer||'');if(d.resourceType!=='mainFrame'&&page&&racine(page)!==racine(hote(d.url))&&!(baisses.has(racine(page))||/*v9.2.1*/YTLIBRE.test(page))&&!AUTH.test(hote(d.url))&&!RW918.cookies(hote(d.url),rw918Private(ses))){for(const k of Object.keys(H))if(k.toLowerCase()==='cookie')delete H[k]}
  cb({requestHeaders:H})});
 ses.webRequest.onHeadersReceived({urls:['*://*/*']},(d,cb)=>{const page=hote(d.referrer||'');const H=d.responseHeaders||{};
  if(d.resourceType!=='mainFrame'&&page&&racine(page)!==racine(hote(d.url))&&!(baisses.has(racine(page))||/*v9.2.1*/YTLIBRE.test(page))&&!AUTH.test(hote(d.url))&&!RW918.cookies(hote(d.url),rw918Private(ses)))for(const k of Object.keys(H))if(k.toLowerCase()==='set-cookie')delete H[k];
  cb({responseHeaders:H})});
 RW918.installPermissions(ses,{app,dialog:require('electron').dialog,BrowserWindow,privateMode:()=>rw918Private(ses)});
 ses.on('will-download',(e,item)=>idmPrend(ses,e,item))}
let W=null;const envoie=id=>W?.webContents.send('bloque',id,compte.get(id)||0);
ipcMain.on('baisses',(e,L)=>{baisses=new Set(L)});ipcMain.on('https',(e,v)=>{httpsForce=!!v});ipcMain.on('raz',(e,id)=>{compte.set(id,0);envoie(id)});
ipcMain.handle('dossier-dl',()=>app.getPath('downloads'));
const UAx='Mozilla/5.0 (Windows NT 10.0; Win64; x64) ReneWeb/3.2';
const net=async(u,ms=8000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{headers:{'User-Agent':UAx,'Accept-Language':'fr-FR,fr;q=0.9'},signal:c.signal});/*v4.7 diag*/const bv=/\/_bv\//.test(r.url||'');if(!r.ok||bv){const e=new Error('HTTP '+r.status);e.name=bv||[403,429].includes(r.status)?'bloqué par le site':'HTTP '+r.status;throw e}return await r.text()}finally{clearTimeout(t)}};
const ent=s=>String(s||'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#x?27;|&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(n));
const net0=s=>ent(String(s||'').replace(/<[^>]+>/g,'')).replace(/\s+/g,' ').trim();
function externes(h,maison,n=12){const out=[],vu=new Set();for(const m of h.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)){let u=ent(m[1]);const g=u.match(/(?:uddg|u)=(https?[^&]+)/);if(g)u=decodeURIComponent(g[1]);const t=net0(m[2]);const h2=hote(u);
 if(!h2||!u.startsWith('http')||maison.test(h2)||t.length<12)continue;const k=u.split('#')[0];if(vu.has(k))continue;vu.add(k);out.push({u:k,t:t.slice(0,140),s:''});if(out.length>=n)break}return out}
const MOTEURS={
 'DuckDuckGo':async q=>{const h=await net('https://lite.duckduckgo.com/lite/?kl=fr-fr&q='+encodeURIComponent(q));const o=[];
  for(const m of h.matchAll(/<a[^>]*href="([^"]+)"[^>]*class=['"]result-link['"][^>]*>([\s\S]*?)<\/a>([\s\S]*?)class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/g)){let u=ent(m[1]);const g=u.match(/uddg=([^&]+)/);if(g)u=decodeURIComponent(g[1]);o.push({u,t:net0(m[2]),s:net0(m[4])})}
  return o.length?o.slice(0,12):externes(h,/duckduckgo/)},
 'Bing':async q=>{const h=await net('https://www.bing.com/search?setlang=fr&cc=FR&q='+encodeURIComponent(q));const o=[];
  for(const m of h.matchAll(/<li class="b_algo"[\s\S]*?<h2[^>]*><a[^>]*href="(http[^"]+)"[^>]*>([\s\S]*?)<\/a>([\s\S]*?)<\/li>/g)){const p=m[3].match(/<p[^>]*>([\s\S]*?)<\/p>/);o.push({u:ent(m[1]),t:net0(m[2]),s:net0(p?p[1]:'')})}
  return o.length?o.slice(0,12):externes(h,/bing|microsoft|msn/)},
 'Mojeek':async q=>{const h=await net('https://www.mojeek.com/search?lb=fr&q='+encodeURIComponent(q));const o=[];
  for(const m of h.matchAll(/<a[^>]*href="(https?[^"]+)"[^>]*class="title"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<p class="s">([\s\S]*?)<\/p>/g))o.push({u:ent(m[1]),t:net0(m[2]),s:net0(m[3])});
  return o.length?o.slice(0,12):externes(h,/mojeek/)},
 'Brave':async q=>{const h=await net('https://search.brave.com/search?source=web&q='+encodeURIComponent(q));const o=[];/*v3.9 moteurs*/
  for(const m of h.matchAll(/<a[^>]*href="(https?:\/\/[^"]+)"[^>]*>[\s\S]{0,400}?<div[^>]*class="[^"]*title[^"]*"[^>]*>([\s\S]*?)<\/div>/g)){const u=ent(m[1]);if(/brave\.com/.test(hote(u)))continue;o.push({u,t:net0(m[2]),s:''})}
  return o.length?o.slice(0,12):externes(h,/brave\.com/)},
 'Yahoo':async q=>{const h=await net('https://fr.search.yahoo.com/search?p='+encodeURIComponent(q));const o=[];
  for(const m of h.matchAll(/<h3[^>]*>[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)){let u=ent(m[1]);const g=u.match(/\/RU=([^/]+)\//);if(g)u=decodeURIComponent(g[1]);if(!/^https?:/.test(u)||/yahoo\./.test(hote(u)))continue;o.push({u,t:net0(m[2]),s:''})}
  return o.length?o.slice(0,12):externes(h,/yahoo|yimg|bing/)},
 'Mon index':async q=>{if(global.RW_ZS)return [];const r=await robotCherche(q);let w=[];try{w=require('./rw-wordbook-hub.cjs').cherche(app.getPath('userData'),q,12)}catch{}const a=Array.isArray(r)?r:[];if(!a.length&&!w.length&&!Array.isArray(r))throw Object.assign(new Error(r),{name:r});const vu=new Set(w.map(x=>x.u));return w.concat(a.filter(x=>!vu.has(x.u))).slice(0,24)},
 'Wikipédia':async q=>{const j=JSON.parse(await net('https://fr.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch='+encodeURIComponent(q)));
  return j.query.search.map(r=>({u:'https://fr.wikipedia.org/wiki/'+encodeURIComponent(r.title.replace(/ /g,'_')),t:r.title,s:net0(r.snippet)}))}};
const POIDS={'Mon index':30,'Brave':12,'Yahoo':10,'DuckDuckGo':12,'Bing':12,'Mojeek':9,'Wikipédia':4};
/*v4.6 pertinence*/const vraie=u=>{try{const x=new URL(u);if(/(^|\.)bing\.com$/.test(x.hostname)&&x.pathname.startsWith('/ck/')){const p=x.searchParams.get('u');if(p&&p.startsWith('a1')){const d=Buffer.from(p.slice(2).replace(/-/g,'+').replace(/_/g,'/'),'base64').toString('utf8');if(/^https?:\/\//.test(d))return d}}}catch(e){}return u};const sans=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
ipcMain.handle('cherche',async(e,q,choix)=>{const t0=Date.now(),etat={},fus=new Map();
 const R=await Promise.all(choix.filter(n=>MOTEURS[n]).map(n=>MOTEURS[n](q).then(r=>[n,r]).catch(er=>[n,'muet ('+(er.name||'erreur')+')'])));
 for(const[n,L]of R){etat[n]=Array.isArray(L)?L.length:L;if(!Array.isArray(L))continue;L.forEach((r,i)=>{r.u=vraie(r.u);const k=r.u.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');if(!fus.has(k))fus.set(k,{...r,src:[],score:0});const f=fus.get(k);f.src.push(n);f.score+=(POIDS[n]||8)/(i+1)+6})}
 const mots=sans(q).split(/[^a-z0-9]+/).filter(w=>w.length>2);if(mots.length>1)for(const f of fus.values()){const tx=sans(f.t+' '+f.s+' '+f.u);f.score*=0.4+mots.filter(w=>tx.includes(w)).length/mots.length}
 return {res:[...fus.values()].sort((a,b)=>b.score-a.score).slice(0,40),etat,ms:Date.now()-t0}});
// v3.2 : connexions (Google, Apple, Microsoft…) dans une vraie fenêtre surgissante, sinon onglet
const AUTH=/(^|\.)(accounts\.google\.com|google\.com|gstatic\.com|googleusercontent\.com|youtube\.com|googlevideo\.com|ytimg\.com|youtube-nocookie\.com|dailymotion\.com|dmcdn\.net|vimeo\.com|vimeocdn\.com|twitch\.tv|ttvnw\.net|appleid\.apple\.com|apple\.com|login\.microsoftonline\.com|login\.live\.com|live\.com|microsoft\.com|github\.com|facebook\.com|discord\.com|x\.com|twitter\.com|stripe\.com|paypal\.com|yahoo\.com|yahoo\.fr|yahoo\.net|yimg\.com|aol\.com|oath\.com|yahooinc\.com|recaptcha\.net)$/;/*v5.2 yahoo*/
/*v3.6 connexion Google en fenêtre dédiée (Google refuse les connexions dans les onglets intégrés)*/
const CONNEXION=process.env.RW_TEST?/connexion\.html/:/^https:\/\/accounts\.google\.com\/(v3\/signin|ServiceLogin|signin|AccountChooser|InteractiveLogin)/;let fc=null;
function fenetreConnexion(url,wc){if(fc){fc.focus();return}fc=new BrowserWindow({width:560,height:780,autoHideMenuBar:true,title:'Connexion sécurisée',backgroundColor:'#ffffff',webPreferences:{session:wc.session}});fc.loadURL(url);
 let suite='';try{suite=new URL(url).searchParams.get('continue')||''}catch(x){}
 fc.webContents.on('did-navigate',(e,u)=>{if(!fc)return;/*v5.4 fin connexion*/let pth='';try{pth=new URL(u).pathname}catch(x){}if(CONNEXION.test(u)||/accounts\.google\.com/.test(u)||/^(login|signin|auth|account|accounts|secure|sso|id|api\.login)\./.test(hote(u))||/\/(challenge|signin|login|oauth|auth|verify|verification|consent|callback)/i.test(pth))return;const f=fc;fc=null;f.close();try{wc.loadURL(u)}catch(x){}});fc.on('closed',()=>{fc=null})}
app.on('web-contents-created',(e,wc)=>{if(wc.getType()==='webview')wc.on('did-start-navigation',(d,u2,inPlace,main)=>{const url=d&&d.url?d.url:u2,mf=d&&d.url?d.isMainFrame:main;if(mf&&url&&CONNEXION.test(url)){wc.stop();fenetreConnexion(url,wc)}})});
app.on('web-contents-created',(e,wc)=>{wc.setWindowOpenHandler(({url,features})=>{const h=hote(url);
 if(AUTH.test(h)||/popup|width=/.test(features||''))return {action:'allow',overrideBrowserWindowOptions:{width:560,height:760,autoHideMenuBar:true,backgroundColor:'#ffffff',title:'Connexion'}};
 W?.webContents.send('ouvre',url);return {action:'deny'}})});
app.whenReady().then(()=>{arme(session.defaultSession);arme(session.fromPartition('prive'));/*v4.0 webtv*/{const tv=session.fromPartition('persist:webtv');tv.setUserAgent(tv.getUserAgent().replace(/ (rene-web|Rene-Web-2|Electron|Ren\S*\s?Web)\/\S+/gi,'').replace(/[^\x20-\x7E]/g,'')+' ReneWeb/'+app.getVersion()/*v9.2.0*/);tv.webRequest.onHeadersReceived((d,cb)=>{const H=d.responseHeaders||{};for(const k of Object.keys(H))if(/^access-control-allow-(origin|headers)$/i.test(k))delete H[k];H['Access-Control-Allow-Origin']=['*'];H['Access-Control-Allow-Headers']=['*'];cb({responseHeaders:H})})}
 W=new BrowserWindow({width:1500,height:950,backgroundColor:'#0b0f14',title:'René Web',icon:path.join(__dirname,'reneweb-icon.png'),autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.js'),webviewTag:true,spellcheck:false,disableHtmlFullscreenWindowResize:true}});W.__rwManagedFullscreen=true;W.__rwFullscreen=require('./rw-media-fullscreen.cjs').attach(W,{ipcMain});
 W.loadFile(path.join(__dirname,'index.html'))});
/*v3.9 copilote local*/
ipcMain.handle('ia',async(e,messages,modele)=>{try{const r=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:modele||'qwen2.5:3b',stream:false,options:{num_predict:450},messages:[{role:'system',content:"Tu es le Copilote de René Web. Tu réponds toujours en français, clairement et brièvement, en t'appuyant uniquement sur les résultats fournis, et tu cites les numéros de sources entre crochets."},...messages]})});
 if(!r.ok)return {err:'Ollama a répondu '+r.status+(r.status==404?' : modèle absent, lance « ollama pull '+(modele||'qwen2.5:3b')+' »':'')};const j=await r.json();return {txt:j.message?.content||''}}catch(er){return {err:"Copilote local injoignable : Ollama n'est pas installé ou pas lancé."}}});
/*v3.8 photos*/
const fs=require('fs'),{dialog}=require('electron');const DF=()=>{const d=path.join(app.getPath('userData'),'fonds');fs.mkdirSync(d,{recursive:true});return d};
const BINGJ=process.env.RW_BING||'https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=fr-FR';
async function garde(url,nom){const f=path.join(DF(),nom);if(fs.existsSync(f)&&fs.statSync(f).size>10000)return f;const r=await fetch(url,{headers:{'User-Agent':UAx}});if(!r.ok)throw new Error('HTTP '+r.status);fs.writeFileSync(f,Buffer.from(await r.arrayBuffer()));return f}
ipcMain.handle('photos-liste',()=>fs.readdirSync(DF()).filter(n=>/\.(jpe?g|png|webp)$/i.test(n)).map(n=>({f:path.join(DF(),n),t:n.replace(/^(bing|perso)_(\d+_)?/,'').replace(/\.\w+$/,'').replace(/_/g,' ')})));
ipcMain.handle('photos-bing',async()=>{const j=JSON.parse(await net(BINGJ,10000));const out=[];for(const im of (j.images||[]).slice(0,8)){const base=(im.urlbase||'').startsWith('http')?im.urlbase:'https://www.bing.com'+im.urlbase;const nom='bing_'+(im.startdate||Date.now())+'_'+((im.title||'paysage').replace(/[^\wÀ-ÿ -]/g,'').trim().replace(/ +/g,'_').slice(0,50))+'.jpg';
 try{out.push({f:await garde(base+'_1920x1080.jpg',nom),t:im.title||im.copyright||nom})}catch(e){}}return out});
ipcMain.handle('photo-perso',async()=>{const r=await dialog.showOpenDialog(W,{title:'Choisir une photo de fond',properties:['openFile','multiSelections'],filters:[{name:'Images',extensions:['jpg','jpeg','png','webp']}]});if(r.canceled)return [];
 return r.filePaths.map(p=>{const d=path.join(DF(),'perso_'+path.basename(p).replace(/\s+/g,'_'));fs.copyFileSync(p,d);return {f:d,t:path.basename(p)}})});
ipcMain.handle('photo-suppr',(e,f)=>{try{if(f.startsWith(DF()))fs.unlinkSync(f)}catch(x){}return true});
app.on('window-all-closed',()=>app.quit());

/*v4.4 IDM*/
const {shell:SH,Notification:NOTIF}=require('electron');const fsp=require('fs').promises;
const IDMJ=()=>path.join(app.getPath('userData'),'telechargements.json'),IDMC=()=>path.join(app.getPath('userData'),'idm.json');
let DL=[];try{DL=JSON.parse(fs.readFileSync(IDMJ(),'utf8'))}catch(x){}DL.forEach(d=>{d.v=0;if(d.etat==='encours'||d.etat==='attente')d.etat=d.moteur==='natif'?'erreur':'pause'});
let NCX=8,LIM=0;try{const c=JSON.parse(fs.readFileSync(IDMC(),'utf8'));NCX=c.ncx||8;LIM=c.lim||0}catch(x){}/*v4.5 limiteur*/const cfg=()=>{try{fs.writeFileSync(IDMC(),JSON.stringify({ncx:NCX,lim:LIM}))}catch(x){}};const seau={j:0,t:Date.now()};async function jeton(n){if(!LIM)return;const now=Date.now();seau.j=Math.min(LIM*.3,seau.j+(now-seau.t)/1000*LIM);seau.t=now;seau.j-=n;if(seau.j<0)await new Promise(z=>setTimeout(z,-seau.j/LIM*1000))}
const RUN=new Map(),NAT=new Map(),SESS=new Map(),LIBRE=new Set();let pousseT=0,sauveT=0;
const idmSauve=()=>{try{fs.writeFileSync(IDMJ(),JSON.stringify(DL))}catch(x){}};
const pousse=f=>{const n=Date.now();if(!f&&n-pousseT<350)return;pousseT=n;W?.webContents.send('idm',DL);if(f||n-sauveT>3000){sauveT=n;idmSauve()}};
const nomPropre=n=>{try{n=decodeURIComponent(n)}catch(x){}return (n||'fichier').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,180)||'fichier'};
function cheminLibre(nom){const dir=app.getPath('downloads'),ext=path.extname(nom),b=nom.slice(0,nom.length-ext.length);let p=path.join(dir,nom),i=1;
 while(fs.existsSync(p)||fs.existsSync(p+'.part')||DL.some(d=>d.chemin===p&&!['fini','annulé'].includes(d.etat)))p=path.join(dir,`${b} (${i++})${ext}`);return p}
const nouveau=(url,nom)=>{const d={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),url,nom:nomPropre(nom),chemin:'',moteur:'idm',total:0,recu:0,v:0,eta:0,etat:'attente',reprise:false,segs:null,ncx:0,err:'',t0:Date.now()};DL.unshift(d);return d};
const recuDe=d=>d.segs?d.segs.reduce((a,s)=>a+Math.max(0,Math.min(s.p,s.e<0?s.p:s.e+1)-s.s),0):d.recu;
setInterval(()=>{let act=false;for(const d of DL){if(d.etat!=='encours')continue;act=true;const r=d.moteur==='natif'?d.recu:recuDe(d);const now=Date.now(),dt=(now-(d._t||now))/1000;
 if(dt>0){const delta=Math.max(0,r-(d._r||0));if(delta>0)d._lastBytes=now;const inst=delta/dt;d.v=d.v?d.v*.7+inst*.3:inst;if(now-(d._lastBytes||d.t0||now)>4000)d.v=0}d._t=now;d._r=r;d.recu=r;d.eta=d.total&&d.v>1?Math.round((d.total-r)/d.v):0;d.ncx=d.moteur==='natif'?1:(RUN.get(d.id)?.ctl.size||0)}if(act)pousse(true)},700);
async function lance(d,ses){ses=ses||SESS.get(d.id)||session.defaultSession;SESS.set(d.id,ses);const r={ctl:new Set(),stop:false};RUN.set(d.id,r);d.etat='encours';d.err='';d._t=0;d._lastBytes=Date.now();d.v=0;d.eta=0;d._r=recuDe(d);pousse(1);
 const H=()=>({'Accept-Encoding':'identity'});let fh=null;
 try{if(!d.segs){const c=new AbortController();r.ctl.add(c);const rep=await ses.fetch(d.url,{headers:{...H(),Range:'bytes=0-0'},credentials:'include',signal:c.signal});
   if(!rep.ok)throw new Error('HTTP '+rep.status);const cr=rep.headers.get('content-range');d.reprise=rep.status===206&&/\/\d+/.test(cr||'');d.total=d.reprise?+cr.split('/')[1]:+(rep.headers.get('content-length')||0);
   if(!d.nomFixe){const cd=rep.headers.get('content-disposition')||'';const m=cd.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/)||cd.match(/filename\s*=\s*"?([^";]+)"?/i);if(m)d.nom=nomPropre(m[1]);
    else if(!path.extname(d.nom)){const ty=(rep.headers.get('content-type')||'').split(';')[0];const E={'application/pdf':'.pdf','application/zip':'.zip','video/mp4':'.mp4','audio/mpeg':'.mp3','image/jpeg':'.jpg','image/png':'.png','application/x-msdownload':'.exe','text/html':'.html'};if(E[ty])d.nom+=E[ty]}}
   try{c.abort()}catch(x){}r.ctl.delete(c);d.chemin=d.chemin||cheminLibre(d.nom);d.nom=path.basename(d.chemin);
   if(d.reprise&&d.total>1048576){const n=Math.max(1,Math.min(NCX,Math.ceil(d.total/524288))),t=Math.ceil(d.total/n);d.segs=[];for(let i=0;i<n;i++){const s=i*t;if(s<d.total)d.segs.push({s,e:Math.min(d.total,s+t)-1,p:s})}}
   else d.segs=[{s:0,e:d.reprise?d.total-1:-1,p:0}];try{await fsp.unlink(d.chemin+'.part')}catch(x){}}
  if(!d.reprise){d.segs=[{s:0,e:-1,p:0}];try{await fsp.unlink(d.chemin+'.part')}catch(x){}}
  fh=await fsp.open(d.chemin+'.part',fs.existsSync(d.chemin+'.part')?'r+':'w+');pousse(1);
  const travail=async sg=>{let essais=0;while(!r.stop&&(sg.e<0||sg.p<=sg.e)){const c=new AbortController();r.ctl.add(c);
    try{const h=H();if(d.reprise)h.Range=`bytes=${sg.p}-${sg.e}`;const rep=await ses.fetch(d.url,{headers:h,credentials:'include',signal:c.signal});
     if(d.reprise?rep.status!==206:!rep.ok)throw new Error('HTTP '+rep.status);const rd=rep.body.getReader();let fini=false;
     while(!r.stop){const {done,value}=await rd.read();if(done){fini=true;break}let b=Buffer.from(value.buffer,value.byteOffset,value.byteLength);
      if(sg.e>=0&&sg.p+b.length>sg.e+1)b=b.subarray(0,Math.max(0,sg.e+1-sg.p));if(b.length){await fh.write(b,0,b.length,sg.p);sg.p+=b.length;essais=0;await jeton(b.length)}
      if(sg.e>=0&&sg.p>sg.e){try{c.abort()}catch(x){}break}}
     if(fini&&sg.e<0){sg.e=sg.p-1;d.total=d.total||sg.p}else if(fini&&sg.p<=sg.e)throw new Error('flux coupé')}
    catch(x){if(r.stop)break;if(++essais>8)throw x;await new Promise(z=>setTimeout(z,800*essais))}finally{r.ctl.delete(c)}}};
  const actifs=new Set();const go=sg=>{const pr=travail(sg).then(()=>{actifs.delete(pr);if(r.stop||!d.reprise)return;
    const L=d.segs.filter(x=>x.e-x.p>1048576).sort((a,b)=>(b.e-b.p)-(a.e-a.p))[0];if(L){const mid=L.p+Math.floor((L.e-L.p+1)/2);const nw={s:mid,e:L.e,p:mid};L.e=mid-1;d.segs.push(nw);go(nw)}});actifs.add(pr)};
  d.segs.filter(x=>x.e<0||x.p<=x.e).forEach(go);while(actifs.size)await Promise.race(actifs);await fh.close();fh=null;
  if(r.stop)return;d.recu=recuDe(d);if(d.total&&d.recu<d.total)throw new Error('incomplet');await fsp.rename(d.chemin+'.part',d.chemin);d.etat='fini';d.v=0;d.eta=0;d.ncx=0;
  try{new NOTIF({title:'Téléchargement terminé',body:d.nom}).show()}catch(x){}}
 catch(x){if(fh)try{await fh.close()}catch(y){}if(!r.stop){r.stop=true;r.ctl.forEach(c=>{try{c.abort()}catch(y){}});if(!d.segs||!d.recu){const u=d.url;RUN.delete(d.id);DL=DL.filter(z=>z!==d);LIBRE.add(u);ses.downloadURL(u);return}d.etat='erreur';d.err=String(x.message||x).slice(0,120)}}
 finally{RUN.delete(d.id);pousse(1)}}
function arrete(d,etat){const r=RUN.get(d.id);if(r){r.stop=true;r.ctl.forEach(c=>{try{c.abort()}catch(x){}})}d.etat=etat;d.v=0;d.eta=0;d.ncx=0}
function idmPrend(ses,e,item){const u=item.getURL();
 if(/^https?:/i.test(u)&&!LIBRE.has(u)){e.preventDefault();const d=nouveau(u,item.getFilename());d.nomFixe=!!item.getFilename();d.total=item.getTotalBytes();W?.webContents.send('idm-neuf',d.id);lance(d,ses);return}
 LIBRE.delete(u);const d=nouveau(u,item.getFilename());d.moteur='natif';d.chemin=cheminLibre(d.nom);d.nom=path.basename(d.chemin);item.setSavePath(d.chemin);d.etat='encours';NAT.set(d.id,item);
 item.on('updated',(ev,st)=>{d.total=item.getTotalBytes();d.recu=item.getReceivedBytes();d.etat=item.isPaused()?'pause':st==='interrupted'?'erreur':'encours';pousse()});
 item.once('done',(ev,st)=>{d.recu=item.getReceivedBytes();d.etat=st==='completed'?'fini':st==='cancelled'?'annulé':'erreur';d.v=0;NAT.delete(d.id);pousse(1);if(st==='completed')try{new NOTIF({title:'Téléchargement terminé',body:d.nom}).show()}catch(x){}});
 W?.webContents.send('idm-neuf',d.id);pousse(1)}
ipcMain.handle('idm-liste',()=>({DL,NCX,LIM}));
ipcMain.handle('idm-ajout',(e,u)=>{u=String(u||'').trim();if(!/^https?:\/\/\S+$/i.test(u))return 'adresse invalide';let n='fichier';try{n=path.basename(new URL(u).pathname)||'fichier'}catch(x){}const d=nouveau(u,n);lance(d);return 'ok'});
ipcMain.handle('idm-ncx',(e,n)=>{NCX=Math.max(1,Math.min(32,+n||8));cfg();return NCX});ipcMain.handle('idm-lim',(e,v)=>{LIM=Math.max(0,+v||0);cfg();return LIM});
ipcMain.handle('idm-action',async(e,id,a)=>{if(a==='sentinelle-app'){lanceSent(null);return}if(a==='dossier-dl'){SH.openPath(app.getPath('downloads'));return}if(a==='vider'){DL=DL.filter(d=>!['fini','annulé'].includes(d.etat));pousse(1);return}
 const d=DL.find(x=>x.id===id);if(!d)return;const it=NAT.get(id);
 if(a==='pause'){if(it)it.pause();else arrete(d,'pause')}
 else if(a==='reprendre'){if(it){if(it.canResume())it.resume()}else if(d.moteur==='idm'&&!RUN.has(id))lance(d)}
 else if(a==='annuler'){if(it)it.cancel();else{arrete(d,'annulé');setTimeout(()=>fsp.unlink(d.chemin+'.part').catch(()=>{}),400)}}
 else if(a==='ouvrir'){if(d.av!=='menace')SH.openPath(d.chemin)}else if(a==='sentinelle')lanceSent(d.chemin);else if(a==='dossier')SH.showItemInFolder(fs.existsSync(d.chemin)?d.chemin:app.getPath('downloads'));
 else if(a==='retirer'){if(RUN.has(id)||it)return;DL=DL.filter(x=>x!==d)}else if(a==='relancer'){d.segs=null;d.recu=0;d.total=0;d.chemin='';lance(d)}pousse(1)});
app.on('before-quit',()=>{for(const d of DL)if(RUN.has(d.id))arrete(d,'pause');idmSauve()});

/*v4.9 pubs — désactivé en v9.2.1 (YouTube coupait la lecture)*/const PUBH=new RegExp(process.env.RW_PUBHOST||'(?!)');app.on('web-contents-created',(e,wc)=>{if(wc.getType()!=='webview')return;let muet=false;const t=setInterval(async()=>{if(wc.isDestroyed()){clearInterval(t);return}if(!PUBH.test(hote(wc.getURL())))return;try{const r=await wc.executeJavaScript(`(()=>{const p=document.querySelector('.html5-video-player'),v=document.querySelector('video'),b=[...document.querySelectorAll('.ytp-skip-ad-button,.ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-ad-skip-button-container button')].find(x=>x.offsetParent);const q=b&&b.getBoundingClientRect();return {pub:!!(p&&p.classList.contains('ad-showing')),b:q&&q.width?[q.left+q.width/2,q.top+q.height/2]:null,m:v?v.muted:null}})()`);
 if(r.b){const z=wc.getZoomFactor()||1,x=Math.round(r.b[0]*z),y=Math.round(r.b[1]*z);wc.sendInputEvent({type:'mouseMove',x,y});wc.sendInputEvent({type:'mouseDown',x,y,button:'left',clickCount:1});wc.sendInputEvent({type:'mouseUp',x,y,button:'left',clickCount:1})}
 if(false/*SKIP-SEUL pas de coupure du son*/&&r.pub&&r.m===false){muet=true;wc.executeJavaScript("{const v=document.querySelector('video');if(v)v.muted=true}")}else if(!r.pub&&muet){muet=false;wc.executeJavaScript("{const v=document.querySelector('video');if(v)v.muted=false}")}}catch(x){}},500);wc.once('destroyed',()=>clearInterval(t))});

/*v5.0 image yt*/{const YTIMG=fs.readFileSync(path.join(__dirname,'ytimg.js'),'utf8');app.on('web-contents-created',(e,wc)=>{if(wc.getType()!=='webview')return;wc.on('dom-ready',()=>{try{if(PUBH.test(hote(wc.getURL())))wc.executeJavaScript(YTIMG).catch(()=>{})}catch(x){}})})}

/*v5.1 trad*/{let jet='',jetT=0;const TRAD=process.env.RW_TRAD||'https://api-edge.cognitivemicrosofttranslator.com',AUTH=process.env.RW_TRADAUTH||'https://edge.microsoft.com/translate/auth';
ipcMain.handle('traduire',async(e,textes)=>{try{if(!jet||Date.now()-jetT>8*60e3){const r=await fetch(AUTH);if(!r.ok)throw new Error('jeton HTTP '+r.status);jet=(await r.text()).trim();jetT=Date.now()}
 const r=await fetch(TRAD+'/translate?api-version=3.0&to=fr&textType=plain',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+jet},body:JSON.stringify(textes.map(t=>({Text:t})))});
 if(r.status===401){jet='';throw new Error('jeton refusé')}if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();return {ok:true,t:j.map(x=>(x.translations&&x.translations[0]&&x.translations[0].text)||''),lang:(j[0]&&j[0].detectedLanguage&&j[0].detectedLanguage.language)||''}}catch(x){return {ok:false,err:String(x.message||x)}}})}

/*v5.3 journal*/{const JF=()=>{const d=path.join(app.getPath('downloads'),'diag-moteurs');try{fs.mkdirSync(d,{recursive:true})}catch(x){}return path.join(d,'reneweb_journal.txt')};
const J=(...a)=>{try{fs.appendFileSync(JF(),new Date().toISOString().slice(11,19)+' '+a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ')+'\n')}catch(x){}};J('--- démarrage René Web');
process.on('uncaughtException',e=>J('ERREUR',String(e&&e.stack||e)));process.on('unhandledRejection',e=>J('PROMESSE',String(e&&e.stack||e)));
app.on('render-process-gone',(e,wc,d)=>{let u='';try{u=wc.getURL()}catch(x){}J('PAGE PLANTEE',d.reason,d.exitCode,u)});app.on('child-process-gone',(e,d)=>J('PROCESSUS PLANTE',d.type,d.reason,d.exitCode));
app.on('browser-window-created',(e,w)=>{const id=w.id;J('fenêtre ouverte',id);w.webContents.on('did-navigate',(x,u)=>J('fenêtre',id,'va sur',u.split('#')[0].slice(0,160)));w.on('closed',()=>J('fenêtre fermée',id))});
app.on('web-contents-created',(e,wc)=>{if(wc.getType()==='webview')wc.on('did-start-navigation',(d,u2)=>{const u=d&&d.url?d.url:u2;if(/google|yahoo/.test(u||''))J('onglet vers',String(u).slice(0,160))})});
app.on('window-all-closed',()=>J('toutes les fenêtres fermées -> arrêt'));app.on('before-quit',()=>J('arrêt demandé'))}

/*v5.5 menu clic droit*/{const {Menu,clipboard,dialog}=require('electron');
const MOT=[['Google','https://www.google.com/search?q='],['Brave','https://search.brave.com/search?q='],['Bing','https://www.bing.com/search?q='],['DuckDuckGo','https://duckduckgo.com/?q='],['Qwant','https://www.qwant.com/?q='],['Ecosia','https://www.ecosia.org/search?q='],['Startpage','https://www.startpage.com/do/search?q='],['Yahoo','https://fr.search.yahoo.com/search?p='],['Mojeek','https://www.mojeek.com/search?q='],['Wikipédia','https://fr.wikipedia.org/w/index.php?search=']];
const ouvre=u=>W?.webContents.send('ouvre',u);const sep={type:'separator'};
app.on('web-contents-created',(e0,wc)=>{if(wc.getType()!=='webview')return;wc.on('context-menu',(ev,p)=>{try{
 const H=wc.navigationHistory,peutR=H?H.canGoBack():wc.canGoBack(),peutA=H?H.canGoForward():wc.canGoForward(),T=[];
 const sel=(p.selectionText||'').trim(),court=sel.length>28?sel.slice(0,28)+'…':sel;
 if(p.misspelledWord&&p.dictionarySuggestions?.length){p.dictionarySuggestions.slice(0,5).forEach(s=>T.push({label:s,click:()=>wc.replaceMisspelling(s)}));T.push(sep)}
 if(p.linkURL){T.push({label:'Ouvrir le lien dans un nouvel onglet',click:()=>ouvre(p.linkURL)},{label:'Télécharger le lien',click:()=>wc.downloadURL(p.linkURL)},{label:"Copier l'adresse du lien",click:()=>clipboard.writeText(p.linkURL)});if(p.linkText)T.push({label:'Copier le texte du lien',click:()=>clipboard.writeText(p.linkText)});T.push(sep)}
 if(p.mediaType==='image'&&p.srcURL){T.push({label:"Ouvrir l'image dans un nouvel onglet",click:()=>ouvre(p.srcURL)},{label:"Enregistrer l'image",click:()=>wc.downloadURL(p.srcURL)},{label:"Copier l'image",click:()=>wc.copyImageAt(p.x,p.y)},{label:"Copier l'adresse de l'image",click:()=>clipboard.writeText(p.srcURL)},{label:"Rechercher l'image (Google Lens)",click:()=>ouvre('https://lens.google.com/uploadbyurl?url='+encodeURIComponent(p.srcURL))},{label:"Rechercher l'image (Bing)",click:()=>ouvre('https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:'+encodeURIComponent(p.srcURL))},sep)}
 if((p.mediaType==='video'||p.mediaType==='audio')&&p.srcURL&&/^https?:/.test(p.srcURL)){const n=p.mediaType==='video'?'la vidéo':"l'audio";T.push({label:'Ouvrir '+n+' dans un nouvel onglet',click:()=>ouvre(p.srcURL)},{label:'Enregistrer '+n,click:()=>wc.downloadURL(p.srcURL)},{label:"Copier l'adresse de "+n,click:()=>clipboard.writeText(p.srcURL)},sep)}
 if(p.isEditable){const f=p.editFlags||{};T.push({label:'Annuler',enabled:!!f.canUndo,click:()=>wc.undo()},{label:'Rétablir',enabled:!!f.canRedo,click:()=>wc.redo()},sep,{label:'Couper',enabled:!!f.canCut,click:()=>wc.cut()},{label:'Copier',enabled:!!f.canCopy,click:()=>wc.copy()},{label:'Coller',enabled:!!f.canPaste,click:()=>wc.paste()},{label:'Coller sans la mise en forme',enabled:!!f.canPaste,click:()=>wc.pasteAndMatchStyle()},{label:'Supprimer',enabled:!!f.canDelete,click:()=>wc.delete()},{label:'Tout sélectionner',click:()=>wc.selectAll()},sep)}
 else if(sel){T.push({label:'Copier',click:()=>wc.copy()},sep)}
 if(sel){T.push({label:'Rechercher « '+court+' » avec',submenu:MOT.map(([n,u])=>({label:n,click:()=>ouvre(u+encodeURIComponent(sel))}))},{label:'Traduire « '+court+' » en français',click:()=>ouvre('https://translate.google.com/?sl=auto&tl=fr&op=translate&text='+encodeURIComponent(sel))});if(/^https?:\/\/\S+$/.test(sel))T.push({label:'Aller à '+court,click:()=>ouvre(sel)});T.push(sep)}
 if(!p.linkURL&&!p.isEditable&&!sel&&!p.mediaType.match(/image|video|audio/)){T.push({label:'Retour',enabled:peutR,click:()=>H?H.goBack():wc.goBack()},{label:'Avancer',enabled:peutA,click:()=>H?H.goForward():wc.goForward()},{label:'Recharger',click:()=>wc.reload()},{label:'Recharger sans le cache',click:()=>wc.reloadIgnoringCache()},sep)}
 const pu=wc.getURL();
 T.push({label:'Traduire la page en français',click:()=>W?.webContents.executeJavaScript("document.getElementById('bTrad')?.click()").catch(()=>{})},
  {label:'Rechercher cette page sur',submenu:MOT.map(([n,u])=>({label:n,click:()=>ouvre(u+encodeURIComponent(wc.getTitle()||pu))}))},
  {label:'Zoom',submenu:[{label:'Agrandir',click:()=>wc.setZoomLevel(wc.getZoomLevel()+0.5)},{label:'Rétrécir',click:()=>wc.setZoomLevel(wc.getZoomLevel()-0.5)},{label:'Taille normale',click:()=>wc.setZoomLevel(0)}]},
  sep,{label:'Enregistrer la page sous…',click:async()=>{const r=await dialog.showSaveDialog(W,{defaultPath:((wc.getTitle()||'page').replace(/[\\/:*?"<>|]/g,'_').slice(0,80))+'.html',filters:[{name:'Page web complète',extensions:['html']}]});if(!r.canceled&&r.filePath)wc.savePage(r.filePath,'HTMLComplete').catch(()=>{})}},
  {label:'Imprimer / PDF…',click:()=>wc.print()},
  {label:"Copier l'adresse de la page",click:()=>clipboard.writeText(pu)},
  {label:'Ouvrir cette page dans un nouvel onglet',click:()=>ouvre(pu)},
  sep,{label:'Afficher le code source',click:()=>ouvre('view-source:'+pu)},
  {label:"Inspecter l'élément",click:()=>wc.inspectElement(p.x,p.y)});
 while(T.length&&T[0].type==='separator')T.shift();
 Menu.buildFromTemplate(T).popup({window:W||undefined})}catch(x){try{J&&J('MENU',String(x))}catch(y){}}})})}

/*v5.6 trad secours*/{let jet='',jetT=0,pref='edge';const TO=ms=>AbortSignal.timeout(ms);
const JL=(...a)=>{try{const d=path.join(app.getPath('downloads'),'diag-moteurs');fs.mkdirSync(d,{recursive:true});fs.appendFileSync(path.join(d,'reneweb_journal.txt'),new Date().toISOString().slice(11,19)+' TRAD '+a.join(' ')+'\n')}catch(x){}};
const edge=async T=>{if(!jet||Date.now()-jetT>8*60e3){const r=await fetch('https://edge.microsoft.com/translate/auth',{signal:TO(8000)});if(!r.ok)throw new Error('edge jeton '+r.status);jet=(await r.text()).trim();jetT=Date.now()}
 const r=await fetch('https://api-edge.cognitivemicrosofttranslator.com/translate?api-version=3.0&to=fr&textType=plain',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+jet},body:JSON.stringify(T.map(t=>({Text:t}))),signal:TO(15000)});
 if(r.status===401){jet='';throw new Error('edge jeton refusé')}if(!r.ok)throw new Error('edge '+r.status);const j=await r.json();return {ok:true,t:j.map(x=>(x.translations&&x.translations[0]&&x.translations[0].text)||''),lang:(j[0]&&j[0].detectedLanguage&&j[0].detectedLanguage.language)||''}};
const GU='https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=fr&dt=t';
const g1=async q=>{const r=await fetch(GU,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:'q='+encodeURIComponent(q),signal:TO(15000)});if(!r.ok)throw new Error('google '+r.status);const j=await r.json();return {t:(j[0]||[]).map(s=>s&&s[0]||'').join(''),lang:j[2]||''}};
const google=async T=>{const a=await g1(T.map(t=>t.replace(/\s*\n\s*/g,' ')).join('\n'));let t=a.t.split('\n');
 if(t.length!==T.length){t=new Array(T.length).fill('');let i=0;await Promise.all(Array.from({length:6},async()=>{while(i<T.length){const k=i++;try{t[k]=(await g1(T[k])).t}catch(x){}}}))}
 return {ok:true,t,lang:a.lang}};
ipcMain.removeHandler('traduire');
ipcMain.handle('traduire',async(e,T)=>{const ordre=pref==='edge'?[['edge',edge],['google',google]]:[['google',google],['edge',edge]];const errs=[];
 for(const [n,f] of ordre){try{const r=await f(T);if(pref!==n)JL('moteur =',n);pref=n;return r}catch(x){errs.push(n+': '+(x.message||x))}}
 JL('échec',errs.join(' | '));return {ok:false,err:errs.join(' | ')}})}

/*v5.8 instance unique*/{if(!app.requestSingleInstanceLock()){app.quit()}else{app.on('second-instance',()=>{try{const w=W||require('electron').BrowserWindow.getAllWindows()[0];if(w){if(w.isMinimized())w.restore();w.show();w.focus()}}catch(x){}})}}

/*v6.0 neurones+analyse*/
/* rw-preco now owned by rw-engine.cjs */
ipcMain.handle('rw-pisteurs',(e,L)=>{try{return (L||[]).filter(x=>estPisteur(x))}catch(x){return []}});

/*v6.6 maj*/ipcMain.handle('rw-maj',async()=>{try{const r=await fetch('https://registry.npmjs.org/electron/latest');const j=await r.json();return {cur:process.versions.electron,chrome:process.versions.chrome,last:j.version}}catch(e){return {cur:process.versions.electron,chrome:process.versions.chrome,last:null}}});

/*v6.8 sentinelle*/
const OSH=require('os').homedir();
const SENT=[path.join(OSH,'OneDrive','Desktop','SENTINELLE-IP','SENTINELLE-IP.exe'),path.join(OSH,'Desktop','SENTINELLE-IP','SENTINELLE-IP.exe')].find(p=>fs.existsSync(p));
function lanceSent(f){if(!SENT)return;try{spawn(SENT,f&&fs.existsSync(f)?[f]:[],{detached:true,stdio:'ignore',cwd:path.dirname(SENT)}).unref()}catch(x){}}
const MPC=(()=>{const c=[];try{const b='C:\\ProgramData\\Microsoft\\Windows Defender\\Platform';fs.readdirSync(b).sort().reverse().forEach(v=>c.push(path.join(b,v,'MpCmdRun.exe')))}catch(x){}c.push('C:\\Program Files\\Windows Defender\\MpCmdRun.exe');return c.find(p=>fs.existsSync(p))})();
let avOcc=false;
setInterval(()=>{if(avOcc)return;const d=DL.find(x=>x.etat==='fini'&&!x.av&&x.chemin&&fs.existsSync(x.chemin));if(!d)return;if(!MPC){d.av='err';pousse(1);return}
 avOcc=true;d.av='scan';pousse(1);execFile(MPC,['-Scan','-ScanType','3','-File',d.chemin],{timeout:180000,windowsHide:true},(err)=>{const code=err?err.code:0;
 if(code===0)d.av='sain';else if(code===2){d.av='menace';try{new NOTIF({title:'⛔ SENTINELLE : menace bloquée',body:d.nom+' a été neutralisé par Defender'}).show()}catch(x){}lanceSent(null)}else d.av='err';avOcc=false;pousse(1)})},3000);

/*v6.11 ciel reel*/
let CIEL={h:null,ht:0,d:null,dt:0};
async function cielReel(){const now=Date.now();
 if(!CIEL.h||now-CIEL.ht>30*60e3){try{const t0=new Date(now),f=d=>d.toISOString().slice(0,16).replace('T',' ');const q=new URLSearchParams({format:'json',COMMAND:"'-31'",OBJ_DATA:"'NO'",MAKE_EPHEM:"'YES'",EPHEM_TYPE:"'OBSERVER'",CENTER:"'500@399'",START_TIME:"'"+f(t0)+"'",STOP_TIME:"'"+f(new Date(now+3600e3))+"'",STEP_SIZE:"'1h'",QUANTITIES:"'20'"});
  const r=await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?'+q,{signal:AbortSignal.timeout(15000)});const j=await r.json();const blk=(j.result||'').split('$$SOE')[1].split('$$EOE')[0].trim().split('\n')[0].trim().split(/\s+/);
  const au=parseFloat(blk[2]),v=parseFloat(blk[3]),t=Date.parse(blk[0].replace(/-(\w{3})-/,' $1 ')+' '+blk[1]+' UTC');if(au>0){CIEL.h={au,v,t};CIEL.ht=now}}catch(e){}}
 if(!CIEL.d||now-CIEL.dt>55e3){try{const r=await fetch('https://eyes.nasa.gov/dsn/data/dsn.xml?r='+now,{signal:AbortSignal.timeout(10000)});const s=await r.text();const vgr1=[],autres=new Set();let st='';
  for(const m of s.matchAll(/<station[^>]*friendlyName="([^"]*)"|<dish name="([^"]*)"[\s\S]*?<\/dish>/g)){if(m[1]){st=m[1];continue}const d=m[0];
   for(const t of d.matchAll(/<target name="([^"]*)"/g)){if(t[1]==='DSN')continue;if(t[1]==='VGR1'){const dn=/<downSignal active="true"[^>]*spacecraft="VGR1"/.test(d),up=/<upSignal active="true"[^>]*spacecraft="VGR1"/.test(d),rt=(d.match(/<downSignal[^>]*dataRate="([\d.]+)"[^>]*spacecraft="VGR1"/)||[])[1];vgr1.push({dish:m[2],station:st,down:dn,up,rate:rt&&+rt>0?Math.round(+rt):0})}else autres.add(t[1])}}
  CIEL.d={vgr1,autres:[...autres]};CIEL.dt=now}catch(e){CIEL.d={err:1};CIEL.dt=now}}
 return {...(CIEL.h||{}),dsn:CIEL.d}}
ipcMain.handle('rw-ciel',()=>cielReel());

/*v6.12 ciel approfondi*/
let C2={h:{},ht:0,d:null,dt:0};
async function hz(cmd,ctr){const f=d=>d.toISOString().slice(0,16).replace('T',' '),n=Date.now();const q=new URLSearchParams({format:'json',COMMAND:"'"+cmd+"'",OBJ_DATA:"'NO'",MAKE_EPHEM:"'YES'",EPHEM_TYPE:"'OBSERVER'",CENTER:"'"+ctr+"'",START_TIME:"'"+f(new Date(n))+"'",STOP_TIME:"'"+f(new Date(n+3600e3))+"'",STEP_SIZE:"'1h'",QUANTITIES:"'20'"});
 const j=await (await fetch('https://ssd.jpl.nasa.gov/api/horizons.api?'+q,{signal:AbortSignal.timeout(15000)})).json();const b=(j.result||'').split('$$SOE')[1].split('$$EOE')[0].trim().split('\n')[0].trim().split(/\s+/);
 return {au:parseFloat(b[2]),v:parseFloat(b[3]),t:Date.parse(b[0].replace(/-(\w{3})-/,' $1 ')+' '+b[1]+' UTC')}}
async function ciel2(){const now=Date.now();
 if(!C2.h.v1t||now-C2.ht>30*60e3){try{const a=await hz('-31','500@399'),b=await hz('-32','500@399'),c=await hz('-31','500@10'),d=await hz('-32','500@10');if(a.au>0){C2.h={v1t:a,v2t:b,v1s:c,v2s:d};C2.ht=now}}catch(e){}}
 if(!C2.d||now-C2.dt>55e3){try{const s=await (await fetch('https://eyes.nasa.gov/dsn/data/dsn.xml?r='+now,{signal:AbortSignal.timeout(10000)})).text();const M={};let st='';
  for(const m of s.matchAll(/<station[^>]*friendlyName="([^"]*)"|<dish name="([^"]*)"[\s\S]*?<\/dish>/g)){if(m[1]){st=m[1];continue}const d=m[0];
   for(const t of d.matchAll(/<target name="([^"]*)"[^>]*uplegRange="([-\d.e+]+)"[^>]*downlegRange="([-\d.e+]+)"[^>]*rtlt="([-\d.e+]+)"/g)){const n=t[1];if(n==='DSN')continue;const o=M[n]||(M[n]={n,km:Math.max(+t[2],+t[3]),rtlt:+t[4],ant:[]});
    const dn=new RegExp('<downSignal active="true"[^>]*dataRate="([\\d.]+)"[^>]*spacecraft="'+n+'"').exec(d),up=new RegExp('<upSignal active="true"[^>]*spacecraft="'+n+'"').test(d);o.ant.push({dish:m[2],st,down:!!dn,rate:dn?Math.round(+dn[1]):0,up})}}
  C2.d={liste:Object.values(M).sort((a,b)=>b.km-a.km)};C2.dt=now}catch(e){C2.d={err:1};C2.dt=now}}
 const v1=C2.h.v1t;return {...(v1||{}),h:C2.h,dsn2:C2.d}}
ipcMain.removeHandler('rw-ciel');ipcMain.handle('rw-ciel',()=>ciel2());

/*v6.14 noms officiels DSN*/
let NOMSD={n:null,t:0};
async function nomsDSN(){const now=Date.now();if(NOMSD.n&&now-NOMSD.t<864e5)return NOMSD.n;
 try{const s=await (await fetch('https://eyes.nasa.gov/dsn/config.xml',{signal:AbortSignal.timeout(10000)})).text();const N={};
  for(const x of s.matchAll(/<spacecraft name="([^"]+)"[^>]*?friendlyName="([^"]*)"/g))if(x[2]&&x[2]!=='Testing')N[x[1].toUpperCase()]=x[2];
  if(Object.keys(N).length>10){NOMSD={n:N,t:now}}}catch(e){}return NOMSD.n}
ipcMain.removeHandler('rw-ciel');ipcMain.handle('rw-ciel',async()=>{const r=await ciel2();try{r.noms=await nomsDSN()}catch(e){}return r});

/*v6.17 mesure ressources*/
ipcMain.handle('rw-metrics',()=>{let cpu=0,ram=0;const L=app.getAppMetrics();for(const x of L){cpu+=(x.cpu&&x.cpu.percentCPUUsage)||0;ram+=(x.memory&&x.memory.workingSetSize)||0}
 const n=require('os').cpus().length;return {cpu,cpuTot:cpu/n,ram:ram/1024,proc:L.length,coeurs:n,electron:process.versions.electron,chrome:process.versions.chrome}});

/*v6.18 essaim : 2 robots de plus*/
let ESS=[];
let ESSV=false;ipcMain.on('essaim',(e,mo)=>{if(ESSV)return;ESSV=true;require('./robot.js').essaim(app.getPath('userData'),mo||20,l=>W?.webContents.send('robot-ligne',l)).finally(()=>{ESSV=false})});
ipcMain.on('essaim-stop',()=>require('./robot.js').stop());

/*v6.19 banc ordre René*/
app.whenReady().then(()=>{try{arme(session.fromPartition('banc-normal'))}catch(e){}try{const s=session.fromPartition('banc-rene');s.setUserAgent(s.getUserAgent().replace(/ (rene-web|Rene-Web-2|Electron|Ren\S*\s?Web)\/\S+/gi,'').replace(/[^\x20-\x7E]/g,'')+' ReneWeb/'+app.getVersion()/*v9.2.0*/)}catch(e){}});
ipcMain.handle('rw-banc-vide',async()=>{for(const n of ['banc-normal','banc-rene']){const s=session.fromPartition(n);try{await s.clearCache();await s.clearStorageData()}catch(e){}}return 1});

/*v6.23 plein ecran tenace : la video reste au-dessus de la barre des taches meme quand une autre appli prend la main*/
app.on('browser-window-created',(e,w)=>{let t=null,nous=false;
 const garde=()=>{try{w.setAlwaysOnTop(false)/*v9.2.2*/;w.moveTop()}catch(x){}};
 w.on('enter-html-full-screen',()=>{if(w.__rwManagedFullscreen)return;try{if(!w.isFullScreen()){w.setFullScreen(true);nous=true}}catch(x){}garde();clearInterval(t);t=setInterval(garde,1500)});
 w.on('blur',()=>{if(w.__rwManagedFullscreen)return;if(t)setTimeout(()=>{try{if(t&&!w.isFocused())garde()}catch(x){}},300)});
 w.on('leave-html-full-screen',()=>{if(w.__rwManagedFullscreen)return;clearInterval(t);t=null;try{w.setAlwaysOnTop(false);if(nous&&w.isFullScreen())w.setFullScreen(false)}catch(x){}nous=false})});

/*v6.25 tuiles René : fils de dessin et carte graphique, choisis au démarrage*/
{const fs=require('fs');let F='';let T={fils:0,gpu:false};try{F=path.join(app.getPath('userData'),'tuiles.json');T=Object.assign(T,JSON.parse(fs.readFileSync(F,'utf8')))}catch(e){}
 if(T.gpu){app.commandLine.appendSwitch('enable-gpu-rasterization');app.commandLine.appendSwitch('enable-zero-copy')}
 /* Native Chromium scheduling by default; retain explicit user overrides. */const n=RWEngine.rasterThreads(T.fils);if(n!==null)app.commandLine.appendSwitch('num-raster-threads',String(n));
 ipcMain.handle('rw-tuiles-lit',()=>T);
 ipcMain.handle('rw-tuiles-met',(e,N)=>{try{fs.writeFileSync(F,JSON.stringify({fils:+N.fils||0,gpu:!!N.gpu}))}catch(x){return false}setTimeout(()=>{app.relaunch();app.exit(0)},300);return true})}

/*v6.26 compteur de threads par processus (preuve du plafond)*/
ipcMain.handle('rw-threads',()=>new Promise(ok=>{const ty={};try{app.getAppMetrics().forEach(x=>ty[x.pid]=x.type)}catch(e){}
 require('child_process').execFile('powershell.exe',['-NoProfile','-Command',"Get-Process -Id "+Object.keys(ty).join(',')+" | % { \"$($_.Id) $($_.Threads.Count)\" }"],{windowsHide:true},(e,o)=>{
 ok((o||'').trim().split(/\r?\n/).filter(Boolean).map(l=>{const[a,b]=l.trim().split(' ');return{pid:+a,type:ty[a]||'?',threads:+b}}))})}));

/*v6.28 cache disque 4096 Mo + mesure*/
const rwCacheMiB=RWScheduler.diskBudget(app.getPath('userData'));
app.commandLine.appendSwitch('disk-cache-size',String(rwCacheMiB*1024*1024));
ipcMain.handle('rw-cache',()=>{const fs=require('fs');const U=app.getPath('userData');
 const walk=d=>{let s=0;try{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=path.join(d,e.name);if(e.isDirectory())s+=walk(f);else try{s+=fs.statSync(f).size}catch(x){}}}catch(x){}return s};
 const L=[];const cherche=(d,n)=>{if(n>4)return;try{for(const e of fs.readdirSync(d,{withFileTypes:true})){if(!e.isDirectory())continue;const f=path.join(d,e.name);if(e.name==='Cache')L.push({dir:path.relative(U,f),mo:+(walk(f)/1048576).toFixed(1)});else cherche(f,n+1)}}catch(x){}};
 cherche(U,0);return{plafond:rwCacheMiB,total:+L.reduce((s,x)=>s+x.mo,0).toFixed(1),L}});

/*v7.0 ponts : reserve d'abord (NVMe -> page), visites -> file des robots, robots -> reserve*/
{const fs=require('fs'),zlib=require('zlib'),crypto=require('crypto');const RES=path.join(app.getPath('userData'),'reserve'),VIS=path.join(app.getPath('userData'),'visites.txt');try{fs.mkdirSync(RES,{recursive:true})}catch(e){}
 const cle=u=>{try{const x=new URL(u);x.hash='';let s=x.href;if(s.endsWith('/')&&x.pathname!=='/')s=s.slice(0,-1);return s}catch(e){return u}};
 const fic=u=>path.join(RES,crypto.createHash('sha1').update(cle(u)).digest('hex')+'.z');
 const EXCL=/(^|\.)(youtube\.com|youtu\.be|googlevideo\.com|google\.[a-z.]+|gmail\.com|live\.com|microsoftonline\.com|paypal\.com|ameli\.fr|impots\.gouv\.fr)$|^(accounts|login|auth|connexion|secure)\./i;
 const ok=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)&&!EXCL.test(x.hostname)}catch(e){return false}};
 ipcMain.handle('rw-reserve-lit',(e,u)=>{try{if(!ok(u))return null;const f=fic(u),st=fs.statSync(f);return {html:zlib.inflateSync(fs.readFileSync(f)).toString('utf8'),date:st.mtimeMs}}catch(x){return null}});
 ipcMain.handle('rw-reserve-n',()=>{try{return fs.readdirSync(RES).length}catch(e){return 0}});
 const range=()=>{try{const L=fs.readdirSync(RES).map(n=>{const f=path.join(RES,n);return {f,t:fs.statSync(f).mtimeMs}});if(L.length>3000){L.sort((a,b)=>a.t-b.t).slice(0,L.length-2700).forEach(x=>{try{fs.unlinkSync(x.f)}catch(e){}})}}catch(e){}};
 app.on('web-contents-created',(e,wc)=>{if(wc.getType()!=='webview')return;wc.on('did-finish-load',async()=>{try{if(wc.session!==session.defaultSession||global.RW_ZS)return;const u=wc.getURL();if(!ok(u))return;
  fs.appendFile(VIS,u+'\n',()=>{});const h=await wc.executeJavaScript('document.documentElement.outerHTML');if(h&&h.length>500&&h.length<4e6)fs.writeFile(fic(u),zlib.deflateSync(Buffer.from('<!doctype html>'+h,'utf8')),()=>{})}catch(x){}})});
 const w=f=>f.replace(/^([A-Za-z]):\\/,(a,l)=>'/mnt/'+l.toLowerCase()+'/').replace(/\\/g,'/');
 const pont=()=>{try{require('./robot.js').pont(app.getPath('userData'),RES,VIS)}catch(e){}try{range()}catch(e){}};
 app.whenReady().then(()=>{if(global.RW_ZS)return;setTimeout(pont,20000);setInterval(pont,15*60000)});ipcMain.on('rw-reserve-export',pont)}

/*v7.2 WordBook : annuaire local sites/videos/TV/radio tenu par les robots*/
{const WB=path.join(app.getPath('userData'),'wordbook.html');const w=f=>f.replace(/^([A-Za-z]):\\/,(a,l)=>'/mnt/'+l.toLowerCase()+'/').replace(/\\/g,'/');let enCours=false;
 const maj=(n)=>{if(enCours)return;enCours=true;/*v8.0 robots JavaScript, sans WSL ni Python*/const lg=l=>{try{W?.webContents.send('robot-ligne','[📚] '+l)}catch(e){}};require('./robots.js').wordbook(app.getPath('userData'),__dirname,n||300,lg).catch(e=>lg('erreur '+e.message)).finally(()=>{enCours=false})};
 ipcMain.handle('rw-wb',()=>require('url').pathToFileURL(WB).href);ipcMain.on('rw-wb-maj',()=>maj(600));
 app.whenReady().then(()=>{if(global.RW_ZS)return;setTimeout(()=>maj(300),90000);setInterval(()=>maj(300),6*3600000)})}

/*v7.9 flux du robot injecte dans la TV, sans chemin personnel*/app.on('web-contents-created',(e,wc)=>{wc.on('dom-ready',()=>{try{if(!/webtv\.html/.test(wc.getURL()))return;const f=path.join(app.getPath('userData'),'meilleurs-flux.js');const fs=require('fs');if(fs.existsSync(f))wc.executeJavaScript(fs.readFileSync(f,'utf8')+';0').catch(()=>{})}catch(x){}})});

/*v8.1 fin*/

/*v8.2 mises a jour automatiques depuis GitHub, avec notification Windows*/
try{app.setAppUserModelId('org.reneweb.navigateur')}catch(e){}
app.whenReady().then(()=>{try{if(!app.isPackaged||global.RW_ZS)return;let U;try{U=require('electron-updater').autoUpdater}catch(e){return}
 U.autoDownload=true;U.autoInstallOnAppQuit=true;
 U.on('update-downloaded',i=>{try{const {Notification:N}=require('electron');let no=i.releaseNotes;if(Array.isArray(no))no=no.map(x=>x.note||'').join(' ');no=String(no||'').replace(/<[^>]+>/g,' ').replace(/[#*>`_-]+/g,' ').replace(/\s+/g,' ').trim();if(no.length>150)no=no.slice(0,147)+'…';const n=new N({title:require('./rw-international.js').translator(require('./rw-international.js').resolve(app.getLocale()).lang)('Nouvelle version disponible'),body:'René Web '+i.version+(no?' — '+no:'')+'\n'+require('./rw-international.js').translator(require('./rw-international.js').resolve(app.getLocale()).lang)('Clique ici pour redémarrer et l’installer (sinon à la fermeture).')});n.on('click',()=>{try{U.quitAndInstall()}catch(e){}});n.show()}catch(e){}});
 const v=()=>U.checkForUpdates().catch(()=>{});setTimeout(v,30000);setInterval(v,6*3600000)}catch(e){}});

/*v8.3 telecommande René Web : QR code, meme Wi-Fi, aucune appli, aucun compte*/{const http=require('http'),os=require('os'),fs=require('fs'),crypto=require('crypto');const PORT=8740;
 const KF=()=>path.join(app.getPath('userData'),'telecommande.json');let K='';
 const cle=neuf=>{if(!neuf){try{const j=JSON.parse(fs.readFileSync(KF(),'utf8'));if(j.k&&j.k.length>=16)return K=j.k}catch(e){}}K=crypto.randomBytes(12).toString('hex');try{fs.writeFileSync(KF(),JSON.stringify({k:K}))}catch(e){}return K};
 const ip=()=>{const L=[];for(const [n,a] of Object.entries(os.networkInterfaces()))for(const x of a||[])if(x.family==='IPv4'&&!x.internal&&!/vEthernet|WSL|VirtualBox|VMware|Hyper-V|Loopback|Bluetooth/i.test(n))L.push(x.address);const r=a=>/^192\.168\./.test(a)?0:/^10\./.test(a)?1:/^172\.(1[6-9]|2\d|3[01])\./.test(a)?2:3;L.sort((a,b)=>r(a)-r(b));return L[0]||'127.0.0.1'};
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const wcDe=rx=>webContents.getAllWebContents().find(w=>{try{return !w.isDestroyed()&&rx.test(w.getURL())}catch(e){return false}});
 const tvWc=()=>wcDe(/webtv\.html/),ytWc=()=>wcDe(/^https:\/\/(www|m)\.youtube\.com\//);
 const JSTV=`window.rwTele=async(a,x)=>{try{const v=document.getElementById('lecteur'),A=window.__a,rad=!!(cur&&cur.t==='radio');const mini=c=>c&&({k:c.t+c.no,n:c.n,no:c.no,t:c.t,cc:c.cc||'',logo:c.logo||'',g:c.g||''});
  if(a==='pret')return TV.length>0||RADIO.length>0;
  if(a==='etat'){const L=cur&&cur.__L&&cur.__L.length?cur.__L:TV;const i=cur?L.indexOf(cur):-1;const V=[];if(i>=0)for(let d=-12;d<=12;d++)V.push(mini(L[((i+d)%L.length+L.length)%L.length]));const m=rad?A:v;let vo=1;try{vo=parseFloat(localStorage.getItem('rwVol')??'1')}catch(e){}if(rad&&A)vo=A.volume;return {c:mini(cur),p:m?m.paused:true,mu:!!(m&&m.muted),vo:Math.round((isNaN(vo)?1:vo)*100),e:(document.getElementById('etat')||{}).textContent||'',V}}
  if(a==='aller'){const c=trouve(x);if(c)regarde(c);return !!c}
  if(a==='pp'){const m=rad?A:v;if(!m)return;if(m.paused)m.play().catch(()=>{});else m.pause();return}
  if(a==='stop'){if(v)v.pause();if(A)A.pause();return}
  if(a==='mute'){const m=rad?A:v;const s=!(m&&m.muted);if(v)v.muted=s;if(A)A.muted=s;return}
  if(a==='vol'){const f=Math.max(0,Math.min(1,x/100));if(window.__rwVol)window.__rwVol(f);if(A)A.volume=f;return}
  if(a==='fs'){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else{const e=rad?document.getElementById('radioimg'):document.getElementById('ecran');if(e&&e.requestFullscreen)e.requestFullscreen().catch(()=>{})}return}
  if(a==='fav'){const b=document.getElementById('bFav');if(b)b.click();return}
  if(a==='cherche'){const N=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');const category=x&&typeof x==='object'?x.category:'all';const q=N(x&&typeof x==='object'?x.q:x).trim();if(!q)return [];const Q=q.length===2?q.toUpperCase():null;const R=[];for(const c of tout()){if(category!=='all'&&c.t!==category)continue;const n=N(c.n);let s=n.startsWith(q)?0:(' '+n).includes(' '+q)?1:n.includes(q)?3:(Q&&c.cc===Q)?2:-1;if(s<0)continue;if(c.cc!=='FR')s+=0.5;R.push([s,c])}R.sort((a,b)=>a[0]-b[0]||(a[1].t===b[1].t?0:a[1].t==='tv'?-1:1));if(q.length>=3&&category!=='tv'&&!R.some(r=>r[1].t==='radio')){try{await Promise.race([rwRadioCherche(q),new Promise(r=>setTimeout(r,3500))])}catch(e){}for(const c of RADIO){if(!R.some(r=>r[1]===c)&&N(c.n).includes(q))R.push([3,c])}}return R.slice(0,40).map(r=>mini(r[1]))}
  if(a==='radio'||a==='tv'){const k=histo.find(h=>h.startsWith(a));const c=(k&&trouve(k))||(a==='radio'?RADIO[0]:TV[0]);if(c)regarde(c);return}
 }catch(e){return {err:String(e&&e.message||e)}}};0`;
 app.on('web-contents-created',(e,wc)=>{wc.on('dom-ready',()=>{try{if(/webtv\.html/.test(wc.getURL()))wc.executeJavaScript(JSTV).catch(()=>{})}catch(x){}})});
 const montreTV=async()=>{try{await W.webContents.executeJavaScript('window.rwTvo&&rwTvo("");0')}catch(e){}};
 async function tv(ouvrir){let w=tvWc();if(!w&&!ouvrir)return null;if(ouvrir)await montreTV();for(let i=0;i<60&&!(w=tvWc());i++)await pause(250);if(!w)return null;
  for(let i=0;i<80;i++){try{if(await w.executeJavaScript('window.rwTele?rwTele("pret"):false'))return w;await w.executeJavaScript(JSTV).catch(()=>{})}catch(e){}await pause(250)}return w}
 const tvJs=async(w,a,x,geste)=>{if(!w)return null;try{return await w.executeJavaScript('window.rwTele?rwTele('+JSON.stringify(a)+','+JSON.stringify(x??null)+'):null',!!geste)}catch(e){return null}};
 /* YouTube : recherche sans cle d API, lecture dans l onglet YouTube, enchainement automatique */
 let MODE='tv',YT=[],YI=-1,ytT=0,ytE=null,ytFin=0;const ytSearches=new Map();
 const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'+process.versions.chrome+' Safari/537.36';
 async function ytCherche(q){const r=await fetch('https://www.youtube.com/results?hl=fr&gl=FR&search_query='+encodeURIComponent(q),{signal:AbortSignal.timeout(8000),headers:{'User-Agent':UA,'Accept-Language':'fr-FR,fr;q=0.9','Cookie':'SOCS=CAI; CONSENT=YES+'}});const h=await r.text();
  const i=h.indexOf('ytInitialData');if(i<0)return [];const d0=h.indexOf('{',i);let n=0,j=d0,s=false,esc=false;for(;j<h.length;j++){const c=h[j];if(s){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')s=false;continue}if(c==='"')s=true;else if(c==='{')n++;else if(c==='}'){n--;if(!n)break}}
  let d;try{d=JSON.parse(h.slice(d0,j+1))}catch(e){return []}return ytListe(d)}
 const ytListe=d=>{const out=[],vu=new Set();
  const walk=o=>{if(!o||typeof o!=='object'||out.length>=24)return;const v=o.videoRenderer;if(v&&v.videoId&&!vu.has(v.videoId)){vu.add(v.videoId);out.push({id:v.videoId,t:((v.title&&v.title.runs)||[]).map(x=>x.text).join('')||(v.title&&v.title.simpleText)||'',d:(v.lengthText&&v.lengthText.simpleText)||'',c:(v.ownerText&&v.ownerText.runs&&v.ownerText.runs[0]&&v.ownerText.runs[0].text)||'',img:'https://i.ytimg.com/vi/'+v.videoId+'/mqdefault.jpg'});return}for(const k in o)walk(o[k])};walk(d);return out};
 /*secours : vraie page YouTube dans une fenetre cachee, avec la session du navigateur*/async function ytCache(q){const w=new BrowserWindow({show:false,width:1200,height:900,webPreferences:{session:session.defaultSession}});try{w.webContents.setAudioMuted(true);await w.loadURL('https://www.youtube.com/results?hl=fr&search_query='+encodeURIComponent(q));for(let i=0;i<30;i++){const t=await w.webContents.executeJavaScript('window.ytInitialData?JSON.stringify(window.ytInitialData):null').catch(()=>null);if(t){const L=ytListe(JSON.parse(t));if(L.length)return L}await pause(400)}return []}catch(e){return []}finally{try{w.destroy()}catch(e){}}}
 const ytJs=async(code,geste)=>{const w=ytWc();if(!w)return null;try{return await w.executeJavaScript(code,!!geste)}catch(e){return null}};
 const VID="(document.querySelector('video.html5-main-video')||document.querySelector('video'))";
 async function ytJoue(i){if(!YT[i])return false;YI=i;MODE='yt';ytT=Date.now();ytFin=0;const w=tvWc();if(w)tvJs(w,'stop');const u='https://www.youtube.com/watch?v='+YT[i].id;try{await W.webContents.executeJavaScript('window.rwYT&&rwYT('+JSON.stringify(u)+');0');return true}catch(e){return false}}
 setInterval(async()=>{if(MODE!=='yt'||!YT.length)return;ytE=await ytJs(`(()=>{const v=${VID};const id=new URLSearchParams(location.search).get('v');if(!v)return {id};return {id,t:v.currentTime,d:v.duration,e:v.ended,p:v.paused,m:v.muted,vo:v.volume,pub:!!document.querySelector('.ad-showing')}})()`);
  if(!ytE||Date.now()-ytT<6000)return;const cur=YT[YI];if(!cur)return;
  if(ytE.id===cur.id&&!ytE.pub&&ytE.d>0&&ytE.t>=ytE.d-1.2){ytFin=Date.now()}
  if(ytE.id===cur.id&&ytE.e&&!ytE.pub){if(YI<YT.length-1)ytJoue(YI+1);return}
  /*YouTube a enchaine tout seul sur une autre video juste apres la fin de la notre : on reprend notre playlist*/if(ytE.id&&ytE.id!==cur.id&&ytFin&&Date.now()-ytFin<20000&&!YT.some(v=>v.id===ytE.id)){if(YI<YT.length-1)ytJoue(YI+1);ytFin=0}},1500);
 /* serveur de la telecommande */
 const remotePlus=require('./rw-remote-plus.cjs');const preview=require('./rw-remote-preview.cjs');let previewBusy=false,lastPreview=0,remoteStandby=false,powerBusy=false;
 async function activeMedia(){try{if(!W||W.isDestroyed()||!W.isVisible()||W.isMinimized()||global.RW_ZS)return null;const id=await W.webContents.executeJavaScript("(()=>{if(typeof cur==='undefined'||!cur||cur.prive||cur.type!=='web'||!cur.el.classList.contains('on'))return null;return cur.el.getWebContentsId()})()");const w=id&&webContents.fromId(id);if(!w||w.isDestroyed()||![session.defaultSession,session.fromPartition('persist:webtv')].includes(w.session))return null;const url=w.getURL(),type=preview.kind(url)|| (preview.otherKind(url)?'other':null);if(!type)return null;if(type==='tv'&&require('node:url').fileURLToPath(url)!==path.join(__dirname,'webtv.html'))return null;const media=await w.executeJavaScript(type==='other'?preview.readOther:preview.readMedia);if(!media||w.getURL()!==url||global.RW_ZS||!W.isVisible()||W.isMinimized())return null;const activeId=await W.webContents.executeJavaScript("(()=>{if(typeof cur==='undefined'||!cur||cur.prive||cur.type!=='web'||!cur.el.classList.contains('on'))return null;return cur.el.getWebContentsId()})()");if(activeId!==id||w.getURL()!==url||global.RW_ZS)return null;media.logo=remotePlus.safeLogo(media.logo);if(type==='other'){media.id='web:'+crypto.createHash('sha256').update(url+'|'+media.source).digest('hex').slice(0,24);delete media.source}return {w,media,url,type}}catch{return null}}
 async function frame(req,res,U){if(!preview.lan(req.socket.remoteAddress))return envoie(res,403,'text/plain','réseau privé requis');if(previewBusy||Date.now()-lastPreview<850)return envoie(res,429,'text/plain','limite');previewBusy=true;lastPreview=Date.now();try{const a=await activeMedia();if(!a||a.media.id!==U.searchParams.get('id')||!['playing','paused'].includes(a.media.status))return envoie(res,204,'text/plain','');if(a.type==='other'){const data=await a.w.executeJavaScript(preview.frameOther);const b=await activeMedia();if(!b||a.w!==b.w||a.url!==b.url||a.media.id!==b.media.id||!['playing','paused'].includes(b.media.status)||typeof data!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data)||data.length>240000)return envoie(res,204,'text/plain','');const jpeg=Buffer.from(data.slice(23),'base64');if(!jpeg.length||jpeg.length>180000)return envoie(res,204,'text/plain','');return envoie(res,200,'image/jpeg',jpeg)}const r=preview.rect(a.media.rect);if(!r)return envoie(res,204,'text/plain','');const im=await a.w.capturePage(r);const b=await activeMedia();if(!b||a.w!==b.w||a.url!==b.url||a.media.id!==b.media.id||!['playing','paused'].includes(b.media.status)||!preview.rect(b.media.rect)||im.isEmpty())return envoie(res,204,'text/plain','');const sz=im.getSize();const jpeg=(sz.width>480?im.resize({width:480,quality:'good'}):im).toJPEG(55);if(jpeg.length>180000)return envoie(res,204,'text/plain','');return envoie(res,200,'image/jpeg',jpeg)}catch{return envoie(res,204,'text/plain','')}finally{previewBusy=false}}
 const envoie=(res,code,type,corps)=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(corps)};
 const json=(res,o)=>envoie(res,200,'application/json; charset=utf-8',JSON.stringify(o??null));
 const local=req=>{const a=req.socket.remoteAddress||'';return a==='127.0.0.1'||a==='::1'||a==='::ffff:127.0.0.1'};
 const pageQR=()=>{const u='http://'+ip()+':'+PORT+'/t?k='+K;let svg='';try{const q=require('./qrcode.js')(0,'M');q.addData(u);q.make();svg=q.createSvgTag({cellSize:8,margin:3})}catch(e){svg='<p>QR indisponible : '+e.message+'</p>'}
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Télécommande René Web</title><style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(ellipse at 70% 20%,#1b3a7a 0,#070b1f 55%,#02030a 100%);color:#fff;font-family:system-ui,Segoe UI,sans-serif;text-align:center}h1{font-weight:300;letter-spacing:6px;margin:0}h1 b{font-weight:800}.qr{background:#fff;padding:14px;border-radius:22px;box-shadow:0 0 50px -6px #33e1ff}.qr svg{display:block;width:300px;height:300px}p{color:#b8c3dd;max-width:560px;line-height:1.5;margin:0}code{color:#33e1ff;font-size:15px}button{background:#33e1ff;color:#000;border:0;border-radius:14px;padding:10px 18px;font-weight:700;cursor:pointer}</style></head><body><h1>RENÉ WEB · <b>TÉLÉCOMMANDE</b></h1><div class="qr">${svg}</div><p>Scanne ce code avec l’appareil photo de ton téléphone, <b>connecté au même Wi-Fi que ce PC</b>. Aucune appli, aucun compte.</p><p><code>${u}</code></p><p style="font-size:13px">Au premier lancement, Windows peut demander d’autoriser René Web sur le réseau : accepte pour les réseaux privés.<br>Le code reste valable ; « Nouveau code » déconnecte tous les téléphones déjà appairés.</p><button onclick="fetch('/qr/neuf',{method:'POST'}).then(()=>location.reload())">↻ Nouveau code</button></body></html>`};
 const corps=req=>new Promise(ok=>{let b='';req.on('data',c=>{b+=c;if(b.length>20000)req.destroy()});req.on('end',()=>{try{ok(JSON.parse(b||'{}'))}catch(e){ok({})}})});
 async function etat(){const w=tvWc();const o={mode:MODE,pc:os.hostname().slice(0,20),power:W&&!W.isDestroyed()&&W.isVisible()&&!W.isMinimized()?'on':'off'};if(w)o.tv=await tvJs(w,'etat');o.yt={L:YT,i:YI,m:ytE&&ytE.m,vo:ytE&&ytE.vo,p:ytE&&ytE.p};const a=await activeMedia();if(a){const {rect,...m}=a.media;o.mode=remotePlus.mediaMode(m)||o.mode;if(m.kind==='yt'){o.yt.i=YT.findIndex(x=>'yt:'+x.id===m.id);o.yt.vo=m.volume;o.yt.m=m.muted;o.yt.p=m.status==='paused'}if(m.kind==='yt')m.settings={youtube:rwYouTubeContinuity.getEnabled()};o.now={...m,preview:(a.type==='other'?m.preview===true:!!preview.rect(rect))&&['playing','paused'].includes(m.status)}}else o.now=null;return o}
 const clicReel=async(w,sel,dbl)=>{if(!w)return false;let r=null;try{r=await w.executeJavaScript(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();if(!b.width)return null;return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2)}})()`)}catch(e){}if(!r)return false;try{if(W.isMinimized())W.restore();W.show();W.focus();w.focus()}catch(e){}await pause(150);for(let c=1;c<=(dbl?2:1);c++){w.sendInputEvent({type:'mouseDown',x:r.x,y:r.y,button:'left',clickCount:c});w.sendInputEvent({type:'mouseUp',x:r.x,y:r.y,button:'left',clickCount:c})}return true};
 const pleinEcran=async(w,sel,dbl)=>{if(!w)return null;const native=W?.__rwFullscreen?.toggle(w);if(native)return native;let fs=false;try{fs=await w.executeJavaScript('!!document.fullscreenElement')}catch(e){}if(fs){try{await w.executeJavaScript('document.exitFullscreen().catch(()=>{});0')}catch(e){}return 'sortie'}return (await clicReel(w,sel,dbl))?'entree':null};
 async function remotePower(value){if(powerBusy||!W||W.isDestroyed()||!['on','off'].includes(value))return {ok:false};powerBusy=true;try{if(value==='off'){const ids=await W.webContents.executeJavaScript("O.filter(o=>o.type==='web'&&!o.prive).map(o=>{try{return o.el.getWebContentsId()}catch{return null}}).filter(Boolean)");for(const id of ids){const w=webContents.fromId(id);if(w&&!w.isDestroyed())await w.executeJavaScript("(()=>{document.querySelectorAll('video,audio').forEach(v=>v.pause());if(location.protocol==='file:'&&/\\/webtv\\.html$/.test(location.pathname))window.__a?.pause();return true})()").catch(()=>{})}W.setFullScreen(false);W.setAlwaysOnTop(false);W.hide();remoteStandby=true}else{if(W.isMinimized())W.restore();W.show();W.focus();remoteStandby=false}return {ok:true,power:value}}catch{return {ok:false}}finally{powerBusy=false}}
 async function commande(b){const a=b.a;let m=b.m==='yt'?'yt':'tv';
  if(remoteStandby||global.RW_ZS){return {ok:false,error:'René Web en veille ou zone sensible'}}
  if(['pp','mute','vol','fs'].includes(a)){const now=await activeMedia();if(!now||!remotePlus.mediaMode(now.media))return null;m=remotePlus.mediaMode(now.media);if(m==='yt'){const w=now.w;if(a==='fs')return pleinEcran(w,'video.html5-main-video',true);const value=Math.max(0,Math.min(100,+b.x||0))/100;const action=a==='pp'?'if(v.paused)v.play().catch(()=>{});else v.pause()':a==='mute'?'v.muted=!v.muted':'v.muted=false;v.volume='+value;return w.executeJavaScript('(()=>{const v='+VID+';if(v){'+action+'}})()').catch(()=>null)}if(a==='fs')return pleinEcran(now.w,'#bPlein',false);return tvJs(now.w,a,b.x)}
  if(a==='ytjoue'){if(b.search){const L=ytSearches.get(String(b.search));const i=L?.findIndex(v=>v.id===b.id)??-1;if(i<0)return false;YT=L.slice();return ytJoue(i)}const i=Number(b.i);return Number.isInteger(i)&&i>=0?ytJoue(i):false}
  if(a==='aller'||a==='radio'||a==='tv'){MODE='tv';ytJs(VID+'&&'+VID+'.pause()');const w=await tv(true);return tvJs(w,a,b.x)}
  if(m==='yt'){const g=a==='fs';if(a==='pp')return ytJs(`(()=>{const v=${VID};if(v){if(v.paused)v.play();else v.pause()}})()`);if(a==='mute')return ytJs(`(()=>{const v=${VID};if(v)v.muted=!v.muted})()`);
   if(a==='vol')return ytJs(`(()=>{const v=${VID};if(v){v.muted=false;v.volume=${Math.max(0,Math.min(100,+b.x||0))/100}}})()`);if(g){const w=ytWc();if(w){try{await W.webContents.executeJavaScript('window.rwYT&&0')}catch(e){}}return pleinEcran(w,'video.html5-main-video',true)}return null}
  if(a==='fs'){const w=await tv(true);await pause(300);return pleinEcran(w,'#bPlein',false)}
  if(['pp','mute','vol','fav'].includes(a)){const w=await tv(false);return tvJs(w,a,b.x)}return null}
 const fondBing=()=>{try{const d=path.join(app.getPath('userData'),'fonds');const L=fs.readdirSync(d).filter(n=>/^bing_.*\.jpe?g$/i.test(n)).sort().reverse();return L.length?path.join(d,L[0]):null}catch(e){return null}};
 const discography=require('./rw-discography.cjs').create();
 const srv=http.createServer(async(req,res)=>{try{const U=new URL(req.url,'http://x');const p=U.pathname;
  if(p==='/qr'||p==='/qr/neuf'){if(!local(req))return envoie(res,403,'text/plain','interdit');if(p==='/qr/neuf'){if(req.method!=='POST')return envoie(res,405,'text/plain','');cle(true);return json(res,1)}return envoie(res,200,'text/html; charset=utf-8',pageQR())}
  if(!K||U.searchParams.get('k')!==K)return envoie(res,403,'application/json','{"err":"code"}');
  if(p==='/t')return envoie(res,200,'text/html; charset=utf-8',fs.readFileSync(path.join(__dirname,'telecommande.html'),'utf8').replace('/*__RW_INTL_INLINE__*/',()=>fs.readFileSync(path.join(__dirname,'rw-international.js'),'utf8').replace(/<\/script/gi,'<\\/script')));
  if(p==='/etat'){if(global.RW_ZS||!preview.lan(req.socket.remoteAddress))return envoie(res,403,'text/plain','réseau privé requis');return json(res,await etat())}
  if(p==='/turbo-remote'&&req.method==='POST'){if(global.RW_ZS||remoteStandby||!preview.lan(req.socket.remoteAddress))return envoie(res,403,'text/plain','réseau privé requis');const b=await corps(req);if(!remotePlus.setting(b.key,b.value))return json(res,{ok:false});const a=await activeMedia();if(!a||a.media.id!==b.id)return json(res,{ok:false});if(b.key==='youtube'){if(a.type!=='yt')return json(res,{ok:false});return json(res,{ok:rwYouTubeContinuity.setEnabled(b.value)===b.value})}if(a.type!=='tv')return json(res,{ok:false});const ok=await a.w.executeJavaScript('window.RWRemoteLive?.set('+JSON.stringify(b.key)+','+JSON.stringify(b.value)+')',true).catch(()=>false);return json(res,{ok:ok===true})}
  if(p==='/apercu'&&req.method==='GET')return frame(req,res,U);
  if(p==='/cherche'){const category=['tv','radio'].includes(U.searchParams.get('category'))?U.searchParams.get('category'):'all';const q=String(U.searchParams.get('q')||'').trim().slice(0,200);if(!q||remoteStandby)return json(res,[]);let w=tvWc();if(!w){try{await W.webContents.executeJavaScript('window.rwTVSearch&&rwTVSearch();0')}catch{}for(let i=0;i<60&&!(w=tvWc());i++)await pause(250)}if(!w)return json(res,[]);const ready=await tv(false);const L=await tvJs(ready,'cherche',{q,category});return json(res,Array.isArray(L)?L.filter(c=>category==='all'||c.t===category):[])}
  if(['/music/artists','/music/albums','/music/tracks'].includes(p)&&req.method==='GET'){if(remoteStandby)return json(res,{error:'René Web en veille'});try{const id=U.searchParams.get('id');const data=p.endsWith('/artists')?await discography.artists(U.searchParams.get('q')):p.endsWith('/albums')?await discography.albums(id,U.searchParams.get('offset')):await discography.tracks(id);return json(res,{data})}catch(e){return json(res,{error:'Catalogue musical indisponible — réessaie'})}}
  if(p==='/yt'){let L=[];const q=String(U.searchParams.get('q')||'').trim().slice(0,200);if(!q||remoteStandby)return json(res,{L});try{L=await ytCherche(q)}catch(e){}if(!L.length)L=await ytCache(q);const search=crypto.randomBytes(12).toString('hex');ytSearches.set(search,L);while(ytSearches.size>32)ytSearches.delete(ytSearches.keys().next().value);return json(res,{L,search})}
  if(p==='/fond'){const f=fondBing();if(!f)return envoie(res,404,'text/plain','');return envoie(res,200,'image/jpeg',fs.readFileSync(f))}
  if(p==='/power'&&req.method==='POST'){if(!preview.lan(req.socket.remoteAddress))return envoie(res,403,'text/plain','réseau privé requis');const b=await corps(req);return json(res,await remotePower(b.value))}
  if(p==='/cmd'&&req.method==='POST'){if(global.RW_ZS||!preview.lan(req.socket.remoteAddress))return envoie(res,403,'text/plain','réseau privé requis');return json(res,await commande(await corps(req)))}
  envoie(res,404,'text/plain','')}catch(e){try{envoie(res,500,'text/plain','erreur')}catch(x){}}});
 srv.on('error',e=>{try{console.log('telecommande : port '+PORT+' indisponible ('+e.code+')')}catch(x){}});
 app.whenReady().then(()=>{if(global.RW_ZS)return;cle(false);try{srv.listen(PORT,'0.0.0.0')}catch(e){}})}

/*v8.4 mode zone sensible : moins de traces, rien ne parle au reseau sans demande*/{const fs=require('fs');const F=()=>path.join(app.getPath('userData'),'zone-sensible.json');
 const lit=()=>{try{return JSON.parse(fs.readFileSync(F(),'utf8'))}catch(e){return {}}};global.RW_BD=lit().bd===true;
 ipcMain.on('rw-zs-sync',e=>{e.returnValue=!!global.RW_ZS});
 ipcMain.handle('rw-zs-lit',()=>({on:!!global.RW_ZS,bd:!!global.RW_BD}));
 ipcMain.handle('rw-zs-met',(e,o)=>{const c=lit();if(o&&'bd' in o){c.bd=!!o.bd;global.RW_BD=c.bd}if(o&&'on' in o)c.on=!!o.on;try{fs.writeFileSync(F(),JSON.stringify(c))}catch(x){return false}if(o&&'on' in o&&c.on!==!!global.RW_ZS)setTimeout(()=>{app.relaunch();app.quit()},500);return true});
 const vide=async()=>{const U=app.getPath('userData');for(const f of ['wordbook-apports.json','wordbook-apports.json.tmp'])try{require('fs').unlinkSync(path.join(U,f))}catch{}try{const R=path.join(U,'reserve');for(const f of fs.readdirSync(R))try{fs.unlinkSync(path.join(R,f))}catch(x){}}catch(x){}try{fs.writeFileSync(path.join(U,'visites.txt'),'')}catch(x){}
  try{await W.webContents.executeJavaScript("localStorage.removeItem('histo');0")}catch(x){}
  for(const w of webContents.getAllWebContents()){try{if(/webtv\.html/.test(w.getURL()))await w.executeJavaScript("localStorage.removeItem('wtvHisto');histo=[];0")}catch(x){}}
  for(const s of [session.defaultSession,session.fromPartition('prive')]){try{await s.clearStorageData({storages:['cookies','indexdb','serviceworkers','cachestorage','websql','filesystem','shadercache']});await s.clearCache();await s.clearHostResolverCache()}catch(x){}}return true};
 ipcMain.handle('rw-zs-vide',()=>vide());
 let fini=false;app.on('before-quit',e=>{if(!global.RW_ZS||fini)return;e.preventDefault();fini=true;vide().finally(()=>app.quit())})}

/*v8.4 Tor Browser : René Web passe le relais au seul outil concu pour l anonymat*/{const fs=require('fs'),cp=require('child_process');const F=()=>path.join(app.getPath('userData'),'zone-sensible.json');
 const lit=()=>{try{return JSON.parse(fs.readFileSync(F(),'utf8'))}catch(e){return {}}};
 const cand=()=>{const H=process.env.USERPROFILE||require('os').homedir(),L=process.env.LOCALAPPDATA||'',P=[];const c=lit();if(c.torExe)P.push(c.torExe);
  for(const b of ['Desktop','Bureau','OneDrive\\Desktop','OneDrive\\Bureau','Downloads','Téléchargements'])P.push(path.join(H,b,'Tor Browser','Browser','firefox.exe'));
  if(L)P.push(path.join(L,'Tor Browser','Browser','firefox.exe'));for(const pf of [process.env.ProgramFiles,process.env['ProgramFiles(x86)']])if(pf)P.push(path.join(pf,'Tor Browser','Browser','firefox.exe'));return P};
 const trouve=()=>cand().find(p=>{try{return fs.statSync(p).isFile()}catch(e){return false}})||null;
 ipcMain.handle('rw-tor-etat',()=>({exe:trouve()}));
 ipcMain.handle('rw-tor-ouvre',(e,u)=>{const x=trouve();if(!x)return 'absent';const A=/^https?:\/\//i.test(u||'')?[u]:[];try{cp.spawn(x,A,{cwd:path.dirname(x),detached:true,stdio:'ignore'}).unref();return 'ok'}catch(er){return 'erreur'}});
 ipcMain.handle('rw-tor-choisir',async()=>{const {dialog}=require('electron');const r=await dialog.showOpenDialog(W,{title:'Où est Tor Browser ? Choisis Browser\\firefox.exe dans le dossier Tor Browser',properties:['openFile'],filters:[{name:'Tor Browser (firefox.exe)',extensions:['exe']}]});if(r.canceled||!r.filePaths[0])return null;const p=r.filePaths[0];if(!/firefox\.exe$/i.test(p)||!/tor browser/i.test(p))return 'refuse';const c=lit();c.torExe=p;try{fs.writeFileSync(F(),JSON.stringify(c))}catch(x){}return p})}

/* v8.6: OS language and region, no geolocation or network lookup. */
ipcMain.on('rw-intl-system',(event)=>{let language='',country='';try{language=app.getPreferredSystemLanguages()[0]||app.getLocale()}catch(e){}try{country=app.getLocaleCountryCode()}catch(e){}event.returnValue={language,country}});

/* René Connect: isolated native launcher; no remote preload */
const rwContactBridge=require('./rw-connect.cjs').install({app,BrowserWindow,ipcMain,session});

/* v9.0.2 WordBook central, hors moteur télécommande. */
{const WBH=require('./rw-wordbook-hub.cjs'),dir=()=>app.getPath('userData');
 const moi=e=>!global.RW_ZS&&!!W&&!W.isDestroyed()&&e.sender===W.webContents&&e.senderFrame===e.sender.mainFrame&&e.senderFrame?.url===require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href;
 const go=async()=>{if(global.RW_ZS||!W||W.isDestroyed())return;try{const j=await W.webContents.executeJavaScript("JSON.stringify({histo:JSON.parse(localStorage.histo||'[]'),favs:JSON.parse(localStorage.favs||'[]')})");WBH.collecte(dir(),JSON.parse(j))}catch{}};
 ipcMain.handle('wb-ia-consigne',e=>moi(e)?WBH.CONSIGNE:'');
 ipcMain.handle('wb-ia',async(e,t)=>moi(e)?WBH.importeIA(dir(),String(t||'').slice(0,500000)):{erreur:'Refusé'});
 ipcMain.handle('wb-ia-local',async(e,q)=>{if(!moi(e))return [];await go();return WBH.cherche(dir(),String(q||'').slice(0,200),30)});
 ipcMain.handle('wb-ia-dossier',async e=>{if(!moi(e))return false;try{const b=WBH.dossier(dir());return b&&await require('electron').shell.openPath(b)===''?b:false}catch{return false}});
 ipcMain.handle('wb-ia-monde',async e=>{if(!moi(e))return false;try{return await WBH.actualiseMonde(dir(),global.fetch,true)}catch{return false}});
 app.whenReady().then(()=>{if(global.RW_ZS)return;setTimeout(go,60000);setInterval(go,600000);try{WBH.dossier(dir())}catch{}const mailbox=()=>WBH.boite(dir()).catch(()=>{}),world=()=>WBH.actualiseMonde(dir()).catch(()=>{});setTimeout(mailbox,90000);setInterval(mailbox,600000);setTimeout(world,30000);setInterval(world,3600000)})}

/* René Biper : module séparé */
require('./rw-biper.cjs').install({BrowserWindow,ipcMain,session,getMain:()=>W,contact:rwContactBridge});

/* René Reserve 12 : UI additive uniquement dans le lecteur YouTube. */
{const f=require('node:fs');const source=f.readFileSync(path.join(__dirname,'rw-reserve-math.js'),'utf8')+'\n'+f.readFileSync(path.join(__dirname,'rw-reserve-ui.js'),'utf8');
 app.on('web-contents-created',(_e,wc)=>{if(wc.getType()!=='webview')return;const inject=()=>{try{const u=new URL(wc.getURL());if(!global.RW_ZS&&wc.session===session.defaultSession&&u.protocol==='https:'&&['www.youtube.com','m.youtube.com'].includes(u.hostname)&&u.pathname==='/watch')wc.executeJavaScript(source).catch(()=>{})}catch{}};wc.on('dom-ready',inject);wc.on('did-navigate-in-page',inject)})}

/* Multi-engine: trusted local navigation launcher, separate processes. */
require('./rw-multi-engine.cjs').install({ipcMain,getMain:()=>W,root:__dirname,isSensitive:()=>!!global.RW_ZS});

/* Turbo Plus: diagnostic local, aucune nouvelle interception réseau. */
RWTurboPlus.install({app,ipcMain,session,webContents,getMain:()=>W,root:__dirname,sensitive:()=>!!global.RW_ZS,scheduler:rwScheduler,engine:rwEngine,settings:rwPlusSettings,cacheMiB:()=>rwCacheMiB});

const rwYouTubeContinuity=require('./rw-youtube-continuity.cjs').install({app,ipcMain,session,webContents,getMain:()=>W,root:__dirname,sensitive:()=>!!global.RW_ZS,scheduler:rwScheduler});

/* v9.2.4 YouTube : clic sur « Ignorer » 5 à 6 s après son apparition, comme un humain (pas de son coupé, pas de blocage) */
const RW_YTIGN=(()=>{try{return JSON.parse(require('fs').readFileSync(path.join(app.getPath('userData'),'youtube-ignorer.json'),'utf8')).on!==false}catch(e){return true}})();
if(RW_YTIGN)app.on('web-contents-created',(e,wc)=>{if(wc.getType()!=='webview')return;let quand=0;const t=setInterval(async()=>{
 if(wc.isDestroyed()){clearInterval(t);return}if(!/(^|\.)youtube\.com$/.test(hote(wc.getURL())))return;
 try{const b=await wc.executeJavaScript(`(()=>{const x=[...document.querySelectorAll('.ytp-skip-ad-button,.ytp-ad-skip-button,.ytp-ad-skip-button-modern,.ytp-ad-skip-button-container button')].find(x=>x.offsetParent);if(!x)return null;const q=x.getBoundingClientRect();return q.width?[q.left+q.width/2,q.top+q.height/2]:null})()`);
  if(!b){quand=0;return}if(!quand){quand=Date.now()+5000+Math.floor(Math.random()*1000);return}if(Date.now()<quand)return;quand=0;
  const x=Math.round(b[0]+(Math.random()*6-3)),y=Math.round(b[1]+(Math.random()*4-2));
  wc.sendInputEvent({type:'mouseMove',x,y});setTimeout(()=>{if(wc.isDestroyed())return;wc.sendInputEvent({type:'mouseDown',x,y,button:'left',clickCount:1});setTimeout(()=>{if(!wc.isDestroyed())wc.sendInputEvent({type:'mouseUp',x,y,button:'left',clickCount:1})},60+Math.floor(Math.random()*60))},120)
 }catch(_){}},500)});
