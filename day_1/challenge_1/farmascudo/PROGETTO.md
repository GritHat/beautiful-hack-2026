# FarmaScudo

FarmaScudo protegge le persone dalla vendita illegale di farmaci online e dai prodotti non conformi. Blocca siti, inserzioni, messaggi e video pericolosi. Spiega perché sono pericolosi e dice cos'è davvero il prodotto: farmaco con ricetta, da banco o integratore, per cosa è approvato e con quali effetti collaterali. Funziona per una persona sola, per una famiglia o per un'organizzazione, ed è pensato anche per anziani e per chi non è pratico di tecnologia.

Challenge: Beautiful Hack 2026 Roma, giorno 1, sfida 1 (AIFA / Ministero della Salute).

---

## 1. Componenti

### Motore di analisi (`core/`)
È lo stesso codice JavaScript per app, estensione, servizio di sistema, centro di controllo e bot.

- **`engine.js` — rischio di vendita illegale**
  - **Cosa riconosce:**
    - farmaci nel testo, anche con il nome camuffato (lettere sostituite da numeri o simboli);
    - intenzione di vendita;
    - canale (sito, chat, social, inserzione, video, SMS, email, annunci).
  - **Cosa verifica:**
    - il venditore, cioè la P.IVA (formale e negli elenchi del Ministero) e il logo UE con link al Ministero;
    - i segnali delle truffe: «senza ricetta», pagamento in ricarica, contatto solo in chat, promesse miracolose, urgenza.
  - **Risultato:** un punteggio da 0 a 100 e un livello (sicuro, sospetto, bloccato) secondo il livello di protezione scelto: standard, rigoroso o permissivo.
  - **Regole contro i falsi allarmi:**
    - farmacie registrate al massimo «sospetto»;
    - pagine informative non bloccate;
    - motori di ricerca, social e marketplace mai bloccati per intero né messi in lista nera;
    - negli screenshot logo e P.IVA non visibili non contano.
- **`products.js` — cosa stai comprando**
  - **Classificazione:** cosa dichiara l'annuncio e cos'è davvero il prodotto (con ricetta, da banco, integratore, non autorizzato in Italia).
  - **Incongruenze:**
    - integratori che contengono farmaci;
    - dosi da farmaco vendute come integratore (es. melatonina 5 mg);
    - usi non approvati (es. un farmaco per il diabete venduto per dimagrire);
    - promesse di cura.
  - **Schede prodotto:** per cosa è approvato, effetti dimostrati, effetti collaterali, avvertenze.
  - **Lettura degli screenshot:** il menu del sito (es. la voce «Integratori») non viene scambiato per la descrizione del prodotto.
- **`education.js`:** rischi spiegati per categoria (disfunzione erettile, dimagranti e GLP‑1, ansiolitici e sonniferi, antibiotici, doping, integratori), regole per comprare in sicurezza, dati e quiz.
- **`offers.js`:** alternative lecite, cioè equivalenti AIFA con lo stesso principio attivo e link ai comparatori di prezzo. Non inventa prezzi.
- **`report.js`:** esito compatto, uguale per estensione, servizio di sistema e bot.

### Dati ufficiali (`data/`)
Open data reali, aggiornabili con `npm run update-data`:
- AIFA: circa 10.500 medicinali, con principio attivo, ATC e obbligo di ricetta;
- Ministero della Salute: circa 20.700 farmacie e 7.100 parafarmacie (P.IVA).

### App web / PWA (`app/`)
- **Controlla:** un solo punto d'ingresso per screenshot, foto, video, testo, link o nome del prodotto, con suggerimenti dalla banca dati AIFA. Il risultato è diviso in due riquadri: «È sicuro comprarlo?» e «Cos'è davvero il prodotto?».
- **Lettura delle immagini sul dispositivo:** Tesseract.js con l'italiano. Per i video vengono letti fino a 8 fotogrammi. Le immagini non lasciano il dispositivo.
- **Scudo (home):** stato della protezione, ultimi controlli, riepilogo.
- **Attività:** registro con filtri per livello, tipo e persona. Dal dettaglio puoi segnalare ad AIFA, vedere la schermata di blocco o consentire il sito.
- **Famiglia / Dispositivi:**
  - collegamento con QR e codice di 6 cifre;
  - modalità personale, famiglia o organizzazione;
  - ruoli (amministratore, tutore, membro) e regole per età (bambino, adulto, anziano);
  - chi può sbloccare un sito, avvisi e privacy.
