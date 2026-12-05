'use strict';
const $=id=>document.getElementById(id);
const msg=s=>{$('message').textContent=s};
const valid=s=>/^[a-f0-9]{64}$/i.test(s);
async function health(){try{const r=await fetch('/api/health',{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const h=await r.json();$('health').textContent=h.configured?'Service actif — jeton configuré.':'Service actif — accès verrouillé, jeton à configurer.'}catch(e){$('health').textContent='Contrôle impossible : '+e.message}}
async function copy(s){try{await navigator.clipboard.writeText(s);msg('Copié dans le presse-papiers.')}catch{msg('Copie automatique indisponible : sélectionnez et copiez manuellement.')}}
$('generate').onclick=()=>{if(!globalThis.crypto?.getRandomValues){msg('Générateur cryptographique indisponible.');return}if($('token').value&&!confirm('Remplacer le jeton affiché ? Cette action ne modifie pas Vercel.'))return;$('token').value=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');msg('Jeton créé localement. Copiez-le et conservez-le en lieu sûr.')};
$('copy').onclick=()=>{const t=$('token').value.trim();if(valid(t))void copy(t);else msg('Saisissez ou générez un jeton valide.')};
$('show').onclick=()=>{$('token').type=$('token').type==='password'?'text':'password'};
$('endpoint').onclick=()=>void copy('https://reneweb-ai-bridge.vercel.app/api/mcp');
$('refresh').onclick=()=>void health();
$('test').onclick=async()=>{const t=$('token').value.trim(),out=$('result');if(!valid(t)){out.textContent='Jeton invalide.';return}const b=$('test');b.disabled=true;out.textContent='Contrôle HTTPS…';try{const r=await fetch('/api/tools',{method:'GET',headers:{Authorization:'Bearer '+t},cache:'no-store',redirect:'error'});if(!r.ok){out.textContent=r.status===503?'Le jeton n’est pas encore configuré sur Vercel.':r.status===401?'Jeton refusé ou protection Vercel active.':'Échec HTTP '+r.status;try{const d=await r.json();if(typeof d.error==='string')out.textContent+=' — '+d.error.slice(0,120)}catch{}return}const d=await r.json();if(!Array.isArray(d.tools))throw Error('Réponse invalide');out.textContent='Accès authentifié. Outils disponibles :\n'+d.tools.map(x=>x.name).join('\n')}catch(e){out.textContent='Connexion non vérifiée : '+e.message}finally{b.disabled=false}};
void health();

$('fulltest').onclick=async()=>{
 const token=$('token').value.trim(),out=$('fullresult'),b=$('fulltest');if(!valid(token)){out.textContent='Jeton invalide.';return}
 b.disabled=true;out.textContent='Test MCP en cours…';let id=0,protocol='2025-03-26',lines=[];
 const line=s=>{lines.push(s);out.textContent=lines.join('\n')};
 async function rpc(method,params,notification=false){
  const payload={jsonrpc:'2.0',method,params};if(!notification)payload.id=++id;
  const r=await fetch('/api/mcp',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':protocol},body:JSON.stringify(payload),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(22000)});
  if(!r.ok)throw Error(method+' HTTP '+r.status);if(notification)return;
  const d=await r.json();if(d.error)throw Error(method+' : '+d.error.message);return d.result;
 }
 async function tool(name,args){const r=await rpc('tools/call',{name,arguments:args});if(r.isError)throw Error(name+' indisponible');return JSON.parse(r.content.find(x=>x.type==='text').text)}
 try{
  const init=await rpc('initialize',{protocolVersion:protocol,capabilities:{},clientInfo:{name:'reneweb-portal',version:'0.5.0'}});
  protocol=init.protocolVersion;line('PASS — connexion MCP '+protocol);
  await rpc('notifications/initialized',{},true);
  const list=await rpc('tools/list',{});line('PASS — '+list.tools.length+' outils détectés');
  const cap=await tool('reneweb_cloud_capabilities',{});line('PASS — capacités '+cap.version);
  const wb=await tool('reneweb_wordbook_search',{q:'IANA'});line('PASS — WordBook : '+wb.references.length+' référence(s)');
  for(const [name,args,format] of [
   ['reneweb_read_page',{url:'https://example.com/'},d=>d.title+' — '+d.text.length+' caractères'],
   ['reneweb_catalog_search',{country:'FR',type:'tv',q:'Arte'},d=>d.entries.length+' résultat(s), '+d.sources.map(s=>s.status).join(', ')]
  ]){try{const d=await tool(name,args);line('PASS — '+name+' : '+format(d))}catch(e){line('NON VALIDÉ — '+e.message)}}
  line('Test client MCP terminé. Aucun LLM externe appelé.');
 }catch(e){line('ÉCHEC — '+e.message)}finally{b.disabled=false}
};
