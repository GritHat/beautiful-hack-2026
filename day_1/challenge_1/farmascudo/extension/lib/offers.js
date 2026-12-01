/*
 * FarmaScudo – confronto prezzi tra venditori autorizzati.
 * Quando una persona apre un annuncio LECITO di un farmaco senza ricetta, mostriamo le offerte
 * dello stesso prodotto (e dell'equivalente generico) presso farmacie e parafarmacie presenti
 * nell'elenco ministeriale dei siti autorizzati, ordinate per costo totale (prezzo + spedizione).
 *
 * DEMO: catalogo, farmacie e prezzi sono fittizi. In produzione le offerte arrivano dai feed
 * prodotti delle farmacie autorizzate e ogni venditore viene verificato sull'elenco del Ministero.
 */
(function (root) {
  'use strict';

  const SELLERS = {
    'farmaciademocentrale.it': { name: 'Farmacia Demo Centrale', city: 'Torino', ship: 4.9, freeOver: 39 },
    'farmaciadelborgo-demo.it': { name: 'Farmacia del Borgo', city: 'Bologna', ship: 3.9, freeOver: 29 },
    'parafarmaciasole-demo.it': { name: 'Parafarmacia Sole', city: 'Bari', ship: 5.9, freeOver: 49 },
    'farmaciaonline-roma-demo.it': { name: 'Farmacia Roma Online', city: 'Roma', ship: 2.9, freeOver: 25 },
    'farmaciacomunale-demo.it': { name: 'Farmacia Comunale 3', city: 'Milano', ship: 0, freeOver: 0, pickup: true },
  };

  const P = (domain, price) => ({ domain, price });
  const CATALOG = [
    { id: 'tachipirina500', name: 'Tachipirina 500 mg – 20 compresse', active: 'Paracetamolo', units: 20, unit: 'compresse', re: /tachipirina\s*500/i,
      offers: [P('farmaciademocentrale.it', 4.9), P('farmaciadelborgo-demo.it', 4.4), P('parafarmaciasole-demo.it', 4.15), P('farmaciaonline-roma-demo.it', 4.6), P('farmaciacomunale-demo.it', 4.5)],
      generic: { name: 'Paracetamolo (equivalente) 500 mg – 20 compresse', offers: [P('farmaciadelborgo-demo.it', 2.6), P('farmaciaonline-roma-demo.it', 2.45), P('farmaciacomunale-demo.it', 2.3)] } },
    { id: 'momentact400', name: 'Moment Act 400 mg – 10 compresse', active: 'Ibuprofene', units: 10, unit: 'compresse', re: /moment\s*act/i,
      offers: [P('farmaciademocentrale.it', 7.5), P('farmaciadelborgo-demo.it', 6.9), P('parafarmaciasole-demo.it', 6.4), P('farmaciaonline-roma-demo.it', 6.75)],
      generic: { name: 'Ibuprofene (equivalente) 400 mg – 12 compresse', offers: [P('farmaciaonline-roma-demo.it', 3.9), P('farmaciacomunale-demo.it', 3.6), P('parafarmaciasole-demo.it', 3.75)] } },
    { id: 'voltarenemulgel', name: 'Voltaren Emulgel 1% gel – 60 g', active: 'Diclofenac', units: 60, unit: 'g', re: /voltaren\s*emulgel/i,
      offers: [P('parafarmaciasole-demo.it', 8.4), P('farmaciadelborgo-demo.it', 8.95), P('farmaciaonline-roma-demo.it', 8.2), P('farmaciacomunale-demo.it', 9.3)],
      generic: { name: 'Diclofenac (equivalente) 1% gel – 50 g', offers: [P('farmaciaonline-roma-demo.it', 5.2), P('farmaciacomunale-demo.it', 4.95)] } },
    { id: 'aspirina500', name: 'Aspirina 500 mg – 20 compresse', active: 'Acido acetilsalicilico', units: 20, unit: 'compresse', re: /aspirina\b(?!\s*c\b)/i,
      offers: [P('farmaciademocentrale.it', 5.9), P('farmaciadelborgo-demo.it', 5.4), P('farmaciaonline-roma-demo.it', 5.25), P('farmaciacomunale-demo.it', 5.6)],
      generic: { name: 'Acido acetilsalicilico (equivalente) 500 mg – 20 compresse', offers: [P('farmaciacomunale-demo.it', 3.1), P('parafarmaciasole-demo.it', 3.35)] } },
    { id: 'okitask', name: 'Oki Task 40 mg – 20 bustine', active: 'Ketoprofene sale di lisina', units: 20, unit: 'bustine', re: /oki\s*task/i,
      offers: [P('farmaciademocentrale.it', 11.9), P('farmaciadelborgo-demo.it', 10.8), P('parafarmaciasole-demo.it', 10.2), P('farmaciaonline-roma-demo.it', 10.55)] },
    { id: 'buscopan', name: 'Buscopan 10 mg – 30 compresse rivestite', active: 'Butilscopolamina', units: 30, unit: 'compresse', re: /buscopan/i,
      offers: [P('farmaciademocentrale.it', 9.8), P('farmaciadelborgo-demo.it', 9.1), P('farmaciaonline-roma-demo.it', 8.7), P('farmaciacomunale-demo.it', 8.9)] },
    { id: 'fluimucil600', name: 'Fluimucil Mucolitico 600 mg – 10 bustine', active: 'Acetilcisteina', units: 10, unit: 'bustine', re: /fluimucil/i,
      offers: [P('farmaciadelborgo-demo.it', 8.9), P('parafarmaciasole-demo.it', 8.3), P('farmaciaonline-roma-demo.it', 8.6)],
      generic: { name: 'Acetilcisteina (equivalente) 600 mg – 10 bustine', offers: [P('farmaciaonline-roma-demo.it', 5.4), P('farmaciacomunale-demo.it', 5.1)] } },
  ];

  const round = n => Math.round(n * 100) / 100;

  function priced(list, isAuthorized, opts) {
    return list.map(o => {
      const s = SELLERS[o.domain];
      const ship = s.pickup || opts.pickup ? 0 : (o.price >= s.freeOver ? 0 : s.ship);
      return { ...o, ...s, seller: s.name, ship, total: round(o.price + ship), verified: isAuthorized(o.domain) };
    }).filter(o => o.verified).sort((a, b) => a.total - b.total);
  }

  /**
   * @param {{title?:string,text?:string,url?:string,price?:number}} ad annuncio aperto dalla persona
   * @param {object} r risultato di FarmaScudo.analyze
   * @param {{pickup?: boolean}} opts pickup = ritiro in farmacia (nessuna spedizione)
   */
  function compare(ad, r, opts = {}) {
    const F = root.FarmaScudo;
    if (!F || !r || !r.pharma) return null;
    const text = [ad.title, ad.text].filter(Boolean).join('\n');
    const product = CATALOG.find(p => p.re.test(text));
    if (!product) return null;
    // Solo farmaci senza ricetta: per quelli con ricetta l'unica alternativa lecita è medico + farmacia.
    if (r.drugs.some(d => d.rx)) return null;
    const host = r.host || '';
    const offers = priced(product.offers, F.isAuthorizedSite, opts).map(o => ({ ...o, current: !!host && (host === o.domain || host.endsWith('.' + o.domain)) }));
    const generics = product.generic ? priced(product.generic.offers, F.isAuthorizedSite, opts) : [];
    const adPrice = ad.price != null ? ad.price : r.price;
    const cur = offers.find(o => o.current);
    const adTotal = cur ? cur.total : adPrice;
    const best = offers[0];
    const bestGeneric = generics[0];
    const cheapestAny = [best, bestGeneric].filter(Boolean).sort((a, b) => a.total - b.total)[0];
    return {
      product, adPrice, adTotal, offers, generics, best, bestGeneric,
      genericName: product.generic && product.generic.name,
      saving: adTotal != null && best ? Math.max(0, round(adTotal - best.total)) : null,
      savingGeneric: adTotal != null && cheapestAny ? Math.max(0, round(adTotal - cheapestAny.total)) : null,
      demo: true,
    };
  }

  const api = { compare, CATALOG, SELLERS };
  root.FarmaScudoPrices = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
