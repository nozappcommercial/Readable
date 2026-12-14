-- =========================================================
-- Readable · disposizioni dei libri sugli scaffali
-- Ogni libro può stare in piedi, inclinato, sdraiato, in pila o in vetrina.
-- Una pila occupa un solo posto: tutti i suoi libri hanno la stessa position.
-- Le posizioni si numerano per «posto» (libro singolo o pila), da 1 a n.
-- =========================================================

alter table public.user_books
  add column disposizione text not null default 'verticale'
    check (disposizione in ('verticale', 'inclinato', 'sdraiato', 'pila', 'vetrina')),
  add column inclinazione smallint check (inclinazione between -16 and 16),
  add column pila_id uuid,
  add column pila_ordine smallint;

create index user_books_pila_idx on public.user_books (pila_id) where pila_id is not null;

-- Un libro in pila ha sempre pila_id e pila_ordine; fuori dalla pila non li ha.
alter table public.user_books add constraint user_books_pila_coerente check (
  (disposizione = 'pila' and pila_id is not null and pila_ordine is not null)
  or (disposizione <> 'pila' and pila_id is null and pila_ordine is null)
);

-- ---------- Rinumerazione per posti ----------
create or replace function public.rinumera_scaffale(p_shelf uuid)
returns void language sql security definer set search_path = '' as $$
  with posti as (
    select coalesce(pila_id, id) as chiave, min(position) as pos, min(added_at) as aggiunto
    from public.user_books where shelf_id = p_shelf
    group by coalesce(pila_id, id)
  ), numerati as (
    select chiave, row_number() over (order by pos, aggiunto) as n from posti
  )
  update public.user_books ub
    set position = numerati.n
    from numerati
    where ub.shelf_id = p_shelf and coalesce(ub.pila_id, ub.id) = numerati.chiave;
$$;

revoke execute on function public.rinumera_scaffale(uuid) from public, anon, authenticated;

-- Valore di position per mettere un posto in posizione k (1..n+1) tra gli altri posti, escluso «chiave».
create or replace function public.posizione_tra(p_shelf uuid, p_k int, p_escludi uuid)
returns double precision language sql stable security definer set search_path = '' as $$
  with posti as (
    select min(position) as pos from public.user_books
    where shelf_id = p_shelf and coalesce(pila_id, id) is distinct from p_escludi
    group by coalesce(pila_id, id)
  )
  select case
    when coalesce(p_k, 1000000) <= 1 then 0.5
    else coalesce(
      (select pos from posti order by pos offset coalesce(p_k, 1000000) - 2 limit 1),
      (select max(pos) from posti),
      0
    ) + 0.5
  end;
$$;

revoke execute on function public.posizione_tra(uuid, int, uuid) from public, anon, authenticated;

