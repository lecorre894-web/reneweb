const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('RW',{cherche:(q,m)=>ipcRenderer.invoke('cherche',q,m),baisses:L=>ipcRenderer.send('baisses',L),https:v=>ipcRenderer.send('https',v),raz:id=>ipcRenderer.send('raz',id),
 surBloque:f=>ipcRenderer.on('bloque',(e,id,n)=>f(id,n)),surDl:f=>ipcRenderer.on('dl',(e,d)=>f(d)),surOuvre:f=>ipcRenderer.on('ouvre',(e,u)=>f(u)),
 robot:(mode,mo)=>ipcRenderer.send('robot',mode,mo),robotStop:()=>ipcRenderer.send('robot-stop'),surRobot:f=>ipcRenderer.on('robot-ligne',(e,l)=>f(l)),surRobotFin:f=>ipcRenderer.on('robot-fin',()=>f()),
 photosListe:()=>ipcRenderer.invoke('photos-liste'),photosBing:()=>ipcRenderer.invoke('photos-bing'),photoPerso:()=>ipcRenderer.invoke('photo-perso'),photoSuppr:f=>ipcRenderer.invoke('photo-suppr',f),traduire:t=>ipcRenderer.invoke('traduire',t),idmListe:()=>ipcRenderer.invoke('idm-liste'),idmAjout:u=>ipcRenderer.invoke('idm-ajout',u),idmAction:(id,a)=>ipcRenderer.invoke('idm-action',id,a),idmNcx:n=>ipcRenderer.invoke('idm-ncx',n),idmLim:v=>ipcRenderer.invoke('idm-lim',v),surIdm:f=>ipcRenderer.on('idm',(e,l)=>f(l)),surIdmNeuf:f=>ipcRenderer.on('idm-neuf',(e,id)=>f(id)),ia:(m,mod)=>ipcRenderer.invoke('ia',m,mod)});

/*v6.0*/contextBridge.exposeInMainWorld('RWN',{preco:u=>ipcRenderer.send('rw-preco',u),pisteurs:L=>ipcRenderer.invoke('rw-pisteurs',L)});

/*v6.6*/contextBridge.exposeInMainWorld('RWM',{maj:()=>ipcRenderer.invoke('rw-maj')});

/*v6.11*/contextBridge.exposeInMainWorld('RWC',{ciel:()=>ipcRenderer.invoke('rw-ciel')});

/*v6.17*/contextBridge.exposeInMainWorld('RWX',{metrics:()=>ipcRenderer.invoke('rw-metrics')});

/*v6.18*/contextBridge.exposeInMainWorld('RWE',{lance:mo=>ipcRenderer.send('essaim',mo),stop:()=>ipcRenderer.send('essaim-stop')});

/*v6.19*/contextBridge.exposeInMainWorld('RWB',{vide:()=>ipcRenderer.invoke('rw-banc-vide')});

/*v6.25*/contextBridge.exposeInMainWorld('RWT',{lit:()=>ipcRenderer.invoke('rw-tuiles-lit'),met:n=>ipcRenderer.invoke('rw-tuiles-met',n)});

/*v6.26*/contextBridge.exposeInMainWorld('RWFil',{threads:()=>ipcRenderer.invoke('rw-threads')});

/*v6.28*/contextBridge.exposeInMainWorld('RWCa',{taille:()=>ipcRenderer.invoke('rw-cache')});

/*v7.0*/contextBridge.exposeInMainWorld('RWR',{lit:u=>ipcRenderer.invoke('rw-reserve-lit',u),n:()=>ipcRenderer.invoke('rw-reserve-n'),exporte:()=>ipcRenderer.send('rw-reserve-export')});

/*v7.2*/contextBridge.exposeInMainWorld('RWW',{url:()=>ipcRenderer.invoke('rw-wb'),maj:()=>ipcRenderer.send('rw-wb-maj')});

/*v8.4*/contextBridge.exposeInMainWorld('RWZ',{lit:()=>ipcRenderer.invoke('rw-zs-lit'),met:o=>ipcRenderer.invoke('rw-zs-met',o),vide:()=>ipcRenderer.invoke('rw-zs-vide')});try{if(ipcRenderer.sendSync('rw-zs-sync')){localStorage.removeItem('histo');localStorage.removeItem('rwOnglets')}}catch(e){}
/*v8.4 tor*/contextBridge.exposeInMainWorld('RWTor',{etat:()=>ipcRenderer.invoke('rw-tor-etat'),ouvre:u=>ipcRenderer.invoke('rw-tor-ouvre',u),choisir:()=>ipcRenderer.invoke('rw-tor-choisir')});

/* v8.6 */try{contextBridge.exposeInMainWorld('RWSystemLocale',ipcRenderer.sendSync('rw-intl-system'))}catch(e){}

contextBridge.exposeInMainWorld('RWConnect',{open:()=>ipcRenderer.invoke('rw-connect-launcher')});

/*v9.0.2*/contextBridge.exposeInMainWorld('RWIA',{consigne:()=>ipcRenderer.invoke('wb-ia-consigne'),importe:t=>ipcRenderer.invoke('wb-ia',t),local:q=>ipcRenderer.invoke('wb-ia-local',q),dossier:()=>ipcRenderer.invoke('wb-ia-dossier'),monde:()=>ipcRenderer.invoke('wb-ia-monde')});

contextBridge.exposeInMainWorld('RWBiperLauncher',{open:()=>ipcRenderer.invoke('rw-biper-open')});

/*v9.1.3*/contextBridge.exposeInMainWorld('RWFS',{before:(id,target)=>ipcRenderer.invoke('rw-media-fullscreen-before',id,target),select:id=>ipcRenderer.invoke('rw-media-fullscreen-select',id)});

contextBridge.exposeInMainWorld('RWEngine',{snapshot:()=>ipcRenderer.invoke('rw-engine-snapshot')});

contextBridge.exposeInMainWorld('RWMultiEngine',{status:()=>ipcRenderer.invoke('rw-multi-status'),open:(id,url)=>ipcRenderer.invoke('rw-multi-open',id,url)});

contextBridge.exposeInMainWorld('RWTurboPlus',{snapshot:()=>ipcRenderer.invoke('rw-turbo-plus'),youtubeState:()=>ipcRenderer.invoke('rw-youtube-continuity-state'),youtubeSet:on=>ipcRenderer.invoke('rw-youtube-continuity-set',on)});
