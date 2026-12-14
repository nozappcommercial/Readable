import type { ArticoloSintesi } from "@/ui/Articoli";

export type { ArticoloSintesi };

export type LibroCitato = {
  id: string;
  isbn13: string | null;
  title: string;
  authors: string[];
  page_count: number | null;
  cover_url: string | null;
  cover_thumb_url: string | null;
  /** id del libro_utente se è già nella libreria di chi legge. */
  mio: string | null;
};

export type Articolo = ArticoloSintesi & { book_ids: string[] };
