(function(){
'use strict';
const modes=['stars','meteor','catch','pursuit'];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function init(mode,seed=12345){if(!modes.includes(mode))throw Error('unknown mode');return {mode,seed:seed>>>0,x:160,y:210,tx:160,ty:20,score:0,over:false,step:0}}
function rand(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function spawn(s){s.tx=12+Math.floor(rand(s)*296);s.ty=12;if(s.mode==='pursuit')s.ty=12+Math.floor(rand(s)*216)}
function tick(old,keys={}){const s={...old};if(s.over)return s;s.step++;s.x=clamp(s.x+4*(!!keys.right-!!keys.left),8,312);if(s.mode==='pursuit')s.y=clamp(s.y+4*(!!keys.down-!!keys.up),8,232);
if(s.mode==='pursuit'){s.tx=clamp(s.tx+(s.step%40<20?1:-1),8,312);s.ty=clamp(s.ty+(s.step%60<30?1:-1),8,232);if(Math.abs(s.x-s.tx)<12&&Math.abs(s.y-s.ty)<12){s.score++;spawn(s)}}
else{s.ty+=2+Math.min(4,Math.floor(s.score/5));if(Math.abs(s.x-s.tx)<13&&Math.abs(s.y-s.ty)<12){if(s.mode==='meteor')s.over=true;else{s.score++;spawn(s)}}else if(s.ty>250){if(s.mode==='catch')s.over=true;else{if(s.mode==='meteor')s.score++;spawn(s)}}}return s}
function restore(raw){const s=JSON.parse(raw);if(!s||!modes.includes(s.mode)||typeof s.over!=='boolean'||!['seed','x','y','tx','ty','score','step'].every(k=>Number.isSafeInteger(s[k]))||s.seed<0||s.seed>4294967295||s.score<0||s.step<0||s.x<8||s.x>312||s.y<8||s.y>232||s.tx<8||s.tx>312||s.ty<8||s.ty>256)throw Error('invalid state');return s}
const api={modes,init,tick,restore};if(typeof module!=='undefined')module.exports=api;else globalThis.ReneNative=api;

})();
