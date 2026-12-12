'use strict';
(()=>{const b=document.createElement('button');b.textContent='Turbo+';b.title='Diagnostic réseau, mémoire et vidéo';document.getElementById('bMultiEngine').after(b);b.onclick=()=>{
 if(document.getElementById('rwPlusPanel'))return;
 const d=document.createElement('dialog');d.id='rwPlusPanel';d.style.cssText='background:#111821;color:#e8f2fb;border:1px solid #4a6a8c;border-radius:12px;width:min(760px,90vw);max-height:85vh;overflow:auto';
 const h=document.createElement('h2');h.textContent='RENÉ TURBO MONITOR++';const p=document.createElement('pre');p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';const r=document.createElement('button');r.textContent='Mesurer';const c=document.createElement('button');c.textContent='Fermer';c.onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});
 r.onclick=async()=>{r.disabled=true;p.textContent='Mesure…';try{const x=await window.RWTurboPlus.snapshot();p.textContent=x?JSON.stringify(x,null,2):'Diagnostic indisponible (privé, sensible ou occupé)';}catch(e){p.textContent='Mesure indisponible : '+e.message}finally{r.disabled=false}};
 d.append(h,r,c,p);document.body.append(d);d.showModal();r.click();
};})();
