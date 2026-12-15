import "server-only";
import { createClient } from "@/lib/supabase/server";
import { paginaAttuale } from "@/modules/libro/types";
import type { DatiLibreria, LibroInScaffale, Scaffale } from "./types";
import { libriPerMese } from "@/ui/luna/DodiciLune";

const CAMPI_VISUALI = "id, title, authors, cover_url, cover_thumb_url, page_count, height_cm";

export async function getScaffali(): Promise<Scaffale[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("shelves").select("id, name, position").order("position");
  if (error) throw error;
  return data as Scaffale[];
}

/** Scaffali (in ordine) con i dorsi, libri in lettura con la pagina attuale, obiettivo dell'anno. */
export async function getLibreria(anno: number): Promise<DatiLibreria> {
  const supabase = await createClient();
  const { count } = await supabase.from("shelves").select("id", { count: "exact", head: true });
  if (!count) await supabase.rpc("assicura_profilo");
  const [scaffali, libri, gusti] = await Promise.all([
    supabase.from("shelves").select("id, name, position").order("position"),
    supabase
      .from("user_books")
      .select(`id, status, shelf_id, position, disposizione, inclinazione, pila_id, pila_ordine, finished_at, added_at, started_at, book:books(${CAMPI_VISUALI}), sessioni:reading_sessions(pages, read_on)`)
      .order("position")
      .order("pila_ordine", { nullsFirst: true }),
    supabase.from("reading_preferences").select("yearly_goal").maybeSingle(),
  ]);
  if (scaffali.error) throw scaffali.error;
  if (libri.error) throw libri.error;

  type Riga = LibroInScaffale & { finished_at: string | null; added_at: string; started_at: string | null; sessioni: { pages: number | null; read_on: string }[] };
  const righe = libri.data as unknown as Riga[];
  const primo = scaffali.data[0]?.id;

  const elenco = (scaffali.data as Scaffale[]).map((s) => ({
    ...s,
    libri: righe
      .filter((r) => (r.shelf_id ?? primo) === s.id)
      .map(({ id, status, shelf_id, position, disposizione, inclinazione, pila_id, pila_ordine, book }) => ({
        id,
        status,
        shelf_id: shelf_id ?? s.id,
        position,
        disposizione,
        inclinazione,
        pila_id,
        pila_ordine,
        book,
      })),
  }));

  const inLettura = righe
    .filter((r) => r.status === "reading")
    .map((r) => {
      const ultima = r.sessioni.reduce((max, s) => (s.read_on > max ? s.read_on : max), r.started_at ?? r.added_at);
      return {
        id: r.id,
        titolo: r.book.title,
        autori: r.book.authors,
        pagine: r.book.page_count,
        pagina: paginaAttuale(r.book.page_count, r.sessioni),
        libro: r.book,
        aggiornato: ultima,
      };
    })
    .sort((a, b) => (a.aggiornato < b.aggiornato ? 1 : -1));

  return {
    scaffali: elenco,
    inLettura,
    obiettivo: {
      anno,
      letti: righe.filter((r) => r.status === "read" && r.finished_at?.startsWith(String(anno))).length,
      obiettivo: gusti.data?.yearly_goal ?? null,
      mesi: libriPerMese(righe, anno),
    },
    totale: righe.length,
  };
}

/** L'utente ha già i gusti? (per mandarlo all'onboarding dopo il primo accesso) */
export async function haGusti() {
  const supabase = await createClient();
  const { data } = await supabase.from("reading_preferences").select("user_id").maybeSingle();
  return !!data;
}

