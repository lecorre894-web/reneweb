const assert=require('node:assert/strict');
const {Chip8,demo}=require('./chip8.js'),pet=require('./pet.js');
const {performance}=require('node:perf_hooks'),{createHash}=require('node:crypto');
let cases=0;const eq=(a,b)=>{assert.equal(a,b);cases++};
function op(o,x=0,y=0){const c=new Chip8(Uint8Array.from([o>>8,o&255]));c.v[0]=x;c.v[1]=y;c.step();return c}
for(let x=0;x<256;x++)for(let y=0;y<256;y++){
 let c=op(0x8014,x,y);eq(c.v[0],(x+y)&255);eq(c.v[15],+(x+y>255));
 c=op(0x8015,x,y);eq(c.v[0],(x-y)&255);eq(c.v[15],+(x>=y));
 c=op(0x8017,x,y);eq(c.v[0],(y-x)&255);eq(c.v[15],+(y>=x));
}
for(let y=0;y<256;y++){let c=op(0x8016,0,y);eq(c.v[0],y>>1);eq(c.v[15],y&1);c=op(0x801e,0,y);eq(c.v[0],(y<<1)&255);eq(c.v[15],y>>7)}
for(let x=0;x<256;x++){let c=new Chip8(Uint8Array.from([0xf0,0x33]));c.i=0x300;c.v[0]=x;c.step();eq(c.mem[768]*100+c.mem[769]*10+c.mem[770],x)}
for(const [o,x,y,pc] of [[0x3012,18,0,516],[0x3012,19,0,514],[0x4012,19,0,516],[0x5010,9,9,516],[0x9010,9,8,516],[0x9010,9,9,514]])eq(op(o,x,y).pc,pc);
for(const [opcode,pressed,pc] of [[0xe09e,true,516],[0xe09e,false,514],[0xe0a1,true,514],[0xe0a1,false,516]]){const c=new Chip8(Uint8Array.from([opcode>>8,opcode&255]));c.v[0]=4;c.key(4,pressed);c.step();eq(c.pc,pc)}
let c=new Chip8(Uint8Array.from([0xf1,0x55,0xf1,0x65]));c.i=0x300;c.v[0]=23;c.v[1]=42;c.step();eq(c.i,770);c.i=768;c.v.fill(0);c.step();eq(c.v[0],23);eq(c.v[1],42);
c=new Chip8(Uint8Array.from([0xd0,0x11]));c.i=768;c.mem[768]=255;c.v[0]=63;c.v[1]=31;c.step();eq(c.pixels.reduce((a,b)=>a+b),1);eq(c.pixels[2047],1);
c=new Chip8(Uint8Array.from([0x22,0x00]));for(let i=0;i<16;i++)c.step();assert.throws(()=>c.step(),/Pile pleine/);cases++;
c=new Chip8(Uint8Array.from([0x00,0xee]));assert.throws(()=>c.step(),/Pile vide/);cases++;
c=new Chip8(Uint8Array.from([0xf0,0x33]));c.i=4095;assert.throws(()=>c.step(),/hors mémoire/);cases++;
c=new Chip8(Uint8Array.from([0x12,0x00]));const n=1000000,t=performance.now();for(let i=0;i<n;i++)c.step();const ms=performance.now()-t;eq(c.pc,512);
const game=new Chip8(demo);for(let t=0;t<36000;t++){game.key(6,t%120<60);game.key(4,t%120>=60);for(let i=0;i<10;i++)game.step();game.tick()}assert.ok(game.pixels.some(Boolean));cases++;
let p=pet.fresh(0);for(let h=1;h<=168;h++){p=pet.evolve(p,h*3600000);assert.ok(pet.valid(p));cases++}eq(p.food,0);eq(p.energy,0);p=pet.act(p,'feed',p.at);eq(p.food,20);p=pet.act(p,'rest',p.at);eq(p.energy,25);assert.ok(pet.valid(JSON.parse(JSON.stringify(p))));cases++;
console.log('RW_GAMER_DEEP '+JSON.stringify({assertions:cases,loopInstructions:n,loopMs:ms,loopInstructionsPerSecond:n*1000/ms,simulatedDemoSeconds:600,demoHash:createHash('sha256').update(game.pixels).digest('hex'),petSimulatedHours:168,scope:'headless JS core, not console compatibility or real-time video benchmark'}));

const state=require('./state.js'),{games}=require('./games.js');const star=new Chip8(games[0].bytes);
for(let i=0;i<100;i++)star.step();
assert.ok(star.pixels.some(Boolean));const snap=JSON.parse(JSON.stringify(state.save(star)));const resumed=state.restore(snap,Chip8);assert.deepEqual(state.save(resumed),snap);assert.throws(()=>state.restore({...snap,pc:-1},Chip8));assert.throws(()=>state.restore({...snap,pixels:[2]},Chip8));assert.throws(()=>state.restore({...snap,stack:Array(17).fill(512)},Chip8));
assert.deepEqual([...state.pad({axes:[.8,-.9],buttons:[]})].sort(),[2,6]);assert.deepEqual([...state.pad({connected:false,axes:[.8,-.9]})],[]);
for(let frame=0;frame<100;frame++){for(let i=0;i<10;i++)star.step();star.tick()}
assert.ok(star.pixels.some(Boolean));console.log('RG_STATE_GAME_PASS '+JSON.stringify({saveRoundtrip:true,invalidStatesRejected:3,gamepadMapping:true,starsGame:true}));

const neo=require('./neo-launch.cjs');assert.deepEqual(neo.args('/tmp/game.zip','/tmp/gngeo_data.zip').slice(-2),['/tmp/gngeo_data.zip','game']);assert.throws(()=>neo.args('/tmp/-bad.zip','/tmp/gngeo_data.zip'));assert.throws(()=>neo.args('/tmp/game.zip','/tmp/other.zip'));console.log('RG_NEO_ARGS_PASS');
