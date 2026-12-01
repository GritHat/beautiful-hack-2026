// FarmaScudo – protezione del browser sugli smartphone (e su qualsiasi dispositivo della rete di casa).
// Proxy di filtro usato dai telefoni tramite la configurazione automatica del proxy (file PAC) nelle impostazioni Wi‑Fi:
//  - blocca i siti nella lista nera (condivisa con computer ed estensioni) e quelli vietati da chi amministra;
//  - controlla al volo i siti con nomi da farmacia: scarica la pagina, la analizza con il motore e, se vende
//    farmaci in modo illegale o prodotti non conformi, la blocca e la aggiunge alla lista nera del gruppo;
//  - per le pagine http mostra la schermata di blocco; per quelle https (cifrate) il telefono mostra un errore
//    di connessione e l'avviso arriva nell'app FarmaScudo.
// Il PAC termina con "DIRECT": fuori dalla rete di casa il telefono naviga normalmente.
import { createServer, request as httpRequest } from 'node:http';
import { connect } from 'node:net';

export const PHARMA_HOST = /(farmac|pharm|pill|drug|meds?\b|\brx|rx[a-z]|viagra|cialis|kamagra|levitra|modafinil|tramadol|xanax|ozempic|semaglut|mounjaro|dimagr|slim|diet|integrator|supplement|sildenafil|tadalafil|steroid|anabol|testoster|sonnifer|ricetta)/i;
const PRIVATE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[?::1\]?|.*\.local$)/i;

/** Scarica una pagina pubblica e ne estrae testo, segnali di negozio e link al Ministero (come l'estensione). */
export async function fetchPage(url, timeout = 6000) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol) || PRIVATE.test(u.hostname)) throw new Error('indirizzo non consentito');
  const r = await fetch(u, { signal: AbortSignal.timeout(timeout), redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) FarmaScudo/1.1', 'Accept-Language': 'it-IT,it;q=0.9' } });
  if (PRIVATE.test(new URL(r.url || url).hostname)) throw new Error('indirizzo non consentito');
  const html = (await r.text()).slice(0, 800000);
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<header[\s\S]*?<\/header>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
  const commerce = /aggiungi al carrello|add to cart|acquista ora|buy now|checkout|carrello|"@type"\s*:\s*"(Product|Offer)"/i.test(html) || (text.match(/(€|\$|EUR|USD)\s?\d+([.,]\d{2})?|\d+([.,]\d{2})?\s?(€|EUR)/g) || []).length >= 3;
  const links = (html.match(/href="[^"]*salute\.gov\.it[^"]*"/gi) || []).join(' ');
  const body = text.length > 20000 ? text.slice(0, 15000) + ' ' + text.slice(-5000) : text;
  const title = (html.match(/<title[^>]*>([^<]{1,120})/i) || [])[1]?.trim() || new URL(r.url || url).hostname;
  return { url: r.url || url, title, text: body, commerce, html: links };
}

/** Scarica una pagina e la analizza come farebbe l'estensione (negozio o pagina informativa, logo, P.IVA). */
export async function analyzeSite(url, REPORT, policy = {}) {
  const p = await fetchPage(url);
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
      try { const rep = await analyzeSite(`https://${host}/`, REPORT); res = { ...rep, until: Date.now() + 30 * 60e3 }; } catch { /* sito non raggiungibile: lascia passare */ }
      cache.set(host, res); pending.delete(host);
      return res;
    })();
    pending.set(host, p);
    return p;
  }

  /** Decide se bloccare un sito: lista nera e regole del gruppo subito, controllo del contenuto per i nomi da farmacia. */
  async function decide(host) {
    host = String(host || '').toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    const { allow, block } = lists();
    if (!host || PRIVATE.test(host) || matches(host, allow)) return { block: false };
    if (matches(host, block) || matches(host, F.blocklist)) return { block: true, host, reasons: ['Sito in lista nera: vende farmaci in modo illegale o prodotti non conformi'], known: true };
    if (!PHARMA_HOST.test(host)) return { block: false };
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
    onBlock({ host: d.host, reasons: d.reasons, product: d.product, known: d.known, device: dev, ip });
  }

  const blockPage = d => `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sito bloccato – FarmaScudo</title>
<style>body{margin:0;font:18px/1.5 system-ui,sans-serif;background:#fff8f5;color:#3a1515;display:grid;place-items:center;min-height:100vh;padding:20px;box-sizing:border-box}
.b{max-width:560px;text-align:center}.s{font-size:64px}h1{font-size:34px;margin:8px 0}li{text-align:left;margin:8px 0;padding:10px 14px;background:#fbe5e3;border-radius:12px;list-style:none}ul{padding:0}
button{font:700 18px system-ui;padding:14px 24px;border-radius:99px;border:0;background:#0e5d57;color:#fff;margin:6px}</style></head>
<body><div class="b"><div class="s">🛡️</div><p><b>FarmaScudo ha bloccato ${d.host}</b></p><h1>Ti abbiamo protetto</h1>
<p>Questo sito vende <b>farmaci in modo illegale</b> o prodotti non conformi. Potrebbero essere falsi e pericolosi.</p>
<ul>${d.reasons.slice(0, 4).map(r => `<li>✕ ${String(r).replace(/[<>&]/g, '')}</li>`).join('')}</ul>
<p>Se ti serve un farmaco, chiedi al medico o al farmacista.</p>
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
    const d = await decide(url.hostname, ip);
    if (d.block) { report(d, ip); res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(blockPage(d)); }
    const fwd = httpRequest({ host: url.hostname, port: url.port || 80, path: url.pathname + url.search, method: req.method, headers: { ...req.headers, connection: 'close' } }, r => {
      res.writeHead(r.statusCode, r.headers); r.pipe(res);
    });
    fwd.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    req.pipe(fwd);
  });

  // Siti https: il proxy vede solo il nome del sito (il contenuto resta cifrato)
  server.on('connect', async (req, sock, head) => {
    const ip = (sock.remoteAddress || '').replace(/^::ffff:/, '');
    const [host, p = '443'] = String(req.url).split(':');
    sock.on('error', () => {});
    if (PRIVATE.test(host)) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    const d = await decide(host, ip);
    if (d.block) { report(d, ip); sock.end('HTTP/1.1 403 Forbidden\r\nX-FarmaScudo: bloccato\r\n\r\n'); return; }
    const up = connect(+p || 443, host, () => { sock.write('HTTP/1.1 200 Connection Established\r\n\r\n'); if (head?.length) up.write(head); up.pipe(sock); sock.pipe(up); });
    up.on('error', () => sock.destroy());
  });
  server.on('clientError', (e, s) => s.destroy());
  server.listen(port, '0.0.0.0');
  return { server, decide, cache };
}
