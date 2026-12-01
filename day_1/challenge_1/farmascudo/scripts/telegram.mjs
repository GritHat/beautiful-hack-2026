// FarmaScudo – canale Telegram (API ufficiale dei bot, gratuita).
// Funziona in locale: il centro di controllo chiede i nuovi messaggi a Telegram (long polling),
// quindi NON servono HTTPS, indirizzi pubblici né account Business.
// Configurazione: crea un bot con @BotFather e avvia il centro con FS_TG_TOKEN=<token>.
// Attivazione dal telefono collegato: link https://t.me/<bot>?start=<codice> → "Avvia" in Telegram.
// Stessa analisi del canale WhatsApp: screenshot, foto, video, link e testi → rischio + classificazione + scheda prodotto.
export const TG = { token: process.env.FS_TG_TOKEN || '', username: '', api: (process.env.FS_TG_API || 'https://api.telegram.org').replace(/\/$/, '') };
export const tgConfigured = () => !!TG.token;

export function startTelegram({ incoming, log = () => {} }) {
  if (!TG.token) return null;
  const api = (method, body) => fetch(`${TG.api}/bot${TG.token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}), signal: AbortSignal.timeout(method === 'getUpdates' ? 40000 : 30000) }).then(r => r.json());
  const download = async fileId => {
    const f = await api('getFile', { file_id: fileId });
    if (!f.ok) return null;
    const r = await fetch(`${TG.api}/file/bot${TG.token}/${f.result.file_path}`, { signal: AbortSignal.timeout(60000) });
    return Buffer.from(await r.arrayBuffer());
  };
  // Formattazione: *grassetto* e _corsivo_ di WhatsApp → HTML di Telegram
  const toHtml = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|\s)_([^_\n]+)_/g, '$1<i>$2</i>');

  let offset = 0, stopped = false;
  (async () => {
    try { const me = await api('getMe'); TG.username = me.result?.username || ''; log(`  Canale Telegram attivo: @${TG.username}`); }
    catch (e) { log('  Canale Telegram non raggiungibile: ' + e.message); }
    while (!stopped) {
      try {
        const u = await api('getUpdates', { offset, timeout: 30, allowed_updates: ['message'] });
        // token sbagliato, un altro centro con lo stesso bot (409) o troppe richieste (429): attende invece di insistere
        if (!u.ok) { log('  Telegram: ' + (u.description || u.error_code)); await new Promise(r => setTimeout(r, u.error_code === 429 ? (u.parameters?.retry_after || 5) * 1000 : 15000)); continue; }
        for (const up of u.result || []) {
          offset = up.update_id + 1;
          const m = up.message; if (!m) continue;
          const from = 'tg-' + m.chat.id;
          const start = (m.text || '').match(/^\/start\s+([A-Za-z0-9]{6})/);
          // /start senza codice e /help → testo vuoto: il bot risponde con un breve aiuto
          const text = start ? `ATTIVA ${start[1]}` : /^\/stop\b/i.test(m.text || '') ? 'STOP' : /^\/(help|aiuto)\b/i.test(m.text || '') ? '' : (m.text || m.caption || '').replace(/^\/start(@\w+)?\s*$/, '');
          const photo = m.photo ? m.photo[m.photo.length - 1].file_id : m.document?.mime_type?.startsWith('image/') ? m.document.file_id : null;
          const video = m.video?.file_id || m.video_note?.file_id || (m.document?.mime_type?.startsWith('video/') ? m.document.file_id : null);
          api('sendChatAction', { chat_id: m.chat.id, action: 'typing' }).catch(() => {});
          const img = photo ? await download(photo).catch(() => null) : null, vid = video ? await download(video).catch(() => null) : null;
          const reply = (photo && !img) || (video && !vid)
            ? 'Non sono riuscito a scaricare il file 🙏 Riprova, oppure mandami uno screenshot più leggero o il testo dell\'annuncio.'
            // sticker, vocali, posizioni…: tipo 'other' → il bot spiega cosa può controllare
            : await incoming({ from, text, type: video ? 'video' : photo ? 'image' : (m.text || m.caption) ? 'text' : 'other', image: img, video: vid })
            .catch(() => 'Si è verificato un problema. Riprova tra poco. 🙏');
          await api('sendMessage', { chat_id: m.chat.id, text: toHtml(reply), parse_mode: 'HTML', disable_web_page_preview: true }).catch(() => {});
        }
      } catch { await new Promise(r => setTimeout(r, 5000)); }
    }
  })();
  return { stop: () => { stopped = true; } };
}
