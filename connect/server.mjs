import http from 'node:http';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {WebSocketServer,WebSocket} from 'ws';
import {randomBytes} from 'node:crypto';
const base=fileURLToPath(new URL('./public/',import.meta.url));
const port=Number(process.env.PORT||8787),rooms=new Map(),ttl=3600000;
const origin=process.env.PUBLIC_ORIGIN||'http://localhost:'+port;
const iceServers=process.env.ICE_SERVERS_JSON?JSON.parse(process.env.ICE_SERVERS_JSON):[];
if(!Array.isArray(iceServers))throw Error('Invalid ICE config');
const types={'/':'index.html','/style.css':'style.css','/app.js':'app.js','/avatar.js':'avatar.js'};
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Permissions-Policy','camera=(self), microphone=(self), geolocation=()');res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self' "+origin.replace(/^http/,'ws')+"; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
 if(req.method!=='GET'){res.writeHead(405);return res.end()}
 const path=new URL(req.url,origin).pathname;
 if(path==='/config'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({iceServers,publicOrigin:origin}))}
 if(!Object.hasOwn(types,path)){res.writeHead(404);return res.end('Not found')}
 try{const name=types[path];res.setHeader('Content-Type',mime[name.split('.').at(-1)]);res.end(await fs.readFile(base+name))}catch{res.writeHead(500);res.end()}
});
const wss=new WebSocketServer({noServer:true,maxPayload:65536,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{if(req.url!=='/signal'||req.headers.origin!==origin||wss.clients.size>=200){socket.destroy();return}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))});
const send=(ws,obj)=>{if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj))};
wss.on('connection',ws=>{
 let room=null,role=null,quota=0,windowStart=Date.now();const idle=setTimeout(()=>{if(!room)ws.close(1008,'join required')},15000);
 ws.on('error',()=>{});
 ws.on('message',raw=>{try{
  if(Date.now()-windowStart>10000){quota=0;windowStart=Date.now()}if(++quota>200){ws.close(1008,'rate limit');return}
  const msg=JSON.parse(raw.toString());
  if(!room){
   if(msg.type==='create'&&rooms.size<100){const id=randomBytes(24).toString('base64url');room={id,host:ws,guest:null,expires:Date.now()+ttl};rooms.set(id,room);role='host';send(ws,{type:'created',token:id});clearTimeout(idle)}
   else if(msg.type==='join'&&typeof msg.token==='string'&&/^[A-Za-z0-9_-]{32}$/.test(msg.token)){const r=rooms.get(msg.token);if(!r||r.expires<Date.now()||r.guest||r.host.readyState!==WebSocket.OPEN){send(ws,{type:'error',message:'Invitation indisponible ou déjà utilisée.'});return}room=r;role='guest';r.guest=ws;clearTimeout(idle);send(ws,{type:'joined'});send(r.host,{type:'peer',role:'host'});send(ws,{type:'peer',role:'guest'})}
   else send(ws,{type:'error',message:'Créer ou rejoindre un salon.'});return
  }
  if(room.expires<Date.now()){ws.close(1008,'expired');return}
  if(['offer','answer','ice'].includes(msg.type)){const valid=msg.type==='ice'?msg.candidate&&typeof msg.candidate.candidate==='string':msg.description?.type===msg.type&&typeof msg.description.sdp==='string';if(valid)send(role==='host'?room.guest:room.host,msg)}
 }catch{send(ws,{type:'error',message:'Message invalide.'})}});
 ws.on('close',()=>{clearTimeout(idle);if(!room)return;rooms.delete(room.id);const other=role==='host'?room.guest:room.host;send(other,{type:'left'});other?.close(1000,'room closed')});
});
setInterval(()=>{for(const r of rooms.values())if(r.expires<Date.now()){rooms.delete(r.id);r.host.close(1000,'expired');r.guest?.close(1000,'expired')}},30000).unref();
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('RENE_CONNECT '+origin));
