'use strict';
/* René Web v8.1 — RENÉ ROBOT en JavaScript : explorateur + préchargeur + essaim ×4 + recherche + réserve.
   Même base que robot2.py (SQLite + FTS5), aucun WSL, aucun Python. */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const {DatabaseSync}=require('node:sqlite');
const NOM='ReneRobot/5.0 (+robot personnel)';
const GEANTS=/(^|\.)(google|youtube|facebook|instagram|snapchat|snap|linkedin|twitter|x|tiktok|pinterest|amazon|apple|microsoft|doubleclick|youronlinechoices)\.[a-z.]+$/;
const PASPAGE=/\.(xml|jpe?g|png|gif|webp|svg|pdf|zip|gz|mp[34]|avi|mov|webm|css|js|ico|woff2?|exe|apk)$/i;
const ETR=/^(?!fr\.)(?:[a-z0-9-]+\.)(?:m\.)?(?:wikipedia|wiktionary|wikibooks|wikiquote|wikisource|wikinews|wikiversity|wikivoyage)\.org$|^(?:commons|species|meta|incubator)\.wikimedia\.org$|(^|\.)wikidata\.org$/;
/*v8.2 sites de depart pour une installation neuve*/const DEPARTS=['https://fr.wikipedia.org/wiki/Wikip%C3%A9dia:Accueil_principal','https://fr.wikinews.org/wiki/Accueil','https://fr.wikisource.org/wiki/Wikisource:Accueil','https://www.nasa.gov/','https://meteofrance.com/','https://www.service-public.fr/','https://www.futura-sciences.com/','https://www.numerama.com/'];
const DEF={pages:100,mo:20,profondeur:3,delai:1,timeout:8,max_page:3e6,par_site:15,frais:7,pre_heures:6};
let BASE=null,C=null,STOP=false;const DERNIER=new Map(),ROBOTS=new Map();
const dort=ms=>new Promise(r=>setTimeout(r,ms));
function db(dir){if(C)return C;BASE=path.join(dir,'rene_robot.db');C=new DatabaseSync(BASE);
 try{C.exec('pragma journal_mode=WAL')}catch(e){}C.exec('pragma busy_timeout=120000');
 C.exec(`create table if not exists adresses(url text primary key,etat text,date real);
 create table if not exists file(url text primary key,prof int,prio int);
 create table if not exists stockage(url text primary key,html blob,date real,taille int);
 create table if not exists pages(url text primary key,titre text,empreinte text,date real);
 create table if not exists journal(t real,url text,etat text);
 create table if not exists favoris(url text primary key,titre text,ajout real);
 create table if not exists recherches(q text,t real);
 create table if not exists vivacite(url text primary key,n int);
 create table if not exists file_ecartee(url text primary key,prof int,prio int);`);
 try{C.exec('create virtual table if not exists idx using fts5(url unindexed,titre,texte)')}catch(e){C.exec('create table if not exists idx(url,titre,texte)')}
 return C}
const q1=(s,...a)=>C.prepare(s).get(...a),qa=(s,...a)=>C.prepare(s).all(...a),qr=(s,...a)=>C.prepare(s).run(...a);
const maintenant=()=>Date.now()/1000;
const IGN=/^(utm_|fbclid|gclid|ref$|session|lang$|hl$|locale$)/i;
function norme(u,base){try{const p=base?new URL(u,base):new URL(u);if(!/^https?:$/.test(p.protocol))return null;
 const q=[...p.searchParams].filter(([k])=>!IGN.test(k)).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:(a[1]<b[1]?-1:1));
 const s=new URLSearchParams(q).toString();return p.protocol+'//'+p.host.toLowerCase()+(p.pathname||'/').replace(/\/+/g,'/')+(s?'?'+s:'')}catch(e){return null}}
