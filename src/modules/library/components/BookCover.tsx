/* eslint-disable @next/next/no-img-element */
import type { LibraryItem } from "../types";

/** Tinte unite per i libri senza copertina: il colore dipende dal libro, quindi resta sempre lo stesso. */
const TEMPLATE_COLORS = ["#7c2d12", "#1e3a8a", "#14532d", "#581c87", "#9f1239", "#0f766e", "#854d0e", "#334155"];

export function templateColor(bookId: string) {
  const hash = [...bookId].reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) >>> 0, 0);
  return TEMPLATE_COLORS[hash % TEMPLATE_COLORS.length];
}

/** Copertina per le liste: miniatura, poi alta risoluzione, altrimenti il modello a tinta unita. */
export function BookCover({ book }: { book: LibraryItem["book"] }) {
  const src = book.cover_thumb_url ?? book.cover_url;
  if (src) {
    return <img src={src} alt={book.title} className="aspect-[2/3] w-full rounded-md object-cover shadow" loading="lazy" />;
  }
  return (
    <div
      className="flex aspect-[2/3] w-full flex-col justify-between rounded-md p-2 text-white shadow"
      style={{ backgroundColor: templateColor(book.id) }}
    >
      <span className="font-serif text-sm font-semibold leading-tight">{book.title}</span>
      <span className="text-[10px] opacity-80">{book.authors[0]}</span>
    </div>
  );
}
