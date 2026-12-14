export type LibroAmato = { id?: string; isbn13: string | null; title: string; authors: string[]; cover_thumb_url: string | null };

export type Gusti = { generi: string[]; autori: string[]; libriAmati: LibroAmato[]; obiettivo: number };

export type RisultatiRicerca = { autori: string[]; libri: LibroAmato[] };
