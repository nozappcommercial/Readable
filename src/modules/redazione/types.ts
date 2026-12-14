export type StatoArticolo = "draft" | "submitted" | "published" | "rejected";

export const STATI_ARTICOLO: Record<StatoArticolo, string> = {
  draft: "Bozza",
  submitted: "Inviato",
  published: "Pubblicato",
  rejected: "Da rivedere",
};

export type ArticoloRedazione = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_url: string | null;
  tags: string[];
  book_ids: string[];
  status: StatoArticolo;
  review_note: string | null;
  reviewed_by: string | null;
  author_id: string | null;
  author_name: string | null;
  submitted_at: string | null;
  updated_at: string;
  published_at: string | null;
};

export type LibroDaCitare = { id: string; isbn13: string | null; title: string; authors: string[]; cover_url: string | null; cover_thumb_url: string | null; page_count: number | null };
