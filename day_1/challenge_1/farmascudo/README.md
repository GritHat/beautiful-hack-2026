# FarmaScudo 1.0 – demo

FarmaScudo protegge **persone di tutte le età** dalla vendita online di **farmaci contraffatti o illegali**.

- **Cosa controlla:** messaggi (WhatsApp, Telegram, Messenger, SMS), **video** (TikTok, Reels, Shorts), **inserzioni sponsorizzate**, post, annunci, siti ed email.
- **Screenshot e video:** si possono controllare anche screenshot, foto e video, leggendo il testo al loro interno (OCR) direttamente sul dispositivo.
- **Verifica del prodotto:** dice se un prodotto è davvero un farmaco o un integratore e se l'annuncio lo descrive correttamente. Spiega per cosa è approvato, cosa è dimostrato e quali effetti collaterali ha.
- **Quando blocca un contenuto:** spiega i rischi dei farmaci falsi.
- **Quando il prodotto è lecito:** propone le alternative più economiche presso farmacie autorizzate.
- **Installazione:** si attiva con **un clic**.
- **Due modi di funzionare:**
  - come **servizio di sistema autonomo** su ogni dispositivo;
  - con un **centro di controllo** per famiglie e organizzazioni, gestito da un amministratore.

> Questa è una **demo**. Le parti reali e quelle simulate sono indicate nella tabella qui sotto.

## Avvio rapido

```bash
npm start                 # build + app + centro di controllo su http://localhost:8080
npm run agent:demo        # (altro terminale) servizio di sistema collegato al centro, con contenuti simulati
npm test                  # 25 test del motore
```

- **App**: http://localhost:8080/app/. Si installa come app su Windows, macOS, Linux, Android e iOS.
- **Pagine di prova**: http://localhost:8080/demo/
  - feed social con messaggi, video e inserzioni;
  - negozio di integratori;
  - mercatino di annunci;
  - sito illegale;
  - farmacia autorizzata.
- **Estensione browser**: Chrome/Edge → `chrome://extensions` → «Modalità sviluppatore» → «Carica estensione non pacchettizzata» → cartella `extension/`.
- **Servizio di sistema** (avvio automatico):
  - Linux/macOS: `sh agent/install/install.sh [--hub URL --code 123456 --name "PC di Anna"]`
  - Windows: `agent\install\install-windows.ps1 [-Hub URL -Code 123456 -Name "PC di Anna"]`
- **Dispositivi della rete di casa o dell'ufficio**: `npm run start:lan` espone il centro di controllo sulla rete locale.

Parametri utili per la presentazione:

| Parametro | Effetto |
|---|---|
| `?nointro` | salta la configurazione |
| `?mode=personal\|family\|org` | sceglie lo scenario |
| `?nosim` | ferma i contenuti simulati |
| `?open=web-tachipirina` | apre il dettaglio di un esempio (con confronto prezzi) |
| `?block=1` | mostra la schermata di blocco |
| `?scan=shot-ig` | controlla subito uno screenshot di esempio |
| `?scan=vid-tiktok` | controlla subito un video di esempio |

## Cosa mostra la demo

| Funzione | Dove | Stato |
|---|---|---|
| Configurazione in un clic («Proteggi questo dispositivo»), con percorsi per famiglia, organizzazione e configurazione personalizzata | prima apertura dell'app | **reale** (installazione dei componenti di sistema simulata) |
| Scansione centrale per tipo di contenuto: messaggi, video, inserzioni, annunci, post, siti, email | «Scudo», «Attività» | motore **reale**, flusso di contenuti simulato |
| Controllo di **screenshot e foto** (OCR sul dispositivo con Tesseract.js, italiano e inglese) | «Controlla», incolla/trascina, «Condividi → FarmaScudo» su Android | **reale** (la prima volta scarica il modello di lettura) |
| Controllo di **video**: fino a 8 fotogrammi letti con OCR, più la didascalia | «Controlla» → Video | **reale** |
| Riconoscimento di piattaforma e tipo di contenuto dal testo letto (Sponsorizzato, TikTok, WhatsApp…) | motore | **reale** |
| Nomi dei farmaci camuffati (`0zempic`, `V1agra`, `O Z E M P I C`, `X@nax`) | motore | **reale** |
| **Verifica del prodotto**: farmaco con ricetta, farmaco da banco o integratore; incoerenze tra annuncio e realtà | scheda «Prodotto» (foto, screenshot, nome), dettaglio di ogni annuncio, estensione, servizio di sistema | **reale** |
| Scheda prodotto: approvato per, effetti dimostrati (indicazioni UE), come agisce, effetti collaterali, avvertenze | come sopra | **reale** (schede curate per i prodotti più a rischio + banca dati AIFA per tutti gli altri) |
| Sensibilizzazione al blocco: rischi specifici per categoria, dato chiave, come comprare in sicurezza, domanda di verifica | schermata di blocco, dettaglio, estensione, notifiche | **reale** |
| Sezione «Impara»: dati, campanelli d'allarme, quiz, rischi per farmaco | «Impara» | **reale** |
| **Confronto prezzi** fra farmacie autorizzate, con equivalente generico e ritiro in farmacia | dettaglio di un annuncio lecito, scheda «Prodotto», estensione | logica **reale**, farmacie e prezzi dimostrativi |
| Confronto con la banca dati AIFA (10.535 medicinali) e con gli elenchi del Ministero (20.679 farmacie e 7.105 parafarmacie) | ovunque | **reale** |
| Regole per età (bambini, ragazzi, adulti, over 65), protezione standard/rigorosa/solo avvisi, chi può sbloccare | «Famiglia/Persone» → Regole | **reale** |
| Centro di controllo: gruppo, collegamento con codice, dispositivi, eventi in tempo reale | `scripts/serve.mjs` + app | **reale** |
| Servizio di sistema (demone): API locale, cartella Screenshot, notifiche di sistema, regole dal centro | `agent/` | **reale**; la lettura delle notifiche di chat su Android/iOS è simulata con `--demo` |
| Estensione: oscura messaggi, video e inserzioni; banner con prodotto e prezzi; menu «Controlla con FarmaScudo» | `extension/` | **reale** |
| Notifiche push e SMS ai familiari, filtro DNS, filtro SMS di iOS | «Famiglia», «Dispositivi» | simulati |
| Accessibilità: testo fino a 150%, contrasto elevato, tema scuro, animazioni ridotte, linguaggio semplice, lettura ad alta voce | «Impostazioni» e prima schermata | **reale** |
| Configurazione avanzata: soglie, siti consentiti/bloccati, canali, centro di controllo, esportazione e importazione | «Impostazioni» | **reale** |

