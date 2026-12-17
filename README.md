# MKA, prototipo del sito

Prototipo del sito di **MKA (Matrioska Creativa)**, collettivo di multimedia
production. Segue il brief di `../info.md` e usa il branding ufficiale di
`../branding.pdf`. Pagina principale, archivio dei lavori e pagina del singolo
progetto, HTML/CSS/JS puri, nessun build step.

```sh
python3 -m http.server 8000
```

poi `http://localhost:8000`. Va servito da un server (anche locale) perché i
moduli JavaScript non partono aprendo il file direttamente.

## Com'è fatta la pagina

1. **Apertura.** Un mosaico dritto, in orizzontale, di riquadri con le
   proporzioni dello schermo ridotti al 34% (su telefono in verticale sempre
   tre file a tutta altezza di riquadri 4:3): le file sono sfalsate di mezzo
   riquadro e scorrono piano di lato. Al centro il logo "moneta con acronimo
   esteso", in basso "Prenota una call" e sotto l'invito a scorrere. In
   alto a sinistra non c'è niente: il marchio compare dopo lo scroll.
2. **Roulette e showreel** (variante del branch `roulette`). Appena si
   comincia a scorrere parte un'animazione a tempo, poco più di un secondo,
   che non segue più lo scroll 1 a 1 (`ROLL_T` e `OPEN_T` in `js/main.js`:
   0,67 secondi di roulette e mezzo secondo di zoom): le file girano
   velocissime come i rulli di una slot, con una scia di
   movimento, e rallentano fino a fermarsi in griglia con la tessera dello
   showreel al centro. Le altre tessere si spengono e lo showreel si apre
   dalla sua tessera fino a tutto schermo. A quel punto compaiono le velature
   con il timecode e dal basso si apre la **pillola di navigazione**.
   Intanto la moneta del logo grande vola in alto a sinistra e lì le lettere
   del marchio si aprono attorno a lei, come nell'intro.
   Anche scorrendo veloce la pagina si ferma sullo showreel finché
   l'animazione non è finita (la fermata parte solo da un gesto in cima, non
   da link e pillola). Tornando in cima l'animazione si riavvolge e tutto
   torna com'era.
3. **Progetti.** Tre lavori, uno grande a tutta riga e due piccoli sotto (dal
   24/11/2026, prima erano sei su due colonne), con titolo e cliente
   scritti dentro la miniatura. All'hover l'anteprima
   scorre i fermi immagine del lavoro, si accende un bordo giallo e compare l'etichetta "Guarda". In fondo
   il link a `progetti.html` con l'elenco completo.
4. **I nostri servizi.** Cosa fa MKA, in una colonna sola: il titolo su una
   riga, sotto i due testi del manifesto affiancati e poi le tre categorie
   (direzione creativa, servizi di produzione multimediale, identità e
   strategia) una sotto l'altra. Al clic una categoria si apre e mostra
   descrizione e voci di servizio; se ne apre una alla volta e il più diventa
   un meno giallo. Le polaroid dei membri sono state tolte su richiesta di
   Niccolò.
5. **Prenota una call.** Calendario Cal.com incorporato su fondo nero
   (account di MKA, evento `mka-mxgoxl/30min`): si scelgono giorno e ora e
   l'invito con il link della videochiamata arriva via email.

L'invito alla call è sempre presente: in alto a destra in ogni momento e come
ultima voce della pillola.

## La pagina del progetto

