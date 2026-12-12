'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),L=require('./rw-live-plus.js'),fs=require('node:fs');
test('unlimited recovery attempts with capped delay and explicit pause protection',()=>{a.equal(L.delay(0),1000);a.equal(L.delay(10000),120000);const s={active:true,paused:false,error:false,ended:false,stalledMs:26000,graceMs:30000};a.equal(L.recovery(s),true);a.equal(L.recovery({...s,paused:true}),false);a.equal(L.recovery({...s,active:false}),false);a.equal(L.recovery({...s,graceMs:10}),false)});
test('preflight only with spare measured bandwidth',()=>{const s={buffer:20,bandwidth:9000000,bitrate:2000000,visible:true,enabled:true};a.equal(L.warmAllowed(s),true);for(const x of [{buffer:3},{bandwidth:1000},{enabled:false},{saveData:true},{visible:false}])a.equal(L.warmAllowed({...s,...x}),false)});
test('gain limited to three modes and 8K lazy allocation',()=>{a.equal(L.gainValue(4),4);a.equal(L.gainValue(100),1);const s=fs.readFileSync('webtv.html','utf8');a.match(s,/function prepare8K/);a.match(s,/FRAMEBUFFER_COMPLETE/);a.doesNotMatch(s,/generateMipmap\(gl.TEXTURE_2D\)/);a.match(s,/RWLiveAudio/);});

test('all inline WebTV script bodies parse',()=>{const vm=require('node:vm');const s=fs.readFileSync('webtv.html','utf8');for(const m of s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){if(m[1].trim())new vm.Script(m[1]);}});
