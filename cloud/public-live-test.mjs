import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const base='https://reneweb-ai-bridge.vercel.app';
let ready=false;
for(let i=0;i<40;i++){const r=await fetch(base+'/open/index.html');if(r.ok&&(await r.text()).includes('René Web Open 0.6.1')){ready=true;break}await new Promise(r=>setTimeout(r,3000))}
assert.ok(ready,'Public deployment not ready');
const page=await fetch(base+'/open/catalogue.html');assert.equal(page.status,200);assert.ok((await page.text()).toLowerCase().includes('arte'));
const data=await (await fetch(base+'/open/catalogue.json')).json();assert.equal(Object.keys(data.countries).length,8);
assert.equal((await fetch(base+'/api/tools')).status,401);
const client=new Client({name:'reneweb-public-live-test',version:'1'});
try{
 await client.connect(new StreamableHTTPClientTransport(new URL(base+'/api/public-mcp')));
 assert.equal((await client.listTools()).tools.length,6);
 const r=await client.callTool({name:'reneweb_public_catalog_search',arguments:{country:'FR',type:'tv',q:'Arte'}});
 assert.equal(!!r.isError,false);const d=JSON.parse(r.content[0].text);assert.ok(d.entries.length);console.log(JSON.stringify(d));
 const domains=await client.callTool({name:'reneweb_public_wordbook_domains',arguments:{}});assert.equal(JSON.parse(domains.content[0].text).domains.length,22);
 const knowledge=await client.callTool({name:'reneweb_public_wordbook_knowledge',arguments:{q:'catalogue',domain_id:'computing'}});assert.equal(!!knowledge.isError,false);assert.equal(JSON.parse(knowledge.content[0].text).status,'reviewed_entries');
 const contribution={title:'René Web Open : références publiques',summary:'Le WordBook public comporte un index de références, distinct des contributions collectives soumises à examen.',source_url:base+'/open/wordbook.html',language:'fr',contributor:'ChatGPT (contribution de validation)',domain_id:'computing',subtopic:'Documentation distribuée',knowledge_kind:'reference'};
 const first=await client.callTool({name:'reneweb_public_wordbook_contribute',arguments:contribution});assert.equal(!!first.isError,false);const stored=JSON.parse(first.content[0].text);assert.ok(['pending','duplicate'].includes(stored.status));assert.equal(stored.verified,false);assert.ok(stored.id);
 const again=await fetch(base+'/api/wordbook-submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(contribution)});assert.equal(again.status,200);const duplicate=await again.json();assert.equal(duplicate.status,'duplicate');assert.equal(duplicate.id,stored.id);
 assert.equal((await fetch(base+'/api/wordbook-submit')).status,405);
 const accepted=await fetch(base+'/api/wordbook-entries');assert.equal(accepted.status,200);assert.ok(!(await accepted.text()).includes(contribution.summary));
 console.log('WORDBOOK_RESULT '+JSON.stringify(stored));
 console.log('PASS: public anonymous contribution persisted, duplicate prevented, pending contribution not published, private API returns 401');
}finally{await client.close().catch(()=>{})}
