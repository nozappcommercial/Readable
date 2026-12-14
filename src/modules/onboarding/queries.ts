import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Gusti } from "./types";

/** Gusti salvati, con i libri amati già risolti dal catalogo. */
export async function getGusti(): Promise<Gusti | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("reading_preferences").select("genres, authors, loved_books, yearly_goal").maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const ids = (data.loved_books as string[]).filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const { data: libri } = ids.length
    ? await supabase.from("books").select("id, isbn13, title, authors, cover_thumb_url").in("id", ids)
    : { data: [] };
  return { generi: data.genres, autori: data.authors, libriAmati: libri ?? [], obiettivo: data.yearly_goal ?? 24 };
}
