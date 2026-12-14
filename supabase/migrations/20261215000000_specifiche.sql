-- =========================================================
-- Readable · adeguamento alle specifiche di implementazione
-- - posizioni dei libri numerate per scaffale (1..n) con RPC transazionali;
-- - scaffale di partenza per ogni utente;
-- - flusso redazionale: l'editor modifica solo bozze e articoli da rivedere;
-- - nomi visibili allo staff, bucket per le copertine degli articoli.
-- =========================================================

-- ---------- Scaffale di partenza ----------
-- Ogni utente ha almeno uno scaffale: i libri senza scaffale finiscono lì.
create or replace function public.scaffale_di_partenza(p_user uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  select id into v_id from public.shelves where user_id = p_user order by position, created_at limit 1;
  if v_id is null then
    insert into public.shelves (user_id, name, position) values (p_user, 'La mia libreria', 1)
    returning id into v_id;
  end if;
  return v_id;
end;
$$;

revoke execute on function public.scaffale_di_partenza(uuid) from public, anon, authenticated;

-- Utenti esistenti: assegna uno scaffale ai libri che non ne hanno.
do $$
declare
  r record;
begin
  for r in select distinct user_id from public.user_books where shelf_id is null loop
    update public.user_books
      set shelf_id = public.scaffale_di_partenza(r.user_id)
      where user_id = r.user_id and shelf_id is null;
  end loop;
end;
$$;

-- Rinumera le posizioni di uno scaffale da 1 a n, mantenendo l'ordine.
create or replace function public.rinumera_scaffale(p_shelf uuid)
returns void language sql security definer set search_path = '' as $$
  update public.user_books ub
    set position = numerati.n
    from (
      select id, row_number() over (order by position, added_at) as n
      from public.user_books where shelf_id = p_shelf
    ) numerati
    where ub.id = numerati.id;
$$;

revoke execute on function public.rinumera_scaffale(uuid) from public, anon, authenticated;

do $$
declare
  s record;
begin
  for s in select id from public.shelves loop
    perform public.rinumera_scaffale(s.id);
  end loop;
end;
$$;

-- Rinumera anche l'ordine degli scaffali.
update public.shelves sh
  set position = numerati.n
  from (
    select id, row_number() over (partition by user_id order by position, created_at) as n
    from public.shelves
  ) numerati
  where sh.id = numerati.id;

-- ---------- RPC: sposta un libro (riordino e cambio scaffale) ----------
create or replace function public.sposta_libro(
  p_libro_utente_id uuid,
  p_scaffale_id uuid,
  p_nuova_posizione int
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_vecchio uuid;
  v_n int;
  v_pos int;
begin
  select shelf_id into v_vecchio from public.user_books
    where id = p_libro_utente_id and user_id = v_user
    for update;
  if not found then
    raise exception 'libro non trovato' using errcode = 'P0002';
  end if;
  perform 1 from public.shelves where id = p_scaffale_id and user_id = v_user;
  if not found then
    raise exception 'scaffale non trovato' using errcode = 'P0002';
  end if;

  -- Toglie il libro dalla fila di partenza.
  update public.user_books set position = position - 1
    where shelf_id = v_vecchio and user_id = v_user
      and position > (select position from public.user_books where id = p_libro_utente_id);

  select count(*) into v_n from public.user_books
    where shelf_id = p_scaffale_id and user_id = v_user and id <> p_libro_utente_id;
  v_pos := greatest(1, least(coalesce(p_nuova_posizione, v_n + 1), v_n + 1));

  -- Fa spazio nella fila d'arrivo.
  update public.user_books set position = position + 1
    where shelf_id = p_scaffale_id and user_id = v_user
      and id <> p_libro_utente_id and position >= v_pos;

  update public.user_books set shelf_id = p_scaffale_id, position = v_pos
    where id = p_libro_utente_id;

  perform public.rinumera_scaffale(p_scaffale_id);
  if v_vecchio is distinct from p_scaffale_id and v_vecchio is not null then
    perform public.rinumera_scaffale(v_vecchio);
  end if;
end;
$$;

grant execute on function public.sposta_libro(uuid, uuid, int) to authenticated;

-- ---------- RPC: metti un libro nuovo sullo scaffale ----------
create or replace function public.metti_libro(
  p_book_id uuid,
  p_stato public.reading_status,
  p_scaffale_id uuid,
  p_posizione int
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_n int;
  v_pos int;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'accesso richiesto' using errcode = '42501';
  end if;
  perform 1 from public.shelves where id = p_scaffale_id and user_id = v_user;
  if not found then
    raise exception 'scaffale non trovato' using errcode = 'P0002';
  end if;

  select count(*) into v_n from public.user_books where shelf_id = p_scaffale_id;
  v_pos := greatest(1, least(coalesce(p_posizione, v_n + 1), v_n + 1));

  update public.user_books set position = position + 1
    where shelf_id = p_scaffale_id and position >= v_pos;

  insert into public.user_books (user_id, book_id, status, shelf_id, position, started_at, finished_at)
  values (
    v_user, p_book_id, p_stato, p_scaffale_id, v_pos,
    case when p_stato = 'reading' then current_date end,
    case when p_stato = 'read' then current_date end
  )
  returning id into v_id;

  perform public.rinumera_scaffale(p_scaffale_id);
  return v_id;
end;
$$;

grant execute on function public.metti_libro(uuid, public.reading_status, uuid, int) to authenticated;

-- ---------- RPC: sposta uno scaffale su o giù ----------
create or replace function public.sposta_scaffale(p_scaffale_id uuid, p_direzione int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_pos double precision;
  v_altro uuid;
  v_altra_pos double precision;
begin
  select position into v_pos from public.shelves where id = p_scaffale_id and user_id = v_user;
  if not found then
    raise exception 'scaffale non trovato' using errcode = 'P0002';
  end if;
  if p_direzione < 0 then
    select id, position into v_altro, v_altra_pos from public.shelves
      where user_id = v_user and position < v_pos order by position desc limit 1;
  else
    select id, position into v_altro, v_altra_pos from public.shelves
      where user_id = v_user and position > v_pos order by position limit 1;
  end if;
  if v_altro is null then
    return;
  end if;
  update public.shelves set position = v_altra_pos where id = p_scaffale_id;
  update public.shelves set position = v_pos where id = v_altro;
end;
$$;

grant execute on function public.sposta_scaffale(uuid, int) to authenticated;

-- Il nuovo utente parte con uno scaffale.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  insert into public.shelves (user_id, name, position) values (new.id, 'La mia libreria', 1);
  return new;
end;
$$;

-- ---------- Profili: lo staff vede i nomi (per autori e admin) ----------
create policy "profili: lo staff vede i nomi" on public.profiles
  for select to authenticated using ((select public.is_editor()));

-- ---------- Articoli: flusso redazionale ----------
-- L'editor modifica solo bozze e articoli da rivedere; può salvarli come bozza o inviarli.
drop policy if exists "articoli: l'editor modifica i suoi non pubblicati" on public.posts;
create policy "articoli: l'editor modifica bozze e da rivedere" on public.posts
  for update to authenticated
  using ((select public.is_editor()) and author_id = (select auth.uid()) and status in ('draft', 'rejected'))
  with check (author_id = (select auth.uid()) and status in ('draft', 'rejected', 'submitted'));

-- L'editor può eliminare le proprie bozze.
create policy "articoli: l'editor elimina le sue bozze" on public.posts
  for delete to authenticated
  using ((select public.is_editor()) and author_id = (select auth.uid()) and status = 'draft');

-- ---------- Libri: chi è autenticato aggiorna i dati in cache (copertine, altezza) ----------
create policy "libri: aggiornamento per utenti" on public.books
  for update to authenticated using (true) with check (true);

create index if not exists books_authors_idx on public.books using gin (authors);

-- ---------- Storage: copertine degli articoli ----------
insert into storage.buckets (id, name, public)
values ('articoli', 'articoli', true)
on conflict (id) do nothing;

create policy "articoli: copertine visibili a tutti" on storage.objects
  for select to anon, authenticated using (bucket_id = 'articoli');

create policy "articoli: lo staff carica copertine" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'articoli' and (select public.is_editor()));

create policy "articoli: lo staff aggiorna copertine" on storage.objects
  for update to authenticated
  using (bucket_id = 'articoli' and (select public.is_editor()));

-- ---------- Generi: allinea i tag esistenti ai generi delle specifiche ----------
update public.posts set tags = array(
  select distinct case t
    when 'narrativa' then 'Narrativa contemporanea'
    when 'classici' then 'Classici'
    when 'giallo' then 'Gialli e thriller'
    when 'thriller' then 'Gialli e thriller'
    when 'fantasy' then 'Fantasy'
    when 'fantascienza' then 'Fantascienza'
    when 'romance' then 'Romance'
    when 'storico' then 'Narrativa storica'
    when 'horror' then 'Horror'
    when 'saggistica' then 'Saggistica'
    when 'biografie' then 'Saggistica'
    when 'poesia' then 'Poesia'
    when 'fumetti' then 'Fumetti e graphic novel'
    when 'crescita personale' then 'Saggistica'
    else t end
  from unnest(tags) as t
);

update public.reading_preferences set genres = array(
  select distinct case g
    when 'narrativa' then 'Narrativa contemporanea'
    when 'classici' then 'Classici'
    when 'giallo' then 'Gialli e thriller'
    when 'thriller' then 'Gialli e thriller'
    when 'fantasy' then 'Fantasy'
    when 'fantascienza' then 'Fantascienza'
    when 'romance' then 'Romance'
    when 'storico' then 'Narrativa storica'
    when 'horror' then 'Horror'
    when 'saggistica' then 'Saggistica'
    when 'biografie' then 'Saggistica'
    when 'poesia' then 'Poesia'
    when 'fumetti' then 'Fumetti e graphic novel'
    when 'crescita personale' then 'Saggistica'
    else g end
  from unnest(genres) as g
);
