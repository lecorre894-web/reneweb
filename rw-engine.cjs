'use strict';
const {isIP}=require('node:net');
const Plus=require('./rw-turbo-plus.cjs');
const {performance}=require('node:perf_hooks');
const TYPES=new Set(['mainFrame','subFrame','stylesheet','script','image','font','object','xhr','ping','cspReport','media','webSocket','other']);
function publicOrigin(raw){
 try{const u=new URL(raw),h=u.hostname.toLowerCase().replace(/\.$/,'');
 if(u.protocol!=='https:'||u.username||u.password||u.port||isIP(h)||!h.includes('.')||!/[a-z]$/.test(h)||/(^|\.)(localhost|local|internal|lan|home|test|invalid)$/.test(h)||/bank|banque|credit|paypal|login|connexion|compte|account|auth|impots|ameli|caf\.fr|mutuelle|assurance|bourse|mail\.|outlook|gmail/i.test(h))return null;
 return u.origin}catch{return null}
}
function preconnectPolicy(now=Date.now){
 let recent=new Map(),windowStart=0,count=0;
 return raw=>{const origin=publicOrigin(raw),t=now();if(!origin)return null;
 if(t-windowStart>=60000){windowStart=t;count=0}
 for(const [k,v] of recent)if(t-v>=120000)recent.delete(k);
 if(count>=4||recent.has(origin))return null;
 recent.set(origin,t);count++;return {url:origin,numSockets:1}}
}
function monitor(now=()=>performance.now()){
 const pending=new Map(),stats=Object.create(null),limit=2048;let evicted=0;
 function begin(d){if(!Number.isInteger(d.id))return;const t=now();
 if(pending.size>=limit){pending.delete(pending.keys().next().value);evicted++}
 pending.set(d.id,{t,type:TYPES.has(d.resourceType)?d.resourceType:'other'})}
 function end(d,failed=false){const p=pending.get(d.id);if(!p)return;pending.delete(d.id);
 const x=stats[p.type]??={completed:0,errors:0,cached:0,totalMs:0};
 if(failed)x.errors++;else{x.completed++;if(d.fromCache)x.cached++;x.totalMs+=Math.max(0,now()-p.t)}}
 function snapshot(){return {pending:pending.size,evicted,types:Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,{completed:v.completed,errors:v.errors,cached:v.cached,meanMs:v.completed?Math.round(v.totalMs/v.completed):null}]))}}
 return {begin,end,snapshot,reset(){pending.clear();for(const k of Object.keys(stats))delete stats[k];evicted=0}}
}
function role(url){try{const u=new URL(url);if(u.protocol==='file:'&&/\/webtv\.html$/.test(u.pathname))return 'TV/radio';if(u.protocol==='https:'&&/(^|\.)youtube\.com$/.test(u.hostname))return 'YouTube';if(u.protocol==='file:'&&/\/(connect|biper)[^/]*\.html$/.test(u.pathname))return 'Connect/Biper';return 'Web'}catch{return 'Web'}}
function rasterThreads(n){return Number.isSafeInteger(n)&&n>=1&&n<=8192?n:null}
function install({app,ipcMain,session,webContents,host,privateMode,scheduler}){
 const normal=monitor(),tv=monitor(),allow=preconnectPolicy(),installed=new WeakSet();let crashes=0;
 const trusted=e=>{try{const w=host();return !!w&&!w.isDestroyed()&&e.sender===w.webContents&&e.senderFrame===w.webContents.mainFrame}catch{return false}};
 const observe=(ses,m,ownBefore=false)=>{if(installed.has(ses))return;installed.add(ses);
 const filter={urls:['http://*/*','https://*/*']};
 if(ownBefore)ses.webRequest.onBeforeRequest(filter,(d,cb)=>{try{if(!privateMode())m.begin(d)}finally{cb({})}});
 ses.webRequest.onCompleted(filter,d=>{if(privateMode())m.reset();else m.end(d)});
 ses.webRequest.onErrorOccurred(filter,d=>{if(privateMode())m.reset();else m.end(d,true)})};
 app.whenReady().then(()=>{observe(session.defaultSession,normal);observe(session.fromPartition('persist:webtv'),tv,true)});
 app.on('render-process-gone',()=>{if(!privateMode())crashes++});
 ipcMain.on('rw-preco',(e,u)=>{if(!trusted(e)||privateMode()||typeof u!=='string'||u.length>2048)return;if(scheduler&&!scheduler.allowSpeculation())return;if(!Plus.allowNetwork(normal.snapshot()))return;const p=allow(u);if(p)try{session.defaultSession.preconnect(p)}catch{}});
 ipcMain.handle('rw-engine-snapshot',e=>{if(!trusted(e)||privateMode())return null;
 const roles={};for(const wc of webContents.getAllWebContents()){try{if(wc.getType()!=='webview'||wc.session!==session.defaultSession&&wc.session!==session.fromPartition('persist:webtv'))continue;const k=role(wc.getURL());roles[k]=(roles[k]||0)+1}catch{}}
 const processMetrics=app.getAppMetrics().map(m=>({type:m.type,cpu:m.cpu?.percentCPUUsage??null,memoryKiB:m.memory?.workingSetSize??null}));
 return {network:normal.snapshot(),tv:tv.snapshot(),roles,processMetrics,crashes,scheduler:scheduler?.snapshot()??null,gpu:app.getGPUFeatureStatus()}});
 return {networkSnapshot:()=>({normal:normal.snapshot(),tv:tv.snapshot()}),begin(ses,d){if(privateMode()){normal.reset();tv.reset();return}if(ses===session.defaultSession&&/^https?:\/\//.test(d.url))normal.begin(d)}}
}
module.exports={publicOrigin,preconnectPolicy,monitor,role,rasterThreads,install};
