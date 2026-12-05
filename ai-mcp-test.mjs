import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./ai-mcp.mjs',import.meta.url));
async function session(fixture,fn){
 const client=new Client({name:'reneweb-mcp-integration-test',version:'0.2.0'});
 const transport=new StdioClientTransport({command:process.execPath,args:[script],env:{...process.env,RW_MCP_FIXTURE:fixture?'1':'0'},stderr:'inherit'});
 try{await client.connect(transport);await fn(client)}finally{await client.close()}
}
async function call(client,name,args={},expectError=false){
 const r=await client.callTool({name,arguments:args},undefined,{timeout:185000});
 assert.equal(!!r.isError,expectError,JSON.stringify(r));
 if(expectError)return r;
 return JSON.parse(r.content.find(x=>x.type==='text').text);
}
await session(true,async c=>{
 const names=(await c.listTools()).tools.map(t=>t.name).sort();
 assert.deepEqual(names,['reneweb_capabilities','reneweb_catalog_search','reneweb_pico_test','reneweb_read_page','reneweb_wordbook_search']);
 const cap=await call(c,'reneweb_capabilities');assert.equal(cap.personalProfile,false);assert.equal(cap.networkListener,false);
 const page=await call(c,'reneweb_read_page',{url:'https://example.com/'});assert.match(page.results[1].value.text,/Deterministic navigation/);
 const cat=await call(c,'reneweb_catalog_search',{q:'Fixture',country:'GB'});assert.ok(cat.results[0].value.some(x=>x.name==='Fixture TV UK'));
 const book=await call(c,'reneweb_wordbook_search',{q:'Fixture'});assert.ok(book.results[0].value.entries.length);
 const pico=await call(c,'reneweb_pico_test');const v=pico.results[1].value;
 assert.ok(v.frames>0);assert.equal(v.adaptive,true);assert.deepEqual(v.resolution,[320,180]);
 console.log('MEASURED MCP PICO',JSON.stringify({frames:v.frames,dropped:v.dropped,resolution:v.resolution,adaptive:v.adaptive,phase:v.phase}));
 for(const url of ['file:///C:/Windows/win.ini','http://127.0.0.1/','https://example.com@127.0.0.1/','https://example.com/?private=1','https://example.com.evil.test/'])await call(c,'reneweb_read_page',{url},true);
 await call(c,'reneweb_catalog_search',{q:'Fixture',country:'../'},true);
 const forbidden=await c.callTool({name:'shell_exec',arguments:{command:'echo test'}});assert.equal(forbidden.isError,true);
});
await session(false,async c=>{
 const cap=await call(c,'reneweb_capabilities');assert.equal(cap.mode,'public');assert.equal(cap.fixturePlayback,false);assert.equal(cap.livePlayback,false);
 assert.ok(!(await c.listTools()).tools.some(x=>x.name==='reneweb_pico_test'));
});
console.log('PASS: real MCP stdio handshake, tool discovery, Electron commands, playback measurements and rejected forbidden requests');
