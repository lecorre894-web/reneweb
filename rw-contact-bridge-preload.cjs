'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('RWContactBridge',{biper:()=>ipcRenderer.invoke('rw-biper-from-contact')});
