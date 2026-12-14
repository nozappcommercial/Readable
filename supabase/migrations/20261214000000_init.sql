-- =========================================================
-- La tua libreria · schema iniziale (MVP)
-- Ogni modulo ha le sue tabelle; nuove funzioni = nuove migrazioni.
-- =========================================================

-- ---------- Nucleo: profili ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role text not null default 'reader' check (role in ('reader', 'editor', 'admin')),
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profili: leggo il mio" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profili: modifico il mio" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Il ruolo (reader/editor/admin) si cambia solo dal pannello Supabase.
revoke update on public.profiles from authenticated;
grant update (display_name, onboarded_at) on public.profiles to authenticated;

-- Crea il profilo alla registrazione.
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_editor()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('editor', 'admin')
  );
$$;

-- ---------- Modulo onboarding: gusti del lettore ----------
create table public.reading_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  genres text[] not null default '{}',
  authors text[] not null default '{}',
  loved_books text[] not null default '{}',
  yearly_goal int check (yearly_goal is null or yearly_goal > 0),
  updated_at timestamptz not null default now()
);

alter table public.reading_preferences enable row level security;

create policy "gusti: tutto sui miei" on public.reading_preferences
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------- Modulo books: catalogo condiviso (cache delle API) ----------
create table public.books (
  id uuid primary key default gen_random_uuid(),
  isbn13 text unique,
  isbn10 text,
  title text not null,
  subtitle text,
  authors text[] not null default '{}',
  publisher text,
  published_date text,
  page_count int,
  language text,
  categories text[] not null default '{}',
  cover_url text,
  description text,
  source text not null default 'manual' check (source in ('google_books', 'open_library', 'manual')),
  created_at timestamptz not null default now()
);

create index books_title_idx on public.books using gin (to_tsvector('simple', title));

alter table public.books enable row level security;

create policy "libri: lettura per utenti" on public.books
  for select to authenticated using (true);
create policy "libri: inserimento per utenti" on public.books
  for insert to authenticated with check (true);

-- ---------- Modulo library: scaffali e libri dell'utente ----------
create table public.shelves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  position double precision not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create type public.reading_status as enum ('to_read', 'reading', 'read', 'abandoned');

create table public.user_books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete restrict,
  status public.reading_status not null default 'to_read',
  shelf_id uuid references public.shelves (id) on delete set null,
  position double precision not null default 0,
  rating smallint check (rating between 1 and 5),
  started_at date,
  finished_at date,
  notes text,
  added_at timestamptz not null default now(),
  unique (user_id, book_id)
);

create index user_books_user_idx on public.user_books (user_id, status, position);

alter table public.shelves enable row level security;
alter table public.user_books enable row level security;

create policy "scaffali: tutto sui miei" on public.shelves
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "libreria: tutto sui miei" on public.user_books
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------- Modulo stats: sessioni di lettura ----------
create table public.reading_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_book_id uuid not null references public.user_books (id) on delete cascade,
  read_on date not null default current_date,
  minutes int not null check (minutes > 0),
  pages int check (pages is null or pages >= 0),
  created_at timestamptz not null default now()
);

create index reading_sessions_user_idx on public.reading_sessions (user_id, read_on);

alter table public.reading_sessions enable row level security;

create policy "sessioni: tutto sulle mie" on public.reading_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------- Modulo blog: articoli con flusso redazionale ----------
-- L'editor scrive (draft) e invia (submitted); l'admin approva (published) o rifiuta (rejected).
create function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create type public.post_status as enum ('draft', 'submitted', 'published', 'rejected');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  content text not null default '',
  cover_url text,
  author_id uuid references public.profiles (id) on delete set null default auth.uid(),
  author_name text,
  tags text[] not null default '{}',          -- generi: collegano articoli e gusti
  book_ids uuid[] not null default '{}',      -- libri citati nell'articolo
  status public.post_status not null default 'draft',
  review_note text,                            -- motivo del rifiuto, scritto dall'admin
  submitted_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index posts_published_idx on public.posts (status, published_at desc);
create index posts_tags_idx on public.posts using gin (tags);

alter table public.posts enable row level security;

create policy "articoli: pubblicati visibili a tutti" on public.posts
  for select to anon, authenticated
  using (status = 'published' and published_at <= now());

create policy "articoli: l'editor vede i suoi" on public.posts
  for select to authenticated
  using ((select public.is_editor()) and author_id = (select auth.uid()));

create policy "articoli: l'editor crea bozze o invia" on public.posts
  for insert to authenticated
  with check ((select public.is_editor()) and author_id = (select auth.uid()) and status in ('draft', 'submitted'));

create policy "articoli: l'editor modifica i suoi non pubblicati" on public.posts
  for update to authenticated
  using ((select public.is_editor()) and author_id = (select auth.uid()) and status in ('draft', 'submitted', 'rejected'))
  with check (author_id = (select auth.uid()) and status in ('draft', 'submitted'));

create policy "articoli: l'admin fa tutto" on public.posts
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
