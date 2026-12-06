'use strict';
const $=s=>document.querySelector(s),ctx=$('#screen').getContext('2d',{alpha:false});
let padKeys=new Set(),keyKeys=new Set();let cpu=null,running=false,last=0,acc=0,timer=0,audio=null,osc=null,gain=null;
const keys={'1':1,'2':2,'3':3,'4':12,q:4,w:5,e:6,r:13,a:7,s:8,d:9,f:14,z:10,x:0,c:11,v:15,ArrowUp:2,ArrowDown:8,ArrowLeft:4,ArrowRight:6};
function sound(on){if(gain&&audio)gain.gain.setTargetAtTime(on?.035:0,audio.currentTime,.01)}
function initAudio(){try{if(!audio){audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain();gain.gain.value=0;osc.frequency.value=440;osc.connect(gain);gain.connect(audio.destination);osc.start()}audio.resume().catch(()=>{})}catch(e){}}
function draw(){if(!cpu||!cpu.dirty)return;ctx.fillStyle='#06120c';ctx.fillRect(0,0,64,32);ctx.fillStyle='#9bfda9';for(let i=0;i<2048;i++)if(cpu.pixels[i])ctx.fillRect(i%64,i>>6,1,1);cpu.dirty=false}
function start(bytes){try{cpu=new RGChip8.Chip8(bytes);padKeys.clear();keyKeys.clear();running=true;acc=timer=0;last=performance.now();initAudio();draw();$('#screen').focus();$('#chipStatus').textContent='CHIP-8 actif — 600 instructions/s ciblées, timers 60 Hz'}catch(e){running=false;$('#chipStatus').textContent=e.message}}
function frame(t){const dt=Math.min(.1,Math.max(0,(t-last)/1000||0));last=t;if(cpu&&running){try{const next=RGState.pad(Array.from(navigator.getGamepads?.()||[]).find(p=>p));for(const k of padKeys)if(!next.has(k)&&!keyKeys.has(k))cpu.key(k,false);for(const k of next)if(!padKeys.has(k))cpu.key(k,true);padKeys=next;acc+=dt*600;timer+=dt*60;while(acc>=1){cpu.step();acc--}while(timer>=1){cpu.tick();timer--}draw();sound(cpu.sound>0)}catch(e){running=false;sound(false);$('#chipStatus').textContent=e.message}}else sound(false);requestAnimationFrame(frame)}requestAnimationFrame(frame);
const gameSelect=$('#gameSelect');for(const game of RGGames.games){const o=document.createElement('option');o.value=game.id;o.textContent=game.name;gameSelect.append(o)}
function showDescription(){const g=RGGames.games.find(g=>g.id===gameSelect.value);$('#gameDescription').textContent=g?.description||''}
gameSelect.onchange=showDescription;showDescription();
$('#demo').onclick=()=>start(RGChip8.demo);$('#stars').onclick=()=>{const g=RGGames.games.find(g=>g.id===gameSelect.value);if(g)start(g.bytes)};
$('#rom').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size<1||f.size>3584){$('#chipStatus').textContent='ROM hors limites (3584 octets).';return}start(new Uint8Array(await f.arrayBuffer()))};
$('#save').onclick=()=>{try{if(!cpu)throw Error('Démarre un jeu');localStorage.setItem('rg-chip8-save-v1',JSON.stringify(RGState.save(cpu)));$('#chipStatus').textContent='Partie sauvegardée localement'}catch(e){$('#chipStatus').textContent=e.message}};
$('#restore').onclick=()=>{try{const raw=localStorage.getItem('rg-chip8-save-v1');if(!raw)throw Error('Aucune sauvegarde');cpu=RGState.restore(JSON.parse(raw),RGChip8.Chip8);keyKeys.clear();padKeys.clear();running=true;acc=timer=0;last=performance.now();initAudio();draw();$('#screen').focus();$('#chipStatus').textContent='Partie reprise'}catch(e){$('#chipStatus').textContent=e.message}};
$('#exportSave').onclick=()=>{if(!cpu)return;const u=URL.createObjectURL(new Blob([JSON.stringify(RGState.save(cpu))],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='rene-gamer-chip8.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('#importSave').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>100000)throw Error('Sauvegarde trop volumineuse');cpu=RGState.restore(JSON.parse(await f.text()),RGChip8.Chip8);keyKeys.clear();padKeys.clear();running=true;acc=timer=0;last=performance.now();initAudio();draw();$('#screen').focus();$('#chipStatus').textContent='Sauvegarde importée'}catch(e){$('#chipStatus').textContent=e.message}};
$('#pause').onclick=()=>{if(cpu)running=!running};$('#full').onclick=()=>$('#screen').requestFullscreen?.().catch(()=>{});
for(const k of [1,2,3,12,4,5,6,13,7,8,9,14,10,0,11,15]){const b=document.createElement('button');b.textContent=k.toString(16).toUpperCase();b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);cpu?.key(k,true)};b.onpointerup=b.onpointercancel=()=>cpu?.key(k,false);$('#keys').append(b)}
for(const [ev,on] of [['keydown',true],['keyup',false]])window.addEventListener(ev,e=>{if($('#chipPanel').hidden||!cpu||e.target?.tagName==='INPUT'||e.target?.tagName==='SELECT')return;const k=keys[e.key]??keys[e.key.toLowerCase()];if(k!==undefined){e.preventDefault();if(on)keyKeys.add(k);else keyKeys.delete(k);cpu.key(k,on||padKeys.has(k))}});
window.addEventListener('blur',()=>{if(cpu)cpu.keys.fill(0);keyKeys.clear();padKeys.clear()});
let pet;try{pet=JSON.parse(localStorage.getItem('rg-pet-v1'))}catch(e){}if(!RGPet.valid(pet))pet=RGPet.fresh();
function petDraw(){pet=RGPet.evolve(pet);const s=$('#stats');s.replaceChildren();for(const [k,l] of [['food','Satiété'],['joy','Joie'],['energy','Énergie'],['clean','Propreté']]){const d=document.createElement('div'),m=document.createElement('meter');m.min=0;m.max=100;m.value=pet[k];d.textContent=l+' : '+Math.round(pet[k])+' %';d.append(m);s.append(d)}$('#creature').textContent=pet.joy<25||pet.food<25?'🐥':'🐣';try{localStorage.setItem('rg-pet-v1',JSON.stringify(pet))}catch(e){}}
for(const b of document.querySelectorAll('[data-act]'))b.onclick=()=>{pet=RGPet.act(pet,b.dataset.act);petDraw()};
setInterval(petDraw,30000);petDraw();
for(const k of ['chip','pet','library'])$('#'+k).onclick=()=>{for(const p of ['chip','pet','library'])$('#'+p+'Panel').hidden=k!==p;if(k!=='chip'){running=false;if(cpu)cpu.keys.fill(0)}};
const validated=new Set(['nes','gb','atari2600','psx','snes','megadrive','gba']);
function renderSystems(cores){
const box=$('#systems');box.replaceChildren();for(const x of RGSystems){
 const card=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=x.name+' · '+x.year;
 const ready=validated.has(x.id)&&cores.includes(x.core);
 p.textContent=x.id==='nes'?'Moteur JSNES inclus · jeu original et import ROM autorisée':x.id==='neogeo'?'GnGeo natif expérimental : Ctrl+clic sur René Gamer. FinalBurn Neo non validé.':validated.has(x.id)?(ready?'Noyau facultatif détecté · diagnostic en laboratoire réussi':'Noyau facultatif non installé'):x.native?'Candidat natif non intégré : '+x.native:'Recherche / non pris en charge';
 card.append(h,p);if(x.id==='nes'){const a=document.createElement('a');a.textContent='Jouer à Interception 8 bits';a.href='nes.html';card.append(a)}else if(ready){const a=document.createElement('a');a.textContent='Importer un jeu autorisé';a.href='play.html?system='+encodeURIComponent(x.id);card.append(a)}box.append(card)
}}
renderSystems([]);async function library(){try{const r=await fetch('vendor/manifest.json');if(r.ok){const m=await r.json();if(m.version==='4.2.3'&&Array.isArray(m.cores))renderSystems(m.cores)}}catch{}}
library();
const home=$('#homebrew');for(const game of RGGames.games){const card=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p'),b=document.createElement('button');h.textContent=game.name;p.textContent=game.description+' · CHIP-8 · MIT';b.textContent='Jouer maintenant';b.dataset.game=game.id;b.onclick=()=>{$('#chip').click();gameSelect.value=game.id;showDescription();start(game.bytes)};card.append(h,p,b);home.append(card)}
{const card=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p'),b=document.createElement('button');h.textContent='René Mini';p.textContent='Animal virtuel original · MIT';b.textContent='Jouer maintenant';b.onclick=()=>$('#pet').click();card.append(h,p,b);home.append(card)}

{const card=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p'),a=document.createElement('a');h.textContent='René — Interception 8 bits';p.textContent='Jeu NES NROM original · MIT · moteur JSNES embarqué';a.textContent='Jouer maintenant';a.href='nes.html';card.append(h,p,a);home.append(card)}