Card della home e righe dell'archivio portano a `progetto.html?p=<slug>`, una
pagina sola che si riempie da `PROJECTS` di `js/data.js`. Lo schema viene da
[donprod.uk](https://www.donprod.uk/projects/Iceman), con il nostro branding
(Radio Canada Big per i titoli, Datatype per le scritte piccole, nero, crema e
giallo):

1. **Cornice.** Il video, con la forma del video stesso (16:9, 2,40:1 o 4:3)
   e quindi intero, senza tagli, senza staffe né linee guida attorno (tolte
   il 24/11/2026). Nelle fasce laterali, in verticale, "Tutti i progetti" e
   il numero del lavoro. Sotto, la barra dei comandi (vedi "Vimeo"), poi
   titolo e cliente grandi. Finché il player non è pronto nella cornice
   girano i fermi immagine e la timeline segue il loro giro.
2. **Crediti** in colonne, tipo di lavoro e link al post.
3. **Galleria** di sole foto: una larga, due affiancate, una larga. Le
   scritte tra le foto (etichette, fasce di testo che scorrevano, parole
   alternate alle immagini) sono state tolte il 24/11/2026.
4. **Indietro / Avanti** verso il lavoro precedente e il successivo, in
   bianco e nero finché non ci si passa sopra.

**Apertura.** Come su donprod la miniatura cliccata diventa la cornice. Nella
pagina di partenza (`js/apri.js`) tutto il resto sfuma nel nero e la miniatura
resta sola. Posizione e immagine passano in `sessionStorage` e
la pagina del progetto (`js/progetto.js`) la allarga fino alla cornice in
1,1 secondi. Poi entrano timeline,
titolo e scritte laterali. Dalla home vola il fermo immagine che la card
mostrava in quel momento, dall'archivio l'anteprima che segue il mouse. Da un
link diretto, o dal telefono senza anteprima, la cornice si apre da un
riquadro piccolo al centro. Finché la cornice non è arrivata restano nascosti
anche le sezioni sotto e il footer: prima che `js/progetto.js` riempia la
pagina il logo grande del footer stava in cima e si vedeva per un attimo. Con
"riduci movimento" niente apertura.

## Da dove vengono le due animazioni

Tutte e due sono rifatte sulle misure prese dal vivo sui siti indicati nel
brief.

**recordstudio.it.** La loro apertura è una griglia di 3 colonne per 3 video,
ognuno grande quanto lo schermo, con `scale(0.4) rotate(-30deg)` e le colonne
sfalsate in verticale (-38%, -4%, +25% dell'altezza). La sezione resta ferma
per circa 740px di scroll e in circa 450px la griglia torna a scala 1 e
rotazione 0, con un'accelerazione che rallenta verso la fine (a metà corsa è
già al 75%). Qui i valori sono gli stessi. Loro usano GSAP con ScrollTrigger,
qui il mosaico è disegnato su un `<canvas>` grande quanto lo schermo
(`js/mosaic.js`), con un solo `requestAnimationFrame` che legge lo scroll
nativo. Il canvas serve per i telefoni: una griglia di elementi HTML grande
nove schermi li mandava in crisi, e a metà scroll il mosaico spariva nel nero.
Il numero di colonne e righe si calcola dalla forma dello schermo, così il
mosaico ruotato copre sempre tutto, anche su un telefono in verticale.

**unscene.work.** Pillola fissa in basso al centro a 35px dal fondo, alta
42px, fondo `rgba(18,18,18,.5)` con sfocatura di 10px, voci da 34px con
padding 8x12px in Inter Display 14px. La voce attiva ha una capsula chiara
`#fafafa` con il testo scuro, e la stessa capsula scivola sotto la voce su cui
passa il mouse. Le misure sono quelle. In più qui la pillola entra
allargandosi dal centro e ha in coda la voce "Prenota call" in giallo.

## Branding

| Token | Colore | Uso |
|---|---|---|
| `--yellow` | `#DBD010` | bottoni della call, bordo delle card, selezione del testo, (testo nero sopra) |
| `--cream` | `#F1EDE4` | testo su nero, focus da tastiera |
| `--black` / `--white` | | fondo |

Il sito usa solo nero, crema (il "bianco" del sito) e giallo, per scelta di
Niccolò: nella variante `roulette` il giallo ha preso il posto del rosso
(20/11/2026), sempre come unico colore d'accento. È il giallo del branding
`#F0E630` con meno luminosità (stessa tinta e saturazione, L di HSL da 0,565 a
0,46): `#DBD010`, e `#BEB50E` al passaggio del mouse. Provato anche l'ambra
`#FFBF00` (branch `ambra`). Sul giallo le scritte
sono nere, perché il crema non si legge. Grigio azzurro, blu e rosso del
branding non compaiono.

**Font.** Il primario è Radio Canada Big, scelto dal collettivo al posto di
Neue Haas Grotesk Display (che stava nel branding ma aveva bisogno di una
licenza web). Si carica da Google Fonts con due soli pesi: regular 400 per i
testi, medium 500 per i titoli (titoli di sezione, titoli delle card, titoli
dei blocchi dei servizi, frase d'apertura dei servizi). Il secondario resta
Datatype, anche lui da Google Fonts (qui un po' stretto, `font-stretch: 80%`,
come nel campionario).

**Loghi.** Estratti dal PDF in vettoriale con `pdftocairo -svg` (pagina 2 per
il logo esteso, pagina 5 per la moneta), ripuliti e ritagliati. In `logo/` ci
sono due versioni: quella con `currentColor` da usare inline e quella color
crema per i tag `<img>`. Nella home il logo esteso è montato in tre pezzi, sempre (anche a riposo),
sia al centro sia nel marchio in alto a sinistra (`.brand`):
`matrioska-creativa-lettere*.svg` (le lettere senza la moneta), sopra il
pittogramma intero `moneta-crema.svg` e sopra ancora `s-davanti.png`, la S
senza l'attacco in basso a sinistra (lì nel logo originale la moneta sta
davanti). La S si apre insieme alle lettere, quindi la moneta in arrivo le
passa già dietro. `s-davanti.png` è ricavata dai due SVG a 3x: nel logo
intero la moneta è ridisegnata sopra le lettere con un morso a forma di S
(i gruppi con `clip-path` in fondo al file); S delle lettere meno la moneta
di quei gruppi, più il morso vicino alla S. I tre pezzi combaciano con il
logo intero salvo l'antialias. Il logo intero non si mostra: per un po'
riappariva a fine intro, ma tra lui e la moneta posata c'era un piccolo scatto
(Niccolò, 24/11/2026). Nel logo del PDF la moneta è disegnata
già tagliata in alto a sinistra, dove la copre la R: il pittogramma invece è
completo ed è lo stesso disegno, in scala 0,457. Posizione e scala sono state
ricavate facendo combaciare M, K, A e la matrioska dei due disegni (scarto
massimo 0,06 unità del viewBox).

**Intro.** All'arrivo lo schermo è nero. La moneta cade dall'alto facendo due
giri su se stessa, tocca terra a 0,7 secondi, fa due rimbalzi e ondeggia come
una moneta che si ferma sul tavolo. Poi si rimpicciolisce lungo un piccolo arco
fino al suo posto nella O di MATRIOSKA, facendo un altro giro. A metà di questo
viaggio le lettere si aprono a cerchio partendo dalla moneta e dietro compaiono
il mosaico, la frase, il bottone e la testata. In tutto dura circa 3,5 secondi.
Il giro su se stessa si ottiene schiacciando la larghezza della moneta, così la
scritta MKA non si vede mai allo specchio. Qualsiasi gesto (rotellina, tasto,
tocco, clic) la chiude subito e lascia il sito com'è. Non parte se il sistema
chiede di ridurre il movimento o se la pagina si ricarica già scorsa. Se il
JavaScript non parte, dopo 4 secondi il sito si mostra comunque.

## Struttura

```
index.html        apertura e showreel · progetti · servizi · call · piede · pillola
progetti.html     archivio di tutti i lavori, con anteprima al cursore
progetto.html     pagina del singolo progetto (?p=<slug>)
css/style.css     stili comuni, token in :root
css/progetto.css  stili della pagina del progetto
js/main.js        scroll dell'apertura · pillola · card · blocchi dei servizi
js/apri.js        prima metà dell'apertura di un progetto (miniatura sul nero)
js/progetto.js    pagina del progetto: costruzione, apertura, fermi, scroll
js/cal.js         calendario Cal.com della sezione call (CAL_LINK, colori)
js/intro.js       intro della moneta che cade e torna nel logo
js/mosaic.js      il mosaico su canvas e i fermi immagine dello showreel
js/data.js        progetti e blocchi dei servizi: si cambia il contenuto solo qui
js/vimeo.js       ID e proporzioni dei video, player Vimeo con ripiego
js/video.js       showreel servito dal sito (<video>), con l'interfaccia del player Vimeo
video/            lo showreel compresso in tre versioni e il suo poster
js/controls.js    barra dei comandi dei video (showreel e pagina del progetto)
img/              copertine dei post Instagram di @mka.collective
logo/             loghi SVG estratti da branding.pdf
```

## Showreel

Lo showreel (37 secondi, muto, in loop) non passa da Vimeo: è un `<video>`
servito dal sito (`js/video.js`). L'iframe di Vimeo, prima del primo
fotogramma, carica script, pagina del player, configurazione e stream, e ci
metteva 1,5-3 secondi. Il file nostro invece si scarica mentre si guarda il
mosaico e parte appena la roulette si ferma (in prova, dopo 3 secondi dal
caricamento ne erano già scaricati 18). `mountNative()` ha gli stessi metodi
ed eventi del player Vimeo, quindi si potrebbe ricollegare alla barra di
`js/controls.js` se tornasse una modalità di visione.

Le versioni in `video/`, ricavate dal master `../SHOWREEL_sito.mov`
(1080p, 24 fps, 86 MB, fuori dal repo). Il browser prende la prima che sa
riprodurre, nell'ordine:

| File | Per chi | Peso | VMAF |
|---|---|---|---|
| `reel-720.mp4` (H.264) | schermi fino a 700px | 6,8 MB | 87 |
| `reel-1080-av1.mp4` (AV1) | browser che decodificano AV1 | 6,3 MB | 92 |
| `reel-1080.mp4` (H.264) | tutti gli altri (Safari senza AV1) | 11,4 MB | 90 |
| `reel-poster.jpg` | primo fotogramma, se l'autoplay è bloccato | 85 KB | |

Il master ha molta grana da pellicola, che pesa: le compressioni la
ammorbidiscono un po'. Per rifarle con un reel nuovo:

```sh
M=../SHOWREEL_sito.mov
ffmpeg -i $M -map 0:v:0 -an -c:v libsvtav1 -preset 4 -crf 30 -g 48 -pix_fmt yuv420p -svtav1-params tune=0 -movflags +faststart video/reel-1080-av1.mp4
ffmpeg -i $M -map 0:v:0 -an -c:v libx264 -preset slower -tune film -crf 26 -profile:v high -pix_fmt yuv420p -g 48 -movflags +faststart video/reel-1080.mp4
ffmpeg -i $M -map 0:v:0 -an -vf scale=-2:720:flags=lanczos -c:v libx264 -preset slow -crf 24 -profile:v high -pix_fmt yuv420p -g 48 -movflags +faststart video/reel-720.mp4
ffmpeg -i $M -frames:v 1 -q:v 3 video/reel-poster.jpg
```

`-an` toglie la traccia audio del master (PCM, il reel è muto),
`+faststart` mette l'indice in testa al file, così il video parte prima di
finire lo scaricamento. Se cambia la proporzione, va aggiornato `ar` in
`REEL`.

Sull'hosting definitivo: il server deve rispondere alle richieste
`Range` (Safari le pretende per i video; Apache, Nginx, Netlify e Cloudflare
lo fanno di serie), mandare un `Cache-Control` lungo per `video/` e non
comprimere in gzip gli MP4. Con molto traffico conviene una CDN davanti.

## Vimeo

Dal 24/11/2026 i video sono su un account nuovo, `user266208334`, con piano
**Pro**: video pubblici e incorporabili. Il sito mostra solo i sei lavori che
sono su Vimeo (Estate Italiana, Presto Fashion Film, Spiritual Land, Nuyorika,
Satori Sound, backstage di Presto): i progetti di prova presi da Instagram
sono stati tolti. Tutti gli ID stanno in `js/vimeo.js`.

Il player è **integrato nella pagina** (richiesta di Niccolò), senza
l'interfaccia di Vimeo (`controls: false`): i comandi sono del sito
(`js/controls.js`) e passano dalla Player API. Il video ha due stati:
l'anteprima, che parte da sola, muta (i browser non fanno partire l'audio
senza un gesto) e in loop, e la visione, che riparte dall'inizio con l'audio
e senza loop.

