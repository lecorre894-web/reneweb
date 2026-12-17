// René Web — construit media/radios-5000.json depuis Radio Browser (gratuit, sans clé)
// 5000 radios jouables (lien de flux vérifié par Radio Browser) : France d'abord, puis le monde.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const MIROIRS = ['de1', 'de2', 'fi1', 'nl1', 'at1'].map(h => `https://${h}.api.radio-browser.info`);
const UA = 'ReneWeb-WordBook/1.0 (+https://lecorre894-web.github.io/reneweb/)';
const MAX = 5000, FR_MAX = 2000;
async function rb(chemin) {
  for (const m of MIROIRS) {
    try {
      const r = await fetch(m + chemin, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
      if (r.ok) return await r.json();
      console.error(m, 'HTTP', r.status);
    } catch (e) { console.error(m, e.message); }
  }
  throw new Error('Aucun miroir Radio Browser ne répond');
}
const q = 'hidebroken=true&order=clickcount&reverse=true&lastcheckok=1';
const fr = await rb(`/json/stations/search?${q}&countrycode=FR&limit=${FR_MAX}`);
const monde = await rb(`/json/stations/search?${q}&limit=8000`);
const vus = new Set(), sortie = [];
const propre = s => String(s || '').trim().slice(0, 120);
for (const s of [...fr, ...monde]) {
  if (sortie.length >= MAX) break;
  const u = s.url_resolved || s.url;
  if (!u || !/^https?:\/\//i.test(u) || s.lastcheckok !== 1) continue;
  const cle = s.stationuuid || u;
  if (vus.has(cle) || vus.has(u)) continue;
  vus.add(cle); vus.add(u);
  sortie.push({
    id: s.stationuuid, n: propre(s.name), u,
    h: s.homepage || '', f: s.favicon || '',
    cc: s.countrycode || '', c: propre(s.country),
    l: propre(s.language), t: propre(s.tags),
    codec: s.codec || '', br: Number(s.bitrate) || 0, clics: Number(s.clickcount) || 0
  });
}
if (sortie.length < 1000) throw new Error('Trop peu de radios (' + sortie.length + '), fichier non remplacé');
// Ne jamais dégrader le dernier catalogue complet si un miroir répond partiellement.
try {
  const prior = JSON.parse(readFileSync('media/radios-5000.json', 'utf8'));
  if (Array.isArray(prior.stations) && prior.stations.length > sortie.length)
    throw new Error('Catalogue partiel : ' + sortie.length + ' < ' + prior.stations.length);
} catch (e) { if (e.code !== 'ENOENT') throw e; }
mkdirSync('media', { recursive: true });
writeFileSync('media/radios-5000.json', JSON.stringify({
  v: 1, source: 'radio-browser.info', genere: new Date().toISOString(),
  total: sortie.length, france: sortie.filter(x => x.cc === 'FR').length, stations: sortie
}));
console.log('OK', sortie.length, 'radios dont', sortie.filter(x => x.cc === 'FR').length, 'françaises');
