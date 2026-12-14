"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { impostaToast } from "@/core/auth";
import { isbnCitati, sanificaHtml } from "@/modules/blog/html";
import { libroPerIsbn } from "@/modules/libro/catalogo";
import { normalizeIsbn } from "@/modules/aggiungi/isbn";
import { GENERI } from "@/modules/onboarding/constants";
import type { LibroDaCitare } from "./types";

export type DatiArticolo = {
  id: string | null;
  title: string;
  excerpt: string;
  content: string;
  cover_url: string | null;
  tags: string[];
  book_ids: string[];
};

const slugify = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80) || "articolo";

const testoSemplice = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

async function libriDaCitazioni(supabase: Awaited<ReturnType<typeof createClient>>, html: string, ids: string[]) {
  const isbn = isbnCitati(html);
  if (!isbn.length) return [...new Set(ids)];
  const { data } = await supabase.from("books").select("id").in("isbn13", isbn);
  return [...new Set([...ids, ...(data ?? []).map((b) => b.id)])];
}

async function scrivi(d: DatiArticolo, invia: boolean): Promise<{ ok: true; id: string; salvato: string } | { ok: false; errore: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, errore: "rete" };
  const content = sanificaHtml(d.content);
  const campi = {
    title: d.title.trim() || "Senza titolo",
    excerpt: d.excerpt.trim().slice(0, 200) || null,
    content,
    cover_url: d.cover_url,
    tags: d.tags.filter((t) => (GENERI as readonly string[]).includes(t)),
    book_ids: await libriDaCitazioni(supabase, content, d.book_ids),
    updated_at: new Date().toISOString(),
    ...(invia ? { status: "submitted", submitted_at: new Date().toISOString() } : {}),
  };
  if (d.id) {
    const { data, error } = await supabase.from("posts").update(campi).eq("id", d.id).select("id, updated_at").maybeSingle();
    if (error || !data) return { ok: false, errore: "rete" };
    return { ok: true, id: data.id, salvato: data.updated_at };
  }
  const { data: profilo } = await supabase.from("profiles").select("display_name").eq("id", auth.user.id).maybeSingle();
  const { data, error } = await supabase
    .from("posts")
    .insert({ ...campi, status: invia ? "submitted" : "draft", slug: `${slugify(campi.title)}-${Date.now().toString(36)}`, author_id: auth.user.id, author_name: profilo?.display_name ?? null })
    .select("id, updated_at")
    .single();
  if (error) return { ok: false, errore: "rete" };
  return { ok: true, id: data.id, salvato: data.updated_at };
}

/** Salvataggio della bozza (anche automatico, 2 s dopo l'ultima modifica). Lo stato non cambia. */
export async function salvaBozza(d: DatiArticolo) {
  return scrivi(d, false);
}

/** «Invia per approvazione»: titolo, sommario, testo ≥ 300 caratteri e almeno un genere. */
export async function inviaArticolo(d: DatiArticolo) {
  const errori: Record<string, string> = {};
  if (!d.title.trim()) errori.titolo = "Scrivi un titolo.";
  if (!d.excerpt.trim()) errori.sommario = "Scrivi un sommario.";
  if (testoSemplice(d.content).length < 300) errori.testo = "Il testo deve avere almeno 300 caratteri.";
  if (!d.tags.length) errori.generi = "Scegli almeno un genere.";
  if (Object.keys(errori).length) return { ok: false as const, errori };
  const r = await scrivi(d, true);
  if (!r.ok) return { ok: false as const, errori: {}, rete: true };
  await impostaToast("Inviato. Ti avvisiamo quando un admin lo approva.");
  return { ok: true as const };
}

/** Cerca un libro da citare: ISBN (con ricerca esterna) o titolo nel catalogo. */
export async function cercaLibroDaCitare(q: string): Promise<LibroDaCitare[]> {
  const testo = q.trim();
  if (testo.length < 2) return [];
  const supabase = await createClient();
  const isbn = normalizeIsbn(testo);
  if (isbn) {
    const r = await libroPerIsbn(isbn);
    return "libro" in r ? [r.libro] : [];
  }
  const pulito = testo.replace(/[%_,()]/g, " ");
  const { data } = await supabase
    .from("books")
    .select("id, isbn13, title, authors, cover_url, cover_thumb_url, page_count")
    .not("isbn13", "is", null)
    .ilike("title", `%${pulito}%`)
    .limit(8);
  return (data ?? []) as LibroDaCitare[];
}

// ---------- Admin ----------
export async function approva(id: string) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("posts")
    .update({ status: "published", published_at: new Date().toISOString(), review_note: null, reviewed_by: auth.user?.id ?? null })
    .eq("id", id)
    .select("slug")
    .maybeSingle();
  if (error || !data) return { ok: false as const };
  refresh();
  return { ok: true as const, slug: data.slug as string };
}

export async function rimandaIndietro(id: string, nota: string) {
  if (!nota.trim()) return { ok: false as const, errore: "Scrivi una nota per l'autore." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase
    .from("posts")
    .update({ status: "rejected", review_note: nota.trim(), reviewed_by: auth.user?.id ?? null, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { ok: false as const, errore: "Non riusciamo a salvare. Controlla la connessione." };
  refresh();
  return { ok: true as const };
}
