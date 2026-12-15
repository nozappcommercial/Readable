-- =========================================================
-- Temi «Luna»: tema (argento | raccolto | eclissi) e luna (chiara | scura | sistema) sul profilo.
-- Le policy RLS esistenti bastano: "profili: modifico il mio" permette di aggiornare solo la propria riga.
-- Gli utenti possono aggiornare solo alcune colonne (il ruolo resta fuori): si aggiungono tema e luna.
-- =========================================================

alter table public.profiles
  add column if not exists tema text not null default 'raccolto' check (tema in ('argento', 'raccolto', 'eclissi')),
  add column if not exists luna text not null default 'sistema' check (luna in ('chiara', 'scura', 'sistema'));

grant update (tema, luna) on public.profiles to authenticated;
