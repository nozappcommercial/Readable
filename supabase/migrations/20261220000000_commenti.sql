-- =========================================================
-- Commenti agli articoli pubblicati.
-- Tutti leggono i commenti degli articoli pubblicati; chi ha un account commenta e
-- cancella i propri; l'admin cancella qualsiasi commento.
-- Nome e ruolo dell'autore sono copiati dal profilo alla scrittura (i profili non sono
-- leggibili dagli altri utenti), così il commento resta firmato anche se il nome cambia dopo.
-- =========================================================

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  author_name text not null default 'Lettore',
  author_staff boolean not null default false,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index post_comments_post_idx on public.post_comments (post_id, created_at);
create index post_comments_user_idx on public.post_comments (user_id, created_at desc);

alter table public.post_comments enable row level security;

create policy "commenti: visibili sugli articoli pubblicati" on public.post_comments
  for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and p.status = 'published'));

create policy "commenti: chi ha un account commenta gli articoli pubblicati" on public.post_comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.posts p where p.id = post_id and p.status = 'published')
  );

create policy "commenti: cancello i miei, l'admin tutti" on public.post_comments
  for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- I commenti non si modificano: si cancellano e si riscrivono.
revoke update on public.post_comments from anon, authenticated;

-- Alla scrittura: autore = chi è collegato, firma dal profilo, testo ripulito,
-- e al massimo 5 commenti al minuto per persona.
create function public.prepara_commento()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  nome text;
  ruolo text;
begin
  new.user_id := (select auth.uid());
  new.body := btrim(new.body);
  new.created_at := now();
  select nullif(btrim(p.display_name), ''), p.role into nome, ruolo
    from public.profiles p where p.id = new.user_id;
  new.author_name := coalesce(nome, 'Lettore');
  new.author_staff := coalesce(ruolo in ('editor', 'admin'), false);
  if (select count(*) from public.post_comments c
      where c.user_id = new.user_id and c.created_at > now() - interval '1 minute') >= 5 then
    raise exception 'troppi_commenti' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger prepara_commento
  before insert on public.post_comments
  for each row execute function public.prepara_commento();
