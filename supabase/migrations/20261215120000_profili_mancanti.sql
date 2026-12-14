-- =========================================================
-- Readable · profili e scaffali mancanti
-- Gli account creati prima del trigger handle_new_user non hanno
-- un profilo né uno scaffale: li creiamo ora, e l'app può
-- ricrearli da sola se mancano (assicura_profilo).
-- =========================================================

-- Profili per gli utenti che non ce l'hanno.
insert into public.profiles (id, display_name)
select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

-- Uno scaffale per ogni profilo che non ne ha.
insert into public.shelves (user_id, name, position)
select p.id, 'La mia libreria', 1
from public.profiles p
where not exists (select 1 from public.shelves s where s.user_id = p.id);

-- Chiamata dall'app a ogni apertura della libreria: crea profilo e scaffale se mancano.
create or replace function public.assicura_profilo()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    return;
  end if;
  insert into public.profiles (id, display_name)
  select u.id, coalesce(u.raw_user_meta_data ->> 'full_name', split_part(u.email, '@', 1))
  from auth.users u where u.id = v_user
  on conflict (id) do nothing;
  perform public.scaffale_di_partenza(v_user);
end;
$$;

revoke execute on function public.assicura_profilo() from public, anon;
grant execute on function public.assicura_profilo() to authenticated;
