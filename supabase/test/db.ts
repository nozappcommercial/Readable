import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Database di prova in memoria (PGlite): stub minimi di Supabase (auth, storage, ruoli)
 * e tutte le migrazioni del progetto, in ordine.
 */
const STUB = `
create role anon; create role authenticated;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
`;

export async function creaDb() {
  const db = new PGlite();
  await db.exec(STUB);
  const cartella = join(process.cwd(), "supabase/migrations");
  for (const f of readdirSync(cartella).filter((x) => x.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(cartella, f), "utf8"));
  }
  return db;
}

export async function comeUtente(db: PGlite, uid: string) {
  await db.exec(`select set_config('test.uid', '${uid}', false)`);
}
