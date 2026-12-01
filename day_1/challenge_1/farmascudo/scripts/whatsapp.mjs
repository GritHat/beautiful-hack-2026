// FarmaScudo – canale WhatsApp (API ufficiale WhatsApp Business Cloud di Meta).
// La persona collega il telefono con il QR, tocca "Attiva su WhatsApp" e invia il messaggio già scritto
// ("ATTIVA 1A2B3C"). Da quel momento può mandare a FarmaScudo screenshot, foto di confezioni, link o testi:
// riceve una sola risposta che unisce il controllo (è sicuro comprarlo qui?) e la scheda del prodotto
// (cos'è davvero, a cosa serve, effetti collaterali, alternative).
//
// Configurazione (variabili d'ambiente del centro di controllo):
//   FS_WA_TOKEN     token di accesso dell'app Meta (permanente, utente di sistema)
//   FS_WA_PHONE_ID  ID del numero di telefono WhatsApp Business
//   FS_WA_NUMBER    numero in formato internazionale senza "+" (per il link wa.me), es. 393331234567
//   FS_WA_VERIFY    parola segreta scelta da te per la verifica del webhook
//   FS_WA_SECRET    (facoltativo) segreto dell'app Meta: verifica la firma dei messaggi in arrivo
// Webhook da indicare in Meta: https://<indirizzo pubblico>/api/whatsapp/webhook
import { execFile } from 'node:child_process';
import { writeFile, rm, mkdtemp, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const GRAPH = 'https://graph.facebook.com/v21.0';
export const WA = {
  token: process.env.FS_WA_TOKEN || '', phoneId: process.env.FS_WA_PHONE_ID || '', number: (process.env.FS_WA_NUMBER || '').replace(/\D/g, ''),
  verify: process.env.FS_WA_VERIFY || '', secret: process.env.FS_WA_SECRET || '',
};
export const waConfigured = () => !!(WA.token && WA.phoneId && WA.number);

let ocrOk = null;
export const ocrAvailable = () => ocrOk ??= new Promise(res => execFile('tesseract', ['--version'], e => res(!e)));
let ffOk = null;
export const ffmpegAvailable = () => ffOk ??= new Promise(res => execFile('ffmpeg', ['-version'], e => res(!e)));
/** Video: estrae fino a 6 fotogrammi distribuiti nel tempo e ne legge il testo. */
async function videoText(buf) {
  const dir = await mkdtemp(join(tmpdir(), 'fs-wa-video-'));
  try {
    await writeFile(join(dir, 'v'), buf);
    // Fotogrammi distribuiti su tutta la durata (anche video lunghi), al massimo 12
    const dur = await new Promise(res => execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(dir, 'v')], { timeout: 20000 }, (e, out) => res(e ? 0 : parseFloat(out) || 0)));
    const fps = dur > 0 ? Math.min(1, 12 / dur) : 0.5;
    await new Promise((res, rej) => execFile('ffmpeg', ['-loglevel', 'error', '-i', join(dir, 'v'), '-vf', `fps=${fps.toFixed(4)},scale=1280:-2`, '-frames:v', '12', join(dir, 'f%02d.png')], { timeout: 120000 }, e => e ? rej(e) : res()));
    const lines = new Set();
    const read = f => new Promise(res => execFile('tesseract', [f, '-', '-l', 'ita+eng'], { timeout: 60000, env: { ...process.env, OMP_THREAD_LIMIT: '1' } }, (e, out) => res(e ? '' : out)));
    for (const f of (await readdir(dir)).filter(x => x.endsWith('.png')).sort()) {
      let t = await read(join(dir, f));
      // poche lettere: scritte chiare su sfondo scuro o colorato → riprova con i colori invertiti
      if ((t.match(/[a-zà-ü]/gi) || []).length < 12) {
        const inv = join(dir, 'inv-' + f);
        await new Promise(res => execFile('ffmpeg', ['-loglevel', 'error', '-i', join(dir, f), '-vf', 'format=gray,negate', inv], { timeout: 20000 }, () => res()));
        t += '\n' + await read(inv);
      }
      t.split('\n').map(x => x.trim()).filter(x => x.length > 2).forEach(x => lines.add(x));
    }
    return [...lines].join('\n');
  } finally { rm(dir, { recursive: true, force: true }); }
}
let ocrQueue = Promise.resolve();
const ocrSerial = fn => (ocrQueue = ocrQueue.then(fn, fn));
async function ocr(buf) {
  const f = join(tmpdir(), 'fs-wa-' + randomBytes(6).toString('hex'));
  await writeFile(f, buf);
  // una lettura alla volta: in parallelo tesseract può fallire e il bot risponderebbe "immagine illeggibile"
  try { return await ocrSerial(() => new Promise((res, rej) => execFile('tesseract', [f, '-', '-l', 'ita+eng'], { timeout: 60000, env: { ...process.env, OMP_THREAD_LIMIT: '1' } }, (e, out) => e ? rej(e) : res(out)))); }
  finally { rm(f, { force: true }); }
}

