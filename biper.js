'use strict';
(()=>{const $=id=>document.getElementById(id);let room=null,act=null,peer=null,stream=null,phase='idle',callId='',epoch=0,timer=null,ac=null,peerName='',muted=false;
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const status=(s,d='')=>{$('status').textContent=s;$('detail').textContent=d};
const log=s=>{const el=$('log');el.textContent=(el.textContent+'\n'+new Date().toLocaleTimeString()+' · '+s).slice(-6000);el.scrollTop=el.scrollHeight};
const controls=()=>{for(const id of ['call','bip'])$(id).disabled=!peer||phase!=='idle'&&id==='call';$('accept').disabled=phase!=='incoming';$('end').disabled=phase==='idle';$('mute').disabled=!stream;$('mute').textContent=muted?'Micro coupé':'Micro';};
const send=d=>{if(!act||!peer)return Promise.reject(Error('Correspondant indisponible'));return act.send(d,{target:peer})};
function beep(){try{if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.12;o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.18)}catch{}}
$('sound').onclick=async()=>{try{ac=ac||new AudioContext();await ac.resume();beep();log('Son activé')}catch{}};
function reset(s='Prêt'){epoch++;clearTimeout(timer);timer=null;if(stream){try{room?.removeStream(stream,{target:peer})}catch{}stream.getTracks().forEach(t=>t.stop());stream=null}$('audio').srcObject=null;phase='idle';callId='';muted=false;status(s,peer?'Correspondant : '+peerName:'Aucun correspondant connecté');controls()}
function end(notify=true){const id=callId;if(notify&&id)send({t:'end',id}).catch(()=>{});reset('Appel terminé')}
function leave(){end();const r=room;room=null;act=null;peer=null;peerName='';if(r)try{Promise.resolve(r.leave()).catch(()=>{})}catch{}status('Déconnecté');controls()}
function timeout(){clearTimeout(timer);timer=setTimeout(()=>{if(phase!=='active')end()},45000)}
async function capture(id){const e=++epoch;let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true,video:false});if(e!==epoch||id!==callId||!peer){s.getTracks().forEach(t=>t.stop());return false}stream=s;controls();return true}catch{if(e===epoch){send({t:'end',id}).catch(()=>{});reset('Microphone indisponible')}return false}}
async function publish(id){const e=epoch;try{await room.addStream(stream,{target:peer,metadata:{id}});if(e!==epoch)return false;phase='active';clearTimeout(timer);status('Voix envoyée','Attente de réception audio');controls();return true}catch{if(e===epoch)end();return false}}
function join(){const m=$('invite').value.trim().match(/^rb1\.([a-f0-9]{32})$/i);if(!m){status('Code invalide');return}if(!window.Trystero){status('Moteur réseau indisponible');return}leave();const secret=m[1].toLowerCase();try{const r=Trystero.joinRoom({appId:'rene-web-biper-v1',password:secret},'b-'+secret.slice(0,14));room=r;act=r.makeAction('biper');
 r.onPeerJoin(({peerId})=>{if(room!==r||peer&&peer!==peerId)return;peer=peerId;peerName='Correspondant';status('Connecté','Appel Internet disponible');controls();send({t:'hello',name:$('name').value.slice(0,40)||'Invité'}).catch(()=>{})});
 r.onPeerLeave(({peerId})=>{if(room!==r||peer!==peerId)return;peer=null;peerName='';reset('Correspondant déconnecté')});
 r.onPeerStream((s,{peerId,metadata})=>{if(room!==r||peer!==peerId||metadata?.id!==callId||!['connecting','active'].includes(phase)){return}if(!s.getAudioTracks().length)return;$('audio').srcObject=s;$('audio').play().catch(()=>{log('Lecture audio : cliquez sur Activer le son')});status('Audio reçu','Correspondant : '+peerName);log('Flux audio distant reçu')});
 act.onMessage(async(d,{peerId})=>{if(room!==r||peerId!==peer||!d||typeof d!=='object')return;
 if(d.t==='hello'){peerName=String(d.name||'Invité').slice(0,40);if(phase==='idle')status('Connecté','Correspondant : '+peerName);return}
 if(d.t==='bip'&&typeof d.text==='string'){log('BIP '+peerName+' : '+d.text.slice(0,160));beep();return}
 if(typeof d.id!=='string'||!/^[a-f0-9]{32}$/.test(d.id))return;
 if(d.t==='ring'){if(phase!=='idle'){send({t:'end',id:d.id}).catch(()=>{});return}callId=d.id;phase='incoming';status('BIP · Appel entrant',peerName);log('Appel entrant');beep();timeout();controls();return}
 if(d.id!==callId)return;
 if(d.t==='end'){reset('Appel terminé');return}
 if(d.t==='answer'&&phase==='outgoing'&&stream){phase='connecting';controls();await publish(d.id);return}
 });r.onError?.(()=>log('Connexion directe indisponible sur ce réseau'));status('Recherche du correspondant','Transmettez le code privé');controls()}catch{leave();status('Connexion impossible')}}
