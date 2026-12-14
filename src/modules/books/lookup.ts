import "server-only";
import type { BookInput } from "./types";

/**
 * Cerca i dati di un libro per ISBN-13: prima Google Books, poi Open Library.
 * Per aggiungere un'altra fonte basta inserire una funzione nella lista PROVIDERS.
 */
const PROVIDERS = [fromGoogleBooks, fromOpenLibrary];

export async function lookupIsbn(isbn13: string): Promise<BookInput | null> {
  for (const provider of PROVIDERS) {
    try {
      const book = await provider(isbn13);
      if (book) return book;
    } catch (error) {
      console.error(`[books] ${provider.name} non ha risposto`, error);
    }
  }
  return null;
}

async function fromGoogleBooks(isbn13: string): Promise<BookInput | null> {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  const url = `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn13}${key ? `&key=${key}` : ""}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  const info = json.items?.[0]?.volumeInfo;
  if (!info) return null;
  const ids: { type: string; identifier: string }[] = info.industryIdentifiers ?? [];
  return {
    isbn13,
    isbn10: ids.find((i) => i.type === "ISBN_10")?.identifier ?? null,
    title: info.title,
    subtitle: info.subtitle ?? null,
    authors: info.authors ?? [],
    publisher: info.publisher ?? null,
    published_date: info.publishedDate ?? null,
    page_count: info.pageCount ?? null,
    language: info.language ?? null,
    categories: info.categories ?? [],
    cover_url: info.imageLinks?.thumbnail?.replace("http://", "https://") ?? null,
    description: info.description ?? null,
    source: "google_books",
  };
}

async function fromOpenLibrary(isbn13: string): Promise<BookInput | null> {
  const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn13}&format=json&jscmd=data`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  const info = json[`ISBN:${isbn13}`];
  if (!info) return null;
  return {
    isbn13,
    isbn10: info.identifiers?.isbn_10?.[0] ?? null,
    title: info.title,
    subtitle: info.subtitle ?? null,
    authors: (info.authors ?? []).map((a: { name: string }) => a.name),
    publisher: info.publishers?.[0]?.name ?? null,
    published_date: info.publish_date ?? null,
    page_count: info.number_of_pages ?? null,
    language: null,
    categories: (info.subjects ?? []).slice(0, 5).map((s: { name: string }) => s.name),
    cover_url: info.cover?.medium ?? null,
    description: null,
    source: "open_library",
  };
}
