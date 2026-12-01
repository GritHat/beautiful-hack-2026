# FarmaScudo 1.2

FarmaScudo protegge le persone dalla **vendita illegale di farmaci online** e dai **prodotti non conformi**. Blocca davvero siti, inserzioni, messaggi e video pericolosi su computer e telefono, spiega perché sono pericolosi e dice **cos'è davvero il prodotto**: farmaco con ricetta, da banco o integratore, per cosa è approvato, effetti collaterali, e se l'annuncio rispetta la sua classificazione. Funziona per tutte le età, da solo su ogni dispositivo oppure con un centro di controllo per famiglie e organizzazioni.

**La regola di fondo:** in Italia online si possono vendere solo farmaci senza obbligo di ricetta, e solo da farmacie e parafarmacie autorizzate. Per questo un farmaco con ricetta offerto in vendita online è **sempre bollino rosso**, chiunque sia il venditore e anche se descrizione ed effetti sono corretti. Fanno eccezione le pagine informative e le farmacie che lo offrono «solo con ricetta, su prenotazione e ritiro in farmacia».

**Le parti del progetto** (descrizione completa in [PROGETTO.md](PROGETTO.md)):

| Parte | Cosa fa |
|---|---|
| **Motore di analisi** (`core/`) | Stesso codice ovunque. Riconosce farmaci, anche con nomi camuffati, e integratori nella banca dati AIFA; controlla venditore (P.IVA negli open data, logo UE), canale, segnali di truffa e coerenza del prodotto (dosi, forme, usi approvati, ricetta in base al dosaggio) |
| **App** (`app/`, web e telefono) | **Controlla**: screenshot, foto, video, testo, link o nome del prodotto, con il risultato diviso in «È sicuro comprarlo?» e «Cos'è davvero il prodotto?». Attività, famiglia e dispositivi, gioco «Occhio alla truffa», impostazioni accessibili |
| **App Android** (`android/`) | Le stesse schermate, con la protezione del telefono: una VPN locale che filtra solo i nomi dei siti in tutte le app; quando blocca un sito apre la pagina di blocco sopra il browser. Più «Condividi → FarmaScudo», voce e notifiche |
| **Estensione del browser** (`extension/`) | Blocca pagine e singoli contenuti (inserzioni, post, video, messaggi), blocco di rete, pubblicità e popup |
| **Servizio di sistema** (`agent/`) | Notifiche, screenshot letti in automatico, blocco per tutte le app, voce di sistema |
| **Centro di controllo** (`scripts/serve.mjs`) | Gruppo, persone e regole, collegamento con QR, avvisi in tempo reale, lista nera condivisa, proxy per i browser dei telefoni, distribuzione di installatori ed estensione |
| **Bot di messaggistica** (`scripts/telegram.mjs`) | Riceve screenshot, foto, video, link e testi e risponde con rischio, classificazione e scheda del prodotto |
| **Installatori** (`installer/`) | Un eseguibile con interfaccia grafica per Windows, macOS e Linux: un pulsante «Installa» |

Tutto il funzionamento è reale: nessun contenuto simulato, dispositivi, eventi e notifiche veri, siti bloccati davvero. Per la demo dal vivo vedi [PITCH.md](PITCH.md).

## Installazione con un clic

**Installatore con interfaccia grafica** per Windows, macOS e Linux. Si apre, premi **Installa**, fa tutto da solo:
- scarica Node.js se manca e installa FarmaScudo;
- configura il centro di controllo, oppure il collegamento al tuo gruppo;
- avvia il servizio di sistema e lo fa ripartire a ogni accensione;
- configura l'estensione nei browser basati su Chromium che trova.

Con «Personalizza» scegli:
- il ruolo del computer (centro di controllo o collegato a un centro);
- indirizzo e codice del centro;
- il nome del computer;
- i browser in cui installare l'estensione;
- il blocco per tutte le app.

Se FarmaScudo è già installato, offre **Aggiorna** e **Disinstalla**.