$('new').onclick=()=>{$('invite').value='rb1.'+token();join()};$('join').onclick=join;$('leave').onclick=leave;$('copy').onclick=()=>navigator.clipboard.writeText($('invite').value).then(()=>log('Code copié'),()=>{$('invite').select();log('Copiez le code sélectionné')});
$('call').onclick=async()=>{if(!peer||phase!=='idle')return;callId=token();const id=callId;phase='outgoing';status('Appel sortant',peerName);controls();timeout();if(!await capture(id))return;try{await send({t:'ring',id})}catch{end(false)}};
$('accept').onclick=async()=>{if(phase!=='incoming')return;const id=callId;phase='connecting';controls();if(!await capture(id))return;try{await send({t:'answer',id});await publish(id)}catch{end(false)}};
$('end').onclick=()=>end();$('mute').onclick=()=>{if(stream){muted=!muted;for(const t of stream.getAudioTracks())t.enabled=!muted;controls()}};
$('bip').onclick=async()=>{const text=$('msg').value.trim().slice(0,160);if(!text||!peer)return;try{await send({t:'bip',text});log('BIP envoyé : '+text);$('msg').value=''}catch{log('BIP non transmis')}};
$('internet').onclick=()=>{$('netMode').hidden=false;$('dialMode').hidden=true;$('mode').textContent='INTERNET · P2P'};$('phone').onclick=()=>{$('netMode').hidden=true;$('dialMode').hidden=false;$('mode').textContent='TÉLÉPHONE INTERNATIONAL'};
for(const k of ['1','2','3','4','5','6','7','8','9','+','0','#']){const b=document.createElement('button');b.textContent=k;b.onclick=()=>{$('number').value=($('number').value+k).slice(0,30)};$('keys').append(b)}
$('del').onclick=()=>$('number').value=$('number').value.slice(0,-1);
$('dial').onclick=async()=>{const n=$('number').value.trim().replace(/[\s().-]/g,'').replace(/^00/,'+');if(!/^\+[1-9]\d{6,14}$/.test(n)){status('Numéro international invalide');return}if(!confirm('Transmettre '+n+' à votre application téléphonique ? Des frais peuvent s’appliquer.'))return;try{const r=await RWBiper.dial(n);status(r.ok?'Numéro transmis':'Appel non lancé',r.ok?'L’application externe doit établir l’appel':r.error||'Service indisponible');log(r.ok?'Remis à l’application téléphonique, appel non confirmé':'Échec du transfert')}catch{status('Application téléphonique indisponible')}};
$('contact').onclick=async()=>{try{if(!await window.RWBiper?.contact())log('René Contact indisponible')}catch{log('René Contact indisponible')}};
window.addEventListener('beforeunload',leave);controls()})();
