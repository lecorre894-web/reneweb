const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('contactTest',{open:()=>ipcRenderer.invoke('rw-connect-launcher')});
