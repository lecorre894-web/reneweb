'use strict';
(()=>{
 const button=document.createElement('button');button.id='bMultiEngine';button.textContent='Moteurs';button.title='Comparer les moteurs dans des fenêtres séparées';
 const anchor=document.getElementById('bConnect');if(!anchor||document.getElementById('bMultiEngine'))return;anchor.after(button);
 button.onclick=async()=>{
  if(document.getElementById('rwMultiPanel'))return;
  const dialog=document.createElement('dialog');dialog.id='rwMultiPanel';
  dialog.style.cssText='background:#111821;color:#e8f2fb;border:1px solid #4a6a8c;border-radius:12px;padding:20px;max-width:90vw;width:580px';
  dialog.innerHTML='<h2>Moteurs de navigation</h2><p>René Chromium Turbo reste le moteur des onglets. Les autres moteurs ouvrent une fenêtre indépendante, avec leurs propres protections et profils. Aucune session René Web n’est transférée.</p><label for="rwMultiAddress">Adresse à ouvrir explicitement</label><input id="rwMultiAddress" type="url" value="https://fast.com/fr/" style="width:100%;margin:8px 0;padding:8px"><div id="rwMultiButtons" style="display:grid;gap:8px"></div><p id="rwMultiStatus" role="status"></p><button id="rwMultiClose">Fermer</button>';
  document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.querySelector('#rwMultiClose').onclick=()=>dialog.close();dialog.showModal();
  const status=dialog.querySelector('#rwMultiStatus'),list=dialog.querySelector('#rwMultiButtons');
  try{
   const engines=await window.RWMultiEngine.status();
   if(!engines.length){status.textContent='Indisponible en zone sensible.';return;}
   for(const engine of engines){
    const b=document.createElement('button');b.textContent=engine.label+(engine.available?' — ouvrir':' — à installer');b.disabled=!engine.available;
    b.onclick=async()=>{b.disabled=true;try{const r=await window.RWMultiEngine.open(engine.id,dialog.querySelector('#rwMultiAddress').value);status.textContent=r.message;}catch(e){status.textContent='Échec : '+e.message;}finally{b.disabled=false}};
    list.append(b);
   }
  }catch(e){status.textContent='Moteurs indisponibles : '+e.message;}
 };
})();