- **Canale di messaggistica:** attivazione del bot e anteprima della chat.
- **Impara:** gioco «Occhio alla truffa», con esempi simulati e nessun timer. Riprova gli esempi sbagliati, finisce con 4 Regole d'Oro stampabili e condivisibili. Contiene anche fonti e riferimenti normativi.
- **Impostazioni:**
  - accessibilità: testo grande, contrasto elevato, linguaggio semplice, lettura ad alta voce, animazioni ridotte, tema;
  - stato reale delle protezioni e delle notifiche;
  - avanzate: soglie, siti sempre consentiti o bloccati, siti imparati con «Consenti», esportazione della configurazione.
- **Accessibilità WCAG 2.2 AA:** gestione del focus, regioni aria-live, uso completo da tastiera, riflusso a 320 px.

### Estensione del browser (`extension/`, Manifest V3)
Funziona sui browser basati su Chromium.
- **Cosa analizza:** pagine, inserzioni, post, messaggi delle web app di chat e video, anche dentro gli iframe.
- **Pagina pericolosa:** viene bloccata con una schermata che spiega i rischi. Ci sono «Ascolta», lo sblocco consapevole secondo le regole del gruppo e l'avviso alla famiglia.
- **Blocco di rete:** usa le regole dichiarative del browser (declarativeNetRequest) con la lista nera del gruppo.
- **Pubblicità:** blocco opzionale di pubblicità e popup (60 domini).
- **Esito positivo:** piccolo avviso «Venditore verificato» che sparisce da solo.

### Servizio di sistema (`agent/`)
- **API locale** su `127.0.0.1:7878`, protetta per origine.
- **Cartella degli screenshot:** analizza da solo le nuove catture con tesseract e manda notifiche di sistema.
- **Blocco per tutte le app** (opzionale) tramite il file hosts.
- **Collegamento:** si collega al centro di controllo, riceve le regole e la lista nera condivisa.
- **Voce di sistema:** permette la lettura ad alta voce anche quando il browser non ha voci.

### Centro di controllo (`scripts/serve.mjs`)
È un server Node senza dipendenze per famiglia o organizzazione.
- **Dispositivi:** gruppo, persone e regole; token per dispositivo; codici di collegamento validi 15 minuti e usabili una volta.
- **Avvisi in tempo reale:** eventi trasmessi subito alle app di chi amministra (Server-Sent Events).
- **Lista nera condivisa:** impara solo dall'analisi di pagine intere, mai da screenshot. Chi amministra può togliere un sito.
- **Pagine dai link incollati:** apre la pagina e restituisce il testo, solo per indirizzi pubblici.
- **Distribuzione:**
  - pacchetti del programma ed estensione (`.crx` con aggiornamenti automatici);
  - criteri per i browser;
  - installatori e app Android.
- **Protezione del browser dei telefoni** (`proxy.mjs`): un proxy di filtro con configurazione automatica (`proxy.pac`) per la rete di casa. Il controllo dei siti è condiviso con la VPN di Android.

### Canali di messaggistica (`scripts/telegram.mjs`, `whatsapp.mjs`)
- **Bot di messaggistica:** gratuito, funziona in locale senza HTTPS, si attiva con un tocco dal telefono collegato.
- **Cosa accetta:** screenshot, foto, video (fotogrammi estratti con ffmpeg e letti con tesseract), link e testo.
- **Cosa risponde, in un solo messaggio:** rischio, classificazione rispettata o no, scheda prodotto, cosa fare.
- **Secondo canale:** stessa analisi con un'API ufficiale per le aziende (serve un indirizzo HTTPS pubblico).

