# Readable · Specifiche di implementazione

Documento per Claude Code. Accompagna il canvas di design «Readable · Design» (pagine: Design system, Pubbliche e onboarding, Libreria e aggiunta, Libro/statistiche/consigli/profilo, Redazione, Sistema). Ogni sezione dice percorso, accesso, struttura, dati, interazioni, stati con i testi esatti, responsive e accessibilità. Dove il canvas e questo documento divergono, vale questo documento.

Stack: Next.js 16 (App Router, TypeScript), Tailwind CSS 4, Supabase (Auth, Postgres con RLS, Storage), React Three Fiber + drei per il 3D. PWA installabile.

---

## 0. Convenzioni generali

### 0.1 Nomi dei dati

Uso i nomi del brief. Adattali ai nomi reali delle colonne, senza aggiungere campi.

| Entità | Campi |
|---|---|
| `libro` | `titolo`, `sottotitolo`, `autori[]`, `editore`, `data_pubblicazione`, `pagine`, `altezza_cm?`, `generi[]`, `trama`, `copertina_grande?`, `miniatura?` |
| `libro_utente` | `stato` (`da_leggere`, `sto_leggendo`, `letto`, `abbandonato`), `scaffale_id`, `posizione`, `voto` (1–5), `data_inizio`, `data_fine`, `note` |
| `scaffale` | `nome`, `ordine` |
| `sessione` | `data`, `minuti`, `pagine_lette` (+ `libro_utente_id`) |
| `gusti` | `generi_preferiti[]`, `autori_preferiti[]`, `libri_amati[]`, `obiettivo_annuale` |
| `profilo` | `nome_visualizzato`, `ruolo` (`lettore`, `editor`, `admin`) |
| `articolo` | `titolo`, `sommario`, `testo`, `copertina`, `autore_id`, `generi[]`, `libri_citati[]`, `stato` (`bozza`, `inviato`, `pubblicato`, `da_rivedere`), `nota_admin`, `data_pubblicazione` |

**Valori derivati** (calcolati, mai salvati come campi nuovi):
- *pagina attuale* = `min(pagine, Σ sessione.pagine_lette)` del libro;
- *avanzamento %* = pagina attuale / `pagine`;
- *tempo di lettura* = Σ `minuti`;
- *tempo di lettura dell'articolo* = parole del testo / 200, arrotondato per eccesso;
- *colore del libro senza copertina* = `hash(libro.id) mod 8`. L'hash è deterministico (per esempio FNV‑1a sull'UUID), così il colore resta fisso per ogni libro.

### 0.2 Accesso e reindirizzamenti (middleware)

| Percorso | Chi | Se non autorizzato |
|---|---|---|
| `/`, `/login`, `/blog`, `/blog/[slug]` | pubblico | — (`/` e `/login` con sessione attiva → `/libreria`) |
| `/onboarding`, `/libreria`, `/aggiungi/**`, `/libro/[id]`, `/statistiche`, `/consigli`, `/profilo` | qualsiasi utente autenticato | → `/login?next=…` |
| `/redazione`, `/redazione/nuovo`, `/redazione/[id]` | `editor`, `admin` | → `/libreria` + toast «Questa area è riservata alla redazione.» |
| `/admin` | `admin` | → `/libreria` + toast «Questa area è riservata agli admin.» |

Dopo il primo accesso, se `gusti` non esiste e l'onboarding non è stato saltato → `/onboarding`. Il salto si salva in `localStorage` (`readable.onboarding.saltato = 1`), perché non esiste un campo dedicato.

### 0.3 Struttura del codice

Ogni area è un modulo in `src/modules/<nome>/` (`components/`, `queries.ts`, `actions.ts`, `types.ts`). I componenti condivisi del design system stanno in `src/ui/`.

```
src/ui/          Logo, Button, IconButton, TextField, PasswordField, TextArea, Chip, FilterChips,
                 StatusBadge, Segmented, Card, BookCard, ArticleCard, AppNav, BarraNav, TimedNotice,
                 BookCover, PlainCover, BookSpine, LeaningSpine, BookStack, FaceOutBook,
                 Shelf, RatingStars, Toast, Dialog, Sheet,
                 Skeleton, EmptyState, ErrorState, ProgressBar, GoalRing, Stepper
src/ui/luna      LunaFase, AvanzamentoLuna, DodiciLune, InterruttoreLuna, PulsanteLuna, AnteprimaTema, RigheTema
src/ui/tema      useTema, SincroTema, AllineaTema   ·   src/lib/tema.ts (tipi, cookie, script anti-lampo)
src/modules/libreria, aggiungi, libro, statistiche, consigli, profilo, blog, redazione, admin, onboarding
src/modules/libro3d   BookModel3D, generaDorso.ts, generaRetro.ts, coloreDominante.ts
```

### 0.4 Movimento

| Token | Valore | Uso |
|---|---|---|
| `--duration-fast` | 120 ms | hover, pressione, cambio di chip |
| `--duration-base` | 200 ms | schede, filtri, comparsa toast |
| `--duration-slow` | 320 ms | fogli dal basso, cambio pagina |
| `--duration-book` | 480 ms | dorso → 3D, libro che torna sullo scaffale |
| `--ease-standard` | `cubic-bezier(.2,0,0,1)` | default |
| `--ease-exit` | `cubic-bezier(.3,0,1,1)` | uscite |
| `--ease-settle` | `cubic-bezier(.34,1.4,.64,1)` | il libro si posa (leggero rimbalzo) |

Con `prefers-reduced-motion: reduce` spostamenti e rotazioni diventano dissolvenze di 120 ms, l'oscillazione automatica del 3D è disattivata e gli scheletri non pulsano.

**Catalogo delle animazioni.** Sul canvas le animazioni girano in loop per farle vedere. Nel prodotto partono **una volta**, all'evento indicato. Tranne «oscillazione 3D», «scansione» e «luna che sorge», nessuna è infinita.

| Animazione (classe sul canvas) | Evento nel prodotto | Movimento |
|---|---|---|
| Entrata del contenuto (`anim-entra`) | primo render di una pagina | figli in sequenza: opacità 0→1, translateY 10→0 px, 200 ms, ritardo 60 ms ciascuno, `ease-standard` |
| Foglio (`anim-foglio`) + velo (`anim-velo`) | apertura e chiusura di uno Sheet | translateY 105 %→0 in 320 ms `ease-standard`; uscita 300 ms `ease-exit`; velo 0→1 in 320 ms |
| Dialogo (`anim-dialogo`) | apertura di un Dialog | scale .96 + translateY 8 px → 1, opacità 0→1, 200 ms |
| Toast (`anim-toast`) | comparsa del toast | translateY 16→0, opacità, 200 ms; uscita 240 ms `ease-exit` dopo 5 s |
| Banner dall'alto (`anim-cala`) | invito a installare su Android | translateY −24→0, 320 ms |
| Barra di avanzamento (`anim-barra`) | primo render, o cambio di valore | scaleX 0→valore da sinistra, 800 ms `ease-standard` |
| Colonne del grafico (`anim-colonna`) | primo render delle statistiche | scaleY 0→1 dal basso, 600 ms `ease-settle`, sfasate di 40 ms |
| Anello obiettivo (`anim-anello`) | primo render dell'anteprima nella landing | `stroke-dashoffset` dalla lunghezza a 0, 800 ms (nell'app l'obiettivo è `DodiciLune`) |
| Presentazione 3D (`anim-presenta`) | apertura dell'anteprima | un giro completo su Y fino a 28° (960 ms, `ease-settle`), poi una sola oscillazione ±14° in 2,4 s |
| Oscillazione 3D (`anim-oscilla`) | dettaglio libro, landing | ±14° su Y, ±3° su X, 7 s, continua finché la pagina è visibile e nessuno tocca il modello |
| Scorrimento scaffale (`data-anim-scorri`) | solo dimostrazione sul canvas | nel prodotto lo scorrimento è sempre dell'utente (§8); qui lo scaffale va e torna ogni 3,2 s |
| Libro in mano (`anim-mano`) | mentre si trascina | segue il dito; a riposo leggero ondeggiamento ±4° |
| Dorso sollevato (`anim-solleva`) | modalità riordina, dorso preso | rotazione −7°↔−3°, translateY 0↔−8 px, 2 s |
| Punto d'inserimento (`anim-pulsa`) | durante il trascinamento | alone ambra‑tenue da 4 a 9 px, 1,6 s |
| Libro che si posa (anime.js, `src/ui/animazioni/scaffale.ts`, caricato da `caricaScaffale`) | «Metti qui», rilascio dopo il trascinamento (il libro scende nel varco e ci resta), arrivo in libreria | §10.2 |
| Linea di scansione (`anim-scansione`) | fotocamera attiva | dall'alto in basso del mirino, 1,6 s alternata, continua |
| Spinner (`anim-gira`) | pulsante in caricamento | rotazione 0,9 s lineare, continua |
| Stelle (`anim-stella`) | tocco su un voto | la stella scelta e le precedenti fanno scale .6→1, 300 ms `ease-settle`, sfasate di 90 ms |
| Luna che sorge (`anim-sorge`) | sempre, sugli scaffali in Luna scura (e in Eclissi) | la luna del vano sale e scende di 6 px in 7 s, `ease-in-out`, continua; ferma con movimento ridotto |
| Interruttore luna (`.interruttore-luna`) | clic o Spazio su `InterruttoreLuna` | pomello che scorre di 30 px, ombra che copre il disco lasciando una falce, cielo che compare: 280 ms `ease-standard`; con movimento ridotto cambia stato all'istante |
| Menu del profilo a goccia (anime.js, `src/ui/animazioni/goccia.ts`) | apertura e chiusura di `MenuProfilo` | parte dal centro del pulsante (`transform-origin`) piccola e tonda (scala .1/.14, raggio 50 %); cade di 6 px allungata come una goccia (.16/.2, 150 ms `outQuad`); si apre su una **molla** (`spring`, rimbalzo .32, durata percepita 460 ms) fino al pannello, mentre il raggio passa da 50 % al raggio del tema (`--raggio-pannello`, poi torna al token); le voci entrano sfasate di 35 ms dopo 260 ms (200 ms, −4 px → 0). Uscita: voci via in 80 ms, torna goccia (160 ms `inQuad`) e risale svanendo (100 ms). Composizione «replace»: aprire o chiudere a metà riparte dai valori correnti, senza scatti. anime.js si scarica solo all'intenzione (passaggio, focus o tocco sull'avatar) e finché non c'è il menu resta invisibile; se il caricamento fallisce il menu compare senza animazione. Con movimento ridotto: dissolvenza di 120 ms |
| Etichetta della voce (`tooltip-voce`) | passaggio (dopo 300 ms) o focus su una voce di `NavDesktop` | entra da −6 px in orizzontale con opacità 0 → 1 in 160 ms `ease-standard`; esce in 120 ms `ease-exit`. Con movimento ridotto compare e sparisce all'istante |
| Voce della barra (`barra-voce`) | cambio della voce attiva in `BarraNav` | la vecchia voce si stringe e la nuova si allarga insieme: `grid-template-columns` (0fr ↔ 1fr), `padding`, `background-color` e `color` in 280 ms `ease-standard`; `opacity` del nome in 200 ms, con 60 ms di ritardo in entrata e nessuno in uscita. La pillola si ricentra da sola perché segue la larghezza del contenuto (nessuna `width` misurata in JavaScript). Con movimento ridotto nessuna transizione: lo stato cambia all'istante |
| Cambio di tema (`html.cambio-tema`) | cambio di tema o di luna | colori di fondo, testo e bordi in dissolvenza per 300 ms; nessuna transizione con movimento ridotto |
| Cursore, respiro, rimbalzo (`anim-cursore`, `anim-respira`, `anim-rimbalzo`) | editor, stati vuoti o offline, freccia dell'invito iOS | dettagli decorativi, disattivati con movimento ridotto |

I valori (durate ed easing) sono quelli dei token. La scheda «Movimento» del canvas mostra ogni easing dal vivo, rallentato 5×.

### 0.5 Regole di accessibilità comuni

- Contrasto ≥ 4,5:1 per tutto il testo (verificato sui token; vedi §1).
- Aree tattili ≥ 44×44 px: chip, icone, stelle e righe di elenco compresi.
- Gli stati del libro hanno sempre **icona + etichetta**, mai solo colore.
- Focus visibile: `outline: 3px solid var(--color-ambra); outline-offset: 2px` (`:focus-visible`).
- Ogni dialogo e foglio: `role="dialog"`/`alertdialog`, `aria-modal`, focus intrappolato, `Esc` chiude, il focus torna al pulsante che l'ha aperto.
- Toast: `role="status"` (informativi) o `role="alert"` (errori). Restano 5 s, la pausa scatta al passaggio del mouse o al focus, chiusura con `Esc`.
- Lingua: `<html lang="it">`.

### 0.6 Testi comuni

- Errore di rete generico (toast): «Non riusciamo a salvare. Controlla la connessione.» con azione «Riprova».
- Pulsante di ritorno: «Indietro» (aria-label). Chiudi: «Chiudi».

---

## 1. Design token (Tailwind CSS 4)

In `src/app/globals.css`. I font arrivano da `next/font/google` (Newsreader con asse `opsz`, Instrument Sans; Cormorant Garamond e Bodoni Moda con `preload: false`) e vengono esposti come variabili.

### 1.1 Temi «Luna»

Il tema è dato da due valori indipendenti, in `src/lib/tema.ts`:

- `tema`: `argento` | `raccolto` | `eclissi`. Predefinito **`raccolto`**: in Luna chiara è l'attuale «Carta & Ambra».
- `luna`: `chiara` | `scura` | `sistema`. Predefinito `sistema`, che segue `prefers-color-scheme` e si aggiorna quando il sistema cambia, senza ricaricare.

Si applicano su `<html data-tema="…" data-luna="chiara|scura">` (`sistema` è già risolto). Salvataggio:

