'use strict';
// p918 de Claude, avec garde-fous HTTPS et permissions privées.
const fs=require('node:fs'),path=require('node:path');
const COMPAT=/(^|\.)(hcaptcha\.com|challenges\.cloudflare\.com|cloudflare\.com|disqus\.com|disquscdn\.com|soundcloud\.com|sndcdn\.com|spotify\.com|scdn\.co|deezer\.com|dzcdn\.net|instagram\.com|cdninstagram\.com|tiktok\.com|reddit\.com|redditmedia\.com|arte\.tv|france\.tv|francetv\.fr|ftven\.fr|tf1\.fr|tf1info\.fr|m6web\.fr|6play\.fr|canalplus\.com|radiofrance\.fr|ina\.fr|franceconnect\.gouv\.fr|service-public\.fr|ameli\.fr|impots\.gouv\.fr|caf\.fr|laposte\.fr|francetravail\.fr|orange\.fr|sfr\.fr|free\.fr|bouyguestelecom\.fr|wikipedia\.org|wikimedia\.org|archive\.org|peertube\.[a-z.]+|framatube\.org)$/;
const LANG='fr-FR,fr,en-US,en',LANG_HEADER='fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7';
const NAMES={media:'la caméra ou le micro',geolocation:'ta position',notifications:'t’envoyer des notifications','display-capture':'partager ton écran',midi:'tes instruments MIDI','clipboard-read':'lire ton presse-papiers',openExternal:'ouvrir une application de ton PC'};
const DIRECT=new Set(['fullscreen','clipboard-sanitized-write','pointerLock']);
const once=new Set(['display-capture','clipboard-read','openExternal']);
/*v9.1.9*/const SANSCH=/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be|googlevideo\.com|ytimg\.com|ggpht\.com|google\.com|google\.fr|gstatic\.com|googleapis\.com|googleusercontent\.com|doubleclick\.net)$/;
function headers(H,url,chrome,platform='win32',resourceType){if(!url.startsWith('https://'))return H;const find=n=>Object.keys(H).find(k=>k.toLowerCase()===n);
 const major=String(chrome||'').split('.')[0];let allowed=false;try{allowed=(resourceType==='mainFrame'||resourceType==='subFrame')&&!SANSCH.test(new URL(url).hostname.toLowerCase().replace(/\.$/,''))}catch{}if(allowed&&!find('sec-ch-ua')&&platform==='win32'&&/^\d+$/.test(major)&&Number(major)>0){if(!find('sec-ch-ua'))H['Sec-CH-UA']='"Chromium";v="'+major+'", "Not_A Brand";v="24"';if(!find('sec-ch-ua-mobile'))H['Sec-CH-UA-Mobile']='?0';if(!find('sec-ch-ua-platform'))H['Sec-CH-UA-Platform']='"Windows"'}
 const k=find('accept-language');/*v9.2.0 n'ajoute plus la langue aux requêtes qui n'en ont pas (flux vidéo)*/if(k&&/^fr$/i.test(H[k]))H[k]=LANG_HEADER;return H}
