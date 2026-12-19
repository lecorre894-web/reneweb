/* René Web — robot « flux vérifiés » (9.4.8)
 * Rassemble les chaînes TV gratuites publiques (IPTV-org, Free-TV, TDTChannels,
 * Pluto TV, Samsung TV Plus, Plex, Roku via i.mjh.nz), TESTE chaque flux
 * (playlist HLS + premier segment) et publie media/tv-verifiees.json au même
 * format que tv-playable.json. Les chaînes déjà connues de WordBook sont
 * conservées même si le robot (serveur aux USA) ne peut pas les lire
 * (blocage géographique) : on ajoute, on ne supprime jamais.
 * Usage : node build-tv-verifiees.mjs   (dans le dossier de la branche wordbook-media-data)
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const OUT = 'media/tv-verifiees.json';
const BASE = 'media/tv-playable.json';
const SOURCES = [
  ['iptv-org', 'https://iptv-org.github.io/iptv/index.m3u'],
  ['iptv-org-pays', 'https://iptv-org.github.io/iptv/index.country.m3u'],
  ['free-tv', 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8'],
  ['tdtchannels', 'https://www.tdtchannels.com/lists/tv.m3u8'],
];
const CONCURRENCE = Number(process.env.RW_CONC || 40);
const DELAI = Number(process.env.RW_TIMEOUT || 15000);
// Découpage en parts testées en parallèle par GitHub (RW_PART=0..RW_PARTS-1), puis fusion (RW_MODE=fusion)
const PART = Number(process.env.RW_PART || 0), PARTS = Number(process.env.RW_PARTS || 1), MODE = process.env.RW_MODE || 'tout';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 ReneWeb/9.4.8';
const ISO = /^[A-Z]{2}$/;

export function urlPropre(v) {
  try {
    const u = new URL(String(v || '').trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    if (u.username || u.password) return '';
    if ([...u.searchParams.keys()].some(k => /token|signature|auth|^key$|password/i.test(k))) return '';
    return u.href;
  } catch { return ''; }
}

const attr = (line, name) => { const m = line.match(new RegExp(name + '="([^"]*)"', 'i')); return m ? m[1].trim() : ''; };

export function parseM3U(text, source) {
  const out = [];
  let info = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const name = line.slice(line.lastIndexOf(',') + 1).trim();
      const id = attr(line, 'tvg-id');
      const cc = (attr(line, 'tvg-country') || (id.match(/\.([a-z]{2})(?:@|$)/i) || [])[1] || '').toUpperCase().slice(0, 2);
      const grp = attr(line, 'group-title').split(';')[0];
      info = { id, n: name, f: attr(line, 'tvg-logo'), g: (source === 'free-tv' || source === 'iptv-org-pays') ? '' : grp, cc: ISO.test(cc) ? cc : '', source };
      continue;
    }
    if (line.startsWith('#')) continue;
    if (info) {
      const u = urlPropre(line);
      if (u && info.n && !/radio/i.test(info.g)) out.push({ ...info, u });
      info = null;
    }
  }
  return out;
}

async function lire(url, max, ms = DELAI, extra = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, ...extra }, redirect: 'follow', signal: AbortSignal.timeout(ms) });
  if (!r.ok || !r.body) { try { await r.body?.cancel(); } catch {} return { ok: false, status: r.status }; }
  const reader = r.body.getReader(); const parts = []; let n = 0;
  try { while (n < max) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.byteLength; } }
  finally { try { await reader.cancel(); } catch {} }
  return { ok: true, status: r.status, type: r.headers.get('content-type') || '', url: r.url, body: Buffer.concat(parts) };
}

/* Un flux est « vivant » si : playlist HLS valide -> (variante) -> premier segment lisible ;
 * ou flux direct (ts/mp4/flv) qui renvoie des octets vidéo. */
