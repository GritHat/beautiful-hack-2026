// FarmaScudo – server dell'app e centro di controllo per famiglie e organizzazioni.
// Nessuna dipendenza. Uso: node scripts/serve.mjs [porta] [--host 0.0.0.0] [--cert file.pem --key file.pem]
//
//  - file statici: app/, extension/ (scaricabile), demo/ (pagine di prova)
//  - API (/api/*):
//      configurazione iniziale del gruppo, collegamento dei dispositivi con codice/QR (scadenza 15 minuti),
//      token per dispositivo e ruoli (amministratore, chi riceve gli avvisi, persona protetta),
//      eventi in tempo reale (SSE), lista nera condivisa che impara dai blocchi, analisi per client leggeri.
import { createServer as http } from 'node:http';
import { createServer as https } from 'node:https';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { networkInterfaces } from 'node:os';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const arg = k => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1]; };
const PORT = +args.find(a => /^\d+$/.test(a)) || 8080;
const HOST = arg('host') || '127.0.0.1';
const TLS = arg('cert') && arg('key') ? { cert: readFileSync(arg('cert')), key: readFileSync(arg('key')) } : null;
const STATE_FILE = join(ROOT, 'hub-data', 'state.json');

// Motore condiviso (lo stesso di app, estensione e servizio di sistema)
const require = createRequire(import.meta.url);
for (const f of ['data/data.js', 'core/products.js', 'core/engine.js', 'core/education.js', 'core/offers.js', 'core/report.js']) require(join(ROOT, f));
const F = globalThis.FarmaScudo, REPORT = globalThis.FarmaScudoReport;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4',
  '.sh': 'text/plain; charset=utf-8', '.ps1': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.zip': 'application/zip' };

/* ------------------------------------------------------------ stato persistente */
let state = { group: null, devices: [], pairs: {}, events: [], learned: [] };
try { state = { ...state, ...JSON.parse(await readFile(STATE_FILE, 'utf8')) }; } catch { /* primo avvio */ }
state.learned = (state.learned || []).filter(h => F.learnable(h));
F.addToBlocklist(state.learned);
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(async () => { await mkdir(join(ROOT, 'hub-data'), { recursive: true }); await writeFile(STATE_FILE, JSON.stringify(state, null, 1), { mode: 0o600 }); }, 200); };

const clients = new Set();
function broadcast(type, data) { for (const c of clients) c.res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`); }

function lanUrls() {
  if (HOST === '127.0.0.1' || HOST === 'localhost') return [];
  const out = [];
  for (const list of Object.values(networkInterfaces())) for (const n of list || []) if (n.family === 'IPv4' && !n.internal) out.push(`${TLS ? 'https' : 'http'}://${n.address}:${PORT}`);
  return out;
}

