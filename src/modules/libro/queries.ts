import "server-only";
import { createClient } from "@/lib/supabase/server";
import { CAMPI_LIBRO, type LibroUtente, type Sessione } from "./types";

export type DettaglioLibro = LibroUtente & {
  sessioni: Sessione[];
  scaffale: { id: string; nome: string; posizione: number; totale: number } | null;
  scaffali: { id: string; name: string; conta: number }[];
};

/** Libro dell'utente con sessioni e scaffale. Null se non esiste o è di un altro (RLS). */
export async function getDettaglioLibro(id: string): Promise<DettaglioLibro | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_books")
    .select(`id, status, shelf_id, position, rating, started_at, finished_at, notes, book:books(${CAMPI_LIBRO}), sessioni:reading_sessions(id, read_on, minutes, pages)`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const riga = data as unknown as LibroUtente & { sessioni: Sessione[] };

  const [{ data: scaffali }, { data: conteggi }] = await Promise.all([
    supabase.from("shelves").select("id, name").order("position"),
    supabase.from("user_books").select("shelf_id"),
  ]);
  const conta = (sid: string) => (conteggi ?? []).filter((c) => c.shelf_id === sid).length;
  const mio = (scaffali ?? []).find((s) => s.id === riga.shelf_id);
  return {
    ...riga,
    sessioni: [...riga.sessioni].sort((a, b) => (a.read_on < b.read_on ? 1 : -1)),
    scaffale: mio ? { id: mio.id, nome: mio.name, posizione: riga.position, totale: conta(mio.id) } : null,
    scaffali: (scaffali ?? []).map((s) => ({ id: s.id, name: s.name, conta: conta(s.id) })),
  };
}

/** Libri dell'utente per il foglio «Registra una sessione» (prima quelli in lettura). */
export async function getLibriPerSessione() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_books")
    .select("id, status, book:books(id, title, authors, cover_url, cover_thumb_url, page_count), sessioni:reading_sessions(pages)");
  if (error) throw error;
  type Riga = { id: string; status: string; book: { id: string; title: string; authors: string[]; cover_url: string | null; cover_thumb_url: string | null; page_count: number | null }; sessioni: { pages: number | null }[] };
  return (data as unknown as Riga[])
    .map((r) => ({
      id: r.id,
      inLettura: r.status === "reading",
      libro: { ...r.book, height_cm: null },
      pagina: Math.min(r.book.page_count ?? Infinity, r.sessioni.reduce((a, s) => a + (s.pages ?? 0), 0)),
    }))
    .sort((a, b) => Number(b.inLettura) - Number(a.inLettura) || a.libro.title.localeCompare(b.libro.title, "it"));
}
