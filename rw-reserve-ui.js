/* Explicit opt-in; playback never resumes without a user action. */
(()=>{'use strict';if(window.RWReserve||!window.RWReserveMath)return;
 const M=window.RWReserveMath,rate=new M.WindowRate();let hls=null,restore=null,active=false,v=null,key='',lastTime=null,bitrate=null,obs=null,ui=null,button=null,status=null,start=null,stop=null,goal=30;
 const tv=location.protocol==='file:'&&/\/webtv\.html$/.test(location.pathname);
 const watch=()=>{try{return tv||(/^(www|m)\.youtube\.com$/.test(location.hostname)&&location.pathname==='/watch')}catch{return false}};
 const video=()=>tv?document.querySelector('#lecteur'):document.querySelector('video.html5-main-video')||document.querySelector('video');
 const currentKey=()=>tv?'tv':location.href.split('#')[0];
 const set=(s)=>{if(status&&status.textContent!==s)status.textContent=s};
 const clock=s=>Number.isFinite(s)?Math.round(s)+' s':'non mesuré';
 function reset(){active=false;restore?.();restore=null;rate.reset();lastTime=null;bitrate=null;obs=null;if(ui)ui.hidden=true;if(button)button.setAttribute('aria-expanded','false')}
 function attachHls(h){restore?.();restore=null;hls=h;bitrate=null;obs=null;if(active&&h?.config)restore=M.tuneHls(h.config);
 if(!h)return;try{const E=h.constructor.Events;h.on(E.FRAG_LOADED,(_ev,d)=>{if(h!==hls||!active)return;const st=d?.stats||d?.frag?.stats;const n=st?.loaded,ms=st?.loading?.end-st?.loading?.start,dt=d?.frag?.duration;if(n>0&&ms>0&&dt>0&&d?.frag?.type==='main'){const b=n*8/dt,through=n*1000/ms;bitrate=bitrate===null?b:bitrate*.75+b*.25;obs=obs===null?through:obs*.75+through*.25}});h.on(E.DESTROYING,()=>{if(h===hls){restore?.();restore=null;hls=null;bitrate=null;obs=null}})}catch{}}
 function mount(){if(button?.isConnected)return;button=document.createElement('button');button.id='rwReserve12';button.type='button';button.textContent='Réserve 12 Ko/s';button.title='Précharger sans imposer de baisse de qualité';button.setAttribute('aria-expanded','false');
 button.style.cssText='font:13px system-ui;padding:7px 10px;border:1px solid #778899;border-radius:8px;background:#142b36;color:#fff;cursor:pointer;z-index:2147483640;';
 ui=document.createElement('section');ui.hidden=true;ui.setAttribute('aria-label','Réserve de lecture');ui.style.cssText='font:13px system-ui;max-width:330px;background:#14212aee;color:#fff;border:1px solid #8195a3;border-radius:10px;padding:12px;z-index:2147483640;box-shadow:0 2px 12px #0008;';
 const label=document.createElement('div');label.textContent='Préchargement différé · qualité du lecteur inchangée';ui.append(label);
 status=document.createElement('div');status.setAttribute('role','status');status.style.cssText='white-space:pre-line;margin:8px 0;line-height:1.5';ui.append(status);
 const controls=document.createElement('div');controls.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
 const btn=(t,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.style.cssText='font:13px system-ui;background:#263f4c;color:#fff;border:1px solid #8799a6;border-radius:5px;padding:6px;cursor:pointer';b.onclick=fn;controls.append(b);return b};
 start=btn('Précharger 30 s',()=>{v=video();if(!v||tv&&document.querySelector('#rwMediaStage')?.dataset.mode==='radio'){set('Aucune vidéo sélectionnée');return}if(!active){active=true;key=currentKey();rate.reset();lastTime=null;if(hls?.config)restore=M.tuneHls(hls.config)}v.pause();update()});
 btn('Lire maintenant',()=>{const el=video();if(!el)return;reset();el.play().catch(()=>{})});stop=btn('Fermer',reset);ui.append(controls);
 button.onclick=()=>{if(!ui.hidden){reset();return}ui.hidden=false;button.setAttribute('aria-expanded','true');set('Cliquez sur Précharger. La lecture reste en pause jusqu’à votre action. Le lecteur peut limiter sa réserve.');update()};
 relocate();
 }
 function relocate(){if(!button||!ui)return;const full=document.fullscreenElement;const locked=document.documentElement.dataset.rwFullscreenLock==='1';const target=full&&full.tagName!=='VIDEO'?full:locked&&tv?document.querySelector('#rwMediaStage'):document.body;if(!target)return;
 if(tv&&!full&&!locked){const row=document.querySelector('.barreA');if(row){if(button.parentElement!==row)row.append(button);button.style.position='static';if(ui.parentElement!==row)row.append(ui);ui.style.position='static';return}}
 if(button.parentElement!==target)target.append(button);if(ui.parentElement!==target)target.append(ui);button.style.position='fixed';button.style.right='14px';button.style.top='12px';ui.style.position='fixed';ui.style.right='14px';ui.style.top='52px';
 }
 function update(){if(!watch()){reset();if(button)button.hidden=true;return}mount();if(button)button.hidden=tv&&document.querySelector('#rwMediaStage')?.dataset.mode==='radio';if(ui?.hidden)return;relocate();const el=video();if(!el)return;
 if(active&&(el!==v||currentKey()!==key)){reset();return}
 if(active&&lastTime!==null&&Math.abs(el.currentTime-lastTime)>1.5)rate.reset();lastTime=el.currentTime;
 const b=M.ahead(el.buffered,el.currentTime),r=rate.sample(performance.now(),el.currentTime+b);
 const left=Number.isFinite(el.duration)?Math.max(0,el.duration-el.currentTime):null;
 const p=M.plan({buffer:b,ratio:r===null?null:r*.85,remaining:left,goal});
 const lines=['Réserve réelle : '+b.toFixed(1)+' / '+p.target.toFixed(1)+' s',p.ready?'Réserve prête — cliquez sur Lire maintenant.':'Réserve en cours ou limitée par le lecteur.'];
 if(r!==null)lines.push('Remplissage observé : '+r.toFixed(2)+' s de vidéo/s');
 if(p.wait!==null&&!p.ready)lines.push('Attente indicative : '+clock(p.wait));
 if(bitrate!==null){lines.push('Débit fragment observé : '+Math.round(bitrate/1000)+' kbit/s');lines.push('À 12 Ko/s : '+Math.round(M.budget(12000,bitrate)*100)+' % du débit de ce fragment (hors autres pistes et surcoûts)')}
 if(obs!==null)lines.push('Transfert fragment : '+(obs/1000).toFixed(1)+' Ko/s');
 if(active&&r===0&&b<p.target)lines.push('Le lecteur ne remplit plus le tampon. Lecture manuelle possible.');
 if(active&&!el.paused){reset();return}set(lines.join('\n'));
 }
 window.RWReserve={attachHls,reset,active:()=>active};document.addEventListener('fullscreenchange',relocate);document.addEventListener('rw-fullscreen-lock',relocate);window.addEventListener('pagehide',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 const init=()=>{if(watch())mount();setInterval(update,500)};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
