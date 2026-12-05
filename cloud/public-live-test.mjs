import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const base='https://reneweb-ai-bridge.vercel.app';
let ready=false;
for(let i=0;i<30;i++){const r=await fetch(base+'/open/index.html');if(r.ok&&(await r.text()).includes('René Web Open 0.6')){ready=true;break}await new Promise(r=>setTimeout(r,3000))}
assert.ok(ready,'Public deployment not ready');
const page=await fetch(base+'/open/catalogue.html');assert.equal(page.status,200);assert.ok((await page.text()).toLowerCase().includes('arte'));
const data=await (await fetch(base+'/open/catalogue.json')).json();assert.equal(Object.keys(data.countries).length,8);
assert.equal((await fetch(base+'/api/tools')).status,401);
const client=new Client({name:'reneweb-public-live-test',version:'1'});
try{
 await client.connect(new StreamableHTTPClientTransport(new URL(base+'/api/public-mcp')));
 assert.equal((await client.listTools()).tools.length,3);
 const r=await client.callTool({name:'reneweb_public_catalog_search',arguments:{country:'FR',type:'tv',q:'Arte'}});
 assert.equal(!!r.isError,false);const d=JSON.parse(r.content[0].text);assert.ok(d.entries.length);console.log(JSON.stringify(d));
 console.log('PASS: public HTML, JSON and anonymous MCP in production, no credentials; private API returns 401');
}finally{await client.close().catch(()=>{})}
