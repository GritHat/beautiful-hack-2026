/* FarmaScudo – service worker dell'estensione.
 *  - motore di analisi (stesso codice di app e servizio di sistema)
 *  - blocco di rete: i siti in lista nera non vengono nemmeno caricati (declarativeNetRequest)
 *  - la lista nera cresce: siti di vendita bloccati per contenuto + lista condivisa dal centro di controllo
 *  - blocco di pubblicità e popup (facoltativo)
 *  - collegamento al servizio di sistema locale (regole, notifiche, inoltro al centro di controllo) */
importScripts('lib/data.js', 'lib/blocklist.js', 'lib/products.js', 'lib/engine.js', 'lib/education.js', 'lib/offers.js', 'lib/report.js');
const F = self.FarmaScudo, REPORT = self.FarmaScudoReport;
const AGENT = 'http://127.0.0.1:7878';

let policy = { policy: 'standard', unlock: 'self', simple: false };
const get = keys => chrome.storage.local.get(keys);
const set = obj => chrome.storage.local.set(obj);

/* --------------------------------------------------------- blocco di rete */
// Aggiornamenti delle regole uno alla volta (letture e scritture contemporanee creerebbero regole duplicate)
let ruleChain = Promise.resolve();
function syncBlockRules() { ruleChain = ruleChain.then(syncBlockRulesNow, syncBlockRulesNow).catch(() => {}); return ruleChain; }
async function syncBlockRulesNow() {
  let { learned = [], agentList = [] } = await get(['learned', 'agentList']);
  // Pulizia: motori di ricerca, social e grandi piattaforme non devono mai restare in lista nera
  const bad = [...learned, ...agentList].filter(h => !F.learnable(h));
  if (bad.length) { learned = learned.filter(F.learnable); agentList = agentList.filter(F.learnable); F.removeFromBlocklist(bad); await set({ learned, agentList }); }
  const { allowed = [] } = await chrome.storage.session.get('allowed');
  F.addToBlocklist([...learned, ...agentList]);
  const groupAllow = policy.allow || [];
  F.addToBlocklist(policy.block || []);
  const domains = F.blocklist.filter(d => F.learnable(d) && !allowed.includes(d) && !groupAllow.some(a => d === a || d.endsWith('.' + a)));
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: old.map(r => r.id),
    addRules: domains.length ? [{ id: 1, priority: 2, action: { type: 'redirect', redirect: { extensionPath: '/blocked.html' } },
      condition: { requestDomains: domains, resourceTypes: ['main_frame'] } }] : [],
  });
}

/* ------------------------------------------- regole dal servizio di sistema */
async function syncAgent() {
  try {
    const s = await (await fetch(AGENT + '/status', { signal: AbortSignal.timeout(1500) })).json();
    policy = s.policy || policy;
    await set({ agent: { name: s.name, mode: s.mode, systemBlock: s.systemBlock }, agentList: s.blocklist || [] });
  } catch { await set({ agent: null }); }
  await syncBlockRules();
}

async function setAdblock(on) {
  await chrome.declarativeNetRequest.updateEnabledRulesets(on ? { enableRulesetIds: ['ads'] } : { disableRulesetIds: ['ads'] });
  await set({ adblock: on });
}

chrome.runtime.onInstalled.addListener(async () => {
  const cur = await get(['stats', 'adblock']);
  if (!cur.stats) await set({ stats: { scanned: 0, blocked: 0, warned: 0, misleading: 0, popups: 0, ads: 0 }, recent: [] });
  await setAdblock(cur.adblock !== false); // attivo per impostazione predefinita
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'fs-check', title: 'Controlla con FarmaScudo', contexts: ['selection'] });
    chrome.contextMenus.create({ id: 'fs-page', title: 'Controlla questa pagina con FarmaScudo', contexts: ['page'] });
  });
  await syncAgent();
  // Le pagine già aperte non hanno l'estensione: ricarica le schede dell'app FarmaScudo così la rilevano subito
  for (const t of await chrome.tabs.query({})) {
    if (t.id && /\/app\/?(#.*|\?.*)?$/.test(t.url || '') && /FarmaScudo/.test(t.title || '')) chrome.tabs.reload(t.id).catch(() => {});
  }
});
chrome.runtime.onStartup.addListener(syncAgent);
syncAgent();
setInterval(syncAgent, 60000); // finché il service worker è attivo

