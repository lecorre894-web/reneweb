import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {parse,control,publishable,listDomains,blocked} from './wordbook-ia.mjs';
const R=process.env.GITHUB_REPOSITORY,T=process.env.GITHUB_TOKEN,mode=process.env.MODE,D=process.env.WB_DATA;
if(!R||!T||!D)throw Error('Configuration absente');
const api=async(p,o={})=>{const r=await fetch('https://api.github.com'+p,{...o,headers:{Authorization:'Bearer '+T,Accept:'application/vnd.github+json','User-Agent':'reneweb-wordbook-ia','Content-Type':'application/json'},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('GitHub '+r.status);return r.status===204?null:r.json()};
const sources=['https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/fakenews-gambling-porn/hosts','https://raw.githubusercontent.com/Phishing-Database/Phishing.Database/master/phishing-domains-ACTIVE.txt'];
const N=new Set();for(const u of sources){const r=await fetch(u,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error('Liste indisponible');const a=listDomains(await r.text());if(a.size<10000)throw Error('Liste trop courte');for(const h of a)N.add(h)}
const top=new Set(fs.existsSync(process.env.TRANCO||'')?fs.readFileSync(process.env.TRANCO,'utf8').split(/\r?\n/).map(l=>l.split(',')[1]?.trim()).filter(Boolean):[]);
console.log('Domaines filtrés :',N.size,'Tranco :',top.size);
for(const label of ['wordbook-ia','accepte','refuse']){try{await api('/repos/'+R+'/labels',{method:'POST',body:JSON.stringify({name:label,color:label==='refuse'?'b60205':'0e8a16'})})}catch(e){if(!String(e).includes('422'))throw e}}
const dir=D+'/ia',file=dir+'/etat.json';fs.mkdirSync(dir,{recursive:true});let E={entries:{},rep:{},days:{},done:{}};if(fs.existsSync(file))E=JSON.parse(fs.readFileSync(file,'utf8'));const ctx={N,top},now=new Date().toISOString(),day=now.slice(0,10),answers=[];
for(const k of Object.keys(E.days))if(!k.startsWith(day+'|'))delete E.days[k];
const issues=await api('/repos/'+R+'/issues?state=open&labels=wordbook-ia&per_page=10&sort=created&direction=asc');
let budget=200;
for(const i of issues){if(i.pull_request)continue;const key=String(i.number);if(E.done[key]){answers.push([i.number,E.done[key]]);continue}if(budget<=0)break;
 const login=String(i.user?.id||''),rep=E.rep[login]||{ok:0,ko:0};let rows=[],reason='';try{const user=await api('/users/'+encodeURIComponent(i.user.login));if(Date.now()-Date.parse(user.created_at)<14*86400000)throw Error('Compte de moins de 14 jours');if(rep.ko>=10&&rep.ok/(rep.ok+rep.ko)<.5)throw Error('Réputation insuffisante');rows=parse(i.body);if((E.days[day+'|'+login]||0)+rows.length>200)throw Error('Quota journalier dépassé')}catch(e){reason=String(e.message).slice(0,100)}
 if(rows.length>budget&&!reason)break;budget-=rows.length;let accepted=0,lines=[];
 if(!reason){E.days[day+'|'+login]=(E.days[day+'|'+login]||0)+rows.length;for(let start=0;start<rows.length;start+=8){const batch=rows.slice(start,start+8);const results=await Promise.all(batch.map(e=>control(e,ctx)));for(let j=0;j<batch.length;j++){const e=batch[j],c=results[j],old=E.entries[e.u];if(old?.par.includes(login))continue;if(!c.ok){rep.ko++;lines.push('Refus : '+c.why);continue}rep.ok++;accepted++;const x=old||{...e,par:[],morts:0,d:now};if(old&&old.y!==e.y){lines.push('Type déjà défini');continue}x.par.push(login);x.ok=true;x.popular=!!c.popular;x.v=now;x.morts=0;E.entries[e.u]=x;lines.push(publishable(x)?'Publié':'En attente de confirmation')}}E.rep[login]=rep}
 const a={ok:accepted>0,text:reason||('Tri automatique : '+accepted+' / '+rows.length+' acceptés.\n'+lines.join('\n'))};E.done[key]=a;answers.push([i.number,a]);
}
if(mode==='schedule'){const entries=Object.values(E.entries).sort((a,b)=>String(a.v).localeCompare(String(b.v))).slice(0,400);for(let start=0;start<entries.length;start+=8){const batch=entries.slice(start,start+8),results=await Promise.all(batch.map(e=>control(e,ctx)));for(let i=0;i<batch.length;i++){const x=batch[i],r=results[i];x.v=now;if(r.ok){x.morts=0;x.ok=true;x.popular=!!r.popular}else{x.ok=false;if(++x.morts>=2)delete E.entries[x.u]}}}}
for(const x of Object.values(E.entries))if(blocked(new URL(x.u).hostname,N))x.ok=false;
const entries=Object.values(E.entries).filter(publishable).slice(0,50000).map(({u,t,y,c,l,v,par})=>({u,t,y,c,l,v,par:par.length}));
fs.writeFileSync(file,JSON.stringify(E));fs.writeFileSync(dir+'/wordbook-ia.json',JSON.stringify({version:1,genere:now,nombre:entries.length,entrees:entries}));
const git=(...args)=>execFileSync('git',args,{cwd:D,stdio:'inherit'});
git('config','user.name','René Web WordBook');git('config','user.email','reneweb@users.noreply.github.com');git('add','ia/');try{execFileSync('git',['diff','--cached','--quiet'],{cwd:D})}catch{git('commit','-m','WordBook IA : tri automatique');git('push','origin','HEAD:wordbook-media-data')}
for(const [id,a] of answers){await api('/repos/'+R+'/issues/'+id+'/comments',{method:'POST',body:JSON.stringify({body:a.text})});await api('/repos/'+R+'/issues/'+id,{method:'PATCH',body:JSON.stringify({state:'closed',labels:['wordbook-ia',a.ok?'accepte':'refuse']})})}
console.log('Entrées publiées :',entries.length);
