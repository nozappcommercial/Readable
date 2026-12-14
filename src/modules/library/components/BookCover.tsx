/* eslint-disable @next/next/no-img-element */
import type { LibraryItem } from "../types";

/** Copertina del libro, o un dorso colorato se manca l'immagine. */
export function BookCover({ book }: { book: LibraryItem["book"] }) {
  if (book.cover_url) {
    return <img src={book.cover_url} alt={book.title} className="aspect-[2/3] w-full rounded-md object-cover shadow" loading="lazy" />;
  }
  return (
    <div className="flex aspect-[2/3] w-full items-center justify-center rounded-md bg-amber-800 p-2 text-center font-serif text-sm text-amber-50 shadow">
      {book.title}
    </div>
  );
}
