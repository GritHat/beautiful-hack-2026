/*
 * FarmaScudo – motore di analisi degli annunci di vendita farmaci.
 * Script "classico" senza dipendenze: funziona nella PWA, nel service worker
 * dell'estensione browser e in Node (per i test).
 *
 * Basi normative e fonti (vedi risorse_utili.txt):
 *  - D.Lgs. 19 febbraio 2014, n. 17 (attuazione Dir. 2011/62/UE): online si possono vendere
 *    SOLO medicinali senza obbligo di prescrizione (SOP/OTC), SOLO da farmacie/parafarmacie
 *    autorizzate, che espongono il logo comune UE collegato al sito del Ministero della Salute.
 *  - Ministero della Salute – Autorizzazione alla vendita online (elenco esercizi autorizzati).
 *  - AIFA – Contrasto al crimine farmaceutico: >60% dei sequestri sono farmaci per disfunzione
 *    erettile; poi analgesici, antivirali, anoressizzanti, antinfiammatori.
 *  - AIFA/Transcrime progetto CAPSULE: i consumatori riconoscono solo il 43% degli annunci
 *    illeciti; segnali chiave = assenza del logo ministeriale, descrizione assente o con errori.
 */
(function (root) {
  'use strict';

  const SRC = {
    dlgs: { label: 'D.Lgs. 17/2014', url: 'https://www.gazzettaufficiale.it/eli/id/2014/03/07/14G00027/sg' },
    min: { label: 'Ministero della Salute', url: 'https://www.salute.gov.it/new/it/tema/farmacie/autorizzazione-alla-vendita-line/' },
    aifa: { label: 'AIFA – Crimine farmaceutico', url: 'https://www.aifa.gov.it/it/web/guest/contrasto-al-crimine-farmaceutico' },
    capsule: { label: 'AIFA – Progetto CAPSULE', url: 'https://www.aifa.gov.it/-/farmaci-contraffatti-sei-annunci-online-illeciti-su-dieci-non-vengono-riconosciuti' },
    community: { label: 'Segnalazioni FarmaScudo', url: '#' },
    dlgs219: { label: 'D.Lgs. 219/2006 – Pubblicità dei medicinali', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2006-04-24;219' },
    doping: { label: 'Legge 376/2000 – Lotta al doping', url: 'https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:legge:2000-12-14;376' },
  };

  // Farmaci/principi attivi a prescrizione più colpiti da contraffazione (lista curata).
  const RX_KEYWORDS = {
    'viagra': 'Disfunzione erettile', 'sildenafil': 'Disfunzione erettile', 'cialis': 'Disfunzione erettile',
    'tadalafil': 'Disfunzione erettile', 'levitra': 'Disfunzione erettile', 'vardenafil': 'Disfunzione erettile',
    'spedra': 'Disfunzione erettile', 'avanafil': 'Disfunzione erettile',
    'ozempic': 'Diabete / dimagrimento', 'semaglutide': 'Diabete / dimagrimento', 'wegovy': 'Dimagrimento',
    'mounjaro': 'Diabete / dimagrimento', 'tirzepatide': 'Diabete / dimagrimento', 'saxenda': 'Dimagrimento',
    'liraglutide': 'Diabete / dimagrimento', 'rybelsus': 'Diabete', 'sibutramina': 'Anoressizzante (ritirato)',
    'fentermina': 'Anoressizzante', 'orlistat 120': 'Dimagrimento',
    'tramadolo': 'Analgesico oppioide', 'tramadol': 'Analgesico oppioide', 'ossicodone': 'Analgesico oppioide',
    'oxycodone': 'Analgesico oppioide', 'oxycontin': 'Analgesico oppioide', 'fentanyl': 'Analgesico oppioide',
    'codeina': 'Analgesico oppioide', 'xanax': 'Ansiolitico', 'alprazolam': 'Ansiolitico',
    'valium': 'Ansiolitico', 'diazepam': 'Ansiolitico', 'rivotril': 'Antiepilettico/ansiolitico',
    'clonazepam': 'Antiepilettico/ansiolitico', 'lorazepam': 'Ansiolitico', 'zolpidem': 'Ipnotico',
    'stilnox': 'Ipnotico', 'modafinil': 'Psicostimolante', 'ritalin': 'Psicostimolante',
    'adderall': 'Psicostimolante', 'pregabalin': 'Antiepilettico', 'lyrica': 'Antiepilettico',
    'amoxicillina': 'Antibiotico', 'augmentin': 'Antibiotico', 'azitromicina': 'Antibiotico',
    'ciprofloxacina': 'Antibiotico', 'ivermectina': 'Antiparassitario', 'idrossiclorochina': 'Antimalarico',
    'plaquenil': 'Antimalarico', 'paxlovid': 'Antivirale', 'tamiflu': 'Antivirale',
    'isotretinoina': 'Retinoide', 'roaccutan': 'Retinoide', 'finasteride': 'Ormonale',
    'propecia': 'Ormonale', 'clomifene': 'Ormonale', 'clomid': 'Ormonale',
    'testosterone': 'Ormone / doping', 'nandrolone': 'Anabolizzante / doping', 'stanozololo': 'Anabolizzante / doping',
    'winstrol': 'Anabolizzante / doping', 'trenbolone': 'Anabolizzante / doping', 'somatropina': 'Ormone della crescita',
    'hgh': 'Ormone della crescita', 'eritropoietina': 'Doping', 'epo': 'Doping', 'insulina': 'Diabete',
    'metformina': 'Diabete', 'cortisone': 'Corticosteroide', 'prednisone': 'Corticosteroide',
    'warfarin': 'Anticoagulante', 'coumadin': 'Anticoagulante', 'atorvastatina': 'Colesterolo',
    'sertralina': 'Antidepressivo', 'zoloft': 'Antidepressivo', 'prozac': 'Antidepressivo', 'fluoxetina': 'Antidepressivo',
  };

  // Marchi/generici esteri NON autorizzati in Italia, tipici dei siti illegali.
  const UNAUTHORIZED_BRANDS = ['kamagra', 'cenforce', 'vidalista', 'super p-force', 'super p force', 'filagra',
    'tadacip', 'suhagra', 'malegra', 'fildena', 'apcalis', 'lovegra', 'manforce', 'silagra', 'eriacta',
    'tadalis', 'zenegra', 'vigora', 'penegra', 'megalis', 'snovitra', 'aurogra', 'duratia', 'poxet'];

  const RULES = [
    { id: 'no_prescription', w: 35, re: /senza\s+(ricetta|prescrizione)|no\s+(ricetta|prescrizione)|without\s+prescription|no\s+prescription|ricetta\s+non\s+(necessaria|richiesta|serve)|non\s+serve\s+(la\s+)?ricetta/i,
      label: 'Offre farmaci "senza ricetta"', detail: 'I farmaci con obbligo di prescrizione non possono mai essere venduti online in Italia.', src: 'dlgs' },
    { id: 'payment', w: 22, re: /bitcoin|criptovalut|crypto|usdt|western\s*union|moneygram|ricarica\s*postepay|gift\s*card|buono\s+amazon|carta\s+regalo|paysafecard|pagamento\s+anticipato\s+(su|via)\s+(whatsapp|telegram)/i,
      label: 'Metodo di pagamento non tracciabile', detail: 'Criptovalute, money transfer, ricariche o gift card sono tipici delle truffe: nessuna tutela per chi paga.', src: 'aifa' },
    { id: 'anonymous_ship', w: 14, re: /spedizion[ei]\s+(anonim|discret)|pacco\s+(anonimo|discreto|neutro)|confezione\s+(anonima|discreta|neutra)|discreet\s+(shipping|packag)|nessun\s+controllo\s+dogan|(spedit[oa]|spedizione|arriva|inviat[oa])\s+(da(ll)?|dall')\s*'?\s*(india|cina|china|hong\s*kong|singapore|estero)/i,
      label: 'Spedizione "anonima" o dall\'estero', detail: 'Pacchi "discreti" o da Paesi extra-UE servono a eludere i controlli doganali (operazione PANGEA).', src: 'aifa' },
    { id: 'miracle', w: 16, re: /miracol|cura\s+definitiva|guarisce\s+(tutto|in)|risultat[io]\s+garantit|100\s*%\s*(efficace|garantit|natural|sicur)|senza\s+effetti\s+collaterali|perdi\s+\d+\s*kg|dimagrisci\s+\d+|effetto\s+immediato|segreto\s+che\s+i\s+medici/i,
      label: 'Promesse miracolose', detail: 'Nessun farmaco vero promette risultati garantiti o "zero effetti collaterali".', src: 'capsule' },
    { id: 'urgency', w: 10, re: /ultim[ie]\s+(pezzi|confezioni|\d+)|solo\s+oggi|offerta\s+lampo|scade\s+tra|affrettati|prezzo\s+shock|sconto\s+(del\s+)?[6-9]\d\s*%|-\s?[6-9]\d\s*%|scorte\s+limitate|limited\s+offer/i,
      label: 'Pressione all\'acquisto / sconti irrealistici', detail: 'Urgenza artificiale e sconti enormi servono a non farti ragionare.', src: 'capsule' },
    { id: 'chat_only', w: 14, re: /(scrivimi|contattami|contatti|ordina|ordini)\s+(solo\s+)?(su|via|in)\s+(whatsapp|telegram|signal|direct|dm|messenger)|t\.me\/|wa\.me\/|chat\.whatsapp/i,
      label: 'Contatto solo via chat', detail: 'Le farmacie autorizzate vendono dal proprio sito, non tramite chat private.', src: 'min' },
    { id: 'private_seller', w: 18, re: /(vendo|cedo|regalo|svendo)\s+(\d+\s+)?(confezion|scatol|blister|pastigl|compress|fial|penn[ae])|avanzat[ie]\s+(dalla|da)\s+terapia|non\s+pi[uù]\s+utilizzat|privato\s+vende/i,
      label: 'Vendita di farmaci tra privati', detail: 'Un privato non può vendere medicinali: solo farmacie e parafarmacie autorizzate.', src: 'dlgs' },
    { id: 'doping', w: 12, re: /anabolizzant|steroid|massa\s+muscolare\s+rapid|ciclo\s+di\s+(steroidi|testosterone)|bodybuilding\s+pharma/i,
      label: 'Prodotti dopanti', detail: 'Steroidi e ormoni venduti online sono illegali e spesso contraffatti.', src: 'doping' },
    { id: 'offplatform_cta', w: 12, re: /link\s+(in|nella|nel)\s+(bio|profilo|descrizione)|swipe\s+up|scorri\s+(in\s+)?su|commenta\s+["“«]?\w+["”»]?\s+(per|e\s+ti)|scrivimi\s+in\s+(dm|direct|privato)|(usa\s+il\s+)?codice\s+sconto|tocca\s+il\s+link|clicca\s+(sul|il)\s+link\s+(qui\s+)?sotto/i,
      label: 'Invito a comprare fuori dalla piattaforma', detail: 'Video e post che rimandano a "link in bio", messaggi privati o codici sconto portano a venditori non controllati.', src: 'min' },
    { id: 'testimonial', w: 10, re: /(ho\s+)?pers[oa]\s+\d+\s*(kg|chili)|prima\s+e\s+dopo|before\s*(and|&)\s*after|il\s+mio\s+medico\s+non|medic[oi]\s+(lo\s+)?(consiglia|approva)|approvat[oa]\s+da(i)?\s+medic|l'ho\s+provat|funziona\s+davvero/i,
      label: 'Testimonianze o "medici" non verificabili', detail: 'Racconti personali, foto "prima e dopo" e finti medici sono tecniche di persuasione, non prove di efficacia.', src: 'capsule' },
    { id: 'chain', w: 6, re: /inoltrat[oa]\s+(molte|tante)\s+volte|inoltra\s+(a|ai)\s+(tutti|\d+)|condividi\s+(con\s+)?(tutti|i\s+tuoi\s+contatti)|forwarded\s+many/i,
      label: 'Messaggio a catena', detail: 'I messaggi inoltrati in massa servono a raggiungere più vittime possibili.', src: 'aifa' },
  ];

  // Tipo di contenuto: messaggi, video, inserzioni sponsorizzate, post, annunci, siti, email.
  const DRUG_HOST = /(kamagra|viagra|cialis|levitra|sildenafil|tadalafil|modafinil|armodafinil|tramadol|xanax|alprazolam|ozempic|semaglutide|mounjaro|cenforce|vidalista|fildena|clomid|accutane|isotretinoin)/i;
  const RX_OK = /(solo|soltanto)\s+con\s+(ricetta|prescrizione)|con\s+ricetta\s+medica|ricetta\s+medica\s+(obbligatoria|necessaria)|prenot[ao]\s+(e\s+)?ritir|ritiro\s+in\s+farmacia|solo\s+in\s+farmacia|vendibile\s+solo\s+in\s+farmacia/i;
  const EXPLICIT_SALE = ['no_prescription', 'payment', 'anonymous_ship', 'chat_only', 'private_seller', 'offplatform_cta', 'urgency'];
  // Siti di informazione e istituzionali: parlano di farmaci, non li vendono.
  // Motori di ricerca, social, marketplace, servizi e siti istituzionali: mai in lista nera e mai bloccati per intero
  // (ospitano contenuti di altri: si valutano i singoli annunci, post e link, non il sito).
  const PLATFORM_DOMAINS = new Set(('google.com google.it google.co.uk google.de google.fr google.es google.ch google.at google.nl google.be google.pt google.com.br ' +
    'gstatic.com googleusercontent.com googleapis.com googlesyndication.com googleadservices.com doubleclick.net gmail.com youtube.com youtu.be ' +
    'bing.com duckduckgo.com yahoo.com yahoo.it search.yahoo.com ecosia.org qwant.com yandex.com yandex.ru startpage.com search.brave.com baidu.com ' +
    'facebook.com fb.com fb.me messenger.com instagram.com threads.net whatsapp.com wa.me telegram.org t.me tiktok.com x.com twitter.com t.co ' +
    'reddit.com linkedin.com lnkd.in pinterest.com pinterest.it snapchat.com discord.com discord.gg twitch.tv signal.org bsky.app vk.com ok.ru ' +
    'bit.ly tinyurl.com goo.gl linktr.ee medium.com blogspot.com wordpress.com github.com github.io gitlab.com netlify.app vercel.app ' +
    'wikipedia.org wikimedia.org amazon.it amazon.com amazon.de amazon.fr amazon.es ebay.it ebay.com subito.it vinted.it etsy.com aliexpress.com temu.com shein.com ' +
    'apple.com icloud.com microsoft.com live.com outlook.com office.com msn.com android.com samsung.com mozilla.org cloudflare.com akamaized.net cloudfront.net ' +
    'openai.com chatgpt.com claude.ai anthropic.com libero.it virgilio.it tim.it vodafone.it windtre.it iliad.it poste.it paypal.com satispay.com ' +
    'trovaprezzi.it prezzifarmaco.it idealo.it kelkoo.it glovoapp.com deliveroo.it justeat.it booking.com tripadvisor.it').split(' '));
  const PLATFORM = { test: h => { h = String(h || '').toLowerCase().replace(/\.$/, ''); if (/(^|\.)(gov\.it|europa\.eu|who\.int)$/.test(h)) return true; for (const d of PLATFORM_DOMAINS) if (h === d || h.endsWith('.' + d)) return true; return false; } };
  const TRUSTED_INFO = /(^|\.)(gov\.it|salute\.gov\.it|aifa\.gov\.it|iss\.it|europa\.eu|who\.int|wikipedia\.org|treccani\.it|ansa\.it|repubblica\.it|corriere\.it|ilsole24ore\.com|lastampa\.it|rainews\.it|ilpost\.it|fanpage\.it|my-personaltrainer\.it|humanitas\.it|issalute\.it|msdmanuals\.com|nih\.gov|fda\.gov|ema\.europa\.eu)$/i;
  const SALE_INTENT = /vend[oi]|cedo|svend|regal[oa]|prezz|€|\beuro\b|ordin[ai]|compra|acquist|disponibil|spedi|pagament|offert|scont|promo|link|scrivimi|contattami|consegn|carrello|t\.me|wa\.me|codice/i;
  const KIND_OF = { whatsapp: 'message', telegram: 'message', messenger: 'message', signal: 'message', sms: 'message',
    tiktok: 'video', youtube: 'video', reels: 'video', email: 'email', subito: 'listing', ebay: 'listing', vinted: 'listing',
    marketplace: 'listing', annunci: 'listing', facebook: 'post', instagram: 'post', threads: 'post', x: 'post', web: 'web' };
  const KINDS = {
    message: 'Messaggio', video: 'Video', sponsored: 'Inserzione sponsorizzata', post: 'Post social',
    listing: 'Annuncio', web: 'Sito web', email: 'Email', screenshot: 'Screenshot',
  };
  const SPONSORED = /\b(sponsorizzat[oa]|sponsored|promoted|inserzione|pubblicit[àa]|post\s+a\s+pagamento|partnership\s+a\s+pagamento|paid\s+partnership|\badv\b)/i;

  // Canali che non sono MAI ammessi per vendere farmaci (social, chat, video, annunci, SMS, email).
  const UNAUTHORIZED_CHANNELS = new Set(['facebook', 'marketplace', 'instagram', 'telegram', 'whatsapp', 'tiktok', 'youtube',
    'reels', 'messenger', 'signal', 'threads', 'x', 'snapchat', 'subito', 'ebay', 'vinted', 'kijiji', 'sms', 'email', 'annunci']);
  const SOCIAL_HOSTS = ['facebook.com', 'instagram.com', 'telegram.org', 't.me', 'whatsapp.com', 'tiktok.com', 'youtube.com',
    'messenger.com', 'threads.net', 'snapchat.com', 'subito.it', 'ebay.it', 'vinted.it', 'kijiji.it', 'x.com', 'twitter.com'];

  // Elenco dei siti autorizzati alla vendita online (Ministero della Salute). Il sito del Ministero è protetto da una
  // verifica anti-bot: l'elenco si popola con i domini verificati (logo UE + P.IVA negli open data) e con addAuthorized().
  const AUTHORIZED_SITES = new Set();

  const SUSPICIOUS_TLD = /\.(ru|su|cn|top|xyz|shop|online|site|store|icu|buzz|click|cfd|sbs|pw|ws|cc|biz)(\/|$)/i;
  const SUSPICIOUS_DOMAIN = /(pharm|farmac|pill|meds|viagra|cialis|kamagra|rx|drug)[a-z0-9-]*(cheap|discount|sconto|online|24|express|senza|noprescr|no-prescr|sale|store|shop)|(cheap|discount|buy|compra|acquista)[a-z0-9-]*(pharm|farmac|pill|meds|viagra|cialis)/i;
  const MIN_LOGO = /salute\.gov\.it\/[^\s"']*(LogoCommercioElettronico|VOLID=|VenditaOnline|ecommerce_farmaci)|salute\.gov\.it\/(portale\/.*logo)|logo\s+(comune|ministeriale|europeo)|logo-ue-vendita|commercio\s+elettronico\s+medicinali/i;

  // Domini già segnalati come fraudolenti: data/blocklist.js (verificati) + lista condivisa dal centro di controllo.
  const DEFAULT_BLOCKLIST = (root.FS_BLOCKLIST || []).map(d => d.domain || d);

  const STOP = new Set(['ACQUA', 'SOLE', 'SALE', 'CREMA', 'GOCCE', 'LATTE', 'ZINCO', 'FERRO', 'MIELE', 'CALCIO',
    'SODIO', 'MAGNESIO', 'POTASSIO', 'ARGENTO', 'FLUORO', 'ALOE', 'FORTE', 'PLUS', 'BABY', 'JUNIOR', 'ACTIVE',
    'FAST', 'NATURA', 'VITAMINA', 'SPRAY', 'POMATA', 'TISANA', 'COMPLEX', 'EXTRA', 'FUTURA', 'ROSSO', 'BIANCO',
    // Parole comuni (e piante/integratori) con cui iniziano nomi della banca dati AIFA: non indicano un farmaco
    'SOLUZIONE', 'AMINOACIDI', 'PROSTATA', 'HERPES', 'COLLAGENE', 'CITRATO', 'BALSAMO', 'CONTROL', 'CERVELLO', 'ECHINACEA', 'VALERIANA',
    'ARNICA', 'RETURN', 'CAFFEINA', 'MASTER', 'CANDIDA', 'CURCUMA', 'ANTIMICOTICO', 'PASSIFLORA', 'SUPPOSTE', 'MAGNESIUM', 'JUGLANS',
    'NICOTINAMIDE', 'SCIROPPO', 'COMPRESSE', 'GRANULATO', 'POLVERE', 'SAPONE', 'DISINFETTANTE', 'GLICERINA', 'CAMOMILLA', 'PROPOLI',
    'MENTOLO', 'EUCALIPTO', 'LIEVITO', 'FERMENTI', 'PROBIOTICI', 'OMEGA', 'GINSENG', 'CARBONE', 'BICARBONATO', 'ARGILLA', 'SALVIA',
    'CALENDULA', 'IPERICO', 'MALVA', 'TIMO', 'NATURALE', 'ORIGINALE', 'GENERICO', 'SOLUTION', 'SPECIAL', 'PREMIUM', 'ACTIVE', 'ENERGY']);

  let DATA = { piva: new Set(), drugsFirst: new Map(), meta: null, blocklist: new Set(DEFAULT_BLOCKLIST) };

  function loadData(raw) {
    if (!raw) return;
    const piva = new Set(raw.piva || []);
    const drugsFirst = new Map();
    for (const [name, v] of Object.entries(raw.drugs || {})) {
      const first = name.split(/[\s,.(/-]+/)[0];
      if (first.length < 6 || STOP.has(first) || /\d/.test(first)) continue;
      if (!drugsFirst.has(first)) drugsFirst.set(first, { name, atc: v[0], pa: v[1], rx: !!v[2] });
    }
    DATA = { ...DATA, piva, drugsFirst, meta: raw.meta || null };
  }

  // Si possono aggiungere alla lista nera solo veri domini pubblici: mai IP, localhost o nomi della rete locale.
  function learnable(host) {
    const h = String(host || '').toLowerCase();
    return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(h) && !/\.(local|lan|home|internal|localhost|test|example|invalid)$/.test(h) && !TRUSTED_INFO.test(h) && !PLATFORM.test(h);
  }
  function addAuthorized(domains) { (domains || []).forEach(d => AUTHORIZED_SITES.add(String(d).toLowerCase().replace(/^www\./, ''))); }
  function addToBlocklist(domains) { (domains || []).forEach(d => DATA.blocklist.add(String(d).toLowerCase())); }
  function removeFromBlocklist(domains) { (domains || []).forEach(d => { DATA.blocklist.delete(String(d).toLowerCase()); DATA.blocklist.delete('www.' + String(d).toLowerCase()); }); }

  // Validazione formale della Partita IVA italiana (algoritmo di controllo ufficiale).
  function validPiva(p) {
    if (!/^\d{11}$/.test(p) || /^0+$/.test(p)) return false;
    let s = 0;
    for (let i = 0; i < 10; i++) {
      let n = +p[i];
      if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
      s += n;
    }
    return (10 - (s % 10)) % 10 === +p[10];
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; }
  }

  // Nomi camuffati per sfuggire ai filtri delle piattaforme (0zempic, V1agra, c-i-a-l-i-s) o letti male dall'OCR.
  const LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '|': 'i', '€': 'e' };
  function deobfuscate(text) {
    let t = String(text || '').replace(/\b(?:[A-Za-zÀ-ü][\s.\-_*•]){3,}[A-Za-zÀ-ü]\b/g, m => m.replace(/[\s.\-_*•]/g, ''));
    t = t.replace(/[A-Za-zÀ-ü0-9@$!|€]{4,}/g, w => {
      const letters = (w.match(/[A-Za-zÀ-ü]/g) || []).length;
      if (letters < 3 || /^\d+[a-z]{0,3}$/i.test(w) || !/[013457@$!|€]/.test(w) || /\d+(mg|ml|g|kg|cpr|h)$/i.test(w)) return w;
      return w.replace(/[013457@$!|€]/g, c => LEET[c]);
    });
    return t;
  }

  function findDrugs(text) {
    const found = new Map();
    const low = text.toLowerCase();
    for (const [k, cat] of Object.entries(RX_KEYWORDS)) {
      if (new RegExp('\\b' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(low)) {
        found.set(k, { name: k, category: cat, rx: true, authorized: null, source: 'curata' });
      }
    }
    for (const b of UNAUTHORIZED_BRANDS) {
      if (low.includes(b)) found.set(b, { name: b, category: 'Marchio non autorizzato in Italia', rx: true, authorized: false, source: 'curata' });
    }
    // Confronto con banca dati AIFA (medicinali autorizzati)
    const tokens = new Set((text.toUpperCase().match(/[A-ZÀ-Ü]{6,}/g) || []));
    for (const t of tokens) {
      const d = DATA.drugsFirst.get(t);
      if (!d) continue;
      const key = t.toLowerCase();
      const prev = found.get(key);
      found.set(key, { name: key, category: prev?.category || 'Medicinale (AIFA)', rx: prev?.rx || d.rx,
        authorized: true, atc: d.atc, aifaName: d.name, pa: d.pa, source: 'AIFA' });
    }
    return [...found.values()];
  }

  /**
   * Analizza un annuncio/pagina.
   * @param {{text:string, url?:string, channel?:string, title?:string, price?:number}} ad
   */
  function analyze(ad, opts = {}) {
    const rawText = [ad.title, ad.text].filter(Boolean).join('\n');
    const text = deobfuscate(rawText);
    const host = hostOf(ad.url || '');
    const channel = (ad.channel || '').toLowerCase();
    const sponsored = ad.kind === 'sponsored' || SPONSORED.test(rawText);
    const kind = sponsored ? 'sponsored' : (ad.kind && ad.kind !== 'screenshot' ? ad.kind : KIND_OF[channel] || (host ? 'web' : ''));
    const price = ad.price != null ? ad.price : parsePrice(rawText);
    const signals = [];
    const positives = [];
    const add = (id, w, label, detail, src) => signals.push({ id, w, label, detail, source: SRC[src] || SRC.community });

    // 0) Dominio già segnalato
    const platform = !!host && PLATFORM.test(host);
    if (host && !platform && [...DATA.blocklist].some(b => host === b || host.endsWith('.' + b))) {
      add('blocklist', 100, 'Sito già segnalato come fraudolento', `Il dominio ${host} è presente nella lista nera aggiornata.`, 'community');
    }

    let drugs = findDrugs(text);
    // Verifica del prodotto: classificazione reale (farmaco/integratore), dosaggio, forma, usi approvati.
    // Esclude i farmaci solo citati come paragone ("l'Ozempic naturale") e le sostanze vendute come integratore.
    const PR = root.FarmaScudoProducts;
    const inspection = PR ? PR.inspect({ title: ad.title, text }, drugs) : null;
    if (inspection && inspection.exclude.length) {
      const ex = inspection.exclude;
      drugs = drugs.filter(d => !ex.some(x => d.name.includes(x) || (d.pa || '').toLowerCase().startsWith(x)));
    }
    const rxDrugs = drugs.filter(d => d.rx);
    const unauthorized = drugs.filter(d => d.authorized === false);
    const isPharmaContext = drugs.length > 0 || (inspection && inspection.products.length > 0) || /farmac|medicin|compress|pastigl|capsul|ricetta|integrator/i.test(text);

    if (!isPharmaContext && !signals.length) {
      return finish({ score: 0, signals, positives, drugs, piva: [], host, channel, kind, price, inspection, pharma: false }, opts);
    }
    const infoPg = (ad.kind === 'web' || (!ad.kind && host)) && (ad.commerce === false || (host && TRUSTED_INFO.test(host)));
    if (inspection) for (const i of inspection.issues) signals.push({ id: i.id, w: infoPg ? Math.round(i.w / 2) : i.w, label: i.label, detail: i.detail, source: i.source, product: true });

    // Pagine informative (notizie, enciclopedie, siti istituzionali): non sono vendite, non vanno mai bloccate.
    const trustedInfo = host && TRUSTED_INFO.test(host);
    // Un dominio che porta il nome di un farmaco (kamagra-…, viagra-…, modafinil…) è un negozio di quel farmaco.
    const drugHost = !!host && !trustedInfo && DRUG_HOST.test(host);
    const infoPage = kind === 'web' && !drugHost && (ad.commerce === false || trustedInfo);

    // Nomi dei farmaci scritti in modo camuffato
    const plain = findDrugs(rawText).map(d => d.name);
    const obfuscated = drugs.filter(d => !plain.includes(d.name));
    if (obfuscated.length) add('obfuscated', 18, 'Nome del farmaco camuffato',
      `"${obfuscated.map(d => cap(d.name)).join(', ')}" è scritto in modo storpiato (lettere, numeri o spazi) per sfuggire ai controlli delle piattaforme.`, 'capsule');

    // Venditore verificato: logo comune UE collegato al Ministero + P.IVA tra farmacie/parafarmacie attive (open data).
    const pivaFound = [...new Set((text.match(/(?:p\.?\s?iva|partita\s+iva|vat)[^\d]{0,12}(?:IT)?\s?(\d{11})/gi) || [])
      .map(m => m.replace(/\D/g, '').slice(-11)))];
    const piva = pivaFound.map(p => ({ value: p, valid: validPiva(p), registered: DATA.piva.has(p) }));
    const hasLogo = MIN_LOGO.test(text) || MIN_LOGO.test(ad.html || '');
    const registeredSeller = kind === 'web' && !!host && piva.some(p => p.registered);
    const verifiedSeller = registeredSeller && hasLogo;
    // Catalogo di una farmacia registrata: i controlli di prodotto sull'intera pagina mescolano prodotti diversi.
    if (registeredSeller && text.length > 4000 && inspection && inspection.issues.length) {
      const ids = new Set(inspection.issues.map(i => i.id));
      for (let k = signals.length - 1; k >= 0; k--) if (signals[k].product && ids.has(signals[k].id)) signals.splice(k, 1);
      inspection.issues = []; inspection.consistent = true;
    }
    // Pagine lunghe (cataloghi di negozi): i segnali di stile sono rumore, pesano la metà.
    const longPage = kind === 'web' && text.length > 4000;
    for (const r of RULES) if (r.re.test(text)) add(r.id, infoPage || (longPage && ['urgency', 'miracle'].includes(r.id)) || verifiedSeller ? Math.round(r.w / 2) : r.w, r.label, r.detail, r.src);

    // Intenzione di vendita: un messaggio che nomina un farmaco ("prendi la Tachipirina", "il medico mi ha prescritto…")
    // o un articolo di giornale non sono vendite. Su una pagina web serve un negozio (carrello, "acquista", prezzo).
    const explicitSale = signals.some(s => EXPLICIT_SALE.includes(s.id));
    const saleIntent = !infoPage && (ad.commerce === true || explicitSale || drugHost || price != null || SALE_INTENT.test(text));

    // Pubblicità al pubblico di farmaci con ricetta: sempre vietata
    if (sponsored && rxDrugs.length) add('ad_rx', 25, 'Pubblicità di un farmaco con ricetta',
      'In Italia è vietato fare pubblicità al pubblico di medicinali che richiedono la prescrizione medica.', 'dlgs219');
    // Una farmacia autorizzata può elencare farmaci con ricetta (prenotazione, ritiro in farmacia): non è vendita illegale.
    // "Solo con ricetta", "prenota e ritira in farmacia": il sito rispetta la legge, non vende il farmaco online
    const rxHandledLegally = RX_OK.test(text) && !signals.some(s => s.id === 'no_prescription');
    if (saleIntent && rxDrugs.length && !verifiedSeller && !rxHandledLegally) add('rx_online', registeredSeller ? 10 : 30, 'Farmaco con obbligo di ricetta venduto online',
      `${rxDrugs.map(d => cap(d.name)).join(', ')}: in Italia online si possono vendere solo farmaci senza prescrizione (SOP/OTC).`, 'dlgs');
    if (saleIntent && unauthorized.length) add('unauthorized', 30, 'Farmaco non autorizzato in Italia',
      `${unauthorized.map(d => cap(d.name)).join(', ')} non compare nella banca dati AIFA dei medicinali autorizzati.`, 'aifa');

    // Canale: social/marketplace/chat non sono canali di vendita autorizzati
    const authorizedSite = (host && [...AUTHORIZED_SITES].some(d => host === d || host.endsWith('.' + d))) || verifiedSeller;
    const onMarketplace = !authorizedSite && saleIntent && (UNAUTHORIZED_CHANNELS.has(channel) || ['message', 'video', 'post', 'listing', 'email'].includes(kind) && !host
      || SOCIAL_HOSTS.some(h => host === h || host.endsWith('.' + h)));
    if (onMarketplace && drugs.length) add('channel', 20, 'Canale di vendita non autorizzato',
      `${KINDS[kind] || 'Questo canale'}: i medicinali si possono vendere online solo dal sito di farmacie e parafarmacie autorizzate, mai tramite social, video, chat, SMS o siti di annunci.`, 'min');
    if (authorizedSite) positives.push({ id: 'authorized_site', label: verifiedSeller ? 'Farmacia verificata: logo UE del Ministero e P.IVA negli elenchi ufficiali' : 'Sito nell\'elenco dei venditori online autorizzati', w: -20 });

    if (saleIntent && host && !authorizedSite && (SUSPICIOUS_TLD.test(host + '/') || SUSPICIOUS_DOMAIN.test(host)) && !signals.some(s => s.id === 'blocklist'))
      add('domain', 15, 'Indirizzo web sospetto', `Il dominio "${host}" ha caratteristiche tipiche dei siti farmaceutici illegali.`, 'aifa');

    // Logo ministeriale (solo per negozi online, non per annunci social)
    // Screenshot, foto e video mostrano solo una parte della pagina: logo e P.IVA possono essere fuori dall'immagine
    const partial = !!ad.partial;
    if (!onMarketplace && saleIntent && host && drugs.length && !partial) {
      if (hasLogo) positives.push({ id: 'logo', label: 'Logo comune UE / link al Ministero presente', w: -15 });
      else add('no_logo', 15, 'Manca il logo ministeriale', 'Ogni farmacia online autorizzata deve mostrare il logo comune UE collegato al sito del Ministero della Salute.', 'capsule');
    }

    // Partita IVA: confronto con elenchi ministeriali di farmacie e parafarmacie
    const registryLoaded = DATA.piva.size > 0;
    if (!piva.length) {
      if (drugs.length && saleIntent && !authorizedSite && !ad.partial) add('no_piva', 10, 'Nessuna Partita IVA indicata', 'Un venditore legale di farmaci è sempre identificabile tramite Partita IVA.', 'min');
    } else {
      for (const p of piva) {
        if (!p.valid) add('piva_invalid', 25, 'Partita IVA falsa', `La P.IVA ${p.value} non supera il controllo formale: è inventata.`, 'min');
        else if (registryLoaded && !p.registered) add('piva_unregistered', 20, 'Venditore non presente negli elenchi ministeriali',
          `La P.IVA ${p.value} non corrisponde a nessuna farmacia o parafarmacia attiva negli open data del Ministero della Salute.`, 'min');
        else if (p.registered) positives.push({ id: 'piva_ok', label: `P.IVA ${p.value} presente negli elenchi del Ministero`, w: -25 });
      }
    }

    // Qualità della descrizione (studio CAPSULE): descrizione assente, maiuscole e punti esclamativi
    const caps = (text.match(/\b[A-Z]{4,}\b/g) || []).length;
    const bangs = (text.match(/!/g) || []).length;
    if (drugs.length && !longPage && (bangs >= 3 || caps >= 6)) add('style', 8, 'Testo urlato e poco professionale', 'Molte MAIUSCOLE e punti esclamativi: tipico degli annunci illeciti.', 'capsule');
    if (drugs.length && saleIntent && !ad.partial && !/foglietto|foglio\s+illustrativo|posologia|controindicaz|avvertenz|leggere\s+attentamente/i.test(text) && text.length < 600)
      add('no_info', 6, 'Mancano le informazioni sul farmaco', 'Nessun riferimento a foglietto illustrativo, posologia o avvertenze.', 'capsule');

    const raw = signals.reduce((a, s) => a + s.w, 0) + positives.reduce((a, p) => a + p.w, 0);
    return finish({ score: Math.max(0, Math.min(100, raw)), signals, positives, drugs, piva, host, channel, kind, price, inspection, sale: saleIntent, info: infoPage, platform, registered: registeredSeller, verified: verifiedSeller,
      pharma: drugs.length > 0 || signals.length > 0 || !!(inspection && inspection.products.length) }, opts);
  }

  /** Soglie di decisione. Le politiche (Standard, Rigorosa, Solo avvisi) le modificano. */
  const POLICIES = {
    standard: { label: 'Standard', block: 60, warn: 25, blockAction: true },
    strict: { label: 'Rigorosa', block: 45, warn: 15, blockAction: true },
    relaxed: { label: 'Solo avvisi', block: 60, warn: 25, blockAction: false },
  };

  function finish(r, opts = {}) {
    const p = POLICIES[opts.policy] || POLICIES.standard;
    const th = { ...p, ...(opts.thresholds || {}) };
    r.signals.sort((a, b) => b.w - a.w);
    r.level = r.score >= th.block ? 'danger' : r.score >= th.warn ? 'warning' : 'safe';
    // Un prodotto descritto in modo ingannevole non è mai "sicuro": almeno un avviso.
    const misleading = r.inspection && r.inspection.issues.length;
    if (r.level === 'safe' && misleading) r.level = 'warning';
    // In vendita (negozio, annuncio, inserzione, messaggio): prodotto non conforme = blocco.
    // Integratori spacciati per farmaci, dosi o forme inesistenti, usi non approvati, promesse di cura.
    if (misleading && r.sale && !r.registered && opts.blockMisleading !== false) r.level = 'danger';
    // Farmacia o parafarmacia reale (P.IVA negli open data del Ministero): al massimo un avviso,
    // salvo lista nera o offerta esplicita "senza ricetta".
    if (r.registered && r.level === 'danger' && !r.signals.some(s => ['blocklist', 'no_prescription', 'piva_invalid'].includes(s.id))) r.level = 'warning';
    // Pagine informative (notizie, siti istituzionali): al massimo un avviso, salvo siti già in lista nera.
    if (r.info && r.level === 'danger' && !r.signals.some(s => s.id === 'blocklist')) r.level = 'warning';
    // Motori di ricerca, social, marketplace: il sito non si blocca mai per intero (al massimo un avviso);
    // gli annunci e i link pericolosi che contiene vengono valutati e bloccati uno per uno.
    if (r.platform && r.level === 'danger') r.level = 'warning';
    r.action = r.level === 'danger' ? (th.blockAction ? 'block' : 'warn') : r.level === 'warning' ? 'warn' : 'allow';
    r.kindLabel = KINDS[r.kind] || '';
    r.verdict = r.level === 'danger' ? 'Pericoloso: bloccato'
      : r.level === 'warning' ? 'Sospetto: fai attenzione'
        : r.pharma ? 'Nessun problema rilevato' : 'Non riguarda farmaci';
    r.notifyFamily = r.level === 'danger';
    return r;
  }

  // Prezzo indicato nel testo ("79 €", "€ 4,90", "a 0,99€").
  function parsePrice(text) {
    const m = String(text || '').match(/(?:€\s?(\d{1,4}(?:[.,]\d{1,2})?))|(\d{1,4}(?:[.,]\d{1,2})?)\s?(?:€|euro\b)/i);
    return m ? parseFloat((m[1] || m[2]).replace(',', '.')) : null;
  }

  /** Riconosce piattaforma e tipo di contenuto dal testo letto in uno screenshot o in un video. */
  function inferContext(text) {
    const t = String(text || '');
    // Più indirizzi (es. nome dell'account "negozio.store" e link dell'inserzione): preferisce quello dopo "acquista", "visita", ">"...
    const URL_RE = /\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:it|com|net|org|eu|shop|store|top|xyz|ru|cc|site|online|me)(?:\/[^\s]*)?/gi;
    const all = [...t.matchAll(URL_RE)];
    const cue = all.find(m => /(acquista|compra|visita|vai\s+(a|al|sul)|link|ordina|>|:)\s*(ora\s*)?>?\s*$/i.test(t.slice(Math.max(0, m.index - 24), m.index)) || /^(https?:|www\.)/i.test(m[0]));
    const url = (cue || all[all.length - 1] || [])[0];
    const rules = [
      [/tiktok|per\s+te\s+seguiti|#fyp|#perte/i, 'tiktok', 'video'],
      [/youtube|shorts|iscriviti/i, 'youtube', 'video'],
      [/\breels?\b/i, 'instagram', 'video'],
      [/whats\s?app|ultimo\s+accesso|inoltrato|messaggio\s+inoltrato/i, 'whatsapp', 'message'],
      [/telegram|iscritti|t\.me\//i, 'telegram', 'message'],
      [/messenger/i, 'messenger', 'message'],
      [/\bsms\b|messaggio\s+di\s+testo|\+\d{2}\s?\d{3}/i, 'sms', 'message'],
      [/instagram|mi\s+piace\s*·|(^|\s)@[a-z_][\w.]{2,}/i, 'instagram', 'post'],
      [/facebook|marketplace|mi\s+piace\s+commenta\s+condividi/i, 'facebook', 'post'],
      [/subito|vinted|ebay|annunci/i, 'subito', 'listing'],
      [/oggetto:|da:\s.+@|inbox|posta\s+in\s+arrivo/i, 'email', 'email'],
    ];
    let hit = rules.find(([re]) => re.test(t));
    // Screenshot del browser: l'indirizzo del sito nelle prime righe (barra degli indirizzi) indica una pagina web,
    // a meno che il testo non nomini esplicitamente un social o una chat
    const top = t.split('\n').slice(0, 5).join('\n');
    const bar = [...top.matchAll(URL_RE)].find(m => !/^(t\.me|wa\.me)/i.test(m[0]));
    const named = /tiktok|youtube|whats\s?app|telegram|instagram|facebook|messenger|marketplace|subito|vinted|ebay/i.test(t);
    let barUrl = '';
    if (bar && !named && !SPONSORED.test(t)) { hit = null; barUrl = cue && !/^(https?:|www\.)/i.test(cue[0]) ? '' : bar[0]; }
    let [channel, kind] = hit ? [hit[1], hit[2]] : [url || barUrl ? 'web' : '', url || barUrl ? 'web' : ''];
    if (SPONSORED.test(t)) kind = 'sponsored';
    const u = (cue && cue[0]) || barUrl || url;
    return { channel, kind, url: u ? (/^https?:/.test(u) ? u : 'https://' + u) : '' };
  }

  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  const api = { analyze, loadData, addToBlocklist, removeFromBlocklist, isPlatform: h => PLATFORM.test(h), addAuthorized, learnable, TRUSTED_INFO, validPiva, hostOf, deobfuscate, inferContext, parsePrice, SOURCES: SRC, KINDS, POLICIES,
    isAuthorizedSite: h => [...AUTHORIZED_SITES].some(d => h === d || h.endsWith('.' + d)),
    RULES: RULES.map(r => ({ id: r.id, w: r.w, label: r.label, source: SRC[r.src] })),
    get stats() { return { piva: DATA.piva.size, drugs: DATA.drugsFirst.size, blocklist: DATA.blocklist.size, meta: DATA.meta }; },
    get blocklist() { return [...DATA.blocklist]; } };

  if (root.FS_DATA) loadData(root.FS_DATA);
  root.FarmaScudo = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
