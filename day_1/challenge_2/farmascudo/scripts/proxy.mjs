// FarmaScudo – protezione del browser sugli smartphone (e su qualsiasi dispositivo della rete di casa).
// Proxy di filtro usato dai telefoni tramite la configurazione automatica del proxy (file PAC) nelle impostazioni Wi‑Fi:
//  - blocca i siti nella lista nera (condivisa con computer ed estensioni) e quelli vietati da chi amministra;
//  - controlla al volo i siti con nomi da farmacia: scarica la pagina, la analizza con il motore e, se vende
//    farmaci in modo illegale o prodotti non conformi, la blocca e la aggiunge alla lista nera del gruppo;
//  - per le pagine http mostra la schermata di blocco; per quelle https (cifrate) il telefono mostra un errore
//    di connessione e l'avviso arriva nell'app FarmaScudo.
// Il PAC termina con "DIRECT": fuori dalla rete di casa il telefono naviga normalmente.
import { createServer, request as httpRequest } from 'node:http';
import { connect, BlockList, isIP } from 'node:net';
import { lookup } from 'node:dns/promises';
import { networkInterfaces } from 'node:os';

// Prove di vendita illegale che giustificano il blocco di un intero sito
const SITE_EVIDENCE = new Set(['blocklist', 'no_prescription', 'rx_online', 'unauthorized', 'payment', 'anonymous_ship', 'chat_only', 'piva_invalid', 'domain', 'doping', 'private_seller']);
// Pagamento come prova per bloccare un sito intero: criptovalute e money transfer sempre; gift card e buoni solo se
// proposti come modo di pagare (una categoria "Gift Card" nel menu di una farmacia non è una prova)
const PAY_HARD = /bitcoin|criptovalut|\bcrypto(?:valut\w*|currenc\w*)?\b|usdt|western\s*union|moneygram|ricarica\s*postepay|paysafecard|pagamento\s+anticipato\s+(su|via)\s+(whatsapp|telegram)/i;
const GIFT = '(?:gift\\s*card|buon[oi]\\s+(?:amazon|regalo)|cart[ae]\\s+regalo|steam\\s*card|itunes\\s*card)', PAYW = '(?:\\bpag|\\bpay|accett|\\bcodic|\\bcode\\b|\\bmand|\\binvia|\\bsolo\\b|\\bonly\\b)';
const GIFT_PAY = new RegExp(`${PAYW}[^.!?\\n]{0,40}${GIFT}|${GIFT}[^.!?\\n]{0,40}${PAYW}`, 'i');
export const paymentProof = text => PAY_HARD.test(text) || GIFT_PAY.test(text);
export const PHARMA_HOST = /(farmac|pharm|pill|drug|meds?\b|\brx|rx[a-z]|viagra|cialis|kamagra|levitra|modafinil|afinil|tramadol|xanax|ozempic|semaglut|mounjaro|dimagr|slim|diet|integrator|supplement|sildenafil|tadalafil|erectil|erektil|steroid|anabol|testoster|sonnifer|ricetta|chemist|\d+mg)/i;
const PRIVATE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[?::1\]?|.*\.local$)/i;

// Indirizzi interni (rete di casa, questo computer): il centro non li apre mai per conto di altri (SSRF)
const INTERNAL = new BlockList();
for (const [a, p] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3]]) INTERNAL.addSubnet(a, p, 'ipv4');
for (const [a, p] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) INTERNAL.addSubnet(a, p, 'ipv6');
// ...e nemmeno gli indirizzi di questo computer (anche quelli pubblici o di reti virtuali), aggiornati ogni minuto
let own = { set: new Set(), at: 0 };
const ownIps = () => {
  if (Date.now() - own.at > 60e3) own = { set: new Set(Object.values(networkInterfaces()).flat().map(n => n?.address?.toLowerCase().replace(/%.*$/, '')).filter(Boolean)), at: Date.now() };
  return own.set;
};
function internalIp(ip) {
  const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (m) ip = m[1];
  return INTERNAL.check(ip, isIP(ip) === 6 ? 'ipv6' : 'ipv4') || ownIps().has(ip.toLowerCase());
}
const NOT_PUBLIC = 'indirizzo non consentito';
async function assertPublic(u) {
  if (!/^https?:$/.test(u.protocol) || PRIVATE.test(u.hostname)) throw new Error(NOT_PUBLIC);
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!addrs.length || addrs.some(a => internalIp(a.address))) throw new Error(NOT_PUBLIC);
  return addrs[0].address;
}
/** Proxy: si collega solo a indirizzi pubblici, e proprio a quello controllato (niente cambi di DNS nel frattempo).
 *  Così nessuno dalla rete può usare il proxy per raggiungere il centro, il servizio di sistema o altri apparecchi di casa. */
