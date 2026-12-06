'use strict';
const $=s=>document.querySelector(s),ctx=$('#screen').getContext('2d',{alpha:false});
let cpu=null,running=false,last=0,acc=0,timer=0,audio=null,osc=null,gain=null;
const keys={'1':1,'2':2,'3':3,'4':12,q:4,w:5,e:6,r:13,a:7,s:8,d:9,f:14,z:10,x:0,c:11,v:15,ArrowUp:2,ArrowDown:8,ArrowLeft:4,ArrowRight:6};
function sound(on){if(gain&&audio)gain.gain.setTargetAtTime(on?.035:0,audio.currentTime,.01)}
function initAudio(){try{if(!audio){audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain();gain.gain.value=0;osc.frequency.value=440;osc.connect(gain);gain.connect(audio.destination);osc.start()}audio.resume().catch(()=>{})}catch(e){}}
function draw(){if(!cpu||!cpu.dirty)return;ctx.fillStyle='#06120c';ctx.fillRect(0,0,64,32);ctx.fillStyle='#9bfda9';for(let i=0;i<2048;i++)if(cpu.pixels[i])ctx.fillRect(i%64,i>>6,1,1);cpu.dirty=false}
function start(bytes){try{cpu=new RGChip8.Chip8(bytes);running=true;acc=timer=0;last=performance.now();initAudio();draw();$('#screen').focus();$('#chipStatus').textContent='CHIP-8 actif — 600 instructions/s ciblées, timers 60 Hz'}catch(e){running=false;$('#chipStatus').textContent=e.message}}
function frame(t){const dt=Math.min(.1,Math.max(0,(t-last)/1000||0));last=t;if(cpu&&running){try{acc+=dt*600;timer+=dt*60;while(acc>=1){cpu.step();acc--}while(timer>=1){cpu.tick();timer--}draw();sound(cpu.sound>0)}catch(e){running=false;sound(false);$('#chipStatus').textContent=e.message}}else sound(false);requestAnimationFrame(frame)}requestAnimationFrame(frame);
$('#demo').onclick=()=>start(RGChip8.demo);
$('#rom').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size<1||f.size>3584){$('#chipStatus').textContent='ROM hors limites (3584 octets).';return}start(new Uint8Array(await f.arrayBuffer()))};
$('#pause').onclick=()=>{if(cpu)running=!running};$('#full').onclick=()=>$('#screen').requestFullscreen?.().catch(()=>{});
for(const k of [1,2,3,12,4,5,6,13,7,8,9,14,10,0,11,15]){const b=document.createElement('button');b.textContent=k.toString(16).toUpperCase();b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);cpu?.key(k,true)};b.onpointerup=b.onpointercancel=()=>cpu?.key(k,false);$('#keys').append(b)}
for(const [ev,on] of [['keydown',true],['keyup',false]])window.addEventListener(ev,e=>{if($('#chipPanel').hidden||!cpu||e.target?.tagName==='INPUT'||e.target?.tagName==='SELECT')return;const k=keys[e.key]??keys[e.key.toLowerCase()];if(k!==undefined){e.preventDefault();cpu.key(k,on)}});
window.addEventListener('blur',()=>{if(cpu)cpu.keys.fill(0)});
let pet;try{pet=JSON.parse(localStorage.getItem('rg-pet-v1'))}catch(e){}if(!RGPet.valid(pet))pet=RGPet.fresh();
function petDraw(){pet=RGPet.evolve(pet);const s=$('#stats');s.replaceChildren();for(const [k,l] of [['food','Satiété'],['joy','Joie'],['energy','Énergie'],['clean','Propreté']]){const d=document.createElement('div'),m=document.createElement('meter');m.min=0;m.max=100;m.value=pet[k];d.textContent=l+' : '+Math.round(pet[k])+' %';d.append(m);s.append(d)}$('#creature').textContent=pet.joy<25||pet.food<25?'🐥':'🐣';try{localStorage.setItem('rg-pet-v1',JSON.stringify(pet))}catch(e){}}
for(const b of document.querySelectorAll('[data-act]'))b.onclick=()=>{pet=RGPet.act(pet,b.dataset.act);petDraw()};
setInterval(petDraw,30000);petDraw();
for(const k of ['chip','pet','library'])$('#'+k).onclick=()=>{for(const p of ['chip','pet','library'])$('#'+p+'Panel').hidden=k!==p;if(k!=='chip'){running=false;if(cpu)cpu.keys.fill(0)}};
for(const x of RGSystems){const card=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=x.name+' · '+x.year;p.textContent=x.core?'Noyau WebAssembly à installer et valider : '+x.core:x.native?'Candidat natif non intégré : '+x.native:'Recherche / non pris en charge';card.append(h,p);if(x.core){const a=document.createElement('a');a.textContent='Importer un jeu autorisé';a.href='play.html?system='+encodeURIComponent(x.id);card.append(a)}$('#systems').append(card)}