1. **Locale:** cookie `readable-tema` con `{tema, luna}` (JSON), un anno, `SameSite=Lax`.
2. **Account:** colonne `profiles.tema` e `profiles.luna` (migrazione `20261217000000_temi_luna.sql`, con `grant update (tema, luna)`: le policy RLS già limitano l'aggiornamento alla propria riga). `useTema()` salva con debounce di 400 ms solo se c'è l'accesso. All'accesso, se cookie e account non coincidono vince l'account (`AllineaTema`, una volta per caricamento) e il cookie si aggiorna. Se la migrazione non c'è ancora, valgono il cookie e i predefiniti, senza errori.

**Nessun lampo del tema sbagliato.** Il layout radice scrive `data-tema="raccolto" data-luna="chiara"` e `suppressHydrationWarning` su `<html>`; uno script inline bloccante in testa al `<head>` (`SCRIPT_TEMA`) legge il cookie, risolve `sistema` con `matchMedia` e imposta i due attributi prima del primo paint. Il cookie non si legge nel layout lato server: con `cacheComponents` leggerlo lì renderebbe dinamica ogni pagina. Senza cookie si recupera la vecchia scelta (`localStorage` readable.tema: chiaro → chiara, scuro → scura). Le pagine pubbliche (landing, blog, articolo, login) seguono lo stesso cookie; chi non ce l'ha vede Raccolto con `sistema`. La redazione usa il tema dell'utente.

**Componenti del browser:** `<meta name="theme-color">` prende `--carta` del tema attivo (`SincroTema` lo aggiorna a ogni cambio). Manifest, favicon e icone PWA restano quelli di Raccolto.

**`useTema()`** (`src/ui/tema/useTema.ts`) restituisce `{tema, luna, lunaEffettiva, setTema, setLuna}`: stato condiviso (`useSyncExternalStore`), cookie, attributi di `<html>` con una dissolvenza dei colori di 300 ms (niente con movimento ridotto) e salvataggio sull'account.

### 1.2 Token

I valori grezzi cambiano per tema e luna; Tailwind li legge da `@theme` (`--color-carta: var(--carta)` …). `--luna`, `--luna-ombra` e `--alone` sono esposti con `@theme inline` come `--color-luna`, `--color-luna-ombra`, `--color-alone`. Senza attributi vale Raccolto · Luna chiara (`:root`).

```css
[data-tema="argento"][data-luna="chiara"] {
  --carta: #f2f1ee; --carta-alta: #fbfbf9; --carta-bassa: #e6e5e0;
  --legno: #d3d0c8; --legno-scuro: #a7a399; --parete: #e4e3dd;
  --inchiostro: #1b1e27; --inchiostro-2: #535866; --inchiostro-3: #676c79;
  --linea: #dad9d2; --linea-forte: #b9b8ae;
  --ambra: #3d5378; --ambra-hover: #2e4163; --ambra-tenue: #e1e6ef; --su-ambra: #f7f9fc;
  --luna: #7f8aa0; --luna-ombra: #e3e2dc; --alone: #ffffff;
}
[data-tema="argento"][data-luna="scura"] {
  --carta: #0e121c; --carta-alta: #161b28; --carta-bassa: #0a0d15;
  --legno: #2a3142; --legno-scuro: #1b2130; --parete: #121827;
  --inchiostro: #e8ebf1; --inchiostro-2: #aab1c0; --inchiostro-3: #8f97a8;
  --linea: #252c3c; --linea-forte: #3a4357;
  --ambra: #c3cfe4; --ambra-hover: #dbe3f1; --ambra-tenue: #232c3f; --su-ambra: #0e121c;
  --luna: #eef1f7; --luna-ombra: #1d2433; --alone: #c3cfe4;
}
:root, [data-tema="raccolto"][data-luna="chiara"] {
  --carta: #f8f3ea; --carta-alta: #fffdf8; --carta-bassa: #efe6d6;
  --legno: #d6c09f; --legno-scuro: #a98a63; --parete: #e9dcc6;
  --inchiostro: #221a14; --inchiostro-2: #5f5247; --inchiostro-3: #74665a;
  --linea: #e3d7c4; --linea-forte: #c9b597;
  --ambra: #9a4a12; --ambra-hover: #7d3a0c; --ambra-tenue: #f4e4d0; --su-ambra: #fffaf3;
  --luna: #c98a2b; --luna-ombra: #ede2cf; --alone: #f3c97c;
}
[data-tema="raccolto"][data-luna="scura"] {
  --carta: #1a1418; --carta-alta: #241c22; --carta-bassa: #120e11;
  --legno: #4a3530; --legno-scuro: #31231f; --parete: #1f181d;
  --inchiostro: #f4e9dc; --inchiostro-2: #c9b8a8; --inchiostro-3: #ab9a8b;
  --linea: #3a2d33; --linea-forte: #554450;
  --ambra: #f0a85e; --ambra-hover: #f6bd80; --ambra-tenue: #3e2a1e; --su-ambra: #1c1009;
  --luna: #f6d39a; --luna-ombra: #33262c; --alone: #f0a85e;
}
[data-tema="eclissi"][data-luna="chiara"] {
  --carta: #f0ece3; --carta-alta: #faf8f3; --carta-bassa: #e5dfd2;
  --legno: #cfc6b5; --legno-scuro: #9e9381; --parete: #e2dccf;
  --inchiostro: #111111; --inchiostro-2: #4a4744; --inchiostro-3: #605d58;
  --linea: #d6cfc1; --linea-forte: #b0a794;
  --ambra: #a8321f; --ambra-hover: #8a2716; --ambra-tenue: #f3dfd8; --su-ambra: #fff8f4;
  --luna: #111111; --luna-ombra: #e5dfd2; --alone: #a8321f;
}
[data-tema="eclissi"][data-luna="scura"] {
  --carta: #0b0b0c; --carta-alta: #161618; --carta-bassa: #060607;
  --legno: #2a2826; --legno-scuro: #1a1918; --parete: #121213;
  --inchiostro: #f1ece2; --inchiostro-2: #b5afa5; --inchiostro-3: #9a948a;
  --linea: #262628; --linea-forte: #3b3b3e;
  --ambra: #ff7a55; --ambra-hover: #ff9677; --ambra-tenue: #3a1a12; --su-ambra: #160805;
  --luna: #f1ece2; --luna-ombra: #1e1e20; --alone: #ff7a55;
}
```

Uguali per tutti i temi:

- **stati del libro:** «sto leggendo» = `--ambra` del tema (e `--ambra-tenue`); da leggere `#33507a`/`#e3eaf4`, letto `#2f6b4f`/`#e2efe7`, abbandonato `#5f574f`/`#ebe6e0`, errore `#b42318`/`#fbe9e6`. In Luna scura (`[data-luna="scura"]`): da leggere `#9db9e3`/`#1e2a3b`, letto `#86c8a5`/`#18301f`, abbandonato `#b3a89c`/`#2b2520`, errore `#ff9b8c`/`#3a1813`, più `color-scheme: dark`;
- **ombre:** in chiaro `0 1px 2px rgb(60 40 20 / .08), 0 1px 1px rgb(60 40 20 / .04)` · `0 6px 16px rgb(60 40 20 / .10), 0 1px 3px rgb(60 40 20 / .08)` · `0 24px 48px rgb(50 30 10 / .22), 0 6px 14px rgb(50 30 10 / .12)`; in Luna scura `0 1px 2px rgb(0 0 0 / .4)` · `0 6px 16px rgb(0 0 0 / .45)` · `0 24px 48px rgb(0 0 0 / .6)`;
- **tinte dei libri senza copertina** (Ceralacca `#8e2f25`, Bottiglia `#2f5d50`, Notte `#263a5c`, Senape `#b8862b`, Prugna `#5b3a5e`, Salvia `#7d8c6a`, Terracotta `#a3542f`, Inchiostro `#2b2b33`);
- **tipografia di testo e interfaccia** (Instrument Sans), scala dei testi, raggi `xs 4 · sm 8 · m 12 · lg 20 · xl 28`, spazi e movimento (§0.4);
- **pulsanti a pillola:** tutto ciò che si preme (pulsanti, link a forma di pulsante, chip, selettori, voci di navigazione, celle di `Segmented`) usa `--radius-pulsante` (pieno) in **tutti** i temi, anche in Eclissi; i gruppi di pulsanti (`Segmented`, schede di accesso) usano `--radius-gruppo` (26 px = mezza cella da 44 + 4 di padding). Campi, schede, fogli, menu e avvisi usano i raggi del tema. Le righe dentro un menu o un elenco restano rettangoli arrotondati (sm).

**Titoli (`--font-serif`) per tema:**

- Argento: Cormorant Garamond 600 (500 in corsivo), titoli più grandi del 12 % perché l'altezza della x è bassa: display 45, h1 36, h2 27, h3 22 px;
- Raccolto: Newsreader, come prima;
- Eclissi: Bodoni Moda 500 (asse `opsz` automatico), h1 31 px; angoli più stretti (`--radius-m: 8px; --radius-lg: 12px`, schede `.scheda` con raggio 8).

Il testo degli articoli (`.prosa`) resta in Newsreader in tutti i temi; i suoi titoli seguono il tema. Il font di un tema non attivo non si scarica finché il tema non viene scelto.

La variante `dark:` di Tailwind vale per `[data-luna="scura"]`.

**Contrasto:** `npm run contrasto` (`scripts/contrasto-temi.mjs`) legge i 6 blocchi e verifica testo (inchiostro, inchiostro‑2, inchiostro‑3) su fondo e superficie ≥ 4,5:1 e accento su fondo ≥ 3:1. Tutti i 6 casi passano senza correzioni: il minimo è inchiostro‑3 su carta in Argento chiaro (4,65:1); l'accento usato come testo e il testo sui pulsanti ambra superano comunque 4,5:1 ovunque.

Spaziature: si usa la scala standard di Tailwind, a base 4 (`1`=4 px … `18`=72 px).

---

## 2. Componenti di base (riassunto)

| Componente | Specifica |
|---|---|
| `Logo` | «Lo scaffale»: tre dorsi su un ripiano, quello centrale ambra con il segnalibro, quello a destra appoggiato di traverso (14°). `variant` `full` (marchio + «Read*able*») o `mark`; `size` = font-size della scritta (default 24 px; per `mark` è il lato). Marchio SVG `viewBox 0 0 64 64` colorato con i token (`inchiostro`, `ambra`, `carta`), quindi segue il tema scuro; largo e alto `1.15em`, spostato di −0,06em, spazio `0.32em` dalla scritta. Scritta Newsreader 600, −0,02em: «Read» inchiostro, «able» corsivo 500 ambra, senza spazio in mezzo e con colori espliciti (mai quelli dei link). Marchio `aria-hidden`; il componente ha nome accessibile «Readable» (o `title`). Usato in `AppNav` (link «Readable, vai alla tua libreria»), header e footer pubblici, `/login`, redazione, 404, offline, reimposta password. | **Tacca per tema** sul dorso ambra (la sceglie il CSS da `html[data-tema]`): Argento cerchio pieno r 3,6 in (30,5; 19); Raccolto falce `M31 14.5a5 5 0 1 0 0 10a6.2 6.2 0 1 1 0-10z`; Eclissi cerchio r 3,4 con anello di 1 px ambra; tutte in `--carta`. Favicon e icone PWA restano quelle di Raccolto.
| `Button` | varianti `primario` (ambra, testo su‑ambra), `secondario` (carta‑alta, bordo 1,5 px linea‑forte), `testo`, `pericolo` (bordo e testo errore). Altezza 48 (`piccolo` 44), **raggio pieno** (`rounded-pulsante`), Instrument Sans 600 16/15 px, icona 20 px, gap 8. Stato `loading`: spinner 18 px + `aria-busy`, disattivato. |
| `IconButton` | 44×44, raggio pieno, icona 24, `aria-label` obbligatoria. Variante `pieno` con fondo carta‑alta e ombra 1. |
| `TextField` / `PasswordField` / `TextArea` | etichetta sopra (14/20 600), campo h 48, raggio 12, bordo 1,5 px. Focus: bordo ambra + anello 3 px ambra‑tenue. Errore: bordo errore, messaggio con icona sotto, `aria-invalid` e `aria-describedby`. La password ha il pulsante «Mostra password» (occhio, 44×44). |
| `Chip` | h 44, raggio pieno, bordo 1,5 px. `aria-pressed` per i filtri; selezionato = inchiostro pieno con spunta. Contatore opzionale (`conta`, cifre tabellari). |
| `StatusBadge` | h 28, icona 14 + etichetta: Sto leggendo (libro aperto), Da leggere (segnalibro), Letto (spunta nel cerchio), Abbandonato (trattino nel cerchio). |
| `Segmented` | `radiogroup` o `tablist`, celle ≥ 44 a pillola dentro un contenitore carta‑bassa con raggio `--radius-gruppo` (26 px), selezionata con fondo carta‑alta e ombra 1. |
| `BarraNav` (sostituisce la vecchia pillola con le etichette sotto le icone) | `src/ui/BarraNav.tsx`, solo sotto 768 px (`md:hidden`); variante «Etichetta sulla voce attiva». `<nav aria-label="Navigazione principale">`, pillola flottante centrata: `position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(22px + env(safe-area-inset-bottom)); z-index: 40`, larga quanto il contenuto (`width: max-content`, max `100vw − 24px`), alta **60 px**, padding 6, gap 4, raggio 30. Fondo `color-mix(in oklab, carta‑alta 84 %, transparent)` con `backdrop-filter: blur(16px) saturate(1.4)` (anche `-webkit-`), pieno carta‑alta se il filtro non è supportato; bordo 1 px linea; ombra `0 10px 30px rgb(60 40 20 / .18), 0 2px 6px rgb(60 40 20 / .08)` in Luna chiara, `0 10px 30px rgb(0 0 0 / .5), 0 2px 6px rgb(0 0 0 / .3)` in Luna scura. Voci: Libreria, Statistiche, **+**, Consigli, Blog; icone 24 px, tratto 1,75. Voce inattiva: link alto 48, largo almeno 48, padding `0 12px`, raggio 24, inchiostro‑2, solo icona; hover carta‑bassa. Voce attiva: fondo inchiostro, testo e icona carta, padding `0 16px 0 14px`, nome a 8 px dall'icona in Instrument Sans 14 semibold senza andare a capo, `aria-current="page"`. Il nome è **sempre nel DOM** (`.barra-voce-nome` a griglia: colonna `0fr` e `opacity: 0` sulle inattive, `1fr` e `opacity: 1` sull'attiva; mai `display: none`), quindi i link non hanno `aria-label`, tranne il «+»: cerchio di 48 px ambra, icona 26 su‑ambra, ombra `0 6px 14px` dell'accento al 30 %, `aria-label="Aggiungi un libro"`, apre `/aggiungi`. Voce attiva dal primo segmento del percorso (`/libreria` e `/libro/…` → Libreria, `/statistiche`, `/consigli`, `/blog` e `/blog/…`). Nascosta nel flusso di aggiunta (`/aggiungi…`, anteprima 3D e posizionamento compresi) e in modalità riordina (`html[data-riordina]`); onboarding, login e redazione non la includono; nel dettaglio libro resta visibile con Libreria attiva. Pressione lunga (500 ms) su una voce inattiva: etichetta sopra la barra (pillola inchiostro/carta, 13 px, `role="tooltip"` collegata con `aria-describedby`) che sparisce dopo 1,5 s o al rilascio e non apre la pagina. Focus: `outline: 3px solid ambra`, offset 3 px. Contrasto (controllato da `npm run contrasto` nei 6 casi): icone inattive sul fondo della barra sopra gli scaffali ≥ 5:1, nome attivo su inchiostro ≥ 14,7:1. Le pagine con la barra hanno `padding-top: calc(var(--alto-mobile) + env(safe-area-inset-top))` con `--alto-mobile: 84px` in `globals.css` (header ben staccato dalla barra di stato: con l'app installata su iPhone la barra di stato è opaca e la zona sicura vale 0); luna e avatar dell'angolo stanno a `--alto-mobile − 6px`, centrati sul titolo; il dettaglio libro risale dello stesso valore per portare il 3D in cima e `padding-bottom: calc(100px + env(safe-area-inset-bottom))`; i pulsanti flottanti di pagina (toast, «Registra una sessione», menu della pila) stanno a `calc(94px + env(safe-area-inset-bottom))` (60 + 22 + 12). | **Persistente:** `BarraNav`, luna e profilo sono nel layout radice (`NavigazioneLettore`, solo con l'accesso fatto e nelle pagine del lettore: sezioni dell'app e Blog), così passando dal Blog (che ha un layout suo) alle altre sezioni non si smontano: la barra anima il cambio di voce e l'avatar non ricompare in ritardo.
| `NavDesktop` (sostituisce `AppNav` e la pillola profilo in alto a destra) | `src/ui/desktop/NavDesktop.tsx`, solo da 768 px: tre elementi fratelli `position: fixed`, `z-index: 40`, lungo il bordo sinistro. **Logo** in alto (`top: 30px; left: 32px`, `Logo` a 27 px, link «Readable, vai alla tua libreria»; in redazione con il badge «Redazione» accanto). **Pillola** al centro: `<nav aria-label="Navigazione principale">`, `left: 24px; top: max(50%, 236px); transform: translateY(-50%)` (sempre ad almeno 24 px da logo e avatar, anche a 600 px di altezza), larga 64, padding 8, gap 6, raggio 32, vetro `.vetro-desktop` (carta‑alta all'84 % con `backdrop-filter: blur(16px) saturate(1.4)`, pieno carta‑alta senza supporto; bordo linea; ombra `0 10px 30px rgb(60 40 20 / .16), 0 2px 6px rgb(60 40 20 / .07)` in Luna chiara, `0 10px 30px rgb(0 0 0 / .5), 0 2px 6px rgb(0 0 0 / .3)` in Luna scura). Voci come la barra mobile: Libreria, Statistiche, **+**, Consigli, Blog; link tondi 48×48 con icona 24 inchiostro‑2, hover carta‑bassa (180 ms `ease-standard`); attiva = disco inchiostro con icona carta e `aria-current="page"`; il + è un disco ambra di 48 con icona 26 su‑ambra, ombra dell'accento al 30 %, margine verticale 4, `aria-label="Aggiungi un libro"`. Il nome di ogni voce è sempre nel DOM (`sr-only`). Focus: outline 3 px ambra con offset 3 px. **Etichetta** (`role="tooltip"`, collegata con `aria-describedby`): a destra della voce a 18 px dal bordo della pillola, pillola inchiostro/carta 13 px semibold, padding `8px 12px`, ombra 2, freccina di 8 px; compare dopo 300 ms al passaggio (non se il puntatore è fermo da prima del caricamento) e subito al focus da tastiera, si chiude con Esc o quando puntatore e focus lasciano la voce, `pointer-events: none`. **Profilo** in basso: `left: 24px; bottom: 24px`, cerchio di 64 nello stesso vetro, avatar di 48 con le iniziali serif 16 px ambra su ambra‑tenue; a menu aperto anello di 3 px ambra‑tenue. Il menu (`MenuProfilo` con `direzione="su"`) si apre verso l'alto: `left: 24px; bottom: 104px`, largo 240. Voce attiva con `voceAttiva` di `src/lib/navigazione.ts`, la stessa di `BarraNav`. Nascosta sotto 768 px, nel flusso di aggiunta, in Riordina (`html[data-riordina]`) e nell'editor della redazione. **Redazione** (`NavRedazioneDesktop`): I miei articoli, Approvazioni (solo admin, contatore in un pallino ambra di 18 px in alto a destra della voce), + per un nuovo articolo, poi una linea di 1 px linea larga 32 e «Torna alla libreria». |
| `ProfiloAngolo` | `src/ui/ProfiloAngolo.tsx`, **solo sotto 768 px**: avatar tondo di 44 px nell'intestazione delle sezioni principali (con `PulsanteLuna` a sinistra), `<button aria-haspopup="menu" aria-expanded aria-label="Profilo e impostazioni, {nome}">` che apre `MenuProfilo` sotto di sé (`direzione="giu"`). I titoli delle sezioni hanno `spazio-angolo` (`padding-right: 104px` sotto 768 px). Da 768 px il profilo è in basso a sinistra in `NavDesktop`. |
| `MenuProfilo` | `src/ui/MenuProfilo.tsx`, sotto la pillola (desktop) o l'avatar (mobile), allineato a destra. Largo 272, carta‑alta, bordo linea, raggio 20, ombra 3, padding 8; entra come una goccia che cade dal pulsante e si apre su una molla, esce tornando goccia (anime.js, §0.4). Contenuto: testata (avatar 40, nome, email in didascalia) · «Profilo» (`/profilo`) · «Impostazioni» (`/profilo/impostazioni`) · separatore · riga «Tema» (occhiello e stato «Luna chiara»/«Luna scura» a sinistra, `InterruttoreLuna` a destra) · gruppo «Scegli il tema» (`role="group"`): Argento, Raccolto, Eclissi come `menuitemradio` con `aria-checked` (in un `menu` non sono ammessi pulsanti con `aria-pressed`), ognuno con `TondoTema`; quello attivo ha bordo e alone ambra · separatore · «Esci» (`signOut` e redirect a `/`). `role="menu"` con voci `menuitem`, `menuitemcheckbox` e `menuitemradio` (≥ 44 px); frecce su/giù, Home/Fine tra le voci, Esc chiude e riporta il focus al pulsante, Tab o clic fuori chiudono; all'apertura il focus va alla prima voce. | Prop `direzione`: `giu` (mobile) sotto l'avatar, allineato a destra, largo 272; `su` (desktop) sopra l'avatar in basso a sinistra, largo 240, e la goccia sale invece di cadere.
| `LunaFase` | `src/ui/luna/LunaFase.tsx`, `{frazione 0–1, size?, anello?}`. SVG di una luna crescente illuminata a destra: disco `--luna-ombra` con bordo sottile (`--luna` al 45 %), parte illuminata `--luna` = semicerchio destro + terminatore ellittico con `rx = r·|1−2f|` (sweep 0 se f < 0,5, 1 se f ≥ 0,5); f ≥ 0,995 cerchio pieno, f ≤ 0,005 niente. Sempre `aria-hidden`. |
| `AvanzamentoLuna` | `LunaFase` di 40 px dentro `role="progressbar"` con `aria-valuenow` (percentuale), `aria-valuemin=0`, `aria-valuemax=100`, `aria-label="Avanzamento"`. Sostituisce la barra nella scheda «Sto leggendo» (libreria mobile e desktop, con «pag. 142 di 312 · 46%» sotto il titolo) e nel dettaglio libro. |
| `DodiciLune` | obiettivo dell'anno: riga di 12 lune da 20 px con l'iniziale del mese sotto (inchiostro se piena, inchiostro‑3 se no). Una luna è piena quando il mese arriva a `obiettivo/12` libri arrotondato per eccesso (con 24 ne servono 2), altrimenti mostra la frazione. In alto a destra «19 di 24» con il numero in serif H3. Il gruppo è `role="img"` con un `aria-label` che spiega la regola; sotto, una tabella `sr-only` con i libri per mese. Libreria desktop e Statistiche. |
| `InterruttoreLuna` | `button role="switch" aria-checked` (vero = Luna scura), `aria-label="Luna scura"`; nel menu del profilo `role="menuitemcheckbox"`. 68 × 38, raggio pieno, fondo carta‑bassa, bordo linea. Pomello: disco di 28 px `--luna` con alone `--alone` al 50 %. Luna chiara: pomello a sinistra, luna piena. Luna scura: pomello a destra, un disco d'ombra `#1d2640` lo copre lasciando una falce, il fondo diventa un cielo (`#0f1424 → #1d2640`) con tre stelle di 1 px. 280 ms `ease-standard` (§0.4). Clic o Spazio alternano e impostano `luna` esplicitamente (non più `sistema`). L'aspetto segue `html[data-luna]`, quindi è giusto già al primo paint. |
| `PulsanteLuna` | solo mobile, nell'intestazione delle sezioni a sinistra dell'avatar: pulsante tondo di 44 px con `LunaFase` di 22 px, piena in Luna chiara e falce (0,18) in Luna scura. `aria-label` «Passa a Luna scura» / «Passa a Luna chiara». Su desktop il cambio sta solo nel menu del profilo. |
| Parete di notte (`Vano`, `ShelfRow`) | classe `.parete-luna`. Luna chiara: solo un alone di `--alone` al 45 % in alto a destra (86 %/16 %, raggio 26 %). Luna scura, tutti i temi: alone al 30 %, 7 stelle di 1–1,4 px in bianco al 40–75 % in posizioni fisse (gradienti radiali nel `background`, non elementi DOM), parete scurita del 30 % in alto; in alto a destra, dietro i libri, una luna di 22 px `--luna` con alone `--alone` al 45 % (`anim-sorge`); il bordo alto dell'asse prende un riflesso `color-mix(--legno 55 %, --alone 45 %)`. Eclissi: la luna è un disco nero con corona `--alone` (anello 1,5 px + alone), visibile anche in Luna chiara; in Luna scura parete nero pieno (`#050505 → --parete`), senza stelle. |
| `AnteprimaTema` / `TondoTema` | anteprime dei temi con i colori presi dai token del tema mostrato (ogni pezzo ha i suoi `data-tema`/`data-luna`). `TondoTema`: 28 px diviso a metà (fondo chiaro / fondo scuro), punto di 12 px dell'accento chiaro con anello dell'accento scuro. `AnteprimaTema`: Luna chiara e Luna scura affiancate, ognuna con un vano, tre dorsi, la luna e due righe di testo. |
| `BookCover` | rapporto 2:3, raggio 3/6/6/3, ombra 2, filo d'ombra al 4 % dal bordo sinistro (cerniera). Usa `copertina_grande` se c'è, altrimenti `miniatura` (vedi sotto), altrimenti `PlainCover`. |
| `PlainCover` | fondo `tinta-N`; titolo in Newsreader 600 al 14 % della larghezza, filetto di 2 px largo il 28 %, autore in maiuscoletto Instrument Sans 600 al 7,5 %. Padding in proporzione alla larghezza (14/10/12/16 %). |
| `BookSpine` | vedi §8. Testo dal basso verso l'alto (convenzione italiana). |
| `RatingStars` | voto con **mezze stelle**: un solo controllo `role="slider"` (`aria-valuemin` 0,5, `aria-valuemax` 5, `aria-valuetext` «3,5 stelle» / «mezza stella» / «nessun voto»), largo 5 × 44 px (stella 28). **Tocchi sulla stessa stella:** il primo mette il voto pieno, il secondo il mezzo voto, il terzo di nuovo il pieno (il tocco non toglie mai il voto); una stella diversa riparte dal pieno. Accanto, il voto in cifre («3,5», con `mostraValore`) e il pulsante **«−»** (44×44, `aria-label="Togli il voto"`) che c'è solo quando c'è un voto. Tastiera: frecce ±0,5, Home 0,5, Fine 5, Canc/Backspace tolgono il voto. Sotto l'aiuto «Tocca di nuovo la stessa stella per il mezzo voto.». La mezza stella è la stella piena ritagliata a metà sopra quella vuota. Variante sola lettura 14 px con `role="img" aria-label="Voto 3,5 su 5"`. Nel database `user_books.rating` è `numeric(2,1)` tra 0,5 e 5 a mezzi punti. |
| `TimedNotice` | popup a tempo in alto (§4): `role="status"`, barra di 4 px che si consuma in `durationMs` (default 6000), pausa con mouse sopra o focus dentro, `Esc` chiude, non sposta il focus. Props `title`, `children`, `durationMs`, `tone` (`success` · `info`), `onExpire`, `onClose`. |
| `Toast` | in basso, sopra `BarraNav` (bottom `calc(94px + env(safe-area-inset-bottom))` su mobile), max‑width 420. Fondo inchiostro, testo carta; errore con fondo errore. Entra dal basso (200 ms, ease-standard). |
| `Sheet` | foglio dal basso, raggio 24 in alto, maniglia 40×5, velo `rgb(25 15 5 / .45)`. Entra in 320 ms, si chiude con trascinamento verso il basso oltre il 30 % o con velocità > 0,5 px/ms. Da 768 px diventa un `Dialog` centrato largo 480. |
| `Skeleton` | fondo carta‑bassa con riflesso che scorre (1,4 s). Sempre con un testo `role="status"` nascosto, per esempio «Caricamento della libreria». |

**Copertine solo miniatura** (≤ 200 px): mai ingrandite oltre 2× la dimensione nativa. Se lo spazio è più grande, la miniatura va centrata su una lastra 2:3 del suo colore dominante al 30 % su carta‑bassa, con raggio 6. `next/image` usa `sizes` corretti e `unoptimized` solo per gli URL esterni non consentiti. Gli host Google Books e Open Library vanno aggiunti in `images.remotePatterns`.

---

## 3. Landing · `/`

- **Accesso:** pubblico. Con sessione attiva → redirect a `/libreria`.
- **Struttura:** `PublicHeader` (marchio, Blog, Accedi, Registrati) → `Hero` (occhiello, titolo, testo, CTA «Crea la tua libreria» → `/login?scheda=registrati`, CTA secondaria «Leggi il blog» → `/blog`, visual con `BookModel3D` statico o immagine + `Shelf` decorativo) → `HowItWorks` (3 passi) → `StatsTeaser` (scheda con dati d'esempio etichettati come tali) → `BlogTeaser` (ultimi 3 articoli pubblicati) → `FinalCta` → `PublicFooter`.
- **Testi:**
  - occhiello «La tua libreria personale · gratis»;
  - H1 «Ogni libro che ami, al suo posto.»;
  - testo «Aggiungi un libro con l'ISBN o il codice a barre, guardalo in 3D e mettilo nel punto esatto dello scaffale. Poi scopri quanto leggi, e cosa leggere dopo.»;
  - passi «Inserisci l'ISBN o scansiona» / «Guardalo da ogni lato» / «Mettilo dove vuoi tu» (descrizioni come nel canvas);
  - chiusura «Il primo scaffale si riempie con il libro che hai sul comodino.» + «Gratis, senza pubblicità. Funziona su iPhone, Android e computer.»
- **Dati:** ultimi 3 `articolo` con `stato = pubblicato`, ordinati per `data_pubblicazione` decrescente.
- **Stati:** se gli articoli non si caricano, la sezione blog si nasconde (nessun errore in pagina).
- **Responsive:** è una pagina fluida, max‑width 1240, padding `clamp(20px, 4vw, 64px)`. Il titolo usa `clamp(42px, 5.4vw, 76px)`. Le griglie usano `repeat(auto-fit, minmax(min(300px,100%),1fr))`. Sotto 900 px hero e visual vanno in colonna, con il visual sotto le CTA.
- **Accessibilità:** il visual 3D è decorativo (`aria-hidden`). Una sola CTA primaria per sezione. Rendering server per la SEO, con metadati `title` e `description` in italiano.

## 4. Accedi / Registrati · `/login`

- **Accesso:** pubblico; con sessione → `next` o `/libreria`.
- **Struttura:** `AuthCard`. Contiene il marchio, «La tua libreria ti aspetta.», un `Segmented` a schede (`tablist`) Accedi | Registrati sincronizzato con `?scheda=`, il form, il divisore «oppure», il pulsante «Continua con Google» e la nota legale.
- **Accedi:** Email, Password, link «Hai dimenticato la password?» (reset di Supabase: invia l'email e mostra un toast «Ti abbiamo scritto: apri il link per scegliere una nuova password.»), pulsante «Accedi».
- **Registrati:** Nome (aiuto «Lo vedrai nella tua libreria.») → `profilo.nome_visualizzato`, Email, Password (min 8), Ripeti la password, pulsante «Crea il tuo account».
- **Google:** `signInWithOAuth({ provider: 'google' })`. Il logo è quello ufficiale secondo le linee guida Google Identity (nel mockup c'è un segnaposto tratteggiato).
- **Validazione** (al blur e all'invio, messaggi sotto il campo):
  - «Inserisci un'email valida.»;
  - «Almeno 8 caratteri.»;
  - «Le due password non coincidono.»;
  - «Scrivi il tuo nome.»
- **Stati:**
  - caricamento: pulsante con spinner, «Accesso in corso…» o «Creazione dell'account…», campi disattivati;
  - errore credenziali: avviso in cima al form, `role="alert"`, «Email o password non corretti. Riprova o reimposta la password.»;
  - email già registrata: «Esiste già un account con questa email. Accedi.»;
  - **account creato (popup a tempo, non una schermata):** dopo «Crea il tuo account» compare in alto un popup (`role="status"`, `aria-live="polite"`, margini 12 px, raggio 18, ombra 3) con icona di spunta verde, «Account creato» e «Ti abbiamo scritto a {email}: apri il link per confermare.», più il pulsante «Chiudi». In basso ha una barra di 4 px (colore `letto`) che si consuma da sinistra a destra in **6 s** (lineare). Allo scadere il popup esce verso l'alto (240 ms, `ease-exit`) e non resta: il form passa alla scheda «Accedi» con l'email già compilata. Sopra i campi compare una nota fissa e discreta (fondo letto‑tenue): «Conferma l'email che ti abbiamo mandato, poi accedi. Invia di nuovo», con «Invia di nuovo» disattivato per 60 s dopo l'invio. Il timer si mette in pausa al passaggio del mouse o al focus sul popup (WCAG 2.2.1). Entrata: translateY −130 %→0 in 320 ms, `ease-standard`. Con movimento ridotto: niente scorrimento, il popup appare e sparisce in dissolvenza (120 ms) e la barra resta come indicatore statico del tempo. Se la conferma email è disattivata in Supabase, allo scadere si va direttamente a `/onboarding`.
- **Cambio scheda Accedi ↔ Registrati (animato):**
  - l'indicatore della scheda attiva (la «pillola» carta‑alta dentro il segmentato) scorre sotto l'etichetta nuova: translateX, 280 ms, `ease-standard`; il colore delle etichette passa da inchiostro‑2 a inchiostro;
  - i due form sono sovrapposti in un contenitore che anima l'altezza da quella di Accedi (~284 px) a quella di Registrati (~430 px) in 280 ms, `ease-standard`;
  - il form che esce scivola di 32 px verso il lato della scheda che lasci e svanisce (opacità 200 ms); quello che entra arriva dal lato opposto: da destra quando vai su Registrati, da sinistra quando torni su Accedi;
  - il form nascosto ha `aria-hidden="true"` e `visibility: hidden` alla fine della transizione, così non riceve il focus; il focus va sul primo campo del form nuovo;
  - l'URL si aggiorna con `router.replace('?scheda=…')` senza scroll;
  - con movimento ridotto: cambio istantaneo, senza scorrimento né animazione dell'altezza.
- **Responsive:** colonna max 400 px centrata; da 1024 px è una card su carta‑alta con un'illustrazione di scaffale a sinistra (opzionale).
- **Accessibilità:** `autocomplete` corretti (`email`, `current-password`, `new-password`, `name`). Gli errori sono annunciati e il focus va sul primo campo in errore.

## 5. Blog · `/blog`

- **Accesso:** pubblico. La navigazione dell'app (`AppNav`) compare solo per gli utenti autenticati; i visitatori vedono `PublicHeader`.
- **Struttura:** titolo «Blog» + «Dalla redazione di Readable» → `FilterChips` dei generi (Tutti + generi presenti negli articoli pubblicati, scorrimento orizzontale) → primo articolo come `ArticleCard` grande → gli altri come righe (`ArticleRow`: immagine 96×112, occhiello genere, titolo serif 18/23, data · minuti).
- **Dati:** `articolo` pubblicati, ordine `data_pubblicazione` decrescente, filtro `?genere=` (in URL, condivisibile). Paginazione a 12 con «Carica altri articoli».
- **Interazioni:** il chip cambia l'URL con `router.replace` (senza scroll in cima) e i risultati si dissolvono in 200 ms.
- **Stati:**
  - caricamento: scheletro della card grande e di 3 righe;
  - vuoto per filtro: «Ancora nessun articolo su {genere}», testo «La redazione ci sta lavorando. Intanto, ecco tutto il resto.», pulsante «Mostra tutti gli articoli»;
  - vuoto assoluto: «Il blog sta per aprire» / «I primi articoli arrivano a breve.»;
  - errore: «Il blog non si è caricato» / «Controlla la connessione e riprova. Gli articoli che hai già aperto restano leggibili offline.» + «Riprova».
- **Responsive:** da 768 px griglia `auto-fit` di card (min 320); da 1024 px max‑width 1180.
- **Accessibilità:** chip con `aria-pressed`; ogni card è un unico link con il titolo come nome accessibile.

## 6. Articolo · `/blog/[slug]`

- **Accesso:** pubblico (solo `pubblicato`; altrimenti 404).
- **Struttura:** `PublicHeader` (o navigazione dell'app se autenticato) → «Tutti gli articoli» → header (occhiello «{genere} · {N} minuti di lettura», «1 minuto di lettura» al singolare, H1 serif `clamp(32px,4.6vw,60px)` con sillabazione e a capo delle parole lunghe, sommario 21/32, autore · data) → copertina 16:7 (raggio 20) → corpo e colonna «Libri citati».
- **Corpo:** max 680 px, `text-lettura` (19/31, Newsreader in tutti i temi), H2 serif 24 e H3 serif 20 (serif del tema); indirizzi e parole lunghissime vanno a capo (`overflow-wrap: anywhere`). Copertina 16:9 sotto i 768 px, 16:7 sopra. Componente `VistaArticolo`, condiviso con i modelli. Dentro il testo, i libri citati sono `CitedBookCard` (copertina 64, titolo, autore · pagine, pulsante).
- **Pulsante libro citato:**
  - «Aggiungi alla libreria» porta il visitatore anonimo a `/login?next=/blog/{slug}`;
  - l'utente autenticato apre `/aggiungi/{isbn}`, cioè l'anteprima 3D con lo stato «Da leggere» preselezionato;
  - se il libro è già in libreria: pulsante secondario verde «Nella libreria» con spunta, che porta a `/libro/[id]` (`aria-label="Già nella tua libreria: apri"`).
- **Dati:** articolo, autore (`nome_visualizzato`), `libri_citati` → `libro` + eventuale `libro_utente` dell'utente.
- **Stati:** caricamento: scheletro del titolo e di 6 righe; errore: `ErrorState` «Questo articolo non si è caricato» + «Riprova»; slug inesistente → pagina 404.
- **Responsive:** da 1024 px «Libri citati» è una colonna a destra (flex 1 1 300, sticky top 24); sotto, va in coda all'articolo. Le card citate nel testo restano sempre.
- **Accessibilità:** `<article>`, gerarchia H1/H2 corretta, `alt` sulla copertina dal titolo dell'articolo.
- **Commenti · sotto l'articolo (`SezioneCommenti` in `src/modules/blog/components/Commenti.tsx`):** sezione `#commenti` larga quanto il testo (680 px), 64 px sotto l'articolo con un filetto sopra; titolo «Commenti {n}». Commenti dal più vecchio (al massimo 200): avatar con iniziali di 40 px, nome in grassetto, pillola «Redazione» (ambra su ambra‑tenue) se l'autore era editor o admin quando ha scritto, «3 ore fa» (calcolato nel browser; dal server arriva la data), testo semplice con gli a capo (`white-space: pre-line`, niente HTML né link cliccabili). «Elimina» sui propri commenti (e su tutti per l'admin) con conferma sul posto («Eliminare il commento?» · «Sì, elimina» · «Annulla»). Sotto, per chi ha un account, il modulo «Scrivi un commento» (al massimo 1000 caratteri, contatore negli ultimi 200, «Pubblica»; errori sotto il campo, «Commento pubblicato.» annunciato); senza account, «Accedi per commentare» che torna all'articolo. Dati: tabella `post_comments` (migrazione `20261220000000_commenti.sql`): lettura per tutti sugli articoli pubblicati, scrittura per chi ha un account, cancellazione dei propri o dell'admin, nessuna modifica; un trigger mette autore, firma dal profilo (`display_name`, «Lettore» se vuoto) e un limite di 5 commenti al minuto. Azioni `aggiungiCommento` ed `eliminaCommento` in `src/modules/blog/actions.ts`.
- **Modelli di prova · `/blog/modello` e `/blog/modello/[tipo]`:** solo editor e admin (link «Modelli di pagina» nella redazione), `noindex`, mai nel database né nell'elenco del blog. Quattro modelli in `src/modules/blog/modelli.ts` per controllare spazi e a capo in tutti i temi: «Completo» (copertina, sommario, H2/H3, elenchi puntati e numerati, citazione, link, tre libri citati di cui uno nel testo), «Titolo lunghissimo» (titolo, sommario e indirizzo senza spazi molto lunghi, senza copertina), «Breve» (due paragrafi), «Molti libri citati» (uno senza copertina e con titolo lungo).
- **Articoli di prova pubblicati · `supabase/prova/articoli-prova.sql`:** script da eseguire a mano nell'SQL Editor (non è una migrazione). Pubblica sei articoli con slug `prova-…` (lista con due libri citati, classici, fantascienza, gialli senza copertina, saggistica, nota breve senza sommario né copertina), con tag presi da `GENERI` dell'onboarding, così compaiono nell'elenco del Blog, nei filtri per genere e in Consigli. Rieseguibile (`on conflict (slug) do update`); si tolgono con `delete from public.posts where slug like 'prova-%';`. I libri citati compaiono solo se il loro ISBN è già nel catalogo.

## 7. Onboarding · `/onboarding`

- **Accesso:** utente autenticato senza `gusti`.
- **Struttura comune:** header con «Indietro» (passi 2–3), «Passo N di 3» (`id` per l'etichetta), «Salta» (testo, porta a `/libreria`), barra di avanzamento a 3 segmenti (`role="progressbar"`, valore 1–3). Il pulsante primario è fisso in basso, su sfumatura verso carta.
- **Passo 1 · «Cosa ti piace leggere?»:** sottotitolo «Scegli i generi che preferisci: ci servono per consigliarti libri e articoli.» Chip dei generi: Romance, Fantasy, Narrativa contemporanea, Gialli e thriller, Narrativa storica, Fantascienza, Classici, Young adult, Saggistica, Horror, Fumetti e graphic novel, Poesia. Sotto, il contatore «N scelti». «Continua» è sempre attivo; con 0 scelti passa comunque al passo 2.
- **Passo 2 · «Autori e libri che ami»:** sottotitolo «Ne bastano pochi. Puoi cambiarli dal profilo.» Campo «Cerca un autore o un titolo» (debounce 300 ms, min 2 caratteri; cerca nel catalogo locale e poi su Google Books). Gli «Autori preferiti» scelti diventano chip rimovibili («Rimuovi {nome}»). Risultati: righe autore («Aggiungi {nome} agli autori preferiti») e libro («Aggiungi {titolo} ai libri amati», che diventa una spunta verde con `aria-pressed="true"`).
- **Passo 3 · «Quanti libri vuoi leggere in un anno?»:** stepper − / + (min 1, max 365; tieni premuto per ripetere) con il numero in Newsreader 88 px ambra (`output`). Frase derivata: «Circa {n/12} al mese» o «Circa {n/52} a settimana» se ≥ 52. Scelte rapide 6/12/24/36/52. Default 24. Pulsante «Inizia: apri la tua libreria».
- **Salvataggio:** un'unica upsert di `gusti` alla fine, poi `/libreria`. Tra un passo e l'altro le scelte restano nello stato client e in `sessionStorage`.
- **Stati:**
  - ricerca in corso: «Cerco "{q}"…» + 4 righe scheletro;
  - nessun risultato: «Nessun risultato per "{q}". Prova con il cognome dell'autore o con una parola del titolo.»;
  - errore di salvataggio: avviso «Non siamo riusciti a salvare i tuoi gusti. Le scelte sono ancora qui: riprova.», il pulsante diventa «Riprova».
- **Animazioni:** cambio di passo con scorrimento orizzontale di 24 px + dissolvenza (320 ms, ease-standard); con movimento ridotto, solo dissolvenza.
- **Responsive:** colonna max 560 centrata; da 768 px il pulsante non è più fisso ma sotto il contenuto.
- **Accessibilità:** il cambio di passo sposta il focus sull'H1; lo stepper ha `aria-label` «Un libro in meno» / «Un libro in più».

---

## 8. La tua libreria · `/libreria` (schermata principale)

- **Accesso:** utente autenticato. Dopo l'accesso si arriva sempre qui.
- **Gerarchia:**

```
LibraryPage
├─ LibraryHeader      h1 «La tua libreria», «{N} libri · {S} scaffali», Avatar → /profilo
├─ StatusFilter       FilterChips: Tutti · Sto leggendo · Da leggere · Letti (contatori)
├─ ShelfToolbar       ShelfSelect «Tutti gli scaffali ▾» (listbox) · «Riordina» — riga `relative z-20`: la lista si apre sopra la scheda «Sto leggendo» e gli scaffali (ogni blocco di `anim-entra` è un livello a sé)
├─ NowReadingCard     un'unica card per il libro in lettura più recente (desktop: tutti, nella colonna)
├─ ShelfList
│   └─ Shelf × S      intestazione (nome h3, «{n} libri ›») + ShelfRow (dorsi) + Plank
├─ NewShelfButton     «+ Nuovo scaffale» (in fondo e nel menu)
└─ AppNav (≥ 768 px) · BarraNav (< 768 px)
```

- **Dati:** `scaffale` (ordine) + `libro_utente` (scaffale, posizione, stato) + `libro` (titolo, autori, pagine, altezza_cm, copertina/miniatura per il colore) + sessioni del libro in lettura (pagina attuale).
- **Dorsi (vista 2.5D, solo CSS, niente WebGL):**
  - altezza px = `altezza_cm × 10` (21 cm se manca o è fuori da 10–35 cm; 21 cm → 210 px). L'altezza arriva da Google Books (`dimensions.height` in cm, mm o pollici, letta da `altezzaCm` in `src/modules/libro/misure.ts`) o, se manca, da Open Library (`physical_dimensions` dell'edizione, `altezzaDaDimensioni`). Per i libri già salvati senza altezza, la libreria a pagina ferma chiama `completaAltezze` (6 libri per volta, al massimo 5 giri per visita): ogni libro cercato è segnato in `books.height_checked_at` (migrazione `20261219000000_altezze_libri.sql`), anche se le fonti non hanno la misura; se nessuna fonte risponde si riprova alla visita dopo. Quando trova altezze nuove la pagina si aggiorna;
  - larghezza px = `clamp(28, 10 + pagine × 0,07, 76)`; senza `pagine` vale 200. Il vano è alto 280 px (`ALTEZZA_VANO`: libri in piedi fino a 26 cm) e una pila non supera 260 px (`ALTEZZA_RIPIANO`);
  - colore: il dominante della copertina (§20), altrimenti `tinta-N`; testo chiaro o scuro per ≥ 4,5:1;
  - contenuto: titolo serif 600 14,5 px (16 px bold in Argento, classe `.titolo-dorso`, scalato con `--scala`), troncato con ellissi, e cognome del primo autore in maiuscoletto 10 px. `writing-mode: vertical-rl; transform: rotate(180deg)` (dal basso verso l'alto);
  - resa: ombre interne per il volume, ombra 0 1px; fila senza prospettiva (una `rotateX` deformerebbe i libri inclinati in trapezi: devono restare rettangoli appoggiati); parete del vano con gradiente e ombre interne; asse di legno alto 14 px con ombra sotto;
  - «Sto leggendo»: un punto di 6 px in alto sul dorso, più l'etichetta accessibile «, sto leggendo».
  - **Scaffali pieni, scorrimento orizzontale.** Uno scaffale contiene quanti libri vuoi: se i dorsi superano la larghezza visibile (su mobile ~12 libri), la fila scorre da destra a sinistra e viceversa.
    - il vano è il contenitore di scorrimento (`overflow-x: auto`, `overscroll-behavior-x: contain`, barra nascosta); la fila è `width: max-content; min-width: 100%`, nessuno snap;
    - ai due bordi, sfumature di 22 px nel colore della parete (pseudo‑elementi `position: sticky`), visibili solo sul lato dove c'è altro da scorrere;
    - sotto l'asse, un indicatore di posizione largo 56 × 4 px (traccia linea‑forte, cursore inchiostro‑2, larghezza = parte visibile), solo se lo scaffale trabocca;
    - a ogni apertura lo scaffale parte dall'inizio, tranne con `?evidenzia=` (scorre fino al libro, 320 ms, centrato);
    - desktop: al passaggio del mouse compaiono ai bordi due pulsanti tondi da 44 px «Scorri a sinistra» / «Scorri a destra» (scorrono dell'80 % della larghezza); Shift + rotella e il trackpad scorrono in orizzontale;
    - tastiera: il vano è focalizzabile (`tabindex="0"`, `aria-label="Libri dello scaffale {nome}, scorri in orizzontale"`), ←/→ spostano tra i dorsi e lo scaffale segue il focus (`scrollIntoView({ inline: 'nearest' })`).
- **Disposizioni dei libri** (artboard «Disposizioni dei libri» nel canvas). Ogni libro sta in uno di questi modi (vista 2.5D, solo CSS):

  | Disposizione | Valore | Resa |
  |---|---|---|
  | In piedi | `verticale` | dorso alto `altezza_cm × 10` px, largo `clamp(28, 10 + pagine × 0,07, 76)` px |
  | Inclinato | `inclinato` | dorso ruotato tra 8° e 16° (default 12°) verso sinistra o destra, perno sullo spigolo in basso dal lato in cui pende; occupa `w·cos θ + h·sin θ` |
  | Sdraiato | `sdraiato` | disteso sull'asse: largo quanto l'altezza del libro, alto quanto lo spessore; testo orizzontale (titolo a sinistra, cognome a destra) |
  | In pila | `pila` | 2–6 libri sdraiati uno sull'altro, sfalsamento fisso ±2–6 px per pila, altezza totale ≤ 178 px; **un solo posto** sullo scaffale |
  | In vetrina | `vetrina` | copertina 2:3 alta quanto il libro meno 4 px, `perspective(500px) rotateX(5deg)`, ombra sotto |

  - **Dati** (`user_books`): `disposizione` (default `verticale`), `inclinazione` (gradi con segno, negativi = sinistra, `null` = 12° a destra), `pila_id`, `pila_ordine` (0 = in cima). I libri di una pila hanno la stessa `position`; le posizioni sono numerate **per posto** (libro singolo o pila).
  - **RPC** (in transazione, con rinumerazione): `imposta_disposizione(libro_utente_id, disposizione, inclinazione)`, `impila(libro_utente_id, sopra_libro_utente_id)` (massimo 6 libri e altezza ≤ ripiano, errore `pila_piena`), `riordina_pila(pila_id, ordine uuid[])`, `sciogli_pila(pila_id)` (i libri tornano sdraiati uno accanto all'altro). `sposta_libro` accetta `p_tutta_la_pila` per spostare la pila intera; un libro spostato fuori da una pila torna in piedi, e una pila di un solo libro si scioglie.
  - **Regola dell'appoggio:** un libro inclinato deve avere un vicino in piedi dal lato in cui pende; se lo perde (per uno spostamento o un cambio di disposizione) torna in piedi. Vale nel database e nelle anteprime.
  - **Componenti:** `ShelfItem` (`book` | `pila`) costruito con `costruisciElementi()`; `larghezzaElemento()` per lo scorrimento orizzontale; `BookSpine` con `orientation`; `LeaningSpine`, `BookStack` (`role="group"`, «Pila di {n} libri»), `FaceOutBook`.
  - **In modalità Riordina:** tocco su un libro (o Invio sul dorso selezionato) → foglio **«Come lo metti?»** (copertina, «{titolo} · {scaffale}», radiogroup di 5 card con pittogramma; per «Inclinato» il segmentato «Verso sinistra / Verso destra», solo dal lato con appoggio; «In pila» attivo solo accanto a un libro sdraiato o a una pila, altrimenti «Mettilo accanto a un libro sdraiato»), anteprima mentre scegli (280 ms) e salvataggio con «Fatto». Trascinando un libro sopra uno sdraiato o una pila: il libro ruota in orizzontale (200 ms), la zona tratteggiata ambra mostra «Rilascia per impilare», al rilascio la barra annuncia «Sopra «{titolo}» · pila di {n}» e il libro si posa con `ease-settle` (320 ms); pila piena → toast «La pila è già alta quanto il ripiano». Tocco su una pila → foglio **«Pila di {n} libri»** («L'ordine è dall'alto in basso. Trascina le righe o usa le frecce.», righe con maniglia, «In cima / In mezzo / Alla base», «Sposta {titolo} su/giù», «Sciogli la pila», «Fatto»).
  - **Fuori da Riordina:** un libro apre `/libro/[id]`; una pila apre un piccolo menu con i suoi libri.
  - **Accessibilità:** nomi con la disposizione («{titolo}, {autore}, inclinato», «…, in pila, 2 di 4 dall'alto», «…, in vetrina»); tutto è possibile senza trascinare; annunci `aria-live` in italiano. Con movimento ridotto i cambi sono istantanei.
- **Interazioni:**
  - tocco su un dorso: apre `/libro/[id]`. Il dorso (shared element, `layoutId` di Motion o View Transitions API) si stacca di 12 px, ruota da `rotateY(90deg)` a `rotateY(28deg)` crescendo fino alla posizione del modello nel dettaglio (480 ms, ease-standard). Al montaggio del canvas R3F c'è una dissolvenza incrociata di 120 ms;
  - filtro di stato: i dorsi non corrispondenti si nascondono (gli scaffali si compattano, 200 ms) e gli scaffali vuoti per quel filtro spariscono. Con un filtro attivo, il contatore nell'intestazione mostra i libri filtrati;
  - selettore scaffale: mostra un solo scaffale (`?scaffale=`);
  - «{n} libri ›» porta a `?scaffale={id}`.
- **Modalità «Riordina»:**
  - si attiva dal pulsante o con una pressione lunga (500 ms) su un dorso;
  - l'header diventa «Riordina» + pulsante primario «Fine»; su mobile `BarraNav` si nasconde; compare un avviso «Tieni premuto un dorso e trascinalo. Per spostare uno scaffale usa le frecce accanto al nome.»;
  - ogni scaffale ha maniglia, «Sposta {nome} su/giù» (↑ disattivato sul primo, ↓ sull'ultimo) e «Rinomina {nome}»;
  - trascinamento con `@dnd-kit/core` + `@dnd-kit/sortable`, orizzontale dentro una fila e tra scaffali. Il dorso preso si alza (translateY −22 px, rotazione −7°, ombra 3), il punto d'arrivo ha un indicatore ambra di 3 px con alone ambra‑tenue e lo scaffale di destinazione ha un contorno tratteggiato ambra. Al rilascio il dorso si posa con `ease-settle` in 320 ms; **Rilascio:** il libro va al suo posto in 280 ms (`ease-standard`, nessun rimbalzo) e intanto scende dai 22 px di sollevamento e si raddrizza; il posto d'origine resta vuoto finché non arriva.
  - salvataggio subito, in modo ottimistico, tramite RPC `sposta_libro(libro_utente_id, scaffale_id, nuova_posizione)` che rinumera le posizioni in una transazione. In caso di errore il libro torna al suo posto con il toast di errore generico;
  - alternativa senza trascinamento (tastiera, lettore di schermo, chi non riesce a trascinare): toccare o premere Invio su un dorso lo seleziona. Compare una barra in basso, inchiostro, con «{titolo}», «{scaffale} · posizione {i} di {n}», i pulsanti «Sposta a sinistra», «Sposta a destra» e «Sposta su un altro scaffale» (apre il foglio di §11). Con la tastiera: Spazio prende o lascia, ←/→ sposta, Esc annulla. Gli annunci `aria-live` sono in italiano: «Hai preso {titolo}. Posizione {i} di {n} su {scaffale}.», «Spostato in posizione {i}.», «{titolo} lasciato in posizione {i} su {scaffale}.», «Spostamento annullato.»
- **Nuovo scaffale (Sheet):** titolo «Nuovo scaffale», campo «Nome dello scaffale» (max 40, aiuto «Puoi cambiarlo quando vuoi. {n} di 40 caratteri.»), pulsante «Crea scaffale». Errori: «Dai un nome allo scaffale.», «Hai già uno scaffale con questo nome.» Lo scaffale nuovo va in fondo e si scorre fino a lui.
- **Stati:**
  - caricamento: scheletro del titolo, dei chip, della card e di 2 scaffali con dorsi di altezze diverse; stato annunciato «Caricamento della libreria»;
  - vuoto (primo accesso): sottotitolo «Ancora nessun libro», scaffale vuoto con un dorso tratteggiato e un «+», H2 «Il primo scaffale ti aspetta», testo «Aggiungi un libro che hai sul comodino: basta l'ISBN o il codice a barre.», pulsanti «Scansiona un codice a barre» (→ `/aggiungi?modo=scansione`) e «Inserisci l'ISBN»;
  - filtro senza risultati (esempio Sto leggendo): «Nessun libro in lettura», «Ne hai {n} che aspettano. Aprine uno e segna "Sto leggendo".», pulsante «Mostra i {n} da leggere». Varianti: Da leggere → «Nessun libro da leggere» / «Quando aggiungi un libro, scegli "Da leggere".»; Letti → «Ancora nessun libro finito» / «Quando finisci un libro, segnalo come "Letto": finirà qui e nelle statistiche.»;
  - errore: «Non riusciamo ad aprire la libreria» / «Sembra che la connessione si sia interrotta. I tuoi libri sono al sicuro: riprova tra poco.» + «Riprova».
- **Responsive:**
  - < 768 px: `BarraNav` in basso (Libreria attiva); < 1024 px NowReadingCard sotto la toolbar;
  - ≥ 768 px: `NavDesktop` (logo in alto, pillola al centro, profilo in basso, tutti fissi a sinistra); il contenuto ha `padding-left: 112px` (24 + 64 + 24) e `padding-top: 72px` (parte sotto il logo), circa 150 px di larghezza in più rispetto alla vecchia barra laterale; ≥ 1024 px: H1 come su mobile (token `text-h1`: 26/32, 30/36 in Argento, 25 in Eclissi) con «{n} libri · {n} scaffali» sulla stessa riga (allineati alla linea di base), filtri a 16 px sotto e scaffali a 24 px dai filtri, filtri e selettore sulla stessa riga, «Nuovo scaffale» e «Riordina» in alto a destra, colonna destra 280–340 px con «Sto leggendo» (tutte le card in lettura) e la scheda «Obiettivo {anno}» (`DodiciLune`, «Vedi le statistiche»), senza spazio extra in alto;
  - le file degli scaffali usano tutta la larghezza disponibile.
- **Accessibilità:** ogni scaffale è una `section` con `aria-label="Scaffale {nome}"`; i dorsi sono `<button>` con nome «{titolo}, {autore}[, sto leggendo]»; frecce ←/→ tra i dorsi della stessa fila (roving tabindex), Invio apre.

## 9. Aggiungi un libro · `/aggiungi`

- **Accesso:** utente autenticato. Si apre dal «+» (`AppNav` o `BarraNav`), dagli stati vuoti e dai libri citati. Su mobile è una schermata a pieno schermo, senza navigazione, con «Chiudi» (X) che torna alla pagina precedente. Su desktop è un dialogo di 560 px sopra la pagina (intercepting route `@modal/(.)aggiungi`).
- **Struttura:** dal «+» (senza `?modo=`) si apre prima la scelta del metodo, «Come vuoi cercarlo?»: tre righe-pulsante alte almeno 76 px (icona in un cerchio di 44, titolo, una riga di aiuto, freccia) — «Scansiona il codice a barre» (evidenziata in ambra sui dispositivi con fotocamera), «Inserisci l'ISBN», «Cerca per titolo». La fotocamera si accende solo dopo aver scelto «Scansiona». Scelto il metodo, `Segmented` a schede «Scansiona» | «ISBN» | «Titolo» (`?modo=scansione|isbn|titolo`, che si può anche aprire direttamente: i link «Scansiona un codice a barre» e «Inserisci l'ISBN» della libreria vuota saltano la scelta).
- **Titolo** (`RicercaTitolo`): campo di ricerca «Titolo del libro» (alto 56, icona lente, aiuto «Puoi aggiungere l'autore per restringere la ricerca.»); da 3 caratteri, 350 ms dopo l'ultima lettera, l'azione `cercaPerTitolo` interroga Google Books (in cache 24 h) e restituisce fino a 12 libri **con un ISBN valido**, senza doppioni. Ogni risultato è una riga di almeno 76 px con copertina 40, titolo, «autori · anno · pagine» e freccia; toccarlo fa la stessa ricerca dell'ISBN (se è già in libreria apre il libro, altrimenti l'anteprima 3D). Stati: tre righe in scheletro durante la ricerca; «Nessun libro con questo titolo. Prova con meno parole o aggiungi l'autore.»; «La ricerca non risponde. Riprova tra qualche secondo.». Un `role="status"` annuncia «N libri trovati».
- **ISBN:**
  - campo «ISBN» con `inputmode="numeric"` e `autocomplete="off"`, Newsreader 24/30 con lettere spaziate +4 %, alto 60;
  - aiuto «10 o 13 cifre. Spazi e trattini non servono.»;
  - formattazione automatica in gruppi da 3‑2‑4‑3‑1;
  - pulsante «Cerca il libro», attivo solo con 10 o 13 cifre valide (cifra di controllo ISBN‑10/13 verificata); con 13 cifre valide parte da solo dopo 400 ms;
  - box d'aiuto con un disegno del codice a barre e «Lo trovi sul retro del libro, sopra il codice a barre. Inizia quasi sempre con 978 o 979.»;
  - errore di formato: «Controlla le cifre: questo ISBN non è valido.»
- **Scansiona:**
  - vista fotocamera a tutto schermo (`getUserMedia`, `facingMode: environment`);
  - lettura con `BarcodeDetector` (formati `ean_13`, `ean_8`) dove esiste, altrimenti con `@zxing/browser`;
  - testo «Inquadra il codice a barre sul retro del libro» (Newsreader 22/28 bianco con ombra);
  - mirino 290×170 con angoli bianchi da 4 px e raggio 18, esterno oscurato al 50 %, linea di scansione ambra chiaro che scorre in 1,6 s;
  - stato «Cerco il codice…»;
  - pulsanti «Chiudi» e «Accendi la torcia» (`aria-pressed`, solo se `torch` è supportato);
  - nota «Le immagini restano sul telefono: leggiamo solo le cifre.»;
  - lettura riuscita: vibrazione di 50 ms (se disponibile), mirino verde per 200 ms, poi la ricerca. Si accettano solo codici 978 o 979.
- **Ricerca:** prima il nostro DB (`libro` per ISBN), poi Google Books, poi Open Library. Il risultato si salva in `libro` (cache). Poi si va a `/aggiungi/{isbn}`.
- **Stati:**
  - ricerca in corso: sagoma del libro in scheletro con prospettiva di 24°, «Cerco il libro…», «ISBN {isbn}», «Annulla»;
  - libro non trovato: campo in errore «Non abbiamo trovato nessun libro con questo ISBN.» + scheda «Cosa puoi provare» (Controlla le ultime cifre: basta un numero scambiato. / Se il libro è molto vecchio, cerca un ISBN di 10 cifre nel colophon. / Scansiona il codice a barre: è più preciso.) + «Cerca di nuovo» + «Scansiona il codice»;
  - errore del servizio: «La ricerca non risponde» / «Google Books e Open Library non rispondono in questo momento. Il tuo ISBN resta qui: riprova tra qualche secondo.» + «Riprova» + «Torna alla libreria»;
  - fotocamera non consentita: «Serve la fotocamera» / «Per leggere il codice a barre, consenti a Readable di usare la fotocamera. Su iPhone: Impostazioni › Safari › Fotocamera.» + «Consenti la fotocamera» + «Inserisci l'ISBN a mano»;
  - libro già in libreria: invece dell'anteprima, il dettaglio `/libro/[id]` con il toast «È già nella tua libreria, su "{scaffale}".»
- **Accessibilità:** la vista fotocamera ha un testo `role="status"` che annuncia «Codice letto: {isbn}» e c'è sempre il modo ISBN come alternativa; con una tastiera esterna il focus parte dal campo.

## 10. Anteprima 3D e posizionamento · `/aggiungi/[isbn]` → `/aggiungi/[isbn]/posiziona`

### 10.1 Anteprima
- **Struttura:**
  - **palco**, il 52 % superiore dello schermo (440 px su 844): fondo `radial-gradient(80% 60% at 50% 42%, #fff8ec, #efe3cf 55%, #e2d2b8)` (in scuro: `#2a221b → #17130f`), `BookModel3D` (§19), suggerimento a pillola «Trascina per ruotarlo · doppio tocco per girarlo»;
  - pulsanti «Chiudi» e «Rotazione automatica» (`aria-pressed`, fa girare il libro su Y a 20°/s);
  - **foglio dati** sovrapposto dal basso (raggio 24, a partire da 432 px), con:
    - titolo H2 (`titolo`; il `sottotitolo`, se c'è, sotto in corsivo 16 px);
    - autori;
    - riga «{editore} · {anno di data_pubblicazione} · {pagine} pagine · {primo genere}»;
    - `trama` su 2 righe con «Leggi tutto» che espande con altezza animata (200 ms);
    - etichetta «In che stato è?» e `Segmented` 2×2 (Da leggere, Sto leggendo, Letto, Abbandonato; default Da leggere, oppure lo stato richiesto da chi ha aperto l'anteprima);
    - pulsante primario «Aggiungi alla libreria».
  - Campi mancanti: le righe si omettono, mai «undefined». Senza trama, la sezione non compare.
  - Su mobile il foglio si può trascinare verso l'alto fino a 120 px dal top, rimpicciolendo il palco a 220 px.
- **Gesti sul modello:**
  - trascinamento orizzontale: rotazione Y libera, 0,6°/px;
  - trascinamento verticale: rotazione X tra −20° e +20°;
  - rilascio con inerzia (smorzamento 0,92 per frame a 60 fps);
  - doppio tocco o doppio clic: gira di 180° in 480 ms;
  - pinch o rotella (anche trackpad): zoom 0,8–1,6×, proporzionale a quanto si gira e morbido; sopra il modello la rotella non fa scorrere la pagina (ascoltatore `wheel` non passivo);
  - all'apertura il libro entra da Y 70° a 28° in 600 ms con `ease-settle`, poi oscilla una volta di ±8° in 2,4 s (non con movimento ridotto).
- **Alternativa accessibile:** gruppo di pulsanti «Mostra il lato: Fronte · Dorso · Retro» (Y 28°/90°/205°, 480 ms). Il canvas ha `role="img"` con `aria-label="Modello 3D di {titolo}, ruotabile"`. Nel prototipo i pulsanti stanno sotto il palco; vanno tenuti.
- **Stati:** caricamento della copertina: modello già visibile con `PlainCover`, poi dissolvenza alla texture vera (200 ms). WebGL assente: copertina 2D con dorso affiancato (CSS), senza messaggio.

### 10.2 Posizionamento
- **Struttura:**
  - topbar «Indietro» + «Scegli il suo posto»;
  - istruzione «Trascina il libro tra due dorsi; vicino al bordo lo scaffale scorre. Puoi anche toccare un punto o usare le frecce.»;
  - `radiogroup` di chip con gli scaffali (default: l'ultimo usato, altrimenti il primo);
  - lo scaffale scelto con lo spazio d'inserimento (default: in fondo) e il libro «in mano»: copertina di 96 px ruotata −6° con ombra 3, che segue il dito con 0 ms di ritardo;
  - lo scaffale successivo in trasparenza al 55 %;
  - barra in basso con «{scaffale} · posizione {i} di {n}» (`role="status"`), «Sposta a sinistra», «Sposta a destra» e il primario «Metti qui».
- **Interazione:**
  - mentre si trascina, l'indicatore d'inserimento (3 px ambra, alone 4 px) si sposta al gap più vicino al centro del libro e i dorsi vicini si aprono di 30 px (200 ms);
  - toccando un dorso il libro va alla sua sinistra; le frecce spostano di un posto;
  - **scaffale pieno:** mentre si trascina, se il dito entra nella fascia di 48 px vicino a un bordo lo scaffale scorre da solo (velocità proporzionale alla vicinanza, fino a 12 px per frame), così si raggiungono anche le posizioni non visibili. Un pulsante tondo con freccia (36 px) segnala il lato dove c'è altro; le frecce della barra in basso fanno scorrere lo scaffale per tenere visibile il punto d'inserimento;
  - trascinando sopra un altro scaffale lo si seleziona.
- **Conferma («Metti qui»):**
  - un'unica azione server: insert di `libro_utente` (stato, `scaffale_id`, `posizione`, più `data_inizio = oggi` se Sto leggendo, o `data_fine = oggi` se Letto) e rinumerazione delle posizioni;
  - il libro va nel varco (`posaNelVarco` in `src/ui/animazioni/scaffale.ts`, anime.js): la copertina in mano scende verso il varco rimpicciolendosi (scala .55, 380 ms) e svanisce, mentre al posto della barretta ambra compare il **dorso vero** del libro (`BookSpine` con titolo e cognome, misure reali) che scende di 28 px con `ease-settle` (`.posa-dorso`, 380 ms). La copertina non viene mai deformata e la sua ombra sparisce con lei. Succede **al rilascio di un trascinamento** (dal punto in cui l'hai lasciato) e lì il libro resta; se non è già nel varco succede premendo «Metti qui», mentre si salva. Se il varco cambia (frecce, tocco su un dorso, altro scaffale), se la finestra cambia misura o se si riprende il libro (toccando il dorso nel varco), torna in mano sopra il varco; anche se il salvataggio fallisce torna in mano, con il toast d'errore. Con «riduci movimento» niente movimento: il dorso compare subito. Annuncio al rilascio: «Posato in posizione {n} di {totale} su {scaffale}. Premi «Metti qui» per confermare.»;
  - poi si naviga a `/libreria?evidenzia={id}`;
  - nessun salvataggio prima di questo momento: «Indietro» e «Chiudi» non lasciano dati a metà.
- **Arrivo in libreria:**
  - il dorso nuovo arriva nella fila con anime.js (`arrivaSulloScaffale`): prima del primo frame il suo posto è chiuso (`preparaArrivo`: `max-width: 0`, invisibile, 48 px più in alto); il posto si apre con una molla (520 ms) e i due vicini per lato vengono spinti di 3 e 1,5 px e tornano; il libro scende con una molla che rimbalza sull'asse e oscilla di −2,2° sullo spigolo in basso. Il contorno ambra di 3 px (`.posa-libro`) parte dopo 700 ms e svanisce. Con «riduci movimento» resta solo il contorno. Se anime.js non si scarica, il libro compare subito al suo posto;
  - toast «"{titolo}" è su {scaffale}» con «Annulla», che cancella il record (5 s);
  - i contatori si aggiornano.
- **Errore di salvataggio:** resta sullo schermo con toast «Non siamo riusciti a mettere il libro sullo scaffale. Riprova.» + «Riprova».
- **Accessibilità:** come la modalità riordina (§8): frecce, annunci `aria-live`, focus iniziale su «Metti qui».

## 11. Dettaglio libro · `/libro/[id]`

- **Accesso:** il proprietario del `libro_utente` (RLS).
- **Gerarchia:**

```
BookDetailPage
├─ Stage              BookModel3D (altezza 400 su mobile), «Torna alla libreria», menu «Altre azioni» (Sposta, Rimuovi)
├─ BookHeader         h1 titolo, sottotitolo (corsivo), autori, «editore · anno · pagine · altezza cm», generi (badge, al massimo 4, già ripuliti con `generiLeggibili`: «Fiction / Fantasy / Romance» e «Fiction / Romance / Fantasy» diventano «Fantasy», «Romance», senza doppioni né voci generiche)
├─ StatusSegmented    2×2
├─ ProgressCard       solo se Sto leggendo: «A che punto sei», «{p} di {pagine} pagine» e «{x}% del libro» con `AvanzamentoLuna` a destra, «Registra una sessione»
├─ RatingStars        «Il tuo voto»
├─ MetaRows           Iniziato il · Finito il · Scaffale «{nome}» con «posizione i di n» sotto in didascalia (con «Modifica», «Aggiungi», «Sposta»)
├─ NotesField         textarea «Note», salvataggio automatico
├─ Synopsis           «Trama» (Newsreader 17/27 in tutti i temi: testo lungo da leggere, non nel serif dei titoli)
├─ SessionList        «Sessioni di lettura»: riepilogo «{n} sessioni · {h} h {m} min · {p} pagine», righe data · minuti · pagine, «Aggiungi»
├─ EpubSlot           disattivato: «Collega il tuo EPUB», «Apri il file del libro con un tocco.», badge «Presto»
└─ RemoveButton       «Rimuovi dalla libreria»
```

- **Comportamenti:**
  - cambio di stato salvato subito; passando a «Sto leggendo» senza `data_inizio` si imposta oggi, passando a «Letto» si imposta `data_fine` a oggi, con un toast «Segnato come letto. Data di fine: oggi.» e l'azione «Modifica»;
  - voto salvato al tocco; le date si scelgono con un date picker nativo in un foglio;
  - note salvate 800 ms dopo l'ultima battuta, con un'indicazione discreta «Salvato» (didascalia, 2 s);
  - EPUB: `aria-disabled="true"`, nessun handler.
- **Registra una sessione (Sheet):**
  - titolo «Registra una sessione», riquadro del libro con «pag. {p} di {pagine}»;
  - campi Data (default oggi), Minuti e «Pagine lette» (numerici, min 1); l'aiuto calcolato «Arrivi a pag. {p + pagine_lette}»;
  - pulsante «Salva sessione»;
  - errori: «Inserisci i minuti.», «Inserisci le pagine lette.», «Supera le pagine del libro: controlla il numero.»
- **Sposta di scaffale (Sheet):** «Sposta su un altro scaffale», `radiogroup` degli scaffali con «{n} libri», «Nuovo scaffale», primario «Sposta e scegli la posizione» (apre la vista di posizionamento di §10.2 in modalità spostamento).
- **Rimuovi (AlertDialog):** «Rimuovere il libro?», testo «"{titolo}" uscirà dalla tua libreria insieme a voto, note e {n} sessioni di lettura. Non si può annullare.», pulsanti «Annulla» (focus iniziale) e «Rimuovi» (rosso).
- **Stati:**
  - caricamento: palco carta‑bassa con sagoma in scheletro, righe e blocchi in scheletro;
  - errore: «Questo libro non si apre» / «Non riusciamo a caricare i dati del libro. Controlla la connessione e riprova.» + «Riprova» + «Torna alla libreria»;
  - id inesistente o di un altro utente → 404.
- **Responsive:** ≥ 1024 px a due colonne: palco 3D a sinistra (sticky, 45 %, altezza `calc(100vh - 80px)`), dati a destra (max 560). I fogli diventano dialoghi.
- **Accessibilità:** H1 = titolo; menu «Altre azioni» con `aria-haspopup="menu"`; la lista delle sessioni è un `ul`.

## 12. Statistiche · `/statistiche`

- **Accesso:** utente autenticato.
- **Struttura:**
  - header «Statistiche» + «Aggiornate all'ultima sessione»;
  - `Segmented` (tablist) periodo: {anno corrente} · {anno precedente} · «Sempre»;
  - **GoalCard:** `DodiciLune` (occhiello «Obiettivo {anno}» a sinistra, «{letti} di {obiettivo}» a destra, dodici lune), poi H3 «Ancora {n} libri» o «Obiettivo raggiunto», testo «Mancano {g} giorni: ce la fai con un libro ogni {x} giorni.» e il link «Modifica obiettivo»;
  - **KPI 2×2:** libri letti, pagine lette, tempo di lettura («{h} h»), sessioni, con icona e numero in Newsreader 30/36 a cifre tabellari;
  - **MonthlyChart:** barre mensili G–D, alte 190, con schede Pagine | Libri. Il mese corrente è ambra, gli altri legno‑scuro al 55 %, con valore etichettato solo sul mese corrente. Sotto, la frase «{Mese} finora: {n} pagine. Il mese migliore è {mese}, con {n}.» e il pulsante «Mostra come tabella», che alterna con una `<table>` (Mese, Pagine, Libri);
  - **GenreBars:** «Generi più letti», top 4 con barre orizzontali alte 10 e la riga «{n} libri · {p}%»;
  - **Ultime sessioni:** 3 righe con copertina 30 e il link «Tutte»;
  - pulsante primario fisso «Registra una sessione» sopra `BarraNav` (`calc(94px + env(safe-area-inset-bottom))`): apre il foglio di §11 con in più il campo «Libro» (select dei libri «Sto leggendo», poi gli altri).
- **Calcoli** (query SQL o vista):
  - «libri letti» = `libro_utente.stato = letto` con `data_fine` nel periodo;
  - pagine e minuti = somma delle `sessione` nel periodo;
  - generi = generi dei libri letti nel periodo, ripuliti con `generiLeggibili` (§11), ciascun genere conteggiato una volta per libro;
  - testo dell'obiettivo: «Mancano {g} giorni: ce la fai con un libro ogni {x} giorni.», «… con un libro al giorno.» quando serve un libro al giorno, «… servirebbero {n} libri al giorno. Puoi sempre cambiare l'obiettivo.» quando non basta (mai «ogni 1 giorni»); «Manca 1 giorno» al singolare.
- **Stati:**
  - vuoto: barre tratteggiate decorative, «I tuoi numeri iniziano qui», «Registra la prima sessione di lettura: bastano i minuti e le pagine. Il resto lo calcoliamo noi.», «Registra la prima sessione»;
  - caricamento: scheletri di schede, obiettivo, KPI e grafico;
  - errore: «Non riusciamo a fare i conti» / «Le tue sessioni sono salvate, ma ora non riusciamo a caricarle. Riprova tra poco.»
- **Animazioni:** le barre salgono in sequenza di 30 ms. Nessuna animazione con movimento ridotto.
- **Responsive:** ≥ 768 px KPI 4 in riga; ≥ 1024 px griglia a 12 colonne (obiettivo 4, grafico 8; generi 6, sessioni 6).
- **Accessibilità:** grafico con `role="img"` e `aria-label` descrittivo, più la tabella alternativa; obiettivo come in `DodiciLune` (§2).

## 13. Consigli · `/consigli`

- **Accesso:** utente autenticato.
- **Struttura:**
  - header «Consigli» + «Scelti dai tuoi gusti: {generi_preferiti}»;
  - **«Dai tuoi autori preferiti»:** carosello orizzontale (`ul`, card larghe 116 su mobile e 116–128 nella griglia desktop, gap 16, scroll‑snap start; strette apposta perché le copertine di Google Books sono miniature di circa 128 px e più grandi si vedono sgranate) di libri degli `autori_preferiti` e degli autori dei `libri_amati`, escludendo quelli già in libreria. Ogni card ha copertina 150, titolo, autore, la riga «perché» (icona lampadina ambra + testo) e il pulsante secondario «Aggiungi», che apre `/aggiungi/{isbn}`;
  - **«Dal blog, sui generi che ami»:** `ArticleCard` di articoli pubblicati con genere in `generi_preferiti`, con la riga «perché»;
  - card finale «I consigli non ti somigliano?» / «Aggiorna generi e autori preferiti» → `/profilo#gusti`.
- **Regole e testi «perché te lo consigliamo»:**
  - autore preferito: «Perché ami {autore}.» Se è il libro precedente o successivo per data: «Perché ami {autore}: è il suo romanzo precedente.» / «…: è il suo ultimo libro.»;
  - libro amato: «Perché hai amato «{titolo}», della stessa autrice/dello stesso autore.» Il genere grammaticale non è nei dati: usa la forma neutra «dello stesso autore» se non è noto;
  - articolo: «Perché leggi {genere}.» Se cita libri non in libreria: «…, e {n} dei libri citati non sono ancora nella tua libreria.» Se il genere è il più letto: «Perché {genere} è il genere che leggi di più.»
- **Dati:** fonte dei libri = catalogo locale (`libro` per autore) + Google Books `inauthor:`, con cache di 24 h. Massimo 10 libri e 6 articoli.
- **Stati:**
  - vuoto (gusti mancanti o saltati): «Dicci cosa ti piace» / «Hai saltato i gusti all'inizio. Scegli qualche genere e un paio di autori: i consigli arrivano subito.» + «Scegli i tuoi gusti» (→ `/onboarding`);
  - vuoto (nessun risultato): «Ancora niente da consigliarti» / «Aggiungi qualche autore preferito: è da lì che partiamo.»;
  - caricamento: 3 card libro e una card articolo in scheletro;
  - errore: «Nessun consiglio per ora» / «Qualcosa non ha funzionato mentre preparavamo i consigli. Riprova tra poco.»
- **Responsive:** ≥ 1024 px il carosello diventa una griglia `auto-fill` di card da 160; gli articoli stanno in 2 colonne.
- **Accessibilità:** il carosello è scorrevole con la tastiera (`tabindex=0` sull'`ul`, `aria-label`) e ogni card è un link con il pulsante separato.

## 14. Profilo e impostazioni · `/profilo`

- **Accesso:** utente autenticato, dal menu di `ProfiloAngolo` in alto a destra («Profilo»).
- **Struttura:**
  - topbar «Indietro» + «Profilo»;
  - avatar con le iniziali (72 px, ambra‑tenue/ambra, Newsreader), nome H2 e badge del ruolo («Lettore», «Editor» in blu, «Admin» in inchiostro);
  - campo «Nome visualizzato», salvato al blur;
  - sezione «I tuoi gusti» (`id="gusti"`): badge dei generi, riga «Autori: … · Libri amati: n» e «Modifica», che apre un Sheet con chip dei generi, chip degli autori rimovibili, «Aggiungi» (cerca come nel passo 2 dell'onboarding) e «Salva i gusti»;
  - «Obiettivo annuale»: «{n} libri all'anno» con «Modifica», che apre un Sheet con lo stepper di §7;
  - lista azioni:
    - «Impostazioni» / «Aspetto dell'app» → `/profilo/impostazioni` (§14.1);
    - «Area redazione» / «Scrivi e invia articoli», solo per editor e admin, → `/redazione`;
    - «Approvazioni», solo per admin, → `/admin`;
    - «Installa l'app» / «Aggiungila alla schermata Home», apre l'invito di §18; nascosta se l'app è già installata (`display-mode: standalone`);
    - «Esci»;
  - piè di pagina «Readable · versione {x}».
- **Esci (AlertDialog):** «Vuoi uscire?» / «La tua libreria resta salvata: la ritrovi quando accedi di nuovo.» + «Annulla» / «Esci». Poi `signOut` e redirect a `/`.
- **Stati:** caricamento: avatar e righe in scheletro; errore di salvataggio: toast errore «Il nome non è stato salvato. Controlla la connessione.» + «Riprova».
- **Responsive:** colonna max 560; ≥ 768 px dentro il layout con il pannello `AppNav`.
- **Accessibilità:** le iniziali dell'avatar sono `aria-hidden`.

### 14.1 Impostazioni · `/profilo/impostazioni`

- **Accesso:** dal menu del profilo («Impostazioni») o dalla voce «Impostazioni» del profilo.
- **Struttura:** topbar «Torna al profilo» + «Impostazioni»; sezione «Aspetto» (vedi sotto). Colonna max 720.
- **Aspetto:** «Tre temi ispirati alla luna, ognuno in Luna chiara e Luna scura.»; i tre temi come schede grandi in un `radiogroup` «Tema» (tre colonne da 640 px, una sotto): `AnteprimaTema` (chiara e scura affiancate), nome e descrizione («Luna d'inverno: grigi freddi e blu notte, titoli in Cormorant.» · «Luna del raccolto: carta calda e ambra, titoli in Newsreader.» · «Luna nera: carta e inchiostro, accento rosso, titoli in Bodoni.»); quella scelta ha bordo ambra, alone ambra‑tenue e spunta; frecce per cambiare, Tab entra solo sulla scelta. Sotto, «Luna»: `Segmented` Luna chiara / Luna scura / Come il telefono (= `sistema`). Si applica subito, senza ricaricare e senza spostare il layout.

---

## 15. Area redazione · I miei articoli · `/redazione`

Interfaccia separata, da «strumento di lavoro»: sans per i titoli, densità più alta, fondo carta, superfici carta‑alta, raggio 12.

- **Accesso:** `editor`, `admin`. RLS: l'editor vede solo i propri articoli.
- **Layout comune redazione:**
  - `EditorialTopBar` (h 64): marchio + badge «Redazione» inchiostro, «Torna alla libreria», `ProfiloAngolo` in linea (pillola da 768 px, avatar sotto) con il suo menu;
  - `EditorialNav` (232 px): «I miei articoli» con contatore, «Nuovo articolo», «Approvazioni» con contatore ambra (solo admin).
  - Sotto 1024 px la nav diventa una barra orizzontale sotto la topbar; l'area è pensata per desktop ma deve restare usabile su tablet.
- **Struttura:**
  - H1 (Instrument Sans 600 28/34) «I miei articoli» + «Le bozze sono visibili solo a te. Gli articoli inviati aspettano l'approvazione di un admin.»;
  - schede di stato (tablist, sottolineatura ambra 2 px): Tutti · Bozze · Inviati · Da rivedere · Pubblicati, con contatori;
  - tabella `<table>` con colonne Titolo (titolo 15/20 600 + sommario troncato, oppure «Senza sommario» in corsivo), Genere, Stato (badge con icona: Bozza = matita, Inviato = aereo blu, Pubblicato = spunta verde, Da rivedere = avviso rosso), Modificato (relativo: «Oggi, 16:42», «Ieri, 19:05», poi «11 dic»), azione «Modifica» (bozza, da rivedere) o «Apri» (inviato, pubblicato: editor in sola lettura).
- **Ordine:** «Da rivedere» in cima, poi per data di modifica decrescente.
- **Stati:**
  - vuoto: «Il tuo primo articolo» / «Scrivi una bozza: resta privata finché non la invii per l'approvazione.» + «Nuovo articolo»;
  - caricamento: righe in scheletro;
  - errore: `ErrorState` «Non riusciamo a caricare i tuoi articoli» + «Riprova».
- **Responsive:** la tabella sta in un box `overflow-x: auto`; sotto 768 px ogni riga diventa una card.
- **Accessibilità:** `th scope`, la colonna azioni ha un'intestazione nascosta «Azioni».

## 16. Editor articolo · `/redazione/nuovo`, `/redazione/[id]`

- **Accesso:** l'editor proprietario (bozza, da rivedere: modifica; inviato, pubblicato: sola lettura) e l'admin.
- **Struttura:** colonna principale (flex 999 1 560) + pannello laterale (300–360).
  - **Nota dell'admin** (solo se `stato = da_rivedere` e `nota_admin` c'è): riquadro errore‑tenue, `role="note"`, titolo «Rimandato indietro · nota dell'admin», la nota tra «», la riga «{admin} · {quando}».
  - **Titolo:** campo Newsreader 30/38, alto 64.
  - **Sommario:** textarea serif 17/26, max 200, aiuto «Compare nell'elenco del blog e nelle anteprime. {n} di 200 caratteri.»
  - **Testo:** editor rich text (consigliato Tiptap con StarterKit ridotto) con barra: H2, Grassetto, Corsivo, Link, Elenco, Citazione, «Inserisci un libro» (cerca un libro e inserisce un nodo `citedBook` che aggiunge l'ISBN a `libri_citati`), contatore «{parole} parole · {min} min». Il testo è in serif 18/29, max 760. Si salva come HTML sanificato o JSON di Tiptap in `testo`.
  - **Pannello:**
    - scheda «Stato» con il badge, «Salvato alle {hh:mm}» (`role="status"`), «Salva bozza» (secondario) e «Invia per approvazione» (primario; con lo stato `da_rivedere` l'etichetta resta la stessa);
    - scheda «Copertina»: picture slot 16:9 con «Cambia immagine» o «Carica immagine»; upload su Supabase Storage `articoli/`, JPG o PNG, ≥ 1600 px, aiuto «JPG o PNG, almeno 1600 px di larghezza.»;
    - scheda «Generi»: chip multi‑selezione;
    - scheda «Libri citati · {n}»: ricerca «Cerca per titolo o ISBN» ed elenco con «Togli {titolo}».
- **Salvataggio:** autosalvataggio 2 s dopo l'ultima modifica come bozza (solo per `bozza`/`da_rivedere`). «Invia per approvazione» richiede titolo, sommario, testo ≥ 300 caratteri e almeno un genere; se manca qualcosa, gli errori compaiono sui campi e c'è il toast «Completa titolo, sommario, testo e genere prima di inviare.» All'invio: `stato = inviato`, toast «Inviato. Ti avvisiamo quando un admin lo approva.», redirect a `/redazione`.
- **Stati:**
  - caricamento: campi in scheletro;
  - errore di salvataggio: toast errore «Bozza non salvata: sei offline. La teniamo su questo dispositivo e riproviamo.» + «Riprova ora» (copia locale in IndexedDB);
  - articolo non trovato o non proprio → 404.
- **Accessibilità:** la barra è `role="toolbar"` con `aria-label` su ogni comando e scorciatoie (⌘B, ⌘I, ⌘K); l'editor ha l'etichetta «Testo».

## 17. Approvazioni (admin) · `/admin`

- **Accesso:** `admin`.
- **Struttura:**
  - colonna coda (340 px): «Da approvare {n}», «In ordine di invio, il più vecchio in fondo.», lista di elementi con titolo, «{autore} · inviato {quando}» e badge del genere; quello selezionato ha bordo ambra e `aria-current`;
  - area lettura: barra fissa in cima con «{autore} · inviato {quando}[ · seconda revisione]», «Rimanda indietro» (secondario) e «Approva e pubblica» (primario); sotto, l'articolo come lo vedranno i lettori (stessi stili di §6) con «Libri citati» in badge.
- **Azioni:**
  - **Approva e pubblica:** `stato = pubblicato`, `data_pubblicazione = now()`, svuota `nota_admin`. Toast «Pubblicato. È online nel blog.» con «Vedi», poi passa al prossimo della coda;
  - **Rimanda indietro (Dialog):** «Rimanda indietro a {autore}», textarea obbligatoria «Nota per l'autore» (aiuto «Obbligatoria. {autore} la vedrà in cima all'editor.»), «Annulla» / «Rimanda indietro». Salva `stato = da_rivedere` e `nota_admin`.
- **Stati:**
  - coda vuota: «Nessun articolo da approvare» / «Quando un editor invia un articolo, lo trovi qui. Gli autori ricevono l'esito appena decidi.»;
  - caricamento: elementi in scheletro;
  - errore: ErrorState + «Riprova».
- **Responsive:** sotto 1024 px coda e lettura diventano due viste (lista → dettaglio con «Indietro»).
- **Accessibilità:** la coda è un `ul` di link; il dialogo porta il focus sulla textarea.

## 18. Di sistema

### 18.1 Pagina non trovata (404) · `app/not-found.tsx`
Marchio, scaffale con un dorso mancante (rettangolo tratteggiato), occhiello «Errore 404», H1 «Questa pagina non è sullo scaffale», testo «Il link potrebbe essere sbagliato, oppure la pagina è stata spostata.», «Torna alla libreria» (primario; per gli anonimi «Torna alla home») e «Vai al blog». Va bene anche su desktop (colonna max 480 centrata).

### 18.2 Pagina offline · `/offline` (fallback del service worker)
Marchio, icona wifi barrato in un cerchio carta‑bassa, H1 «Sei offline», testo «Questa pagina ha bisogno di internet. Quando la connessione torna, riprova: non perdi nulla di quello che hai salvato.», pulsante «Riprova» (`location.reload()`). La pagina è servita dalla cache del service worker (Serwist, `fallbacks.entries`). Si riprova da sola all'evento `online`.

### 18.3 Invito a installare l'app
- **Quando:** dopo il secondo libro aggiunto, oppure dal profilo. Mai prima di 30 s di uso, mai se è già standalone. Dopo «Non ora» si ripropone non prima di 14 giorni (`localStorage`).
- **iPhone / iPad (Safari, niente `beforeinstallprompt`):** Sheet «Metti Readable nella Home», «Si apre a tutto schermo, come un'app. Ci vogliono tre tocchi in Safari.» Passi numerati, ognuno con l'icona di sistema su un tassello a destra:
  1. «Tocca **Condividi** nella barra di Safari»;
  2. «Scegli **Aggiungi alla schermata Home**»;
  3. «Tocca **Aggiungi** in alto a destra».
  Pulsanti «Ho capito» e «Non ora». Una freccia in basso al centro indica la barra di Safari. Rilevamento: user agent iOS + `!navigator.standalone`. In un browser diverso da Safari su iOS, il testo diventa «Apri Readable in Safari per aggiungerla alla Home.»
- **Android / Chrome / Edge desktop:** banner in alto (card carta‑alta, ombra 3) con l'icona dell'app (44 px, raggio 12, ombra 1), «Installa l'app», «Si apre dalla Home.», «Installa» (chiama `prompt()` del `beforeinstallprompt` salvato) e «Non ora» (X).
- **Manifest** (`app/manifest.ts`): `name` «Readable», `short_name` «Readable», `lang` «it», `start_url` «/libreria», `display` «standalone», `background_color` #f8f3ea, `theme_color` #f8f3ea (in scuro #17130f via meta `media`), icone `/icons/icon-192.png` e `/icons/icon-512.png` (`purpose: "any"`) e `/icons/icon-maskable-512.png` (`purpose: "maskable"`).
- **Icone:** sorgenti in `public/icons/icon.svg` (fondo ambra #9a4a12, raggio 14 su 64, marchio chiaro al 72 %) e `public/icons/icon-maskable.svg` (fondo pieno senza raggio, marchio al 60 %, dentro la zona sicura dell'80 %). `node scripts/genera-icone.mjs` (sharp) genera i PNG 192/512, la maskable 512, `app/apple-icon.png` 180 px senza trasparenza né raggio, `app/favicon.ico` (16, 32, 48) e copia `app/icon.svg`; i file speciali di Next scrivono i `<link>` di favicon SVG, favicon.ico e apple-touch-icon.
- **Apertura dell'app installata** (`AperturaApp`): dopo lo splash di sistema (fondo carta + icona, dal manifest) compare il logo su fondo carta: il ripiano si stende (360 ms), i tre dorsi salgono uno dopo l'altro (`ease-settle`), quello di destra si appoggia di traverso, cade il segnalibro e scorre dentro «Read*able*»; a 1,6 s la schermata sfuma via (320 ms, `ease-exit`). Solo in modalità standalone, una volta per sessione (`sessionStorage`), mai con movimento ridotto. Uno script nel `<head>` imposta `html[data-apertura]` prima del primo paint, così il contenuto non lampeggia sotto.

---


**Aggiornamento dell'icona delle app installate.**
- Il manifest ha un `id` fisso (`/libreria`, lo stesso che Chrome ricavava da `start_url`): se l'indirizzo di partenza cambia, l'app installata resta la stessa.
- Le icone del manifest hanno nell'indirizzo l'impronta del file (`/icons/icon-192.png?v=6b423c67`, `src/lib/icone.ts`, calcolata alla build): quando il logo cambia l'indirizzo cambia da solo, senza versioni da aggiornare a mano. Favicon, `icon.svg` e `apple-icon.png` sono già versionati da Next.
- Il service worker serve le icone dalla cache ma le riscarica ogni volta in background (stale-while-revalidate); con `VERSIONE` nuova (`readable-v2`) le cache vecchie si cancellano all'attivazione.
- Effetto: su **Android (Chrome) e computer** Chrome ricontrolla il manifest quando si apre l'app (al massimo circa una volta al giorno) e aggiorna da solo icona e nome dell'app installata, a volte con una conferma. Su **iPhone e iPad** l'icona resta quella salvata quando l'app è stata aggiunta alla schermata Home: per vedere quella nuova bisogna rimuovere l'app e aggiungerla di nuovo (non c'è un modo per cambiarla dal sito).
## 19. Il modello 3D · `BookModel3D` (React Three Fiber)

Usato solo in: anteprima (§10.1), dettaglio libro (§11) e, in forma statica, nella landing. La libreria non monta mai WebGL.

**Geometria.** `BoxGeometry(w, h, d)`, con 1 unità three.js = 10 cm.
- `h = (altezza_cm ?? 21) / 10`.
- `w = h × 0,667`: formato 2:3. La larghezza non arriva dalle API.
- `d = clamp(0,6, pagine × 0,006 + 0,3, 6) / 10`, con `pagine` di default 200.
- Bordi: `RoundedBox` di drei con raggio 0,006 e 2 segmenti, per non avere spigoli taglienti.

**Materiali.** Array di 6 `MeshStandardMaterial` nell'ordine di BoxGeometry (+x, −x, +y, −y, +z, −z):

| Faccia | Contenuto | Materiale |
|---|---|---|
| +x (destra) | taglio delle pagine | texture procedurale di righe #f6eedf/#e3d6bf ogni 2 px, roughness 0,9 |
| −x (sinistra) | **dorso** generato | CanvasTexture, roughness 0,6 |
| +y / −y | testa e piede (pagine) | come il taglio, righe orientate in orizzontale |
| +z | **fronte**: copertina | `copertina_grande` → `miniatura` → `PlainCover` disegnata su canvas; `colorSpace = SRGBColorSpace`, `anisotropy = 8`, roughness 0,65 |
| −z | **retro** generato | CanvasTexture, roughness 0,65 |

**Generazione di dorso e retro** (`generaDorso.ts`, `generaRetro.ts`):
1. **Colore:** il dominante della copertina (§20), oppure `tinta-N`. Il testo è #fff7ef o #1d1712, scelto per contrasto ≥ 4,5:1. Se nessuno dei due ci arriva, il fondo si scurisce o schiarisce in OKLCH a passi di 0,04 di L.
2. **Dorso:** canvas alto 1024 px, largo `round(1024 × d / h)`, minimo 48. Fondo pieno, più una banda di luce larga il 18 % a destra al 12 % di bianco e una d'ombra a sinistra al 25 % di nero. Testo ruotato −90° (dal basso verso l'alto): titolo in Newsreader 600, con dimensione = min(larghezza × 0,5, 64 px), ellissi se supera il 70 % dell'altezza; in fondo, il cognome del primo autore in Instrument Sans 600 maiuscolo, a 0,55 del titolo, con spaziatura +8 %. Prima di disegnare si attende `document.fonts.load()` per i due font.
3. **Retro:** canvas 1024 × 1536. Margini 12 % in orizzontale e 14 % in verticale. In alto il titolo (Newsreader 600, 72 px, a capo); poi la `trama` in Newsreader 400, 34/49 px, al 90 % di opacità, al massimo 18 righe con ellissi; in fondo l'autore in maiuscoletto 30 px. Senza trama: solo titolo e autore centrati.
4. Le texture sono in cache per `libro.id`, con `dispose()` allo smontaggio.

**Luci.**
- `ambientLight` 0,55.
- `directionalLight` #fff1dc, intensità 1,1, posizione (3, 4, 5).
- `directionalLight` di riempimento 0,35 da (−4, 1, 2).
- Ombra: `ContactShadows` di drei (opacity 0,35, blur 2,5, far 4, `frames={1}`).
- Ambiente opzionale: `Environment preset="apartment"` con `environmentIntensity` 0,3 (solo da 768 px).

**Camera.** `PerspectiveCamera`, fov 30, posizione (0, 0,2, 7), con `lookAt` al centro; il libro alto 21 cm occupa circa il 56 % dell'altezza del canvas.

**Rotazione e limiti.** Rotazione a riposo: Y 28°, X −6°. Il resto è come in §10.1: Y libera, X ±20°, inerzia 0,92, doppio tocco +180°, zoom 0,8–1,6×. L'implementazione è custom con pointer events sul canvas (`touch-action: none`), non OrbitControls, per controllare limiti e inerzia. Le transizioni verso un angolo usano un tween di 480 ms con `ease-standard`.

**Prestazioni** (telefono di fascia media):
- `<Canvas dpr={[1, 2]} frameloop="demand" gl={{ antialias: true, powerPreference: 'low-power' }}>`;
- `invalidate()` solo durante gesti e animazioni;
- texture della copertina ridimensionata a max 1024 px di altezza;
- dorso e retro generati una volta sola;
- import dinamico `next/dynamic` con `ssr: false`; mentre carica si mostra la copertina 2D nella stessa posizione;
- alla perdita del contesto WebGL si torna alla vista 2D.

---


**Zoom e ombra.** Libro e `ContactShadows` stanno nello stesso gruppo (`Palco`): lo zoom (0,8–1,6×) scala il gruppo, quindi l'ombra resta appoggiata sotto il libro e cresce o si riduce con lui. La scala raggiunge il valore richiesto in modo morbido (circa il 90 % in 160 ms; istantanea con movimento ridotto). L'ombra si ricalcola a ogni fotogramma disegnato (`frames: Infinity`, risoluzione 256): con `frameloop="demand"` succede solo mentre la scena si muove, così segue anche la rotazione.

**Precaricamento** (`src/modules/libro3d/precarica.ts`). Il modello 3D si prepara prima che il libro venga aperto:
- a pagina ferma (`requestIdleCallback`, o 1,5 s dopo in Safari): in Libreria il codice della scena (three.js, il pezzo più pesante) e copertina + colore dei primi 3 libri in lettura; nel flusso di aggiunta il solo codice della scena;
- all'intenzione (mouse sopra, focus o tocco su un dorso o sulla scheda «Sto leggendo»): copertina (dal proxy `/api/copertina`, come la usa la scena) e colore dominante di quel libro, una volta per sessione;
- con «Risparmio dati» o connessione 2G il precaricamento a pagina ferma non parte; quello all'intenzione sì (è un libro solo).
Aprendo il libro la scena è già scaricata, la copertina è nella cache del browser e dorso e retro hanno subito il colore giusto.

**Copertine di Google Books:** l'effetto «pagina arrotolata» (`edge=curl`) si toglie dagli indirizzi, sia nuovi (catalogo) sia già salvati (`senzaArricciatura` in `BookCover` e nella scena).
## 20. Colore dominante della copertina · `coloreDominante.ts`

- Le immagini di Google Books e Open Library spesso non hanno CORS: si passa da un route handler `GET /api/copertina?url=…`, che accetta solo gli host consentiti, risponde con `Cache-Control: public, max-age=604800` e un timeout di 4 s.
- L'immagine si disegna su un canvas 24×36; si fa la media dei pixel escludendo i quasi bianchi (L > 0,92) e i quasi neri (L < 0,06); si tiene il risultato in OKLCH limitando la croma a 0,16.
- Il risultato va salvato in cache, in memoria e in `localStorage` per `libro.id`. Non è un campo del DB: se serve lato server, va calcolato a ogni build della libreria.
- Fallback: `tinta-N`.

---

## 21. Note finali per l'implementazione

- **Mutazioni:** Server Actions con aggiornamento ottimistico (`useOptimistic`). In caso di errore si torna indietro e compare il toast generico con «Riprova».
- **RLS:**
  - `libro_utente`, `scaffale`, `sessione` e `gusti` filtrati per `user_id = auth.uid()`;
  - `articolo` visibile pubblicamente solo se `pubblicato`; scrivibile dall'autore se `bozza` o `da_rivedere`; l'admin può tutto;
  - `profilo.ruolo` modificabile solo dall'admin.
- **Prototipo di riferimento:** artboard «Prototipo · premi Play» nel canvas (pagina «Libreria e aggiunta»). Riproduce il flusso libreria → + → ISBN o scansione → ricerca → anteprima 3D (rotazione con trascinamento e pulsanti Fronte/Dorso/Retro) → stato → posizionamento (tocco sui dorsi o frecce) → libreria con il libro posato e il toast «Annulla».
- **Contenuti dei mockup:** libri, autori, editori, articoli e persone dei mockup sono inventati e servono solo come esempio. Le copertine sono disegnate in CSS e prendono il posto delle immagini vere.
