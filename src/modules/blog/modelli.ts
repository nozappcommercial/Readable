import type { Articolo, LibroCitato } from "./types";

/**
 * Modelli di articolo per verificare l'impaginazione (staff: /blog/modello). Non stanno nel database:
 * coprono i casi limite che un articolo vero può avere, così si controllano spazi, a capo e componenti in tutti i temi.
 */

const P = (t: string) => `<p>${t}</p>`;
const LOREM =
  "Leggere la sera, con la luce bassa e il telefono lontano, cambia il modo in cui una storia ci resta addosso. Le pagine scorrono più lente, i personaggi hanno il tempo di sedersi accanto a noi e certe frasi tornano il giorno dopo, mentre aspettiamo il tram.";

const LIBRI: LibroCitato[] = [
  { id: "modello-1", isbn13: "9780141439518", title: "Pride and Prejudice", authors: ["Jane Austen"], page_count: 480, cover_url: "https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg", cover_thumb_url: null, mio: null },
  { id: "modello-2", isbn13: "9788807900389", title: "Il nome della rosa, edizione con un titolo molto lungo per provare gli a capo nella scheda", authors: ["Umberto Eco"], page_count: 624, cover_url: null, cover_thumb_url: null, mio: null },
  { id: "modello-3", isbn13: "9788845292613", title: "Le città invisibili", authors: ["Italo Calvino"], page_count: 164, cover_url: "https://covers.openlibrary.org/b/isbn/9788845292613-L.jpg", cover_thumb_url: null, mio: null },
];

type Modello = { tipo: string; nome: string; descrizione: string; articolo: Articolo; libri: LibroCitato[] };

const base = (tipo: string): Omit<Articolo, "title" | "content"> => ({
  id: `modello-${tipo}`,
  slug: `modello-${tipo}`,
  excerpt: null,
  cover_url: null,
  author_name: "Redazione Readable",
  tags: ["Consigli di lettura"],
  published_at: "2026-12-15T09:00:00Z",
  book_ids: [],
});

export const MODELLI: Modello[] = [
  {
    tipo: "completo",
    nome: "Completo",
    descrizione: "Copertina, sommario, titoli, elenchi, citazione, link e tre libri citati (uno nel testo).",
    libri: LIBRI,
    articolo: {
      ...base("completo"),
      title: "Dieci libri da leggere quando le giornate si accorciano",
      excerpt: "Romanzi lunghi, raccolte brevi e un classico da riprendere: una lista per l'inverno, con qualche consiglio su come leggerli.",
      cover_url: "https://covers.openlibrary.org/b/isbn/9780141439518-L.jpg",
      tags: ["Liste", "Inverno"],
      content: [
        P(LOREM),
        "<h2>Perché d'inverno si legge meglio</h2>",
        P(`${LOREM} <a href="https://example.com">Un link nel testo</a>, <strong>una parola in grassetto</strong> e <em>una in corsivo</em>.`),
        "<blockquote><p>«Non è vero che abbiamo poco tempo: la verità è che ne perdiamo molto.» — una citazione per provare il rientro e il corsivo.</p></blockquote>",
        "<h3>Tre regole semplici</h3>",
        "<ul><li>Una sola pagina prima di dormire, poi si vede.</li><li>Un libro in borsa, uno sul comodino: mai lo stesso.</li><li>Una voce di elenco molto lunga, che va a capo su più righe anche su un telefono piccolo, per vedere il rientro della seconda riga.</li></ul>",
        `<div data-cited-book="${LIBRI[0].isbn13}"></div>`,
        "<h2>Come scegliere</h2>",
        "<ol><li>Parti da un autore che conosci.</li><li>Poi prova il suo libro meno famoso.</li><li>Infine, lasciati consigliare da chi legge cose diverse da te.</li></ol>",
        P(LOREM),
      ].join(""),
    },
  },
  {
    tipo: "titolo-lungo",
    nome: "Titolo lunghissimo",
    descrizione: "Titolo e sommario molto lunghi, parole senza spazi, nessuna copertina e nessun libro citato.",
    libri: [],
    articolo: {
      ...base("titolo-lungo"),
      title: "Precipitevolissimevolmente: un titolo eccezionalmente lungo per capire come vanno a capo le parole lunghissime su uno schermo stretto",
      excerpt:
        "Un sommario che continua ben oltre le due righe, per verificare l'interlinea, il colore secondario e lo spazio prima della data, anche quando il testo è più lungo del solito.",
      tags: [],
      content: [P(LOREM), P("https://un-indirizzo-molto-lungo-senza-spazi.example.com/percorso/che/non/finisce/mai/e/deve/andare/a/capo"), P(LOREM)].join(""),
    },
  },
  {
    tipo: "breve",
    nome: "Breve",
    descrizione: "Solo due paragrafi, senza sommario né copertina: la pagina più corta possibile.",
    libri: [],
    articolo: { ...base("breve"), title: "Una nota veloce", content: [P("Una riga sola."), P(LOREM)].join("") },
  },
  {
    tipo: "libri",
    nome: "Molti libri citati",
    descrizione: "Tre libri nel testo, uno senza copertina e con titolo lungo, più la colonna «Libri citati».",
    libri: LIBRI,
    articolo: {
      ...base("libri"),
      title: "Tre libri, tre città",
      excerpt: "Un viaggio breve tra romanzi che hanno una città come protagonista.",
      content: LIBRI.map((l) => `${P(LOREM)}<div data-cited-book="${l.isbn13}"></div>`).join(""),
    },
  },
];

export const modello = (tipo: string) => MODELLI.find((m) => m.tipo === tipo);
