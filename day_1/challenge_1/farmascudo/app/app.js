/* FarmaScudo – app (PWA installabile su Windows, macOS, Linux, Android, iOS).
 * Per tutte le età: protezione personale (ogni dispositivo si protegge da solo, come demone di sistema)
 * oppure gestione centralizzata per famiglie e organizzazioni, con un amministratore. */
(() => {
  'use strict';
  const F = window.FarmaScudo, EDU = window.FarmaScudoEdu, PR = window.FarmaScudoPrices, PRD = window.FarmaScudoProducts, SH = window.FS_SHOTS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = n => n.toLocaleString('it-IT');
  const eur = n => n == null ? '—' : n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  const sleep = ms => new Promise(r => setTimeout(r, reduced() ? Math.min(ms, 60) : ms));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('fs2.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('fs2.' + k, JSON.stringify(v)); } catch { /* storage non disponibile */ } },
  };

  /* ------------------------------------------------------------------ icone */
  const P = {
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    shieldX: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m14.5 9.5-5 5M9.5 9.5l5 5"/>',
    home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    video: '<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4z"/>',
    megaphone: '<path d="m3 11 15-6v14L3 13z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01"/>',
    devices: '<rect x="2" y="4" width="14" height="10" rx="2"/><path d="M6 18h6"/><rect x="17" y="8" width="5" height="12" rx="1.5"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    grad: '<path d="m22 10-10-5-10 5 10 5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    alert: '<path d="m10.3 3.9-8.2 14A2 2 0 0 0 3.8 21h16.4a2 2 0 0 0 1.7-3.1l-8.2-14a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/>',
    pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z"/><path d="m8.5 8.5 7 7"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
    call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    laptop: '<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 19h20"/>',
    terminal: '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="m6 9 4 3-4 3M12 15h6"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
    scale: '<path d="M12 3v18M7 21h10M3 7h18M6 7l-3 7a4 4 0 0 0 6 0zM18 7l-3 7a4 4 0 0 0 6 0z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7M19 12H5"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    play: '<path d="m6 3 14 9-14 9z"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
    euro: '<path d="M18 7a7 7 0 1 0 0 10M4 10h10M4 14h10"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  };
  const ic = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[n] || ''}</svg>`;

  /* ------------------------------------------------------------- metadati */
  const CH = {
    facebook: { label: 'Facebook', icon: 'users', color: '#3b5bdb' }, instagram: { label: 'Instagram', icon: 'image', color: '#c2255c' },
    tiktok: { label: 'TikTok', icon: 'video', color: '#212529' }, youtube: { label: 'YouTube', icon: 'video', color: '#c92a2a' },
    telegram: { label: 'Telegram', icon: 'send', color: '#1c7ed6' }, whatsapp: { label: 'WhatsApp', icon: 'chat', color: '#2b8a3e' },
    messenger: { label: 'Messenger', icon: 'chat', color: '#5f3dc4' }, subito: { label: 'Annunci', icon: 'tag', color: '#d9480f' },
    ebay: { label: 'Marketplace', icon: 'tag', color: '#5f3dc4' }, web: { label: 'Sito web', icon: 'globe', color: '#37474f' },
    sms: { label: 'SMS', icon: 'phone', color: '#0b7285' }, email: { label: 'Email', icon: 'mail', color: '#862e9c' },
  };
  const KIND = {
    message: { label: 'Messaggi', one: 'Messaggio', icon: 'chat', hint: 'WhatsApp, Telegram, Messenger, SMS' },
    video: { label: 'Video', one: 'Video', icon: 'video', hint: 'TikTok, Reels, YouTube Shorts' },
    sponsored: { label: 'Inserzioni', one: 'Inserzione', icon: 'megaphone', hint: 'Post sponsorizzati su social e motori di ricerca' },
    post: { label: 'Post social', one: 'Post', icon: 'users', hint: 'Facebook, Instagram, Threads, X' },
    listing: { label: 'Annunci', one: 'Annuncio', icon: 'tag', hint: 'Siti di annunci e marketplace' },
    web: { label: 'Siti web', one: 'Sito', icon: 'globe', hint: 'Tutti i browser' },
    email: { label: 'Email', one: 'Email', icon: 'mail', hint: 'Posta in arrivo' },
  };
  const KIND_ORDER = ['message', 'video', 'sponsored', 'listing', 'post', 'web', 'email'];
  const OS = {
    windows: { label: 'Windows', icon: 'monitor', layers: ['Servizio di sistema (sempre attivo)', 'Estensione browser', 'Filtro DNS anti-truffa', 'Notifiche di WhatsApp e Telegram desktop', 'Cartella Screenshot'] },
    mac: { label: 'macOS', icon: 'laptop', layers: ['Agente di sistema (launchd)', 'Estensione Safari e Chrome', 'Profilo DNS protetto', 'Notifiche e Messaggi', 'Cartella Screenshot'] },
    linux: { label: 'Linux', icon: 'terminal', layers: ['Servizio systemd', 'Estensione browser', 'Resolver DNS locale', 'Cartella Screenshot'] },
    android: { label: 'Android', icon: 'phone', layers: ['Servizio in background', 'Filtro di rete locale (VPN sul dispositivo)', 'Notifiche di WhatsApp, Telegram, SMS', 'Condividi con FarmaScudo (foto e video)'] },
    iphone: { label: 'iPhone / iPad', icon: 'phone', layers: ['Blocco contenuti di Safari', 'Filtro SMS di iOS', 'Profilo DNS protetto', 'Condividi con FarmaScudo (foto e video)'] },
  };
  // Copertura per tipo di contenuto e sistema operativo (1 completa, .5 parziale, 0 non disponibile)
  const COVER = { message: { windows: .5, mac: .5, linux: .5, android: 1, iphone: .5 }, video: { windows: 1, mac: 1, linux: 1, android: 1, iphone: .5 },
    sponsored: { windows: 1, mac: 1, linux: 1, android: 1, iphone: 1 }, listing: { windows: 1, mac: 1, linux: 1, android: 1, iphone: 1 },
    post: { windows: 1, mac: 1, linux: 1, android: 1, iphone: .5 }, web: { windows: 1, mac: 1, linux: 1, android: 1, iphone: 1 }, email: { windows: 1, mac: 1, linux: 1, android: .5, iphone: .5 } };
  const LV = {
    danger: { label: 'Bloccato', badge: 'b-danger', icon: 'shieldX', color: 'var(--danger)' },
    warning: { label: 'Sospetto', badge: 'b-warning', icon: 'alert', color: 'var(--warn)' },
    safe: { label: 'Sicuro', badge: 'b-safe', icon: 'shieldCheck', color: 'var(--safe)' },
  };
  const AGES = {
    child: { label: 'Bambino/a (fino a 13 anni)', short: 'Bambino/a', policy: 'strict', unlock: 'admin', notifyDanger: true, notifyWarning: true, simple: true, share: true },
    teen: { label: 'Ragazzo/a (14–17 anni)', short: 'Ragazzo/a', policy: 'strict', unlock: 'admin', notifyDanger: true, notifyWarning: false, simple: false, share: false },
    adult: { label: 'Adulto', short: 'Adulto', policy: 'standard', unlock: 'self', notifyDanger: false, notifyWarning: false, simple: false, share: false },
    senior: { label: 'Over 65', short: 'Over 65', policy: 'standard', unlock: 'admin', notifyDanger: true, notifyWarning: false, simple: true, share: true },
  };
  const ROLES = { admin: 'Amministratore', guardian: 'Riceve gli avvisi', member: 'Persona protetta' };
  const UNLOCK = { self: 'Da sola, dopo aver letto i rischi', admin: 'Serve il PIN di un amministratore', never: 'Mai' };
  const MODES = {
    personal: { label: 'Solo per me', icon: 'user', title: 'I miei dispositivi', desc: 'Ogni dispositivo si protegge da solo, senza account e senza amministratore.' },
    family: { label: 'Famiglia', icon: 'users', title: 'Famiglia', desc: 'Un amministratore gestisce la protezione di tutti e riceve gli avvisi.' },
    org: { label: 'Organizzazione', icon: 'building', title: 'Organizzazione', desc: 'Per aziende, scuole, RSA e associazioni: il personale IT gestisce tutti i dispositivi.' },
  };
  const COLORS = ['#14857b', '#c2255c', '#5f3dc4', '#d9480f', '#1c7ed6', '#2b8a3e', '#862e9c', '#0b7285'];

  /* --------------------------------------------------- gruppo (famiglia/org) */
  function member(name, age, role = 'member', extra = {}) {
    const a = AGES[age];
    return { id: uid(), name, age, role, color: COLORS[Math.floor(Math.random() * COLORS.length)], policy: a.policy, unlock: a.unlock,
      notifyDanger: a.notifyDanger, notifyWarning: a.notifyWarning, simple: a.simple, share: a.share,
      contacts: { app: true, sms: false, email: false }, phone: '', ...extra };
  }
  function device(name, os, memberId, extra = {}) {
    return { id: uid(), name, os, member: memberId, lastSeen: Date.now() - Math.floor(Math.random() * 300000), real: false, ...extra };
  }
  function detectOS() {
    const ua = navigator.userAgent;
    return /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) ? 'iphone' : /mac/i.test(ua) ? 'mac' : /win/i.test(ua) ? 'windows' : 'linux';
  }
  function preset(mode, opts = {}) {
    const os = detectOS();
    const me = member(opts.name || 'Tu', opts.age || 'adult', 'admin', { color: '#14857b' });
    if (opts.custom) Object.assign(me, opts.custom);
    const here = device('Questo dispositivo', os, me.id, { here: true, lastSeen: Date.now() });
    if (mode === 'personal') {
      return { mode, name: 'I miei dispositivi', me: me.id, members: [me], devices: [here, device(os === 'android' || os === 'iphone' ? 'Computer' : 'Telefono', os === 'android' || os === 'iphone' ? 'windows' : 'android', me.id)] };
    }
    if (mode === 'family') {
      me.color = '#14857b';
      const anna = member('Nonna Anna', 'senior', 'member', { color: '#5f3dc4', phone: '+39 06 000 0000' });
      const sofia = member('Sofia', 'teen', 'member', { color: '#c2255c' });
      const marco = member('Marco', 'adult', 'guardian', { color: '#d9480f', phone: '+39 333 000 0001', contacts: { app: true, sms: true, email: false } });
      me.contacts = { app: true, sms: true, email: true }; me.phone = '+39 333 000 0002';
      return { mode, name: 'Famiglia', me: me.id, members: [me, anna, sofia, marco], devices: [here,
        device('Telefono di Anna', 'android', anna.id), device('Tablet di Anna', 'iphone', anna.id), device('iPhone di Sofia', 'iphone', sofia.id),
        device('PC di Sofia', 'windows', sofia.id), device('Portatile di Marco', 'mac', marco.id), device('Telefono di Marco', 'android', marco.id)] };
    }
    me.name = opts.name || 'Laura (IT)';
    const paolo = member('Paolo', 'adult', 'member', { color: '#1c7ed6' });
    const chiara = member('Chiara', 'adult', 'member', { color: '#c2255c' });
    const kiosk = member('Postazione reception', 'adult', 'member', { color: '#0b7285', policy: 'strict', unlock: 'admin', notifyDanger: true, share: true });
    const ospiti = member('Ospiti RSA (tablet comuni)', 'senior', 'member', { color: '#5f3dc4' });
    return { mode, name: 'Residenza Esempio – personale e ospiti', me: me.id, members: [me, paolo, chiara, kiosk, ospiti], devices: [here,
      device('PC Amministrazione 01', 'windows', paolo.id), device('PC Amministrazione 02', 'windows', chiara.id), device('Telefono aziendale', 'android', chiara.id),
      device('Reception', 'linux', kiosk.id), device('Tablet sala comune 1', 'android', ospiti.id), device('Tablet sala comune 2', 'android', ospiti.id), device('iPad infermeria', 'iphone', ospiti.id)] };
  }

  /* ------------------------------------------------------------------ stato */
  const routeOf = () => (location.hash.slice(1).split('?')[0] || 'home');
  const st = {
    route: routeOf(),
    group: store.get('group', null),
    stats: { scanned: 2318, blocked: 0, warned: 0, notified: 0, saved: 0 },
    feed: [], notifs: [],
    filter: 'all', homeKind: 'all',
    sim: store.get('sim', true),
    settings: store.get('settings', { fs: 17, contrast: false, theme: 'auto', motion: 'auto', simple: false, speak: false }),
    adv: store.get('adv', { channels: Object.fromEntries(KIND_ORDER.map(k => [k, true])), allow: '', block: '', custom: false, block_t: 60, warn_t: 25, hub: '' }),
    pickup: false,
    scanTab: 'image', prodTab: 'image',
    hub: { ok: false, devices: [] },
  };
  let seq = 0;
  const reduced = () => st.settings.motion === 'reduce' || (st.settings.motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const G = () => st.group;
  const me = () => G()?.members.find(m => m.id === G().me) || G()?.members[0];
  const memberOf = id => G()?.members.find(m => m.id === id);
  const devOf = id => allDevices().find(d => d.id === id);
  const allDevices = () => [...(G()?.devices || []), ...st.hub.devices];
  const managed = () => G() && G().mode !== 'personal';
  const guardians = () => (G()?.members || []).filter(m => m.role !== 'member' && (m.contacts.app || m.contacts.sms || m.contacts.email));
  const saveGroup = () => { store.set('group', st.group); hubPut(); };

  function applyCustom() {
    F.addToBlocklist(st.adv.block.split(/[\s,]+/).filter(Boolean));
  }
  function analyzeFor(ad, m) {
    const opts = { policy: m?.policy || 'standard' };
    if (st.adv.custom) opts.thresholds = { block: st.adv.block_t, warn: st.adv.warn_t };
    const host = F.hostOf(ad.url || '');
    const allow = st.adv.allow.split(/[\s,]+/).filter(Boolean);
    const r = F.analyze(ad, opts);
    if (host && allow.some(a => host === a || host.endsWith('.' + a))) {
      r.level = 'safe'; r.action = 'allow'; r.verdict = 'Sito consentito da te'; r.notifyFamily = false;
    }
    return r;
  }

  function process(ad, opts = {}) {
    const m = memberOf(opts.member) || me();
    const r = analyzeFor(ad, m);
    const item = { id: ++seq, ad, r, member: m?.id, time: opts.time || new Date(), device: opts.device || ad.device || 'android', real: !!opts.real };
    st.feed.unshift(item);
    st.feed = st.feed.slice(0, 80);
    st.stats.scanned++;
    if (r.level === 'danger') {
      st.stats.blocked++;
      if (managed() && m?.notifyDanger) notifyGuardians(item, !opts.silent);
    } else if (r.level === 'warning') {
      st.stats.warned++;
      if (managed() && m?.notifyWarning) notifyGuardians(item, !opts.silent);
    }
    if (!opts.silent && r.level === 'danger') toast(item);
    return item;
  }

  function notifyGuardians(item, live) {
    const m = memberOf(item.member);
    const d = item.r.drugs[0];
    const who = guardians().filter(g => g.id !== m?.id).map(g => g.name);
    if (!who.length) return;
    st.notifs.unshift({
      id: item.id, time: item.time, level: item.r.level,
      title: item.r.level === 'danger' ? `Bloccato: ${KIND[item.r.kind]?.one || 'contenuto'} pericoloso` : `${KIND[item.r.kind]?.one || 'Contenuto'} sospetto`,
      text: `${m?.name || 'Una persona'} ha ricevuto ${m?.share ? (d ? `un'offerta di "${cap(d.name)}"` : 'un\'offerta di farmaci') : 'un\'offerta illegale di farmaci'} su ${item.ad.source}. ${item.r.level === 'danger' ? 'L\'abbiamo bloccata' : 'Le abbiamo mostrato un avviso'}.`,
      to: who, live,
    });
    st.notifs = st.notifs.slice(0, 20);
    st.stats.notified++;
  }

  // Privacy: chi amministra vede il contenuto solo se la persona lo condivide (default: no per adulti e ragazzi).
  const canSee = item => !item.member || item.member === G()?.me || memberOf(item.member)?.share;
  const titleOf = item => canSee(item) ? item.ad.title : `${KIND[item.r.kind]?.one || 'Contenuto'} con ${item.r.pharma ? 'offerta di farmaci' : 'contenuto generico'} (dettagli privati)`;

  function seed() {
    const now = Date.now();
    const order = ['web-news', 'web-tachipirina', 'ad-ozempic', 'sub-bici', 'wa-ok', 'tt-ozempic', 'web-voltaren', 'msg-xanax', 'sms-pressione', 'reel-steroidi', 'ad-farmacia', 'wa-mounjaro'];
    const ms = G().members;
    order.forEach((id, k) => {
      const ad = FS_SAMPLE(id);
      const m = ms[k % ms.length];
      const devs = G().devices.filter(d => d.member === m.id);
      process({ ...ad }, { silent: true, member: m.id, device: (devs[k % Math.max(1, devs.length)] || G().devices[0]).id, time: new Date(now - (order.length - k) * 6 * 60000) });
    });
  }

  /* ------------------------------------------------------------- helpers UI */
  const recs = id => F.stats.meta?.sources.find(s => s.id === id)?.records || 0;
  const hhmm = d => d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const ago = d => { const m = Math.round((Date.now() - d) / 60000); return m < 1 ? 'adesso' : m < 60 ? `${m} min fa` : hhmm(new Date(d)); };
  const devLabel = id => { const d = devOf(id); return d ? d.name : 'Dispositivo'; };
  const devIcon = id => OS[devOf(id)?.os]?.icon || 'devices';
  const sw = (on, attrs, label) => `<button class="toggle ${on ? 'on' : ''}" role="switch" aria-checked="${on}" ${attrs} aria-label="${esc(label)}"><span class="sr-only">${on ? 'Attivo' : 'Disattivo'}</span></button>`;
  const avatar = (m, cls = 'avatar') => `<span class="${cls}" style="background:${m.color}" aria-hidden="true">${esc(m.name[0])}</span>`;

  function thumb(item) {
    const c = CH[item.ad.channel] || CH.web;
    const k = KIND[item.r.kind] || KIND.web;
    const lvl = item.r.pharma ? item.r.level : 'none';
    return `<span class="thumb t-${lvl}" aria-hidden="true">${ic(k.icon)}<span class="src" style="color:${c.color}">${ic(c.icon)}</span></span>`;
  }

  function gauge(score, level) {
    const len = Math.PI * 70, col = LV[level].color;
    return `<div class="gauge" role="img" aria-label="Rischio ${score} su 100"><svg viewBox="0 0 168 100" aria-hidden="true"><path d="M14 90a70 70 0 0 1 140 0" stroke="var(--bg-2)" stroke-width="14" fill="none" stroke-linecap="round"/>
      <path d="M14 90a70 70 0 0 1 140 0" stroke="${col}" stroke-width="14" fill="none" stroke-linecap="round" stroke-dasharray="${len}" stroke-dashoffset="${len * (1 - score / 100)}" style="transition:stroke-dashoffset 1s"/></svg>
      <div class="val" style="color:${col}">${score}<small>rischio su 100</small></div></div>`;
  }

  function fakeQr(seed = 'farmascudo') {
    let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const n = 25, cell = 6; let rects = '';
    const finder = (x, y) => `<rect x="${x * cell}" y="${y * cell}" width="${7 * cell}" height="${7 * cell}" fill="#0a3f3b"/><rect x="${(x + 1) * cell}" y="${(y + 1) * cell}" width="${5 * cell}" height="${5 * cell}" fill="#fff"/><rect x="${(x + 2) * cell}" y="${(y + 2) * cell}" width="${3 * cell}" height="${3 * cell}" fill="#0a3f3b"/>`;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) continue;
      h = (h * 1103515245 + 12345) >>> 0;
      if ((h >>> 16) % 2) rects += `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="#0a3f3b"/>`;
    }
    return `<svg class="qr" viewBox="0 0 ${n * cell} ${n * cell}" role="img" aria-label="Codice QR di collegamento (dimostrativo)">${rects}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</svg>`;
  }

  /* ---------------------------------------------------- lettura ad alta voce */
  function speak(text) {
    if (!('speechSynthesis' in window)) return announce('La lettura ad alta voce non è disponibile su questo dispositivo.');
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT'; u.rate = st.settings.simple ? .92 : 1;
    speechSynthesis.speak(u);
  }
  const speakBtn = (text, label = 'Ascolta') => `<button class="btn sm" data-speak="${esc(text)}">${ic('volume')} ${label}</button>`;
  function announce(msg, urgent = false) {
    const el = $(urgent ? '#sr-alert' : '#sr-status');
    el.textContent = ''; setTimeout(() => { el.textContent = msg; }, 50);
  }

  /* ------------------------------------------------------------ navigazione */
  const NAV = [
    ['home', 'Scudo', 'shieldCheck'],
    ['scan', 'Controlla', 'scan'],
    ['product', 'Prodotto', 'pill'],
    ['activity', 'Attività', 'activity'],
    ['group', null, 'users'],
    ['learn', 'Impara', 'grad'],
    ['sources', 'Fonti e dati ufficiali', 'book'],
    ['settings', 'Impostazioni', 'settings'],
  ];
  const navLabel = (id, l) => l || (G()?.mode === 'personal' ? 'Dispositivi' : G()?.mode === 'org' ? 'Persone e dispositivi' : 'Famiglia');
  const TABS = [['home', 'Scudo', 'shieldCheck'], ['scan', 'Controlla', 'scan'], ['product', 'Prodotto', 'pill'], ['activity', 'Attività', 'activity'], ['group', null, 'users'], ['more', 'Altro', 'menu']];

  function renderNav() {
    const blocked = st.feed.filter(f => f.r.level === 'danger').length;
    $('#side').innerHTML = `
      <div class="logo"><div class="logo-mark" aria-hidden="true">${ic('shieldCheck')}</div><div><b>FarmaScudo</b><span>Farmaci sicuri online</span></div></div>
      <nav aria-label="Sezioni" class="stack" style="gap:4px">
      ${NAV.map(([id, l, i]) => `<button class="nav-item ${st.route === id ? 'active' : ''}" data-go="${id}" ${st.route === id ? 'aria-current="page"' : ''}>${ic(i)} ${navLabel(id, l)}
        ${id === 'activity' && blocked ? `<span class="badge b-danger"><span class="sr-only">contenuti bloccati:</span> ${blocked}</span>` : ''}</button>`).join('')}
      </nav>
      <div class="side-foot stack">
        <div class="row"><span class="dot pulse" style="color:var(--safe)" aria-hidden="true"></span><b class="small">Protezione attiva</b></div>
        <span class="tiny">${allDevices().length} dispositivi · ${G() ? MODES[G().mode].label : ''}${st.hub.ok ? ' · centro di controllo collegato' : ''}</span>
      </div>`;
    $('#tabbar').innerHTML = TABS.map(([id, l, i]) => {
      const on = st.route === id || (id === 'more' && ['learn', 'sources', 'settings', 'more'].includes(st.route));
      return `<button class="${on ? 'active' : ''}" data-go="${id}" ${on ? 'aria-current="page"' : ''}>${ic(i)}<span>${navLabel(id, l).split(' ')[0]}</span></button>`;
    }).join('');
  }

  function go(r, focus = true) {
    st.route = r;
    if (routeOf() !== r) history.replaceState(null, '', '#' + r);
    render();
    window.scrollTo({ top: 0 });
    if (focus) $('#main h1')?.focus();
  }

  function topbar(title, sub, extra = '') {
    return `<div class="topbar"><div><p class="hello">${sub}</p><h1 tabindex="-1">${title}</h1></div>
      <div class="row wrap">${extra}
        <button class="chip" data-act="sim" aria-pressed="${st.sim}" title="Simula l'arrivo di nuovi contenuti">${ic(st.sim ? 'pause' : 'play')} ${st.sim ? 'Demo live: in corso' : 'Demo live: in pausa'}</button>
        <button class="chip" data-act="inject">${ic('zap')} Simula una truffa</button>
      </div></div>`;
  }

  /* ---------------------------------------------------------------- viste */
  const V = {};
  const REGION = {};

  V.home = () => {
    const m = me();
    const active = KIND_ORDER.filter(k => st.adv.channels[k]).length;
    return `${topbar(`Ciao ${esc(m.name === 'Tu' ? '' : m.name)}`.trim() + (m.name === 'Tu' ? '!' : ''), new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }))}
    <section class="hero" aria-labelledby="hero-t">
      <div class="shield-wrap" aria-hidden="true"><span class="ring"></span><span class="ring"></span><span class="ring"></span><div class="core">${ic('shieldCheck')}</div></div>
      <div>
        <h2 id="hero-t" class="hero-t">Sei protetto</h2>
        <p>FarmaScudo controlla <b>messaggi, video, inserzioni sui social</b>, annunci, siti ed email su ${allDevices().length} dispositivi. Se qualcuno vende farmaci in modo illegale lo blocchiamo e ti spieghiamo perché è pericoloso.</p>
        <div class="row wrap" style="margin-top:18px">
          <button class="btn light big" data-go="scan">${ic('scan')} Controlla uno screenshot o un video</button>
        </div>
        <div class="chips">
          <span class="chip">${ic(MODES[G().mode].icon)} ${MODES[G().mode].label}${managed() ? ` · ${G().members.length} persone` : ''}</span>
          <span class="chip">${ic('scan')} ${active} tipi di contenuto controllati</span>
          <span class="chip">${ic('database')} ${nf(recs('aifa-confezioni'))} farmaci AIFA · ${nf(recs('farmacie') + recs('parafarmacie'))} farmacie</span>
        </div>
      </div>
    </section>

    <div class="grid g-4" style="margin-top:18px" data-region="stats">${REGION.stats()}</div>

    <div class="grid g-home" style="margin-top:18px">
      <section class="card" aria-labelledby="live-t">
        <div class="row between wrap" style="margin-bottom:12px"><h2 id="live-t">Scansione in tempo reale</h2><button class="btn ghost sm" data-go="activity">Vedi tutto →</button></div>
        <div class="kinds" role="group" aria-label="Filtra per tipo di contenuto" data-region="kinds">${REGION.kinds()}</div>
        <div class="feed" data-region="homefeed">${REGION.homefeed()}</div>
      </section>
      <div class="stack">
        <div data-region="lastblock">${REGION.lastblock()}</div>
        <section class="card flat tip" aria-labelledby="fact-t">
          <div class="row" style="align-items:flex-start;gap:14px">${ic('info')}<div><h3 id="fact-t">Lo sapevi?</h3>
            <p class="small" style="margin-top:4px"><b>${EDU.FACTS[0].n}</b> ${EDU.FACTS[0].t} (AIFA, progetto CAPSULE). Per questo controlliamo noi al posto tuo.</p>
            <button class="btn sm" data-go="learn" style="margin-top:10px">${ic('grad')} Mettiti alla prova: 4 domande</button></div></div>
        </section>
        ${managed() ? `<section class="card" aria-labelledby="ppl-t"><div class="row between"><h3 id="ppl-t">Persone protette</h3><button class="btn ghost sm" data-go="group">Gestisci →</button></div>
          <div data-region="people">${REGION.people()}</div></section>` : ''}
      </div>
    </div>`;
  };

  REGION.stats = () => [
    ['Contenuti controllati oggi', st.stats.scanned, 'eye', 'var(--info)', 'var(--info-soft)'],
    ['Offerte illegali bloccate', st.stats.blocked, 'shieldX', 'var(--danger)', 'var(--danger-soft)'],
    ['Avvisi di attenzione', st.stats.warned, 'alert', 'var(--warn)', 'var(--warn-soft)'],
    managed() ? ['Avvisi inviati in famiglia', st.stats.notified, 'bell', 'var(--brand)', 'var(--brand-soft)'] : ['Risparmio con il confronto prezzi', eur(st.stats.saved), 'euro', 'var(--brand)', 'var(--brand-soft)'],
  ].map(([l, n, i, c, bg]) => `<div class="card stat"><p class="l"><span class="ic" style="color:${c};background:${bg}" aria-hidden="true">${ic(i)}</span>${l}</p><p class="n">${typeof n === 'number' ? nf(n) : n}</p></div>`).join('');

  REGION.kinds = () => {
    const pharma = st.feed.filter(f => f.r.pharma);
    const btn = (k, label, icon, n, bad) => `<button class="kind ${st.homeKind === k ? 'on' : ''}" data-hk="${k}" aria-pressed="${st.homeKind === k}">
      ${ic(icon)}<span class="kl">${label}</span><span class="kn">${n}</span>${bad ? `<span class="badge b-danger">${bad} <span class="sr-only">bloccati</span></span>` : ''}</button>`;
    return btn('all', 'Tutto', 'scan', pharma.length, pharma.filter(f => f.r.level === 'danger').length)
      + KIND_ORDER.filter(k => st.adv.channels[k]).map(k => { const l = pharma.filter(f => f.r.kind === k); return btn(k, KIND[k].label, KIND[k].icon, l.length, l.filter(f => f.r.level === 'danger').length); }).join('');
  };
  REGION.homefeed = () => {
    const list = st.feed.filter(f => st.homeKind === 'all' || f.r.kind === st.homeKind).slice(0, 6);
    return list.map(feedItem).join('') || `<p class="empty">Nessun contenuto di questo tipo per ora.<br><span class="tiny">${KIND[st.homeKind]?.hint || ''}</span></p>`;
  };
  REGION.lastblock = () => {
    const last = st.feed.find(f => f.r.level === 'danger');
    if (!last) return '';
    return `<button class="card click lastblock" data-open="${last.id}">
      <span class="row" style="margin-bottom:10px"><span class="badge b-danger">${ic('shieldX')} Ultimo blocco</span><span class="tiny">${ago(last.time)}</span></span>
      <span class="h3">${esc(titleOf(last))}</span>
      <span class="muted small" style="display:block;margin:6px 0 10px">${KIND[last.r.kind]?.one || ''} · ${esc(last.ad.source)} · ${esc(memberOf(last.member)?.name || '')}</span>
      ${last.r.signals.slice(0, 3).map(s => `<span class="row small" style="margin:6px 0">${ic('x')}<span>${esc(s.label)}</span></span>`).join('')}
    </button>`;
  };
  REGION.people = () => G().members.map(m => {
    const n = st.feed.filter(f => f.member === m.id && f.r.level === 'danger').length;
    return `<div class="person">${avatar(m)}<div style="flex:1;min-width:0"><b>${esc(m.name)}</b><div class="tiny">${AGES[m.age].short} · ${ROLES[m.role]}</div></div>
      <span class="badge ${n ? 'b-danger' : 'b-safe'}">${n ? `${n} ${n === 1 ? 'blocco' : 'blocchi'}` : `${ic('check')} Tutto ok`}</span></div>`;
  }).join('');

  function feedItem(f) {
    const L = LV[f.r.level];
    const main = f.r.pharma ? L.label : 'Nessun farmaco';
    const m = memberOf(f.member);
    return `<button class="feed-item ${f.r.pharma ? f.r.level : ''} ${f.fresh ? 'new' : ''}" data-open="${f.id}">
      ${thumb(f)}
      <span class="fi-body"><span class="t">${esc(titleOf(f))}</span>
        <span class="meta"><span class="kindtag">${KIND[f.r.kind]?.one || 'Contenuto'}</span>${f.r.inspection?.issues.length ? `<span class="badge b-warning">${ic('pill')} Prodotto descritto in modo ingannevole</span>` : f.r.inspection?.products.length ? `<span class="badge b-info">${esc(f.r.inspection.actualLabel)}</span>` : ''}<span>${esc(f.ad.source)}</span>${managed() && m ? `<span>· ${esc(m.name)}</span>` : ''}<span>· ${ic(devIcon(f.device))} ${esc(devLabel(f.device))}</span><span>· ${ago(f.time)}</span>${f.real ? '<span class="badge b-brand">dispositivo reale</span>' : ''}</span></span>
      <span class="badge ${f.r.pharma ? L.badge : 'b-info'}">${ic(f.r.pharma ? L.icon : 'check')} ${main}${f.r.pharma && !st.settings.simple ? ' · ' + f.r.score : ''}</span>
    </button>`;
  }

  V.activity = () => `${topbar('Attività', 'Tutto quello che FarmaScudo ha controllato, in tempo reale')}
      <div class="row wrap" style="margin-bottom:16px" role="group" aria-label="Filtri">
        ${[['all', 'Tutto'], ['danger', 'Bloccati'], ['warning', 'Sospetti'], ['safe', 'Sicuri']].map(([k, l]) => `<button class="chip ${st.filter === k ? 'on' : ''}" data-filter="${k}" aria-pressed="${st.filter === k}">${l}</button>`).join('')}
        <span class="vsep" aria-hidden="true"></span>
        ${KIND_ORDER.map(k => `<button class="chip ${st.filter === 'k:' + k ? 'on' : ''}" data-filter="k:${k}" aria-pressed="${st.filter === 'k:' + k}">${ic(KIND[k].icon)} ${KIND[k].label}</button>`).join('')}
        ${managed() ? `<span class="vsep" aria-hidden="true"></span>${G().members.map(m => `<button class="chip ${st.filter === 'm:' + m.id ? 'on' : ''}" data-filter="m:${m.id}" aria-pressed="${st.filter === 'm:' + m.id}">${esc(m.name)}</button>`).join('')}` : ''}
      </div>
      <div class="feed" data-region="feed">${REGION.feed()}</div>`;
  REGION.feed = () => {
    const f = st.filter;
    const list = st.feed.filter(x => f === 'all' || (f.startsWith('k:') ? x.r.kind === f.slice(2) : f.startsWith('m:') ? x.member === f.slice(2) : x.r.level === f));
    return list.map(feedItem).join('') || '<p class="empty">Nessun elemento</p>';
  };

  /* ------------------------------------------------------- scansione manuale */
  V.scan = () => `${topbar('Controlla un contenuto', 'Hai un dubbio su un messaggio, un video o un\'inserzione? Mandacelo: ti diciamo subito se è sicuro')}
    <div class="seg" role="tablist" aria-label="Cosa vuoi controllare">
      ${[['image', 'Screenshot o foto', 'image'], ['video', 'Video', 'video'], ['text', 'Testo o link', 'text']].map(([k, l, i]) =>
        `<button role="tab" id="tab-${k}" aria-controls="panel-scan" aria-selected="${st.scanTab === k}" tabindex="${st.scanTab === k ? 0 : -1}" class="${st.scanTab === k ? 'on' : ''}" data-tab="${k}">${ic(i)} ${l}</button>`).join('')}
    </div>
    <div class="grid g-2" style="align-items:start;margin-top:16px">
      <div class="card stack" id="panel-scan" role="tabpanel" aria-labelledby="tab-${st.scanTab}">${scanPanel()}</div>
      <section id="ck-out" class="card" aria-live="polite" aria-label="Risultato del controllo"><div class="empty">${ic('shieldCheck', 'i big-ic')}<p style="margin-top:10px">Il risultato apparirà qui.<br><span class="tiny">Il testo viene letto e analizzato sul tuo dispositivo: nessuna immagine viene inviata.</span></p></div></section>
    </div>`;

  function scanPanel() {
    if (st.scanTab === 'image') return `
      <label class="drop" for="ck-file" id="drop">
        ${ic('upload', 'i big-ic')}
        <b>Scegli uno screenshot o una foto</b>
        <span class="small muted">Oppure trascinalo qui, o incollalo con Ctrl+V</span>
        <span class="tiny">Sul telefono: dalla galleria tocca "Condividi" → FarmaScudo</span>
      </label>
      <input id="ck-file" class="sr-only" type="file" accept="image/*">
      <div><p class="lbl">Oppure prova con un esempio</p>
        <div class="samples">${SH.SHOTS.map(s => `<button class="sample" data-shot="${s.id}"><canvas data-thumb="${s.id}" width="120" height="160" aria-hidden="true"></canvas><span>${s.label}</span></button>`).join('')}</div></div>`;
    if (st.scanTab === 'video') return `
      <label class="drop" for="ck-video">
        ${ic('video', 'i big-ic')}
        <b>Scegli un video o una registrazione dello schermo</b>
        <span class="small muted">Leggiamo le scritte che compaiono nel video (fino a 8 fotogrammi)</span>
      </label>
      <input id="ck-video" class="sr-only" type="file" accept="video/*">
      <div><label class="lbl" for="ck-caption">Descrizione o didascalia del video (facoltativa)</label>
        <textarea id="ck-caption" rows="3" style="min-height:90px" placeholder="Es. «Link in bio, codice sconto…»"></textarea></div>
      <div><p class="lbl">Oppure prova con un esempio</p>
        <div class="samples">${SH.VIDEOS.map(v => `<button class="sample" data-vid="${v.id}"><canvas data-vthumb="${v.id}" width="120" height="160" aria-hidden="true"></canvas><span>${v.label}</span></button>`).join('')}</div></div>`;
    return `
      <div><label class="lbl" for="ck-text">Testo del messaggio, del post o dell'annuncio</label>
        <textarea id="ck-text" placeholder="Es. «Vendo Ozempic senza ricetta, pagamento con ricarica…»"></textarea></div>
      <div><label class="lbl" for="ck-url">Link (facoltativo)</label><input id="ck-url" type="url" inputmode="url" placeholder="https://…" autocomplete="off"></div>
      <div><label class="lbl" for="ck-kind">Dove l'hai visto?</label>
        <select id="ck-kind">${[['message:whatsapp', 'In una chat (WhatsApp, Telegram, Messenger)'], ['message:sms', 'In un SMS'], ['video:tiktok', 'In un video (TikTok, Reels, YouTube)'], ['sponsored:instagram', 'In un\'inserzione sponsorizzata'], ['post:facebook', 'In un post sui social'], ['listing:subito', 'Su un sito di annunci'], ['web:web', 'Su un sito web'], ['email:email', 'In una email']].map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
      <button class="btn primary big" data-act="analyze">${ic('shieldCheck')} Controlla adesso</button>
      <div><p class="tiny" style="margin-bottom:8px">Esempi:</p>
        <div class="row wrap">${['msg-xanax', 'tt-ozempic', 'ad-hcq', 'web-tachipirina', 'web-voltaren'].map(id => { const a = FS_SAMPLE(id); return `<button class="chip" data-sample="${id}">${esc(a.title.slice(0, 28))}${a.title.length > 28 ? '…' : ''}</button>`; }).join('')}</div></div>`;
  }

  function drawThumbs() {
    $$('canvas[data-thumb]').forEach(c => { const s = SH.SHOTS.find(x => x.id === c.dataset.thumb); c.getContext('2d').drawImage(SH.draw(s.spec, .3), 0, 0, 120, 160 * ((s.spec.h || 1280) / 1280) * (720 / 120) / (720 / 120)); });
    $$('canvas[data-pthumb]').forEach(c => { const s = SH.PRODUCTS.find(x => x.id === c.dataset.pthumb); c.getContext('2d').drawImage(SH.draw(s.spec, .3), 0, 0, 120, 167); });
    $$('canvas[data-vthumb]').forEach(c => { const v = SH.VIDEOS.find(x => x.id === c.dataset.vthumb); c.getContext('2d').drawImage(SH.videoFrame(v, 1, .3), 0, 0, 120, 213); });
  }

  /* ---------------------------------------------- OCR sul dispositivo (Tesseract) */
  let tessP = null, worker = null, ocrProgress = null;
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    tessP = tessP || new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
      s.onload = () => res(window.Tesseract);
      s.onerror = () => { tessP = null; rej(new Error('offline')); };
      document.head.appendChild(s);
    });
    return tessP;
  }
  async function ocr(source) {
    const T = await Promise.race([loadTesseract(), sleep(15000).then(() => { throw new Error('timeout'); })]);
    if (!worker) worker = await T.createWorker('ita+eng', 1, { logger: m => { if (m.status === 'recognizing text' && ocrProgress) ocrProgress(m.progress); } });
    const { data } = await worker.recognize(source);
    return { text: data.text, conf: data.confidence };
  }
  function toCanvas(img) {
    const scale = Math.min(2, Math.max(1, 1400 / (img.naturalWidth || img.videoWidth || img.width)));
    const w = Math.round((img.naturalWidth || img.videoWidth || img.width) * scale), h = Math.round((img.naturalHeight || img.videoHeight || img.height) * scale);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    return c;
  }
  // Scala di grigi e contrasto: migliora la lettura di foto e screenshot
  function forOcr(src) {
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.35)'; x.drawImage(src, 0, 0);
    return c;
  }
  const once = (el, ev) => new Promise((res, rej) => { el.addEventListener(ev, res, { once: true }); el.addEventListener('error', rej, { once: true }); });

  let OUT = '#ck-out';
  function progressUI(title, previewHtml) {
    $(OUT).innerHTML = `<h2 style="margin-bottom:12px">${title}</h2>${previewHtml || ''}
      <div class="steps">${['Leggo il testo nell\'immagine (sul dispositivo)', 'Riconosco piattaforma e tipo di contenuto', 'Confronto con banca dati AIFA ed elenchi del Ministero', 'Cerco i segnali tipici delle truffe'].map(s => `<div class="step"><span class="st" aria-hidden="true"></span>${s}</div>`).join('')}</div>
      <div class="pbar" role="progressbar" aria-label="Lettura del testo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i style="width:0%"></i></div>`;
    const els = $$(OUT + ' .step');
    const bar = $(OUT + ' .pbar');
    const step = async i => { els.forEach((e, k) => { if (k < i) { e.className = 'step done'; e.querySelector('.st').innerHTML = ic('check'); } else if (k === i) e.className = 'step run'; }); };
    ocrProgress = p => { bar.setAttribute('aria-valuenow', Math.round(p * 100)); bar.firstElementChild.style.width = Math.round(p * 100) + '%'; };
    return step;
  }

  async function scanImage(source, { known, label = 'Screenshot', kindHint } = {}) {
    const canvas = source instanceof HTMLCanvasElement ? source : toCanvas(source);
    const preview = `<img class="shot-prev" src="${canvas.toDataURL('image/jpeg', .7)}" alt="${esc(label)} caricato">`;
    const step = progressUI('Sto leggendo l\'immagine…', preview);
    announce('Analisi dello screenshot in corso');
    await step(0);
    let text = '', fromOcr = true;
    try { text = (await ocr(forOcr(canvas))).text; } catch { fromOcr = false; }
    if (!text.trim() && known) { text = known; fromOcr = false; }
    if (!text.trim()) return manualFallback(preview);
    await step(1); await sleep(250);
    await step(2); await sleep(250);
    await step(3); await sleep(250);
    finishMedia(text, { label, kindHint, fromOcr, preview });
  }

  async function scanVideo(frames, { known, caption = '', label = 'Video' } = {}) {
    const preview = `<div class="frames">${frames.map((c, i) => `<img src="${c.toDataURL('image/jpeg', .6)}" alt="Fotogramma ${i + 1}">`).join('')}</div>`;
    const step = progressUI(`Sto leggendo ${frames.length} fotogrammi del video…`, preview);
    announce('Analisi del video in corso');
    await step(0);
    const lines = new Set(); let fromOcr = true;
    try {
      for (let i = 0; i < frames.length; i++) {
        ocrProgress = p => { const v = Math.round(((i + p) / frames.length) * 100); const bar = $(OUT + ' .pbar'); bar?.setAttribute('aria-valuenow', v); if (bar) bar.firstElementChild.style.width = v + '%'; };
        (await ocr(forOcr(frames[i]))).text.split('\n').map(s => s.trim()).filter(s => s.length > 2).forEach(s => lines.add(s));
      }
    } catch { fromOcr = false; }
    let text = [...lines].join('\n');
    if (!text.trim() && known) text = known;
    if (caption) text += '\n' + caption;
    if (!text.trim()) return manualFallback(preview);
    await step(1); await sleep(200); await step(2); await sleep(200); await step(3); await sleep(200);
    finishMedia(text, { label, kindHint: 'video', fromOcr, preview });
  }

  async function videoFrames(file, n = 8) {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await once(v, 'loadeddata');
    const out = [];
    const count = Math.max(1, Math.min(n, Math.ceil(v.duration / 1.5)));
    for (let i = 0; i < count; i++) {
      v.currentTime = Math.min(v.duration - 0.05, (v.duration * (i + 0.5)) / count);
      await once(v, 'seeked');
      out.push(toCanvas(v));
    }
    URL.revokeObjectURL(url);
    return out;
  }

  function manualFallback(preview) {
    $(OUT).innerHTML = `${preview}<div class="notice warn" role="alert">${ic('alert')}<div><b>Non riesco a leggere il testo</b><p class="small">Il riconoscimento del testo richiede una connessione la prima volta. Scrivi qui sotto le parole che vedi e controllo io.</p></div></div>
      <label class="lbl" for="ck-manual" style="margin-top:12px">Testo che vedi</label><textarea id="ck-manual"></textarea>
      <button class="btn primary" data-act="manual" style="margin-top:10px">${ic('shieldCheck')} Controlla</button>`;
    $('#ck-manual').focus();
  }

  function finishMedia(text, { label, kindHint, fromOcr, preview }) {
    const ctx = F.inferContext(text);
    const kind = kindHint === 'video' ? 'video' : ctx.kind || kindHint || '';
    const channel = ctx.channel || (kind === 'video' ? 'tiktok' : '');
    const ad = { text, url: ctx.url, channel, kind, source: `${label}${channel && CH[channel] ? ' · ' + CH[channel].label : ''}`,
      title: text.split('\n').map(s => s.trim()).find(s => s.length > 8)?.slice(0, 70) || label, device: G().devices.find(d => d.here)?.id };
    const item = process(ad, { silent: true, device: ad.device });
    if (OUT === '#pr-out') { $(OUT).innerHTML = `${preview}${ocrBox(text, fromOcr, kind, channel, ctx)}${productResult(item)}`; afterResult(item); return; }
    $('#ck-out').innerHTML = `${preview}
      <details class="ocr" ${st.settings.simple ? '' : 'open'}><summary>${ic('text')} Testo letto ${fromOcr ? 'dall\'immagine' : '(esempio)'}${ctx.channel || kind ? ` · ${[CH[channel]?.label, KIND[kind]?.one].filter(Boolean).join(' · ')}` : ''}</summary>
        <label class="sr-only" for="ocr-text">Testo letto, modificabile</label>
        <textarea id="ocr-text" rows="4">${esc(text.trim())}</textarea>
        <button class="btn sm" data-act="reanalyze" data-kind="${kind}" data-channel="${channel}">${ic('refresh')} Ricontrolla con il testo corretto</button></details>
      ${analysisView(item, true)}`;
    afterResult(item);
  }

  function ocrBox(text, fromOcr, kind, channel, ctx) {
    return `<details class="ocr" ${st.settings.simple ? '' : 'open'}><summary>${ic('text')} Testo letto ${fromOcr ? 'dall\'immagine' : '(esempio)'}${ctx.channel || kind ? ` · ${[CH[channel]?.label, KIND[kind]?.one].filter(Boolean).join(' · ')}` : ''}</summary>
        <label class="sr-only" for="ocr-text">Testo letto, modificabile</label>
        <textarea id="ocr-text" rows="4">${esc(text.trim())}</textarea>
        <button class="btn sm" data-act="reanalyze" data-kind="${kind}" data-channel="${channel}">${ic('refresh')} Ricontrolla con il testo corretto</button></details>`;
  }

  function afterResult(item) {
    renderNav(); refresh();
    const msg = `${item.r.verdict}. ${item.r.level === 'danger' ? 'Non comprare e non inviare soldi.' : ''}`;
    announce(msg, item.r.level === 'danger');
    if (st.settings.speak) speak(spokenSummary(item));
  }

  async function runCheck() {
    const text = $('#ck-text').value.trim();
    const url = $('#ck-url').value.trim();
    const [kind, channel] = $('#ck-kind').value.split(':');
    if (!text && !url) { $('#ck-text').setAttribute('aria-invalid', 'true'); announce('Scrivi il testo o incolla un link'); $('#ck-text').focus(); return; }
    $('#ck-text').removeAttribute('aria-invalid');
    const out = $('#ck-out');
    out.innerHTML = `<h2 style="margin-bottom:14px">Analisi in corso…</h2><div class="steps">${['Riconosco i farmaci nel testo, anche se camuffati', 'Confronto con la banca dati AIFA', 'Verifico il venditore negli elenchi del Ministero della Salute', 'Controllo canale, sito e lista nera', 'Cerco i segnali tipici delle truffe'].map(s => `<div class="step"><span class="st" aria-hidden="true"></span>${s}</div>`).join('')}</div>`;
    for (const el of $$('#ck-out .step')) { el.classList.add('run'); await sleep(300); el.classList.replace('run', 'done'); el.querySelector('.st').innerHTML = ic('check'); }
    const sample = st.lastSample && FS_SAMPLE(st.lastSample);
    const ad = { text, url, channel, kind, source: sample?.text === text ? sample.source : (CH[channel]?.label || 'Controllo manuale'), title: sample?.text === text ? sample.title : (text.split('\n')[0].slice(0, 70) || url),
      price: sample?.text === text ? sample.price : undefined, device: G().devices.find(d => d.here)?.id };
    const item = process(ad, { silent: true, device: ad.device });
    out.innerHTML = analysisView(item, true);
    afterResult(item);
  }

  function spokenSummary(item) {
    const r = item.r;
    const reasons = r.signals.slice(0, 3).map(s => s.label).join('. ');
    return r.level === 'danger' ? `Attenzione. ${r.verdict}. ${reasons}. Non comprare e non inviare soldi.`
      : r.level === 'warning' ? `${r.verdict}. ${reasons}. Prima di comprare chiedi al tuo farmacista.`
        : `${r.verdict}.`;
  }

  /* ------------------------------------------------------- vista analisi */
  function checksFor(r, ad) {
    const out = [];
    const d = r.drugs;
    if (!d.length) out.push(['neutral', 'Farmaco', 'Nessun medicinale riconosciuto nel testo']);
    else if (d.some(x => x.authorized === false)) out.push(['danger', 'Farmaco (AIFA)', `${d.filter(x => x.authorized === false).map(x => cap(x.name)).join(', ')}: non autorizzato in Italia`]);
    else if (d.some(x => x.rx)) out.push(['danger', 'Farmaco (AIFA)', `${d.filter(x => x.rx).map(x => cap(x.name)).join(', ')}: richiede ricetta, vietata la vendita online`]);
    else out.push(['safe', 'Farmaco (AIFA)', `${d.map(x => x.aifaName || cap(x.name)).slice(0, 2).join(', ')} · autorizzato, senza ricetta${d[0].atc ? ' · ATC ' + d[0].atc : ''}`]);
    const p = r.piva[0];
    const authSite = r.positives.some(x => x.id === 'authorized_site');
    if (authSite) out.push(['safe', 'Venditore (Ministero)', `${r.host} è nell'elenco dei siti autorizzati`]);
    else if (!p) out.push([d.length && r.signals.some(s => s.id === 'no_piva') ? 'warning' : 'neutral', 'Venditore (Ministero)', 'Nessuna Partita IVA indicata']);
    else if (!p.valid) out.push(['danger', 'Venditore (Ministero)', `P.IVA ${p.value} inventata (controllo formale fallito)`]);
    else if (!p.registered) out.push(['danger', 'Venditore (Ministero)', `P.IVA ${p.value} non presente tra farmacie e parafarmacie attive`]);
    else out.push(['safe', 'Venditore (Ministero)', `P.IVA ${p.value} presente negli elenchi ufficiali`]);
    const sig = id => r.signals.some(s => s.id === id);
    if (sig('blocklist')) out.push(['danger', 'Lista nera', `${r.host} è già stato segnalato`]);
    else if (sig('ad_rx')) out.push(['danger', 'Pubblicità', 'Inserzione di un farmaco con ricetta: vietata']);
    else if (sig('channel')) out.push(['danger', 'Canale di vendita', `${KIND[r.kind]?.one || ad.source}: i farmaci non si vendono qui`]);
    else if (sig('domain')) out.push(['warning', 'Indirizzo web', `${r.host} ha un aspetto sospetto`]);
    else out.push(['neutral', 'Canale di vendita', r.host || ad.source || '—']);
    const ins = r.inspection;
    if (ins && ins.products.length) out.push(ins.issues.length ? ['danger', 'Prodotto', `Descritto come "${ins.declaredLabel.toLowerCase()}", in realtà: ${ins.actualLabel.toLowerCase()}. ${ins.issues[0].label}`]
      : ins.actual === 'rx' || ins.actual === 'unauthorized' ? ['neutral', 'Prodotto', `${ins.actualLabel}: si compra solo in farmacia, con la prescrizione del medico`]
        : ['safe', 'Prodotto', `${ins.actualLabel}: descritto correttamente`]);
    if (sig('obfuscated')) out.push(['danger', 'Nome camuffato', 'Il nome del farmaco è storpiato per sfuggire ai controlli']);
    else if (r.positives.some(x => x.id === 'logo')) out.push(['safe', 'Logo UE / Ministero', 'Presente il logo comune per la vendita online']);
    else if (sig('no_logo')) out.push(['warning', 'Logo UE / Ministero', 'Logo obbligatorio assente']);
    else out.push(['neutral', 'Logo UE / Ministero', d.length ? 'Non applicabile a social, video e chat' : 'Non necessario']);
    return out;
  }

  function analysisView(item, compact = false) {
    const { r, ad } = item;
    const L = LV[r.level];
    const simple = st.settings.simple || memberOf(item.member)?.simple && item.member === G().me;
    const tone = { danger: ['var(--danger)', 'var(--danger-soft)', 'x', 'Problema'], warning: ['var(--warn)', 'var(--warn-soft)', 'alert', 'Attenzione'], safe: ['var(--safe)', 'var(--safe-soft)', 'check', 'Regolare'], neutral: ['var(--ink-2)', 'var(--bg-2)', 'info', 'Informazione'] };
    const explain = r.level === 'danger' ? 'Abbiamo bloccato questo contenuto. Non comprare e non inviare soldi.'
      : r.level === 'warning' ? 'Ci sono alcuni elementi sospetti. Prima di comprare chiedi al tuo farmacista.'
        : r.pharma ? 'Il venditore e il farmaco risultano regolari secondo i dati ufficiali.' : 'Il contenuto non riguarda la vendita di farmaci.';
    const cmp = PR.compare(ad, r, { pickup: st.pickup });
    return `
      <div class="verdict ${r.level}">${simple ? `<span class="vicon" aria-hidden="true">${ic(L.icon)}</span>` : gauge(r.score, r.level)}<div><span class="badge ${L.badge}">${ic(L.icon)} ${L.label}</span>
        <h2 style="margin-top:8px">${esc(r.verdict)}</h2><p style="margin-top:6px">${explain}</p>
        <div class="row wrap" style="margin-top:10px">${speakBtn(spokenSummary(item))}${r.kindLabel ? `<span class="badge b-info">${ic(KIND[r.kind]?.icon || 'info')} ${r.kindLabel}</span>` : ''}</div></div></div>
      ${r.inspection?.products.length ? productBlock(r.inspection, item, true) : ''}
      ${r.level === 'danger' ? eduBlock(item, true) : ''}
      ${cmp ? priceBlock(cmp, item) : ''}
      <div>
        <h3 style="margin:${compact ? '18px' : '4px'} 0 10px">Cosa abbiamo controllato</h3>
        <ul class="checks" ${compact ? 'style="grid-template-columns:1fr"' : ''}>${checksFor(r, ad).map(([t, h, s]) => `<li class="check"><span class="ci" style="color:${tone[t][0]};background:${tone[t][1]}">${ic(tone[t][2])}<span class="sr-only">${tone[t][3]}:</span></span><div><b>${h}</b><span>${esc(s)}</span></div></li>`).join('')}</ul>
      </div>
      ${(r.signals.length || r.positives.length) ? `<details class="why" ${simple ? '' : 'open'}><summary><h3>Perché questo risultato</h3></summary>
        ${r.signals.map(s => `<div class="signal"><b>${esc(s.label)}</b>${simple ? '' : `<span class="w">+${s.w}</span>`}<span class="d">${esc(s.detail)}</span><span class="s">Fonte: <a href="${s.source.url}" target="_blank" rel="noopener">${s.source.label}<span class="sr-only"> (si apre in una nuova finestra)</span></a></span></div>`).join('')}
        ${r.positives.map(s => `<div class="signal"><b>${esc(s.label)}</b>${simple ? '' : `<span class="w pos">${s.w}</span>`}<span class="s tiny">Verifica su dati ufficiali</span></div>`).join('')}
      </details>` : ''}
      ${compact && r.pharma ? `<div class="row wrap" style="margin-top:16px"><button class="btn sm" data-open="${item.id}">${ic('eye')} Dettaglio completo</button>${r.level === 'danger' ? `<button class="btn sm danger" data-block="${item.id}">${ic('shieldX')} Vedi la schermata di blocco</button>` : ''}</div>` : ''}`;
  }

  /* ----------------------------------------------- verifica del prodotto */
  V.product = () => `${topbar('Cosa stai comprando?', 'Fotografa la confezione, carica uno screenshot o scrivi il nome: ti diciamo se è un farmaco o un integratore, a cosa serve davvero e se l\'annuncio dice il vero')}
    <div class="seg" role="tablist" aria-label="Come vuoi indicare il prodotto">
      ${[['image', 'Foto o screenshot', 'image'], ['text', 'Nome o testo', 'text']].map(([k, l, i]) =>
        `<button role="tab" id="ptab-${k}" aria-controls="panel-prod" aria-selected="${st.prodTab === k}" tabindex="${st.prodTab === k ? 0 : -1}" class="${st.prodTab === k ? 'on' : ''}" data-ptab="${k}">${ic(i)} ${l}</button>`).join('')}
    </div>
    <div class="grid g-2" style="align-items:start;margin-top:16px">
      <div class="card stack" id="panel-prod" role="tabpanel" aria-labelledby="ptab-${st.prodTab}">${st.prodTab === 'image' ? `
        <label class="drop" for="pr-file" id="drop">${ic('image', 'i big-ic')}<b>Fotografa la confezione o carica uno screenshot</b>
          <span class="small muted">Etichetta, scatola, pagina del negozio o annuncio. Puoi anche trascinare o incollare (Ctrl+V)</span></label>
        <input id="pr-file" class="sr-only" type="file" accept="image/*" capture="environment">
        <div><p class="lbl">Oppure prova con un esempio</p>
          <div class="samples">${SH.PRODUCTS.map(s => `<button class="sample" data-prod="${s.id}"><canvas data-pthumb="${s.id}" width="120" height="167" aria-hidden="true"></canvas><span>${s.label}</span></button>`).join('')}</div></div>` : `
        <div><label class="lbl" for="pr-q">Nome del prodotto o testo dell'annuncio</label>
          <textarea id="pr-q" rows="3" style="min-height:90px" placeholder="Es. «Tachipirina», «melatonina 5 mg integratore», o incolla la descrizione del prodotto"></textarea></div>
        <div id="pr-sugg" class="row wrap" aria-live="polite"></div>
        <button class="btn primary big" data-act="inspect">${ic('pill')} Verifica il prodotto</button>
        <div><p class="tiny" style="margin-bottom:8px">Esempi:</p><div class="row wrap">${['ad-berberina', 'tt-melatonina', 'web-perlui', 'web-melatonina'].map(id => `<button class="chip" data-lookup="${esc(FS_SAMPLE(id).text)}">${esc(FS_SAMPLE(id).title.slice(0, 30))}</button>`).join('')}</div></div>`}
        <p class="tiny">Controlliamo anche in automatico ogni prodotto negli annunci che vedi e in quelli che stai per comprare.</p>
      </div>
      <section id="pr-out" class="card" aria-live="polite" aria-label="Risultato della verifica"><div class="empty">${ic('pill', 'i big-ic')}<p style="margin-top:10px">Qui vedrai cos'è davvero il prodotto,<br>a cosa serve e quali effetti collaterali può avere.</p></div></section>
    </div>`;

  function inspectText(text, title) {
    OUT = '#pr-out';
    const sample = FS_SAMPLES.find(x => x.text === text);
    const ad = sample ? { ...sample } : { text, title: title || text.split('\n')[0].slice(0, 70), source: 'Verifica manuale', channel: '', kind: '' };
    const item = process(ad, { silent: true, device: G().devices.find(d => d.here)?.id });
    $('#pr-out').innerHTML = productResult(item);
    afterResult(item);
  }

  function productResult(item) {
    const r = item.r, ins = r.inspection;
    if (!ins || !ins.products.length) return `<div class="notice">${ic('info')}<div><b>Non abbiamo riconosciuto il prodotto</b><p class="small">Prova a scrivere il nome commerciale o il principio attivo, oppure fotografa il lato della confezione con la composizione.</p></div></div>`;
    const L = LV[r.level];
    return `${productBlock(ins, item, false)}
      <div class="verdict ${r.level}" style="margin-top:16px"><span class="vicon" aria-hidden="true">${ic(L.icon)}</span><div><span class="badge ${L.badge}">${ic(L.icon)} Sicurezza dell'acquisto: ${L.label.toLowerCase()}</span>
        <p style="margin-top:6px">${r.level === 'danger' ? 'Non comprarlo: ' + esc(r.signals[0]?.label.toLowerCase() || 'vendita illegale') + '.' : ins.issues.length ? 'Il prodotto non è quello che l\'annuncio promette: non fidarti delle promesse e chiedi al farmacista.' : r.level === 'warning' ? 'Ci sono elementi sospetti: chiedi al farmacista prima di comprarlo.' : 'Non abbiamo trovato problemi nell\'annuncio.'}</p>
        <div class="row wrap" style="margin-top:8px">${speakBtn(spokenProduct(ins))}<button class="btn sm" data-open="${item.id}">${ic('eye')} Analisi completa</button></div></div></div>
      ${(() => { const c = PR.compare(item.ad, r, { pickup: st.pickup }); return c ? priceBlock(c, item) : ''; })()}
      ${r.level === 'danger' ? eduBlock(item, true) : ''}`;
  }

  function spokenProduct(ins) {
    const p = ins.products[0];
    return `${p.name}. ${p.typeLabel}. ${p.approvedFor.length ? 'Approvato per: ' + p.approvedFor.join('; ') + '.' : p.proven?.length ? 'Effetti dimostrati: ' + p.proven.join('; ') + '.' : p.notProven || ''} ${p.side.length ? 'Effetti collaterali: ' + p.side.join('; ') + '.' : ''} ${ins.issues.map(i => i.label + '. ' + i.detail).join(' ')}`;
  }

  /** Scheda "Cosa stai comprando": classificazione reale, coerenza con l'annuncio, usi approvati, effetti. */
  function productBlock(ins, item, compact) {
    const ok = !ins.issues.length;
    const declared = ins.declared ? ins.declaredLabel : 'non indicato';
    return `<section class="product ${ok ? 'ok' : 'ko'}" aria-labelledby="pb-${item.id}">
      <h3 id="pb-${item.id}">${ic('pill')} Cosa stai comprando</h3>
      <div class="classif" role="group" aria-label="Classificazione">
        <span class="cl"><span class="tiny">Secondo l'annuncio</span><b>${esc(declared)}</b></span>
        <span class="arrow" aria-hidden="true">→</span>
        <span class="cl real"><span class="tiny">In realtà</span><b>${esc(ins.actualLabel)}</b></span>
        <span class="badge ${ok ? 'b-safe' : 'b-danger'}">${ic(ok ? 'check' : 'x')} ${ok ? 'Descrizione corretta' : 'Descrizione ingannevole'}</span>
      </div>
      ${ins.issues.length ? `<ul class="issues">${ins.issues.map(i => `<li>${ic('alert')}<div><b>${esc(i.label)}</b><span>${esc(i.detail)}</span><span class="tiny">Fonte: <a href="${i.source.url}" target="_blank" rel="noopener">${esc(i.source.label)}</a></span></div></li>`).join('')}</ul>` : ''}
      ${ins.products.map(p => `<details class="pcard" ${compact && ins.products.length > 1 ? '' : 'open'}>
        <summary><span class="pname">${esc(p.name)}</span><span class="badge ${p.type === 'rx' || p.type === 'unauthorized' ? 'b-danger' : p.type === 'otc' ? 'b-safe' : 'b-brand'}">${esc(PRD.TYPES[p.type].short)}</span>${p.active && p.kind === 'drug' ? `<span class="tiny">${esc(p.active)}</span>` : ''}</summary>
        <dl class="facts">
          ${p.atcClass ? `<div><dt>Classe</dt><dd>${esc(p.atcClass)}</dd></div>` : ''}
          ${p.kind === 'drug' ? `<div><dt>Approvato per</dt><dd>${p.approvedFor.length ? `<ul>${p.approvedFor.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : 'Consulta il foglio illustrativo nella banca dati AIFA.'}</dd></div>` : `<div><dt>Cosa è dimostrato</dt><dd>${p.proven.length ? `<ul>${p.proven.map(x => `<li>${esc(x)}</li>`).join('')}</ul><span class="tiny">Indicazioni sulla salute autorizzate dall'Unione Europea</span>` : ''}${p.notProven ? `<p>${esc(p.notProven)}</p>` : ''}<p class="tiny">Un integratore è un alimento: non cura e non previene malattie.</p></dd></div>`}
          ${p.how ? `<div><dt>Come agisce</dt><dd>${esc(p.how)}</dd></div>` : ''}
          ${p.side.length ? `<div><dt>Effetti collaterali</dt><dd><ul>${p.side.map(x => `<li>${esc(x)}</li>`).join('')}</ul></dd></div>` : ''}
          ${p.warn.length ? `<div><dt>Attenzione</dt><dd><ul>${p.warn.map(x => `<li>${esc(x)}</li>`).join('')}</ul></dd></div>` : ''}
        </dl>
        <p class="tiny">Fonte: <a href="${p.source.url}" target="_blank" rel="noopener">${esc(p.source.label)}</a>${p.kind === 'drug' ? ' · foglio illustrativo completo nella banca dati AIFA' : ''}</p>
      </details>`).join('')}
      <p class="tiny">${esc(ins.disclaimer)}</p>
    </section>`;
  }

  /* --------------------------------------------- sensibilizzazione sul blocco */
  function eduBlock(item, compact) {
    const m = memberOf(item.member);
    const e = EDU.educate(item.r, { simple: st.settings.simple || m?.simple, audience: m?.age });
    const qid = 'q' + item.id;
    return `<section class="edu" aria-labelledby="edu-${item.id}">
      <h3 id="edu-${item.id}">${ic('alert')} ${esc(e.title)}</h3>
      <ul class="risks">${e.risks.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="tiny">Fonte: <a href="${e.source.url}" target="_blank" rel="noopener">${e.source.label}</a></p>
      ${e.audienceNote ? `<p class="small note">${esc(e.audienceNote)}</p>` : ''}
      ${compact ? '' : `<div class="fact"><b>${e.fact.n}</b><span>${esc(e.fact.t)}</span></div>`}
      <details class="safe-steps"><summary>Come comprare farmaci in sicurezza</summary>
        <ol>${e.steps.map(s => `<li><b>${esc(s.t)}</b> ${esc(s.d)}</li>`).join('')}</ol></details>
      <fieldset class="quiz" id="${qid}"><legend>Mettiti alla prova: ${esc(e.quiz.q)}</legend>
        ${e.quiz.o.map((o, i) => `<button class="qopt" data-quiz="${qid}" data-ok="${i === e.quiz.c}" data-explain="${esc(e.quiz.e)}">${esc(o)}</button>`).join('')}
        <p class="qres" aria-live="polite"></p></fieldset>
    </section>`;
  }

  /* ------------------------------------------------------- confronto prezzi */
  function priceBlock(c, item) {
    const safe = item.r.level === 'safe';
    const rows = c.offers.map(o => ({ ...o, gen: false })).concat(c.generics.map(o => ({ ...o, gen: true })));
    const best = rows.slice().sort((a, b) => a.total - b.total)[0];
    return `<section class="prices" aria-labelledby="pr-${item.id}">
      <div class="row between wrap"><h3 id="pr-${item.id}">${ic('euro')} ${safe ? 'Confronta i prezzi' : 'Compralo in modo sicuro'}</h3>
        <label class="row small" style="gap:8px">${sw(st.pickup, 'data-act="pickup"', 'Ritiro in farmacia, senza spedizione')} Ritiro in farmacia</label></div>
      <p class="small muted">${esc(c.product.name)} · ${esc(c.product.active)} · solo farmacie e parafarmacie autorizzate alla vendita online · costo totale${st.pickup ? '' : ' con spedizione'}</p>
      ${c.saving > 0 ? `<p class="saving">${ic('star')} Puoi risparmiare <b>${eur(c.saving)}</b> acquistando da <b>${esc(c.best.seller)}</b></p>` : c.adTotal != null && c.best ? `<p class="saving ok">${ic('check')} Questo è già il prezzo più basso tra le farmacie autorizzate per questo prodotto</p>` : ''}
      ${c.bestGeneric && c.savingGeneric > (c.saving || 0) ? `<p class="saving gen">${ic('pill')} Con l'<b>equivalente generico</b> (stesso principio attivo: ${esc(c.product.active.toLowerCase())}) spendi <b>${eur(c.bestGeneric.total)}</b>${c.adTotal != null ? `, ${eur(c.savingGeneric)} in meno` : ''}. Chiedi conferma al farmacista.</p>` : ''}
      <div class="table-wrap"><table class="ptable">
        <caption class="sr-only">Offerte di ${esc(c.product.name)} presso venditori autorizzati, dal più conveniente</caption>
        <thead><tr><th scope="col">Venditore</th><th scope="col">Prezzo</th><th scope="col">${st.pickup ? 'Ritiro' : 'Spedizione'}</th><th scope="col">Totale</th></tr></thead>
        <tbody>${rows.sort((a, b) => a.total - b.total).map(o => `<tr class="${o === best ? 'best' : ''} ${o.current ? 'cur' : ''}">
          <th scope="row"><span class="sell">${esc(o.seller)}</span><span class="tiny">${esc(o.domain)} · ${esc(o.city)}</span>
            <span class="row wrap" style="gap:4px;margin-top:4px"><span class="badge b-safe">${ic('shieldCheck')} Autorizzata</span>${o.gen ? '<span class="badge b-brand">Equivalente generico</span>' : ''}${o.current ? '<span class="badge b-info">Questo annuncio</span>' : ''}${o === best ? '<span class="badge b-warning">Più conveniente</span>' : ''}</span></th>
          <td>${eur(o.price)}</td><td>${o.ship ? eur(o.ship) : (st.pickup || o.pickup ? 'In farmacia' : 'Gratis')}</td><td><b>${eur(o.total)}</b></td></tr>`).join('')}</tbody></table></div>
      <p class="tiny">Prezzi e farmacie dimostrativi. I farmaci senza ricetta hanno prezzo libero: può variare molto da una farmacia all'altra.</p>
    </section>`;
  }

  function adPreview(item) {
    const { ad, r } = item;
    const c = CH[ad.channel] || CH.web;
    const k = KIND[r.kind] || KIND.web;
    const hidden = !canSee(item);
    return `<div class="adprev">
      <div class="head"><span class="av" style="background:${c.color}" aria-hidden="true">${ic(c.icon)}</span><div style="min-width:0"><b class="small">${esc(hidden ? 'Mittente nascosto' : ad.author || ad.source)}</b><div class="tiny">${esc(ad.source)} · ${k.one} · ${hhmm(item.time)}</div></div></div>
      <div class="img" style="background:linear-gradient(145deg, ${c.color}, #1b2b2a)" aria-hidden="true">${ic(r.kind === 'video' ? 'play' : r.pharma ? 'pill' : 'tag')}
        ${r.level === 'danger' ? '<div class="stamp"><span>BLOCCATO</span></div>' : ''}</div>
      <div class="body">${ad.price != null && !hidden ? `<p class="price">${eur(ad.price)}</p>` : ''}
        <b>${esc(titleOf(item))}</b><p class="small muted" style="margin-top:6px">${hidden ? 'Il contenuto è visibile solo alla persona interessata (privacy).' : esc(ad.text)}</p>
        ${ad.url && !hidden ? `<p class="url" style="margin-top:10px">${esc(ad.url)}</p>` : ''}</div>
    </div>`;
  }

  function openDetail(id) {
    const item = st.feed.find(f => f.id === +id);
    if (!item) return;
    const r = item.r, m = memberOf(item.member);
    const g = guardians().filter(x => x.id !== m?.id).map(x => x.name);
    const actions = r.level === 'danger'
      ? [['shieldX', `${KIND[r.kind]?.one || 'Contenuto'} nascosto e pagina bloccata`, 'danger'], ['grad', 'Mostrata la spiegazione dei rischi', 'brand'],
        ...(managed() && m?.notifyDanger && g.length ? [['bell', `Avvisati ${g.join(', ')}`, 'brand']] : []), ['flag', 'Aggiunto alla lista nera condivisa', 'info'], ['send', 'Segnalazione pronta per AIFA / NAS', 'info']]
      : r.level === 'warning' ? [['alert', 'Mostrato avviso di attenzione', 'warning'], ['eye', 'Contenuto sotto osservazione', 'info']]
        : [['check', 'Nessuna azione necessaria', 'safe']];
    if (PR.compare(item.ad, r)) { const c = PR.compare(item.ad, r, { pickup: st.pickup }); if (c.saving > 0) st.stats.saved = Math.round((st.stats.saved + c.saving) * 100) / 100; }
    layer(`<div class="overlay" data-close><div class="drawer" role="dialog" aria-modal="true" aria-labelledby="dlg-t">
      <div class="dhead"><div class="row">${thumb(item)}<div><h2 id="dlg-t" class="h3">${esc(titleOf(item))}</h2><p class="tiny">${esc(item.ad.source)} · ${m ? esc(m.name) + ' · ' : ''}${esc(devLabel(item.device))} · ${hhmm(item.time)}</p></div></div>
        <button class="iconbtn" data-close aria-label="Chiudi">${ic('x')}</button></div>
      <div class="dbody">
        <div class="grid dgrid">
          <div class="stack">${adPreview(item)}
            <div class="card flat"><h3 style="margin-bottom:10px">Azioni automatiche</h3>
              <ul class="plain">${actions.map(([i, t, b]) => `<li class="layer" style="border-top:0;padding:6px 0"><span class="badge b-${b}">${ic(i)}</span><span class="small">${t}</span></li>`).join('')}</ul></div>
          </div>
          <div class="stack">${analysisView(item)}</div>
        </div>
        <div class="row wrap">
          ${r.level === 'danger' ? `<button class="btn danger" data-block="${item.id}">${ic('eye')} Cosa ha visto ${m && m.id !== G().me ? esc(m.name) : 'la persona'}</button>` : ''}
          ${r.pharma && r.level !== 'safe' ? `<a class="btn" href="mailto:qualita.prodotti@pec.aifa.gov.it?subject=${encodeURIComponent('Segnalazione annuncio sospetto di medicinali')}&body=${encodeURIComponent(`Segnalo il seguente contenuto (${KIND[r.kind]?.one || ''}):\n\n${item.ad.title}\n${item.ad.url || item.ad.source}\n\n${canSee(item) ? item.ad.text : ''}\n\nRilevato da FarmaScudo (punteggio ${r.score}/100).`)}">${ic('send')} Segnala ad AIFA</a>` : ''}
          <button class="btn ghost" data-act="fp">${ic('flag')} ${r.level === 'safe' ? 'Segnala un problema' : 'Non è un problema'}</button>
        </div>
      </div></div></div>`);
  }

  function openBlock(id) {
    const item = st.feed.find(f => f.id === +id);
    if (!item) return;
    const m = memberOf(item.member) || me();
    const g = guardians().filter(x => x.id !== m.id && x.phone);
    const e = EDU.educate(item.r, { simple: m.simple || st.settings.simple, audience: m.age });
    const unlock = m.unlock || 'self';
    layer(`<div class="blockpage" role="alertdialog" aria-modal="true" aria-labelledby="bp-t" aria-describedby="bp-d"><div class="box">
      <div class="bigshield" aria-hidden="true">${ic('shieldX')}</div>
      <span class="badge b-danger">FarmaScudo ha bloccato ${KIND[item.r.kind] ? 'questo ' + KIND[item.r.kind].one.toLowerCase() : 'questa pagina'}</span>
      <h1 id="bp-t" tabindex="-1">Ti abbiamo protetto</h1>
      <p id="bp-d" class="lead">Qui qualcuno vende <b>farmaci in modo illegale</b>. Potrebbero essere falsi e pericolosi per la tua salute.</p>
      <ul class="reasons">${item.r.signals.slice(0, 3).map(s => `<li>${ic('x')}<span><b>${esc(s.label)}</b></span></li>`).join('')}</ul>
      <div class="row wrap" style="justify-content:center">${speakBtn(spokenSummary(item) + ' ' + e.risks.join(' '), 'Ascolta la spiegazione')}</div>
      <div style="width:100%;text-align:left">${eduBlock(item, false)}</div>
      ${managed() && m.notifyDanger && g.length ? `<p class="muted">Abbiamo avvisato ${g.map(x => esc(x.name)).join(' e ')}. Se ti serve un farmaco, chiedi al medico o al farmacista.</p>` : '<p class="muted">Se ti serve un farmaco, chiedi al medico o al farmacista.</p>'}
      <div class="row wrap" style="justify-content:center">
        <button class="btn primary big" data-close>${ic('arrowLeft')} Torna indietro</button>
        ${g[0] ? `<a class="btn big" href="tel:${g[0].phone.replace(/\s/g, '')}">${ic('call')} Chiama ${esc(g[0].name)}</a>` : ''}
      </div>
      ${unlock === 'never' ? '' : `<button class="btn ghost sm" data-act="unlock" data-mode="${unlock}">${ic('lock')} ${unlock === 'admin' ? 'Sblocca (serve il PIN di un amministratore)' : 'Mostra comunque'}</button>`}
      <div id="pin"></div>
    </div></div>`);
  }

  /* ------------------------------------------------------- gruppo / dispositivi */
  V.group = () => {
    const g = G(), mode = MODES[g.mode];
    return `${topbar(mode.title, mode.desc)}
      <section class="card" aria-labelledby="mode-t">
        <h2 id="mode-t">Come funziona la protezione</h2>
        <div class="modes" role="radiogroup" aria-label="Modalità di protezione">
          ${[['personal', 'Ogni dispositivo si protegge da solo', 'FarmaScudo gira come servizio di sistema (demone) su ogni dispositivo. Nessun account, nessun amministratore. Ideale per chi vuole essere autonomo.'],
            ['family', 'Gestione centralizzata – famiglia', 'Un familiare amministra: decide le regole per ogni persona e riceve gli avvisi. I dispositivi si sincronizzano con il centro di controllo.'],
            ['org', 'Gestione centralizzata – organizzazione', 'Per personale e ospiti di aziende, scuole, RSA, associazioni. Installazione di massa e regole per gruppo.']].map(([k, t, d]) =>
            `<button class="mode ${g.mode === k ? 'on' : ''}" role="radio" aria-checked="${g.mode === k}" data-mode-set="${k}">${ic(MODES[k].icon)}<b>${t}</b><span class="small">${d}</span></button>`).join('')}
        </div>
        <p class="tiny" style="margin-top:10px">${st.hub.ok ? `${ic('check')} Centro di controllo collegato: i dispositivi con il servizio FarmaScudo installato compaiono qui in tempo reale.` : 'Centro di controllo non raggiungibile: la demo usa dispositivi simulati. Avvia <span class="kbd">npm start</span> per il centro di controllo reale.'}</p>
      </section>

      ${g.mode !== 'personal' ? `<section class="card" style="margin-top:18px" aria-labelledby="ppl-t2">
        <div class="row between wrap" style="margin-bottom:6px"><h2 id="ppl-t2">${g.mode === 'org' ? 'Persone e gruppi' : 'Persone'}</h2><button class="btn sm primary" data-act="add-member">${ic('plus')} Aggiungi persona</button></div>
        <ul class="plain">${g.members.map(m => {
          const devs = allDevices().filter(d => d.member === m.id);
          const n = st.feed.filter(f => f.member === m.id && f.r.level === 'danger').length;
          return `<li class="person">${avatar(m)}
            <div style="flex:1;min-width:0"><b>${esc(m.name)}${m.id === g.me ? ' (tu)' : ''}</b><div class="tiny">${AGES[m.age].short} · ${ROLES[m.role]} · Protezione ${F.POLICIES[m.policy].label.toLowerCase()} · ${devs.length} ${devs.length === 1 ? 'dispositivo' : 'dispositivi'}${n ? ` · ${n} ${n === 1 ? 'blocco' : 'blocchi'}` : ''}</div></div>
            <button class="btn sm" data-edit="${m.id}" aria-label="Regole di ${esc(m.name)}">${ic('sliders')} Regole</button></li>`;
        }).join('')}</ul></section>` : ''}

      <div class="section-title"><h2>Dispositivi</h2><button class="btn sm primary" data-act="pair">${ic('plus')} Aggiungi dispositivo</button></div>
      <div class="grid g-3" data-region="devices">${REGION.devices()}</div>

      <div class="section-title"><h2>Cosa controlliamo su ogni sistema</h2></div>
      <div class="card table-wrap"><table class="cover">
        <caption class="sr-only">Copertura per tipo di contenuto e sistema operativo</caption>
        <thead><tr><th scope="col">Contenuto</th>${Object.values(OS).map(o => `<th scope="col">${ic(o.icon)}<br>${o.label}</th>`).join('')}</tr></thead>
        <tbody>${KIND_ORDER.map(k => `<tr><th scope="row"><span class="row">${ic(KIND[k].icon)} ${KIND[k].label}</span></th>${Object.keys(OS).map(o => { const x = COVER[k][o]; return `<td>${x === 1 ? `<span class="badge b-safe">${ic('check')} Completa</span>` : x ? '<span class="badge b-warning">Parziale</span>' : '<span class="badge b-info">No</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody>
      </table><p class="tiny" style="margin-top:12px">"Parziale": il sistema operativo permette di controllare solo alcuni contenuti (es. su iPhone le app di chat non sono accessibili: si usa "Condividi con FarmaScudo" su uno screenshot). Ovunque puoi controllare uno screenshot o un video.</p></div>

      ${g.mode !== 'personal' ? `<div class="section-title"><h2>Avvisi</h2></div>
      <div class="grid" style="grid-template-columns:minmax(0,1fr) auto;gap:24px;align-items:start" id="famgrid">
        <section class="card" aria-labelledby="who-t"><h3 id="who-t" style="margin-bottom:6px">Chi riceve gli avvisi</h3>
          <ul class="plain">${g.members.filter(m => m.role !== 'member').map(m => `<li class="person">${avatar(m)}<div style="flex:1;min-width:0"><b>${esc(m.name)}</b><div class="tiny">${ROLES[m.role]}</div></div>
            <div class="row wrap" role="group" aria-label="Canali per ${esc(m.name)}">${[['app', 'bell', 'App'], ['sms', 'phone', 'SMS'], ['email', 'mail', 'Email']].map(([k, i, l]) => `<button class="chip ${m.contacts[k] ? 'on' : ''}" aria-pressed="${m.contacts[k]}" data-fch="${m.id}:${k}">${ic(i)} ${l}</button>`).join('')}</div></li>`).join('')}</ul>
          <button class="btn primary" style="margin-top:14px" data-act="testnotif">${ic('bell')} Invia una notifica di prova</button>
          <p class="tiny" style="margin-top:12px">Per rispetto della privacy, agli amministratori arriva solo il tipo di contenuto bloccato. Il testo è visibile solo se la persona lo ha scelto (o per i minori).</p></section>
        <div class="stack" style="align-items:center"><p class="tiny" id="ph-l">Anteprima: telefono di ${esc(me().name === 'Tu' ? 'chi amministra' : me().name)}</p>
          <div class="phone" role="img" aria-labelledby="ph-l"><div class="screen"><div class="notch"></div>
            <div class="clock">${hhmm(new Date())}</div><div class="date">${new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
            <div style="margin-top:24px" data-region="notifs">${REGION.notifs()}</div></div></div></div>
      </div>` : ''}`;
  };

  REGION.devices = () => allDevices().map(d => {
    const m = memberOf(d.member);
    const n = st.feed.filter(f => f.device === d.id && f.r.level === 'danger').length;
    const online = Date.now() - d.lastSeen < 10 * 60000;
    return `<div class="card device">
      <div class="dh"><span class="dicon" aria-hidden="true">${ic(OS[d.os]?.icon || 'devices')}</span><div style="min-width:0"><h3>${esc(d.name)}</h3><p class="tiny">${OS[d.os]?.label || d.os}${m && managed() ? ' · ' + esc(m.name) : ''} · ${online ? 'online' : 'visto ' + ago(d.lastSeen)}</p></div></div>
      <div class="row wrap"><span class="badge b-safe">${ic('shieldCheck')} Protetto</span>${d.real ? '<span class="badge b-brand">Servizio reale</span>' : ''}${d.here ? '<span class="badge b-info">Questo dispositivo</span>' : ''}<span class="badge ${n ? 'b-danger' : 'b-info'}">${n} ${n === 1 ? 'blocco' : 'blocchi'}</span></div>
      <details><summary class="small">Livelli di protezione attivi</summary><ul class="plain">${(OS[d.os]?.layers || []).map(t => `<li class="layer">${ic('check')}<span class="small">${t}</span></li>`).join('')}</ul></details>
    </div>`;
  }).join('');

  REGION.notifs = () => st.notifs.slice(0, 4).map((n, i) => `<div class="notif ${i === 0 && n.live ? 'new' : ''}"><div class="nh"><i>${ic('shieldCheck')}</i>FARMASCUDO · ${ago(n.time)}</div><b>${esc(n.title)}</b>${esc(n.text)}</div>`).join('')
    || '<div class="notif">Nessuna notifica</div>';

  function editMember(id) {
    const m = memberOf(id);
    const isNew = !m;
    const x = m || member('', 'adult');
    layer(`<div class="overlay" data-close><div class="drawer narrow" role="dialog" aria-modal="true" aria-labelledby="em-t">
      <div class="dhead"><h2 id="em-t" class="h3">${isNew ? 'Aggiungi una persona' : 'Regole di ' + esc(x.name)}</h2><button class="iconbtn" data-close aria-label="Chiudi">${ic('x')}</button></div>
      <form class="dbody" id="em-form" data-id="${isNew ? '' : x.id}">
        <div><label class="lbl" for="em-name">Nome</label><input id="em-name" type="text" required value="${esc(x.name)}" autocomplete="off"></div>
        <fieldset class="radios"><legend class="lbl">Età (imposta da sola le regole consigliate)</legend>
          ${Object.entries(AGES).map(([k, a]) => `<label class="radio"><input type="radio" name="age" value="${k}" ${x.age === k ? 'checked' : ''}> ${a.label}</label>`).join('')}</fieldset>
        <details ${isNew ? '' : 'open'}><summary class="lbl">Regole personalizzate</summary><div class="stack" style="margin-top:10px">
          <div><label class="lbl" for="em-role">Ruolo</label><select id="em-role">${Object.entries(ROLES).map(([k, l]) => `<option value="${k}" ${x.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div><label class="lbl" for="em-policy">Livello di protezione</label><select id="em-policy">${Object.entries(F.POLICIES).map(([k, p]) => `<option value="${k}" ${x.policy === k ? 'selected' : ''}>${p.label}${k === 'strict' ? ' – blocca anche i casi dubbi' : k === 'relaxed' ? ' – avvisa ma non blocca' : ' – consigliato'}</option>`).join('')}</select></div>
          <div><label class="lbl" for="em-unlock">Chi può sbloccare un contenuto bloccato</label><select id="em-unlock">${Object.entries(UNLOCK).map(([k, l]) => `<option value="${k}" ${x.unlock === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          ${[['notifyDanger', 'Avvisa gli amministratori quando blocchiamo qualcosa'], ['notifyWarning', 'Avvisa anche per i contenuti sospetti'], ['share', 'Mostra agli amministratori il testo dei contenuti bloccati'], ['simple', 'Spiegazioni semplici (meno dettagli tecnici)']].map(([k, l]) =>
            `<label class="layer"><span style="flex:1" class="small">${l}</span><input type="checkbox" class="cb" name="${k}" ${x[k] ? 'checked' : ''}></label>`).join('')}
        </div></details>
        <div class="row wrap"><button class="btn primary" type="submit">${ic('check')} ${isNew ? 'Aggiungi e crea invito' : 'Salva'}</button>
          ${!isNew && x.id !== G().me ? `<button class="btn ghost" type="button" data-act="del-member" data-id="${x.id}">Rimuovi</button>` : ''}</div>
      </form></div></div>`);
  }

  function saveMember(form) {
    const id = form.dataset.id;
    const age = form.querySelector('input[name=age]:checked').value;
    let m = memberOf(id);
    const isNew = !m;
    if (isNew) { m = member('', age); G().members.push(m); }
    const ageChanged = m.age !== age;
    m.name = $('#em-name').value.trim() || 'Senza nome';
    m.age = age;
    if (ageChanged && !isNew) Object.assign(m, { policy: AGES[age].policy, unlock: AGES[age].unlock, notifyDanger: AGES[age].notifyDanger, notifyWarning: AGES[age].notifyWarning, simple: AGES[age].simple, share: AGES[age].share });
    else {
      m.role = $('#em-role').value; m.policy = $('#em-policy').value; m.unlock = $('#em-unlock').value;
      for (const k of ['notifyDanger', 'notifyWarning', 'share', 'simple']) m[k] = form.querySelector(`[name=${k}]`).checked;
      if (isNew && $('#em-policy').value === 'standard' && AGES[age].policy !== 'standard') m.policy = AGES[age].policy;
    }
    saveGroup();
    if (isNew) pairDialog(m); else { layer(''); render(); announce('Regole salvate'); }
  }

  function pairDialog(m) {
    const code = `${Math.floor(100 + Math.random() * 900)} ${Math.floor(100 + Math.random() * 900)}`;
    const origin = location.origin.startsWith('http') ? location.origin : 'http://localhost:8080';
    layer(`<div class="overlay" data-close><div class="drawer narrow" role="dialog" aria-modal="true" aria-labelledby="pd-t">
      <div class="dhead"><h2 id="pd-t" class="h3">${m ? `Proteggi i dispositivi di ${esc(m.name)}` : 'Aggiungi un dispositivo'}</h2><button class="iconbtn" data-close aria-label="Chiudi">${ic('x')}</button></div>
      <div class="dbody" style="align-items:center;text-align:center">${fakeQr('pair-' + code)}
        <p>Inquadra il codice con la fotocamera del dispositivo da proteggere. <b>Un tocco e fa tutto da solo</b>: installa, si configura con le regole ${m ? 'di ' + esc(m.name) : 'del gruppo'} e si collega.</p>
        <p class="small">Oppure apri <span class="kbd">farmascudo.app/collega</span> e inserisci il codice</p>
        <p class="code" aria-label="Codice ${code.split('').join(' ')}">${code}</p>
        <div class="platforms dark">${Object.values(OS).map(o => `<span class="chip">${ic(o.icon)} ${o.label}</span>`).join('')}</div>
        <details style="width:100%;text-align:left"><summary class="small">Installazione per amministratori (servizio di sistema)</summary>
          <p class="small" style="margin:8px 0">Installa FarmaScudo come servizio sempre attivo, collegato a questo centro di controllo:</p>
          <pre class="cmd" tabindex="0">node agent/farmascudo-agent.mjs --hub ${origin} --code ${code.replace(' ', '')} --name "${m ? m.name : 'Nuovo dispositivo'}"</pre>
          <p class="small">Installazione automatica all'avvio: <span class="kbd">agent/install/install.sh</span> (Linux, macOS) · <span class="kbd">agent/install/install-windows.ps1</span> (Windows). Distribuzione di massa: MDM o criteri di gruppo con lo stesso codice.</p></details>
        <button class="btn primary" data-close>${ic('check')} Fatto</button>
      </div></div></div>`);
    hubPair(code.replace(' ', ''), m?.id);
  }

  /* ---------------------------------------------------------------- impara */
  V.learn = () => `${topbar('Impara a riconoscere i farmaci falsi', 'Due minuti per proteggere te e chi ti sta vicino')}
    <div class="grid g-3">${EDU.FACTS.map(f => `<div class="card stat"><p class="n" style="color:var(--danger)">${f.n}</p><p class="small">${esc(f.t)}</p><p class="tiny" style="margin-top:6px">Fonte: <a href="${EDU.SOURCES[f.src].url}" target="_blank" rel="noopener">${EDU.SOURCES[f.src].label}</a></p></div>`).join('')}</div>
    <div class="section-title"><h2>Come comprare farmaci in sicurezza</h2>${speakBtn(EDU.SAFE_STEPS.map(s => s.t + '. ' + s.d).join(' '))}</div>
    <ol class="grid g-2 steps-big">${EDU.SAFE_STEPS.map((s, i) => `<li class="card"><span class="num" aria-hidden="true">${i + 1}</span><h3>${esc(s.t)}</h3><p class="small muted" style="margin-top:6px">${esc(s.d)}</p></li>`).join('')}</ol>
    <div class="section-title"><h2>I campanelli d'allarme</h2></div>
    <div class="card"><ul class="alarms">${[
      ['"Senza ricetta" per un farmaco che la richiede', 'shieldX'], ['Venduto su social, video, chat, SMS o siti di annunci', 'chat'], ['"Link in bio", "scrivimi in privato", codici sconto', 'video'],
      ['Nome del farmaco scritto in modo strano: 0zempic, V1agra', 'text'], ['Pagamento con ricariche, criptovalute, gift card', 'euro'], ['Promesse miracolose, "prima e dopo", finti medici', 'alert'],
      ['Spedizione "anonima" o dall\'estero', 'send'], ['Prezzo troppo basso o "solo oggi"', 'zap']].map(([t, i]) => `<li>${ic(i)}<span>${t}</span></li>`).join('')}</ul></div>
    <div class="section-title"><h2>Mettiti alla prova</h2></div>
    <div class="grid g-2">${EDU.QUIZ.map((q, n) => `<fieldset class="card quiz" id="lq${n}"><legend>${esc(q.q)}</legend>${q.o.map((o, i) => `<button class="qopt" data-quiz="lq${n}" data-ok="${i === q.c}" data-explain="${esc(q.e)}">${esc(o)}</button>`).join('')}<p class="qres" aria-live="polite"></p></fieldset>`).join('')}</div>
    <div class="section-title"><h2>I rischi, farmaco per farmaco</h2></div>
    <div class="grid g-2">${Object.entries(EDU.TOPICS).map(([k, t]) => `<details class="card topic"><summary><h3>${esc(t.title)}</h3></summary><ul class="risks">${t.risks.map(r => `<li>${esc(r)}</li>`).join('')}</ul><p class="tiny">Fonte: <a href="${EDU.SOURCES[t.src].url}" target="_blank" rel="noopener">${EDU.SOURCES[t.src].label}</a></p></details>`).join('')}</div>
    <div class="card flat tip" style="margin-top:18px"><div class="row wrap" style="gap:14px">${ic('call')}<div style="flex:1;min-width:220px"><b>Hai già comprato o preso un farmaco sospetto?</b><p class="small">Non usarlo e parlane con il medico o il farmacista. Puoi segnalarlo ad AIFA o ai Carabinieri NAS chiamando il 112.</p></div>
      <a class="btn" href="https://www.aifa.gov.it/it/web/guest/contrasto-al-crimine-farmaceutico" target="_blank" rel="noopener">${ic('external')} AIFA</a></div></div>`;

  /* --------------------------------------------------------------- fonti */
  V.sources = () => {
    const meta = F.stats.meta;
    const src = id => meta?.sources.find(s => s.id === id);
    return `${topbar('Fonti e dati ufficiali', 'Su cosa si basano i nostri controlli')}
      <h2 style="margin-bottom:14px">Come funziona</h2>
      <ol class="pipe">${[['scan', 'Raccolta', 'Messaggi, video, inserzioni, post, annunci, siti ed email; screenshot e video condivisi'], ['text', 'Lettura', 'Testo, anche dentro immagini e video (OCR sul dispositivo), nomi camuffati'], ['database', 'Confronto ufficiale', 'Banca dati AIFA ed elenchi del Ministero della Salute'], ['scale', 'Valutazione', 'Regole dal D.Lgs. 17/2014, D.Lgs. 219/2006 e studi AIFA'], ['shieldCheck', 'Protezione', 'Blocca, spiega i rischi, avvisa chi deve sapere, propone alternative lecite']]
        .map(([i, t, s]) => `<li class="ps"><div class="pi" aria-hidden="true">${ic(i)}</div><b>${t}</b><span>${s}</span></li>`).join('')}</ol>
      <div class="section-title"><h2>Dati ufficiali caricati</h2><button class="btn sm" data-act="update">${ic('refresh')} Aggiorna ora</button></div>
      <div class="grid g-3" id="datasets">
        ${dataset('building', 'Farmacie attive', src('farmacie'), 'Ministero della Salute – open data', 'Usato per verificare la Partita IVA di chi vende.')}
        ${dataset('building', 'Parafarmacie attive', src('parafarmacie'), 'Ministero della Salute – open data', 'Anche le parafarmacie possono vendere online farmaci senza ricetta.')}
        ${dataset('database', 'Medicinali autorizzati', src('aifa-confezioni'), 'AIFA – banca dati confezioni', 'Per sapere se un farmaco esiste in Italia e se richiede ricetta (codice ATC).')}
      </div>
      <p class="tiny" style="margin-top:10px">Ultimo aggiornamento: ${meta ? new Date(meta.updated).toLocaleString('it-IT') : '—'} · Lista nera: ${F.stats.blocklist} domini · Aggiornamento automatico ogni notte.</p>
      <div class="section-title"><h2>Riferimenti normativi e studi</h2></div>
      <div class="grid g-2">
        ${ref('scale', 'D.Lgs. 19 febbraio 2014, n. 17', 'Gazzetta Ufficiale', 'https://www.gazzettaufficiale.it/eli/id/2014/03/07/14G00027/sg', ['Recepisce la direttiva europea 2011/62/UE contro i medicinali falsificati.', 'Online si possono vendere solo farmaci senza obbligo di ricetta (SOP e OTC).', 'Solo farmacie e parafarmacie autorizzate, con il logo comune europeo.'])}
        ${ref('megaphone', 'D.Lgs. 24 aprile 2006, n. 219', 'Normattiva', F.SOURCES.dlgs219.url, ['Codice dei medicinali: disciplina anche la pubblicità.', 'Vietata la pubblicità al pubblico dei medicinali con obbligo di ricetta.', 'Base per bloccare le inserzioni sponsorizzate di questi farmaci.'])}
        ${ref('building', 'Autorizzazione alla vendita online', 'Ministero della Salute', 'https://www.salute.gov.it/new/it/tema/farmacie/autorizzazione-alla-vendita-line/', ['Elenco ufficiale degli esercizi autorizzati alla vendita a distanza.', 'Il logo deve rimandare alla pagina del Ministero che conferma l\'autorizzazione.', 'Privati, social e chat non sono canali di vendita ammessi.'])}
        ${ref('shield', 'Contrasto al crimine farmaceutico', 'AIFA', 'https://www.aifa.gov.it/it/web/guest/contrasto-al-crimine-farmaceutico', ['Definizione di medicinale falsificato: identità, origine o tracciabilità false.', 'Oltre il 60% dei sequestri riguarda farmaci per la disfunzione erettile.', 'Seguono analgesici, antivirali, anoressizzanti e antinfiammatori.'])}
        ${ref('users', 'Progetto CAPSULE', 'AIFA – Transcrime', 'https://www.aifa.gov.it/-/farmaci-contraffatti-sei-annunci-online-illeciti-su-dieci-non-vengono-riconosciuti', ['Solo il 43% degli annunci illeciti viene riconosciuto dai consumatori.', 'Segnali chiave: logo ministeriale assente, descrizione mancante o con errori.', 'Serve sensibilizzare persone di tutte le età.'])}
        ${ref('globe', 'Allerte su prodotti medici falsificati', 'OMS', EDU.SOURCES.who.url, ['Allerte internazionali su farmaci falsificati.', 'Comprese le penne false a base di semaglutide (Ozempic).', 'Usate per i contenuti di sensibilizzazione.'])}
      </div>
      <div class="section-title"><h2>Regole di valutazione attive</h2><span class="tiny">${F.RULES.length + 13} controlli</span></div>
      <div class="card">${[...F.RULES, { label: 'Farmaco con obbligo di ricetta venduto online', w: 30, source: F.SOURCES.dlgs }, { label: 'Farmaco non autorizzato in Italia', w: 30, source: F.SOURCES.aifa }, { label: 'Pubblicità di un farmaco con ricetta', w: 25, source: F.SOURCES.dlgs219 }, { label: 'Canale di vendita non autorizzato (social, video, chat)', w: 20, source: F.SOURCES.min }, { label: 'Nome del farmaco camuffato', w: 18, source: F.SOURCES.capsule }, { label: 'P.IVA assente, falsa o non negli elenchi', w: 25, source: F.SOURCES.min }, { label: 'Logo ministeriale assente', w: 15, source: F.SOURCES.capsule }, { label: 'Dominio sospetto o in lista nera', w: 100, source: F.SOURCES.community }]
        .sort((a, b) => b.w - a.w).map(r => `<div class="signal"><b class="small">${esc(r.label)}</b><span class="w">+${r.w}</span><div class="d" style="grid-column:1/-1"><div class="bar" aria-hidden="true"><i style="width:${Math.min(100, r.w * 2.5)}%"></i></div></div><span class="s tiny">${r.source.label}</span></div>`).join('')}
        <p class="tiny" style="margin-top:12px">Protezione standard: punteggio ≥ 60 blocco · 25–59 avviso · sotto 25 sicuro. Rigorosa: ≥ 45 blocco · ≥ 15 avviso. I riscontri positivi sui dati ufficiali (P.IVA registrata, sito autorizzato, logo presente) abbassano il punteggio.</p>
      </div>`;
  };
  function dataset(i, t, s, by, use) {
    return `<div class="card stack"><div class="row"><span class="badge b-brand">${ic(i)}</span><span class="tiny">${by}</span></div>
      <div class="stat" style="padding:0"><p class="n">${s ? nf(s.records) : '—'}</p><p class="l" style="margin:0">${t}</p></div>
      <p class="small muted">${use}</p>${s ? `<a class="tiny" href="${s.url}" target="_blank" rel="noopener">${ic('external')} File sorgente</a>` : ''}</div>`;
  }
  function ref(i, t, by, url, pts) {
    return `<a class="card click" href="${url}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;display:block">
      <span class="row" style="margin-bottom:10px"><span class="badge b-brand">${ic(i)} ${by}</span><span style="margin-left:auto;color:var(--ink-3)">${ic('external')}<span class="sr-only">(si apre in una nuova finestra)</span></span></span>
      <span class="h3">${t}</span><ul class="small muted" style="margin:10px 0 0;padding-left:18px">${pts.map(p => `<li style="margin:4px 0">${p}</li>`).join('')}</ul></a>`;
  }

  /* ---------------------------------------------------------- impostazioni */
  V.settings = () => {
    const s = st.settings, a = st.adv;
    return `${topbar('Impostazioni', 'Non serve cambiare niente: è già tutto configurato. Qui puoi adattarlo alle tue esigenze.')}
      <div class="grid g-2" style="align-items:start">
        <section class="card stack" aria-labelledby="acc-t">
          <h2 id="acc-t">Accessibilità e leggibilità</h2>
          <div><label class="lbl" for="fs">${ic('text')} Grandezza del testo: <span id="fs-v">${Math.round(s.fs / 17 * 100)}%</span></label><input id="fs" type="range" min="15" max="26" value="${s.fs}" aria-valuetext="${Math.round(s.fs / 17 * 100)} per cento"></div>
          ${[['contrast', 'Contrasto elevato', 'Testi più scuri e bordi marcati'], ['simple', 'Linguaggio semplice', 'Meno numeri e dettagli tecnici, spiegazioni essenziali'], ['speak', 'Leggi ad alta voce i risultati', 'Usa la sintesi vocale del dispositivo']].map(([k, t, d]) =>
            `<div class="layer"><div style="flex:1"><b class="small">${t}</b><div class="tiny">${d}</div></div>${sw(s[k], `data-set="${k}"`, t)}</div>`).join('')}
          <div class="layer"><div style="flex:1"><b class="small">Animazioni</b></div><div class="row" role="radiogroup" aria-label="Animazioni">${[['auto', 'Automatico'], ['reduce', 'Ridotte']].map(([k, l]) => `<button class="chip ${s.motion === k ? 'on' : ''}" role="radio" aria-checked="${s.motion === k}" data-motion="${k}">${l}</button>`).join('')}</div></div>
          <div class="layer"><div style="flex:1"><b class="small">Aspetto</b></div><div class="row" role="radiogroup" aria-label="Aspetto">${[['auto', 'Automatico'], ['light', 'Chiaro'], ['dark', 'Scuro']].map(([k, l]) => `<button class="chip ${s.theme === k ? 'on' : ''}" role="radio" aria-checked="${s.theme === k}" data-theme-set="${k}">${l}</button>`).join('')}</div></div>
        </section>
        <section class="card stack" aria-labelledby="pro-t">
          <h2 id="pro-t">Cosa controllare</h2>
          ${KIND_ORDER.map(k => `<div class="layer">${ic(KIND[k].icon)}<div style="flex:1"><b class="small">${KIND[k].label}</b><div class="tiny">${KIND[k].hint}</div></div>${sw(a.channels[k], `data-chan="${k}"`, KIND[k].label)}</div>`).join('')}
        </section>
        <section class="card stack" aria-labelledby="adv-t">
          <h2 id="adv-t">${ic('sliders')} Configurazione avanzata</h2>
          <p class="small muted">Per utenti esperti, amministratori e bisogni particolari.</p>
          <div class="layer"><div style="flex:1"><b class="small">Soglie personalizzate</b><div class="tiny">Sostituiscono il livello di protezione</div></div>${sw(a.custom, 'data-adv="custom"', 'Soglie personalizzate')}</div>
          <div ${a.custom ? '' : 'hidden'} class="stack">
            <div><label class="lbl" for="t-block">Blocca da punteggio: <span id="t-block-v">${a.block_t}</span></label><input id="t-block" type="range" min="20" max="100" value="${a.block_t}"></div>
            <div><label class="lbl" for="t-warn">Avvisa da punteggio: <span id="t-warn-v">${a.warn_t}</span></label><input id="t-warn" type="range" min="5" max="80" value="${a.warn_t}"></div>
          </div>
          <div><label class="lbl" for="allow">Siti sempre consentiti (uno per riga)</label><textarea id="allow" rows="3" style="min-height:80px" placeholder="es. farmaciadifiducia.it">${esc(a.allow)}</textarea></div>
          <div><label class="lbl" for="block">Siti sempre bloccati (uno per riga)</label><textarea id="block" rows="3" style="min-height:80px">${esc(a.block)}</textarea></div>
          <div><label class="lbl" for="hub">Indirizzo del centro di controllo</label><input id="hub" type="url" value="${esc(a.hub)}" placeholder="${esc(location.origin.startsWith('http') ? location.origin : 'http://localhost:8080')} (automatico)"></div>
          <div class="row wrap"><button class="btn sm" data-act="save-adv">${ic('check')} Salva</button><button class="btn sm" data-act="export">${ic('download')} Esporta configurazione</button>
            <label class="btn sm" for="import">${ic('upload')} Importa</label><input id="import" class="sr-only" type="file" accept="application/json"></div>
        </section>
        <section class="card stack" aria-labelledby="pri-t">
          <h2 id="pri-t">Privacy</h2>
          ${[['lock', 'Analisi sul dispositivo', 'Testi, screenshot e video non lasciano mai il tuo telefono o computer.'], ['database', 'Solo dati pubblici', 'Scarichiamo soltanto open data di Ministero della Salute e AIFA.'], ['bell', 'Avvisi essenziali', 'Agli amministratori inviamo solo il tipo di contenuto bloccato, non la tua navigazione.']]
            .map(([i, t, d]) => `<div class="layer" style="align-items:flex-start">${ic(i)}<div><b class="small">${t}</b><div class="tiny">${d}</div></div></div>`).join('')}
          <h3 style="margin-top:8px">Demo</h3>
          <div class="layer"><div style="flex:1"><b class="small">Contenuti simulati in tempo reale</b><div class="tiny">Un nuovo contenuto ogni pochi secondi</div></div>${sw(st.sim, 'data-act="sim"', 'Contenuti simulati in tempo reale')}</div>
          <div class="row wrap"><button class="btn" data-act="onboard">${ic('refresh')} Rifai la configurazione</button></div>
          <p class="tiny">Versione demo 1.0 · Windows · macOS · Linux · Android · iOS</p>
        </section>
      </div>`;
  };

  V.more = () => `${topbar('Altro', 'Tutte le funzioni')}
    <div class="stack">${NAV.filter(([id]) => !['home', 'scan', 'product', 'activity', 'group'].includes(id)).map(([id, l, i]) => `<button class="card click row" data-go="${id}" style="text-align:left;width:100%">${ic(i)} <b>${l}</b><span style="margin-left:auto" aria-hidden="true">→</span></button>`).join('')}</div>`;

  /* ------------------------------------------------------- render & eventi */
  const TITLES = { home: 'Scudo', scan: 'Controlla', product: 'Prodotto', activity: 'Attività', group: 'Persone e dispositivi', learn: 'Impara', sources: 'Fonti', settings: 'Impostazioni', more: 'Altro' };
  function render() {
    renderNav();
    $('#main').innerHTML = (V[st.route] || V.home)();
    document.title = `${TITLES[st.route] || 'Scudo'} – FarmaScudo`;
    if (st.route === 'group' && matchMedia('(max-width: 1080px)').matches && $('#famgrid')) $('#famgrid').style.gridTemplateColumns = '1fr';
    if (st.route === 'scan' || st.route === 'product') drawThumbs();
    st.feed.forEach(f => { f.fresh = false; });
    st.notifs.forEach(n => { n.live = false; });
  }
  // Aggiorna solo le aree dinamiche: non sposta il focus e non disturba i lettori di schermo.
  function refresh() {
    renderNav();
    $$('#main [data-region]').forEach(el => { const fn = REGION[el.dataset.region]; if (fn && !el.contains(document.activeElement)) el.innerHTML = fn(); });
    st.feed.forEach(f => { f.fresh = false; });
    st.notifs.forEach(n => { n.live = false; });
  }

  let lastFocus = null;
  function layer(html) {
    if (html && !$('#layer').innerHTML) lastFocus = document.activeElement;
    $('#layer').innerHTML = html;
    document.body.style.overflow = html ? 'hidden' : '';
    $('.shell').inert = !!html; $('#tabbar').inert = !!html;
    if (html) (($('#layer h1[tabindex]')) || $('#layer [autofocus]') || $('#layer input, #layer button, #layer a'))?.focus();
    else { lastFocus?.focus?.(); lastFocus = null; if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  }

  let lastToast = 0;
  function toast(item) {
    // Niente avvisi sovrapposti mentre la persona sta controllando qualcosa, e non più di uno ogni 15 secondi.
    if (['scan', 'product'].includes(st.route) || Date.now() - lastToast < 15000) return announce(`Bloccato: ${KIND[item.r.kind]?.one || 'contenuto'} su ${item.ad.source}`);
    lastToast = Date.now();
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="ti" aria-hidden="true">${ic('shieldX')}</span><button class="tb" data-open="${item.id}"><b>Bloccato: ${esc(titleOf(item).slice(0, 44))}</b><span>${KIND[item.r.kind]?.one || ''} · ${esc(item.ad.source)}${managed() ? ' · ' + esc(memberOf(item.member)?.name || '') : ''}</span></button><button class="tx" aria-label="Chiudi avviso">${ic('x')}</button>`;
    el.querySelector('.tx').onclick = () => el.remove();
    el.querySelector('.tb').addEventListener('click', () => el.remove());
    $('#toasts').prepend(el);
    let t = setTimeout(() => el.remove(), 9000);
    el.onmouseenter = el.onfocusin = () => clearTimeout(t);
    el.onmouseleave = () => { t = setTimeout(() => el.remove(), 4000); };
    announce(`Bloccato: ${KIND[item.r.kind]?.one || 'contenuto'} su ${item.ad.source}`);
    while ($('#toasts').children.length > 3) $('#toasts').lastChild.remove();
  }

  let simIdx = 0;
  function tick(forceDanger) {
    const pool = FS_SAMPLES.filter(a => st.adv.channels[a.kind] !== false);
    const ad = forceDanger ? (() => { const d = pool.filter(a => F.analyze(a).level === 'danger'); return d[Math.floor(Math.random() * d.length)]; })() : pool[simIdx++ % pool.length];
    const ms = G().members;
    const m = ms[Math.floor(Math.random() * ms.length)];
    const devs = allDevices().filter(d => d.member === m.id);
    const item = process({ ...ad }, { member: m.id, device: (devs[Math.floor(Math.random() * devs.length)] || allDevices()[0]).id });
    item.fresh = true;
    st.stats.scanned += 3 + Math.floor(Math.random() * 12);
    if (!$('#layer').innerHTML) refresh(); else renderNav();
  }

  let timer = null;
  function setSim(on) {
    st.sim = on; store.set('sim', on);
    clearInterval(timer);
    if (on) timer = setInterval(() => tick(false), 7000);
  }

  function applySettings() {
    const s = st.settings, root = document.documentElement;
    root.style.setProperty('--fs', s.fs + 'px');
    if (s.contrast) root.dataset.contrast = 'high'; else delete root.dataset.contrast;
    if (s.theme === 'auto') delete root.dataset.theme; else root.dataset.theme = s.theme;
    if (reduced()) root.dataset.motion = 'reduce'; else delete root.dataset.motion;
    store.set('settings', s);
  }

  async function readFile(file) {
    if (!file) return;
    OUT = st.route === 'product' ? '#pr-out' : '#ck-out';
    if (OUT === '#pr-out' && file.type.startsWith('image/')) {
      const img = new Image(); img.src = URL.createObjectURL(file); await once(img, 'load');
      await scanImage(img, { label: 'Foto del prodotto' }); URL.revokeObjectURL(img.src); return;
    }
    if (file.type.startsWith('video/')) {
      st.scanTab = 'video'; if (st.route !== 'scan') go('scan'); else render();
      progressUI('Preparo il video…');
      try { await scanVideo(await videoFrames(file), { caption: $('#ck-caption')?.value || '', label: 'Video' }); }
      catch { manualFallback(''); }
      return;
    }
    if (!file.type.startsWith('image/')) return announce('Formato non supportato: scegli un\'immagine o un video');
    if (st.route !== 'scan') { st.scanTab = 'image'; go('scan', false); }
    const img = new Image();
    img.src = URL.createObjectURL(file);
    await once(img, 'load');
    await scanImage(img, { label: 'Screenshot' });
    URL.revokeObjectURL(img.src);
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-prod],[data-ptab],[data-lookup],[data-go],[data-open],[data-block],[data-close],[data-act],[data-filter],[data-sample],[data-fch],[data-set],[data-theme-set],[data-motion],[data-hk],[data-tab],[data-shot],[data-vid],[data-quiz],[data-speak],[data-edit],[data-mode-set],[data-chan],[data-adv],[data-ob]');
    if (!t) return;
    const d = t.dataset;
    if ('close' in d) { if (t === e.target || t.closest('button,a')) layer(''); return; }
    if (d.go) { if ($('#layer').innerHTML) layer(''); return go(d.go); }
    if (d.open) { e.stopPropagation(); return openDetail(d.open); }
    if (d.block) return openBlock(d.block);
    if (d.filter) { st.filter = d.filter; return render(); }
    if (d.hk) { st.homeKind = d.hk; $('[data-region="kinds"]').innerHTML = REGION.kinds(); $('[data-region="homefeed"]').innerHTML = REGION.homefeed(); $(`[data-hk="${d.hk}"]`).focus(); return; }
    if (d.tab) { st.scanTab = d.tab; render(); $(`#tab-${d.tab}`).focus(); return; }
    if (d.shot || d.vid || d.sample) OUT = '#ck-out';
    if (d.prod) { OUT = '#pr-out'; const s = SH.PRODUCTS.find(x => x.id === d.prod); return scanImage(SH.draw(s.spec, 2), { known: SH.shotText(s), label: 'Foto del prodotto' }); }
    if (d.ptab) { st.prodTab = d.ptab; render(); $(`#ptab-${d.ptab}`).focus(); return; }
    if (d.lookup) { $('#pr-q').value = d.lookup; $('#pr-sugg').innerHTML = ''; return inspectText(d.lookup + (d.pa ? ' ' + d.pa.toLowerCase() : ''), d.lookup); }
    if (d.shot) { const s = SH.SHOTS.find(x => x.id === d.shot); return scanImage(SH.draw(s.spec, 2), { known: SH.shotText(s), label: s.label, kindHint: s.kind }); }
    if (d.vid) { const v = SH.VIDEOS.find(x => x.id === d.vid); return scanVideo(v.frames.map((_, i) => SH.videoFrame(v, i, 1.5)), { known: SH.videoText(v), caption: $('#ck-caption')?.value || '', label: v.label }); }
    if (d.sample) { const a = FS_SAMPLE(d.sample); st.lastSample = d.sample; $('#ck-text').value = a.text; $('#ck-url').value = a.url || ''; const opt = [...$('#ck-kind').options].find(o => o.value.startsWith(a.kind + ':')); if (opt) $('#ck-kind').value = opt.value; announce('Esempio inserito: premi Controlla adesso'); return; }
    if (d.quiz) {
      const box = $('#' + d.quiz); if (box.dataset.done) return;
      box.dataset.done = 1;
      $$('.qopt', box).forEach(b => { b.disabled = true; if (b.dataset.ok === 'true') b.classList.add('ok'); });
      if (d.ok !== 'true') t.classList.add('ko');
      $('.qres', box).innerHTML = `${d.ok === 'true' ? '✅ <b>Esatto!</b>' : '❌ <b>Non proprio.</b>'} ${esc(d.explain)}`;
      return;
    }
    if (d.speak) return speak(d.speak);
    if (d.edit) return editMember(d.edit);
    if (d.modeSet) { if (G().mode === d.modeSet) return; const name = me().name; st.group = preset(d.modeSet, { name: d.modeSet === 'org' ? undefined : name }); saveGroup(); st.feed = []; seed(); render(); announce('Modalità cambiata: ' + MODES[d.modeSet].label); return; }
    if (d.chan) { st.adv.channels[d.chan] = !st.adv.channels[d.chan]; store.set('adv', st.adv); return render(); }
    if (d.adv) { st.adv[d.adv] = !st.adv[d.adv]; store.set('adv', st.adv); return render(); }
    if (d.fch) { const [id, k] = d.fch.split(':'); const m = memberOf(id); m.contacts[k] = !m.contacts[k]; saveGroup(); return render(); }
    if (d.set) { st.settings[d.set] = !st.settings[d.set]; applySettings(); render(); $(`[data-set="${d.set}"]`)?.focus(); return; }
    if (d.themeSet) { st.settings.theme = d.themeSet; applySettings(); render(); $(`[data-theme-set="${d.themeSet}"]`)?.focus(); return; }
    if (d.motion) { st.settings.motion = d.motion; applySettings(); render(); $(`[data-motion="${d.motion}"]`)?.focus(); return; }
    if (d.ob) return onboardAction(d.ob, t);
    switch (d.act) {
      case 'sim': setSim(!st.sim); render(); $('[data-act="sim"]')?.focus(); return;
      case 'inject': return tick(true);
      case 'analyze': return runCheck();
      case 'inspect': { const q = $('#pr-q').value.trim(); if (!q) { $('#pr-q').setAttribute('aria-invalid', 'true'); $('#pr-q').focus(); announce('Scrivi il nome del prodotto o il testo dell\'annuncio'); return; } return inspectText(q); }
      case 'manual': { const text = $('#ck-manual').value.trim(); if (text) finishMedia(text, { label: 'Screenshot', fromOcr: false, preview: '' }); return; }
      case 'reanalyze': { const text = $('#ocr-text').value; const preview = $(`${OUT} .shot-prev, ${OUT} .frames`)?.outerHTML || ''; finishMedia(text, { label: 'Screenshot', kindHint: d.kind, fromOcr: true, preview }); return; }
      case 'pickup': { st.pickup = !st.pickup; const box = t.closest('.prices'); const id = +box.getAttribute('aria-labelledby').slice(3); const item = st.feed.find(f => f.id === id); box.outerHTML = priceBlock(PR.compare(item.ad, item.r, { pickup: st.pickup }), item); $(`#pr-${id}`).closest('.prices').querySelector('[data-act="pickup"]').focus(); return; }
      case 'testnotif': {
        st.notifs.unshift({ id: 0, time: new Date(), level: 'danger', title: 'Notifica di prova', text: 'Gli avvisi di FarmaScudo arriveranno così.', to: [], live: true });
        refresh(); announce('Notifica di prova inviata'); return;
      }
      case 'add-member': return editMember(null);
      case 'del-member': { G().members = G().members.filter(m => m.id !== d.id); G().devices = G().devices.filter(x => x.member !== d.id); saveGroup(); layer(''); return render(); }
      case 'pair': return pairDialog(null);
      case 'unlock': {
        if (d.mode === 'self') {
          $('#pin').innerHTML = `<div class="card flat stack" style="max-width:420px;margin:0 auto;text-align:left"><label class="row small" style="gap:10px;align-items:flex-start"><input type="checkbox" id="risk-ok" class="cb"> Ho letto i rischi e voglio vedere comunque il contenuto. Non comprerò farmaci da questo venditore.</label>
            <button class="btn sm" data-act="unlock-confirm">Mostra il contenuto</button></div>`;
          $('#risk-ok').focus();
        } else {
          $('#pin').innerHTML = `<div class="card flat stack" style="max-width:320px;margin:0 auto"><label class="small" for="pin-in"><b>PIN di un amministratore</b></label><input id="pin-in" type="password" inputmode="numeric" maxlength="4" autocomplete="off" style="text-align:center;letter-spacing:.5em;font-size:1.4rem"><span class="tiny">Funzione dimostrativa: lo sblocco è riservato a chi amministra.</span></div>`;
          $('#pin-in').focus();
        }
        return;
      }
      case 'unlock-confirm': if (!$('#risk-ok').checked) { announce('Conferma di aver letto i rischi', true); $('#risk-ok').focus(); return; } layer(''); announce('Contenuto sbloccato. Fai attenzione.'); return;
      case 'fp': t.outerHTML = `<span class="badge b-info" role="status">${ic('check')} Grazie! Segnalazione inviata per revisione</span>`; return;
      case 'update': return fakeUpdate(t);
      case 'save-adv': {
        st.adv.allow = $('#allow').value; st.adv.block = $('#block').value; st.adv.hub = $('#hub').value.trim();
        if ($('#t-block')) { st.adv.block_t = +$('#t-block').value; st.adv.warn_t = +$('#t-warn').value; }
        store.set('adv', st.adv); applyCustom(); hubConnect(); announce('Configurazione salvata'); t.innerHTML = `${ic('check')} Salvato`; return;
      }
      case 'export': {
        const blob = new Blob([JSON.stringify({ app: 'farmascudo', version: 1, group: st.group, settings: st.settings, advanced: st.adv }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'farmascudo-configurazione.json'; a.click(); URL.revokeObjectURL(a.href); return;
      }
      case 'onboard': store.set('onboarded', false); return onboarding();
    }
  });

  document.addEventListener('submit', e => {
    if (e.target.id === 'em-form') { e.preventDefault(); saveMember(e.target); }
  });
  document.addEventListener('change', async e => {
    if (['ck-file', 'ck-video', 'pr-file'].includes(e.target.id)) return readFile(e.target.files[0]);
    if (e.target.id === 'import') {
      try {
        const cfg = JSON.parse(await e.target.files[0].text());
        if (cfg.app !== 'farmascudo') throw new Error();
        if (cfg.group) st.group = cfg.group; if (cfg.settings) st.settings = { ...st.settings, ...cfg.settings }; if (cfg.advanced) st.adv = { ...st.adv, ...cfg.advanced };
        saveGroup(); store.set('adv', st.adv); applySettings(); applyCustom(); render(); announce('Configurazione importata');
      } catch { announce('File di configurazione non valido', true); }
    }
    if (e.target.name === 'age' && e.target.form?.id === 'em-form') {
      const a = AGES[e.target.value];
      if ($('#em-policy')) { $('#em-policy').value = a.policy; $('#em-unlock').value = a.unlock; for (const k of ['notifyDanger', 'notifyWarning', 'share', 'simple']) e.target.form.querySelector(`[name=${k}]`).checked = a[k]; }
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'fs') { st.settings.fs = +e.target.value; const p = Math.round(st.settings.fs / 17 * 100); $('#fs-v').textContent = p + '%'; e.target.setAttribute('aria-valuetext', p + ' per cento'); applySettings(); }
    if (e.target.id === 'pr-q') {
      const list = PRD.lookup(e.target.value, 6);
      $('#pr-sugg').innerHTML = list.length ? `<p class="tiny">Nella banca dati AIFA:</p>${list.map(x => `<button class="chip" data-lookup="${esc(x.name)}" data-pa="${esc(x.pa)}">${ic('pill')} ${esc(x.name)} <span class="tiny">${esc(x.pa.toLowerCase())}</span></button>`).join('')}` : '';
    }
    if (e.target.id === 't-block' || e.target.id === 't-warn') $(`#${e.target.id}-v`).textContent = e.target.value;
  });
  document.addEventListener('paste', e => {
    const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/') || x.type.startsWith('video/'));
    if (f) { e.preventDefault(); readFile(f); }
  });
  document.addEventListener('dragover', e => { if (st.route === 'scan' || st.route === 'product') { e.preventDefault(); $('#drop')?.classList.add('over'); } });
  document.addEventListener('dragleave', () => $('#drop')?.classList.remove('over'));
  document.addEventListener('drop', e => { if (st.route !== 'scan' && st.route !== 'product') return; e.preventDefault(); $('#drop')?.classList.remove('over'); readFile(e.dataTransfer.files[0]); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#layer').innerHTML && !$('.onb')) layer('');
    // Trappola del focus nelle finestre di dialogo
    if (e.key === 'Tab' && $('#layer').innerHTML) {
      const f = $$('#layer button:not([disabled]), #layer a[href], #layer input, #layer select, #layer textarea, #layer summary, #layer [tabindex="0"]').filter(x => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
    // Navigazione con le frecce tra le schede
    if (['ArrowLeft', 'ArrowRight'].includes(e.key) && e.target.getAttribute('role') === 'tab') {
      const tabs = $$('[role="tab"]'); const i = tabs.indexOf(e.target);
      tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].click();
    }
  });
  window.addEventListener('hashchange', () => { const r = routeOf(); if (r && r !== st.route) go(r); });

  async function fakeUpdate(btn) {
    btn.disabled = true; btn.innerHTML = `${ic('refresh')} Aggiornamento…`;
    $('#datasets').style.opacity = .5; await sleep(1400); $('#datasets').style.opacity = 1;
    btn.innerHTML = `${ic('check')} Dati aggiornati`; announce('Dati ufficiali aggiornati');
  }

  /* ------------------------------------------ centro di controllo (hub) */
  const hubBase = () => (st.adv.hub || (location.protocol.startsWith('http') ? location.origin : '')).replace(/\/$/, '');
  async function hubFetch(path, opts = {}) {
    const base = hubBase(); if (!base) throw new Error('no hub');
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 2500);
    try { const r = await fetch(base + path, { ...opts, signal: ctl.signal, headers: { 'Content-Type': 'application/json' } }); if (!r.ok) throw new Error(r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }
  let es = null;
  async function hubConnect() {
    try {
      const h = await hubFetch('/api/hello');
      st.hub.ok = h.app === 'farmascudo-hub';
    } catch { st.hub.ok = false; }
    if (!st.hub.ok) return;
    try {
      const remote = await hubFetch('/api/group');
      if (remote && remote.members && !G()) st.group = remote;
      else if (G()) hubPut();
    } catch { /* nessun gruppo sul centro */ }
    await hubDevices();
    es?.close();
    if ('EventSource' in window) {
      es = new EventSource(hubBase() + '/api/stream');
      es.addEventListener('event', ev => {
        const e = JSON.parse(ev.data);
        const dev = st.hub.devices.find(d => d.id === e.deviceId);
        if (!dev) hubDevices();
        let item;
        if (e.ad.text) item = process({ ...e.ad, device: e.deviceId }, { member: dev?.member, device: e.deviceId, real: true });
        else {
          // Contenuto non condiviso per privacy: il servizio invia solo l'esito dell'analisi
          const x = e.result || {};
          const r = { level: x.level || 'safe', score: x.score || 0, kind: x.kind || '', kindLabel: KIND[x.kind]?.one || '', verdict: x.verdict || '', pharma: true, host: '', drugs: [], piva: [], positives: [], inspection: null,
            signals: (x.reasons || []).map(l => ({ id: 'remote', label: l, detail: 'Rilevato dal servizio FarmaScudo sul dispositivo.', w: 0, source: { label: 'FarmaScudo', url: '#' } })) };
          item = { id: ++seq, ad: { ...e.ad, title: e.ad.title || KIND[r.kind]?.one || 'Contenuto' }, r, member: dev?.member, time: new Date(e.time), device: e.deviceId, real: true };
          st.feed.unshift(item); st.stats.scanned++; if (r.level === 'danger') { st.stats.blocked++; toast(item); } else if (r.level === 'warning') st.stats.warned++;
        }
        item.fresh = true;
        if (!$('#layer').innerHTML) refresh();
      });
      es.addEventListener('devices', () => hubDevices());
    }
    renderNav();
  }
  async function hubDevices() {
    try {
      const list = await hubFetch('/api/devices');
      st.hub.devices = list.map(d => ({ ...d, real: true, member: d.member && memberOf(d.member) ? d.member : (G()?.me) }));
      if (st.route === 'group' && !$('#layer').innerHTML) refresh(); else renderNav();
    } catch { /* offline */ }
  }
  function hubPut() { if (st.hub.ok && st.group) hubFetch('/api/group', { method: 'PUT', body: JSON.stringify(st.group) }).catch(() => {}); }
  function hubPair(code, memberId) { if (st.hub.ok) hubFetch('/api/pair', { method: 'POST', body: JSON.stringify({ code, member: memberId || G().me }) }).catch(() => {}); }

  /* -------------------------------------- configurazione in un clic */
  function onboarding() {
    layer(`<div class="onb" role="dialog" aria-modal="true" aria-labelledby="onb-t"><div class="box">
      <div class="shield-wrap" aria-hidden="true"><span class="ring"></span><span class="ring"></span><span class="ring"></span><div class="core" id="onb-ic">${ic('shield')}</div></div>
      <h1 id="onb-t" tabindex="-1">Proteggiti dai farmaci falsi</h1>
      <p>FarmaScudo controlla messaggi, video e inserzioni sui social e blocca chi vende farmaci in modo illegale. <b>Basta un clic.</b></p>
      <div class="row wrap" style="justify-content:center" role="group" aria-label="Accessibilità rapida">
        <button class="chip" data-ob="bigtext" aria-pressed="${st.settings.fs > 18}">${ic('text')} Testo più grande</button>
        <button class="chip" data-ob="speak" aria-pressed="${st.settings.speak}">${ic('volume')} Leggi ad alta voce</button>
        <button class="chip" data-ob="simple" aria-pressed="${st.settings.simple}">${ic('info')} Linguaggio semplice</button>
      </div>
      <button class="btn primary big xl" data-ob="personal">${ic('shieldCheck')} Proteggi questo dispositivo</button>
      <p class="small" style="margin-top:-6px">Impostazioni consigliate · nessun account · i dati restano sul dispositivo</p>
      <div class="ob-alt">
        <button class="ob-card" data-ob="family">${ic('users')}<b>Proteggi tutta la famiglia</b><span>Nonni, figli, ragazzi: regole adatte all'età e avvisi a chi amministra</span></button>
        <button class="ob-card" data-ob="org">${ic('building')}<b>Proteggi un'organizzazione</b><span>Personale e ospiti di aziende, scuole, RSA: gestione centralizzata</span></button>
      </div>
      <button class="btn ghost light-ghost" data-ob="advanced">${ic('sliders')} Configurazione personalizzata</button>
    </div></div>`);
  }

  async function onboardAction(k, btn) {
    if (k === 'bigtext') { st.settings.fs = st.settings.fs > 18 ? 17 : 21; applySettings(); btn.setAttribute('aria-pressed', st.settings.fs > 18); return; }
    if (k === 'speak') { st.settings.speak = !st.settings.speak; applySettings(); btn.setAttribute('aria-pressed', st.settings.speak); if (st.settings.speak) speak('Lettura ad alta voce attiva. Premi Proteggi questo dispositivo per iniziare.'); return; }
    if (k === 'simple') { st.settings.simple = !st.settings.simple; applySettings(); btn.setAttribute('aria-pressed', st.settings.simple); return; }
    if (k === 'advanced') {
      $('.onb .box').innerHTML = `<h1 id="onb-t" tabindex="-1">Configurazione personalizzata</h1>
        <form id="adv-onb" class="card adv-onb stack">
          <fieldset class="radios"><legend class="lbl">Chi vuoi proteggere?</legend>${Object.entries(MODES).map(([m, x], i) => `<label class="radio"><input type="radio" name="mode" value="${m}" ${i === 0 ? 'checked' : ''}> ${x.label} <span class="tiny">– ${x.desc}</span></label>`).join('')}</fieldset>
          <div><label class="lbl" for="ob-name">Il tuo nome (facoltativo)</label><input id="ob-name" type="text" autocomplete="given-name"></div>
          <fieldset class="radios"><legend class="lbl">La tua età</legend>${Object.entries(AGES).map(([a, x]) => `<label class="radio"><input type="radio" name="age" value="${a}" ${a === 'adult' ? 'checked' : ''}> ${x.label}</label>`).join('')}</fieldset>
          <div><label class="lbl" for="ob-policy">Livello di protezione</label><select id="ob-policy">${Object.entries(F.POLICIES).map(([p, x]) => `<option value="${p}">${x.label}</option>`).join('')}</select></div>
          <fieldset class="radios"><legend class="lbl">Cosa controllare</legend><div class="row wrap">${KIND_ORDER.map(kk => `<label class="radio inline"><input type="checkbox" class="cb" name="ch" value="${kk}" checked> ${KIND[kk].label}</label>`).join('')}</div></fieldset>
          <button class="btn primary big" type="submit">${ic('shieldCheck')} Attiva la protezione</button>
        </form>`;
      $('#onb-t').focus();
      $('#adv-onb').onsubmit = e => {
        e.preventDefault();
        const f = e.target;
        const mode = f.querySelector('[name=mode]:checked').value, age = f.querySelector('[name=age]:checked').value;
        KIND_ORDER.forEach(kk => { st.adv.channels[kk] = !!f.querySelector(`[name=ch][value=${kk}]:checked`); }); store.set('adv', st.adv);
        const name = $('#ob-name').value.trim();
        st.group = preset(mode, { name: name || undefined, age, custom: { policy: $('#ob-policy').value } });
        if (age === 'senior' || age === 'child') { st.settings.fs = Math.max(st.settings.fs, 20); st.settings.simple = true; applySettings(); }
        runSetup(mode);
      };
      return;
    }
    st.group = preset(k);
    runSetup(k);
  }

  async function runSetup(mode) {
    saveGroup();
    const meta = F.stats.meta;
    const n = id => nf(meta?.sources.find(s => s.id === id)?.records || 0);
    const os = OS[detectOS()];
    const steps = [
      [`Installazione del servizio di protezione su ${os.label}`, 'Si avvia da solo all\'accensione, sempre attivo in background'],
      ['Collegamento ai dati ufficiali', `${n('aifa-confezioni')} medicinali AIFA · ${n('farmacie')} farmacie e ${n('parafarmacie')} parafarmacie`],
      ['Controllo di messaggi, video e inserzioni', 'WhatsApp, Telegram, SMS, TikTok, Reels, post sponsorizzati'],
      ['Lettura di screenshot e video', 'Condividi un\'immagine con FarmaScudo per controllarla'],
      ['Annunci, siti web ed email', `${F.stats.blocklist} siti fraudolenti noti già bloccati`],
      mode === 'personal' ? ['Modalità autonoma', 'Nessun account: decide tutto il tuo dispositivo'] : ['Centro di controllo ' + (mode === 'org' ? 'dell\'organizzazione' : 'della famiglia'), 'Regole adatte all\'età di ogni persona e avvisi a chi amministra'],
    ];
    $('.onb .box').innerHTML = `<div class="shield-wrap" aria-hidden="true"><span class="ring"></span><span class="ring"></span><span class="ring"></span><div class="core" id="onb-ic">${ic('shield')}</div></div>
      <h1 id="onb-t" tabindex="-1">Sto preparando tutto</h1><p id="onb-p" role="status">Non devi fare niente: FarmaScudo si configura da solo.</p>
      <ol class="list">${steps.map(([t, s]) => `<li class="li"><span class="st" aria-hidden="true"></span><div>${t}<small>${s}</small></div></li>`).join('')}</ol>`;
    $('#onb-t').focus();
    for (const li of $$('.onb .li')) { li.classList.add('run'); await sleep(520); li.classList.replace('run', 'done'); li.querySelector('.st').innerHTML = ic('check'); }
    $('#onb-ic').innerHTML = ic('shieldCheck');
    $('#onb-t').textContent = 'Fatto! Sei protetto';
    $('#onb-p').textContent = mode === 'personal' ? 'Da adesso controlliamo noi messaggi, video e inserzioni al posto tuo.' : `Da adesso proteggiamo ${G().members.length} persone. Puoi aggiungere i loro dispositivi con un codice QR.`;
    $('.onb .box').insertAdjacentHTML('beforeend', `<button class="btn primary big xl" id="onb-go">${ic('check')} Inizia</button>`);
    $('#onb-go').focus();
    if (st.settings.speak) speak($('#onb-t').textContent + '. ' + $('#onb-p').textContent);
    $('#onb-go').onclick = () => { store.set('onboarded', true); layer(''); st.feed = []; st.notifs = []; seed(); render(); $('#main h1')?.focus(); };
  }

  /* ----------------------------------------- contenuti condivisi da altre app */
  async function sharedContent() {
    const q = new URLSearchParams(location.hash.split('?')[1] || '');
    if (!q.has('shared')) return;
    try {
      const c = await caches.open('fs-share');
      const file = await c.match('/__fs_shared_file');
      const meta = await (await c.match('/__fs_shared_meta'))?.json();
      await c.delete('/__fs_shared_file'); await c.delete('/__fs_shared_meta');
      if (file) { const blob = await file.blob(); return readFile(new File([blob], meta?.name || 'condiviso', { type: blob.type })); }
      if (meta && (meta.text || meta.url)) {
        st.scanTab = 'text'; go('scan', false);
        $('#ck-text').value = [meta.title, meta.text].filter(Boolean).join('\n'); $('#ck-url').value = meta.url || '';
        runCheck();
      }
    } catch { /* condivisione non disponibile */ }
  }

  /* ------------------------------------------------------------------ avvio */
  applySettings();
  applyCustom();
  const q = new URLSearchParams(location.search);
  if (q.has('mode') && MODES[q.get('mode')]) { st.group = preset(q.get('mode')); store.set('group', st.group); store.set('onboarded', true); }
  if (!st.group) st.group = preset('family');
  seed();
  render();
  setSim(st.sim && !q.has('nosim'));
  hubConnect();
  sharedContent();
  if (q.has('open')) openDetail(st.feed.find(f => f.ad.id === q.get('open'))?.id || st.feed[+q.get('open')]?.id);
  else if (q.has('block')) openBlock(st.feed.find(f => f.r.level === 'danger')?.id);
  else if (q.has('scan')) { st.scanTab = q.get('scan').startsWith('vid') ? 'video' : 'image'; go('scan', false); setTimeout(() => $(`[data-shot="${q.get('scan')}"],[data-vid="${q.get('scan')}"]`)?.click(), 300); }
  else if (!store.get('onboarded', false) && !q.has('nointro')) onboarding();
})();
