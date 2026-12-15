import "server-only";
import { createClient } from "@/lib/supabase/server";

export type DatiStatistiche = {
  libri: { id: string; status: string; finished_at: string | null; categories: string[]; pagine: number | null }[];
  sessioni: { id: string; read_on: string; minutes: number; pages: number | null; libroUtenteId: string; titolo: string; libro: { id: string; title: string; authors: string[]; cover_url: string | null; cover_thumb_url: string | null } }[];
  obiettivo: number | null;
};

export async function getDatiStatistiche(): Promise<DatiStatistiche> {
  const supabase = await createClient();
  const [libri, sessioni, gusti] = await Promise.all([
    supabase.from("user_books").select("id, status, finished_at, book:books(categories, page_count)"),
    supabase
      .from("reading_sessions")
      .select("id, read_on, minutes, pages, user_book_id, user_book:user_books(book:books(id, title, authors, cover_url, cover_thumb_url))")
      .order("read_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("reading_preferences").select("yearly_goal").maybeSingle(),
  ]);
  if (libri.error) throw libri.error;
  if (sessioni.error) throw sessioni.error;
  type L = { id: string; status: string; finished_at: string | null; book: { categories: string[]; page_count: number | null } };
  type S = { id: string; read_on: string; minutes: number; pages: number | null; user_book_id: string; user_book: { book: DatiStatistiche["sessioni"][number]["libro"] } | null };
  return {
    libri: (libri.data as unknown as L[]).map((l) => ({ id: l.id, status: l.status, finished_at: l.finished_at, categories: l.book?.categories ?? [], pagine: l.book?.page_count ?? null })),
    sessioni: (sessioni.data as unknown as S[])
      .filter((s) => s.user_book)
      .map((s) => ({ id: s.id, read_on: s.read_on, minutes: s.minutes, pages: s.pages, libroUtenteId: s.user_book_id, titolo: s.user_book!.book.title, libro: s.user_book!.book })),
    obiettivo: gusti.data?.yearly_goal ?? null,
  };
}
