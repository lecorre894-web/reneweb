/* René Reserve 12 — no transcoding, no forced quality or playback speed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RWReserveMath=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const finite=x=>Number.isFinite(x)&&x>=0;
function ahead(ranges,t){if(!finite(t)||!ranges)return 0;for(let i=0;i<ranges.length;i++){const a=ranges.start(i),b=ranges.end(i);if(t>=a&&t<=b)return Math.max(0,b-t)}return 0}
function budget(bytesPerSec,bitsPerSec){if(!finite(bytesPerSec)||!finite(bitsPerSec)||bitsPerSec===0)return null;return bytesPerSec*8/bitsPerSec}
function plan({buffer=0,ratio=null,remaining=null,goal=30}={}){buffer=finite(buffer)?buffer:0;goal=finite(goal)?Math.min(120,goal):30;const r=finite(ratio)?ratio:null;const left=finite(remaining)?remaining:Infinity;
 // Reserve sufficient even if no additional data arrives; estimated run is not a guarantee.
 const safe=Math.min(buffer,left),target=Math.min(goal,left);
 const estimate=r===null?null:Math.min(left,r>=1?Infinity:buffer/(1-r));
 return {safe,target,estimate,ready:target>0&&safe+0.05>=target,wait:r!==null&&r>0?Math.max(0,target-buffer)/r:null};
}
class WindowRate{
 constructor(windowMs=30000){this.windowMs=windowMs;this.samples=[]}
 reset(){this.samples=[]}
 sample(now,end){if(!finite(now)||!finite(end))return null;const p=this.samples.at(-1);if(p&&(now<=p[0]||end<p[1]-0.05)){this.reset()}this.samples.push([now,end]);while(this.samples.length>1&&now-this.samples[1][0]>=this.windowMs)this.samples.shift();const f=this.samples[0],dt=(now-f[0])/1000;if(dt<12)return null;return Math.max(0,(end-f[1])/dt)}
}
function tuneHls(c){const old={};const put=(key,value)=>{if(!(key in c))return;old[key]=c[key];c[key]=value};
 if(finite(c.maxBufferLength))put('maxBufferLength',Math.max(c.maxBufferLength,90));
 if(finite(c.maxMaxBufferLength))put('maxMaxBufferLength',Math.max(c.maxMaxBufferLength,120));
 const policy=c.fragLoadPolicy;if(policy?.default&&finite(policy.default.maxLoadTimeMs))put('fragLoadPolicy',{...policy,default:{...policy.default,maxLoadTimeMs:Math.max(policy.default.maxLoadTimeMs,180000)}});
 else if(finite(c.fragLoadingTimeOut))put('fragLoadingTimeOut',Math.max(c.fragLoadingTimeOut,180000));
 return ()=>{for(const k of Object.keys(old))c[k]=old[k]};
}
return {ahead,budget,plan,WindowRate,tuneHls};
});
