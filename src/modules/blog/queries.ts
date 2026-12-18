import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Articolo, ArticoloSintesi, Commento, LibroCitato } from "./types";

const CAMPI = "id, slug, title, excerpt, content, cover_url, author_name, tags, published_at";
export const PER_PAGINA = 12;

/** Utente attuale senza chiamata di rete (verifica locale del JWT), o null. */
export async function utenteVeloce() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
}

export async function listArticoli(opz: { genere?: string | null; limite?: number } = {}): Promise<{ articoli: ArticoloSintesi[]; altri: boolean }> {
  const supabase = await createClient();
  const limite = opz.limite ?? PER_PAGINA;
  let q = supabase.from("posts").select(CAMPI).eq("status", "published").order("published_at", { ascending: false }).limit(limite + 1);
  if (opz.genere) q = q.contains("tags", [opz.genere]);
  const { data, error } = await q;
  if (error) throw error;
  return { articoli: (data as ArticoloSintesi[]).slice(0, limite), altri: data.length > limite };
}

/** Generi presenti negli articoli pubblicati. */
export async function generiPubblicati(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("posts").select("tags").eq("status", "published");
  if (error) throw error;
  const conta = new Map<string, number>();
  data.forEach((r) => (r.tags as string[]).forEach((t) => conta.set(t, (conta.get(t) ?? 0) + 1)));
  return [...conta.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g);
}

export async function getArticolo(slug: string): Promise<Articolo | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("posts").select(`${CAMPI}, book_ids`).eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) throw error;
  return data as Articolo | null;
}

/** Libri citati, con il libro_utente di chi legge se ce l'ha. */
export async function libriCitati(ids: string[], isbn: string[], utente: string | null): Promise<LibroCitato[]> {
  if (ids.length === 0 && isbn.length === 0) return [];
  const supabase = await createClient();
  const filtri = [ids.length ? `id.in.(${ids.join(",")})` : null, isbn.length ? `isbn13.in.(${isbn.join(",")})` : null].filter(Boolean).join(",");
  const { data, error } = await supabase.from("books").select("id, isbn13, title, authors, page_count, cover_url, cover_thumb_url").or(filtri);
  if (error) throw error;
  const miei = new Map<string, string>();
  if (utente && data.length) {
    const { data: ub } = await supabase.from("user_books").select("id, book_id").in("book_id", data.map((b) => b.id));
    (ub ?? []).forEach((r) => miei.set(r.book_id, r.id));
  }
  // Ordine: quello del testo, poi gli altri.
  const ordine = [...isbn, ...ids];
  return data
    .map((b) => ({ ...b, mio: miei.get(b.id) ?? null }))
    .sort((a, b) => {
      const ia = ordine.findIndex((x) => x === a.isbn13 || x === a.id);
      const ib = ordine.findIndex((x) => x === b.isbn13 || x === b.id);
      return ia - ib;
    });
}

/** Commenti di un articolo pubblicato, dal più vecchio, e chi legge (per mostrare «Elimina» sui suoi o a tutti se admin). */
export async function getCommenti(postId: string): Promise<{ commenti: Commento[]; utente: string | null; admin: boolean }> {
  const supabase = await createClient();
  const utente = await utenteVeloce();
  const [{ data, error }, ruolo] = await Promise.all([
    supabase.from("post_comments").select("id, user_id, author_name, author_staff, body, created_at").eq("post_id", postId).order("created_at", { ascending: true }).limit(200),
    utente ? supabase.from("profiles").select("role").eq("id", utente).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (error) throw error;
  return { commenti: (data ?? []) as Commento[], utente, admin: ruolo.data?.role === "admin" };
}
