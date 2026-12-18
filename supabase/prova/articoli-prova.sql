-- =========================================================
-- Articoli di prova per il Blog (non è una migrazione).
-- Da eseguire nell'SQL Editor di Supabase: pubblica 6 articoli con slug «prova-…»,
-- che compaiono nell'elenco del Blog, nelle pagine degli articoli e nei Consigli (i tag sono i generi
-- dell'onboarding, `GENERI` in src/modules/onboarding/constants.ts).
-- Si può rieseguire: aggiorna gli articoli già presenti.
-- I libri citati (data-cited-book) compaiono solo se quell'ISBN è già nel catalogo (tabella books).
--
-- Per toglierli tutti:
--   delete from public.posts where slug like 'prova-%';
-- =========================================================

insert into public.posts (slug, title, excerpt, content, cover_url, author_name, tags, status, published_at)
values
(
  'prova-libri-per-l-inverno',
  'Sei libri da leggere quando le giornate si accorciano',
  'Romanzi lunghi, classici da riprendere e un paio di sorprese: una lista per le sere d''inverno, con qualche consiglio su come leggerli.',
  $$<p>D'inverno il tempo per leggere sembra allungarsi: si esce meno, la luce cala presto e un libro sul comodino diventa il modo più semplice per chiudere la giornata. Questa lista mescola libri lunghi, da accompagnare per settimane, e libri brevi da finire in un fine settimana.</p>
<h2>Per chi ha tempo</h2>
<p>I romanzi lunghi d'inverno funzionano meglio: si torna ogni sera nello stesso mondo, con gli stessi personaggi, e la storia diventa un'abitudine. Non serve leggere tanto ogni volta; serve tornarci.</p>
<div data-cited-book="9780547928227"></div>
<h3>Tre regole semplici</h3>
<ul><li>Una sola pagina prima di dormire, poi si vede.</li><li>Un libro in borsa e uno sul comodino: mai lo stesso.</li><li>Se dopo cinquanta pagine non ti prende, lascialo andare senza sensi di colpa.</li></ul>
<h2>Per chi ha poco tempo</h2>
<p>Un classico breve si finisce in due sere e lascia qualcosa per giorni. Vale la pena riprendere anche un libro letto a scuola: da adulti si leggono cose diverse.</p>
<div data-cited-book="9780141439518"></div>
<blockquote><p>«Leggere d'inverno è come accendere una lampada in più.» — una frase che ci ripetiamo in redazione.</p></blockquote>
<p>Se hai un consiglio da aggiungere, mettilo sul tuo scaffale «Da leggere»: è il primo passo per non dimenticarlo.</p>$$,
  'https://covers.openlibrary.org/b/isbn/9780547928227-L.jpg',
  'Redazione Readable',
  array['Fantasy', 'Classici'],
  'published',
  now() - interval '2 days'
),
(
  'prova-perche-rileggere-i-classici',
  'Perché rileggere un classico da adulti',
  'Il libro è lo stesso, noi no. Rileggere un romanzo incontrato a scuola è il modo più rapido per accorgersi di quanto siamo cambiati.',
  $$<p>Molti classici li abbiamo incontrati presto, spesso per obbligo. Rileggerli dopo anni è un'esperienza diversa: i personaggi che ci sembravano antipatici diventano comprensibili, le scene che saltavamo diventano le più belle.</p>
<h2>Cosa cambia alla seconda lettura</h2>
<ol><li><strong>Il ritmo.</strong> Senza la fretta del compito, le descrizioni smettono di essere un ostacolo.</li><li><strong>I dettagli.</strong> Si notano le battute, i silenzi, le cose non dette.</li><li><strong>Il finale.</strong> Sapere come va a finire libera l'attenzione per il come.</li></ol>
<div data-cited-book="9780451524935"></div>
<p>Un consiglio pratico: tieni una matita accanto e segna a margine le frasi che ti colpiscono. Alla terza rilettura, fra qualche anno, saranno un diario di chi eri.</p>$$,
  'https://covers.openlibrary.org/b/isbn/9780451524935-L.jpg',
  'Redazione Readable',
  array['Classici'],
  'published',
  now() - interval '6 days'
),
(
  'prova-fantascienza-per-iniziare',
  'Fantascienza per chi non legge fantascienza',
  'Niente astronavi obbligatorie: tre libri che usano il futuro per parlare di noi, adatti anche a chi pensa che il genere non faccia per sé.',
  $$<p>La fantascienza ha fama di genere per pochi, pieno di tecnologia e parole inventate. In realtà i libri migliori del genere parlano di cose molto concrete: cosa ci rende umani, cosa siamo disposti a perdere, chi decide cosa è vero.</p>
<h2>Da dove cominciare</h2>
<p>Il consiglio è partire da romanzi brevi, con una sola idea forte. Philip K. Dick, per esempio, costruisce storie intere attorno a una domanda semplice e inquietante.</p>
<div data-cited-book="9780345404473"></div>
<h3>Se ti è piaciuto</h3>
<ul><li>Cerca altri libri dello stesso autore: le sue ossessioni ritornano.</li><li>Guarda il film tratto dal romanzo, poi rileggi l'inizio del libro.</li><li>Prova una raccolta di racconti: sono il formato naturale del genere.</li></ul>
<p>E se proprio non ti convince, nessun problema: lo scaffale «Abbandonati» esiste apposta.</p>$$,
  'https://covers.openlibrary.org/b/isbn/9780345404473-L.jpg',
  'Redazione Readable',
  array['Fantascienza'],
  'published',
  now() - interval '11 days'
),
(
  'prova-gialli-classici',
  'Il giallo perfetto esiste? Un piccolo elogio dei classici del genere',
  'Un delitto, un gruppo chiuso di sospettati e un investigatore che nota quello che noi non notiamo: perché la formula funziona ancora.',
  $$<p>Il giallo classico ha regole precise: tutti gli indizi sono davanti al lettore, ma disposti in modo che non li veda. È un patto onesto, e quando funziona il finale sembra insieme sorprendente e inevitabile.</p>
<div data-cited-book="9780062693662"></div>
<h2>Come leggerlo</h2>
<p>Prova a fermarti prima dell'ultimo capitolo e a scrivere su un foglio il nome del colpevole. Non importa se sbagli: rileggendo, scoprirai dove ti sei fatto portare fuori strada.</p>
<blockquote><p>Il miglior complimento per un giallo: «Avrei dovuto capirlo».</p></blockquote>$$,
  null,
  'Redazione Readable',
  array['Gialli e thriller', 'Classici'],
  'published',
  now() - interval '17 days'
),
(
  'prova-saggi-che-si-leggono-come-romanzi',
  'Saggi che si leggono come romanzi',
  'Storia, scienza e idee raccontate con il passo di una storia: una porta d''ingresso alla saggistica per chi legge soprattutto narrativa.',
  $$<p>Un buon saggio divulgativo ha una tensione narrativa: pone una domanda all'inizio e la scioglie pagina dopo pagina. Per chi legge soprattutto romanzi è il modo più naturale per avvicinarsi alla saggistica.</p>
<h2>Un consiglio di metodo</h2>
<p>Leggi un capitolo alla volta e fermati: i saggi chiedono tempo per sedimentare. Annotare una frase per capitolo aiuta a ricordare il filo del discorso.</p>
<div data-cited-book="9780062316097"></div>
<p>Non serve finirli d'un fiato. Un saggio può restare sul comodino per mesi, alternato a un romanzo, e funzionare benissimo lo stesso.</p>$$,
  'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg',
  'Redazione Readable',
  array['Saggistica'],
  'published',
  now() - interval '24 days'
),
(
  'prova-nota-breve',
  'Una nota veloce: lo scaffale «Da leggere» non è una colpa',
  null,
  $$<p>Avere tanti libri da leggere non è un debito da saldare, è una riserva. Va bene aggiungerne più di quanti se ne finiscano: vuol dire che la curiosità corre più veloce del tempo.</p>
<p>Ogni tanto, però, vale la pena riguardarlo e togliere quelli che non ci chiamano più. Fa spazio, e quelli che restano sembrano subito più vicini.</p>$$,
  null,
  'Redazione Readable',
  array['Narrativa contemporanea'],
  'published',
  now() - interval '30 days'
)
on conflict (slug) do update set
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  cover_url = excluded.cover_url,
  author_name = excluded.author_name,
  tags = excluded.tags,
  status = excluded.status,
  published_at = excluded.published_at,
  updated_at = now();
