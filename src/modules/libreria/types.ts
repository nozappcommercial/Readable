import type { StatoLibro } from "@/ui/Stato";
import type { LibroVisuale } from "@/modules/libro/types";

export type Disposizione = "verticale" | "inclinato" | "sdraiato" | "pila" | "vetrina";

export type LibroInScaffale = {
  id: string;
  status: StatoLibro;
  shelf_id: string;
  position: number;
  disposizione: Disposizione;
  /** Gradi con segno: negativi = verso sinistra; null = 12° verso destra. */
  inclinazione: number | null;
  pila_id: string | null;
  pila_ordine: number | null;
  book: LibroVisuale;
};

/** Un posto sullo scaffale: un libro (in qualunque disposizione) o una pila. */
export type ShelfItem =
  | { type: "book"; id: string; libro: LibroInScaffale; disposizione: Exclude<Disposizione, "pila">; inclinazione: number | null }
  | { type: "pila"; id: string; pilaId: string; libri: LibroInScaffale[] };

export type Scaffale = { id: string; name: string; position: number };

export type ScaffaleConLibri = Scaffale & { libri: LibroInScaffale[] };

export type InLettura = { id: string; titolo: string; autori: string[]; pagine: number | null; pagina: number; libro: LibroVisuale; aggiornato: string };

export type DatiLibreria = {
  scaffali: ScaffaleConLibri[];
  inLettura: InLettura[];
  obiettivo: { anno: number; letti: number; obiettivo: number | null; /** Libri finiti in ciascun mese dell'anno (12 valori). */ mesi: number[] };
  totale: number;
};