## Architettura

```
                  ┌───────────────────────────── core/ (stesso codice ovunque) ─────────────────────────────┐
                  │ engine.js  products.js  education.js  offers.js  report.js  + data/ (AIFA, Ministero)   │
                  └──────────────┬──────────────────────┬──────────────────────┬────────────────────────────┘
                                 │                      │                      │
     app/ (PWA, OCR, console)    │   extension/ (browser)  │   agent/ (servizio di sistema)
            ▲   ▲                │        │ /report       │        │ API locale 127.0.0.1:7878
            │   └── SSE eventi ──┴────────┼───────────────┴────────┤ cartella Screenshot, notifiche
            │                             ▼                        │
            └──── scripts/serve.mjs: centro di controllo (/api: gruppo, regole, codici, dispositivi, eventi)
```

- **Modalità autonoma** (`Solo per me`): ogni dispositivo decide da solo. Non servono account, nulla lascia il dispositivo.
- **Modalità gestita** (`Famiglia`, `Organizzazione`):
  - il dispositivo si collega con un codice di 6 cifre (QR) e riceve le regole della persona a cui è associato;
  - invia al centro di controllo **solo l'esito**: il testo viene inviato solo se la persona lo condivide, o se è un minore;
  - per le organizzazioni la distribuzione di massa avviene con gli stessi script, tramite MDM o criteri di gruppo.

## Come funziona il motore

1. **Lettura**: testo; testo dentro immagini e video (OCR); nomi camuffati.
2. **Contesto**: tipo di contenuto (messaggio, video, inserzione…), piattaforma, link del venditore, intenzione di vendita. Un messaggio che nomina solo un farmaco non è un annuncio.
3. **Confronto ufficiale**:
   - il farmaco è autorizzato (AIFA)?
   - richiede ricetta?
   - la P.IVA appartiene a una farmacia o parafarmacia attiva?
   - il sito è nell'elenco dei venditori autorizzati?