/** Risposta unica: controllo + scheda prodotto + cosa fare. Testo con la formattazione di WhatsApp (*grassetto*, _corsivo_). */
export function formatReply(r) {
  const L = [];
  const icon = { danger: '🛑', warning: '⚠️', safe: '✅' }[r.level];
  if (!r.pharma && !r.product) return 'Non ho trovato offerte di farmaci o integratori in quello che mi hai mandato. ✅\n\nPuoi inviarmi uno *screenshot*, una *foto della confezione*, un *video*, un *link* o il *testo* di un annuncio.';
  L.push(`${icon} *Rischio ${r.level === 'danger' ? 'ALTO – non comprare' : r.level === 'warning' ? 'MEDIO – fai attenzione' : 'BASSO – nessun problema trovato'}*${r.kindLabel ? ` · ${r.kindLabel.toLowerCase()}` : ''}`);
  const uniq = a => [...new Set(a || [])];
  const showIssues = r.level !== 'safe'; // esito BASSO (es. pagina informativa): niente ❗ né ❌ che contraddicono il verdetto
  if (r.reasons.length && showIssues) L.push(uniq(r.reasons).slice(0, 4).map(x => `• ${x}`).join('\n'));
  if (!showIssues && r.positives.length) L.push(uniq(r.positives).slice(0, 2).map(x => `• ${x}`).join('\n'));
  const p = r.product;
  if (p) {
    const declared = p.declared && p.declared !== 'Non indicato' ? p.declared : '';
    const isRx = /ricetta/i.test(p.actual), noRx = r.reasons.some(x => /senza ricetta/i.test(x)), rxOnline = r.reasons.some(x => /ricetta venduto online/i.test(x));
    // Spunta verde solo per prodotti di libera vendita presentati correttamente; per i farmaci con ricetta una nota neutra
    const tag = /non autorizzat/i.test(p.actual) ? '❌ vietato in Italia'
      : isRx && noRx && showIssues ? '❌ venduto senza ricetta'
      : isRx && rxOnline && showIssues ? '❌ vietato venderlo online: serve la ricetta'
      : !p.consistent && showIssues ? (!declared || declared.toLowerCase() === p.actual.toLowerCase() ? '❌ descrizione non conforme (promette cose che non può fare)' : '❌ classificazione non rispettata')
      : isRx ? '– si compra solo in farmacia, con la ricetta del medico'
      : p.consistent ? '✅ classificazione corretta' : '';
    L.push(`💊 *Cosa stai comprando*: ${p.name}\nSecondo l'annuncio: ${declared ? declared.toLowerCase() : 'non indicato'}\nIn realtà: *${p.actual.toLowerCase()}* ${tag}`.trimEnd());
    if (!p.consistent && showIssues && p.issues.length) L.push(uniq(p.issues).slice(0, 2).map(x => `❗ ${x}`).join('\n'));
    if (p.what) L.push(p.what);
    if (p.side?.length) L.push(`_Effetti collaterali:_ ${p.side.join('; ')}`);
    if (p.warn?.length) L.push(`_Attenzione:_ ${p.warn.join('; ')}`);
  }
  if (r.level === 'danger' && r.education) {
    L.push(`📚 *Perché è pericoloso*\n${r.education.risks.slice(0, 2).map(x => `• ${x}`).join('\n')}`);
    L.push(`👉 ${r.education.steps[0].t}: ${r.education.steps[0].d}`);
  }
  if (r.prices) {
    if (r.prices.equivalents.length) L.push(`💶 *Per risparmiare*: stesso principio attivo (${r.prices.active}) in ${r.prices.equivalents.slice(0, 4).join(', ')}. Chiedi al farmacista.`);
    L.push(`Confronta i prezzi: ${r.prices.search[0].url}`);
  }
  L.push(r.level === 'safe' ? '_Leggi sempre il foglio illustrativo. Per dubbi chiedi al farmacista._' : '_Se hai già comprato o preso il prodotto, parlane con il medico o il farmacista._');
  return L.join('\n\n').slice(0, 4000);
}

