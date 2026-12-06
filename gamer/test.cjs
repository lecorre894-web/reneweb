const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {Chip8,demo}=require('./chip8.js'),pet=require('./pet.js'),systems=require('./systems.js');
const cpu=(...ops)=>new Chip8(Uint8Array.from(ops.flatMap(x=>[x>>8,x&255])));
let c=cpu(0x60ff,0x6102,0x8014);for(let n=0;n<3;n++)c.step();assert.equal(c.v[0],1);assert.equal(c.v[15],1);
c=cpu(0x2204,0x1202,0x00ee);c.step();assert.equal(c.pc,516);c.step();assert.equal(c.pc,514);
c=cpu(0xf00a,0x6101);c.step();c.step();assert.equal(c.pc,514);c.key(7,true);c.step();assert.equal(c.v[0],7);assert.equal(c.v[1],1);
c=cpu(0x60ff,0xa300,0xf033);for(let n=0;n<3;n++)c.step();assert.deepEqual([...c.mem.slice(768,771)],[2,5,5]);
c=cpu(0x6010,0x6105,0xa300,0xd011,0xd011);c.mem[768]=255;for(let n=0;n<4;n++)c.step();assert.equal(c.pixels.reduce((a,b)=>a+b),8);c.step();assert.equal(c.v[15],1);assert.equal(c.pixels.reduce((a,b)=>a+b),0);
c=cpu(0x6003,0xf015,0xf018);for(let n=0;n<3;n++)c.step();c.tick();assert.equal(c.delay,2);assert.equal(c.sound,2);
assert.throws(()=>cpu(0xffff).step());assert.throws(()=>new Chip8(new Uint8Array(3585)));
c=new Chip8(demo);for(let n=0;n<100;n++)c.step();const first=c.v[0];assert.ok(c.pixels.some(Boolean));c.key(6,true);for(let t=0;t<60;t++){for(let n=0;n<10;n++)c.step();c.tick()}assert.ok(c.v[0]>first);assert.ok(c.pixels.some(Boolean));
let p=pet.fresh(0);assert.equal(pet.evolve(p,3600000).food,75);assert.equal(pet.act(p,'feed',3600000).food,95);assert.equal(pet.evolve(p,0).food,80);assert.equal(pet.evolve(p,1000*3600000).food,0);assert.ok(pet.valid(JSON.parse(JSON.stringify(p))));
assert.equal(new Set(systems.map(x=>x.id)).size,systems.length);for(const id of ['nes','gb','neogeo','atari2600','psx','ps2','ps3','ps4','ps5','xbox','xbox360','xboxone','xboxseries'])assert.ok(systems.some(x=>x.id===id));assert.equal(systems.find(x=>x.id==='xbox').native,'xemu');assert.equal(systems.find(x=>x.id==='xbox360').native,'Xenia');
for(const file of ['chip8.js','pet.js','systems.js','ui.js','play.js'])new vm.Script(fs.readFileSync(__dirname+'/'+file,'utf8'));
const html=fs.readFileSync(__dirname+'/../index.html','utf8');assert.equal((html.match(/b.id='bGamer'/g)||[]).length,1);for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))if(m[1].trim())new vm.Script(m[1]);
console.log('RW_GAMER_PASS '+JSON.stringify({platforms:systems.length,chip8:true,originalRom:true,pet:true,toolbarSyntax:true,externalCoresInstalled:0,nativeEnginesInstalled:0}));

const {games}=require('./games.js');assert.equal(games.length,4);assert.equal(new Set(games.map(g=>g.id)).size,4);
for(const g of games){const cpu=new Chip8(g.bytes);let drawn=false;for(let frame=0;frame<1800;frame++){for(const k of [2,4,6,8])cpu.key(k,((frame/50|0)%4)===[2,4,6,8].indexOf(k));if(cpu.wait>=0)cpu.key(5,true);for(let n=0;n<10;n++)cpu.step();cpu.tick();drawn ||= cpu.pixels.some(Boolean)}assert.ok(drawn,g.id);assert.ok(g.bytes.length<=3584);assert.equal(g.license,'MIT')}
console.log('RG_LIBRARY_PASS: four original CHIP-8 ROMs executed');
