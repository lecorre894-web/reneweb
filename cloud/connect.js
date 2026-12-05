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
