import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const work=mkdtempSync(join(tmpdir(),'rw-wb-')); const cwd=process.cwd();
try {
 process.chdir(work);mkdirSync('media');
 const stations=Array.from({length:5000},(_,i)=>({stationuuid:'id'+i,name:'Radio '+i,url_resolved:'https://radio.example/'+i, countrycode:i<2000?'FR':'US',lastcheckok:1}));
 globalThis.fetch=async u=>new Response(JSON.stringify(u.includes('countrycode=FR')?stations.slice(0,2000):stations));
 await import('./build-radios-5000.mjs?first');
 const data=JSON.parse(readFileSync('media/radios-5000.json'));
 assert.equal(data.total,5000);assert.equal(data.france,2000);
 globalThis.fetch=async()=>new Response(JSON.stringify(stations.slice(0,1100)));
 await assert.rejects(import('./build-radios-5000.mjs?second'),/Catalogue partiel/);
 assert.equal(JSON.parse(readFileSync('media/radios-5000.json')).total,5000);
 const tv=Array.from({length:501},(_,i)=>({id:'tv:TV'+i+'.fr',name:'TV '+i,country:'FR',categories:['general'],website:'https://website.example/'+i}));
 writeFileSync('media/FR-tv.json',JSON.stringify(tv));
 let m3u='#EXTM3U\n'+tv.slice(0,500).map((x,i)=>'#EXTINF:-1 tvg-id="'+x.id.slice(3)+'",'+x.name+'\nhttps://media.example/'+i+'.m3u8').join('\n');
 m3u+='\n#EXTINF:-1 tvg-id="TV500.fr",TV sans HTTPS\nhttp://media.example/no.m3u8\n#EXTINF:-1 tvg-id="unknown",Sans WordBook\nhttps://media.example/unknown.m3u8';
 globalThis.fetch=async()=>new Response(m3u);
 await import('./build-wordbook-tv.mjs?first');
 const d=JSON.parse(readFileSync('media/tv-playable.json'));
 assert.equal(d.total,500);assert(d.channels.every(t=>t.u.startsWith('https://media.example/')));
 console.log('TESTS PRODUCTEURS = PASS (5000 radios, copie partielle rejetée, TV par ID, sites web et HTTP TV écartés)');
} finally {process.chdir(cwd);rmSync(work,{recursive:true,force:true})}
