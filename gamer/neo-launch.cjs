/* Optional GnGeo launch: only through explicit trusted browser-toolbar interaction. */
'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
function args(rom,data){
 const name=path.basename(rom,'.zip');
 if(!/^[a-z0-9_][a-z0-9_.-]{0,80}$/i.test(name)||name.startsWith('-')||!/^gngeo_data\.zip$/i.test(path.basename(data)))throw Error('ROM ou données GnGeo invalides');
 return ['-b','soft','--scale','3','--system','home','-i',path.dirname(rom),'-d',data,name];
}
async function launch(win,{dialog,spawn}){
 if(process.platform!=='win32')return 'Ce lanceur est prévu pour Windows.';
 const question=await dialog.showMessageBox(win,{type:'info',buttons:['Annuler','Choisir les fichiers'],defaultId:0,cancelId:0,title:'Neo Geo — moteur externe',message:'Lancer GnGeo installé séparément ?',detail:'Choisis uniquement un exécutable de confiance et des données/ROM autorisées. Le programme externe possède ses propres réglages et sauvegardes. Il ne fonctionne pas dans la session privée du navigateur.'});if(question.response!==1)return '';
 async function choose(title,ext){const r=await dialog.showOpenDialog(win,{title,properties:['openFile'],filters:[{name:ext.toUpperCase(),extensions:[ext]}]});return r.canceled?null:r.filePaths[0]}
 const exe=await choose('Choisis ngdevkit-gngeo.exe ou gngeo.exe','exe');if(!exe)return '';
 if(!/^(?:ngdevkit-)?gngeo\.exe$/i.test(path.basename(exe))||!(await fs.stat(exe)).isFile())throw Error('Exécutable GnGeo attendu');
 const rom=await choose('Choisis le jeu Neo Geo autorisé (ZIP)','zip');if(!rom)return '';
 const data=await choose('Choisis gngeo_data.zip compatible avec ce jeu','zip');if(!data)return '';
 if(!(await fs.stat(rom)).isFile()||!(await fs.stat(data)).isFile())throw Error('Fichiers invalides');
 const argv=args(rom,data);
 const child=spawn(exe,argv,{cwd:path.dirname(exe),shell:false,detached:true,stdio:'ignore',windowsHide:false});
 await new Promise((ok,fail)=>{child.once('spawn',ok);child.once('error',fail)});child.unref();return '';
}
module.exports={args,launch};
