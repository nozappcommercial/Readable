"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { cercaGoogleBooks } from "@/modules/libro/catalogo";
import { GENERI } from "./constants";
import type { Gusti, LibroAmato, RisultatiRicerca } from "./types";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Cerca un autore o un titolo: prima il catalogo locale, poi Google Books. */
export async function cercaAutoriLibri(q: string): Promise<RisultatiRicerca> {
  const testo = q.trim();
  if (testo.length < 2) return { autori: [], libri: [] };
  const supabase = await createClient();
  const pulito = testo.replace(/[%_,()]/g, " ");
  const { data: locali } = await supabase
    .from("books")
    .select("id, isbn13, title, authors, cover_thumb_url")
    .ilike("title", `%${pulito}%`)
    .limit(5);
  const esterni = await cercaGoogleBooks(testo, 12);

  const libri: LibroAmato[] = [];
  const visti = new Set<string>();
  for (const l of [...(locali ?? []), ...esterni]) {
    const k = norm(l.title);
    if (visti.has(k)) continue;
    visti.add(k);
    libri.push({ id: "id" in l ? (l.id as string) : undefined, isbn13: l.isbn13, title: l.title, authors: l.authors, cover_thumb_url: l.cover_thumb_url });
  }
  const autori = [...new Set([...(locali ?? []), ...esterni].flatMap((l) => l.authors))]
    .filter((a) => norm(a).includes(norm(testo)) || norm(testo).split(/\s+/).some((p) => p.length > 2 && norm(a).includes(p)))
    .slice(0, 4);
  return { autori, libri: libri.slice(0, 6) };
}

/** Porta i libri amati nel catalogo (serve l'id per i consigli). */
async function idCatalogo(libri: LibroAmato[]) {
  const supabase = await createClient();
  const ids: string[] = [];
  for (const l of libri.slice(0, 30)) {
    if (l.id) {
      ids.push(l.id);
      continue;
    }
    if (l.isbn13) {
      const { data } = await supabase.from("books").select("id").eq("isbn13", l.isbn13).maybeSingle();
      if (data) {
        ids.push(data.id);
        continue;
      }
    }
    const { data } = await supabase
      .from("books")
      .insert({ isbn13: l.isbn13, title: l.title, authors: l.authors, cover_thumb_url: l.cover_thumb_url, source: "google_books" })
      .select("id")
      .single();
    if (data) ids.push(data.id);
  }
  return ids;
}

/** Un'unica upsert dei gusti. */
export async function salvaGusti(g: Partial<Gusti>): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false };
  const riga: Record<string, unknown> = { user_id: auth.user.id, updated_at: new Date().toISOString() };
  if (g.generi) riga.genres = g.generi.filter((x) => (GENERI as readonly string[]).includes(x));
  if (g.autori) riga.authors = g.autori.map((a) => a.trim()).filter(Boolean).slice(0, 30);
  if (g.libriAmati) riga.loved_books = await idCatalogo(g.libriAmati);
  if (g.obiettivo !== undefined) riga.yearly_goal = Math.max(1, Math.min(365, Math.round(g.obiettivo)));
  const { error } = await supabase.from("reading_preferences").upsert(riga);
  if (error) return { ok: false };
  await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", auth.user.id);
  refresh();
  return { ok: true };
}

/** «Salta»: non chiedere più l'onboarding (oltre al localStorage del client). */
export async function saltaOnboarding() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", auth.user.id);
}
