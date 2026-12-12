(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RWLivePlus=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
function delay(attempt){return Math.min(120000,1000*2**Math.min(7,Math.max(0,attempt)))}
function ahead(v){if(!v)return 0;for(let i=0;i<v.buffered.length;i++)if(v.currentTime>=v.buffered.start(i)&&v.currentTime<=v.buffered.end(i))return Math.max(0,v.buffered.end(i)-v.currentTime);return 0}
function warmAllowed({buffer=0,bandwidth=0,bitrate=0,visible=false,enabled=false,saveData=false}={}){return enabled&&visible&&!saveData&&buffer>=15&&bitrate>0&&bandwidth>=Math.max(3000000,bitrate*3)}
function recovery({active,paused,error,ended,stalledMs,graceMs}){return !!(active&&graceMs>=20000&&(error||ended||(!paused&&stalledMs>=25000)))}
function gainValue(x){return [1,2,4].includes(x)?x:1}
function createGain(){
 let ctx;const nodes=new WeakMap();
 return {async set(v,g){
  g=gainValue(g);if(!v)return false;
  let n=nodes.get(v);
  if(!n&&g===1)return true;
  if(!n){
   if(v.crossOrigin!=='anonymous'&&!(v.currentSrc||'').startsWith('blob:'))return false;
   if(v.readyState<2)return false;
   ctx??=new AudioContext();await ctx.resume();
   const source=ctx.createMediaElementSource(v),gain=ctx.createGain(),lim=ctx.createDynamicsCompressor();
   lim.threshold.value=-12;lim.knee.value=6;lim.ratio.value=20;lim.attack.value=.003;lim.release.value=.15;
   source.connect(gain);gain.connect(lim);lim.connect(ctx.destination);n={source,gain,lim};nodes.set(v,n);
  }
  await ctx.resume();n.gain.gain.setTargetAtTime(g,ctx.currentTime,.08);return true;
 },dispose(v){const n=v&&nodes.get(v);if(n){n.source.disconnect();n.gain.disconnect();n.lim.disconnect();nodes.delete(v)}}}
}
return {delay,ahead,warmAllowed,recovery,gainValue,createGain};
});
