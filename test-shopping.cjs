const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {links,markets}=require('./rw-shopping.js');
const q='SSD 2 To & NVMe';
assert.equal(Object.keys(markets).length,10);
for(const c of Object.keys(markets)){const out=links(q,c);assert.ok(out.length>=2);for(const x of out){const u=new URL(x.url);assert.equal(u.protocol,'https:');assert.ok(!u.username&&!u.password);assert.ok(!u.searchParams.has('tag'));assert.ok(!u.searchParams.has('affiliate'));assert.ok(decodeURIComponent(u.href.replace(/\+/g,' ')).includes(q))}}
assert.equal(links(q,'FR','compare').length,1);assert.equal(links(q,'FR','compare')[0].name,'idealo');
assert.ok(links(q,'ZZ').every(x=>x.country==='WORLD'));
assert.equal(links('', 'FR').length,0);assert.equal(links('x'.repeat(151),'FR').length,0);assert.equal(links(q,'FR','bad').length,0);
const hostile='"><script>alert(1)</script>&tag=bad';
for(const x of links(hostile,'FR')){const u=new URL(x.url);assert.ok(!u.searchParams.has('tag'));assert.ok(!u.href.includes('<script>'))}
const html=fs.readFileSync('index.html','utf8');assert.equal((html.match(/button.id='bShopping'/g)||[]).length,1);
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);
console.log('PASS: shopping URL encoding, market filters, no affiliate parameters, injection control and toolbar syntax; merchant pages not fetched');

const world=require('./rw-wordbook-world.js'),sandbox={window:{}};
vm.runInNewContext(fs.readFileSync('rw-world-manifest.js','utf8'),sandbox);
const manifest=sandbox.window.RW_WORLD_MANIFEST;
assert.equal(manifest.counts.tv,29761);assert.equal(manifest.counts.radio,70226);
assert.equal(manifest.countries.length-1,243);
assert.equal(world.pathFor('radio','francophone',manifest),'francophone-radio.json');
assert.throws(()=>world.pathFor('radio','../',manifest));
assert.equal(world.filter([{name:'Télévision France',languages:['fra']}],'television france').length,1);
assert.equal(world.safe('javascript:alert(1)'),'');
console.log('PASS: WordBook worldwide manifest, query filtering and path safety');