La **barra dei comandi** (30/11/2026, richiesta di Niccolò: "il cliente deve
poter guardare il video perfettamente da dentro il sito") ha play/pausa, la
timeline a tacche con la testina gialla, tempo trascorso e durata, audio con
il cursore del volume e schermo intero. La timeline si clicca o si trascina,
le tacche più chiare sono la parte già caricata e sopra compare il tempo
sotto il puntatore. Il cursore del volume c'è solo con il mouse: sul
telefono vale il volume del dispositivo.
Tasti: spazio o K play/pausa, frecce ±5 secondi, M audio, F schermo intero.
A schermo intero la barra sta sopra il video e sparisce dopo 2,6 secondi di
mouse fermo. Sull'iPhone, dove lo schermo intero degli elementi non esiste,
si usa quello nativo del video.

- **showreel** (file del sito, vedi sotto): gira muto e in loop nella
  tessera centrale dell'apertura e riempie lo schermo tagliando i bordi. Non
  ha comandi né scritte: "Guarda lo showreel" e "Showreel 2026" sono stati
  tolti il 17/12/2026 su richiesta di Niccolò. Lo sfondo gira solo a cornice aperta: risalendo al logo
  o scendendo ai progetti va in pausa e riparte tornando;
- **pagina del progetto**: la cornice ha la forma del video (`ar` in
  `js/vimeo.js`, letta dall'oEmbed di Vimeo), così il video la riempie senza
  tagli. Parte in anteprima; il primo clic sulla cornice lo fa ripartire
  dall'inizio con l'audio, poi il clic è play/pausa e il doppio clic lo
  schermo intero (cornice e barra insieme). I tasti valgono finché la
  cornice si vede per almeno metà.

L'iframe si dimensiona nel riquadro con `sizeFrame()` di `js/vimeo.js`,
ricalcolato con un `ResizeObserver`: "cover" taglia i bordi (lo showreel di
sfondo), "contain" mostra il video intero. Il codice aspetta il player per 6
secondi: se non si avvia restano i fermi immagine e la barra mostra solo il
loro giro.

Verificato il 30/11/2026 in Chrome con un video pubblico di Vimeo al posto
dei nostri: showreel e pagina del progetto, visione con l'audio, Esc,
scorrere via, timeline cliccata e trascinata, tasti, schermo intero. Da
provare l'audio su un telefono vero (soprattutto sull'iPhone). Su un Pixel 7
showreel e pagina del progetto girano e la barra si vede intera. Attenzione
nelle prove: i nostri video rispondono 401 al Chromium headless e da
`localhost`, mentre nel Chrome vero sul sito online si caricano. In locale si
vedono solo i fermi immagine: per provare i comandi serve un video pubblico
qualsiasi al posto degli ID in `js/vimeo.js`, in una copia.

I crediti dei progetti vengono dalle descrizioni dei video su Vimeo, con i
ruoli tradotti. Due nomi lì sono incompleti ("Melissa ___", "Giulia ___") e
nel sito compare solo il nome.

## Cosa è reale e cosa manca

**Reale.** Il logo, i colori e Datatype dal branding. Le immagini, scaricate
dai 13 post Instagram di `@mka.collective` e ridotte a 1600px al massimo. I
titoli e i clienti dei progetti (Estate Italiana per Reviva, Presto Fashion
Film, Cargo & Belt e Look Book 001 per Presto), presi dalle didascalie. I due
testi della sezione servizi, presi dai post "manifesto" e "what MKA do". I link a
Instagram e Vimeo.

Provvisorio o inventato, quindi da far confermare:
- i titoli "Il giardino", "Il buio" e "Una visione nata a Istanbul": quei post
  non avevano un titolo, sono ricavati dalla didascalia;
- le etichette di tipo (Fashion film, Shooting, Corto…) e "Racconto dal
  Salento";
- **i tre blocchi dei servizi**: titoli, descrizioni e voci di servizio
  sono provvisori, da compilare (in `SERVICES` di `js/data.js`);
- `info@matrioskacreativa.it` è un **indirizzo inventato**;
- il testo sotto "Prenota una call";
- i crediti delle pagine dei progetti: per ora solo cliente, tipo e
  "Produzione: MKA". Quelli veri vanno in `credits` di ogni progetto in
  `js/data.js` (coppie `["Ruolo", "Nome"]`), l'anno in `year`;
- le sezioni della pagina del progetto riusano a giro le immagini che ci
  sono: con una sola immagine (Il buio, Cargo & Belt…) si vede sempre quella.

La call si prenota con Cal.com, piano gratuito (novembre 2026): un solo
utente, prenotazioni illimitate, ma resta la scritta "Cal.com" sotto il
calendario (per toglierla serve il piano Teams, 12 $ a utente al mese). Il
calendario si monta all'inizio della visita e resta carico, così chi preme
"Prenota una call" lo trova già pronto: `preconnect` ad `app.cal.com`
nell'`<head>`, poi il montaggio dopo il caricamento della pagina, nel primo
momento libero del browser (prima, se il puntatore o un tocco arrivano su un
link alla call). In prova era pronto circa 6 secondi dopo l'apertura, senza
scorrere. Dalle altre pagine "Prenota call" non ricarica la home se è già
nella cronologia della scheda: torna a quella voce (`js/pill.js`, Navigation
API), che il browser tiene in memoria con il calendario già montato, e la
home va da sola alla call. Se il browser l'ha scartata la ricarica, va alla
call e monta subito il calendario. Tema scuro e
colori del sito passati da `js/cal.js`. Font e struttura interna restano
quelli di Cal.com. Se lo script non arriva resta visibile un link alla pagina
di prenotazione. Orario a 24 ore, foto del profilo e descrizione dell'evento
si impostano dall'account Cal.com, non dal sito.

## Accessibilità e casi limite

- `prefers-reduced-motion`: niente grana animata, tessere del mosaico ferme,
  ingressi senza animazione, e lo showreel si apre di colpo senza roulette.
- Senza JavaScript la pagina si legge lo stesso: al posto del mosaico c'è una
  foto ferma e la pillola è già al suo posto.
- Sui telefoni l'apertura usa l'altezza dello schermo con la barra degli
  indirizzi nascosta, così quando la barra sparisce sotto il reel non resta
  una fascia vuota.
- Su telefono la pillola tiene tutte le voci, Showreel compreso, con testo e
  margini un po' più stretti.
- Le voci della pillola sono Showreel, Progetti, Servizi e Prenota call: quando
  si è nella sezione della call la capsula chiara passa sopra il bottone giallo.
  Provato fino a 570px di finestra (il minimo che Chrome desktop consente);
  sotto i 380px le voci si stringono ancora.
