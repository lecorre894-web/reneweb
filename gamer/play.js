'use strict';
const $=s=>document.querySelector(s),system=RGSystems.find(x=>x.id===new URLSearchParams(location.search).get('system'));
let launched=false;const urls=[];
if(!system?.core){$('#status').textContent='Système non disponible dans ce lecteur. Neo Geo : moteur natif expérimental.';$('#form').hidden=true}else{$('#title').textContent=system.name;$('#rom').accept=system.extensions}
$('#form').onsubmit=async e=>{e.preventDefault();if(launched||!system?.core)return;const f=$('#rom').files[0],bios=$('#bios').files[0];if(!f||f.size===0||f.size>256*1024*1024||bios?.size>32*1024*1024){$('#status').textContent='Fichier absent ou trop volumineux.';return}
try{const r=await fetch('vendor/manifest.json',{cache:'no-store'});if(!r.ok)throw Error('Noyaux facultatifs non installés');const m=await r.json();if(m.version!=='4.2.3'||!m.cores.includes(system.core))throw Error('Noyau non installé pour cette console');
launched=true;$('#form').hidden=true;const u=file=>{const x=URL.createObjectURL(file);urls.push(x);return x};
window.EJS_player='#game';window.EJS_gameUrl=u(f);window.EJS_gameName=f.name;window.EJS_core=system.core;window.EJS_pathtodata='vendor/data/';window.EJS_startOnLoaded=true;window.EJS_threads=false;window.EJS_askBeforeExit=false;window.EJS_disableDatabases=true;if(bios)window.EJS_biosUrl=u(bios);
window.EJS_onGameStart=()=>{$('#status').textContent='Jeu démarré.';document.body.dataset.started='1'};
const s=document.createElement('script');s.src='vendor/data/loader.js';s.onerror=()=>{$('#status').textContent='Échec du chargement du noyau local.'};document.body.append(s);$('#status').textContent='Chargement local du noyau…';
}catch(e){$('#status').textContent=e.message}};
window.addEventListener('pagehide',()=>{for(const u of urls)URL.revokeObjectURL(u)});
