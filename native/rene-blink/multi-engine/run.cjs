'use strict';
const fs=require('node:fs'),path=require('node:path'),pw=require('playwright');
const {inspect,choose}=require('./broker.cjs');
const html='<!doctype html><meta charset="utf-8"><style>#grid{width:200px;display:grid;grid-template-columns:repeat(2,1fr);color:rgb(17,34,51)} .item{box-sizing:border-box}</style><main><div id="grid"><span class="item">A</span><span class="item">B</span></div></main>';
function check(){
 const grid=document.querySelector('#grid'),first=grid.firstElementChild;
 return {color:getComputedStyle(first).color,columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,width:first.getBoundingClientRect().width,domCount:document.querySelectorAll('main,main *').length,ua:navigator.userAgent,features:{grid:CSS.supports('display','grid'),containerQueries:CSS.supports('container-type','inline-size'),webgl:!!window.WebGLRenderingContext,webRTC:!!window.RTCPeerConnection}};
}
(async()=>{
 const ids=process.argv.slice(2);
 if(!ids.length)ids.push('chromium','firefox','safari','edge');
 const reports=[];
 for(const id of ids){
  const selected=choose({mode:'lab',requested:id});
  const result=await inspect(pw,selected,{operaPath:process.env.RW_OPERA_EXE,html,check});
  reports.push(result);console.log('PASS',id,result.family,result.version);
 }
 const file=path.resolve(process.env.RW_MULTI_REPORT||'multi-engine-results.json');
 fs.writeFileSync(file,JSON.stringify({scope:'isolated local conformance fixture',reports},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