export async function teste(url) {
  try {
    const a = await lire(url, 262144);
    if (!a.ok) return false;
    const txt = a.body.toString('utf8', 0, Math.min(a.body.length, 262144));
    if (/^\s*#EXTM3U/.test(txt)) {
      let base = a.url, media = txt;
      if (/#EXT-X-STREAM-INF/i.test(txt)) {
        const v = txt.split(/\r?\n/).map(s => s.trim()).find(s => s && !s.startsWith('#'));
        if (!v) return false;
        base = new URL(v, base).href;
        const b = await lire(base, 262144);
        if (!b.ok) return false;
        media = b.body.toString('utf8');
        base = b.url;
        if (!/^\s*#EXTM3U/.test(media)) return false;
      }
      const seg = media.split(/\r?\n/).map(s => s.trim()).find(s => s && !s.startsWith('#'));
      if (!seg) return /#EXT-X-ENDLIST/i.test(media) ? false : /#EXTINF/i.test(media);
      const s = await lire(new URL(seg, base).href, 4096, DELAI, { Range: 'bytes=0-4095' });
      return s.ok && s.body.length > 0;
    }
    if (/html/i.test(a.type) || /^\s*</.test(txt)) return false;
    return a.body.length >= 1024 && /video|mpegurl|octet-stream|mp2t|flv/i.test(a.type || 'octet-stream');
  } catch { return false; }
}

async function pool(items, n, fn) {
  let i = 0, fini = 0; const t0 = Date.now();
  const worker = async () => { while (i < items.length) { const k = i++; items[k].ok = await fn(items[k]); fini++; if (fini % 1000 === 0) console.log(`  ${fini}/${items.length} testés (${Math.round((Date.now() - t0) / 1000)} s)`); } };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
}

const cle = c => (c.id ? c.id.toLowerCase().split('@')[0] : '') || c.n.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export async function main() {
  // 1. Sources
  const brut = [];
  for (const [nom, url] of SOURCES) {
    try {
      const r = await lire(url, 64 * 1024 * 1024, 90000);
      if (!r.ok) { console.log(`! ${nom} : HTTP ${r.status}`); continue; }
      const rows = parseM3U(r.body.toString('utf8'), nom);
      console.log(`+ ${nom} : ${rows.length} flux`);
      brut.push(...rows);
    } catch (e) { console.log(`! ${nom} : ${e.message}`); }
  }
  // Pays d'après index.country.m3u (group-title = pays) quand tvg-country manque
  const paysParUrl = new Map();
  for (const x of brut) if (x.source === 'iptv-org-pays' && x.cc) paysParUrl.set(x.u, x.cc);
  // 2. Dédoublonnage par URL
  const parUrl = new Map();
  for (const x of brut) {
    if (!parUrl.has(x.u)) parUrl.set(x.u, { ...x, cc: x.cc || paysParUrl.get(x.u) || '' });
    else { const y = parUrl.get(x.u); if (!y.cc && x.cc) y.cc = x.cc; if (!y.f && x.f) y.f = x.f; if ((!y.g || y.source === 'iptv-org-pays') && x.g && x.source !== 'iptv-org-pays') y.g = x.g; }
  }
  const tous = [...parUrl.values()].sort((x, y) => x.u < y.u ? -1 : 1);
  let vivants;
  if (MODE === 'fusion') {
    vivants = [];
    for (let i = 0; i < PARTS; i++) { try { vivants.push(...JSON.parse(readFileSync(`parts/part-${i}.json`, 'utf8'))); } catch (e) { console.log(`! part ${i} absente : ${e.message}`); } }
    console.log(`= fusion : ${vivants.length} flux vivants venant de ${PARTS} parts`);
  } else {
    const flux = tous.filter((_, i) => i % PARTS === PART);
    console.log(`= part ${PART + 1}/${PARTS} : ${flux.length} flux à tester sur ${tous.length} (concurrence ${CONCURRENCE}, délai ${DELAI} ms)`);
    await pool(flux, CONCURRENCE, x => teste(x.u));
    // 2e chance, plus doucement, pour les flux lents ou saturés
    const rate = flux.filter(x => !x.ok);
    console.log(`= 2e passage sur ${rate.length} flux (concurrence 16)`);
    await pool(rate, 16, x => teste(x.u));
    vivants = flux.filter(x => x.ok);
    console.log(`= ${vivants.length} flux vivants / ${flux.length}`);
    if (MODE === 'part') { mkdirSync('parts', { recursive: true }); writeFileSync(`parts/part-${PART}.json`, JSON.stringify(vivants)); console.log(`>> parts/part-${PART}.json`); return; }
  }
  // 4. Regroupement en chaînes (alt = flux de secours vivants)
  const chaines = new Map();
  for (const x of vivants) {
    const k = cle(x); if (!k) continue;
    const c = chaines.get(k);
    if (!c) chaines.set(k, { id: x.id || 'rw:' + k.replace(/\s+/g, '-'), n: x.n, u: x.u, f: urlPropre(x.f), cc: x.cc, g: (x.g || 'General').toLowerCase(), alt: [x.u], ok: 1 });
    else { if (c.alt.length < 12 && !c.alt.includes(x.u)) c.alt.push(x.u); if (!c.cc && x.cc) c.cc = x.cc; if (!c.f && x.f) c.f = urlPropre(x.f); }
  }
  // 5. Fusion avec le WordBook existant (on garde tout : jamais de suppression)
  let gardes = 0;
  if (existsSync(BASE)) {
    try {
      const old = JSON.parse(readFileSync(BASE, 'utf8'));
      for (const x of old.channels || []) {
        const k = cle(x); if (!k || !x.u) continue;
        const c = chaines.get(k);
        if (!c) { chaines.set(k, { ...x, ok: 0 }); gardes++; }
        else for (const u of [x.u, ...(x.alt || [])]) if (u && c.alt.length < 12 && !c.alt.includes(u)) c.alt.push(u);
      }
    } catch (e) { console.log('! base WordBook illisible : ' + e.message); }
  }
  const channels = [...chaines.values()].sort((a, b) => b.ok - a.ok || a.n.localeCompare(b.n));
  const verifies = channels.filter(c => c.ok).length;
  if (verifies < 1000) throw Error(`Seulement ${verifies} chaînes vérifiées : publication annulée`);
  mkdirSync('media', { recursive: true });
  const data = { v: 1, source: 'René Web robot : ' + SOURCES.map(s => s[0]).join(', ') + ' + WordBook', genere: new Date().toISOString(), total: channels.length, verifies, conserves: gardes, channels };
  writeFileSync(OUT, JSON.stringify(data));
  console.log(`>> ${OUT} : ${channels.length} chaînes (${verifies} vérifiées vivantes, ${gardes} conservées du WordBook)`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error(e); process.exit(1); });
