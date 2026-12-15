"use client";

import { fnv1a } from "@/lib/colori";
import { BookCover } from "@/ui/Copertine";

/** Copertina di un libro non ancora nel catalogo: id stabile ricavato dall'ISBN. */
export function CopertinaRemota({ libro }: { libro: { isbn13: string; title: string; authors: string[]; cover_thumb_url: string | null } }) {
  const id = `isbn-${libro.isbn13}-${fnv1a(libro.isbn13)}`;
  return <BookCover libro={{ id, title: libro.title, authors: libro.authors, cover_url: null, cover_thumb_url: libro.cover_thumb_url }} larghezza={128} className="w-full" />;
}
