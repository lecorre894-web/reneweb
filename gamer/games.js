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

function falling(mode){return assemble(({op:o,label:l,addr:a,bytes:b})=>{
 // V0 player X, V1 player Y, V2 falling X, V3 falling Y, V4 score.
 o(0x601c);o(0x611b);o(0x6400);o(0x673f);o(0x660f);
 l('spawn');o(0xc23f);o(0x6200|0);o(0xc21f);o(0xc51f);o(0x8254);o(0x6300);
 l('frame');
 for(const [key,move] of [[4,0x70ff],[6,0x7001]]){o(0x6500|key);o(0xe5a1);o(move)}
 o(0x8072);o(0x00e0);a(0xa000,'fall');o(0xd233);a(0xa000,'ship');o(0xd015);
 o(0x3f01);a(0x1000,'nocollision');
 if(mode==='catch'){o(0x7401);o(0x8462);o(0x6503);o(0xf518);a(0x1000,'spawn')}
 else{a(0x1000,'lost')}
 l('nocollision');o(0x7301);o(0x3320);a(0x1000,'score');
 if(mode==='dodge'){o(0x7401);o(0x8462);a(0x1000,'spawn')}else{a(0x1000,'lost')}
 l('score');o(0x6900);o(0x6800);o(0xf429);o(0xd895);o(0x6504);o(0xf515);
 l('wait');o(0xf507);o(0x3500);a(0x1000,'wait');a(0x1000,'frame');
 l('lost');o(0x650c);o(0xf518);o(0x00e0);o(0x6800);o(0x6900);o(0xf429);o(0xd895);
 o(0x681b);o(0x690c);a(0xa000,'cross');o(0xd895);
 // Press any key to restart.
 o(0xf50a);o(0x6400);a(0x1000,'spawn');
 l('fall');b(mode==='catch'?[0x40,0xe0,0x40]:[0xe0,0xa0,0xe0]);
 l('ship');b([0x70,0xf8,0xf8,0xf8,0x88]);l('cross');b([0x88,0x50,0x20,0x50,0x88]);
})}
function pursuit(){return assemble(({op:o,label:l,addr:a,bytes:b})=>{
 // V0/V1 player, V2/V3 target, V4 score, V6/7 masks.
 o(0x6004);o(0x6110);o(0x6400);o(0x663f);o(0x671f);o(0x680f);
 l('spawn');o(0xc21f);o(0x7220);o(0xc30f);o(0x7308);
 l('frame');for(const [key,move] of [[2,0x71ff],[8,0x7101],[4,0x70ff],[6,0x7001]]){o(0x6500|key);o(0xe5a1);o(move)}
 o(0x8062);o(0x8172);
 // Target moves horizontally toward left and wraps into right half.
 o(0x72ff);o(0x3220);a(0x1000,'draw');o(0x623b);o(0xc30f);o(0x7308);
 l('draw');o(0x00e0);a(0xa000,'target');o(0xd233);a(0xa000,'player');o(0xd013);
 o(0x3f01);a(0x1000,'score');o(0x7401);o(0x8482);o(0x6504);o(0xf518);a(0x1000,'spawn');
 l('score');o(0x6900);o(0x6a00);o(0xf429);o(0xd9a5);o(0x6503);o(0xf515);
 l('wait');o(0xf507);o(0x3500);a(0x1000,'wait');a(0x1000,'frame');
 l('target');b([0xa0,0x40,0xa0]);l('player');b([0x40,0xe0,0x40]);
})}

const gameList=[{id:'stars',name:'René — Chasse aux étoiles',description:'Attrape les étoiles avec le vaisseau. Score hexadécimal, son à la collision.',bytes:stars,license:'MIT'},{id:'meteor',name:'René — Pluie de météores',description:'Évite les météores avec les flèches gauche/droite. Un point par esquive. X : perdu, une touche pour rejouer.',bytes:falling('dodge'),license:'MIT'},{id:'catch',name:'René — Attrape-cristaux',description:'Attrape chaque cristal avec le vaisseau. Une erreur termine la partie. Une touche pour rejouer.',bytes:falling('catch'),license:'MIT'},{id:'pursuit',name:'René — Poursuite orbitale',description:'Intercepte les cibles mobiles avec les quatre flèches. Score hexadécimal.',bytes:pursuit(),license:'MIT'}];
const api={games:gameList};if(typeof module==='object'&&module.exports)module.exports=api;else root.RGGames=api
})(globalThis);
