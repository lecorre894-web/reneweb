/* René Web: enrich the existing WordBook TV metadata with exact matching public
 * IPTV playlist channel IDs. A website is never treated as a playable stream.
 * This is a catalog snapshot, not an individual playback verification. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dir = 'media';
const output = dir + '/tv-playable.json';
const MAX_BYTES = 8 * 1024 * 1024;
const input = 'https://iptv-org.github.io/iptv/index.m3u';
function valid(v) {
  try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; }
  catch { return ''; }
}
const entries = new Map();
for (const file of readdirSync(dir).filter(x=>/^(francophone|[A-Z]{2})-tv\.json$/.test(x)).sort()) {
  const data = JSON.parse(readFileSync(dir+'/'+file,'utf8'));
  if (!Array.isArray(data)) throw Error('Format WordBook TV invalide: '+file);
  for (const x of data) {
    if (!x || typeof x.id !== 'string' || !x.id.startsWith('tv:') || typeof x.name !== 'string') continue;
    const id = x.id.slice(3).toLowerCase();
    if (!entries.has(id)) entries.set(id,x);
  }
}
const r = await fetch(input, {signal:AbortSignal.timeout(60000)});
if (!r.ok || !r.body) throw Error('IPTV-org HTTP '+r.status);
let size = 0;
const chunks = [];
for await (const chunk of r.body) {
  size += chunk.length;
  if (size > 32*1024*1024) throw Error('Playlist trop grande');
  chunks.push(chunk);
}
const playlist = Buffer.concat(chunks).toString('utf8');
if (!/^\s*#EXTM3U/i.test(playlist)) throw Error('Playlist invalide');
let current=null;
const result = new Map();
for (const line of playlist.split(/\r?\n/)) {
  const s=line.trim();
  if (s.startsWith('#EXTINF')) {
    const id=(s.match(/tvg-id="([^"]*)"/i)?.[1]||'').split('@')[0].toLowerCase();
    const meta=entries.get(id);
    current=meta && !/\bradio="(?:true|1|yes)"/i.test(s) && !/group-title="(?:Radio|Radios|Audio)"/i.test(s)
      ? {id,meta,logo:valid(s.match(/tvg-logo="([^"]*)"/i)?.[1]||'')} : null;
  } else if (s && !s.startsWith('#')) {
    const url=valid(s);
    if (current && url) {
      const {id,meta,logo}=current;
      let c=result.get(id);
      if (!c) {
        c={id:meta.id.slice(3),n:meta.name,u:url,f:logo,cc:meta.country||'',g:meta.categories?.[0]||'Général',alt:[url]};
        result.set(id,c);
      } else if (!c.alt.includes(url) && c.alt.length<12) c.alt.push(url);
    }
    current=null;
  }
}
const channels=[...result.values()];
if (channels.length < 500) throw Error('Catalogue TV incomplet: '+channels.length);
try {
  const prior=JSON.parse(readFileSync(output,'utf8'));
  if (Array.isArray(prior.channels) && channels.length < prior.channels.length * .9)
    throw Error('Protection du dernier catalogue TV: '+channels.length+' / '+prior.channels.length);
} catch(e) { if (e.code!=='ENOENT') throw e; }
const json=JSON.stringify({v:1,source:'WordBook + IPTV-org',genere:new Date().toISOString(),total:channels.length,channels});
if (Buffer.byteLength(json)>MAX_BYTES) throw Error('Catalogue TV > 8 Mio');
writeFileSync(output,json);
console.log('WordBook TV:',channels.length,'canaux liés à des flux HTTPS référencés (lecture non testée).');
