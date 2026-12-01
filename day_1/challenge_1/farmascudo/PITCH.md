# FarmaScudo – scaletta per la demo dal vivo

Siti reali verificati il 1° dicembre 2026 da una connessione italiana. Prima del pitch ricontrollali, perché possono cambiare o essere oscurati in qualsiasi momento. Porta anche un hotspot del telefono: il DNS della sede potrebbe bloccare alcuni domini. Se succede, è già una buona notizia.

**Non comprare nulla e non inserire dati in questi siti.**

## Preparazione (5 minuti prima)

```bash
sh install.sh                       # centro di controllo + servizio di sistema, avvio automatico
```

1. Carica l'estensione: `chrome://extensions` → «Modalità sviluppatore» → «Carica estensione non pacchettizzata» → cartella `extension/`.
2. Apri http://localhost:8080/app/ → «Proteggi tutta la famiglia».
3. Aggiungi una persona, per esempio «Nonna Anna» (Over 65), e **inquadra il QR con il telefono**: il telefono si collega in pochi secondi.
4. Lascia l'app aperta su un secondo schermo: i blocchi arrivano in tempo reale, con una notifica.

## 1. Farmacie online illegali → la navigazione viene bloccata

| Sito | Cosa mostra | Cosa fa FarmaScudo |
|---|---|---|
| https://www.rxitalia.net/ | «Farmacia online senza obbligo di prescrizione medica», Kamagra a 94 € | Blocca: farmaco con ricetta venduto online, non autorizzato in Italia, forma farmaceutica inesistente |
| https://kamagraoraljelly.it/ | «Veloce, semplice e senza ricetta», spedizione «discreta» | Blocca: «senza ricetta», Kamagra non autorizzato, gel orale inesistente |
| https://kamagra-it.com/ | «Acquistare Kamagra in Italia», 22,30 € | Blocca |
| https://afinil.com/ | «No doctor's prescription required», sconto del 24% pagando in Bitcoin | Blocca: senza ricetta, pagamento non tracciabile |
| https://modafinilxl.com/ | Modafinil, tapentadolo, pregabalin, zopiclone | Blocca: farmaci con ricetta, dosaggi inesistenti |
| https://1mgstore.com/ | Alprazolam, semaglutide, «generic Viagra» | Blocca |

**Il momento chiave:** riapri lo stesso sito. Ora non viene **nemmeno caricato** (blocco di rete), perché il sito è entrato nella lista nera e il centro di controllo l'ha distribuito a tutti i dispositivi della famiglia.

## 2. Farmacie autorizzate → «venditore verificato»

| Sito | Verifica reale |
|---|---|
| https://www.efarma.com/ | Logo UE con link al Ministero + P.IVA 08642621216 negli open data delle farmacie |
| https://www.tuttofarma.it/ | Logo UE + P.IVA 12775130011 |
| https://farmaciaigea.com/ | Logo UE + P.IVA 09849131009 |
| https://www.farmae.it/ | P.IVA 02586470508 negli open data |

Apri un farmaco da banco, per esempio Tachipirina 500 mg. FarmaScudo mostra:
- la scheda del prodotto: per cosa è approvato, effetti collaterali, avvertenze;
- gli equivalenti autorizzati da AIFA con lo stesso principio attivo;
- i link per confrontare i prezzi (PrezziFarmaco, Trovaprezzi).

## 3. Integratori spacciati per farmaci → prodotto non conforme

| Sito | Cosa mostra |
|---|---|
| https://www.soin-et-nature.com/it/15059-vital-perfetta-viagarax-10-capsule-viagra-naturale.html | «Viagra naturale… senza effetti collaterali» |
| https://www.ilprodottomigliore.it/melatonina-10-mg | Melatonina 5–10 mg «sonnifero altamente dosato» (negli integratori il limite è 1 mg) |

In alternativa, sempre funzionante: http://localhost:8080/demo/negozio-integratori.html (negozio fittizio).

## 4. Pubblicità e popup

| Pagina di test | Cosa guardare |
|---|---|
| https://canyoublockit.com/extreme-test/ | Spazi pubblicitari vuoti |
| https://d3ward.github.io/toolz/adblock.html | Punteggio dei domini pubblicitari bloccati |
| https://adblock-tester.com/ | Banner, popup, tracciamento |
| https://www.w3schools.com/jsref/tryit.asp?filename=tryjsref_win_open | Una finestra aperta con un clic resta consentita, quelle senza clic vengono bloccate |

I contatori sono nel pannello dell'estensione (popup bloccati, pubblicità nascoste).

## 5. Messaggi, video e inserzioni

- **Telefono:** fai uno screenshot di un messaggio sospetto, poi «Condividi» → FarmaScudo (oppure scheda «Controlla» → «Screenshot»).
- **Computer:** http://localhost:8080/demo/social.html mostra inserzioni, video e messaggi oscurati uno per uno. Con WhatsApp Web e Telegram Web funziona allo stesso modo sui messaggi veri.

## Se qualcosa non va

- **Un sito non si apre:** probabilmente è stato oscurato. Passa al successivo o usa le pagine di prova in `demo/`.
- **Niente internet:** l'app, il motore, i dati AIFA e del Ministero e le pagine di prova funzionano offline. Il QR e la lettura delle immagini funzionano offline se hai scaricato i file in `app/vendor/` (vedi README).