| Dove | Come |
|---|---|
| **Primo computer** (diventa il centro di controllo) | scarica l'installatore per il tuo sistema (release del repository o `npm run installers` → `dist/installers/`) e premi **Installa**; poi l'app si apre e premi **«Proteggi questo dispositivo»**, che collega da sola anche il servizio di sistema |
| **Altri computer** | nell'app: Persone → **Collega** → «Computer» → **Scarica l'installatore**. Il file contiene già indirizzo e codice del gruppo: basta premere **Installa** |
| **Questo computer, dall'app** | «Installa la protezione» → scarica l'installatore per il sistema rilevato |
| **Telefoni Android** | inquadra il QR (Persone → Collega → «Telefono») e tocca **Apri nell'app** (o **Scarica l'app Android**: `<centro>/dist/FarmaScudo.apk`), poi **Proteggi** e conferma la richiesta di Android. Facoltativo: «Pagina di blocco sopra il browser» |
| **Altri telefoni e tablet** | inquadra il QR, poi «Attiva la protezione del browser»: nelle impostazioni Wi‑Fi si imposta il proxy automatico `<centro>/proxy.pac` |
| **Linux da terminale** | `curl -fsSL "<centro>/api/installer/linux.sh?code=…" \| sh` (il comando completo si copia dall'app) |
| **Organizzazioni** | criteri per l'installazione silenziosa dell'estensione: `<centro>/api/policies/windows.reg` (GPO), `mac.mobileconfig` (MDM), `linux.json` |

**Protezione del browser sul telefono.** I browser per telefono non accettano estensioni esterne. Il centro di controllo avviato per la rete locale fa quindi anche da **proxy di filtro** (porta 8899):
- il telefono lo usa grazie al file di configurazione automatica `proxy.pac`, impostato nel Wi‑Fi;
- vale per tutti i browser e le app sulla rete di casa; fuori casa il telefono si collega direttamente;
- blocca i siti in lista nera e quelli vietati da chi amministra;
- controlla al volo i siti con nomi da farmacia e aggiunge quelli illegali alla lista nera del gruppo;
- per le pagine `https` il telefono mostra un errore di connessione e l'avviso arriva nell'app; le pagine `http` mostrano la schermata di blocco.

**Bot di messaggistica** (consigliato: API ufficiale dei bot, gratuita, funziona in locale senza HTTPS):
1. Crea un bot con lo strumento ufficiale della piattaforma di messaggistica e copia il token.
2. Avvia il centro con `FS_TG_TOKEN=<token> npm run start:lan`.
3. Sul telefono collegato: sezione del canale → «Attiva» → **Avvia** nella chat del bot.

Da quel momento si possono mandare al bot screenshot, foto di confezioni, video, link o testi. La risposta è una sola e contiene:
- livello di rischio;
- classificazione: cosa dice l'annuncio e cos'è davvero il prodotto, e se la classificazione è rispettata;
- scheda del prodotto: per cosa è approvato, effetti dimostrati, effetti collaterali e avvertenze;
- rischi oppure alternative più economiche.

Foto e video vengono letti dal centro con `tesseract` (lingua italiana) e `ffmpeg`: `sudo apt install tesseract-ocr tesseract-ocr-ita ffmpeg`. Nell'app, la sezione del canale ha anche un'**anteprima** che funziona senza bot.

**Secondo canale di messaggistica** tramite un'API ufficiale per le aziende (`FS_WA_TOKEN`, `FS_WA_PHONE_ID`, `FS_WA_NUMBER`, `FS_WA_VERIFY`). Richiede un account aziendale e un indirizzo HTTPS pubblico per il webhook (`/api/whatsapp/webhook`).

**App Android** (`android/`): stesse schermate dell'app, con in più:
- protezione del telefono con una VPN locale che controlla solo i nomi dei siti; si attiva con un tocco;
- «Condividi → FarmaScudo», voce e notifiche del telefono.

Si compila con `npm run android`, che produce `dist/installers/FarmaScudo.apk`. Servono Android SDK, JDK 17+ e Gradle 8, già installati in `~/Android/Sdk` e in `~/.local/share/fs-tools`.

Il centro di controllo la distribuisce all'indirizzo `/dist/FarmaScudo.apk`. Dalla pagina di collegamento del QR, «Apri nell'app» collega il telefono con un tocco.

Fuori casa i siti già noti come pericolosi restano bloccati ovunque; i siti nuovi vengono controllati quando il centro è raggiungibile.

**Disinstallazione rapida per i test:**
- Linux e macOS: `sh uninstall-all.sh` (o `npm run uninstall-all`; con `--keep-data` mantiene gruppo e dispositivi). Toglie servizi, processi, programma, dati, criteri dei browser e file `hosts`.
- Windows: `%LOCALAPPDATA%\FarmaScudo\FarmaScudo.exe --uninstall`, oppure riapri l'installatore → «Disinstalla».

**L'estensione nei browser**, sistema per sistema:

| Sistema | Cosa succede |
|---|---|
| **Linux** | Installazione **automatica** nei browser basati su Chromium: criteri gestiti del browser con il pacchetto CRX firmato servito dal centro di controllo; chiede solo la password di amministratore. I browser non basati su Chromium non sono supportati. |
| **Windows e macOS** | I browser permettono l'installazione automatica solo di estensioni dei loro store, o su computer gestiti da un'azienda (GPO o MDM). L'installatore apre la pagina delle estensioni, copia il percorso e guida gli ultimi due clic. |
| **Dopo la pubblicazione** negli store delle estensioni | Avvia il centro con `FS_STORE_ID=<id>` e `FS_EDGE_STORE_ID=<id>`: gli installatori configurano il browser e basta premere «Attiva». |

**Firma digitale.** Gli eseguibili non sono ancora firmati, quindi alla prima apertura:
- **Windows** mostra «PC protetto da Windows» → *Ulteriori informazioni → Esegui comunque*;
- **macOS** chiede conferma in *Impostazioni di Sistema → Privacy e sicurezza → Apri comunque*.

Per la distribuzione pubblica servono i certificati di firma del codice dei due sistemi.

**Per sviluppo:**
- `npm start` (solo questo computer) o `npm run start:lan` (rete locale);
- `npm run installers` (richiede Go 1.22+);
- `npm test`;
- `sh install.sh` resta disponibile per l'installazione da terminale su Linux e macOS.

### Funzionamento senza internet (facoltativo)

QR e lettura delle immagini usano due librerie. Se non le trovi in `app/vendor/`, l'app le carica da jsDelivr. Per l'uso offline scaricale una volta:

```bash
cd app && mkdir -p vendor/tesseract/core vendor/tesseract/lang
curl -fL -o vendor/qrcode.js https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js
curl -fL -o vendor/tesseract/tesseract.min.js https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js
curl -fL -o vendor/tesseract/worker.min.js https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js
for f in tesseract-core-simd-lstm.wasm.js tesseract-core-lstm.wasm.js tesseract-core-relaxedsimd-lstm.wasm.js; do curl -fL -o vendor/tesseract/core/$f https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/$f; done
curl -fL -o vendor/tesseract/lang/ita.traineddata.gz https://cdn.jsdelivr.net/npm/@tesseract.js-data/ita/4.0.0_best_int/ita.traineddata.gz
curl -fL -o vendor/tesseract/lang/eng.traineddata.gz https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz
```

## Cosa blocca e come

| Livello | Come funziona | Dove |
|---|---|---|
| **Pagine di vendita** | Se un negozio vende farmaci con ricetta, farmaci non autorizzati o prodotti non conformi, la pagina viene coperta da una schermata di blocco. La schermata spiega i rischi; lo sblocco è possibile solo se le regole della persona lo consentono | estensione |
| **Blocco di rete** | I siti in lista nera non vengono nemmeno caricati. La lista cresce da sola con i negozi bloccati per contenuto e viene condivisa dal centro di controllo con tutti i dispositivi | estensione (declarativeNetRequest) + servizio di sistema (file `hosts`, con `--system`) |
| **Contenuti nella pagina** | Inserzioni sponsorizzate, post, video brevi dei social, messaggi delle app di messaggistica nella versione web e pubblicità negli iframe vengono oscurati uno per uno | estensione |
| **Pubblicità e popup** | Blocco di 60 reti pubblicitarie e di popup, finestre aperte senza un clic, spazi pubblicitari. Si attiva o disattiva dal pannello dell'estensione | estensione |
| **Telefono** | La VPN locale dell'app Android controlla i nomi dei siti di tutte le app, anche fuori casa: lista nera subito, siti con nomi da farmacia valutati dal centro di controllo. Il sito bloccato risulta irraggiungibile e si apre la pagina di blocco di FarmaScudo | app Android |
| **Screenshot, foto e video** | Lettura del testo sul dispositivo (Tesseract); nei video fotogrammi su tutta la durata, con una seconda lettura a colori invertiti per le scritte chiare | app (anche sul telefono, con «Condividi»), servizio di sistema (cartella degli screenshot), bot |
| **Avvisi** | Notifica di sistema alla persona; notifica nel browser e registro in tempo reale per chi amministra (solo l'esito, salvo consenso) | estensione, servizio di sistema, app |

### Evitare i falsi positivi (verificato su siti reali)

- **Pagine di vendita e pagine informative:** il motore distingue i negozi (carrello, «acquista», prezzi, dati strutturati di prodotto) dalle pagine che parlano di farmaci, come notizie, enciclopedie e siti istituzionali. Le pagine informative non vengono mai bloccate.
- **Venditori verificati:** una farmacia con il logo comune UE collegato al Ministero e la P.IVA negli open data di farmacie e parafarmacie è un venditore verificato. Una farmacia o parafarmacia con P.IVA registrata riceve al massimo un avviso, salvo che offra in vendita un farmaco con ricetta.
- **Frasi che mettono in guardia:** «senza ricetta non me lo danno», gli SMS della farmacia per il ritiro, le notizie sui sequestri e le spiegazioni del medico non sono vendite.
- **Grandi piattaforme:** motori di ricerca, social, marketplace e servizi non vengono mai bloccati per intero né messi in lista nera; si valutano i singoli contenuti.
- **Lista nera condivisa:** impara solo dall'analisi di pagine intere con prove di vendita illegale, mai da screenshot o messaggi; chi amministra può togliere un sito.
- **Coerenza del prodotto:** viene controllata sul singolo prodotto, cioè su parole vicine tra loro, e non sull'intero catalogo.
- **Nomi comuni:** le parole comuni con cui iniziano alcuni nomi della banca dati AIFA (es. «soluzione») non vengono scambiate per farmaci.
- **Lista nera:** non entrano mai indirizzi IP, `localhost`, nomi della rete locale o siti istituzionali.

Verifica su siti reali (anche con il livello di protezione rigoroso): nessuna delle farmacie e dei siti informativi leciti controllati viene bloccata; le farmacie illegali raggiungibili vengono bloccate. Più di 7.000 casi di prova tra messaggi, screenshot, siti e truffe, e 51 test automatici.

## Architettura

```
 core/ (stesso codice ovunque): engine · products (verifica prodotto) · education · offers · report + data/ (AIFA, Ministero, lista nera)
   │
   ├── extension/  blocco pagine e contenuti, blocco di rete, pubblicità e popup ──┐ /report
   ├── agent/      servizio di sistema: API locale, file hosts, screenshot, notifiche ┤──► scripts/serve.mjs (centro di controllo)
   └── app/        configurazione, controlli manuali, prodotto, famiglia, impara ─────┘    gruppo, regole, codici, eventi SSE, lista nera
```

- **Modalità autonoma** («Solo per me»): ogni dispositivo decide da solo.
- **Modalità gestita** («Famiglia», «Organizzazione»):
  - chi amministra crea le persone con le regole adatte all'età (bambini, ragazzi, adulti, over 65) e collega i loro dispositivi con il QR o con un codice di 6 cifre (valido 15 minuti, monouso);
  - ogni dispositivo ha un proprio token;
  - chi non amministra vede solo sé stesso.
- **Telefoni:** il QR contiene l'indirizzo di rete locale del centro di controllo (`npm run start:lan` o `install.sh`). Su Android si usa l'app; nel browser del telefono, per installare la web app e ricevere contenuti da «Condividi» serve HTTPS: avvia il centro con `--cert` e `--key` oppure pubblicalo dietro un proxy HTTPS.
- **Sicurezza del servizio di sistema:** l'API locale accetta richieste solo dall'estensione e dall'app (controllo dell'origine e JSON obbligatorio), così un sito qualsiasi non può inviare segnalazioni false.

## Limiti onesti

- **Sul telefono** l'app Android protegge la navigazione di tutte le app (VPN locale sui nomi dei siti), ma non legge i messaggi delle altre app: si controllano con «Condividi». Su iOS serve ancora un'app nativa.
- **Siti HTTPS:** né il proxy né la VPN possono sostituire una pagina cifrata con la pagina di blocco (servirebbe falsificare il certificato). Il browser mostra «sito non raggiungibile»; sull'app Android si apre sopra la pagina di blocco di FarmaScudo (permesso «Mostra sopra altre app»), altrimenti arriva una notifica.
- **Fuori casa** il telefono blocca subito i siti già noti come pericolosi; quelli nuovi vengono valutati quando il centro di controllo è raggiungibile.
- **L'elenco ufficiale dei siti autorizzati** del Ministero è protetto da una verifica anti-bot. Il riconoscimento usa il logo UE collegato al Ministero e la P.IVA negli open data.
- **Le schede dei prodotti** sono sintesi informative per i prodotti più a rischio. Per gli altri medicinali FarmaScudo mostra classe ATC e principio attivo dalla banca dati AIFA.
- **I prezzi dei farmaci da banco** sono liberi: FarmaScudo propone gli equivalenti AIFA e i comparatori, senza inventare prezzi.

## Struttura

```
installer/                installatore con interfaccia grafica (Go): Windows .exe, macOS .app, Linux
installers/               installazione da terminale per Linux
install.sh               installazione dei servizi (usata dagli installatori) e disinstallazione
core/                    motore, verifica prodotto, sensibilizzazione, alternative lecite, esito compatto, esempi (test)
data/                    open data (Ministero della Salute, AIFA) e lista nera iniziale
app/                     PWA (vendor/: librerie facoltative per l'uso offline)
agent/                   servizio di sistema
extension/               estensione MV3 (rules/ads.json: reti pubblicitarie)
scripts/                 centro di controllo, build, aggiornamento dati
demo/                    pagine di prova fittizie (in caso di problemi di rete)
tests/                   36 test (motore, impacchettamento)
uninstall-all.sh         disinstallazione completa (test)
app/game.js              gioco «Occhio alla truffa»
scripts/telegram.mjs     bot di messaggistica (long polling, senza HTTPS)
scripts/whatsapp.mjs     analisi dei messaggi dei canali e secondo canale (API per le aziende)
scripts/proxy.mjs        protezione del browser dei telefoni (proxy di filtro + proxy.pac)
PITCH.md                 scaletta della demo dal vivo con i siti reali
```

## Fonti

- AIFA – Contrasto al crimine farmaceutico, Banca dati dei farmaci, Progetto CAPSULE
- Ministero della Salute – Autorizzazione alla vendita online; open data di farmacie e parafarmacie
- D.Lgs. 17/2014, D.Lgs. 219/2006, D.Lgs. 169/2004, Reg. (UE) 1169/2011, Reg. (CE) 1924/2006, Reg. (UE) 432/2012, Reg. (UE) 2022/860
- OMS – Allerte su prodotti medici falsificati
