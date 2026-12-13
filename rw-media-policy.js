/* René Web experimental media policy; uses native hls.js ABR, not a custom decoder. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RWMediaPolicy=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
function config(overrides={},deviceMemory=globalThis.navigator?.deviceMemory){const backBufferLength=Number.isFinite(deviceMemory)&&deviceMemory>0&&deviceMemory<=2?30:90;return {backBufferLength,enableWorker:true,...overrides}}
function enableAuto(h){if(!h||!h.config)return false;h.autoLevelCapping=-1;return true}
function bufferPolicy(phase,deviceMemory=globalThis.navigator?.deviceMemory){
 const low=Number.isFinite(deviceMemory)&&deviceMemory>0&&deviceMemory<=2;
 if(low)return {maxBufferLength:12,maxMaxBufferLength:24,maxBufferSize:24*1024*1024,backBufferLength:30};
 if(phase==='PROTECTION')return {maxBufferLength:18,maxMaxBufferLength:36,maxBufferSize:36*1024*1024,backBufferLength:60};
 if(phase==='PERFORMANCE')return {maxBufferLength:40,maxMaxBufferLength:90,maxBufferSize:64*1024*1024,backBufferLength:90};
 return {maxBufferLength:24,maxMaxBufferLength:60,maxBufferSize:48*1024*1024,backBufferLength:90};
}
// Advisory HLS policy: preserve manual quality; never invent bandwidth.
function adaptive(phase,deviceMemory,estimate,bitrate,auto,buffer){
 const base=bufferPolicy(phase,deviceMemory);
 if(!auto||!Number.isFinite(estimate)||estimate<=0||!Number.isFinite(bitrate)||bitrate<=0||!Number.isFinite(buffer))return base;
 if(buffer<4||estimate<bitrate*1.35){
   return {...bufferPolicy('PROTECTION',deviceMemory),abrBandWidthFactor:0.60,abrBandWidthUpFactor:0.45,startFragPrefetch:false};
 }
 return base;
}
return {config,enableAuto,bufferPolicy,adaptive};
});