const site=u=>{try{return new URL(u).host}catch(e){return ''}};
const cle=u=>{try{return u.endsWith('/')&&new URL(u).pathname!=='/'?u.slice(0,-1):u}catch(e){return u}};
function piege(u){let p='';try{p=new URL(u).pathname}catch(e){return true}return u.length>300||(p.match(/\//g)||[]).length>12||PASPAGE.test(p)||/(\/\d{4}\/\d{2}\/\d{2}\/.*){2}|(\b\w+\b)(\/\2){3}/.test(p)}
const inutile=u=>ETR.test(site(u).toLowerCase())||u.includes('action=edit')||u.includes('/w/index.php');
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
const dent=s=>s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,e)=>e[0]==='#'?(()=>{try{return String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1))}catch(x){return m}})():(ENT[e.toLowerCase()]??m));
function lit(html){const R={liens:[],titre:'',txt:[],noindex:false,nofollow:false};
 const h=html.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1\s*>/gi,' ');
 const t=h.match(/<title[^>]*>([\s\S]*?)<\/title>/i);if(t)R.titre=dent(t[1].replace(/\s+/g,' ')).trim();
 for(const m of h.matchAll(/<a\b([^>]*)>/gi)){const a=m[1],hr=a.match(/\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i),rel=(a.match(/\brel\s*=\s*["']?([^"'>]*)/i)||[])[1]||'';if(hr&&!/nofollow/i.test(rel))R.liens.push(dent(hr[2]??hr[3]??hr[4]))}
 for(const m of h.matchAll(/<meta\b([^>]*)>/gi)){const a=m[1];if(/\bname\s*=\s*["']?robots/i.test(a)){const c=((a.match(/\bcontent\s*=\s*["']([^"']*)/i)||[])[1]||'').toLowerCase();R.noindex||=c.includes('noindex');R.nofollow||=c.includes('nofollow')}}
 const b=h.replace(/<title[^>]*>[\s\S]*?<\/title>/i,' ').replace(/<[^>]+>/g,' ');R.txt=dent(b).split(/\s{2,}|\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);return R}
function empreinte(txt){const m=txt.toLowerCase().match(/[\p{L}\p{N}_]{3,}/gu)||[];const sh=new Array(64).fill(0);
 for(let i=0;i<m.length-2;i++){const x=crypto.createHash('md5').update(m[i]+' '+m[i+1]+' '+m[i+2]).digest('hex').slice(0,16);const hi=parseInt(x.slice(0,8),16),lo=parseInt(x.slice(8),16);
  for(let b=0;b<32;b++){sh[b]+=(lo>>>b&1)?1:-1;sh[b+32]+=(hi>>>b&1)?1:-1}}
 let hi=0,lo=0;for(let b=0;b<32;b++){if(sh[b]>0)lo|=(1<<b);if(sh[b+32]>0)hi|=(1<<b)}return (hi>>>0).toString(16).padStart(8,'0')+(lo>>>0).toString(16).padStart(8,'0')}
const pop=n=>{n=n-((n>>>1)&0x55555555);n=(n&0x33333333)+((n>>>2)&0x33333333);return(((n+(n>>>4))&0xF0F0F0F)*0x1010101)>>>24};
const proches=(a,b)=>pop((parseInt(a.slice(0,8),16)^parseInt(b.slice(0,8),16))>>>0)+pop((parseInt(a.slice(8),16)^parseInt(b.slice(8),16))>>>0)<=3;
const md5n=u=>parseInt(crypto.createHash('md5').update(u).digest('hex').slice(-8),16);
class ErrHTTP extends Error{constructor(c){super('HTTP '+c);this.code=c;this.name='HTTPError'}}
function robotsTxt(t){const G=[];let g=null,ua=false;for(const l0 of t.split(/\r?\n/)){const l=l0.replace(/#.*/,'').trim();const i=l.indexOf(':');if(i<0)continue;const k=l.slice(0,i).trim().toLowerCase(),v=l.slice(i+1).trim();
 if(k==='user-agent'){if(!ua){g={ua:[],r:[],d:null};G.push(g)}g.ua.push(v.toLowerCase());ua=true}else{ua=false;if(!g)continue;if(k==='disallow'||k==='allow')g.r.push([k==='allow',v]);else if(k==='crawl-delay')g.d=parseFloat(v)||null}}
 const mien=G.find(x=>x.ua.some(a=>a!=='*'&&NOM.toLowerCase().includes(a)))||G.find(x=>x.ua.includes('*'));
 return {ok(u){if(!mien)return true;let p='/';try{const x=new URL(u);p=x.pathname+x.search}catch(e){}let best=null;for(const [al,v] of mien.r){if(!v)continue;/*v8.1b jokers * et $ comme la norme RFC 9309*/const re=new RegExp('^'+v.replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\\\$$|\$$/,'$'));let pp=p;try{pp=decodeURIComponent(p)}catch(e){}if((re.test(p)||re.test(pp))&&(!best||v.length>best[1].length||(v.length===best[1].length&&al)))best=[al,v]}return !best||best[0]},d:mien?mien.d:null}}
