// FarmaScudo – server della demo e centro di controllo (hub) per famiglie e organizzazioni.
// Nessuna dipendenza. Uso: node scripts/serve.mjs [porta] [--host 0.0.0.0]
//
//  - file statici: app/, demo/, extension/
//  - API del centro di controllo (/api/*): gruppo e regole, collegamento dei dispositivi con codice,
//    battito dei servizi di sistema (agent), eventi in tempo reale (SSE), analisi per client leggeri.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const PORT = +args.find(a => /^\d+$/.test(a)) || 8080;
const HOST = args.includes('--host') ? args[args.indexOf('--host') + 1] : '127.0.0.1';
const STATE_FILE = join(ROOT, 'hub-data', 'state.json');

// Motore condiviso (lo stesso di app, estensione e agent)
const require = createRequire(import.meta.url);
for (const f of ['data/data.js', 'core/products.js', 'core/engine.js', 'core/education.js', 'core/offers.js']) require(join(ROOT, f));
const F = globalThis.FarmaScudo, EDU = globalThis.FarmaScudoEdu, PRICES = globalThis.FarmaScudoPrices;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4', '.sh': 'text/plain; charset=utf-8', '.ps1': 'text/plain; charset=utf-8' };

/* ------------------------------------------------------------ stato persistente */
let state = { group: null, devices: [], pairs: {}, events: [] };
try { state = { ...state, ...JSON.parse(await readFile(STATE_FILE, 'utf8')) }; } catch { /* primo avvio */ }
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(async () => { await mkdir(join(ROOT, 'hub-data'), { recursive: true }); await writeFile(STATE_FILE, JSON.stringify(state, null, 1)); }, 300); };

