-- Dati di esempio per lo sviluppo locale.
insert into public.posts (slug, title, excerpt, content, author_name, tags, status, published_at) values
  ('benvenuti', 'Benvenuti nella libreria',
   'Perché abbiamo creato questo spazio per chi ama i libri.',
   E'Questo è il primo articolo del blog.\n\nQui racconteremo libri, autori e letture da non perdere.',
   'La redazione', '{narrativa}', 'published', now()),
  ('gialli-per-l-inverno', 'Cinque gialli per le sere d''inverno',
   'Una selezione per chi ama i misteri.',
   E'Un articolo di esempio sui gialli.\n\nSostituiscilo con i contenuti veri.',
   'La redazione', '{giallo,thriller}', 'published', now());