class Robot{
 constructor(o={}){this.a={...DEF,...o};this.log=o.log||(()=>{});this.tag=o.tag||'';this.file=[];this.vus=new Set();this.parsite=new Map();this.panne=new Map();this.octets=0;this.pages=0;this.ncache=0;this.src='';this.suite=0;this.role=o.role||'';this.sh=o.sh||null;
  this.emp=qa('select empreinte from pages').map(r=>r.empreinte).filter(Boolean);this.fav=new Set(qa('select url from favoris').map(r=>r.url));this.domaines=new Set([...this.fav].map(site))}
 mien(u){return !this.sh||md5n(u)%this.sh[1]===this.sh[0]}
 budget(part=1){return this.octets<this.a.mo*1e6*part}
 push(prio,u,prof){this.file.push([prio,u,prof])}
 tire(){if(!this.file.length)return null;let k=0;for(let i=1;i<this.file.length;i++)if(this.file[i][0]<this.file[k][0])k=i;return this.file.splice(k,1)[0]}
 deja(u,j){const r=q1("select date from adresses where url=? and etat='indexé'",u);return r&&maintenant()-r.date<j*86400}
 ajoute(u,prof,prio=0,depuis=null){if(!u||inutile(u))return;
  if(this.role==='explorateur'&&!this.mien(u)){try{qr('insert or ignore into file values(?,?,?)',u,prof,prio)}catch(e){}return}
  if(piege(u)||this.vus.has(cle(u)))return;if(this.deja(u,this.fav.has(u)?1:this.a.frais))return;const h=site(u);
  if(GEANTS.test(h)&&!this.domaines.has(h))return;if(depuis&&h!==site(depuis)&&!this.domaines.has(h)&&!this.domaines.has(site(depuis)))return;/*même site permis, pas de saut de site en site*/
  if(this.fav.has(u))prio=-10;this.vus.add(cle(u));this.push(prio+prof,u,prof);qr('insert or ignore into file values(?,?,?)',u,prof,prio)}
 async get(u,maxi,depuis){maxi=maxi||this.a.max_page;const H={'User-Agent':NOM,'Accept-Encoding':'gzip, deflate'};if(depuis)H['If-Modified-Since']=new Date(depuis*1000).toUTCString();
  const r=await fetch(u,{headers:H,redirect:'follow',signal:AbortSignal.timeout(this.a.timeout*1000)});if(r.status===304)throw new ErrHTTP(304);if(r.status>=400){try{await r.body?.cancel()}catch(e){}throw new ErrHTTP(r.status)}
  const ch=[];let n=0;if(r.body){const rd=r.body.getReader();for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;ch.push(value);if(n>maxi){try{await rd.cancel()}catch(e){}this.octets+=n;throw new Error('trop gros')}}}
  this.octets+=n;return {b:Buffer.concat(ch.map(x=>Buffer.from(x))),ct:r.headers.get('content-type')||'',fin:r.url||u}}
 async autorise(u){let k='';try{const x=new URL(u);k=x.protocol+'//'+x.host}catch(e){return [false,1]}
  if(!ROBOTS.has(k)){let R={ok:()=>true,d:null};try{R=robotsTxt((await this.get(k+'/robots.txt',100000)).b.toString('utf8'))}catch(e){}ROBOTS.set(k,R)}
  const R=ROBOTS.get(k);return [R.ok(u),R.d||this.a.delai]}
 note(u,e,m=''){qr('insert into journal values(?,?,?)',maintenant(),u,e);qr('insert or replace into adresses values(?,?,?)',u,e,maintenant());
  this.log(`${this.tag}${m}[${String(this.pages).padStart(4)} p · ${(this.octets/1e6).toFixed(2).padStart(6)} Mo] ${e.padEnd(10)}${this.src==='cache'?'⚡':' '} ${u.slice(0,84)}`)}
 async visite(u,prof,explore=true,m=''){if(STOP)throw new Error('arrêt');if(this.role==='préchargeur'&&!this.mien(u))return;
  const hs=site(u);if((this.parsite.get(hs)||0)>=this.a.par_site||(this.panne.get(hs)||0)>=3)return;this.parsite.set(hs,(this.parsite.get(hs)||0)+1);this.src='';
  try{const [ok,att]=await this.autorise(u);if(!ok)return this.note(u,'interdit',m);
   const dt=Date.now()/1000-(DERNIER.get(hs)||0);if(dt<att)await dort((att-dt)*1000);DERNIER.set(hs,Date.now()/1000);
   const row=q1('select html,date from stockage where url=?',u);this.src='réseau';let b,ct,fin;
   try{({b,ct,fin}=await this.get(u,null,row?row.date:null))}catch(he){if(he.code===304&&row){b=zlib.inflateSync(Buffer.from(row.html));ct='text/html';fin=u;this.src='cache';this.ncache++}else throw he}
   if(!ct.includes('html'))return this.note(u,'ignoré',m);
   const mc=ct.match(/charset=([\w-]+)/i);let html;try{html=new TextDecoder(mc?mc[1]:'utf-8').decode(b)}catch(e){html=b.toString('utf8')}
   const L=lit(html),txt=L.txt.join(' ');this.pages++;
   if(this.src==='réseau'){if(row&&!zlib.inflateSync(Buffer.from(row.html)).equals(b))qr('insert into vivacite values(?,1) on conflict(url) do update set n=n+1',u);
    qr('insert or replace into stockage values(?,?,?,?)',u,zlib.deflateSync(b,{level:9}),maintenant(),b.length)}else qr('update stockage set date=? where url=?',maintenant(),u);
   if(L.noindex)this.note(u,'noindex',m);else{const e=empreinte(txt),connu=q1('select 1 x from pages where url=?',u);
    if(!connu&&this.emp.some(x=>proches(e,x)))this.note(u,'doublon',m);
    else{this.emp.push(e);const t=L.titre.slice(0,300);qr('insert or replace into pages values(?,?,?,?)',u,t,e,maintenant());qr('delete from idx where url=?',u);qr('insert into idx values(?,?,?)',u,t,txt.slice(0,200000));this.note(u,'indexé',m)}}
   if(explore&&!L.nofollow&&prof<this.a.profondeur)for(const l of L.liens)this.ajoute(norme(l,fin),prof+1,this.fav.has(u)?-5:0,u);
   this.panne.set(hs,0);this.suite=0}
  catch(ex){if(STOP)throw ex;this.note(u,'erreur '+(ex.name||'Error'),m);this.panne.set(hs,(this.panne.get(hs)||0)+1);if(ex.code)this.suite=0;else this.suite++;
   if(this.panne.get(hs)===3)this.log(`${this.tag}  ✂ ${hs} ne répond plus : site mis de côté pour cette session`);if(this.suite>=8)throw new Error('réseau')}}
 async precharge(part=1){const L=[],vu=new Set(),lim=maintenant()-this.a.pre_heures*3600;
  const prend=u=>{if(u&&!vu.has(u)){const r=q1('select date from stockage where url=?',u);if(!r||r.date<lim){vu.add(u);L.push(u)}}};
  for(const u of this.fav)prend(u);
  for(const u of [...this.fav]){const r=q1('select html from stockage where url=?',u);if(r){const P=lit(zlib.inflateSync(Buffer.from(r.html)).toString('utf8'));for(const l of P.liens.slice(0,40)){const n=norme(l,u);if(n&&site(n)===site(u)&&!piege(n))prend(n)}}}
  for(const {q} of qa('select q from recherches group by q order by max(t) desc limit 5')){try{for(const {url} of qa('select url from idx where idx match ? order by rank limit 8',q))prend(url)}catch(e){}}
  for(const {url} of qa('select url from vivacite order by n desc limit 20'))prend(url);
  this.log(`${this.tag}◆ PRÉCHARGEUR : ${L.length} pages à mettre en réserve`);
  try{for(const u of L){if(!this.budget(part)){this.log(this.tag+'■ budget du préchargeur atteint');break}await this.visite(u,0,false,'◆ ')}}catch(e){this.log(this.tag+'■ arrêt : '+e.message)}
  if(this.role==='préchargeur'){const R=qa('select url from stockage where date<? order by date limit 300',lim).map(r=>r.url).filter(u=>this.mien(u)&&!inutile(u));
   this.log(`${this.tag}◆ réserve : ${R.length} pages anciennes à rafraîchir`);
   try{for(const u of R){if(!this.budget(part)){this.log(this.tag+'■ budget atteint');break}await this.visite(u,0,false,'◆ ')}}catch(e){this.log(this.tag+'■ arrêt : '+e.message)}}}
 async explore(){let n=0;for(const {url,prof,prio} of qa('select url,prof,prio from file')){if(!this.mien(url))continue;
   if(piege(url)||GEANTS.test(site(url))||inutile(url)){qr('delete from file where url=?',url);continue}this.vus.add(cle(url));this.push(prio+prof,url,prof);n++}
  this.log(`${this.tag}↺ ${n} liens de la file pour moi`);if(!n&&q1('select count(*) n from file').n===0&&q1('select count(*) n from pages').n<50){for(const d of DEPARTS){const u=norme(d);if(!u)continue;this.domaines.add(site(u));if(this.mien(u)){qr('delete from adresses where url=?',u);this.ajoute(u,0)}}this.log(`${this.tag}🌱 installation neuve : départ depuis ${DEPARTS.length} sites de confiance`)}this.log(this.tag+'● EXPLORATEUR en route');
  try{for(;;){const it=this.tire();if(!it)break;if(this.pages>=this.a.pages){this.log(this.tag+'■ limite de pages atteinte');break}if(!this.budget()){this.log(`${this.tag}■ budget de données atteint (${this.a.mo} Mo)`);break}
    qr('delete from file where url=?',it[1]);await this.visite(it[1],it[2],true,'● ')}}catch(e){this.log(this.tag+'■ arrêt : '+e.message+' — tout est enregistré')}}
 fin(){if(this.ncache)this.log(`${this.tag}⚡ ${this.ncache} pages inchangées lues dans le stockage, sans retéléchargement`);this.log(`${this.tag}✔ ${this.pages} pages, ${(this.octets/1e6).toFixed(2)} Mo, ${this.file.length} liens en attente`)}}
