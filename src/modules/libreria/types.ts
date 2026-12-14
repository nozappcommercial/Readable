import type { StatoLibro } from "@/ui/Stato";
import type { LibroVisuale } from "@/modules/libro/types";

export type LibroInScaffale = {
  id: string;
  status: StatoLibro;
  shelf_id: string;
  position: number;
  book: LibroVisuale;
};

export type Scaffale = { id: string; name: string; position: number };

export type ScaffaleConLibri = Scaffale & { libri: LibroInScaffale[] };

export type InLettura = { id: string; titolo: string; autori: string[]; pagine: number | null; pagina: number; libro: LibroVisuale; aggiornato: string };

export type DatiLibreria = {
  scaffali: ScaffaleConLibri[];
  inLettura: InLettura[];
  obiettivo: { anno: number; letti: number; obiettivo: number | null };
  totale: number;
};
