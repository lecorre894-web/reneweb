'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),{EventEmitter}=require('node:events');
const N=require('./rw-repair-network.cjs'),O=require('./rw-repair-observer.cjs'),M=require('./rw-multi-engine.cjs');
function switches(){const s=new Set(['enable-quic']);return {s,hasSwitch:k=>s.has(k),appendSwitch:k=>s.add(k),removeSwitch:k=>s.delete(k)}}
test('standard is identical; compatibility disables only QUIC; http1 opt-in',()=>{
 for(const [m,want] of [['standard',['enable-quic']],['invalid',['enable-quic']],['compatibility',['disable-quic']],['http1',['disable-quic','disable-http2']]]){const c=switches();N.apply(c,m);a.deepEqual([...c.s],want)}
});
test('Google opens fixed HTTPS address; never forwards the active page',async()=>{
 let actual;const env={ProgramFiles:'C:\\Program Files'};
 const fake=(exe,args,opts)=>{actual={exe,args,opts};const c=new EventEmitter();c.unref=()=>{};queueMicrotask(()=>c.emit('spawn'));return c};
 const r=await M.launch('google','file:///private',{env,exists:p=>p.endsWith('chrome.exe'),spawnFn:fake});
 a.equal(r.ok,true);a.deepEqual(actual.args,['https://www.google.com/']);a.equal(actual.opts.shell,false);
 let fallback;
 await M.launch('google','https://example.com',{env,exists:()=>false,openExternal:async u=>{fallback=u}});
 a.equal(fallback,'https://www.google.com/');
});
test('aggregate media without recording URLs or text',()=>{
 a.deepEqual(O.aggregate([null,{paused:false,ready:2,buffer:0,frames:30,dropped:2,error:1},{paused:true,ready:1,buffer:0,frames:20,dropped:0,error:null}]),{media:2,active:1,bufferLow:1,errors:1,frames:50,dropped:2});
});
test('Google directly after Edge; privacy guard preserved',async()=>{
 const handlers={};M.install({ipcMain:{handle:(k,v)=>handlers[k]=v},getMain:()=>null,root:__dirname,isSensitive:()=>true,openExternal:()=>{throw Error('must not launch')}});
 a.deepEqual(handlers['rw-multi-status']({}),[]);a.equal((await handlers['rw-multi-open']({},'google','https://example.com')).ok,false);
 const text=require('fs').readFileSync(require('path').join(__dirname,'rw-multi-engine.cjs'),'utf8');a.ok(text.indexOf("edge:'Microsoft Edge")<text.indexOf("google:'Google"));a.ok(text.indexOf("google:'Google")<text.indexOf("opera:'Opera"));
});
