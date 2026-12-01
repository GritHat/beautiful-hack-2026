/* FarmaScudo – content script: trova messaggi, video, inserzioni sponsorizzate, post e annunci nella pagina,
 * chiede l'analisi al motore e applica blocchi, avvisi, verifica del prodotto e confronto prezzi. */
(() => {
  // Non analizzare i frame interni, le pagine già protette e l'app FarmaScudo stessa.
  if (window.top !== window || document.documentElement.dataset.farmascudo || document.querySelector('meta[name="farmascudo"]')) return;
  document.documentElement.dataset.farmascudo = '1';

  const PHARMA = /farmac|medicin|compress|pastigl|capsul|ricetta|integrator|\bmg\b|viagra|v1agra|cialis|ozempic|0zempic|sildenafil|tadalafil|kamagra|xanax|x@nax|tramad|steroid|testosteron|mounjaro|m0unjaro|semaglut|pillol|melatonin|berberin|dimagr/i;
  const CARD_SEL = [
    'article', '[role="article"]', '[class*="annuncio"]', '[class*="listing"]', '[class*="item-card"]', '[class*="product-card"]', '[data-testid*="listing"]', 'li[class*="item"]',
    // video brevi (TikTok, Reels, YouTube Shorts) e messaggi (WhatsApp Web, Telegram Web, Messenger)
    '[data-e2e="recommend-list-item-container"]', 'ytd-reel-video-renderer', 'ytd-rich-item-renderer', '[class*="message-in"]', '.message', '[role="row"]',
    '[data-fs-card]',
  ].join(', ');
  const host = location.hostname.replace(/^www\./, '');
  const SOCIAL = { 'facebook.com': 'facebook', 'instagram.com': 'instagram', 'web.telegram.org': 'telegram', 'web.whatsapp.com': 'whatsapp', 'messenger.com': 'messenger',
    'subito.it': 'subito', 'ebay.it': 'ebay', 'vinted.it': 'vinted', 'tiktok.com': 'tiktok', 'youtube.com': 'youtube', 'x.com': 'x', 'threads.net': 'threads' };
  const siteChannel = Object.entries(SOCIAL).find(([d]) => host.endsWith(d))?.[1];
  const done = new WeakSet();
  let pageChecked = false;

  function kindOf(el) {
    const t = el.innerText || '';
    if (el.dataset.fsKind) return el.dataset.fsKind;
    if (/\b(sponsorizzat[oa]|sponsored|promoted|pubblicit[àa])\b/i.test(t.slice(0, 300))) return 'sponsored';
    if (el.querySelector('video') || /^(ytd-reel|ytd-rich)/i.test(el.tagName) || el.matches('[data-e2e*="video"], [data-e2e="recommend-list-item-container"]')) return 'video';
    if (['whatsapp', 'telegram', 'messenger'].includes(siteChannel) || el.matches('[class*="message"], [role="row"]')) return 'message';
    if (['facebook', 'instagram', 'x', 'threads'].includes(siteChannel)) return 'post';
    return 'listing';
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
    const hasExt = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
    if (!hasExt && window.FarmaScudoReport) {
      // Modalità demo senza estensione: stesso motore eseguito direttamente nella pagina.
      return Promise.resolve(items.map(it => window.FarmaScudoReport.build({ key: it.key, text: it.text, title: it.title, url: it.url ? (/^https?:/.test(it.url) ? it.url : 'https://' + it.url) : location.href, channel: it.channel || channel, kind: it.kind, html: links })));
    }
    return new Promise(res => chrome.runtime.sendMessage({ type: 'analyze', page: { url: location.href, channel, links }, items }, r => res(r?.results || [])));
  }

  async function scanCards() {
    const list = cards();
    if (!list.length) return false;
    list.forEach((el, i) => { done.add(el); el.dataset.fsKey = Date.now() + '-' + i; });
    // Link del venditore dentro il post/inserzione (non l'indirizzo del social): serve a riconoscere i siti autorizzati.
    const linkOf = el => [...el.querySelectorAll('a[href^="http"]')].map(a => a.href).find(h => !h.includes(location.hostname))
      || ((el.innerText || '').match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:it|com|eu|shop|store|top|xyz|ru|cc|site|online)\b(?:\/[^\s]*)?/i) || [''])[0];
    const results = await send(list.map(el => ({ key: el.dataset.fsKey, kind: kindOf(el), channel: el.dataset.fsChannel, url: linkOf(el),
      title: (el.querySelector('h1,h2,h3,h4,strong,b')?.innerText || '').slice(0, 120), text: (el.innerText + ' ' + (el.querySelector('video')?.getAttribute('aria-label') || '')).slice(0, 3000) })), siteChannel || 'annunci');
    for (const r of results) {
      const el = document.querySelector(`[data-fs-key="${r.key}"]`);
      if (el && r.pharma) mark(el, r);
    }
    return true;
  }

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = n => n == null ? '' : n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });

  function productHtml(p) {
    if (!p) return '';
    return `<div class="fs-prod ${p.consistent ? '' : 'fs-prod-ko'}"><b>💊 ${p.consistent ? 'Cosa stai comprando' : 'Attenzione: prodotto descritto in modo ingannevole'}</b>
      <span>${esc(p.name)} · <b>${esc(p.actual)}</b>${p.consistent || !p.declared ? '' : ` (l'annuncio dice: ${esc(p.declared.toLowerCase())})`}</span>
      ${p.issues.length ? `<span>${esc(p.issues[0])}</span>` : ''}
      ${p.what ? `<span>${esc(p.what)}</span>` : ''}
      ${p.side.length ? `<span>Effetti collaterali: ${esc(p.side.join('; '))}</span>` : ''}</div>`;
  }

  function pricesHtml(pr) {
    if (!pr) return '';
    return `<details class="fs-prices"><summary>💶 Confronta i prezzi${pr.saving > 0 ? ` – risparmi fino a ${eur(pr.saving)}` : ''}</summary>
      <ol>${pr.offers.map((o, i) => `<li>${i === 0 ? '⭐ ' : ''}<b>${esc(o.seller)}</b>${o.generic ? ' (equivalente generico)' : ''}${o.current ? ' (questo sito)' : ''} – ${eur(o.total)}${o.ship ? ` con spedizione` : ''}</li>`).join('')}</ol>
      <small>Solo farmacie autorizzate dal Ministero della Salute · prezzi dimostrativi</small></details>`;
  }

  function eduHtml(e) {
    if (!e) return '';
    return `<details class="fs-edu" open><summary>⚠️ ${esc(e.title)}</summary><ul>${e.risks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <p><b>Come comprare in sicurezza:</b> ${esc(e.steps.map(s => s.t).join(' · '))}</p></details>`;
  }

  function mark(el, r) {
    el.classList.add('fs-card', 'fs-' + r.level);
    const tag = document.createElement('div');
    tag.className = 'fs-tag fs-tag-' + r.level;
    tag.setAttribute('role', r.level === 'danger' ? 'alert' : 'status');
    const kind = r.kindLabel ? r.kindLabel.toLowerCase() : 'annuncio';
    const label = r.level === 'danger' ? `🛡️ Bloccato da FarmaScudo · ${r.kindLabel || 'Annuncio'}` : r.level === 'warning' ? `⚠️ Attenzione, contenuto sospetto · ${r.kindLabel || 'Annuncio'}` : `✅ Verificato su dati ufficiali · ${r.kindLabel || 'Annuncio'}`;
    tag.innerHTML = `<b>${label}</b><span>${esc((r.level === 'safe' ? r.positives : r.reasons).slice(0, 2).join(' · '))}</span>${r.level !== 'danger' ? productHtml(r.product) + pricesHtml(r.prices) : ''}`;
    if (r.level === 'danger') {
      const veil = document.createElement('div');
      veil.className = 'fs-veil';
      veil.innerHTML = `<div class="fs-veil-box"><div class="fs-veil-ic" aria-hidden="true">🛡️</div><b>Contenuto nascosto</b><span>Vendita illegale di farmaci in questo ${esc(kind)}: ${esc(r.reasons[0] || '')}</span>
        ${r.education ? `<span class="fs-veil-risk">${esc(r.education.risks[0])}</span>` : ''}${r.product && !r.product.consistent ? `<span class="fs-veil-risk">💊 ${esc(r.product.issues[0])}</span>` : ''}</div>`;
      el.appendChild(veil);
      el.querySelectorAll('video').forEach(v => { v.pause(); v.muted = true; });
    }
    el.prepend(tag);
  }

  async function scanPage() {
    if (pageChecked) return;
    pageChecked = true;
    const text = document.body.innerText.slice(0, 20000);
    if (!PHARMA.test(text)) return;
    const [r] = await send([{ key: 'page', title: document.title, text, kind: 'web' }], siteChannel);
    if (!r || !r.pharma) return;
    if (r.level === 'danger') blockPage(r);
    else if (r.level === 'warning') banner(r);
    else banner(r, true);
  }

  function blockPage(r) {
    const o = document.createElement('div');
    o.className = 'fs-overlay';
    o.setAttribute('role', 'alertdialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'fs-h');
    o.innerHTML = `<div class="fs-box">
      <div class="fs-shield" aria-hidden="true">🛡️</div>
      <div class="fs-pill">FarmaScudo ha bloccato questa pagina</div>
      <h1 id="fs-h" tabindex="-1">Ti abbiamo protetto</h1>
      <p class="fs-lead">Qui qualcuno vende <b>farmaci in modo illegale</b>. Potrebbero essere falsi e pericolosi per la salute.</p>
      <ul>${r.reasons.slice(0, 3).map(x => `<li>✕ ${esc(x)}</li>`).join('')}</ul>
      ${eduHtml(r.education)}
      ${r.product ? productHtml(r.product) : ''}
      <p class="fs-note">Se ti serve un farmaco, chiedi al medico o al farmacista.</p>
      <div class="fs-actions"><button class="fs-btn fs-primary" id="fs-back">← Torna indietro</button></div>
      <button class="fs-link" id="fs-unlock">🔒 Sblocca (serve il PIN di un familiare o amministratore)</button>
    </div>`;
    document.documentElement.appendChild(o);
    document.body.style.overflow = 'hidden';
    o.querySelector('#fs-h').focus();
    o.querySelector('#fs-back').onclick = () => (history.length > 1 ? history.back() : location.replace('about:blank'));
    o.querySelector('#fs-unlock').onclick = e => { e.target.textContent = 'Lo sblocco è riservato a chi amministra la protezione (demo).'; };
  }

  function banner(r, ok) {
    const b = document.createElement('div');
    b.className = 'fs-banner ' + (ok ? 'fs-banner-ok' : 'fs-banner-warn');
    b.setAttribute('role', 'status');
    b.innerHTML = (ok
      ? `<b>✅ FarmaScudo: venditore verificato</b><span>${esc(r.positives.join(' · ') || 'Nessun problema rilevato')}</span>`
      : `<b>⚠️ Attenzione: questa pagina presenta elementi sospetti</b><span>${esc(r.reasons.join(' · '))}. Prima di comprare chiedi al tuo farmacista.</span>`)
      + `<button aria-label="Chiudi">×</button><div class="fs-banner-more">${productHtml(r.product)}${pricesHtml(r.prices)}</div>`;
    b.querySelector('button').onclick = () => b.remove();
    document.documentElement.appendChild(b);
  }

  (async () => {
    const hadCards = await scanCards();
    if (!hadCards) await scanPage();
    // Pagine dinamiche (social, video, chat, scroll infinito): ricontrolla i nuovi contenuti.
    let t;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(scanCards, 800); }).observe(document.body, { childList: true, subtree: true });
  })();
})();