function bilan(log){const p=q1('select count(*) n from pages').n,st=q1('select count(*) n,coalesce(sum(taille),0) t,coalesce(sum(length(html)),0) z from stockage'),f=q1('select count(*) n from file').n,v=q1('select count(*) n from vivacite').n,fa=q1('select count(*) n from favoris').n;
 log(`index : ${p} pages · réserve : ${st.n} pages, ${(st.t/1e6).toFixed(1)} Mo (${(st.z/1e6).toFixed(1)} Mo compressé) · favoris ${fa} · pages vivantes ${v} · en attente ${f}`);
 for(const r of qa('select etat,count(*) n from adresses group by etat order by 2 desc'))log(`  ${String(r.etat).padEnd(20)} ${r.n}`)}
let EN=0;
async function robot(dir,mode,mo,log){db(dir);if(EN)return log('robot déjà en route');EN++;STOP=false;
 try{if(mode==='bilan')return bilan(log);const R=new Robot({mo,log});if(mode==='pre')await R.precharge();else{await R.precharge(0.4);await R.explore()}R.fin()}catch(e){log('erreur : '+e.message)}finally{EN--;log('— robot arrêté —')}}
async function essaim(dir,mo,log){db(dir);STOP=false;const P=[{k:1,role:'explorateur',sh:[0,2]},{k:2,role:'explorateur',sh:[1,2]},{k:3,role:'préchargeur',sh:[0,2]},{k:4,role:'préchargeur',sh:[1,2]}];
 await Promise.all(P.map(async(p,i)=>{await dort(i*4000);const tag='[R'+(p.k+2)+'] ';const R=new Robot({mo,log,tag,role:p.role,sh:p.sh});
  log(`${tag}🤖 robot ${p.k+2} · place : ${p.role} · partage ${p.sh[0]+1}/${p.sh[1]}`);try{if(p.role==='préchargeur')await R.precharge();else await R.explore()}catch(e){log(tag+'erreur : '+e.message)}R.fin();log(tag+'— arrêté —')}));log('— les 4 robots ont fini —')}
