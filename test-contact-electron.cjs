'use strict';
const {app,BrowserWindow,ipcMain,session}=require('electron');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),assert=require('node:assert/strict');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'rene-contact-ci-')));
app.commandLine.appendSwitch('use-fake-device-for-media-stream');
app.commandLine.appendSwitch('disable-gpu');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(fn,ms=20000)=>{const end=Date.now()+ms;while(Date.now()<end){const v=await fn();if(v)return v;await wait(100)}throw new Error('Timed out')};
const timer=setTimeout(()=>{console.error('Contact smoke test timeout');app.exit(1)},60000);
app.whenReady().then(async()=>{
 require('./rw-connect.cjs').install({app,BrowserWindow,ipcMain,session});
 const caller=new BrowserWindow({show:false,webPreferences:{preload:path.join(__dirname,'test-contact-preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false}});
 await caller.loadFile(path.join(__dirname,'index.html'));
 assert.equal(await caller.webContents.executeJavaScript('window.contactTest.open()'),true);
 const contact=await until(()=>BrowserWindow.getAllWindows().find(w=>w!==caller));
 await until(async()=>{try{return await contact.webContents.executeJavaScript("document.readyState==='complete' && !!document.querySelector('#bNew') && !!window.Trystero")}catch{return false}});
 const outcome=await contact.webContents.executeJavaScript(`(async()=>{
  const ids=['bTheme','bJoin','bNew','bAudio','bVideo','bInvite','cMic','cCam','cScr','cEnd'];
  if(!ids.every(id=>document.getElementById(id)))throw Error('Missing controls');
  document.getElementById('bTheme').click();document.getElementById('bTheme').click();
  const stream=await navigator.mediaDevices.getUserMedia({video:true,audio:true});
  try{return {audio:stream.getAudioTracks().length,video:stream.getVideoTracks().length}}finally{stream.getTracks().forEach(t=>t.stop())}
 })()`);
 assert.equal(outcome.audio,1);assert.equal(outcome.video,1);
 console.log('PASS: Electron Contact window + original UI controls + synthetic camera and microphone');
 clearTimeout(timer);app.exit(0);
}).catch(e=>{console.error(e);clearTimeout(timer);app.exit(1)});
