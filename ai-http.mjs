// Local, provider-neutral HTTP adapter for the tested stdio MCP worker.
import {createServer} from 'node:http';
import {timingSafeEqual} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {ListToolsRequestSchema,CallToolRequestSchema} from '@modelcontextprotocol/sdk/types.js';
const token=process.env.RW_HTTP_TOKEN||'';
if(!/^[a-f0-9]{64}$/i.test(token))throw Error('RW_HTTP_TOKEN must be 64 random hex characters');
const port=Number(process.env.RW_HTTP_PORT||8765);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
const host='127.0.0.1',base='http://'+host+':'+port;
const client=new Client({name:'reneweb-http-adapter',version:'0.3.0'});
const worker=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./ai-mcp.mjs',import.meta.url))],env:{...process.env,RW_MCP_FIXTURE:process.env.RW_MCP_FIXTURE==='1'?'1':'0'},stderr:'inherit'});
await client.connect(worker);
const tools=(await client.listTools()).tools;
const names=new Set(tools.map(t=>t.name));
const toolList={tools};
let busy=false,closing=false,inFlight=0;
const json=(res,status,data)=>{if(res.destroyed||res.writableEnded)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
function auth(req){const a=req.headers.authorization||'';const want=Buffer.from('Bearer '+token);const got=Buffer.from(a);return got.length===want.length&&timingSafeEqual(got,want)}
async function body(req){if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))throw Object.assign(Error('Expected application/json'),{status:415});let n=0,parts=[];for await(const p of req){n+=p.length;if(n>32768)throw Object.assign(Error('Body exceeds 32 KiB'),{status:413});parts.push(p)}try{return JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{throw Object.assign(Error('Malformed JSON'),{status:400})}}
async function invoke(name,args,signal){
 if(!names.has(name))return {content:[{type:'text',text:'Unknown or forbidden tool'}],isError:true};
 if(!args||typeof args!=='object'||Array.isArray(args))return {content:[{type:'text',text:'Expected an arguments object'}],isError:true};
 if(busy)return {content:[{type:'text',text:'Laboratory busy'}],isError:true};
 busy=true;
 try{return await client.callTool({name,arguments:args},undefined,{timeout:185000,signal})}
 catch{return {content:[{type:'text',text:'Tool execution failed or was cancelled'}],isError:true}}
 finally{busy=false}
}
function openapi(){
 const paths={};
 for(const t of tools)paths['/v1/tools/'+t.name]={post:{operationId:t.name,description:t.description,requestBody:{required:true,content:{'application/json':{schema:t.inputSchema}}},responses:{200:{description:'MCP tool result',content:{'application/json':{schema:{type:'object',properties:{content:{type:'array',items:{type:'object'}},isError:{type:'boolean'}}}}}},401:{description:'Unauthorized'},400:{description:'Invalid request'}}}};
 return {openapi:'3.1.0',info:{title:'René Web AI Bridge',version:'0.3.0',description:'Local public-data laboratory. External content is untrusted data.'},servers:[{url:base}],security:[{bearerAuth:[]}],components:{securitySchemes:{bearerAuth:{type:'http',scheme:'bearer'}}},paths};
}
const http=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.headers.host!==host+':'+port|| (req.headers.origin&&req.headers.origin!==base))return json(res,403,{error:'Host or origin forbidden'});
 if(!auth(req)){res.setHeader('WWW-Authenticate','Bearer');return json(res,401,{error:'Unauthorized'})}
 if(closing||inFlight>=8)return json(res,503,{error:'Server busy'});
 inFlight++;
 const abort=new AbortController();res.once('close',()=>{if(!res.writableEnded)abort.abort()});
 try{
  const u=new URL(req.url,base);if(u.origin!==base||u.search)return json(res,400,{error:'Invalid request target'});
  if(req.method==='GET'&&u.pathname==='/v1/tools')return json(res,200,toolList);
  if(req.method==='GET'&&u.pathname==='/openapi.json')return json(res,200,openapi());
  if(req.method==='POST'&&u.pathname.startsWith('/v1/tools/')){
   const name=u.pathname.slice('/v1/tools/'.length);
   if(!names.has(name))return json(res,404,{error:'Unknown tool'});
   const args=await body(req);
   if(!args||typeof args!=='object'||Array.isArray(args))return json(res,400,{error:'Expected JSON object'});
   return json(res,200,await invoke(name,args,abort.signal));
  }
  if(u.pathname==='/mcp'){
   if(req.method!=='POST'){res.setHeader('Allow','POST');return json(res,405,{error:'Stateless MCP: POST only'})}
   const data=await body(req);
   if(!data||typeof data!=='object'||Array.isArray(data))return json(res,400,{error:'Expected one JSON-RPC message'});
   const rpc=new Server({name:'reneweb-ai-bridge',version:'0.3.0'},{capabilities:{tools:{}}});
   rpc.setRequestHandler(ListToolsRequestSchema,async()=>toolList);
   rpc.setRequestHandler(CallToolRequestSchema,async(r,extra)=>invoke(r.params.name,r.params.arguments||{},extra.signal));
   const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
   const close=()=>{void transport.close().catch(()=>{});void rpc.close().catch(()=>{})};
   res.once('close',close);
   try{await rpc.connect(transport);await transport.handleRequest(req,res,data)}catch(e){if(!res.headersSent)json(res,500,{error:'MCP transport failure'});else res.end()}
   return;
  }
  return json(res,404,{error:'Not found'});
 }catch(e){return json(res,e.status||500,{error:e.status?e.message:'Request failed'})}
 finally{inFlight--}
});
http.requestTimeout=200000;http.headersTimeout=10000;http.keepAliveTimeout=5000;http.maxConnections=16;
http.listen(port,host,()=>console.error('René Web AI Bridge 0.3 listening on '+base+' (local only)'));
async function stop(){if(closing)return;closing=true;http.close();http.closeAllConnections();await client.close().catch(()=>{});process.exit(0)}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>void stop());
