import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import handler,{parseTV,execute} from './api/gateway.mjs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const fixture='#EXTM3U\n#EXTINF:-1 group-title="General",Test TV UK\nhttps://example.com/fixture.m3u8\n';
const fetcher=async url=>new Response(url.includes('radio-browser')?JSON.stringify([{name:'Test Radio UK',countrycode:'GB',tags:'music'}]):fixture);
assert.equal(parseTV(fixture,'GB')[0].name,'Test TV UK');
const result=await execute('reneweb_catalog_search',{country:'GB',q:'Test'},fetcher);
assert.equal(result.entries.length,2);assert.equal(result.availabilityVerified,false);
await assert.rejects(execute('reneweb_catalog_search',{country:'../'},fetcher));
await assert.rejects(execute('shell.exec',{},fetcher));
const token=randomBytes(32).toString('hex');
delete process.env.RW_CLOUD_TOKEN;
const server=createServer(handler);await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const client=new Client({name:'cloud-test',version:'1.0'});
try{
 assert.equal((await fetch(base+'/api/tools')).status,503);
 process.env.RW_CLOUD_TOKEN=token;
 assert.equal((await fetch(base+'/api/tools')).status,401);
 const h={Authorization:'Bearer '+token,'Content-Type':'application/json'};
 assert.equal((await fetch(base+'/api/health')).status,200);
 assert.equal((await fetch(base+'/api/tools',{headers:h})).status,200);
 for(const route of ['/api/tools?rwroute=tools','/api/gateway?rwroute=tools']){const r=await fetch(base+route,{headers:h});assert.equal(r.status,200);assert.equal((await r.json()).tools.length,2)}
 for(const route of ['/api/tools?rwroute=mcp','/api/tools?rwroute=tools&rwroute=tools','/api/tools?rwroute=tools&bad=1'])assert.equal((await fetch(base+route,{headers:h})).status,400);
 assert.equal((await fetch(base+'/api/tools?rwroute=tools')).status,401);
 const cap=await fetch(base+'/api/tools/reneweb_cloud_capabilities',{method:'POST',headers:h,body:'{}'});
 assert.equal(cap.status,200);assert.equal((await cap.json()).electron,false);
 assert.equal((await fetch(base+'/api/tools',{headers:{...h,Origin:'https://evil.example'}})).status,403);
 await client.connect(new StreamableHTTPClientTransport(new URL(base+'/api/mcp'),{requestInit:{headers:{Authorization:'Bearer '+token}}}));
 assert.equal((await client.listTools()).tools.length,2);
 const r=await client.callTool({name:'reneweb_cloud_capabilities',arguments:{}});assert.equal(JSON.parse(r.content[0].text).pico,false);
 console.log('PASS: cloud parser, fixture catalogue, fail-closed auth, REST and remote MCP handshake');
}finally{await client.close().catch(()=>{});server.closeAllConnections();server.close()}
