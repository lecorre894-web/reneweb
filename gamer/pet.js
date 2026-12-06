/* René Mini — original virtual pet, no imported assets. MIT. */
(function(root){
'use strict';
const clamp=x=>Math.max(0,Math.min(100,x));
function fresh(now=Date.now()){return {version:1,born:now,at:now,food:80,joy:80,energy:80,clean:80,name:'Pico'}}
function valid(s){return s&&s.version===1&&Number.isFinite(s.born)&&Number.isFinite(s.at)&&s.born<=s.at&&['food','joy','energy','clean'].every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=100)&&typeof s.name==='string'&&s.name.length<=24}
function evolve(s,now=Date.now()){if(!valid(s))s=fresh(now);const at=Math.max(s.at,now),h=Math.min(168,(at-s.at)/3600000);return {...s,at,food:clamp(s.food-h*5),joy:clamp(s.joy-h*3),energy:clamp(s.energy-h*2),clean:clamp(s.clean-h*2)}}
function act(s,a,now=Date.now()){s=evolve(s,now);if(a==='feed'){s.food=clamp(s.food+20);s.clean=clamp(s.clean-4)}else if(a==='play'){s.joy=clamp(s.joy+20);s.energy=clamp(s.energy-8);s.food=clamp(s.food-5)}else if(a==='rest')s.energy=clamp(s.energy+25);else if(a==='wash')s.clean=clamp(s.clean+25);else throw Error('Action inconnue');return s}
const api={fresh,valid,evolve,act};if(typeof module==='object'&&module.exports)module.exports=api;else root.RGPet=api;
})(globalThis);
