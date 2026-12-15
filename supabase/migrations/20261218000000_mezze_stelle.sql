-- =========================================================
-- Voto con mezza stella: da intero 1–5 a mezzi punti 0,5–5.
-- I voti esistenti restano uguali (3 → 3,0). Le policy RLS su user_books non cambiano.
-- =========================================================

alter table public.user_books drop constraint if exists user_books_rating_check;

alter table public.user_books
  alter column rating type numeric(2, 1) using rating::numeric(2, 1);

alter table public.user_books
  add constraint user_books_rating_check check (rating between 0.5 and 5 and rating * 2 = floor(rating * 2));
