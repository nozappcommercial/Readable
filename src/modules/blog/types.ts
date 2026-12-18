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

export type Commento = {
  id: string;
  user_id: string;
  author_name: string;
  /** L'autore è della redazione (editor o admin) quando ha scritto. */
  author_staff: boolean;
  body: string;
  created_at: string;
};

export type EsitoCommento = { ok: true } | { ok: false; errore: string };

/** Lunghezza massima di un commento (la stessa del vincolo nel database). */
export const MAX_COMMENTO = 1000;
