// Preview-only diagnostic. Never include in production deployments.
// No credentials, arbitrary input, personal data or production gateway access.
import {execute} from '../lib/gateway.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='GET'){res.statusCode=405;return res.end(JSON.stringify({error:'GET only'}))}
 const tests=[
  ['reneweb_wordbook_search',{q:'IANA'}],
  ['reneweb_catalog_search',{country:'FR',type:'tv',q:'Arte'}]
 ];
 const results=await Promise.all(tests.map(async([tool,args])=>{
  try{return {tool,args,success:true,result:await execute(tool,args)}}
  catch(e){return {tool,args,success:false,error:String(e.message).slice(0,200)}}
 }));
 res.statusCode=200;
 res.end(JSON.stringify({mode:'isolated_preview_fixed_public_diagnostic',sourceCommit:'06936df5538246bf90333c005fc0701c4ee3f7a4',productionCredentialUsed:false,protocol:'HTTPS diagnostic adapter calling same cloud tool implementation',results}));
}