const memberOf = id => state.group?.members?.find(m => m.id === id);
const roleOf = dev => memberOf(dev?.member)?.role || 'member';
const canAdmin = dev => roleOf(dev) === 'admin';
const canWatch = dev => ['admin', 'guardian'].includes(roleOf(dev));
const publicDevice = d => ({ id: d.id, name: d.name, os: d.os, type: d.type, member: d.member, lastSeen: d.lastSeen, stats: d.stats, version: d.version, created: d.created });
function policyFor(memberId) {
  const m = memberOf(memberId);
  return m ? { member: m.id, name: m.name, role: m.role, age: m.age, policy: m.policy, unlock: m.unlock, notifyDanger: m.notifyDanger, notifyWarning: m.notifyWarning, simple: m.simple, share: m.share }
    : { policy: 'standard', unlock: 'self', notifyDanger: false, simple: false, share: false };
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
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
function auth(req, url) {
  const tok = (req.headers.authorization || '').replace(/^Bearer /, '') || url.searchParams.get('token') || '';
  const d = state.devices.find(x => same(x.token, tok));
  if (d) d.lastSeen = Date.now();
  return d || null;
}
function newDevice(b, member) {
  const dev = { id: 'dev-' + randomBytes(4).toString('hex'), token: randomBytes(24).toString('hex'), name: String(b.name || 'Dispositivo').slice(0, 60),
    os: ['windows', 'mac', 'linux', 'android', 'iphone'].includes(b.os) ? b.os : 'linux', type: ['app', 'agent', 'extension'].includes(b.type) ? b.type : 'app',
    member, created: Date.now(), lastSeen: Date.now(), stats: { scanned: 0, blocked: 0, warned: 0, misleading: 0 }, version: String(b.version || '').slice(0, 20) };
  state.devices.push(dev); save();
  broadcast('devices', {});
  return dev;
}
const sanitizeGroup = g => ({
  mode: ['personal', 'family', 'org'].includes(g.mode) ? g.mode : 'personal', name: String(g.name || '').slice(0, 80),
  members: (g.members || []).slice(0, 200).map(m => ({ id: String(m.id).slice(0, 20), name: String(m.name || '').slice(0, 60), age: m.age, role: ['admin', 'guardian', 'member'].includes(m.role) ? m.role : 'member',
    color: String(m.color || '').slice(0, 9), policy: m.policy, unlock: m.unlock, notifyDanger: !!m.notifyDanger, notifyWarning: !!m.notifyWarning, simple: !!m.simple, share: !!m.share,
    contacts: m.contacts, phone: String(m.phone || '').slice(0, 30) })),
});

// Un sito di vendita bloccato per contenuto viene aggiunto alla lista nera condivisa (mai social, chat o siti autorizzati).
const NEVER_LEARN = /(^|\.)(facebook|instagram|tiktok|youtube|whatsapp|telegram|google|bing|duckduckgo|wikipedia|amazon|ebay|subito|vinted|x|twitter|threads|reddit|salute\.gov|aifa\.gov|gov)\.\w+$/;
function learn(ev) {
  const host = F.hostOf(ev.ad.url || '');
  if (!F.learnable(host) || ev.result?.level !== 'danger' || ev.ad.kind !== 'web' || NEVER_LEARN.test(host) || state.learned.includes(host)) return;
  state.learned.push(host); F.addToBlocklist([host]); save();
  broadcast('blocklist', { add: [host] });
}

async function api(req, res, url) {
  const path = url.pathname;
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE' }); return res.end(); }
  try {
    if (path === '/api/hello') {
      const local = /^(::1|127\.|::ffff:127\.)/.test(req.socket.remoteAddress || '');
      // Il percorso sul disco serve solo a chi usa questo computer (istruzioni per installare estensione e servizio)
      return json(res, 200, { app: 'farmascudo-hub', version: '1.1', setup: !!state.group, lan: lanUrls(), https: !!TLS, ...(local ? { root: ROOT.replace(/\/$/, '') } : {}) });
    }

    // Prima configurazione: crea il gruppo e registra questo dispositivo come amministratore.
    if (path === '/api/setup' && req.method === 'POST') {
      if (state.group) return json(res, 409, { error: 'Il centro di controllo è già configurato: collega questo dispositivo con un codice.' });
      const b = await body(req);
      const g = sanitizeGroup(b.group || {});
      const admin = g.members.find(m => m.role === 'admin');
      if (!admin) return json(res, 400, { error: 'manca l\'amministratore' });
      state.group = g;
      const dev = newDevice(b.device || {}, admin.id);
      save();
      return json(res, 200, { device: { ...publicDevice(dev), token: dev.token }, group: state.group, policy: policyFor(admin.id) });
    }

    // Collegamento di un nuovo dispositivo (app sul telefono, servizio di sistema, estensione) con il codice.
    if (path === '/api/devices/register' && req.method === 'POST') {
      const b = await body(req);
      const code = String(b.code || '').replace(/\D/g, '');
      const pair = state.pairs[code];
      if (!pair || pair.expires < Date.now()) return json(res, 403, { error: 'Codice di collegamento non valido o scaduto. Generane uno nuovo dal centro di controllo.' });
      delete state.pairs[code];
      const dev = newDevice(b, pair.member);
      return json(res, 200, { device: { ...publicDevice(dev), token: dev.token }, policy: policyFor(dev.member), blocklist: F.blocklist, group: canWatch(dev) ? state.group : null });
    }

    if (path === '/api/analyze' && req.method === 'POST') { const b = await body(req); return json(res, 200, REPORT.build(b, b.policy ? { policy: b.policy } : {})); }
    if (path === '/api/blocklist') return json(res, 200, { domains: F.blocklist, learned: state.learned });

    // --- da qui serve un dispositivo collegato
    const dev = auth(req, url);
    if (!dev) return json(res, 401, { error: 'Dispositivo non collegato' });

    if (path === '/api/me') {
      // Chi non amministra vede solo il tipo di protezione e sé stesso (non le altre persone del gruppo)
      const g = state.group;
      const mine = canWatch(dev) ? g : g && { mode: g.mode, name: g.name, members: g.members.filter(m => m.id === dev.member) };
      return json(res, 200, { device: publicDevice(dev), policy: policyFor(dev.member), role: roleOf(dev), group: mine });
    }
    if (path === '/api/group' && req.method === 'GET') return canWatch(dev) ? json(res, 200, state.group) : json(res, 403, { error: 'non autorizzato' });
    if (path === '/api/group' && req.method === 'PUT') {
      if (!canAdmin(dev)) return json(res, 403, { error: 'Solo chi amministra può cambiare le regole' });
      const g = sanitizeGroup(await body(req));
      if (!g.members.some(m => m.role === 'admin')) return json(res, 400, { error: 'Serve almeno un amministratore' });
      state.group = g;
      state.devices = state.devices.filter(d => memberOf(d.member));
      save(); broadcast('group', {});
      return json(res, 200, { ok: true });
    }
    if (path === '/api/pair' && req.method === 'POST') {
      if (!canAdmin(dev)) return json(res, 403, { error: 'Solo chi amministra può collegare nuovi dispositivi' });
      const b = await body(req);
      if (!memberOf(b.member)) return json(res, 400, { error: 'persona sconosciuta' });
      let code; do code = String(randomInt(100000, 1000000)); while (state.pairs[code]);
      for (const [c, p] of Object.entries(state.pairs)) if (p.expires < Date.now()) delete state.pairs[c];
      state.pairs[code] = { member: b.member, expires: Date.now() + 15 * 60e3 }; save();
      return json(res, 200, { code, expires: state.pairs[code].expires, lan: lanUrls() });
    }
    if (path === '/api/devices' && req.method === 'GET') return canWatch(dev) ? json(res, 200, state.devices.map(publicDevice)) : json(res, 403, { error: 'non autorizzato' });
    const del = path.match(/^\/api\/devices\/([\w-]+)$/);
    if (del && req.method === 'DELETE') {
      if (!canAdmin(dev) && dev.id !== del[1]) return json(res, 403, { error: 'non autorizzato' });
      state.devices = state.devices.filter(d => d.id !== del[1]); save(); broadcast('devices', {});
      return json(res, 200, { ok: true });
    }
    if (path === '/api/heartbeat' && req.method === 'POST') {
      const b = await body(req);
      if (b.stats) dev.stats = b.stats;
      save();
      return json(res, 200, { policy: policyFor(dev.member), blocklist: F.blocklist });
    }
    if (path === '/api/events' && req.method === 'POST') {
      const b = await body(req);
      const p = policyFor(dev.member);
      // Privacy: il testo arriva al centro solo se la persona lo condivide (o è minorenne); altrimenti solo l'esito.
      const shared = p.share || p.age === 'child';
      const ad = { title: String(b.ad?.title || '').slice(0, 200), text: String(b.ad?.text || '').slice(0, 4000), url: String(b.ad?.url || '').slice(0, 500), channel: String(b.ad?.channel || ''), kind: String(b.ad?.kind || ''), source: String(b.ad?.source || dev.name).slice(0, 80) };
      const r = b.result || {};
      const result = { level: r.level, score: r.score, kind: r.kind, verdict: String(r.verdict || ''), reasons: (r.reasons || []).slice(0, 5).map(String), product: r.product ? String(r.product).slice(0, 300) : '' };
      const ev = { id: randomBytes(6).toString('hex'), time: Date.now(), deviceId: dev.id, member: dev.member, shared, ad: shared ? ad : { ...ad, title: '', text: '', url: ad.kind === 'web' ? ad.url : '' }, result };
      state.events = [ev, ...state.events].slice(0, 500);
      if (result.level === 'danger') dev.stats.blocked++; else if (result.level === 'warning') dev.stats.warned++;
      dev.stats.scanned++;
      learn({ ad, result });
      save();
      broadcast('event', ev);
      return json(res, 200, { ok: true });
    }
    if (path === '/api/events' && req.method === 'GET') return canWatch(dev) ? json(res, 200, state.events.slice(0, 200)) : json(res, 200, state.events.filter(e => e.deviceId === dev.id).slice(0, 100));
    if (path === '/api/stream') {
      if (!canWatch(dev)) return json(res, 403, { error: 'non autorizzato' });
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'Access-Control-Allow-Origin': '*' });
      res.write('retry: 3000\n\n');
      const c = { res, dev };
      clients.add(c);
      const ping = setInterval(() => res.write(': ping\n\n'), 25000);
      req.on('close', () => { clients.delete(c); clearInterval(ping); });
      return;
    }
    if (path === '/api/reset' && req.method === 'POST') {
      if (!canAdmin(dev)) return json(res, 403, { error: 'non autorizzato' });
      state = { group: null, devices: [], pairs: {}, events: [], learned: [] }; save(); broadcast('group', {});
      return json(res, 200, { ok: true });
    }
    return json(res, 404, { error: 'non trovato' });
  } catch (e) {
    return json(res, 400, { error: 'richiesta non valida' });
  }
}

async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/')) return api(req, res, url);
  const p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (p === '/') { res.writeHead(302, { Location: '/app/' }); return res.end(); }
  if (/^\/(hub-data|node_modules|\.git)/.test(p)) { res.writeHead(404); return res.end(); }
  let f = join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try {
    if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
    res.end(await readFile(f));
  } catch { res.writeHead(404); res.end('Non trovato'); }
}

(TLS ? https(TLS, handler) : http(handler)).listen(PORT, HOST, () => {
  const base = `${TLS ? 'https' : 'http'}://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`;
  console.log(`FarmaScudo – centro di controllo\n  Apri l'app:            ${base}/app/`);
  for (const u of lanUrls()) console.log(`  Dalla rete locale:     ${u}/app/   (telefoni e altri computer)`);
  if (!lanUrls().length) console.log('  Solo da questo computer. Per collegare telefoni e altri PC: npm run start:lan');
  console.log(state.group ? `  Gruppo: ${state.group.name || state.group.mode} · ${state.devices.length} dispositivi collegati` : '  Primo avvio: apri l\'app e premi "Proteggi questo dispositivo"');
});