4. **Verifica del prodotto** (`core/products.js`):
   - classificazione dichiarata e classificazione reale;
   - integratore che contiene un farmaco;
   - dose oltre i limiti degli integratori (melatonina > 1 mg, monacoline ≥ 3 mg);
   - promesse di cura vietate agli integratori;
   - paragoni con farmaci («l'Ozempic naturale»);
   - dosaggi e forme che non esistono (Ozempic in compresse, sildenafil 200 mg);
   - usi non approvati (Ozempic per dimagrire, ivermectina contro COVID-19);
   - farmaci con ricetta presentati come «da banco».
5. **Regole tratte dalle fonti**:
   - D.Lgs. 17/2014;
   - D.Lgs. 219/2006 (divieto di pubblicità dei farmaci con ricetta);
   - Ministero della Salute;
   - AIFA e progetto CAPSULE;
   - Reg. UE 1169/2011, 1924/2006, 432/2012 e 2022/860;
   - D.Lgs. 169/2004.
6. **Decisione** secondo la politica della persona:
   - standard: blocco da 60, avviso da 25;
   - rigorosa: blocco da 45, avviso da 15;
   - solo avvisi: avvisa ma non blocca.

   Un prodotto descritto in modo ingannevole riceve sempre almeno un avviso.

## Accessibilità (WCAG 2.2 AA)

- **Contrasto:** tutti i colori del testo superano 4,5:1, nel tema chiaro e in quello scuro (verificato).
- **Riflusso:** nessuno scorrimento orizzontale a 320 px.
- **Testo:** ingrandibile fino al 150%.
- **Navigazione:** «Vai al contenuto», punti di riferimento (landmark), titoli in ordine, focus visibile.
- **Finestre di dialogo:** focus intrappolato e poi ripristinato, chiusura con Esc.
- **Controlli ARIA:** schede con frecce, interruttori `role="switch"`, regioni live per gli esiti e i blocchi.
- **Aggiornamenti in tempo reale:** non spostano il focus. La simulazione si può mettere in pausa (2.2.2) e gli avvisi a comparsa si fermano al passaggio del mouse.
- **Indicazioni non affidate al solo colore:** icona e testo su ogni stato.
- **Pulsanti:** almeno 44 px.
- **Per chi non è esperto:** linguaggio semplice, lettura ad alta voce, regole predefinite in base all'età.

## Privacy

- Testi, screenshot e video vengono analizzati **sul dispositivo**.
- Si scaricano solo open data pubblici.
- Nella modalità gestita gli amministratori vedono il tipo di contenuto bloccato. Il testo è visibile solo se la persona lo condivide, o se è un minore.

## Struttura

```
core/engine.js        motore di analisi (rischio, contesto, nomi camuffati, politiche)
core/products.js      verifica del prodotto: classificazione, coerenza con l'annuncio, schede informative
core/education.js     sensibilizzazione: rischi per categoria, consigli, quiz
core/offers.js        confronto prezzi tra farmacie autorizzate (dati dimostrativi)
core/report.js        esito compatto per estensione e pagine di prova
core/samples.js       contenuti di esempio (fittizi)
data/                 open data scaricati (Ministero della Salute, AIFA)
app/                  PWA: scansione, prodotto, attività, famiglia/organizzazione, impara, impostazioni
app/shots.js          screenshot, foto di prodotti e fotogrammi video di esempio (disegnati su canvas)
agent/                servizio di sistema + script di installazione (systemd, launchd, Windows)
extension/            estensione browser MV3
scripts/serve.mjs     server della demo e centro di controllo (/api)
demo/                 pagine web fittizie
tests/                test del motore
```

## Dalla demo al prodotto

| Piattaforma | Contenitore | Protezione di sistema |
|---|---|---|
| Windows / macOS / Linux | `agent/` come servizio + estensione browser preinstallata tramite policy | resolver DNS locale, cartella Screenshot, notifiche delle app di chat desktop |
| Android | Capacitor + modulo nativo | `VpnService` (filtro DNS sul dispositivo), `NotificationListenerService` per WhatsApp, Telegram e SMS, «Condividi» per screenshot e video |
| iOS | Capacitor + estensioni | Safari Content Blocker, `ILMessageFilterExtension` per gli SMS, Share Extension per screenshot e video |

Restano da fare:
- **Elenco ufficiale dei siti autorizzati alla vendita online:** il sito del Ministero è protetto da una verifica anti-bot, quindi l'accesso va concordato.
- **Prezzi delle farmacie:** servono i feed reali delle farmacie autorizzate.
- **Schede prodotto complete:** per tutti i medicinali vanno integrati i riassunti delle caratteristiche (RCP) e i fogli illustrativi AIFA.
- **Avvisi ai familiari:** servono notifiche push e SMS.
- **Aspetti legali:** gestione GDPR e revisione legale.

## Fonti

- AIFA – Contrasto al crimine farmaceutico: https://www.aifa.gov.it/it/web/guest/contrasto-al-crimine-farmaceutico
- AIFA – Banca dati dei farmaci: https://medicinali.aifa.gov.it/
- Ministero della Salute – Autorizzazione alla vendita online: https://www.salute.gov.it/new/it/tema/farmacie/autorizzazione-alla-vendita-line/
- D.Lgs. 19 febbraio 2014, n. 17: https://www.gazzettaufficiale.it/eli/id/2014/03/07/14G00027/sg
- D.Lgs. 24 aprile 2006, n. 219: https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2006-04-24;219
- D.Lgs. 21 maggio 2004, n. 169 (integratori): https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2004-05-21;169
- Reg. (UE) 1169/2011, Reg. (CE) 1924/2006, Reg. (UE) 432/2012, Reg. (UE) 2022/860: https://eur-lex.europa.eu
- AIFA – Sei annunci online illeciti su dieci non vengono riconosciuti: https://www.aifa.gov.it/-/farmaci-contraffatti-sei-annunci-online-illeciti-su-dieci-non-vengono-riconosciuti
- OMS – Allerte su prodotti medici falsificati: https://www.who.int/teams/regulation-prequalification/incidents-and-SF/full-list-of-who-medical-product-alerts
- Open data: dati.salute.gov.it (dataset «farmacie» e «parafarmacie»), AIFA `confezioni.csv`

Sono inventati:
- nomi, venditori, domini, annunci e prezzi della demo;
- le farmacie del confronto prezzi;
- il marchio «Farmacia Demo Centrale».

L'unica P.IVA reale (09384220019) viene dagli open data del Ministero e serve solo a mostrare il caso «venditore verificato». Le schede dei prodotti sono sintesi informative e non sostituiscono il foglio illustrativo.