-- ---------- Regola dell'appoggio ----------
-- Un libro inclinato deve avere un vicino in piedi dal lato in cui pende; altrimenti torna in piedi.
-- inclinazione < 0 = verso sinistra; null o > 0 = verso destra.
create or replace function public.verifica_appoggi(p_shelf uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_vicino text;
begin
  if p_shelf is null then
    return;
  end if;
  for r in select id, position, inclinazione from public.user_books where shelf_id = p_shelf and disposizione = 'inclinato' loop
    select disposizione into v_vicino from public.user_books
      where shelf_id = p_shelf
        and position = r.position + case when coalesce(r.inclinazione, 12) < 0 then -1 else 1 end
      limit 1;
    if v_vicino is distinct from 'verticale' then
      update public.user_books set disposizione = 'verticale', inclinazione = null where id = r.id;
    end if;
  end loop;
end;
$$;

revoke execute on function public.verifica_appoggi(uuid) from public, anon, authenticated;

-- Spessore di un libro sdraiato in px (come la larghezza del dorso): clamp(22, 4 + pagine × 0,065, 56).
create or replace function public.spessore_libro(p_pagine int)
returns numeric language sql immutable set search_path = '' as $$
  select least(56, greatest(22, 4 + coalesce(p_pagine, 200) * 0.065));
$$;

-- Se in una pila resta un solo libro, la pila si scioglie e il libro torna sdraiato.
create or replace function public.chiudi_pila_se_sola(p_pila uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_pila is null then
    return;
  end if;
  if (select count(*) from public.user_books where pila_id = p_pila) = 1 then
    update public.user_books set disposizione = 'sdraiato', pila_id = null, pila_ordine = null where pila_id = p_pila;
  else
    update public.user_books ub set pila_ordine = n.o - 1
      from (select id, row_number() over (order by pila_ordine) as o from public.user_books where pila_id = p_pila) n
      where ub.id = n.id;
  end if;
end;
$$;

revoke execute on function public.chiudi_pila_se_sola(uuid) from public, anon, authenticated;

-- ---------- sposta_libro: ora per posti, e con l'opzione di spostare tutta la pila ----------
drop function if exists public.sposta_libro(uuid, uuid, int);
create or replace function public.sposta_libro(
  p_libro_utente_id uuid,
  p_scaffale_id uuid,
  p_nuova_posizione int,
  p_tutta_la_pila boolean default false
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_vecchio uuid;
  v_pila uuid;
  v_chiave uuid;
  v_pos double precision;
begin
  select shelf_id, pila_id into v_vecchio, v_pila from public.user_books
    where id = p_libro_utente_id and user_id = v_user for update;
  if not found then
    raise exception 'libro non trovato' using errcode = 'P0002';
  end if;
  perform 1 from public.shelves where id = p_scaffale_id and user_id = v_user;
  if not found then
    raise exception 'scaffale non trovato' using errcode = 'P0002';
  end if;

  if v_pila is not null and p_tutta_la_pila then
    v_chiave := v_pila;
    v_pos := public.posizione_tra(p_scaffale_id, p_nuova_posizione, v_chiave);
    update public.user_books set shelf_id = p_scaffale_id, position = v_pos where pila_id = v_pila;
  else
    -- Il libro esce dalla pila e diventa un posto a sé, in piedi.
    if v_pila is not null then
      update public.user_books set disposizione = 'verticale', pila_id = null, pila_ordine = null where id = p_libro_utente_id;
      perform public.chiudi_pila_se_sola(v_pila);
    end if;
    v_pos := public.posizione_tra(p_scaffale_id, p_nuova_posizione, p_libro_utente_id);
    update public.user_books set shelf_id = p_scaffale_id, position = v_pos where id = p_libro_utente_id;
  end if;

  perform public.rinumera_scaffale(p_scaffale_id);
  perform public.verifica_appoggi(p_scaffale_id);
  if v_vecchio is distinct from p_scaffale_id then
    perform public.rinumera_scaffale(v_vecchio);
    perform public.verifica_appoggi(v_vecchio);
  end if;
end;
$$;

grant execute on function public.sposta_libro(uuid, uuid, int, boolean) to authenticated;

-- ---------- metti_libro: inserisce per posti ----------
create or replace function public.metti_libro(
  p_book_id uuid,
  p_stato public.reading_status,
  p_scaffale_id uuid,
  p_posizione int
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'accesso richiesto' using errcode = '42501';
  end if;
  perform 1 from public.shelves where id = p_scaffale_id and user_id = v_user;
  if not found then
    raise exception 'scaffale non trovato' using errcode = 'P0002';
  end if;
  insert into public.user_books (user_id, book_id, status, shelf_id, position, started_at, finished_at)
  values (
    v_user, p_book_id, p_stato, p_scaffale_id, public.posizione_tra(p_scaffale_id, p_posizione, null),
    case when p_stato = 'reading' then current_date end,
    case when p_stato = 'read' then current_date end
  )
  returning id into v_id;
  perform public.rinumera_scaffale(p_scaffale_id);
  perform public.verifica_appoggi(p_scaffale_id);
  return v_id;
end;
$$;

-- ---------- imposta_disposizione ----------
create or replace function public.imposta_disposizione(p_libro_utente_id uuid, p_disposizione text, p_inclinazione smallint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  r record;
  v_vicino text;
begin
  select id, shelf_id, position, pila_id into r from public.user_books
    where id = p_libro_utente_id and user_id = v_user for update;
  if not found then
    raise exception 'libro non trovato' using errcode = 'P0002';
  end if;
  if p_disposizione not in ('verticale', 'inclinato', 'sdraiato', 'vetrina') then
    raise exception 'disposizione non valida: per la pila usa impila' using errcode = '22023';
  end if;
  if p_disposizione = 'inclinato' and (p_inclinazione is not null and (abs(p_inclinazione) < 8 or abs(p_inclinazione) > 16)) then
    raise exception 'inclinazione tra 8 e 16 gradi' using errcode = '22023';
  end if;

  -- Esce dalla pila: diventa un posto subito dopo la pila.
  if r.pila_id is not null then
    update public.user_books set pila_id = null, pila_ordine = null, position = r.position + 0.5 where id = r.id;
    perform public.chiudi_pila_se_sola(r.pila_id);
    perform public.rinumera_scaffale(r.shelf_id);
    select position into r.position from public.user_books where id = r.id;
  end if;

  if p_disposizione = 'inclinato' then
    select disposizione into v_vicino from public.user_books
      where shelf_id = r.shelf_id
        and position = r.position + case when coalesce(p_inclinazione, 12) < 0 then -1 else 1 end
      limit 1;
    if v_vicino is distinct from 'verticale' then
      raise exception 'senza_appoggio' using errcode = 'P0001', hint = 'Serve un libro in piedi dal lato in cui pende.';
    end if;
  end if;

  update public.user_books
    set disposizione = p_disposizione,
        inclinazione = case when p_disposizione = 'inclinato' then p_inclinazione end
    where id = r.id;
  perform public.verifica_appoggi(r.shelf_id);
end;
$$;

grant execute on function public.imposta_disposizione(uuid, text, smallint) to authenticated;

-- ---------- impila: crea la pila o aggiunge il libro in cima (massimo 6, altezza ≤ ripiano) ----------
create or replace function public.impila(p_libro_utente_id uuid, p_sopra_libro_utente_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  r record;
  s record;
  v_pila uuid;
  v_conta int;
  v_altezza numeric;
begin
  if p_libro_utente_id = p_sopra_libro_utente_id then
    raise exception 'un libro non si impila su se stesso' using errcode = '22023';
  end if;
  select ub.id, ub.shelf_id, ub.pila_id, b.page_count into r
    from public.user_books ub join public.books b on b.id = ub.book_id
    where ub.id = p_libro_utente_id and ub.user_id = v_user for update of ub;
  if not found then
    raise exception 'libro non trovato' using errcode = 'P0002';
  end if;
  select id, shelf_id, position, pila_id, disposizione into s from public.user_books
    where id = p_sopra_libro_utente_id and user_id = v_user for update;
  if not found then
    raise exception 'libro non trovato' using errcode = 'P0002';
  end if;
  if s.pila_id is null and s.disposizione <> 'sdraiato' then
    raise exception 'si impila solo su un libro sdraiato o su una pila' using errcode = '22023';
  end if;
  if r.pila_id is not null and r.pila_id = s.pila_id then
    return s.pila_id;
  end if;

  v_pila := coalesce(s.pila_id, gen_random_uuid());
  select count(*), coalesce(sum(public.spessore_libro(b.page_count)), 0) into v_conta, v_altezza
    from public.user_books ub join public.books b on b.id = ub.book_id
    where (s.pila_id is not null and ub.pila_id = s.pila_id) or (s.pila_id is null and ub.id = s.id);
  if v_conta >= 6 or v_altezza + public.spessore_libro(r.page_count) > 178 then
    raise exception 'pila_piena' using errcode = 'P0001', hint = 'La pila è già alta quanto il ripiano.';
  end if;

  -- Il libro sotto diventa (o resta) parte della pila.
  if s.pila_id is null then
    update public.user_books set disposizione = 'pila', pila_id = v_pila, pila_ordine = 1 where id = s.id;
  else
    update public.user_books set pila_ordine = pila_ordine + 1 where pila_id = v_pila;
  end if;

  -- Il libro preso lascia il suo posto (e la sua pila, se ne aveva una) e va in cima.
  if r.pila_id is not null then
    update public.user_books set pila_id = null, pila_ordine = null where id = r.id;
    perform public.chiudi_pila_se_sola(r.pila_id);
  end if;
  update public.user_books
    set disposizione = 'pila', inclinazione = null, pila_id = v_pila, pila_ordine = 0, shelf_id = s.shelf_id, position = s.position
    where id = r.id;

  perform public.rinumera_scaffale(s.shelf_id);
  perform public.verifica_appoggi(s.shelf_id);
  if r.shelf_id is distinct from s.shelf_id then
    perform public.rinumera_scaffale(r.shelf_id);
    perform public.verifica_appoggi(r.shelf_id);
  end if;
  return v_pila;
end;
$$;

grant execute on function public.impila(uuid, uuid) to authenticated;

-- ---------- riordina_pila: ordine dall'alto (0) verso il basso ----------
create or replace function public.riordina_pila(p_pila_id uuid, p_ordine uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_conta int;
begin
  select count(*) into v_conta from public.user_books where pila_id = p_pila_id and user_id = v_user;
  if v_conta = 0 then
    raise exception 'pila non trovata' using errcode = 'P0002';
  end if;
  if v_conta <> coalesce(array_length(p_ordine, 1), 0)
     or exists (select 1 from public.user_books where pila_id = p_pila_id and not (id = any (p_ordine))) then
    raise exception 'l''ordine deve contenere tutti i libri della pila' using errcode = '22023';
  end if;
  update public.user_books ub set pila_ordine = o.i - 1
    from unnest(p_ordine) with ordinality as o(id, i)
    where ub.id = o.id and ub.pila_id = p_pila_id;
end;
$$;

grant execute on function public.riordina_pila(uuid, uuid[]) to authenticated;

-- ---------- sciogli_pila: i libri tornano sdraiati, uno accanto all'altro, nello stesso punto ----------
create or replace function public.sciogli_pila(p_pila_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_shelf uuid;
begin
  select shelf_id into v_shelf from public.user_books where pila_id = p_pila_id and user_id = v_user limit 1;
  if not found then
    raise exception 'pila non trovata' using errcode = 'P0002';
  end if;
  -- Dalla base verso la cima, da sinistra a destra.
  update public.user_books ub
    set disposizione = 'sdraiato', pila_id = null, pila_ordine = null,
        position = ub.position + (n.totale - ub.pila_ordine) * 0.01
    from (select count(*) as totale from public.user_books where pila_id = p_pila_id) n
    where ub.pila_id = p_pila_id;
  perform public.rinumera_scaffale(v_shelf);
  perform public.verifica_appoggi(v_shelf);
end;
$$;

grant execute on function public.sciogli_pila(uuid) to authenticated;
