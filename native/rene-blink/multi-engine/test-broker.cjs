'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {ENGINES,resolve,choose}=require('./broker.cjs');
test('real families, no pretend fourth/fifth rendering engine',()=>{
 a.equal(ENGINES.opera.family,'Blink');a.equal(ENGINES.edge.family,'Blink');a.equal(ENGINES.firefox.family,'Gecko');a.equal(ENGINES.safari.family,'WebKit');
 a.equal(ENGINES.rene.role,'primary');a.throws(()=>resolve('rene'),/no substitution/);
 a.equal(resolve('edge').options.channel,'msedge');a.equal(resolve('firefox').provider,'firefox');a.equal(resolve('safari').provider,'webkit');
 a.equal(resolve('chromium').options.chromiumSandbox,true);a.throws(()=>resolve('opera'));a.throws(()=>resolve('__proto__'));
});
test('normal sessions always retain primary engine; no hidden fallback',()=>{
 for(const id of Object.keys(ENGINES)){
  a.equal(choose({requested:id}),'rene');a.equal(choose({mode:'lab',requested:id,privateMode:true}),'rene');a.equal(choose({mode:'lab',requested:id,authenticated:true}),'rene');a.equal(choose({mode:'lab',requested:id,media:true}),'rene');a.equal(choose({mode:'lab',requested:id}),id);
 }
});
