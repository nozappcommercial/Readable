-- =========================================================
-- Altezza dei libri già salvati: segna quando l'abbiamo cercata,
-- così i libri senza misure nelle fonti non vengono ricercati a ogni visita.
-- =========================================================

alter table public.books add column if not exists height_checked_at timestamptz;

-- I libri che hanno già un'altezza valida non vanno cercati.
update public.books set height_checked_at = now() where height_cm is not null and height_checked_at is null;

create index if not exists books_altezza_da_cercare_idx on public.books (id)
  where height_cm is null and height_checked_at is null;
