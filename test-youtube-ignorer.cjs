'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'main.js'),'utf8');
const marker='/* v9.2.4 YouTube : clic sur';
a.equal(source.split(marker).length,2);
const patch=source.slice(source.indexOf(marker));
function fixture({host='www.youtube.com',enabled=true,type='webview'}={}){
 let created,tick,now=10000,button=[100,200],reads=0,dead=false,cleared=false;
 const events=[],timers=[];
 const wc={getType:()=>type,isDestroyed:()=>dead,getURL:()=> 'https://'+host+'/watch',executeJavaScript:async()=>{reads++;return button},sendInputEvent:e=>events.push(e.type)};
 vm.runInNewContext(patch,{
   require:()=>({readFileSync:()=>JSON.stringify({on:enabled})}),path,
   app:{getPath:()=>'.',on:(_,cb)=>{created=cb}},hote:u=>new URL(u).hostname,
   setInterval:cb=>{tick=cb;return 1},clearInterval:()=>{cleared=true},
   setTimeout:(cb,ms)=>{timers.push({cb,ms})},Date:{now:()=>now},
   Math:Object.assign(Object.create(Math),{random:()=>0.5})
 });
 if(created)created({},wc);
 return {tick:()=>tick?.(),advance:n=>now+=n,events,timers,button:v=>button=v,reads:()=>reads,active:()=>!!tick,destroy:()=>{dead=true},cleared:()=>cleared};
}
test('visible skip: waits 5.5 seconds, then mouse click, no sound mutation',async()=>{
 const f=fixture();await f.tick();f.advance(5499);await f.tick();a.equal(f.events.length,0);
 f.advance(1);await f.tick();a.deepEqual(f.events,['mouseMove']);a.equal(f.timers[0].ms,120);
 f.timers.shift().cb();f.timers.shift().cb();a.deepEqual(f.events,['mouseMove','mouseDown','mouseUp']);
});
test('non-skippable ad: no button no action',async()=>{const f=fixture();f.button(null);await f.tick();f.advance(10000);await f.tick();a.equal(f.events.length,0);});
test('only youtube hosts and webviews',async()=>{const f=fixture({host:'youtube.com.example.org'});await f.tick();a.equal(f.reads(),0);a.equal(fixture({type:'window'}).active(),false);});
test('opt out and destroyed cleanup',async()=>{a.equal(fixture({enabled:false}).active(),false);const f=fixture();f.destroy();await f.tick();a.equal(f.cleared(),true);});
test('button disappears: reset timer',async()=>{const f=fixture();await f.tick();f.advance(4000);f.button(null);await f.tick();f.button([100,200]);await f.tick();f.advance(2000);await f.tick();a.equal(f.events.length,0);});