const safeTarget = host => assertPublic(new URL(`http://${isIP(host) === 6 ? `[${host}]` : host}/`));

// Entità HTML più comuni (prezzi in &euro;, lettere accentate): il testo deve arrivare al motore come lo legge una persona
const ENT = Object.assign(Object.create(null), { euro: '€', egrave: 'è', eacute: 'é', agrave: 'à', aacute: 'á', ograve: 'ò', oacute: 'ó', ugrave: 'ù', uacute: 'ú', igrave: 'ì', iacute: 'í',
  Egrave: 'È', Eacute: 'É', Agrave: 'À', Ograve: 'Ò', Ugrave: 'Ù', Igrave: 'Ì', ccedil: 'ç', ntilde: 'ñ', uuml: 'ü', ouml: 'ö', auml: 'ä', szlig: 'ß',
  ndash: '–', mdash: '—', hellip: '…', quot: '"', lt: '<', gt: '>', apos: "'", nbsp: ' ', amp: '&', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘',
  rdquo: '”', ldquo: '“', bull: '•', middot: '·', deg: '°', reg: '®', trade: '™', copy: '©', times: '×', pound: '£', dollar: '$', percnt: '%', sup2: '²', micro: 'µ' });
const cp = n => (n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ' ');
export const decodeEntities = s => s.replace(/&#x([0-9a-f]{1,6});?/gi, (_, h) => cp(parseInt(h, 16))).replace(/&#(\d{1,7});?/g, (_, d) => cp(+d))
  .replace(/&([a-z][a-z0-9]{1,7});/gi, (m, n) => ENT[n] ?? ENT[n.toLowerCase()] ?? m);
/** Testo visibile di una pagina: niente script, stili, menu e commenti; un ">" dentro un attributo non fa uscire il resto del tag. */
export const htmlText = html => decodeEntities(html.replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<header[\s\S]*?<\/header>/gi, ' ')
  .replace(/<\/?[a-z!](?:"[^"]*"|'[^']*'|[^'">])*>/gi, ' ')).replace(/\s+/g, ' ');

