#!/usr/bin/env node
/*
 * FarmaScudo – servizio di sistema (demone) per Windows, macOS e Linux.
 *
 * Gira sempre in background (systemd / launchd / Utilità di pianificazione) e:
 *  - espone un'API locale su 127.0.0.1 usata dall'estensione del browser e dalle altre app
 *    per analizzare messaggi, video, inserzioni, annunci, prodotti;
 *  - controlla in automatico screenshot e testi salvati in una cartella (es. Screenshot):
 *    lettura del testo con Tesseract se installato, analisi del rischio e verifica del prodotto;
 *  - mostra notifiche di sistema con la spiegazione dei rischi;
 *  - modalità AUTONOMA (nessun account) oppure GESTITA: si collega al centro di controllo
 *    della famiglia o dell'organizzazione, riceve le regole e invia gli esiti.
 *
 * Uso:
 *   node agent/farmascudo-agent.mjs                              # autonomo
 *   node agent/farmascudo-agent.mjs --hub http://hub:8080 --code 123456 --name "PC di Anna"
 *   opzioni: --watch <cartella> --port 7878 --demo --once "<testo>" --no-notify
 */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { watch, existsSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { homedir, platform, hostname } from 'node:os';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
for (const f of ['data/data.js', 'core/products.js', 'core/engine.js', 'core/education.js', 'core/offers.js', 'core/samples.js']) require(join(ROOT, f));
const F = globalThis.FarmaScudo, EDU = globalThis.FarmaScudoEdu, PRICES = globalThis.FarmaScudoPrices;
const VERSION = '1.0.0';

/* ------------------------------------------------------------------ opzioni */
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const OS = { win32: 'windows', darwin: 'mac', linux: 'linux' }[platform()] || 'linux';
const CONF_DIR = process.env.FARMASCUDO_HOME || (OS === 'windows' ? join(process.env.APPDATA || homedir(), 'FarmaScudo') : OS === 'mac' ? join(homedir(), 'Library', 'Application Support', 'FarmaScudo') : join(homedir(), '.config', 'farmascudo'));
const CONF_FILE = join(CONF_DIR, 'agent.json');
const PORT = +opt('port', 7878);
const NOTIFY = !argv.includes('--no-notify');
const defaultWatch = [join(homedir(), 'Pictures', 'Screenshots'), join(homedir(), 'Immagini', 'Schermate'), join(homedir(), 'Desktop')].find(existsSync);

let conf = { hub: '', id: '', token: '', name: '', policy: { policy: 'standard' }, stats: { scanned: 0, blocked: 0, warned: 0, misleading: 0 } };
try { conf = { ...conf, ...JSON.parse(await readFile(CONF_FILE, 'utf8')) }; } catch { /* primo avvio */ }
if (opt('hub')) conf.hub = String(opt('hub')).replace(/\/$/, '');
if (opt('name')) conf.name = String(opt('name'));
conf.name ||= hostname();
const saveConf = async () => { await mkdir(CONF_DIR, { recursive: true }); await writeFile(CONF_FILE, JSON.stringify(conf, null, 2), { mode: 0o600 }); };

const log = (...a) => console.log(new Date().toLocaleTimeString('it-IT'), ...a);

/* ---------------------------------------------------------------- analisi */
function analyze(ad) {
  const r = F.analyze(ad, { policy: conf.policy.policy });
  const ins = r.inspection && r.inspection.products.length ? r.inspection : null;
  return {
    level: r.level, action: r.action, score: r.score, verdict: r.verdict, kind: r.kind, kindLabel: r.kindLabel, pharma: r.pharma,
    reasons: r.signals.slice(0, 5).map(s => s.label),
    product: ins && { declared: ins.declaredLabel, actual: ins.actualLabel, consistent: ins.consistent, summary: ins.summary,
      issues: ins.issues.map(i => ({ label: i.label, detail: i.detail })),
      items: ins.products.map(p => ({ name: p.name, type: p.typeLabel, approvedFor: p.approvedFor, proven: p.proven, notProven: p.notProven, side: p.side, warn: p.warn })) },
    education: r.level === 'danger' ? EDU.educate(r, { simple: conf.policy.simple, audience: conf.policy.age }) : null,
    prices: PRICES.compare(ad, r),
  };
}

async function handle(ad, origin) {
  const res = analyze(ad);
  conf.stats.scanned++;
  if (res.level === 'danger') conf.stats.blocked++;
  if (res.level === 'warning') conf.stats.warned++;
  if (res.product && !res.product.consistent) conf.stats.misleading++;
  const tag = res.level === 'danger' ? 'BLOCCATO' : res.level === 'warning' ? 'SOSPETTO' : 'ok';
  if (res.pharma) log(`[${origin}] ${tag} ${res.score}/100 · ${res.kindLabel || ad.channel || ''} · ${(ad.title || ad.text || '').slice(0, 60).replace(/\s+/g, ' ')}${res.product ? ` · prodotto: ${res.product.actual}${res.product.consistent ? '' : ' (descrizione ingannevole)'}` : ''}`);
  if (res.level === 'danger') notify('FarmaScudo ha bloccato un\'offerta pericolosa', `${res.reasons[0] || ''}. ${res.education?.risks[0] || ''}`);
  else if (res.product && !res.product.consistent) notify('FarmaScudo: prodotto descritto in modo ingannevole', `${res.product.issues[0].label}: ${res.product.issues[0].detail}`);
  else if (res.level === 'warning') notify('FarmaScudo: attenzione', `${res.reasons.slice(0, 2).join('. ')}. Chiedi al farmacista prima di comprare.`);
  if (conf.hub && conf.id && res.pharma && (res.level !== 'safe' || res.product)) {
    hub('/api/events', { deviceId: conf.id, ad: { title: ad.title, text: ad.text, url: ad.url, channel: ad.channel, kind: ad.kind, source: ad.source || origin },
      result: { level: res.level, score: res.score, kind: res.kind, verdict: res.verdict, reasons: res.reasons, product: res.product?.summary } }).catch(() => {});
  }
  return res;
}

/* ------------------------------------------------- notifiche di sistema */
function notify(title, body) {
  if (!NOTIFY) return;
  const b = body.slice(0, 220);
  const cb = () => {};
  if (OS === 'linux') execFile('notify-send', ['-a', 'FarmaScudo', '-u', 'critical', title, b], cb);
  else if (OS === 'mac') execFile('osascript', ['-e', `display notification ${JSON.stringify(b)} with title ${JSON.stringify(title)}`], cb);
  else if (OS === 'windows') {
    const ps = `[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null;
$t = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02);
$x = $t.GetElementsByTagName('text'); $x.Item(0).AppendChild($t.CreateTextNode(${JSON.stringify(title)})) > $null; $x.Item(1).AppendChild($t.CreateTextNode(${JSON.stringify(b)})) > $null;
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('FarmaScudo').Show([Windows.UI.Notifications.ToastNotification]::new($t))`;
    execFile('powershell', ['-NoProfile', '-Command', ps], cb);
  }
}

/* ------------------------------------------------------- centro di controllo */
async function hub(path, data) {
  const r = await fetch(conf.hub + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(conf.token ? { Authorization: 'Bearer ' + conf.token } : {}) }, body: JSON.stringify(data), signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.json().catch(() => ({}))).error || ''}`);
  return r.json();
}
async function register() {
  if (!conf.hub) return log('Modalità autonoma: protezione attiva su questo dispositivo, nessun centro di controllo.');
  if (conf.id && !opt('code')) return log(`Collegato al centro di controllo ${conf.hub} come "${conf.name}"`);
  try {
    const r = await hub('/api/devices/register', { code: opt('code') ? String(opt('code')).replace(/\D/g, '') : undefined, name: conf.name, os: OS, version: VERSION });
    Object.assign(conf, { id: r.id, token: r.token, policy: r.policy });
    F.addToBlocklist(r.blocklist);
    await saveConf();
    log(`Collegato al centro di controllo ${conf.hub} · regole: protezione ${F.POLICIES[conf.policy.policy]?.label.toLowerCase() || 'standard'}${conf.policy.name ? ' per ' + conf.policy.name : ''}`);
  } catch (e) { log('Centro di controllo non raggiungibile, continuo in modalità autonoma:', e.message); }
}
async function heartbeat() {
  if (!conf.hub || !conf.id) return;
  try {
    const r = await hub(`/api/devices/${conf.id}/heartbeat`, { stats: conf.stats });
    if (JSON.stringify(r.policy) !== JSON.stringify(conf.policy)) { conf.policy = r.policy; log('Regole aggiornate dal centro di controllo:', F.POLICIES[r.policy.policy]?.label || r.policy.policy); }
    F.addToBlocklist(r.blocklist);
    await saveConf();
  } catch { /* offline: la protezione continua in locale */ }
}

/* ------------------------------------------- cartella screenshot e testi */
const ocrAvailable = await new Promise(res => execFile('tesseract', ['--version'], e => res(!e)));
function ocr(file) {
  return new Promise((res, rej) => execFile('tesseract', [file, '-', '-l', 'ita+eng'], { timeout: 60000 }, (e, out) => e ? rej(e) : res(out)));
}
async function inspectFile(file) {
  const ext = extname(file).toLowerCase();
  let text = '';
  if (['.txt', '.eml', '.md'].includes(ext)) text = (await readFile(file, 'utf8')).slice(0, 20000);
  else if (['.png', '.jpg', '.jpeg', '.webp', '.bmp'].includes(ext)) {
    if (!ocrAvailable) return;
    try { text = await ocr(file); } catch { return; }
  } else return;
  if (!text.trim()) return;
  const ctx = F.inferContext(text);
  await handle({ text, title: text.split('\n').find(l => l.trim().length > 8)?.trim().slice(0, 80) || basename(file), url: ctx.url, channel: ctx.channel, kind: ctx.kind, source: 'Screenshot ' + basename(file) }, 'cartella');
}
function watchDir(dir) {
  if (!dir || !existsSync(dir)) return;
  const seen = new Map();
  watch(dir, async (ev, name) => {
    if (!name) return;
    const f = join(dir, name);
    try { const s = await stat(f); if (!s.isFile() || seen.get(f) === s.mtimeMs) return; seen.set(f, s.mtimeMs); } catch { return; }
    setTimeout(() => inspectFile(f).catch(() => {}), 600); // attende la fine della scrittura
  });
  log(`Controllo automatico della cartella ${dir}${ocrAvailable ? ' (screenshot e testi)' : ' (solo testi: installa "tesseract" per leggere gli screenshot)'}`);
}

/* --------------------------------------------------------------- API locale */
function api() {
  const json = (res, code, d) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' }); res.end(JSON.stringify(d)); };
  createServer(async (req, res) => {
    if (req.method === 'OPTIONS') return json(res, 204, {});
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/status') return json(res, 200, { app: 'farmascudo-agent', version: VERSION, os: OS, name: conf.name, mode: conf.hub ? 'gestita' : 'autonoma', hub: conf.hub || null, policy: conf.policy, stats: conf.stats, ocr: ocrAvailable });
    if ((u.pathname === '/analyze' || u.pathname === '/report') && req.method === 'POST') {
      let b = '';
      for await (const c of req) { b += c; if (b.length > 2e5) return json(res, 413, {}); }
      try {
        const ad = JSON.parse(b);
        return json(res, 200, u.pathname === '/report' ? await handle(ad, ad.source || 'browser') : analyze(ad));
      } catch { return json(res, 400, { error: 'richiesta non valida' }); }
    }
    json(res, 404, {});
  }).listen(PORT, '127.0.0.1', () => log(`API locale su http://127.0.0.1:${PORT} (estensione del browser e app)`))
    .on('error', e => log('API locale non avviata:', e.code === 'EADDRINUSE' ? `porta ${PORT} già in uso` : e.message));
}

/* --------------------------------------------------------------------- avvio */
if (opt('once')) {
  // Analisi singola da riga di comando (utile per script e test)
  console.log(JSON.stringify(analyze({ text: String(opt('once')) }), null, 2));
  process.exit(0);
}
log(`FarmaScudo ${VERSION} · servizio di sistema su ${OS} · "${conf.name}"`);
await register();
api();
watchDir(opt('watch') === true ? defaultWatch : opt('watch') || defaultWatch);
setInterval(heartbeat, 30000); heartbeat();
setInterval(saveConf, 60000);

// Modalità dimostrativa: simula i contenuti intercettati da notifiche di chat, SMS, social e video.
if (argv.includes('--demo')) {
  const pool = FS_SAMPLES.filter(s => s.kind !== 'web');
  let i = 0;
  const next = () => { const s = pool[i++ % pool.length]; handle({ ...s }, s.source); };
  setTimeout(next, 2000); setInterval(next, +opt('every', 12) * 1000);
  log('Modalità dimostrativa: un contenuto simulato ogni ' + opt('every', 12) + ' secondi');
}
process.on('SIGINT', async () => { await saveConf(); process.exit(0); });
process.on('SIGTERM', async () => { await saveConf(); process.exit(0); });
