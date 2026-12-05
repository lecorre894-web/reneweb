import {submitContribution} from '../lib/wordbook.mjs';
function json(res,status,body){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(body))}
let active=0,windowStart=Date.now(),attempts=0;
export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return json(res,405,{error:'Use the public WordBook contribution form or MCP tool. GET never writes.'})}
 if(req.headers.origin&&req.headers.origin!=='https://reneweb-ai-bridge.vercel.app')return json(res,403,{error:'Origin not allowed'});
 if(Date.now()-windowStart>=60000){windowStart=Date.now();attempts=0}
 if(active>=3||attempts>=20){res.setHeader('Retry-After','60');return json(res,429,{status:'busy'})}
 active++;attempts++;
 try{
  const type=(req.headers['content-type']||'').split(';')[0].trim();
  if(!['application/json','application/x-www-form-urlencoded'].includes(type))return json(res,415,{error:'Unsupported body'});
  let b=req.body;
  if(b===undefined){let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>8192)return json(res,413,{error:'Body too large'});chunks.push(Buffer.from(c))}b=Buffer.concat(chunks).toString('utf8')}
  if(Buffer.isBuffer(b))b=b.toString('utf8');
  if(typeof b==='string'){if(Buffer.byteLength(b)>8192)return json(res,413,{error:'Body too large'});try{b=type==='application/json'?JSON.parse(b):Object.fromEntries(new URLSearchParams(b))}catch{return json(res,400,{error:'Invalid body'})}}
  if(!b||typeof b!=='object'||Array.isArray(b)||Buffer.byteLength(JSON.stringify(b))>8192)return json(res,400,{error:'Invalid body'});
  let result;try{result=await submitContribution(b)}catch(e){if(/^(Invalid|Use a public|Do not submit)/.test(e.message))return json(res,400,{error:e.message});return json(res,503,{error:'WordBook temporarily unavailable'})}
  return json(res,result.status==='limit_reached'?429:result.status==='pending'?201:200,result);
 }finally{active--}
}