### Installatori (`installer/`, Go)
- **Un solo eseguibile** per Windows (.exe), macOS (.app) e Linux, con interfaccia grafica: un pulsante «Installa» o le impostazioni personalizzate.
- **Cosa fa:**
  - rileva i browser compatibili;
  - installa l'estensione tramite i criteri del browser;
  - installa il servizio di sistema e Node.js se manca;
  - collega tutto al centro di controllo con il codice già incluso.
- **Accessibilità:** lettura ad alta voce, testo grande, contrasto.
- **Disinstallazione rapida:** `--uninstall`, oppure `uninstall-all.sh` per i test.

### App Android (`android/`, Kotlin)
- **Schermate:** guscio nativo con tutte le schermate dell'app web, aperte dal centro di controllo o dalla copia interna senza centro. La prima schermata è **Controlla**.
- **Protezione del telefono:** VPN locale che filtra solo i nomi dei siti (DNS). Si attiva con un tocco e protegge tutte le app, anche con i dati mobili.
  - Fuori casa i siti già noti come pericolosi restano bloccati ovunque; i siti nuovi vengono controllati quando il centro di controllo è raggiungibile.
  - Il traffico non lascia il telefono.
  - I siti con nomi da farmacia li valuta il centro di controllo.
  - Ogni blocco produce una notifica con il motivo.
- **Funzioni del telefono:**
  - «Condividi → FarmaScudo» da qualsiasi app;
  - voce del telefono;
  - notifiche;
  - collegamento con un tocco dalla pagina del QR («Apri nell'app»);
  - riattivazione della protezione dopo il riavvio.
- **Compilazione:** `npm run android` produce `dist/installers/FarmaScudo.apk`, scaricabile dal centro di controllo all'indirizzo `/dist/FarmaScudo.apk`.

---

## 2. Stack tecnologico

| Parte | Tecnologie |
|---|---|
| Motore, app, estensione | JavaScript (ES2022) senza framework né build complessa, CSS con variabili, SVG inline |
| Lettura di immagini e video | Tesseract.js 5 (WebAssembly, offline) nel browser; tesseract 5 + ffmpeg nel centro |
| Centro di controllo, servizio, proxy, bot | Node.js 22 senza dipendenze esterne (http, Server-Sent Events, proxy HTTP/CONNECT, file PAC) |
| Estensione | Manifest V3 (browser basati su Chromium), service worker, declarativeNetRequest, pacchetto `.crx` firmato |
| Installatori | Go 1.22 con interfaccia HTML incorporata, risorse Windows (go-winres), criteri dei browser |
| App Android | Kotlin, WebView con WebViewAssetLoader, VpnService, TextToSpeech, Gradle 8 / AGP 8.7, minSdk 26 / targetSdk 35 |
| Voce | Web Speech API; fallback su speech-dispatcher (Linux), `say` (macOS), System.Speech (Windows); TextToSpeech su Android |
| Messaggistica | API ufficiali dei bot (long polling) e API per le aziende (webhook) |
| Dati | Open data AIFA e Ministero della Salute |
| Test | `node --test` (40 test su motore e pacchetti, con casi reali di farmacie, notizie, messaggi e truffe), JUnit per la VPN, Playwright con browser headless per i flussi dell'interfaccia, verifica su siti reali (16 siti leciti, 5 illeciti) |

---

## 3. Principi
- **Dati reali e fonti citate:** ogni motivo di blocco rimanda alla norma o alla fonte (D.Lgs. 17/2014, D.Lgs. 219/2006, D.Lgs. 169/2004, regolamenti UE, AIFA, Ministero, OMS).
- **Privacy:** testi, immagini e video vengono analizzati sul dispositivo. A chi amministra arriva solo l'esito, salvo consenso o minori.
- **Spiega, non solo blocca:** ogni blocco insegna perché il prodotto è pericoloso e come comprare in sicurezza.
- **Un clic:** configurazione consigliata automatica, impostazioni avanzate per chi le vuole.
- **Nessuna diagnosi né consiglio terapeutico:** rimanda sempre a medico e farmacista.
