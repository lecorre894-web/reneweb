import http from 'node:http';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {WebSocketServer,WebSocket} from 'ws';
import {groupStore} from './groups.mjs';
import {randomBytes} from 'node:crypto';
const base=fileURLToPath(new URL('./public/',import.meta.url));
const port=Number(process.env.PORT||8787),rooms=new Map(),ttl=3600000;
const bounded=(name,def,max)=>{const n=Number(process.env[name]||def);if(!Number.isSafeInteger(n)||n<1||n>max)throw Error('Invalid '+name);return n};
const maxSockets=bounded('MAX_SOCKETS',80,200),maxRooms=bounded('MAX_ROOMS',24,100);
const origin=process.env.PUBLIC_ORIGIN||'http://localhost:'+port;
const groups=groupStore(process.env.GROUP_DB||fileURLToPath(new URL('./data/groups.json',import.meta.url)));
const iceServers=process.env.ICE_SERVERS_JSON?JSON.parse(process.env.ICE_SERVERS_JSON):[];
if(!Array.isArray(iceServers))throw Error('Invalid ICE config');
const types={'/':'index.html','/style.css':'style.css','/app.js':'app.js','/avatar.js':'avatar.js'};
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Permissions-Policy','camera=(self), microphone=(self), geolocation=()');res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self' "+origin.replace(/^http/,'ws')+"; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
 if(req.method!=='GET'){res.writeHead(405);return res.end()}
 const path=new URL(req.url,origin).pathname;
 if(path==='/health'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true,service:'rene-connect',available:rooms.size<maxRooms&&wss.clients.size<maxSockets,rooms:rooms.size,maxRooms}))}
 if(path==='/config'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({iceServers,publicOrigin:origin}))}
 if(!Object.hasOwn(types,path)){res.writeHead(404);return res.end('Not found')}
 try{const name=types[path];res.setHeader('Content-Type',mime[name.split('.').at(-1)]);res.end(await fs.readFile(base+name))}catch{res.writeHead(500);res.end()}
});
const wss=new WebSocketServer({noServer:true,maxPayload:65536,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{if(req.url!=='/signal'||req.headers.origin!==origin||wss.clients.size>=maxSockets){socket.destroy();return}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))});
const send=(ws,obj)=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj))};
const uid=()=>randomBytes(12).toString('base64url');
function removeRoom(r,reason='Salon fermé'){rooms.delete(r.id);for(const w of [...r.members.values(),...r.waiting.values()]){send(w,{type:'ended',reason});w.close(1000,'room closed')}}
function announce(r){for(const [id,w] of r.members)send(w,{type:'roster',peers:[...r.members.keys()].filter(x=>x!==id),limit:r.limit})}
function admit(r,id){const w=r.waiting.get(id);if(!w||r.members.size>=r.limit)return false;r.waiting.delete(id);clearTimeout(w.joinTimer);r.members.set(id,w);send(w,{type:'admitted',id,limit:r.limit,work:r.work,title:r.title||null,permanent:!!r.permanent});for(const [other,p] of r.members)if(other!==id){send(p,{type:'peer',id,offer:true});send(w,{type:'peer',id:other,offer:false})}announce(r);return true}
wss.on('connection',ws=>{
 let room=null,id=uid(),quota=0,windowStart=Date.now();const idle=setTimeout(()=>{if(!room)ws.close(1008,'join required')},15000);
 ws.on('error',()=>{});
 ws.on('message',raw=>{try{
  if(Date.now()-windowStart>10000){quota=0;windowStart=Date.now()}if(++quota>200){ws.close(1008,'rate limit');return}
  const msg=JSON.parse(raw.toString());
  if(!room){
   if((msg.type==='group-create'||msg.type==='group-open')&&rooms.size<maxRooms){let g;if(msg.type==='group-create'){g=groups.create(msg.title)}else{if(!groups.own(msg.token,msg.key)){send(ws,{type:'error',message:'Accès organisateur refusé.'});return}g={token:msg.token,key:msg.key,title:groups.get(msg.token).title}}if(rooms.has(g.token)){send(ws,{type:'error',message:'Groupe déjà ouvert.'});return}room={id:g.token,host:id,members:new Map([[id,ws]]),waiting:new Map(),limit:4,work:true,title:g.title,permanent:true,expires:Date.now()+ttl};rooms.set(g.token,room);clearTimeout(idle);send(ws,{type:'created',token:g.token,id,limit:4,work:true,permanent:true,title:g.title,ownerKey:g.key});return}
   if(msg.type==='create'&&rooms.size<maxRooms){const token=randomBytes(24).toString('base64url');room={id:token,host:id,members:new Map([[id,ws]]),waiting:new Map(),limit:msg.group===true?4:2,work:msg.work===true&&msg.group===true,expires:Date.now()+ttl};rooms.set(token,room);clearTimeout(idle);send(ws,{type:'created',token,id,limit:room.limit,work:room.work})}
   else if(msg.type==='join'&&typeof msg.token==='string'&&/^[A-Za-z0-9_-]{32}$/.test(msg.token)){const r=rooms.get(msg.token);if(!r&&groups.get(msg.token)){send(ws,{type:'error',message:'Groupe permanent fermé. Réessayez lorsque l’organisateur ouvre le groupe.'});return}if(!r||r.expires<Date.now()||r.members.size+r.waiting.size>=r.limit){send(ws,{type:'error',message:'Invitation indisponible ou salon complet.'});return}room=r;r.waiting.set(id,ws);clearTimeout(idle);ws.joinTimer=setTimeout(()=>{r.waiting.delete(id);send(ws,{type:'ended',reason:'Délai de réponse dépassé'});ws.close(1000,'timeout');send(r.members.get(r.host),{type:'withdraw',id})},120000);send(ws,{type:'waiting',id});send(r.members.get(r.host),{type:'incoming',id})}
   else send(ws,{type:'error',message:'Créer ou rejoindre un salon.'});return
  }
  if(room.expires<Date.now()){ws.close(1008,'expired');return}
  if(!room.members.has(id))return;
  if(msg.type==='group-delete'&&id===room.host&&room.permanent&&groups.remove(room.id,msg.key)){removeRoom(room,'Groupe supprimé');return}
  if((msg.type==='accept'||msg.type==='reject')&&id===room.host&&typeof msg.id==='string'){if(msg.type==='accept'){if(!admit(room,msg.id))send(ws,{type:'withdraw',id:msg.id})}else{const w=room.waiting.get(msg.id);if(w){room.waiting.delete(msg.id);clearTimeout(w.joinTimer);send(w,{type:'ended',reason:'Invitation refusée'});w.close(1000,'declined')}}return}
  if(['offer','answer','ice'].includes(msg.type)){const valid=msg.type==='ice'?msg.candidate&&typeof msg.candidate.candidate==='string':msg.description?.type===msg.type&&typeof msg.description.sdp==='string';if(valid&&msg.to!==id&&room.members.has(msg.to)){const payload=msg.type==='ice'?{candidate:msg.candidate}:{description:msg.description};send(room.members.get(msg.to),{type:msg.type,from:id,...payload})}}
 }catch{send(ws,{type:'error',message:'Message invalide.'})}});
 ws.on('close',()=>{clearTimeout(idle);clearTimeout(ws.joinTimer);if(!room||!rooms.has(room.id))return;if(room.waiting.delete(id)){send(room.members.get(room.host),{type:'withdraw',id});return}if(!room.members.delete(id))return;if(id===room.host){removeRoom(room);return}for(const w of room.members.values())send(w,{type:'peer-left',id});announce(room)});
});
setInterval(()=>{for(const r of rooms.values())if(r.expires<Date.now())removeRoom(r,'Invitation expirée')},30000).unref();
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('RENE_CONNECT '+origin));
