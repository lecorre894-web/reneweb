'use strict';
const {execFileSync}=require('node:child_process'),path=require('node:path');
function nativeMarker(tracePath){
 const exe=process.env.RW_TRACE_PYTHON||'python';
 const stdout=execFileSync(exe,[path.join(__dirname,'trace_marker.py'),tracePath],{encoding:'utf8',timeout:90000,maxBuffer:1048576,windowsHide:true});
 const result=JSON.parse(stdout.trim());
 if(!Number.isSafeInteger(result.total)||result.total<=0||!Number.isSafeInteger(result.marker)||result.marker<0||result.marker>result.total)throw Error('Invalid or empty Perfetto trace');
 return result.marker>0;
}
module.exports={nativeMarker};