function cookies(host,priv=false){return !priv&&COMPAT.test(String(host||'').toLowerCase())}
function origin(u){try{const x=new URL(u);return x.protocol==='https:'&&!x.username&&!x.password?x.origin:null}catch{return null}}
function types(v){return Array.isArray(v)&&v.length&&v.every(x=>x==='audio'||x==='video')?[...new Set(v)].sort():null}
function keys(top,who,p,media){if(!top||!who||!Object.hasOwn(NAMES,p))return null;if(p!=='media')return [JSON.stringify([top,who,p])];const t=types(media);return t&&t.map(x=>JSON.stringify([top,who,p,x]))}
function installPermissions(ses,{app,dialog,BrowserWindow,privateMode=()=>false}){
 const F=()=>path.join(app.getPath('userData'),'permissions.json');let store=null;const read=()=>{if(store)return store;store=Object.create(null);try{const j=JSON.parse(fs.readFileSync(F(),'utf8'));for(const [k,v] of Object.entries(j))if(typeof v==='boolean')store[k]=v}catch{}return store};
 const privateNow=()=>!!privateMode();const persist=(ks,v)=>{if(privateNow())return;try{const P=read();for(const k of ks)P[k]=v;fs.writeFileSync(F(),JSON.stringify(P),{mode:0o600})}catch{}};
 const get=(wc,u,p,t)=>{try{return wc&&!wc.isDestroyed()?keys(origin(wc.getURL()),origin(u),p,t):null}catch{return null}};
 ses.setPermissionCheckHandler((wc,p,u,d={})=>{if(DIRECT.has(p))return true;if(!Object.hasOwn(NAMES,p))return true;/*v9.2.0 vérifications silencieuses hors liste : comportement d'origine du moteur (comme 9.1.7)*/if(privateNow()||once.has(p))return false;const ks=get(wc,u,p,p==='media'?[d.mediaType]:null);return !!ks&&ks.every(k=>read()[k]===true)});
 const pending=new Set();
 ses.setPermissionRequestHandler((wc,p,cb,d={})=>{let called=false;const finish=v=>{if(!called){called=true;cb(!!v)}};
 if(DIRECT.has(p))return finish(true);
 try{const u=d.requestingUrl||(d.isMainFrame===true?wc?.getURL():null),ks=get(wc,u,p,d.mediaTypes),top=origin(wc?.getURL()),who=origin(u);
 if(!ks||!who||!top)return finish(false);
 // External launches need a known harmless scheme and a fresh explicit confirmation.
 if(p==='openExternal'&&!/^(mailto:|tel:)/i.test(String(d.externalURL||'')))return finish(false);
 const priv=privateNow(),transient=priv||once.has(p),P=transient?null:read();if(P&&ks.every(k=>Object.hasOwn(P,k)))return finish(ks.every(k=>P[k]===true));
 const win=BrowserWindow.fromWebContents(wc.hostWebContents||wc);if(!win||win.isDestroyed()||!win.isVisible()||win.isMinimized()||!win.isFocused())return finish(false);
 const id=wc.id;if(pending.has(id))return finish(false);pending.add(id);const initial=wc.getURL();
 const media=types(d.mediaTypes),quoi=p==='media'?(media.length===2?'la caméra et le micro':media[0]==='audio'?'le micro':'la caméra'):NAMES[p];
 const buttons=transient?['Refuser','Autoriser cette fois seulement']:['Autoriser','Refuser','Autoriser cette fois seulement'];
 dialog.showMessageBox(win,{type:'question',buttons,defaultId:transient?0:1,cancelId:transient?0:1,noLink:true,title:'René Web — autorisation',message:who+' veut utiliser '+quoi+'.',detail:(who===top?'':'Page principale : '+top+'\n')+(transient?'Aucune autorisation mémorisée.':'Choix mémorisé pour ce site et ce type de permission.')})
 .then(r=>{if(wc.isDestroyed()||wc.getURL()!==initial||privateNow()!==priv)return finish(false);const yes=transient?r.response===1:r.response===0||r.response===2;if(!transient&&(r.response===0||r.response===1))persist(ks,yes);finish(yes)}).catch(()=>finish(false)).finally(()=>pending.delete(id));
 }catch{finish(false)}});
}
function legacyError(code){return [-102,-109,-118].includes(code)}
// Only the original HTTP GET upgraded by our policy, never a certificate error.
function legacyController({app,dialog,BrowserWindow,privateMode=()=>false,httpsEnabled=()=>true}){
 const attempts=new Map(),approved=new WeakMap(),busy=new Set();
 function before(ses,d){if(d.resourceType!=='mainFrame'||!d.url.startsWith('http://')||!httpsEnabled())return null;let x;try{x=new URL(d.url)}catch{return null}
 if(/^(localhost|127\.|10\.|192\.168\.)/.test(x.hostname))return null;
 const id=d.webContentsId;if(!privateMode(ses)&&approved.get(ses)?.has(x.origin))return null;
 const target='https://'+d.url.slice(7);if(!privateMode(ses)&&d.method==='GET'&&Number.isInteger(id)&&id>0&&!x.username&&!x.password&&!x.port){attempts.set(id,{ses,original:d.url,target,at:Date.now()})}
 return target}
 app.on('web-contents-created',(_e,wc)=>{const id=wc.id;wc.on('destroyed',()=>{attempts.delete(id);busy.delete(id)});wc.on('did-finish-load',()=>{if(attempts.get(id)?.target===wc.getURL())attempts.delete(id)});
 wc.on('did-fail-load',async(_ev,code,_desc,url,isMain)=>{const p=attempts.get(id);if(!isMain||!p||p.target!==url)return;attempts.delete(id);
 if(!legacyError(code)||Date.now()-p.at>60000||privateMode(p.ses)||!httpsEnabled()||wc.isDestroyed()||busy.has(id))return;
 const win=BrowserWindow.fromWebContents(wc.hostWebContents||wc);if(!win||win.isDestroyed()||!win.isFocused()||!win.isVisible()||win.isMinimized())return;
 busy.add(id);const initial=wc.getURL();try{const r=await dialog.showMessageBox(win,{type:'warning',buttons:['Annuler','Ouvrir en HTTP non sécurisé'],defaultId:0,cancelId:0,noLink:true,title:'René Web — connexion non sécurisée',message:'HTTPS indisponible pour '+new URL(p.original).hostname+'.',detail:'HTTP ne chiffre pas les données. Ne saisissez aucun mot de passe ni donnée personnelle. L’autorisation ne vaut que pour cette origine et cette session.'});
 if(r.response!==1||wc.isDestroyed()||wc.getURL()!==initial||privateMode(p.ses)||!httpsEnabled())return;let a=approved.get(p.ses);if(!a){a=new Set();approved.set(p.ses,a)}a.add(new URL(p.original).origin);await wc.loadURL(p.original)}catch{}finally{busy.delete(id)}})});
 return {before}
}
module.exports={LANG,headers,cookies,origin,keys,legacyError,installPermissions,legacyController};