const clients = new Set();
function broadcast(type, data) { for (const res of clients) res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`); }

const publicDevice = d => ({ id: d.id, name: d.name, os: d.os, member: d.member, lastSeen: d.lastSeen, stats: d.stats, version: d.version });
function policyFor(memberId) {
  const m = state.group?.members?.find(x => x.id === memberId);
  return m ? { member: m.id, name: m.name, age: m.age, policy: m.policy, unlock: m.unlock, notifyDanger: m.notifyDanger, notifyWarning: m.notifyWarning, simple: m.simple, share: m.share }
    : { policy: 'standard', unlock: 'self', notifyDanger: false, simple: false, share: false };
}

/** Analisi completa: rischio, verifica del prodotto, sensibilizzazione, confronto prezzi. */
function fullAnalysis(ad, policy = {}) {
  const r = F.analyze(ad, { policy: policy.policy });
  return {
    level: r.level, action: r.action, score: r.score, verdict: r.verdict, kind: r.kind, kindLabel: r.kindLabel, pharma: r.pharma,
    reasons: r.signals.slice(0, 5).map(s => ({ id: s.id, label: s.label, detail: s.detail, source: s.source.label })),
    positives: r.positives.map(p => p.label), drugs: r.drugs.map(d => d.name),
    product: r.inspection && r.inspection.products.length ? r.inspection : null,
    education: r.level === 'danger' ? EDU.educate(r, { simple: policy.simple, audience: policy.age }) : null,
    prices: PRICES.compare(ad, r),
  };
}

/* --------------------------------------------------------------------- utilità */
async function body(req) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > 1e6) throw new Error('too large'); chunks.push(c); }
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}
function json(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
const auth = (req, id) => { const d = state.devices.find(x => x.id === id); return d && req.headers.authorization === 'Bearer ' + d.token ? d : null; };

async function api(req, res, path) {
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT' }); return res.end(); }
  const m = path.match(/^\/api\/devices\/([\w-]+)\/heartbeat$/);
  try {
    if (path === '/api/hello') return json(res, 200, { app: 'farmascudo-hub', version: '1.0', devices: state.devices.length, group: !!state.group });
    if (path === '/api/group' && req.method === 'GET') return json(res, 200, state.group);
    if (path === '/api/group' && req.method === 'PUT') { state.group = await body(req); save(); broadcast('group', {}); return json(res, 200, { ok: true }); }
    if (path === '/api/devices' && req.method === 'GET') return json(res, 200, state.devices.map(publicDevice));
    if (path === '/api/pair' && req.method === 'POST') {
      const { code, member } = await body(req);
      if (!/^\d{6}$/.test(code || '')) return json(res, 400, { error: 'codice non valido' });
      state.pairs[code] = { member, expires: Date.now() + 24 * 3600e3 }; save();
      return json(res, 200, { ok: true });
    }
    if (path === '/api/devices/register' && req.method === 'POST') {
      const b = await body(req);
      const pair = b.code && state.pairs[b.code];
      if (b.code && (!pair || pair.expires < Date.now())) return json(res, 403, { error: 'Codice di collegamento non valido o scaduto' });
      if (b.code) delete state.pairs[b.code];
      const dev = { id: 'dev-' + randomBytes(4).toString('hex'), token: randomBytes(16).toString('hex'), name: String(b.name || 'Dispositivo').slice(0, 60),
        os: ['windows', 'mac', 'linux', 'android', 'iphone'].includes(b.os) ? b.os : 'linux', member: pair?.member || b.member || state.group?.me || null,
        lastSeen: Date.now(), stats: { scanned: 0, blocked: 0 }, version: String(b.version || '') };
      state.devices.push(dev); save();
      broadcast('devices', {});
      return json(res, 200, { id: dev.id, token: dev.token, policy: policyFor(dev.member), blocklist: F.blocklist });
    }
    if (m && req.method === 'POST') {
      const dev = auth(req, m[1]); if (!dev) return json(res, 401, { error: 'non autorizzato' });
      const b = await body(req);
      dev.lastSeen = Date.now(); dev.stats = b.stats || dev.stats; save();
      return json(res, 200, { policy: policyFor(dev.member), blocklist: F.blocklist });
    }
    if (path === '/api/events' && req.method === 'POST') {
      const b = await body(req);
      const dev = auth(req, b.deviceId); if (!dev) return json(res, 401, { error: 'non autorizzato' });
      const p = policyFor(dev.member);
      // Privacy: il testo arriva al centro solo se la persona lo condivide; altrimenti solo tipo e categoria.
      const ad = { title: String(b.ad?.title || '').slice(0, 200), text: String(b.ad?.text || '').slice(0, 4000), url: b.ad?.url || '', channel: b.ad?.channel || '', kind: b.ad?.kind || '', source: String(b.ad?.source || dev.name).slice(0, 80) };
      const shared = p.share || p.age === 'child';
      const r = b.result || {};
      const result = { level: r.level, score: r.score, kind: r.kind, verdict: String(r.verdict || ''), reasons: (r.reasons || []).slice(0, 5).map(String), product: r.product ? String(r.product) : '' };
      const ev = { time: Date.now(), deviceId: dev.id, shared, ad: shared ? ad : { ...ad, title: '', text: '', url: '' }, result };
      state.events = [ev, ...state.events].slice(0, 200); dev.lastSeen = Date.now(); save();
      broadcast('event', ev);
      return json(res, 200, { ok: true });
    }
    if (path === '/api/events' && req.method === 'GET') return json(res, 200, state.events.slice(0, 50));
    if (path === '/api/analyze' && req.method === 'POST') { const b = await body(req); return json(res, 200, fullAnalysis(b, b.policy ? { policy: b.policy } : {})); }
    if (path === '/api/stream') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'Access-Control-Allow-Origin': '*' });
      res.write('retry: 3000\n\n');
      clients.add(res);
      const ping = setInterval(() => res.write(': ping\n\n'), 25000);
      req.on('close', () => { clients.delete(res); clearInterval(ping); });
      return;
    }
    return json(res, 404, { error: 'non trovato' });
  } catch (e) {
    return json(res, 400, { error: 'richiesta non valida' });
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) return api(req, res, url.pathname);
  const p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (p === '/') { res.writeHead(302, { Location: '/app/' }); return res.end(); }
  if (p.startsWith('/hub-data')) { res.writeHead(404); return res.end(); }
  let f = join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try {
    if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
    res.end(await readFile(f));
  } catch { res.writeHead(404); res.end('Non trovato'); }
}).listen(PORT, HOST, () => {
  const base = `http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`;
  console.log(`FarmaScudo\n  App:                 ${base}/app/\n  Pagine di prova:     ${base}/demo/\n  Centro di controllo: ${base}/api/hello`);
  console.log(`  Collega un dispositivo: node agent/farmascudo-agent.mjs --hub ${base} --name "PC di casa"`);
  if (HOST === '127.0.0.1') console.log('  (solo da questo computer: usa --host 0.0.0.0 per i dispositivi della rete di casa o dell\'ufficio)');
});
