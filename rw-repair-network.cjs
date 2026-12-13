'use strict';
const fs=require('node:fs'),path=require('node:path');
const modes=new Set(['standard','compatibility','http1']);
function mode(value){return modes.has(value)?value:'standard'}
function apply(commandLine,value){
 const m=mode(value);
 if(m!=='standard'){
   commandLine.appendSwitch('disable-quic');
   if(commandLine.hasSwitch('enable-quic'))commandLine.removeSwitch('enable-quic');
 }
 if(m==='http1')commandLine.appendSwitch('disable-http2');
 return m;
}
function startup(app){
 let value='standard';
 try{
  const p=path.join(app.getPath('userData'),'network-profile.json');
  if(fs.statSync(p).size<=4096)value=JSON.parse(fs.readFileSync(p,'utf8')).mode;
 }catch{}
 return apply(app.commandLine,value);
}
module.exports={mode,apply,startup};
