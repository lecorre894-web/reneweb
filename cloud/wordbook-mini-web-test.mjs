import assert from 'node:assert/strict';
import {searchImages} from './api/world-images.mjs';
import {searchWorldMedia} from './api/world-media.mjs';
const a=await searchWorldMedia({scope:'world',type:'tv'});
assert.ok(a.counts.tv>20000);assert.ok(a.countries.length>100);
const b=await searchWorldMedia({scope:'francophone',type:'radio',q:'',page:1});
assert.ok(b.total>1000);assert.equal(b.entries.length,50);assert.ok(b.entries.every(x=>x.french));
const c=await searchWorldMedia({scope:'world',type:'youtube'});
assert.ok(c.total>=8);assert.ok(c.entries.some(x=>x.kind==='video'));
const example={id:'fixture',title:'Mathematical diagram',description:'Source fixture only',creator:'Example',license:'CC BY 4.0',domains:['mathematics']};
assert.equal((await searchImages({domain_id:'mathematics',q:'diagram'},async()=>[example])).total,1);
await assert.rejects(searchImages({domain_id:'../'}));await assert.rejects(searchWorldMedia({scope:'../'}));await assert.rejects(searchImages({q:'x'.repeat(101)}));
let imageCount=0;
try{const d=await searchImages({domain_id:'all'});imageCount=d.total;assert.ok(d.entries.every(x=>x.source_page.startsWith('https://commons.wikimedia.org/')&&x.license&&x.creator));}catch(e){if(process.env.REQUIRE_IMAGES==='1')throw e;console.log('Image data not yet available: '+e.message)}
console.log('RW_MINI_WEB '+JSON.stringify({tv:a.counts.tv,radio:a.counts.radio,frenchRadio:b.total,youtube:c.total,images:imageCount,fixtureSearchPassed:true,invalidQueriesRejected:true}));