/* ------------------------------------------------------- registro e notifiche */
async function record(results, page) {
  const { stats = {}, recent = [], learned = [] } = await get(['stats', 'recent', 'learned']);
  for (const r of results) {
    stats.scanned = (stats.scanned || 0) + 1;
    if (r.level === 'danger') stats.blocked = (stats.blocked || 0) + 1;
    if (r.level === 'warning') stats.warned = (stats.warned || 0) + 1;
    if (r.product && !r.product.consistent) stats.misleading = (stats.misleading || 0) + 1;
    if (r.level !== 'safe' && r.pharma) recent.unshift({ title: r.title || page.host, host: page.host, level: r.level, score: r.score, kind: r.kindLabel, time: Date.now() });
  }
  // Un negozio online bloccato per contenuto: la prossima volta non viene nemmeno caricato
  // Solo la pagina principale (mai iframe di pubblicità, commenti, webmail) e solo un negozio web
  const pageBlock = page.top && results.find(r => r.key === 'page' && r.kind === 'web' && r.level === 'danger');
  if (pageBlock && F.learnable(page.host) && !learned.includes(page.host)) { learned.push(page.host); await set({ learned }); syncBlockRules(); }
  await set({ stats, recent: recent.slice(0, 20) });
  chrome.action.setBadgeText({ text: stats.blocked ? String(stats.blocked) : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#b42727' });
  const dangerous = results.filter(r => r.level === 'danger');
  if (dangerous.length) {
    const d = dangerous[0];
    chrome.notifications.create({ type: 'basic', iconUrl: 'icons/icon-192.png', priority: 2,
      title: d.key === 'page' ? `FarmaScudo ha bloccato ${page.host}` : `FarmaScudo ha bloccato ${dangerous.length > 1 ? dangerous.length + ' contenuti' : (d.kindLabel || 'un contenuto').toLowerCase()} su ${page.host}`,
      message: `${d.reasons[0] || ''}${d.product && !d.product.consistent ? '. ' + d.product.issues[0] : ''}. ${d.education?.risks[0] || ''}`.slice(0, 250) });
  }
  // Inoltro al servizio di sistema (che informa il centro di controllo di famiglia/organizzazione)
  for (const r of results.filter(x => x.pharma && (x.level !== 'safe' || (x.product && !x.product.consistent)))) {
    fetch(AGENT + '/report', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: r.title, text: r.text, url: r.key === 'page' ? page.url : r.url || page.url, channel: r.channel, kind: r.kind, source: page.host, notified: true, page: r.key === 'page' }) }).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  // Lettura ad alta voce con la voce del sistema (tramite il servizio di sistema) quando il browser non ha voci
  if (msg.type === 'speak') {
    fetch(AGENT + (msg.stop ? '/speak/stop' : '/speak'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: msg.text || '' }), signal: AbortSignal.timeout(4000) })
      .then(r => r.json()).then(j => reply({ ok: !!j.ok })).catch(() => reply({ ok: false }));
    return true;
  }
  if (msg.type === 'analyze') {
    (async () => {
      const host = F.hostOf(msg.page.url);
      const { allowed = [] } = await chrome.storage.session.get('allowed');
      const results = msg.items.map(it => {
        const url = it.url ? (/^https?:/.test(it.url) ? it.url : 'https://' + it.url) : msg.page.url;
        const r = REPORT.build({ key: it.key, text: it.text, title: it.title, url, channel: it.channel || msg.page.channel, kind: it.kind, commerce: it.commerce, html: msg.page.links }, policy);
        const groupOk = (policy.allow || []).some(a => host === a || host.endsWith('.' + a));
        if ((allowed.includes(host) || groupOk) && it.key === 'page') { r.level = 'safe'; r.allowed = true; }
        // Pagine di motori di ricerca, social e marketplace: nessun esito sulla pagina intera (si valutano i singoli contenuti)
        if (it.key === 'page' && F.isPlatform(host) && F.hostOf(url) === host) { r.level = 'safe'; r.action = 'allow'; r.pharma = false; }
        return { ...r, text: it.text.slice(0, 2000), url, channel: it.channel || msg.page.channel };
      });
      await record(results, { host, url: msg.page.url, top: sender.frameId === 0 });
      reply({ results: results.map(({ text, ...r }) => r), unlock: policy.unlock || 'self' });
    })();
    return true;
  }
  if (msg.type === 'unlock') {
    (async () => {
      if ((policy.unlock || 'self') !== 'self') return reply({ ok: false });
      const { allowed = [] } = await chrome.storage.session.get('allowed');
      if (!allowed.includes(msg.host)) allowed.push(msg.host);
      await chrome.storage.session.set({ allowed });
      await syncBlockRules();
      reply({ ok: true });
    })();
    return true;
  }
  if (msg.type === 'popup-blocked') { get('stats').then(({ stats = {} }) => { stats.popups = (stats.popups || 0) + 1; set({ stats }); }); return; }
  if (msg.type === 'ads-hidden') { get('stats').then(({ stats = {} }) => { stats.ads = (stats.ads || 0) + msg.n; set({ stats }); }); return; }
  if (msg.type === 'adblock') { setAdblock(!!msg.on).then(() => reply({ ok: true })); return true; }
  if (msg.type === 'stats') { get(['stats', 'recent', 'agent', 'adblock', 'learned']).then(r => reply({ ...r, blocklist: F.blocklist.length, policy })); return true; }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'fs-check' && info.selectionText) {
    const r = REPORT.build({ text: info.selectionText, url: tab?.url }, policy);
    const msg = !r.pharma ? 'Il testo non riguarda la vendita di farmaci.'
      : `${r.verdict}. ${r.reasons.slice(0, 2).join('. ')}${r.product ? `. Prodotto: ${r.product.actual}${r.product.consistent ? '' : ' – non conforme'}` : ''}`;
    chrome.notifications.create({ type: 'basic', iconUrl: 'icons/icon-192.png', priority: 2, title: 'FarmaScudo – controllo del testo', message: msg.slice(0, 250) });
  }
  if (info.menuItemId === 'fs-page' && tab?.id) chrome.tabs.sendMessage(tab.id, { type: 'rescan' }).catch(() => {});
});
