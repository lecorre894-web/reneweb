'use strict';
function setting(k,v){if(k==='gain')return [1,2,4].includes(v);if(k==='image')return [0,1,2].includes(v);if(k==='quality')return Number.isInteger(v)&&v>=-1&&v<40;return ['pico','warm','live','youtube'].includes(k)&&typeof v==='boolean'}
function mediaMode(m){return m?.kind==='yt'?'yt':m?.kind==='tv'||m?.kind==='radio'?'tv':null}
function safeLogo(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
module.exports={setting,mediaMode,safeLogo};
