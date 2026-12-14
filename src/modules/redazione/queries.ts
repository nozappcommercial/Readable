import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ArticoloRedazione, LibroDaCitare } from "./types";

const CAMPI = "id, slug, title, excerpt, content, cover_url, tags, book_ids, status, review_note, reviewed_by, author_id, author_name, submitted_at, updated_at, published_at";

/** Articoli dell'autore: «Da rivedere» in cima, poi per data di modifica. */
export async function getMieiArticoli(autore: string): Promise<ArticoloRedazione[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("posts").select(CAMPI).eq("author_id", autore).order("updated_at", { ascending: false });
  if (error) throw error;
  return (data as ArticoloRedazione[]).sort((a, b) => Number(b.status === "rejected") - Number(a.status === "rejected"));
}

export async function getArticoloRedazione(id: string): Promise<ArticoloRedazione | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("posts").select(CAMPI).eq("id", id).maybeSingle();
  if (error) throw error;
  return data as ArticoloRedazione | null;
}

/** Coda dell'admin: articoli inviati, il più vecchio in fondo. */
export async function getCoda(): Promise<ArticoloRedazione[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("posts").select(CAMPI).eq("status", "submitted").order("submitted_at", { ascending: false });
  if (error) throw error;
  return data as ArticoloRedazione[];
}

export async function contaCoda() {
  const supabase = await createClient();
  const { count } = await supabase.from("posts").select("id", { count: "exact", head: true }).eq("status", "submitted");
  return count ?? 0;
}

export async function libriPerId(ids: string[]): Promise<LibroDaCitare[]> {
  if (!ids.length) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("books").select("id, isbn13, title, authors, cover_url, cover_thumb_url, page_count").in("id", ids);
  return (data ?? []) as LibroDaCitare[];
}

/** Nome dell'admin che ha rimandato indietro l'articolo. */
export async function nomeProfilo(id: string | null) {
  if (!id) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("display_name").eq("id", id).maybeSingle();
  return data?.display_name ?? null;
}
