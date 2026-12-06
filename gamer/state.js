/* Validated portable CHIP-8 snapshots, versioned and bounded. MIT. */
(function(root){
'use strict';
const fields={mem:4096,v:16,pixels:2048};
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
function save(c){return {version:1,profile:'rw-classic',mem:Array.from(c.mem),v:Array.from(c.v),pixels:Array.from(c.pixels),stack:c.stack.slice(),pc:c.pc,i:c.i,delay:c.delay,sound:c.sound,wait:c.wait}}
function restore(s,Chip8){
 if(!s||s.version!==1||s.profile!=='rw-classic'||!Object.entries(fields).every(([k,n])=>Array.isArray(s[k])&&s[k].length===n&&s[k].every(v=>int(v,0,k==='pixels'?1:255)))||!Array.isArray(s.stack)||s.stack.length>16||!s.stack.every(x=>int(x,0,4094))||!int(s.pc,0,4094)||!int(s.i,0,4095)||!int(s.delay,0,255)||!int(s.sound,0,255)||!int(s.wait,-1,15))throw Error('Sauvegarde CHIP-8 invalide');
 const c=new Chip8();for(const k of Object.keys(fields))c[k].set(s[k]);for(const k of ['pc','i','delay','sound','wait'])c[k]=s[k];c.stack=s.stack.slice();c.keys.fill(0);c.dirty=true;return c;
}
function pad(p){const a=new Set();if(!p||p.connected===false)return a;const b=i=>!!p.buttons?.[i]?.pressed;const x=p.axes?.[0]||0,y=p.axes?.[1]||0; if(b(12)||y<-.5)a.add(2);if(b(13)||y>.5)a.add(8);if(b(14)||x<-.5)a.add(4);if(b(15)||x>.5)a.add(6);if(b(0))a.add(5);if(b(1))a.add(0);if(b(2))a.add(7);if(b(3))a.add(9);return a}
const api={save,restore,pad};if(typeof module==='object'&&module.exports)module.exports=api;else root.RGState=api
})(globalThis);
