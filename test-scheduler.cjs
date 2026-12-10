'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const S=require('./rw-scheduler.cjs'),M=require('./rw-media-policy.js'),{GiB}=S;
test('bounded cache budget and conservative failure',()=>{
 for(const [free,mb] of [[0,128],[2,256],[10,512],[50,1024],[100,2047],[2000,2047]])a.equal(S.cacheMiB(free*GiB),mb);
 a.equal(S.cacheMiB(NaN),512);a.equal(S.cacheMiB(-1),512);
});
test('scheduler yields to privacy, memory and media',()=>{
 const mem={total:64*GiB,free:16*GiB};
 a.equal(S.mode(mem),'normal');a.equal(S.mode({...mem,media:true}),'media');
 a.equal(S.mode({...mem,free:GiB,media:true}),'pressure');a.equal(S.mode({...mem,privateMode:true}),'private');
 a.equal(S.mode({...mem,battery:true}),'conserve');a.equal(S.mode({}),'conserve');
 const f=S.hysteresis();a.equal(f('pressure'),'pressure');a.equal(f('normal'),'pressure');a.equal(f('normal'),'pressure');a.equal(f('normal'),'normal');
});
test('live coordinator uses session identity and does not inspect private tabs',()=>{
 const normal={},tv={},priv={};let guests=[],privacy=false;
 const app={whenReady:()=>new Promise(()=>{}),on:()=>{}};
 const c=S.create({app,webContents:{getAllWebContents:()=>guests},session:{defaultSession:normal,fromPartition:()=>tv},privateMode:()=>privacy,role:()=> 'Web',powerMonitor:{isOnBatteryPower:()=>false},mem:()=>({total:64*GiB,free:32*GiB})});
 a.equal(c.allowSpeculation(),true);
 guests=[{getType:()=> 'webview',isDestroyed:()=>false,session:priv,isCurrentlyAudible:()=>{throw Error('private read')},getURL:()=>{throw Error('private read')}}];
 a.equal(c.allowSpeculation(),false);a.equal(c.snapshot(),null);
 guests=[];a.equal(c.allowSpeculation(),false);a.equal(c.allowSpeculation(),false);a.equal(c.allowSpeculation(),true);
 privacy=true;a.equal(c.allowSpeculation(),false);c.stop();
});
test('HLS rear buffer low-RAM bounded; ABR unmodified',()=>{
 a.equal(M.config({},1).backBufferLength,30);a.equal(M.config({},8).backBufferLength,90);a.equal(M.config({},undefined).enableWorker,true);
 a.equal(M.config({backBufferLength:60},1).backBufferLength,60);
});
test('application wiring does not bypass driver blocklist or replace security paths',()=>{
 const s=fs.readFileSync('main.js','utf8'),e=fs.readFileSync('rw-engine.cjs','utf8');
 a.doesNotMatch(s,/appendSwitch\('ignore-gpu-blocklist'/);
 a.match(s,/RWScheduler\.diskBudget/);a.match(s,/scheduler:rwScheduler/);a.match(e,/scheduler\.allowSpeculation/);
 a.match(s,/RW918\.headers/);a.match(s,/disable-direct-composition-video-overlays/);
});
