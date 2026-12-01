/* FarmaScudo – service worker dell'estensione: motore di analisi, blocco di rete, menu contestuale,
 * collegamento al servizio di sistema locale (che inoltra gli esiti al centro di controllo). */
importScripts('lib/data.js', 'lib/products.js', 'lib/engine.js', 'lib/education.js', 'lib/offers.js', 'lib/report.js');
const F = self.FarmaScudo, REPORT = self.FarmaScudoReport;
const AGENT = 'http://127.0.0.1:7878';

// 1) Blocco a livello di rete dei domini già segnalati (lista nera aggiornabile).
async function syncBlockRules() {
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map(r => r.id),
    addRules: [{ id: 1, priority: 1, action: { type: 'redirect', redirect: { extensionPath: '/blocked.html' } },
      condition: { requestDomains: F.blocklist, resourceTypes: ['main_frame'] } }],
  });
}

// Regole dal servizio di sistema (modalità gestita: le decide l'amministratore).
let policy = { policy: 'standard', simple: false };
async function syncPolicy() {
  try { const s = await (await fetch(AGENT + '/status', { signal: AbortSignal.timeout(1500) })).json(); policy = s.policy || policy; await chrome.storage.local.set({ agent: { name: s.name, mode: s.mode } }); }
  catch { await chrome.storage.local.set({ agent: null }); }
}

chrome.runtime.onInstalled.addListener(async () => {
  await syncBlockRules();
  const cur = await chrome.storage.local.get(['stats']);
  if (!cur.stats) await chrome.storage.local.set({ stats: { scanned: 0, blocked: 0, warned: 0, misleading: 0 }, recent: [] });
  chrome.contextMenus.create({ id: 'fs-check', title: 'Controlla con FarmaScudo', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'fs-image', title: 'Controlla questa immagine con FarmaScudo', contexts: ['image'] });
  chrome.notifications.create('welcome', { type: 'basic', iconUrl: 'icons/icon-192.png', title: 'FarmaScudo è attivo',
    message: 'Non devi fare nulla: controlliamo noi messaggi, video, inserzioni e annunci di farmaci mentre navighi.' });
  syncPolicy();
});
chrome.runtime.onStartup.addListener(syncPolicy);

async function record(results, page) {
  const { stats = { scanned: 0, blocked: 0, warned: 0, misleading: 0 }, recent = [] } = await chrome.storage.local.get(['stats', 'recent']);
  for (const r of results) {
    stats.scanned++;
    if (r.level === 'danger') stats.blocked++;
    if (r.level === 'warning') stats.warned++;
    if (r.product && !r.product.consistent) stats.misleading = (stats.misleading || 0) + 1;
    if (r.level !== 'safe' && r.pharma) recent.unshift({ title: r.title, host: page.host, level: r.level, score: r.score, kind: r.kindLabel, time: Date.now() });
  }
  await chrome.storage.local.set({ stats, recent: recent.slice(0, 15) });
  chrome.action.setBadgeText({ text: stats.blocked ? String(stats.blocked) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#b42727' });
  const dangerous = results.filter(r => r.level === 'danger');
  if (dangerous.length) {
    const d = dangerous[0];
    chrome.notifications.create({ type: 'basic', iconUrl: 'icons/icon-192.png', priority: 2,
      title: `FarmaScudo ha bloccato ${dangerous.length > 1 ? dangerous.length + ' offerte pericolose' : (d.kindLabel ? 'un ' + d.kindLabel.toLowerCase() : 'un annuncio') + ' pericoloso'}`,
      message: `${d.reasons[0] || ''}. ${d.education?.risks[0] || ''}`.slice(0, 250) });
  }
  // Inoltro al servizio di sistema (che informa il centro di controllo della famiglia/organizzazione)
  for (const r of results.filter(x => x.pharma && (x.level !== 'safe' || (x.product && !x.product.consistent)))) {
    fetch(AGENT + '/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: r.title, text: r.text, url: page.url, channel: r.channel, kind: r.kind, source: page.host }) }).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === 'analyze') {
    const host = F.hostOf(msg.page.url);
    const results = msg.items.map(it => ({ ...REPORT.build({ key: it.key, text: it.text, title: it.title, url: it.url ? (/^https?:/.test(it.url) ? it.url : 'https://' + it.url) : msg.page.url, channel: it.channel || msg.page.channel, kind: it.kind, html: msg.page.links }, policy), text: it.text.slice(0, 2000), channel: it.channel || msg.page.channel }));
    record(results, { host, url: msg.page.url }).then(() => reply({ results: results.map(({ text, ...r }) => r) }));
    return true;
  }
  if (msg.type === 'stats') { chrome.storage.local.get(['stats', 'recent', 'agent']).then(reply); return true; }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'fs-check' && info.selectionText) {
    const r = REPORT.build({ text: info.selectionText, url: tab?.url }, policy);
    const msg = !r.pharma ? 'Il testo non riguarda la vendita di farmaci.'
      : `${r.verdict}. ${r.reasons.slice(0, 2).join('. ')}${r.product ? `. Prodotto: ${r.product.actual}${r.product.consistent ? '' : ' – descrizione ingannevole'}` : ''}`;
    chrome.notifications.create({ type: 'basic', iconUrl: 'icons/icon-192.png', priority: 2, title: 'FarmaScudo – controllo del testo', message: msg.slice(0, 250) });
  }
  if (info.menuItemId === 'fs-image') {
    // La lettura del testo nelle immagini avviene nell'app (sul dispositivo): la apriamo sulla scheda Controlla.
    chrome.tabs.create({ url: 'http://localhost:8080/app/#scan' });
  }
});
