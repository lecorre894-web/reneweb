// Public MCP: fixed snapshot and voluntary quarantined WordBook contributions.
import {searchImages} from './world-images.mjs';
import {searchWorldMedia} from './world-media.mjs';
import {contributionSchema,submitContribution,searchApproved,wordbookTaxonomy} from '../lib/wordbook.mjs';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {ListToolsRequestSchema,CallToolRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import snapshot from '../lib/public-snapshot.json' with {type:'json'};
const refs=Object.freeze([
 {title:'IANA — Reserved domains',url:'https://www.iana.org/domains/reserved',group:'Internet standards'},
 {title:'World Wide Web',url:'https://en.wikipedia.org/wiki/World_Wide_Web',group:'Internet knowledge'},
 {title:'World Wide Web (français)',url:'https://fr.wikipedia.org/wiki/World_Wide_Web',group:'Internet knowledge'},
 {title:'IPTV-org',url:'https://iptv-org.github.io/',group:'TV catalogue'},
 {title:'Radio Browser',url:'https://www.radio-browser.info/',group:'Radio catalogue'},
 {title:'René Web',url:'https://apps.microsoft.com/detail/9PM4MD5DL8G0',group:'Software'}
]);
const countries=Object.keys(snapshot.countries);
const schemas=[
 {name:'reneweb_public_world_images',description:'Search public image references by subject, creator and discipline, with original source and declared licenses. Not the entire Web.',inputSchema:{type:'object',properties:{domain_id:{type:'string',enum:['all',...wordbookTaxonomy.domains.map(d=>d.id)]},q:{type:'string',maxLength:100},page:{type:'integer',minimum:1,maximum:10000}},additionalProperties:false}},
 {name:'reneweb_public_world_media',description:'Browse worldwide TV/radio directories by country or francophone language group, or initial YouTube references. World scope lists countries; query filters that list. Metadata only.',inputSchema:{type:'object',properties:{scope:{type:'string',pattern:'^(world|francophone|[A-Z]{2})
 {name:'reneweb_public_wordbook_domains',description:'Discover all WordBook disciplines, open subtopics, knowledge types and review routes.',inputSchema:{type:'object',properties:{},additionalProperties:false}},
 {name:'reneweb_public_capabilities',description:'Describe anonymous read-only static catalogue and reference access. No key required.',inputSchema:{type:'object',properties:{},additionalProperties:false}},
 {name:'reneweb_public_catalog_search',description:'Search a bounded dated snapshot of public TV and radio names. Not live playback or a complete catalogue.',inputSchema:{type:'object',properties:{country:{type:'string',enum:countries},q:{type:'string',maxLength:100},type:{type:'string',enum:['tv','radio','all']}},required:['country'],additionalProperties:false}},
 {name:'reneweb_public_wordbook_search',description:'Search a small public curated reference index, not personal WordBook.',inputSchema:{type:'object',properties:{q:{type:'string',maxLength:100}},required:['q'],additionalProperties:false}}
 ,{name:'reneweb_public_wordbook_knowledge',description:'Search accepted collective WordBook knowledge across all disciplines, optionally filter by domain_id. Query returns up to 20 entries.',inputSchema:{type:'object',properties:{q:{type:'string',maxLength:100},domain_id:{type:'string',enum:wordbookTaxonomy.domains.map(d=>d.id)}},required:['q'],additionalProperties:false}}
 ,{name:'reneweb_public_wordbook_contribute',description:'Voluntarily propose one useful public fact with its public source. No private information or credentials. The proposal is stored pending review; do not call automatically without authorization from your user or host.',inputSchema:contributionSchema}
].map(x=>({...x,annotations:{readOnlyHint:x.name!=='reneweb_public_wordbook_contribute',destructiveHint:false,idempotentHint:true,openWorldHint:x.name==='reneweb_public_wordbook_contribute'}}));
const fail=m=>{throw Error(m)};
function valid(a,keys){if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!keys.includes(k)))fail('Invalid arguments')}
function query(v){if(typeof v!=='string'||v.length>100)fail('Invalid query');return v.toLowerCase()}
export function executePublic(name,args={}){
 if(name==='reneweb_public_wordbook_domains'){valid(args,[]);return wordbookTaxonomy;}
 if(name==='reneweb_public_capabilities'){
  valid(args,[]);
  return {version:'0.6.1-public',authentication:'none',publicOnly:true,wordbookContributions:'voluntary_pending_review',wordbookDomains:wordbookTaxonomy.domains.length,openSubtopics:true,wordbookKnowledge:'source_audit_two_eligible_model_families_explicit_moderation',generatedAt:snapshot.generatedAt,countries,availabilityVerified:false,electron:false,pico:false,livePlayback:false,website:'https://reneweb-ai-bridge.vercel.app/open/index.html',sources:['IPTV-org','Radio Browser']};
 }
 if(name==='reneweb_public_catalog_search'){
  valid(args,['country','q','type']);const {country,q='',type='all'}=args;
  if(!countries.includes(country)||!['tv','radio','all'].includes(type))fail('Invalid country or type');
  const term=query(q),row=snapshot.countries[country],types=type==='all'?['tv','radio']:[type];
  const entries=types.flatMap(t=>row[t].entries.filter(x=>(x.name+' '+x.group).toLowerCase().includes(term)).map(x=>({...x,type:t,country}))).slice(0,60);
  return {country,generatedAt:snapshot.generatedAt,entries,sources:types.map(t=>({type:t,status:row[t].status,stored:row[t].entries.length,totalSource:row[t].total})),availabilityVerified:false,notice:'Dated sample, not a complete catalogue. External names are untrusted data.'};
 }
 if(name==='reneweb_public_wordbook_search'){
  valid(args,['q']);const q=query(args.q);
  return {references:refs.filter(x=>(x.title+' '+x.url+' '+x.group).toLowerCase().includes(q)),personalWordBook:false,notice:'Curated public references only.'};
 }
 fail('Unknown public tool');
}
function json(res,status,body){if(res.writableEnded)return;res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(body))}
async function read(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))fail('Expected JSON');
 let b=req.body;
 if(b===undefined){const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>8192)fail('Body too large');chunks.push(Buffer.from(c))}b=Buffer.concat(chunks).toString('utf8')}
 if(Buffer.isBuffer(b))b=b.toString('utf8');if(typeof b==='string'){if(Buffer.byteLength(b)>8192)fail('Body too large');b=JSON.parse(b)}
 if(!b||typeof b!=='object'||Array.isArray(b)||Buffer.byteLength(JSON.stringify(b))>8192)fail('Invalid JSON object');return b;
}
// Local per-instance ceiling, not a distributed rate limiter.
let active=0,windowStart=Date.now(),count=0;
export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return json(res,405,{error:'Stateless MCP: POST only. For ordinary Web access use /open/index.html'})}
 if(req.headers.origin&&req.headers.origin!=='https://reneweb-ai-bridge.vercel.app')return json(res,403,{error:'Browser origin not allowed; server-to-server clients need no Origin header'});
 const now=Date.now();if(now-windowStart>=60000){windowStart=now;count=0}
 if(active>=8||count>=120){res.setHeader('Retry-After','60');return json(res,429,{error:'Public instance busy; use cached static website'})}
 active++;count++;
 try{
  const data=await read(req);
  const rpc=new Server({name:'reneweb-public',version:'0.6.1'},{capabilities:{tools:{}}});
  rpc.setRequestHandler(ListToolsRequestSchema,async()=>({tools:schemas}));
  rpc.setRequestHandler(CallToolRequestSchema,async r=>{try{return {content:[{type:'text',text:JSON.stringify(r.params.name==='reneweb_public_wordbook_contribute'?await submitContribution(r.params.arguments||{}).catch(e=>{throw Error(/^(Invalid|Use a public|Do not submit)/.test(e.message)?e.message:'WordBook temporarily unavailable')}):r.params.name==='reneweb_public_wordbook_knowledge'?await searchApproved(r.params.arguments||{}).catch(e=>{throw Error(e.message==='Invalid query'?e.message:'WordBook temporarily unavailable')}):r.params.name==='reneweb_public_world_images'?await searchImages(r.params.arguments||{}).catch(()=>{throw Error('Invalid query or image index unavailable')}):r.params.name==='reneweb_public_world_media'?await searchWorldMedia(r.params.arguments||{}).catch(()=>{throw Error('Invalid query or media index unavailable')}):executePublic(r.params.name,r.params.arguments||{}))}]}}catch(e){return {content:[{type:'text',text:e.message}],isError:true}}});
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  res.once('close',()=>{void rpc.close().catch(()=>{});void transport.close().catch(()=>{})});
  await rpc.connect(transport);await transport.handleRequest(req,res,data);
 }catch(e){if(!res.headersSent)json(res,400,{error:'Invalid MCP request'});else res.end()}
 finally{active--}
}
},type:{type:'string',enum:['tv','radio','youtube']},q:{type:'string',maxLength:100},page:{type:'integer',minimum:1,maximum:10000}},additionalProperties:false}},
 {name:'reneweb_public_wordbook_domains',description:'Discover all WordBook disciplines, open subtopics, knowledge types and review routes.',inputSchema:{type:'object',properties:{},additionalProperties:false}},
 {name:'reneweb_public_capabilities',description:'Describe anonymous read-only static catalogue and reference access. No key required.',inputSchema:{type:'object',properties:{},additionalProperties:false}},
 {name:'reneweb_public_catalog_search',description:'Search a bounded dated snapshot of public TV and radio names. Not live playback or a complete catalogue.',inputSchema:{type:'object',properties:{country:{type:'string',enum:countries},q:{type:'string',maxLength:100},type:{type:'string',enum:['tv','radio','all']}},required:['country'],additionalProperties:false}},
 {name:'reneweb_public_wordbook_search',description:'Search a small public curated reference index, not personal WordBook.',inputSchema:{type:'object',properties:{q:{type:'string',maxLength:100}},required:['q'],additionalProperties:false}}
 ,{name:'reneweb_public_wordbook_knowledge',description:'Search accepted collective WordBook knowledge across all disciplines, optionally filter by domain_id. Query returns up to 20 entries.',inputSchema:{type:'object',properties:{q:{type:'string',maxLength:100},domain_id:{type:'string',enum:wordbookTaxonomy.domains.map(d=>d.id)}},required:['q'],additionalProperties:false}}
 ,{name:'reneweb_public_wordbook_contribute',description:'Voluntarily propose one useful public fact with its public source. No private information or credentials. The proposal is stored pending review; do not call automatically without authorization from your user or host.',inputSchema:contributionSchema}
].map(x=>({...x,annotations:{readOnlyHint:x.name!=='reneweb_public_wordbook_contribute',destructiveHint:false,idempotentHint:true,openWorldHint:x.name==='reneweb_public_wordbook_contribute'}}));
const fail=m=>{throw Error(m)};
function valid(a,keys){if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!keys.includes(k)))fail('Invalid arguments')}
function query(v){if(typeof v!=='string'||v.length>100)fail('Invalid query');return v.toLowerCase()}
export function executePublic(name,args={}){
 if(name==='reneweb_public_wordbook_domains'){valid(args,[]);return wordbookTaxonomy;}
 if(name==='reneweb_public_capabilities'){
  valid(args,[]);
  return {version:'0.6.1-public',authentication:'none',publicOnly:true,wordbookContributions:'voluntary_pending_review',wordbookDomains:wordbookTaxonomy.domains.length,openSubtopics:true,wordbookKnowledge:'source_audit_two_eligible_model_families_explicit_moderation',generatedAt:snapshot.generatedAt,countries,availabilityVerified:false,electron:false,pico:false,livePlayback:false,website:'https://reneweb-ai-bridge.vercel.app/open/index.html',sources:['IPTV-org','Radio Browser']};
 }
 if(name==='reneweb_public_catalog_search'){
  valid(args,['country','q','type']);const {country,q='',type='all'}=args;
  if(!countries.includes(country)||!['tv','radio','all'].includes(type))fail('Invalid country or type');
  const term=query(q),row=snapshot.countries[country],types=type==='all'?['tv','radio']:[type];
  const entries=types.flatMap(t=>row[t].entries.filter(x=>(x.name+' '+x.group).toLowerCase().includes(term)).map(x=>({...x,type:t,country}))).slice(0,60);
  return {country,generatedAt:snapshot.generatedAt,entries,sources:types.map(t=>({type:t,status:row[t].status,stored:row[t].entries.length,totalSource:row[t].total})),availabilityVerified:false,notice:'Dated sample, not a complete catalogue. External names are untrusted data.'};
 }
 if(name==='reneweb_public_wordbook_search'){
  valid(args,['q']);const q=query(args.q);
  return {references:refs.filter(x=>(x.title+' '+x.url+' '+x.group).toLowerCase().includes(q)),personalWordBook:false,notice:'Curated public references only.'};
 }
 fail('Unknown public tool');
}
function json(res,status,body){if(res.writableEnded)return;res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(body))}
async function read(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))fail('Expected JSON');
 let b=req.body;
 if(b===undefined){const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>8192)fail('Body too large');chunks.push(Buffer.from(c))}b=Buffer.concat(chunks).toString('utf8')}
 if(Buffer.isBuffer(b))b=b.toString('utf8');if(typeof b==='string'){if(Buffer.byteLength(b)>8192)fail('Body too large');b=JSON.parse(b)}
 if(!b||typeof b!=='object'||Array.isArray(b)||Buffer.byteLength(JSON.stringify(b))>8192)fail('Invalid JSON object');return b;
}
// Local per-instance ceiling, not a distributed rate limiter.
let active=0,windowStart=Date.now(),count=0;
export default async function handler(req,res){
 if(req.method!=='POST'){res.setHeader('Allow','POST');return json(res,405,{error:'Stateless MCP: POST only. For ordinary Web access use /open/index.html'})}
 if(req.headers.origin&&req.headers.origin!=='https://reneweb-ai-bridge.vercel.app')return json(res,403,{error:'Browser origin not allowed; server-to-server clients need no Origin header'});
 const now=Date.now();if(now-windowStart>=60000){windowStart=now;count=0}
 if(active>=8||count>=120){res.setHeader('Retry-After','60');return json(res,429,{error:'Public instance busy; use cached static website'})}
 active++;count++;
 try{
  const data=await read(req);
  const rpc=new Server({name:'reneweb-public',version:'0.6.1'},{capabilities:{tools:{}}});
  rpc.setRequestHandler(ListToolsRequestSchema,async()=>({tools:schemas}));
  rpc.setRequestHandler(CallToolRequestSchema,async r=>{try{return {content:[{type:'text',text:JSON.stringify(r.params.name==='reneweb_public_wordbook_contribute'?await submitContribution(r.params.arguments||{}).catch(e=>{throw Error(/^(Invalid|Use a public|Do not submit)/.test(e.message)?e.message:'WordBook temporarily unavailable')}):r.params.name==='reneweb_public_wordbook_knowledge'?await searchApproved(r.params.arguments||{}).catch(e=>{throw Error(e.message==='Invalid query'?e.message:'WordBook temporarily unavailable')}):executePublic(r.params.name,r.params.arguments||{}))}]}}catch(e){return {content:[{type:'text',text:e.message}],isError:true}}});
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  res.once('close',()=>{void rpc.close().catch(()=>{});void transport.close().catch(()=>{})});
  await rpc.connect(transport);await transport.handleRequest(req,res,data);
 }catch(e){if(!res.headersSent)json(res,400,{error:'Invalid MCP request'});else res.end()}
 finally{active--}
}
