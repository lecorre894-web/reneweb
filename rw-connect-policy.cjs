'use strict';
const STORE='https://apps.microsoft.com/detail/9pm4md5dl8g0';
function origin(input,{local=false}={}){const u=new URL(String(input));if(u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('Adresse de serveur invalide');if(u.protocol!=='https:'&&!(local&&u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('HTTPS requis');return u.origin}
function invite(input,allowed,{local=false}={}){const u=new URL(String(input));if(u.username||u.password||u.search||u.pathname!=='/'||u.origin!==origin(allowed,{local})||!/^[A-Za-z0-9_-]{32}$/.test(u.hash.slice(1)))throw Error('Lien de groupe non valide pour ce serveur');return u.href}
module.exports={STORE,origin,invite};
