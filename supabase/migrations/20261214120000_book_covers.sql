-- Copertine: cover_url = alta risoluzione (per il 3D), cover_thumb_url = miniatura (per le liste).
-- Se cover_url è null l'app mostra il modello a tinta unita.
alter table public.books add column cover_thumb_url text;

-- Altezza del libro in cm (da Google Books, quando c'è): serve al modello 3D.
alter table public.books add column height_cm numeric(5, 2);
