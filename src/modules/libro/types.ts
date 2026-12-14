import type { StatoLibro } from "@/ui/Stato";

/** Libro del catalogo condiviso (tabella books). */
export type Libro = {
  id: string;
  isbn13: string | null;
  title: string;
  subtitle: string | null;
  authors: string[];
  publisher: string | null;
  published_date: string | null;
  page_count: number | null;
  height_cm: number | null;
  categories: string[];
  cover_url: string | null;
  cover_thumb_url: string | null;
  description: string | null;
};

export type LibroInput = Omit<Libro, "id"> & {
  isbn10: string | null;
  language: string | null;
  source: "google_books" | "open_library" | "manual";
};

/** Campi che servono a copertine, dorsi e modello 3D. */
export type LibroVisuale = Pick<Libro, "id" | "title" | "authors" | "cover_url" | "cover_thumb_url" | "page_count" | "height_cm">;

export const CAMPI_LIBRO =
  "id, isbn13, title, subtitle, authors, publisher, published_date, page_count, height_cm, categories, cover_url, cover_thumb_url, description";

export type Sessione = { id: string; read_on: string; minutes: number; pages: number | null };

/** Libro dell'utente (tabella user_books) con il libro e le sessioni. */
export type LibroUtente = {
  id: string;
  status: StatoLibro;
  shelf_id: string | null;
  position: number;
  rating: number | null;
  started_at: string | null;
  finished_at: string | null;
  notes: string | null;
  book: Libro;
};

/** Pagina attuale = min(pagine, Σ pagine lette). */
export function paginaAttuale(pagine: number | null, sessioni: { pages: number | null }[]) {
  const lette = sessioni.reduce((a, s) => a + (s.pages ?? 0), 0);
  return pagine ? Math.min(pagine, lette) : lette;
}
