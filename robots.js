'use strict';
/* René Web v8.0 — robots en JavaScript : sélecteur de flux TV + WordBook. Aucun WSL, aucun Python, aucun compte. */
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36'};
const TVSRC=['https://iptv-org.github.io/iptv/countries/fr.m3u','https://iptv-org.github.io/iptv/languages/fra.m3u','https://raw.githubusercontent.com/iptv-org/iptv/master/streams/fr.m3u','https://iptv-org.github.io/iptv/index.m3u'];
const RBH=['de1','de2','fi1','nl1','at1','all'];
const VTH=['espace','astronomie','science','nature','documentaire','musique','histoire','cuisine','technologie','voyage'];
const get=(u,ms=8000,h={})=>fetch(u,{headers:{...UA,...h},signal:AbortSignal.timeout(ms),redirect:'follow'});
async function txt(u,ms){const r=await get(u,ms);if(!r.ok)throw new Error('HTTP '+r.status);return {t:await r.text(),u:r.url||u}}
const cle=n=>n.toLowerCase().replace(/\s*\(.*?\)|\s*\[.*?\]/g,'');
function parse(t){const o=[];let i=null;for(const l of t.split(/\r?\n/)){const s=l.trim();
 if(s.startsWith('#EXTINF'))i={n:s.slice(s.lastIndexOf(',')+1).trim(),g:((s.match(/group-title="([^"]*)"/)||[])[1]||'Général').split(';')[0],logo:(s.match(/tvg-logo="([^"]*)"/)||[])[1]||'',cc:((s.match(/tvg-id="[^"]*?\.([a-z]{2})(?:@[^"]*)?"/i)||[])[1]||'').toUpperCase()};
 else if(i&&/^https?:/.test(s)){o.push({...i,u:s});i=null}}return o}
async function pool(L,n,f){const R=new Array(L.length);let k=0;await Promise.all(Array.from({length:Math.min(n,L.length)},async()=>{while(k<L.length){const i=k++;try{R[i]=await f(L[i])}catch(e){R[i]=0}}}));return R}
const lignes=t=>t.split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('#'));
async function mesure(u){const d=Date.now();try{let {t,u:b}=await txt(u,8000);if(!t.includes('#EXTM3U'))return 0;
 if(t.includes('#EXT-X-STREAM-INF')){const v=lignes(t);if(!v.length)return 0;({t,u:b}=await txt(new URL(v[0],b).href,8000))}
 return lignes(t).length?Math.max(1,Date.now()-d):0}catch(e){return 0}}
async function flux(dir,log=()=>{}){const C={},T=[];
 for(const s of TVSRC){try{const {t}=await txt(s,60000);for(const c of parse(t)){T.push(c);const k=cle(c.n);(C[k]=C[k]||[]);if(!C[k].includes(c.u))C[k].push(c.u)}}catch(e){log('liste illisible : '+s)}}
 const U=[...new Set(Object.values(C).flat().filter(u=>/\.m3u8/i.test(u)))];log(`flux : mesure de ${U.length} adresses pour ${Object.keys(C).length} chaînes…`);
 const R=await pool(U,32,mesure),D=new Map(U.map((u,i)=>[u,R[i]||0]));const O={};let viv=0;
 for(const [k,l0] of Object.entries(C)){const l=l0.filter(u=>D.has(u));if(!l.length)continue;l.sort((a,b)=>((D.get(a)===0)-(D.get(b)===0))||(D.get(a)-D.get(b)));O[k]={o:l,d:l.map(u=>D.get(u))};if(O[k].d[0]>0)viv++}
 const date=new Date().toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
 fs.writeFileSync(path.join(dir,'meilleurs-flux.js'),'window.__rwFlux='+JSON.stringify(O)+';window.__rwFluxDate='+JSON.stringify(date)+';');
 log(`flux classés : ${viv} chaînes vivantes, ${Object.keys(O).length-viv} mortes`);return {T,D}}
async function radios(log){const out=[];for(const q of ['countrycode=FR&limit=500','limit=5000']){let ok=false;
 for(const h of RBH){try{const r=await get(`https://${h}.api.radio-browser.info/json/stations/search?hidebroken=true&order=clickcount&reverse=true&${q}`,60000);if(!r.ok)throw 0;out.push(...await r.json());ok=true;break}catch(e){log('radio : miroir '+h+' indisponible')}}
 if(!ok)log('radio : échec '+q)}return out}
async function teste(u){try{const r=await get(u,10000,{Range:'bytes=0-2047'});try{await r.body?.cancel()}catch(e){}return (r.status<400||[401,403,405,416].includes(r.status))?'vivant':'mort'}catch(e){return 'mort'}}
async function wordbook(dir,appDir,nv=300,log=()=>{}){
 const F=path.join(dir,'wordbook.json');let W={};try{W=JSON.parse(fs.readFileSync(F,'utf8'))}catch(e){}
 const add=(u,t,y,c,l,p)=>{if(!u||!/^https?:/.test(u))return;const x=W[u]||(W[u]={t:String(t||u).slice(0,200),y,c:String(c||'Divers').slice(0,60),l:l||'',e:'?',v:0,p:''});if(p&&!x.p)x.p=String(p).toUpperCase().slice(0,2)};
 const {T,D}=await flux(dir,log);for(const c of T)add(c.u,c.n,'tv',c.g,c.logo,c.cc);for(const [u,d] of D)if(W[u]){W[u].e=d>0?'vivant':'mort';W[u].v=Date.now()}
 const R=await radios(log);for(const x of R)add(x.url_resolved||x.url,(x.name||'').trim(),'radio',((x.tags||'').split(',')[0]||'Radio').replace(/^./,c=>c.toUpperCase()),x.favicon,x.countrycode);log(`radios : ${R.length} lues`);
 try{for(const {url,titre} of require('./robot.js').sites(dir)){let h='Divers';try{h=new URL(url).hostname}catch(e){}add(url,titre||url,'site',h,'','')}}catch(e){}
 for(const q of VTH){try{const r=await get('https://sepiasearch.org/api/v1/search/videos?'+new URLSearchParams({search:q,count:50,languageOneOf:'fr',sort:'-match'}),25000);const j=await r.json();for(const v of j.data||[])add(v.url,v.name,'video',q[0].toUpperCase()+q.slice(1),v.thumbnailUrl,'')}catch(e){log('vidéos '+q+' : échec')}}
 const L=Object.keys(W).filter(u=>W[u].y!=='tv').sort((a,b)=>W[a].v-W[b].v).slice(0,nv);const E=await pool(L,16,teste);L.forEach((u,i)=>{W[u].e=E[i]||'mort';W[u].v=Date.now()});
 log(`vérification : ${L.length} entrées, ${E.filter(e=>e==='vivant').length} vivantes`);
 fs.writeFileSync(F,JSON.stringify(W));
 /* v9.0.3 : uniquement les apports mondiaux publics dans la vue. */
 if(!global.RW_ZS)try{require('./rw-wordbook-hub.cjs').fusionMonde(dir,W)}catch{}
 const A=Object.entries(W).map(([u,x])=>({u,t:x.t,y:x.y,c:x.c,l:x.l,e:x.e,p:x.p})).sort((a,b)=>(a.y+'|'+a.c+'|'+a.t).localeCompare(b.y+'|'+b.c+'|'+b.t));
 const page=fs.readFileSync(path.join(appDir,'wordbook-page.html'),'utf8').replace('/*__RW_INTL_INLINE__*/',()=>fs.readFileSync(path.join(appDir,'rw-international.js'),'utf8').replace(/<\/script/gi,'<\\/script')).replace('__DONNEES__',()=>JSON.stringify(A).replace(/<\//g,'<\\/')).replace('__DATE__',()=>new Date().toLocaleString('fr-FR')).replace('__TV__',()=>pathToFileURL(path.join(appDir,'webtv.html')).href);
 fs.writeFileSync(path.join(dir,'wordbook.html'),page);log(`WordBook : ${A.length} entrées`)}
module.exports={flux,wordbook,parse,cle,pool};
