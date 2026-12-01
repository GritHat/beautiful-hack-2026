/* FarmaScudo – content script.
 * Trova nella pagina messaggi (WhatsApp Web, Telegram Web, Messenger), video, inserzioni sponsorizzate,
 * post, annunci e riquadri pubblicitari; chiede l'analisi al motore; blocca la pagina se è un negozio che vende
 * farmaci in modo illegale o prodotti non conformi; oscura i singoli contenuti pericolosi; mostra la verifica
 * del prodotto e le alternative lecite; nasconde pubblicità e popup se la persona lo ha scelto. */
(() => {
  const hasExt = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
  // App FarmaScudo: segnala che l'estensione è attiva e non analizzare la pagina.
  if (document.querySelector('meta[name="farmascudo"]')) { if (hasExt) document.documentElement.dataset.farmascudoExt = chrome.runtime.getManifest().version; return; }
  if (document.documentElement.dataset.farmascudo) return;
  document.documentElement.dataset.farmascudo = '1';
  const inFrame = window.top !== window;

  const PHARMA = /farmac|medicin|compress|pastigl|capsul|ricetta|prescription|pharmacy|integrator|\bmg\b|viagra|v1agra|cialis|ozempic|0zempic|sildenafil|tadalafil|kamagra|xanax|x@nax|tramad|steroid|testosteron|mounjaro|m0unjaro|semaglut|pillol|pills?\b|melatonin|berberin|dimagr|modafinil|alprazolam/i;
  const CARD_SEL = [
    'article', '[role="article"]', '[class*="annuncio"]', '[class*="listing"]', '[class*="item-card"]', '[data-testid*="listing"]',
    '[data-e2e="recommend-list-item-container"]', 'ytd-reel-video-renderer', 'ytd-rich-item-renderer', '[class*="message-in"]', '[class*="message-out"]', '.message', '[role="row"]',
    '[data-fs-card]',
  ].join(', ');
  const host = location.hostname.replace(/^www\./, '');
  const SOCIAL = { 'facebook.com': 'facebook', 'instagram.com': 'instagram', 'web.telegram.org': 'telegram', 'web.whatsapp.com': 'whatsapp', 'messenger.com': 'messenger',
    'subito.it': 'subito', 'ebay.it': 'ebay', 'vinted.it': 'vinted', 'tiktok.com': 'tiktok', 'youtube.com': 'youtube', 'x.com': 'x', 'threads.net': 'threads' };
  const siteChannel = Object.entries(SOCIAL).find(([d]) => host.endsWith(d))?.[1];
  const done = new WeakSet();
  let pageChecked = false, unlockMode = 'self', frameScans = 0;

  /* --------------------------------------------- pubblicità e popup (facoltativo) */
  const AD_SEL = 'ins.adsbygoogle, [id^="google_ads"], [id^="div-gpt-ad"], iframe[src*="doubleclick"], iframe[src*="googlesyndication"], iframe[id^="google_ads_iframe"], [class*="taboola"], [id*="taboola"], [class*="outbrain"], [data-ad-slot], [class~="ad-banner"], [class~="adsbox"], [class*="sponsored-ad"], [id^="ad-"][id*="banner"], .ad-container, .advertisement';
  async function adblock() {
    if (!hasExt || inFrame) return;
    const { adblock = true } = await chrome.storage.local.get('adblock');
    if (!adblock) return;
    document.documentElement.dataset.fsPopupGuard = '1';
    const st = document.createElement('style');
    st.textContent = `${AD_SEL} { display: none !important; }`;
    (document.head || document.documentElement).appendChild(st);
    const n = document.querySelectorAll(AD_SEL).length;
    if (n) chrome.runtime.sendMessage({ type: 'ads-hidden', n });
    window.addEventListener('message', e => { if (e.source === window && e.data?.__farmascudo === 'popup-blocked') { chrome.runtime.sendMessage({ type: 'popup-blocked' }); toast('🛡️ Popup bloccato da FarmaScudo'); } });
  }

  /* ---------------------------------------------------------------- analisi */
  function kindOf(el) {
    const t = el.innerText || '';
    if (el.dataset.fsKind) return el.dataset.fsKind;
    if (inFrame) return 'sponsored';
    if (/\b(sponsorizzat[oa]|sponsored|promoted|pubblicit[àa])\b/i.test(t.slice(0, 300))) return 'sponsored';
    if (el.querySelector('video') || /^(ytd-reel|ytd-rich)/i.test(el.tagName) || el.matches('[data-e2e="recommend-list-item-container"]')) return 'video';
    if (['whatsapp', 'telegram', 'messenger'].includes(siteChannel) || el.matches('[class*="message"], [role="row"]')) return 'message';
    if (['facebook', 'instagram', 'x', 'threads'].includes(siteChannel)) return 'post';
    return 'listing';
  }
  // È un negozio? Pulsanti di acquisto, carrello, prezzi, dati strutturati di prodotto.
  function isCommerce() {
    const buy = /aggiungi al carrello|aggiungi alla borsa|add to cart|add to basket|acquista ora|compra ora|compra subito|buy now|order now|ordina ora|checkout|procedi all'acquisto|carrello|shopping cart|\bcart\b/i;
    const controls = [...document.querySelectorAll('button, a, input[type=submit], [role=button]')].slice(0, 400).map(e => e.innerText || e.value || e.getAttribute('aria-label') || '').join(' ');
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent).join(' ');
    const prices = (document.body.innerText.match(/(€|\$|£|EUR|USD)\s?\d+([.,]\d{2})?|\d+([.,]\d{2})?\s?(€|EUR|USD)/g) || []).length;
    return buy.test(controls) || /"@type"\s*:\s*"(Product|Offer)"/.test(ld) || document.querySelector('meta[property="og:type"][content="product"]') !== null || prices >= 3;
  }
  function cards() {
    return [...document.querySelectorAll(CARD_SEL)].filter(el => {
      if (done.has(el) || el.closest('.fs-overlay')) return false;
      const t = (el.innerText || '') + ' ' + (el.querySelector('video')?.getAttribute('aria-label') || '');
      return t.length > 30 && t.length < 4000 && PHARMA.test(t) && !el.querySelector(CARD_SEL);
    });
  }
  function send(items, channel) {
    const links = [...document.querySelectorAll('a[href*="salute.gov.it"]')].map(a => a.href).join(' ');
    if (!hasExt && window.FarmaScudoReport) {
      // Pagine di prova senza estensione: stesso motore eseguito nella pagina.
      // Come nell'estensione: un singolo post su social e marketplace si valuta come contenuto, non come pagina della piattaforma
      const R = window.FarmaScudoReport, FS = window.FarmaScudo;
      return Promise.resolve(items.map(it => {
        const ad = { key: it.key, text: it.text, title: it.title, url: it.url ? (/^https?:/.test(it.url) ? it.url : 'https://' + it.url) : location.href, channel: it.channel || channel, kind: it.kind, commerce: it.commerce, html: links };
        const r = R.build(ad);
        if (it.key === 'page' || r.level !== 'warning' || !FS?.isPlatform(FS.hostOf(ad.url))) return r;
        const p = R.build({ ...ad, partial: true });
        return p.level === 'danger' ? p : r;
      }));
    }
    if (!hasExt) return Promise.resolve([]);
    return new Promise(res => chrome.runtime.sendMessage({ type: 'analyze', page: { url: location.href, channel, links }, items }, r => { unlockMode = r?.unlock || 'self'; res(r?.results || []); }));
  }
  const linkOf = el => [...el.querySelectorAll('a[href^="http"]')].map(a => a.href).find(h => !h.includes(location.hostname))
    || ((el.innerText || '').match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:it|com|eu|shop|store|top|xyz|ru|cc|site|online|net|org)\b(?:\/[^\s]*)?/i) || [''])[0];

  async function scanCards() {
    const list = cards();
    if (!list.length) return false;
    list.forEach((el, i) => { done.add(el); el.dataset.fsKey = Date.now() + '-' + i; });
    const results = await send(list.map(el => ({ key: el.dataset.fsKey, kind: kindOf(el), channel: el.dataset.fsChannel, url: linkOf(el),
      title: (el.querySelector('h1,h2,h3,h4,strong,b')?.innerText || '').slice(0, 120), text: (el.innerText + ' ' + (el.querySelector('video')?.getAttribute('aria-label') || '')).slice(0, 3000) })), siteChannel || 'annunci');
    for (const r of results) { const el = document.querySelector(`[data-fs-key="${r.key}"]`); if (el && r.pharma) mark(el, r); }
    return true;
  }

  /* --------------------------------------------------------------- interfaccia */
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function productHtml(p) {
    if (!p) return '';
    return `<div class="fs-prod ${p.consistent ? '' : 'fs-prod-ko'}"><b>💊 ${p.consistent ? 'Cosa stai comprando' : 'Prodotto non conforme'}</b>
      <span>${esc(p.name)} · <b>${esc(p.actual)}</b>${p.consistent || !p.declared || p.declared === 'Non indicato' ? '' : ` (presentato come: ${esc(p.declared.toLowerCase())})`}</span>
      ${p.issues.length ? `<span>${esc(p.issues[0])}</span>` : ''}${p.what ? `<span>${esc(p.what)}</span>` : ''}
      ${p.side.length ? `<span>Effetti collaterali: ${esc(p.side.join('; '))}</span>` : ''}</div>`;
  }
  function pricesHtml(pr) {
    if (!pr) return '';
    return `<details class="fs-prices"><summary>💶 Confronta e risparmia</summary>
      ${pr.equivalents.length ? `<p>Equivalenti AIFA con lo stesso principio attivo (${esc(pr.active)}): ${esc(pr.equivalents.join(', '))}</p>` : ''}
      <p>${pr.search.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)} ↗</a>`).join(' · ')}</p>
      <small>Compra solo da farmacie con il logo comune UE che rimanda al Ministero della Salute.</small></details>`;
  }
  function eduHtml(e) {
    if (!e) return '';
    return `<details class="fs-edu" open><summary>⚠️ ${esc(e.title)}</summary><ul>${e.risks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <p><b>Come comprare in sicurezza:</b> ${esc(e.steps.map(s => s.t).join(' · '))}</p></details>`;
  }
  function toast(text) {
    const t = document.createElement('div'); t.className = 'fs-toast'; t.setAttribute('role', 'status'); t.textContent = text;
    document.documentElement.appendChild(t); setTimeout(() => t.remove(), 3500);
  }

  function mark(el, r) {
    if (inFrame && r.level === 'danger') {
      document.body.innerHTML = `<div class="fs-frame-veil" role="img" aria-label="Pubblicità di farmaci illegale bloccata da FarmaScudo">🛡️ Pubblicità di farmaci bloccata<br><small>${esc(r.reasons[0] || '')}</small></div>`;
      return;
    }
    el.classList.add('fs-card', 'fs-' + r.level);
    const tag = document.createElement('div');
    tag.className = 'fs-tag fs-tag-' + r.level;
    tag.setAttribute('role', r.level === 'danger' ? 'alert' : 'status');
    const label = r.level === 'danger' ? `🛡️ Bloccato da FarmaScudo · ${r.kindLabel || 'Annuncio'}` : r.level === 'warning' ? `⚠️ Attenzione, contenuto sospetto · ${r.kindLabel || 'Annuncio'}` : `✅ Verificato su dati ufficiali · ${r.kindLabel || 'Annuncio'}`;
    tag.innerHTML = `<b>${label}</b><span>${esc((r.level === 'safe' ? r.positives : r.reasons).slice(0, 2).join(' · '))}</span>${r.level !== 'danger' ? productHtml(r.product) + pricesHtml(r.prices) : ''}`;
    if (r.level === 'danger') {
      const veil = document.createElement('div');
      veil.className = 'fs-veil';
      veil.innerHTML = `<div class="fs-veil-box"><div class="fs-veil-ic" aria-hidden="true">🛡️</div><b>Contenuto nascosto</b><span>Vendita illegale di farmaci: ${esc(r.reasons[0] || '')}</span>
        ${r.product && !r.product.consistent ? `<span class="fs-veil-risk">💊 ${esc(r.product.issues[0])}</span>` : ''}${r.education ? `<span class="fs-veil-risk">${esc(r.education.risks[0])}</span>` : ''}</div>`;
      el.appendChild(veil);
      el.querySelectorAll('video').forEach(v => { v.pause(); v.muted = true; });
      el.querySelectorAll('a, button').forEach(a => { a.setAttribute('tabindex', '-1'); a.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); }, true); });
    }
    el.prepend(tag);
  }

  async function scanPage() {
    if (pageChecked) return;
    pageChecked = true;
    // Inizio e fine della pagina: nel piè di pagina ci sono P.IVA e logo del Ministero
    const all = document.body.innerText;
    const text = all.length > 20000 ? all.slice(0, 15000) + '\n' + all.slice(-5000) : all;
    if (!PHARMA.test(text + ' ' + document.title)) return;
    const [r] = await send([{ key: 'page', title: document.title, text, kind: inFrame ? 'sponsored' : 'web', commerce: isCommerce() }], siteChannel);
    if (!r || !r.pharma) return;
    if (inFrame) { if (r.level === 'danger') mark(document.body, r); return; }
    if (r.level === 'danger') blockPage(r);
    else if (r.level === 'warning') banner(r);
    else if (r.product || r.positives.length) banner(r, true);
  }

  function blockPage(r) {
    const o = document.createElement('div');
    o.className = 'fs-overlay';
    o.setAttribute('role', 'alertdialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'fs-h');
    o.innerHTML = `<div class="fs-box">
      <div class="fs-shield" aria-hidden="true">🛡️</div>
      <div class="fs-pill">FarmaScudo ha bloccato ${esc(host)}</div>
      <h1 id="fs-h" tabindex="-1">Ti abbiamo protetto</h1>
      <p class="fs-lead">${r.product && !r.product.consistent && !r.reasons.some(x => /ricetta|non autorizzat/i.test(x)) ? 'Questo sito vende un <b>prodotto non conforme</b>: non è quello che promette.' : 'Questo sito vende <b>farmaci in modo illegale</b>. Potrebbero essere falsi e pericolosi per la salute.'}</p>
      <ul>${r.reasons.slice(0, 4).map(x => `<li>✕ ${esc(x)}</li>`).join('')}</ul>
      ${r.product ? productHtml(r.product) : ''}
      ${eduHtml(r.education)}
      <p class="fs-note">Se ti serve un farmaco, chiedi al medico o al farmacista. Online si comprano solo farmaci senza ricetta, da farmacie con il logo del Ministero della Salute.</p>
      <div class="fs-actions"><button class="fs-btn fs-primary" id="fs-back">← Torna indietro</button><button class="fs-btn" id="fs-listen">🔊 Ascolta</button></div>
      <div id="fs-unlock-box">${!hasExt ? '' : unlockMode === 'self' ? '<button class="fs-link" id="fs-unlock">Ho capito i rischi: mostra comunque la pagina</button>'
        : '<p class="fs-note">Questo sito può essere consentito solo da chi amministra la protezione.</p>'}</div>
    </div>`;
    document.documentElement.appendChild(o);
    document.body.style.overflow = 'hidden';
    document.querySelectorAll('video, audio').forEach(v => v.pause());
    o.querySelector('#fs-h').focus();
    o.querySelector('#fs-back').onclick = () => (history.length > 1 ? history.back() : location.replace('about:blank'));
    o.querySelector('#fs-listen').onclick = e => {
      const btn = e.currentTarget;
      fsSay([o.querySelector('h1').textContent, o.querySelector('.fs-lead').textContent, ...[...o.querySelectorAll('li')].map(l => l.textContent.replace('✕', ''))].join('. '),
        () => { btn.textContent = 'Lettura non disponibile su questo computer'; });
    };
    o.querySelector('#fs-unlock')?.addEventListener('click', () => {
      o.querySelector('#fs-unlock-box').innerHTML = `<label class="fs-confirm"><input type="checkbox" id="fs-ok"> Ho letto i rischi e non comprerò farmaci da questo sito</label><button class="fs-btn" id="fs-show">Mostra la pagina</button>`;
      o.querySelector('#fs-show').onclick = () => {
        if (!o.querySelector('#fs-ok').checked) return o.querySelector('#fs-ok').focus();
        chrome.runtime.sendMessage({ type: 'unlock', host }, res => { if (res?.ok) { o.remove(); document.body.style.overflow = ''; } });
      };
    });
  }

  function banner(r, ok) {
    if (ok) return okBadge(r);
    const b = document.createElement('div');
    b.className = 'fs-banner ' + (ok ? 'fs-banner-ok' : 'fs-banner-warn');
    b.setAttribute('role', 'status');
    b.innerHTML = (ok ? `<b>✅ FarmaScudo: ${r.positives.length ? 'venditore verificato' : 'nessun problema rilevato'}</b><span>${esc(r.positives.join(' · '))}</span>`
      : `<b>⚠️ Attenzione: questa pagina presenta elementi sospetti</b><span>${esc(r.reasons.join(' · '))}. Prima di comprare chiedi al tuo farmacista.</span>`)
      + `<button aria-label="Chiudi">×</button><div class="fs-banner-more">${productHtml(r.product)}${pricesHtml(r.prices)}</div>`;
    b.querySelector('button').onclick = () => b.remove();
    document.documentElement.appendChild(b);
  }

  // Esito positivo: piccolo avviso nell'angolo che sparisce da solo (resta se ci passi sopra o lo apri)
  function okBadge(r) {
    const b = document.createElement('div');
    b.className = 'fs-ok';
    b.setAttribute('role', 'status');
    b.innerHTML = `<span>✅ ${r.positives.length ? 'Venditore verificato' : 'Nessun problema'}</span>${r.product || r.prices ? '<button class="fs-ok-more" aria-expanded="false">Dettagli</button>' : ''}<div class="fs-ok-body" hidden>${esc(r.positives.join(' · '))}${productHtml(r.product)}${pricesHtml(r.prices)}</div>`;
    document.documentElement.appendChild(b);
    let keep = false, t;
    const hide = () => { if (!keep) { b.classList.add('fs-ok-out'); setTimeout(() => b.remove(), 400); } };
    const arm = ms => { clearTimeout(t); t = setTimeout(hide, ms); };
    b.addEventListener('mouseenter', () => clearTimeout(t));
    b.addEventListener('mouseleave', () => arm(1000));
    b.addEventListener('focusin', () => clearTimeout(t));
    b.querySelector('.fs-ok-more')?.addEventListener('click', e => { keep = true; clearTimeout(t); const body = b.querySelector('.fs-ok-body'); body.hidden = !body.hidden; e.target.setAttribute('aria-expanded', String(!body.hidden)); if (body.hidden) { keep = false; arm(1000); } });
    arm(1500);
  }

  async function run() {
    const hadCards = inFrame ? false : await scanCards();
    if (!hadCards) await scanPage();
  }
  if (hasExt) chrome.runtime.onMessage.addListener(m => { if (m.type === 'rescan') { pageChecked = false; run(); } });
  adblock();
  run().then(() => {
    // Pagine dinamiche (social, video, chat, scorrimento infinito): ricontrolla i nuovi contenuti.
    let t;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { if (inFrame) { if (frameScans++ < 3) { pageChecked = false; scanPage(); } } else scanCards(); }, 900); }).observe(document.body, { childList: true, subtree: true });
  });
})();

/* Lettura ad alta voce: voce del browser se disponibile, altrimenti voce del sistema (servizio di sistema). */
function fsSay(text, onFail) {
  const go = voices => {
    if (voices.length) {
      speechSynthesis.cancel();
      const it = voices.find(v => /^it/i.test(v.lang));
      (String(text).match(/[^.!?;\n]+[.!?;\n]*/g) || [text]).forEach(p => { const u = new SpeechSynthesisUtterance(p.trim()); u.lang = 'it-IT'; if (it) u.voice = it; speechSynthesis.speak(u); });
      return;
    }
    chrome.runtime.sendMessage({ type: 'speak', text }, r => { if (!r || !r.ok) onFail && onFail(); });
  };
  if (!('speechSynthesis' in window)) return go([]);
  const v = speechSynthesis.getVoices();
  if (v.length) return go(v);
  let done = false;
  const fin = () => { if (!done) { done = true; go(speechSynthesis.getVoices()); } };
  speechSynthesis.addEventListener('voiceschanged', fin, { once: true });
  setTimeout(fin, 900);
}