/** Scarica una pagina pubblica e ne estrae testo, segnali di negozio e link al Ministero (come l'estensione). */
export async function fetchPage(url, timeout = 6000) {
  let u = new URL(url), r;
  const signal = AbortSignal.timeout(timeout);
  for (let hop = 0; ; hop++) {
    await assertPublic(u);
    r = await fetch(u, { signal, redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) FarmaScudo/1.1', 'Accept-Language': 'it-IT,it;q=0.9' } });
    const loc = r.status >= 300 && r.status < 400 && r.headers.get('location');
    if (!loc) break;
    if (hop >= 5) throw new Error('troppi reindirizzamenti');
    r.body?.cancel().catch(() => {});
    u = new URL(loc, u);
  }
  url = u.href;
  if (!r.ok) { r.body?.cancel().catch(() => {}); throw new Error('HTTP ' + r.status); }
  const type = r.headers.get('content-type') || '';
  if (type && !/html|xml|text/i.test(type)) throw new Error('non è una pagina web');
  // lettura con un limite di dimensione (mai pagine enormi in memoria)
  const reader = r.body.getReader(); const parts = []; let n = 0;
  while (n < 5e6) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; }
  reader.cancel().catch(() => {});
  const full = new TextDecoder().decode(Buffer.concat(parts));
  // Il piè di pagina (logo del Ministero, P.IVA) è in fondo: nelle pagine enormi si tengono inizio e fine
  const html = full.length > 1000000 ? full.slice(0, 800000) + ' ' + full.slice(-200000) : full;
  const text = htmlText(html);
  const commerce = /aggiungi al carrello|add to cart|acquista ora|buy now|checkout|carrello|"@type"\s*:\s*"(Product|Offer)"/i.test(html) || (text.match(/(€|\$|EUR|USD)\s?\d+([.,]\d{2})?|\d+([.,]\d{2})?\s?(€|EUR)/g) || []).length >= 3;
  const links = (full.replace(/\\\//g, '/').match(/[^\s"'(<>]*salute\.gov\.it[^\s"')<>]*/gi) || []).join(' ');
  if (text.trim().length < 200) throw new Error('pagina vuota');
  const body = text.length > 20000 ? text.slice(0, 15000) + ' ' + text.slice(-5000) : text;
  const title = decodeEntities((html.match(/<title[^>]*>([^<]{1,120})/i) || [])[1] || '').trim() || new URL(url).hostname;
  return { url, title, text: body, commerce, html: links };
}

/** Scarica una pagina e la analizza come farebbe l'estensione (negozio o pagina informativa, logo, P.IVA). */
export async function analyzeSite(url, REPORT, policy = {}) {
  const p = await fetchPage(url, 10000);
  return REPORT.build({ key: 'page', title: new URL(p.url).hostname, text: p.text, url: p.url, kind: 'web', commerce: p.commerce, html: p.html }, policy);
}

export function pacFile(proxyHost, proxyPort, hubHost) {
  return `function FindProxyForURL(url, host) {
  if (isPlainHostName(host) || host == "${hubHost}" || shExpMatch(host, "*.local") || shExpMatch(host, "127.*") || shExpMatch(host, "10.*") ||
      shExpMatch(host, "192.168.*") || shExpMatch(host, "172.1[6-9].*") || shExpMatch(host, "172.2?.*") || shExpMatch(host, "172.3[01].*")) return "DIRECT";
  return "PROXY ${proxyHost}:${proxyPort}; DIRECT";
}
`;
}

/** Decide se bloccare un sito: lista nera e regole del gruppo subito, controllo del contenuto per i nomi da farmacia.
 *  Usato dal proxy della rete di casa e dalla protezione VPN dell'app Android. */
export function createSiteChecker({ F, REPORT, lists }) {
  const cache = new Map(); // host -> { level, reasons, until }
  const pending = new Map();
  const matches = (host, list) => list.some(d => host === d || host.endsWith('.' + d));

  async function inspect(host) {
    const c = cache.get(host);
    if (c && c.until > Date.now()) return c;
    if (pending.has(host)) return pending.get(host);
    const p = (async () => {
      let res = { level: 'safe', reasons: [], until: Date.now() + 30 * 60e3 };
      try {
        // Un sito intero si blocca solo con prove di vendita illegale, non per indizi di stile o prodotti in un catalogo
        const p = await fetchPage(`https://${host}/`, 10000);
        const ad = { key: 'page', title: new URL(p.url).hostname, text: p.text, url: p.url, kind: 'web', commerce: p.commerce, html: p.html };
        const raw = F.analyze(ad, { policy: 'standard' });
        const hard = raw.signals.some(s => SITE_EVIDENCE.has(s.id) && (s.id !== 'payment' || paymentProof(p.text)));
        const rep = REPORT.build(ad, { policy: 'standard' });
        res = { ...rep, level: rep.level === 'danger' && !hard ? 'warning' : rep.level, until: Date.now() + 30 * 60e3 };
      } catch { /* sito non raggiungibile: lascia passare */ }
      cache.set(host, res); pending.delete(host);
      return res;
    })();
    pending.set(host, p);
    return p;
  }

  /** Decide se bloccare un sito: lista nera e regole del gruppo subito, controllo del contenuto per i nomi da farmacia.
   *  inspect: controlla il contenuto anche se il nome non sembra di una farmacia (una pagina intera è già risultata pericolosa). */
  async function decide(host, { inspect: force = false } = {}) {
    host = String(host || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/^www\./, '').replace(/\.$/, '');
    const { allow, block } = lists();
    if (!host || PRIVATE.test(host) || isIP(host) || matches(host, allow)) return { block: false };
    // Scelta di chi amministra (anche siti che non vendono farmaci, es. controllo parentale): non si accusa il sito
    if (matches(host, block)) return { block: true, host, reasons: ['Sito bloccato da chi amministra'], known: true, admin: true };
    if (matches(host, F.blocklist)) return { block: true, host, reasons: ['Sito in lista nera: vende farmaci in modo illegale o prodotti non conformi'], known: true };
    if ((!force && !PHARMA_HOST.test(host)) || !F.learnable(host)) return { block: false };
    const c = await inspect(host);
    return c.level === 'danger' ? { block: true, host, reasons: c.reasons, product: c.product, education: c.education } : { block: false };
  }
  return { decide, cache };
}

export function startProxy({ port, F, REPORT, EDU, lists, deviceByIp, onBlock, log = () => {} }) {
  const { decide, cache } = createSiteChecker({ F, REPORT, lists });

  function report(d, ip) {
    const dev = deviceByIp(ip);
    log(`[telefono ${dev?.name || ip}] BLOCCATO ${d.host}`);
    onBlock({ host: d.host, reasons: d.reasons, product: d.product, known: d.known, admin: d.admin, device: dev, ip });
  }

  const blockPage = d => `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sito bloccato – FarmaScudo</title>
<style>body{margin:0;font:18px/1.5 system-ui,sans-serif;background:#fff8f5;color:#3a1515;display:grid;place-items:center;min-height:100vh;padding:20px;box-sizing:border-box}
.b{max-width:560px;text-align:center}.s{font-size:64px}h1{font-size:34px;margin:8px 0}li{text-align:left;margin:8px 0;padding:10px 14px;background:#fbe5e3;border-radius:12px;list-style:none}ul{padding:0}
button{font:700 18px system-ui;padding:14px 24px;border-radius:99px;border:0;background:#0e5d57;color:#fff;margin:6px}</style></head>
<body><div class="b"><div class="s">🛡️</div><p><b>FarmaScudo ha bloccato ${d.host}</b></p><h1>${d.admin ? 'Sito non consentito' : 'Ti abbiamo protetto'}</h1>
${d.admin ? '<p>Chi amministra FarmaScudo per la tua famiglia o organizzazione ha scelto di <b>non aprire questo sito</b> su questa rete.</p>'
  : '<p>Questo sito vende <b>farmaci in modo illegale</b> o prodotti non conformi. Potrebbero essere falsi e pericolosi.</p>'}
<ul>${d.reasons.slice(0, 4).map(r => `<li>✕ ${String(r).replace(/[<>&]/g, '')}</li>`).join('')}</ul>
<p>${d.admin ? 'Se pensi che sia un errore, chiedi a chi amministra.' : 'Se ti serve un farmaco, chiedi al medico o al farmacista.'}</p>
<button onclick="history.back()">← Torna indietro</button><button onclick="speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(document.body.innerText),{lang:'it-IT'}))">🔊 Ascolta</button></div></body></html>`;

  const server = createServer(async (req, res) => {
    const ip = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
    let url;
    try { url = new URL(req.url); } catch { res.writeHead(400); return res.end(); }
    // Verifica dall'app sul telefono: risponde solo se il traffico passa davvero dal proxy
    if (url.hostname === 'farmascudo.check') {
      const dev = deviceByIp(ip);
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
      return res.end(JSON.stringify({ ok: true, device: dev?.name || null }));
    }
    const d = await decide(url.hostname);
    if (d.block) { report(d, ip); res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(blockPage(d)); }
    let addr;
    try { addr = await safeTarget(url.hostname.replace(/^\[|\]$/g, '')); } catch (e) { const no = e.message === NOT_PUBLIC; res.writeHead(no ? 403 : 502, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end(no ? 'Indirizzo non consentito' : 'Sito non raggiungibile'); }
    const fwd = httpRequest({ host: addr, port: url.port || 80, path: url.pathname + url.search, method: req.method, headers: { ...req.headers, connection: 'close' } }, r => {
      res.writeHead(r.statusCode, r.headers); r.pipe(res);
    });
    fwd.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    req.pipe(fwd);
  });

  // Siti https: il proxy vede solo il nome del sito (il contenuto resta cifrato)
  server.on('connect', async (req, sock, head) => {
    const ip = (sock.remoteAddress || '').replace(/^::ffff:/, '');
    // "nome:porta" oppure "[indirizzo IPv6]:porta"
    const m = /^(?:\[([^\]]+)\]|([^:[\]]+))(?::(\d+))?$/.exec(String(req.url));
    const host = m?.[1] || m?.[2], port = +(m?.[3] || 443);
    sock.on('error', () => {});
    if (!host || !Number.isInteger(port) || port < 1 || port > 65535) { sock.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return; }
    if (PRIVATE.test(host)) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    const d = await decide(host);
    if (d.block) { report(d, ip); sock.end('HTTP/1.1 403 Forbidden\r\nX-FarmaScudo: bloccato\r\n\r\n'); return; }
    let addr;
    try { addr = await safeTarget(host); } catch (e) { sock.end(e.message === NOT_PUBLIC ? 'HTTP/1.1 403 Forbidden\r\n\r\n' : 'HTTP/1.1 502 Bad Gateway\r\n\r\n'); return; }
    let up;
    try { up = connect(port, addr, () => { sock.write('HTTP/1.1 200 Connection Established\r\n\r\n'); if (head?.length) up.write(head); up.pipe(sock); sock.pipe(up); });
    } catch { sock.destroy(); return; }
    up.on('error', () => sock.destroy());
    sock.on('close', () => up.destroy());
  });
  server.on('clientError', (e, s) => s.destroy());
  server.listen(port, '0.0.0.0');
  return { server, decide, cache };
}
