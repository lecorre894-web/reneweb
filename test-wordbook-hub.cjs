'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),h=require('./rw-wordbook-hub.cjs');
test('WordBook local, filtrage, recherche et catalogue public intact',async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw-wb-'));try{
 const f=path.join(dir,'wordbook.json'),p=JSON.stringify({'https://example.org/tv':{t:'France Info',y:'tv',c:'Actualité',e:'vivant'}});fs.writeFileSync(f,p);
 h.collecte(dir,{histo:[{u:'https://example.org/prive?secret=abc',t:'Historique privé'}],favs:[{u:'https://www.nasa.gov/',t:'NASA'}]});
 a.equal(h.cherche(dir,'nasa')[0].t,'NASA');a.match(h.cherche(dir,'France Info')[0].u,/webtv\.html\?q=/);a.equal(h.cherche(dir,'historique privé').length,1);
 const r=await h.importeIA(dir,'[{"u":"https://www.wikipedia.org/","t":"Wikipedia"},{"u":"https://dead.example.org/","t":"Inventé"}]',async u=>!u.includes('dead'));
 a.equal(r.vivantes,1);a.equal(r.mortes,1);a.equal(h.cherche(dir,'inventé').length,0);a.equal(h.cherche(dir,'wikipedia').length,1);
 for(const u of ['http://127.0.0.1','http://0x7f000001','http://169.254.169.254','http://[::1]','https://foo.local','https://user:pass@google.com','https://google.com:444'])a.equal(h.publicURL(u),null,u);
 for(const ip of ['127.0.0.1','10.0.0.1','172.16.0.1','192.168.0.1','169.254.169.254','100.64.0.1','::1'])a.equal(h.publicV4(ip),false,ip);
 a.equal(h.publicV4('8.8.8.8'),true);a.equal(fs.readFileSync(f,'utf8'),p);h.collecte(dir,{});a.equal(h.cherche(dir,'historique privé').length,0);
 global.RW_ZS=true;a.deepEqual(h.cherche(dir,'nasa'),[]);a.equal(h.collecte(dir,{}),0);a.ok((await h.importeIA(dir,'https://www.nasa.gov/')).erreur);
 }finally{global.RW_ZS=false;fs.rmSync(dir,{recursive:true,force:true})}});

test('Boîte automatique et catalogue mondial : import, archive, cache, zone sensible',async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rw-wb-mail-'));try{
 const b=h.dossier(dir);fs.writeFileSync(path.join(b,'claude.json'),JSON.stringify([{u:'https://www.nasa.gov/',t:'NASA'}]));fs.writeFileSync(path.join(b,'invalide.txt'),'pas de lien');
 a.equal(await h.boite(dir,async()=>true),1);a.equal(fs.readdirSync(path.join(b,'importes')).length,1);a.equal(fs.readdirSync(path.join(b,'refuses')).length,1);a.equal(await h.boite(dir,async()=>true),0);a.equal(h.cherche(dir,'NASA').length,1);
 let calls=0;const payload={version:1,entrees:[{u:'https://www.example.org/jardin',t:'Jardin bio',y:'site',c:'Nature'},{u:'http://127.0.0.1/',t:'Privé',y:'site'}]};const mock=async(u,opts)=>{calls++;a.equal(u,h.MONDE);a.equal(opts.redirect,'error');return new Response(JSON.stringify(payload))};
 a.equal(await h.actualiseMonde(dir,mock),true);a.equal(h.mondial(dir).length,1);a.match(h.cherche(dir,'jardin bio')[0].s,/WordBook mondial/);a.equal(await h.actualiseMonde(dir,mock),false);a.equal(calls,1);
 const W={};h.fusionMonde(dir,W);a.ok(W['https://www.example.org/jardin']);a.equal(Object.keys(W).length,1);
 global.RW_ZS=true;a.equal(await h.boite(dir,async()=>true),0);a.equal(await h.actualiseMonde(dir,mock,true),false);a.deepEqual(h.mondial(dir),[]);a.equal(calls,1);
 }finally{global.RW_ZS=false;fs.rmSync(dir,{recursive:true,force:true})}});
