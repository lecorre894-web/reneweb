/* René Web experimental media policy; uses native hls.js ABR, not a custom decoder. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RWMediaPolicy=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
function config(overrides={},deviceMemory=globalThis.navigator?.deviceMemory){const backBufferLength=Number.isFinite(deviceMemory)&&deviceMemory>0&&deviceMemory<=2?30:90;return {backBufferLength,enableWorker:true,...overrides}}
function enableAuto(h){if(!h||!h.config)return false;h.autoLevelCapping=-1;return true}
return {config,enableAuto};
});
