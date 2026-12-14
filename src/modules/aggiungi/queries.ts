import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ScaffaleConLibri } from "@/modules/libreria/types";

const CAMPI_VISUALI = "id, title, authors, cover_url, cover_thumb_url, page_count, height_cm";

/** Scaffali con i dorsi, per la vista di posizionamento. Il primo è l'ultimo usato. */
export async function getScaffaliPerPosizionare(): Promise<{ scaffali: ScaffaleConLibri[]; ultimoUsato: string | null }> {
  const supabase = await createClient();
  // Senza scaffali non si può posizionare: crea quello di partenza.
  const { count } = await supabase.from("shelves").select("id", { count: "exact", head: true });
  if (!count) await supabase.rpc("assicura_profilo");
  const [scaffali, libri] = await Promise.all([
    supabase.from("shelves").select("id, name, position").order("position"),
    supabase.from("user_books").select(`id, status, shelf_id, position, disposizione, inclinazione, pila_id, pila_ordine, added_at, book:books(${CAMPI_VISUALI})`).order("position").order("pila_ordine", { nullsFirst: true }),
  ]);
  if (scaffali.error) throw scaffali.error;
  if (libri.error) throw libri.error;
  type Riga = ScaffaleConLibri["libri"][number] & { added_at: string };
  const righe = libri.data as unknown as Riga[];
  const ultimo = [...righe].sort((a, b) => (a.added_at < b.added_at ? 1 : -1))[0];
  return {
    scaffali: scaffali.data.map((s) => ({ ...s, libri: righe.filter((r) => r.shelf_id === s.id) })),
    ultimoUsato: ultimo?.shelf_id ?? null,
  };
}