function stop(){STOP=true}
function cherche(dir,q){db(dir);qr('insert into recherches values(?,?)',q,maintenant());let R;
 try{R=qa("select url,titre,snippet(idx,2,'','','…',24) e from idx where idx match ? order by rank limit 20",q)}catch(e){R=qa("select url,titre,substr(texte,1,200) e from idx where texte like ? limit 20",'%'+q+'%')}
 const F=new Set(qa('select url from favoris').map(r=>r.url));return R.sort((a,b)=>(!F.has(a.url))-(!F.has(b.url))).map(r=>({u:r.url,t:(F.has(r.url)?'★ ':'')+(r.titre||r.url),s:r.e}))}
function pont(dir,resDir,visFile,log=()=>{}){db(dir);fs.mkdirSync(resDir,{recursive:true});let n=0,v=0;
 for(const {url,date} of qa('select url,date from stockage')){v++;try{const f=path.join(resDir,crypto.createHash('sha1').update(url).digest('hex')+'.z');
   if(fs.existsSync(f)&&fs.statSync(f).mtimeMs/1000>=date)continue;const raw=zlib.inflateSync(Buffer.from(q1('select html from stockage where url=?',url).html));let t;
   try{t=new TextDecoder('utf-8',{fatal:true}).decode(raw)}catch(e){t=raw.toString('latin1')}fs.writeFileSync(f,zlib.deflateSync(Buffer.from(t,'utf8'),{level:6}));fs.utimesSync(f,date,date);n++}catch(e){}}
 let L=[];try{L=[...new Set(fs.readFileSync(visFile,'utf8').split(/\r?\n/).map(s=>s.trim()).filter(s=>s.startsWith('http')))];fs.writeFileSync(visFile,'')}catch(e){}
 for(const u of L)qr('insert or ignore into file values(?,0,-3)',u);log(`réserve : ${n} pages exportées sur ${v} · pont visites : ${L.length} pages vues envoyées aux robots`)}
function sites(dir){db(dir);return qa('select url,titre from pages')}
module.exports={robot,essaim,stop,cherche,pont,sites,db,norme,piege,lit,empreinte,proches,robotsTxt};
