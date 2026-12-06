/* René Gamer — original CHIP-8 game, MIT. */
(function(root){
'use strict';
function assemble(build){const out=[],labels={},fix=[];const op=x=>out.push(x>>8&255,x&255),label=n=>{labels[n]=512+out.length},addr=(prefix,n)=>{fix.push([out.length,prefix,n]);op(prefix)},bytes=a=>out.push(...a);build({op,label,addr,bytes});for(const [i,p,n] of fix){if(!Object.hasOwn(labels,n))throw Error('Missing label');const v=p|labels[n];out[i]=v>>8;out[i+1]=v&255}return Uint8Array.from(out)}
const stars=assemble(({op:o,label:l,addr:a,bytes:b})=>{
 // player V0,V1; star V2,V3; score V4; scratch V5,V6,V7,V8,V9.
 o(0x601c);o(0x6110);o(0x6400);o(0x673f);o(0x681f);
 l('newstar');o(0xc21f);o(0x7220);o(0xc30f);o(0x730a);
 l('frame');
 for(const [key,move] of [[2,0x71ff],[8,0x7101],[4,0x70ff],[6,0x7001]]){o(0x6500|key);o(0xe5a1);o(move)}
 o(0x8072);o(0x8182);o(0x00e0);a(0xa000,'star');o(0xd235);a(0xa000,'player');o(0xd015);
 o(0x3f01);a(0x1000,'score');o(0x7401);o(0x660f);o(0x8462);o(0x6504);o(0xf518);a(0x1000,'newstar');
 l('score');o(0x6900);o(0x6600);o(0xf429);o(0xd965);o(0x6503);o(0xf515);
 l('wait');o(0xf507);o(0x3500);a(0x1000,'wait');a(0x1000,'frame');
 l('star');b([0x20,0xa8,0x70,0xa8,0x20]);l('player');b([0x70,0xf8,0xa8,0xf8,0x70]);
});
// Score uses a hexadecimal digit modulo 16.
const gameList=[{id:'stars',name:'René — Chasse aux étoiles',description:'Attrape les étoiles avec le vaisseau. Score hexadécimal, son à la collision.',bytes:stars,license:'MIT'}];
const api={games:gameList};if(typeof module==='object'&&module.exports)module.exports=api;else root.RGGames=api
})(globalThis);