export function createWhatsApp({ state, save, REPORT, F, analyzeSite, memberOf, policyFor, onEvent, tgUser = () => '' }) {
  state.whatsapp ||= {}; state.waLinks ||= {};
  const allowedHost = (pol, host) => (pol.allow || []).some(d => host === d || host.endsWith('.' + d));
  const blockedHost = (pol, host) => !!host && !allowedHost(pol, host) && (pol.block || []).some(d => host === d || host.endsWith('.' + d));
  // Liste del gruppo (consentiti/bloccati): stesso esito di proxy, VPN e controllo dei siti
  function applyPolicy(rep, pol) {
    const host = F.hostOf(rep._ad?.url || '');
    if (host && allowedHost(pol, host)) Object.assign(rep, { level: 'safe', reasons: [] });
    else if (blockedHost(pol, host)) Object.assign(rep, { level: 'danger', pharma: true, reasons: ['Sito bloccato da chi amministra', ...(rep.reasons || []).filter(x => x !== 'Sito bloccato da chi amministra')] });
    return rep;
  }

  async function send(to, body) {
    if (!waConfigured()) return;
    await fetch(`${GRAPH}/${WA.phoneId}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${WA.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body, preview_url: false } }), signal: AbortSignal.timeout(15000) }).catch(() => {});
  }
  async function media(id) {
    const meta = await (await fetch(`${GRAPH}/${id}`, { headers: { Authorization: `Bearer ${WA.token}` }, signal: AbortSignal.timeout(15000) })).json();
    const r = await fetch(meta.url, { headers: { Authorization: `Bearer ${WA.token}` }, signal: AbortSignal.timeout(30000) });
    return Buffer.from(await r.arrayBuffer());
  }

  /** Analisi di un contenuto ricevuto (testo, link o testo letto da un'immagine) con le regole della persona. */
  async function analyze({ text = '', link = '', image = null, video = null }, link_) {
    const pol = link_ ? policyFor(link_.member) : {};
    const url = link || (F.inferContext(text).url || '');
    let rep;
    if (video) {
      if (!(await ocrAvailable()) || !(await ffmpegAvailable())) return { reply: 'Al momento non riesco a guardare i video 🙏\nMandami uno *screenshot* del momento in cui compare l\'offerta, oppure il testo della descrizione.' };
      const vt = await videoText(video).catch(() => '');
      const t = [vt, text].filter(Boolean).join('\n');
      const noVideoText = 'Nel video non sono riuscito a leggere scritte. Mandami uno *screenshot* del momento in cui compare l\'offerta, oppure il testo della descrizione. 🙏';
      if (!t.trim()) return { reply: noVideoText };
      if (!vt.trim()) { const r0 = REPORT.build({ text: t, kind: 'video', partial: true }, pol); if (!r0.pharma) return { reply: noVideoText }; }
      const ctx = F.inferContext(t);
      rep = REPORT.build({ text: t, url: ctx.url, channel: ctx.channel, kind: 'video', partial: true }, pol);
      rep._ad = { title: t.split('\n').find(l => l.trim().length > 8)?.trim().slice(0, 80) || 'Video', text: t, url: ctx.url, kind: 'video' };
    } else if (image) {
      if (!(await ocrAvailable())) return { reply: 'Al momento non riesco a leggere le immagini 🙏\nScrivimi il nome del prodotto o il testo dell\'annuncio, oppure mandami il link.' };
      const t = [await ocr(image).catch(() => ''), text].filter(Boolean).join('\n');
      if (!t.trim()) return { reply: 'Non riesco a leggere bene l\'immagine. Prova con uno screenshot più nitido, oppure scrivimi il testo.' };
      const ctx = F.inferContext(t);
      rep = REPORT.build({ text: t, url: ctx.url, channel: ctx.channel, kind: ctx.kind || 'message', partial: true }, pol);
      rep._ad = { title: t.split('\n').find(l => l.trim().length > 8)?.trim().slice(0, 80) || 'Immagine', text: t, url: ctx.url, kind: rep.kind };
    } else if (url && text.trim().length < url.length + 25) {
      // Sito irraggiungibile, lento o pagina di errore: regole offline sull'indirizzo (lista nera, nomi di farmaci)
      rep = await analyzeSite(url, pol).catch(() => null);
      if (!rep) {
        rep = REPORT.build({ text: [text, url.replace(/[-/._?=+]/g, ' ')].join('\n'), url, kind: 'web', partial: true }, pol);
        if (!rep.pharma && rep.level === 'safe' && !blockedHost(pol, F.hostOf(url) || '')) return { reply: 'Non riesco ad aprire questo sito in questo momento 🙏\nMandami uno *screenshot* della pagina o il nome del prodotto, così ti dico se è sicuro.' };
      }
      rep._ad = { title: F.hostOf(url), text: '', url, kind: 'web' };
    } else {
      rep = REPORT.build({ text, url, kind: url ? 'web' : 'message', partial: true }, pol);
      rep._ad = { title: text.slice(0, 80), text, url, kind: rep.kind };
    }
    applyPolicy(rep, pol);
    return { rep, reply: formatReply(rep) };
  }

  /** Messaggio in arrivo (webhook di Meta o anteprima nell'app). */
  async function incoming({ from, text = '', imageId = null, image = null, videoId = null, video = null, type = 'text', kind = '' }) {
    const code = (text.match(/\bATTIVA\s+([A-Z0-9]{6})\b/i) || [])[1];
    const chName = from.startsWith('tg-') ? 'Telegram' : 'WhatsApp';
    if (code) {
      const l = state.waLinks[code.toUpperCase()];
      if (!l || l.expires < Date.now()) return `Questo codice di attivazione non è più valido. Riprova dall'app FarmaScudo: sezione Telegram → Attiva su ${chName}.`;
      delete state.waLinks[code.toUpperCase()];
      state.whatsapp[from] = { device: l.device, member: l.member, since: Date.now() }; save();
      const m = memberOf(l.member);
      return `🛡️ *FarmaScudo è attivo su ${chName}*${m ? ` per ${m.name}` : ''}!\n\nQuando vedi un annuncio, un sito o una confezione di cui non sei sicuro, mandami:\n• uno *screenshot*, una *foto della confezione* o un *video*\n• il *link* del sito\n• oppure il *testo* del messaggio\n\nTi rispondo subito se è sicuro comprarlo e cos'è davvero il prodotto.\nPer disattivare scrivi *STOP*.`;
    }
    const link_ = state.whatsapp[from];
    if (/^\s*stop\s*$/i.test(text)) {
      if (!link_) return `FarmaScudo non è attivo in questa chat. Per attivarlo usa l'app FarmaScudo e tocca *Attiva su ${chName}*.`;
      delete state.whatsapp[from]; save();
      return `FarmaScudo è stato disattivato su ${chName === 'Telegram' ? 'questa chat' : 'questo numero'}. Per riattivarlo usa l'app. 👋`;
    }
    if (!link_) return `👋 Questo è il servizio FarmaScudo. Per usarlo, collega prima il telefono dall'app FarmaScudo e tocca *Attiva su ${chName}*.`;
    // Messaggio vuoto (/start, /help): breve aiuto invece di un verdetto. L'anteprima dell'app con testo letto (kind) prosegue.
    if (type === 'text' && !kind && !text.trim()) return 'Ciao! 👋 Mandami uno *screenshot*, una *foto della confezione*, un *video*, un *link* o il *testo* di un annuncio: ti dico subito se è sicuro.';
    if (!['text', 'image', 'video'].includes(type)) return 'Mandami uno screenshot, una foto della confezione, un video, un link o un testo. 🙏';
    const img = image || (imageId ? await media(imageId).catch(() => null) : null);
    const vid = video || (videoId ? await media(videoId).catch(() => null) : null);
    if ((imageId && !img) || (videoId && !vid)) return 'Non sono riuscito a scaricare il file 🙏 Riprova, oppure mandami uno screenshot più leggero o il testo dell\'annuncio.';
    // Testo già letto sul telefono (anteprima nell'app): stessa analisi di screenshot e video
    const { rep, reply } = kind === 'video' || kind === 'image'
      ? await (async () => { const ctx = F.inferContext(text); const pol = policyFor(link_.member); const r = REPORT.build({ text, url: ctx.url, channel: ctx.channel, kind: kind === 'video' ? 'video' : ctx.kind || 'message', partial: true }, pol);
          r._ad = { title: text.split('\n').find(l => l.trim().length > 8)?.trim().slice(0, 80) || (kind === 'video' ? 'Video' : 'Screenshot'), text, url: ctx.url, kind: r.kind }; applyPolicy(r, pol); return { rep: r, reply: formatReply(r) }; })()
      : await analyze({ text, image: img, video: vid }, link_);
    if (rep && rep.pharma) onEvent({ device: link_.device, member: link_.member, ad: { ...rep._ad, source: link_.preview ? 'Anteprima del canale' : chName }, rep });
    return reply;
  }

  /** Webhook di Meta: verifica (GET) e messaggi (POST). */
  async function webhook(req, res, url, raw) {
    if (req.method === 'GET') {
      const ok = url.searchParams.get('hub.mode') === 'subscribe' && WA.verify && url.searchParams.get('hub.verify_token') === WA.verify;
      res.writeHead(ok ? 200 : 403, { 'Content-Type': 'text/plain' });
      return res.end(ok ? url.searchParams.get('hub.challenge') : 'verifica non riuscita');
    }
    if (WA.secret) {
      const sig = String(req.headers['x-hub-signature-256'] || '').replace('sha256=', '');
      const exp = createHmac('sha256', WA.secret).update(raw).digest('hex');
      if (sig.length !== exp.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) { res.writeHead(401); return res.end(); }
    }
    res.writeHead(200); res.end(); // Meta vuole una risposta subito; l'analisi prosegue in background
    let body; try { body = JSON.parse(raw.toString('utf8')); } catch { return; }
    for (const entry of body.entry || []) for (const ch of entry.changes || []) for (const m of ch.value?.messages || []) {
      const reply = await incoming({ from: m.from, type: m.type, text: m.text?.body || m.image?.caption || m.video?.caption || '', imageId: m.image?.id || null, videoId: m.video?.id || null })
        .catch(() => 'Si è verificato un problema. Riprova tra poco. 🙏');
      await send(m.from, reply);
    }
  }

  /** Codice di attivazione per il telefono collegato (link wa.me con il messaggio già scritto). */
  function linkFor(dev) {
    let code; do code = randomBytes(3).toString('hex').toUpperCase(); while (state.waLinks[code]);
    state.waLinks[code] = { device: dev.id, member: dev.member, expires: Date.now() + 30 * 60e3 }; save();
    return { code, url: WA.number ? `https://wa.me/${WA.number}?text=${encodeURIComponent('ATTIVA ' + code)}` : null, tg: tgUser() ? `https://t.me/${tgUser()}?start=${code}` : null };
  }
  const linkedFor = devId => Object.entries(state.whatsapp).filter(([k, v]) => v.device === devId && !v.preview).map(([k]) => k.startsWith('tg-') ? 'telegram' : 'whatsapp');

  return { webhook, incoming, linkFor, linkedFor };
}
