import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {request} from 'node:http';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const token=randomBytes(32).toString('hex'),port=18765,base='http://127.0.0.1:'+port;
const headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
const p=spawn(process.execPath,[fileURLToPath(new URL('./ai-http.mjs',import.meta.url))],{env:{...process.env,RW_HTTP_TOKEN:token,RW_HTTP_PORT:String(port),RW_MCP_FIXTURE:'1'},stdio:['ignore','inherit','inherit'],windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let client;
try{
 let ready=false;for(let i=0;i<80;i++){try{const r=await fetch(base+'/v1/tools',{headers});if(r.ok){ready=true;break}}catch{}if(p.exitCode!==null)break;await sleep(250)}
 assert.ok(ready,'HTTP gateway failed to start');
 assert.equal((await fetch(base+'/v1/tools')).status,401);
 assert.equal((await fetch(base+'/v1/tools',{headers:{...headers,Origin:'https://evil.example'}})).status,403);
 assert.equal(await new Promise((resolve,reject)=>{const r=request(base+'/v1/tools',{headers:{...headers,Host:'evil.example'}},res=>{res.resume();resolve(res.statusCode)});r.on('error',reject);r.end()}),403);
 assert.equal((await fetch(base+'/v1/tools/shell_exec',{method:'POST',headers,body:'{}'})).status,404);
 assert.equal((await fetch(base+'/v1/tools/reneweb_capabilities',{method:'POST',headers,body:JSON.stringify('x'.repeat(33000))})).status,413);
 assert.equal((await fetch(base+'/v1/tools/reneweb_capabilities',{method:'POST',headers,body:'[]'})).status,400);
 const doc=await (await fetch(base+'/openapi.json',{headers})).json();
 assert.equal(doc.openapi,'3.1.0');
 assert.equal(doc.security[0].bearerAuth.length,0);
 assert.ok(doc.paths['/v1/tools/reneweb_read_page']);
 async function call(name,args){let r=await fetch(base+'/v1/tools/'+name,{method:'POST',headers,body:JSON.stringify(args),signal:AbortSignal.timeout(190000)});assert.equal(r.status,200);return r.json()}
 const cap=await call('reneweb_capabilities',{});assert.equal(JSON.parse(cap.content[0].text).personalProfile,false);
 const bad=await call('reneweb_read_page',{url:'file:///C:/Windows/win.ini'});assert.equal(bad.isError,true);
 const rest=await call('reneweb_read_page',{url:'https://example.com/'});assert.ok(!rest.isError,JSON.stringify(rest));assert.match(JSON.parse(rest.content[0].text).results[1].value.text,/Deterministic navigation/);
 client=new Client({name:'reneweb-http-integration',version:'0.3.0'});
 await client.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp'),{requestInit:{headers:{Authorization:'Bearer '+token}}}));
 const names=(await client.listTools()).tools.map(t=>t.name);
 assert.ok(names.includes('reneweb_catalog_search'));
 const cat=await client.callTool({name:'reneweb_catalog_search',arguments:{q:'Fixture',country:'GB'}},undefined,{timeout:185000});assert.ok(!cat.isError,JSON.stringify(cat));assert.ok(JSON.parse(cat.content[0].text).results[0].value.some(x=>x.name==='Fixture TV UK'));
 const pico=await client.callTool({name:'reneweb_pico_test',arguments:{}},undefined,{timeout:185000});assert.ok(!pico.isError,JSON.stringify(pico));const v=JSON.parse(pico.content[0].text).results[1].value;assert.ok(v.frames>0);assert.equal(v.adaptive,true);console.log('HTTP MCP measured PICO',JSON.stringify({frames:v.frames,dropped:v.dropped,resolution:v.resolution}));
 console.log('PASS: bearer authentication, origin and host controls, bounded JSON, OpenAPI, REST and actual HTTP MCP client');
}finally{if(client)await client.close().catch(()=>{});p.kill();await new Promise(r=>{if(p.exitCode!==null||p.signalCode!==null)return r();p.once('close',r);setTimeout(r,3000).unref()})}
