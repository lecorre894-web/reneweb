/* René Gamer native Windows launcher. MIT. Not included in Store edition. */
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),{execFile}=require('node:child_process'),{promisify}=require('node:util');
const exec=promisify(execFile);
const library=require('./rom-library.cjs');
const RELEASE=Object.freeze({version:'v148',url:'https://github.com/ares-emulator/ares/releases/download/v148/ares-windows-x64.zip',size:64799819,sha256:'fa97958e1d359e3fe254353f87b6508f2762a959d7eb264c69965ad002037298'});
const ENGINES=Object.freeze([
 {name:'ares — consoles rétro',exe:/^ares\.exe$/i,source:'https://github.com/ares-emulator/ares/releases/tag/v148'},
 {name:'PCSX2 — PlayStation 2',exe:/^pcsx2(?:-qt)?(?:-x64(?:-avx2)?)?\.exe$/i,source:'https://pcsx2.net/'},
 {name:'RPCS3 — PlayStation 3',exe:/^rpcs3\.exe$/i,source:'https://rpcs3.net/'},
 {name:'PPSSPP — PlayStation Portable',exe:/^PPSSPPWindows(?:64)?\.exe$/i,source:'https://www.ppsspp.org/'},
 {name:'Vita3K — PlayStation Vita',exe:/^vita3k\.exe$/i,source:'https://vita3k.org/'},
 {name:'xemu — Xbox',exe:/^xemu\.exe$/i,source:'https://xemu.app/'},
 {name:'Xenia — Xbox 360',exe:/^xenia(?:_canary)?\.exe$/i,source:'https://xenia.jp/'},
 {name:'shadPS4 — PlayStation 4 (expérimental)',exe:/^shadps4(?:-qt)?\.exe$/i,source:'https://github.com/shadps4-emu/shadPS4'}
]);
const ROM_EXT=['a26','nes','fc','fds','gb','gbc','gba','sfc','smc','md','gen','bin','sms','gg','ngp','ngc','zip','cue','chd','iso','rom','msx','ws','wsc','pce','n64','z64','v64'];
function aresArgs(rom){if(!rom)return [];if(!path.win32.isAbsolute(rom)||!ROM_EXT.includes(path.win32.extname(rom).slice(1).toLowerCase()))throw Error('Chemin ou format de jeu non autorisé');return [rom]}
async function findExe(dir,depth=0){if(depth>4)return null;for(const e of await fs.readdir(dir,{withFileTypes:true})){if(e.isFile()&&/^ares\.exe$/i.test(e.name))return path.join(dir,e.name);if(e.isDirectory()){const p=await findExe(path.join(dir,e.name),depth+1);if(p)return p}}return null}
async function installAres(root){
 await fs.mkdir(root,{recursive:true});const target=path.join(root,'ares-'+RELEASE.version);
 try{const p=await findExe(target);if(p)return p}catch(e){if(e.code!=='ENOENT')throw e}
 const stage=await fs.mkdtemp(path.join(root,'.ares-install-'));
 try{
  const response=await fetch(RELEASE.url,{redirect:'follow',signal:AbortSignal.timeout(180000)});
  if(!response.ok||!response.body)throw Error('Téléchargement officiel indisponible : '+response.status);
  const bytes=[];let total=0;for await(const chunk of response.body){total+=chunk.byteLength;if(total>RELEASE.size)throw Error('Archive plus grande que prévu');bytes.push(Buffer.from(chunk))}
  const zip=Buffer.concat(bytes);if(total!==RELEASE.size||crypto.createHash('sha256').update(zip).digest('hex')!==RELEASE.sha256)throw Error('Intégrité SHA-256 incorrecte');
  const archive=path.join(stage,'ares.zip'),dest=path.join(stage,'files');await fs.writeFile(archive,zip);await fs.mkdir(dest);
  await exec('powershell.exe',['-NoProfile','-NonInteractive','-Command','Expand-Archive -LiteralPath $env:RG_ZIP -DestinationPath $env:RG_DIR -ErrorAction Stop'],{env:{...process.env,RG_ZIP:archive,RG_DIR:dest},windowsHide:true,timeout:180000});
  const exe=await findExe(dest);if(!exe)throw Error('ares.exe absent de l’archive vérifiée');
  await fs.rename(dest,target);return path.join(target,path.relative(dest,exe));
 }finally{await fs.rm(stage,{recursive:true,force:true})}
}
async function choose(win,dialog,title,extensions){const r=await dialog.showOpenDialog(win,{title,properties:['openFile'],filters:[{name:'Fichiers autorisés',extensions}]});return r.canceled?null:r.filePaths[0]}
async function start(exe,argv,spawn){const child=spawn(exe,argv,{cwd:path.dirname(exe),shell:false,detached:true,stdio:'ignore',windowsHide:false});await new Promise((ok,fail)=>{child.once('spawn',ok);child.once('error',fail)});child.unref()}
async function launch(win,{dialog,spawn,shell,root}){
 if(process.platform!=='win32')return 'Ce lanceur est prévu pour Windows.';
 const q=await dialog.showMessageBox(win,{title:'René Gamer — moteurs Windows',type:'info',message:'Choisir un moteur',detail:'Les jeux et BIOS doivent être autorisés. Les moteurs externes s’exécutent dans leur propre fenêtre, avec leurs réglages et sauvegardes. Aucun lancement en zone sensible.',buttons:['Annuler',...ENGINES.map(x=>x.name),'Bibliothèque de jeux libres'],defaultId:0,cancelId:0,noLink:true});
 if(!q.response)return '';
 if(q.response===ENGINES.length+1){
  const selection=await dialog.showMessageBox(win,{type:'info',title:'René Gamer — jeux libres',message:'Mega Drive / Genesis : choisir un jeu',detail:'Six créations MIT de Luis Montes. Téléchargement officiel vérifié par SHA-256, puis exécution locale dans ares. Aucun jeu commercial.',buttons:['Annuler',...library.catalog.map(g=>g.title),'Télécharger les six jeux','Ouvrir les sources officielles'],defaultId:0,cancelId:0,noLink:true});
  if(!selection.response)return '';
  if(selection.response===library.catalog.length+2){await shell.openExternal('https://github.com/monteslu/retro-homebrew-games/releases/tag/build-27');return ''}
  const all=selection.response===library.catalog.length+1,selected=all?library.catalog:[library.catalog[selection.response-1]];
  if(!selected[0])return 'Sélection invalide';
  const confirm=await dialog.showMessageBox(win,{type:'question',title:'Installation des jeux libres',message:all?'Télécharger les six ROM (786 432 octets) ?':'Télécharger '+selected[0].title+' (128 Kio) ?',detail:'Licence MIT ; source officielle et contrôle SHA-256. Les fichiers restent disponibles localement.',buttons:['Annuler','Télécharger'],defaultId:0,cancelId:0});
  if(confirm.response!==1)return '';
  const games=[];for(const g of selected)games.push(await library.installGame(root,g.file));
  if(all){await shell.openPath(path.dirname(games[0]));return ''}
  let exe=null;try{exe=await findExe(path.join(root,'ares-'+RELEASE.version))}catch(e){if(e.code!=='ENOENT')throw e}
  if(!exe){const d=await dialog.showMessageBox(win,{type:'question',title:'ares v148',message:'Installer le moteur officiel ares pour jouer ?',detail:'Téléchargement de 64,8 Mo avec SHA-256 vérifié. Le binaire upstream peut être non signé.',buttons:['Annuler','Installer et jouer'],defaultId:0,cancelId:0});if(d.response!==1)return '';exe=await installAres(root)}
  await start(exe,['--system','Mega Drive',...aresArgs(games[0])],spawn);return '';
 }
 const engine=ENGINES[q.response-1];if(!engine)return 'Moteur inconnu';
 let exe=null;
 if(q.response===1){
  const target=path.join(root,'ares-'+RELEASE.version);try{exe=await findExe(target)}catch(e){if(e.code!=='ENOENT')throw e}
  if(!exe){const d=await dialog.showMessageBox(win,{type:'question',title:'Installation ares v148',message:'Télécharger le moteur officiel (64,8 Mo) ?',detail:'Archive GitHub officielle, version fixe et SHA-256 vérifié. Le binaire Windows upstream peut être non signé. Installation dans les données locales de René Web, sans administrateur.',buttons:['Annuler','Installer ares','Choisir ares.exe déjà installé'],defaultId:0,cancelId:0});
   if(d.response===0)return '';if(d.response===1)exe=await installAres(root);else exe=await choose(win,dialog,'Choisir ares.exe',['exe'])}
  if(!exe)return '';if(!engine.exe.test(path.basename(exe))||!(await fs.stat(exe)).isFile())throw Error('ares.exe attendu');
  const d=await dialog.showMessageBox(win,{type:'question',title:'René Gamer — ares',message:'Ouvrir ares ou choisir un jeu ?',detail:'Atari 2600, NES, Game Boy, Game Boy Color, GBA, SNES, Mega Drive, Master System, Game Gear, Neo Geo, PlayStation et autres systèmes pris en charge en amont. Pour certains systèmes, configurez le firmware légal dans ares.',buttons:['Annuler','Ouvrir le moteur','Choisir un jeu'],defaultId:0,cancelId:0});
  if(!d.response)return '';let rom=null;if(d.response===2){rom=await choose(win,dialog,'Choisir une ROM ou image de jeu autorisée',ROM_EXT);if(!rom)return '';if(!(await fs.stat(rom)).isFile())throw Error('Jeu introuvable')}
  await start(exe,aresArgs(rom),spawn);return '';
 }
 const d=await dialog.showMessageBox(win,{title:engine.name,type:'question',message:'Ce moteur doit être installé séparément.',detail:'Utilisez uniquement la distribution officielle. René Web ouvre le moteur natif ; le choix du jeu, le BIOS et les réglages se font dans celui-ci.',buttons:['Annuler','Choisir le moteur installé','Ouvrir le site officiel'],defaultId:0,cancelId:0});
 if(d.response===2){await shell.openExternal(engine.source);return ''}if(d.response!==1)return '';
 exe=await choose(win,dialog,'Choisir l’exécutable officiel de '+engine.name,['exe']);if(!exe)return '';
 if(!engine.exe.test(path.basename(exe))||!(await fs.stat(exe)).isFile())throw Error('Nom d’exécutable inattendu');
 await start(exe,[],spawn);return '';
}
module.exports={RELEASE,ENGINES,ROM_EXT,aresArgs,installAres,start,launch};
