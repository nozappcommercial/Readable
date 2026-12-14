-- Dati di esempio per lo sviluppo locale.
insert into public.posts (slug, title, excerpt, content, author_name, tags, status, published_at) values
  ('benvenuti', 'Benvenuti nella libreria',
   'Perché abbiamo creato questo spazio per chi ama i libri.',
   '<p>Questo è il primo articolo del blog.</p><h2>Cosa troverete qui</h2><p>Qui racconteremo libri, autori e letture da non perdere.</p>',
   'La redazione', '{"Narrativa contemporanea"}', 'published', now()),
  ('gialli-per-l-inverno', 'Cinque gialli per le sere d''inverno',
   'Una selezione per chi ama i misteri.',
   '<p>Un articolo di esempio sui gialli.</p><p>Sostituiscilo con i contenuti veri.</p>',
   'La redazione', '{"Gialli e thriller"}', 'published', now());
