import "server-only";
import type { BookInput } from "./types";

/**
 * Cerca i dati di un libro per ISBN-13.
 * - Dati (titolo, autori, pagine, trama, altezza): Google Books, con Open Library come riserva.
 * - Copertina in alta risoluzione: Google (solo se esiste davvero) → Open Library → nessuna.
 *   Senza copertina l'app usa il modello a tinta unita.
 * Per aggiungere una fonte basta inserire una funzione in PROVIDERS o COVER_PROVIDERS.
 */
const PROVIDERS = [fromGoogleBooks, fromOpenLibrary];
const COVER_PROVIDERS = [openLibraryCover];

export async function lookupIsbn(isbn13: string): Promise<BookInput | null> {
  let book: BookInput | null = null;
  for (const provider of PROVIDERS) {
    try {
      book = await provider(isbn13);
      if (book) break;
    } catch (error) {
      console.error(`[books] ${provider.name} non ha risposto`, error);
    }
  }
  if (!book) return null;

  for (const provider of COVER_PROVIDERS) {
    if (book.cover_url) break;
    try {
      book.cover_url = await provider(isbn13);
    } catch (error) {
      console.error(`[books] ${provider.name} non ha risposto`, error);
    }
  }
  return book;
}

const https = (url?: string) => url?.replace("http://", "https://") ?? null;

async function fromGoogleBooks(isbn13: string): Promise<BookInput | null> {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  const q = key ? `&key=${key}` : "";
  const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn13}${q}`);
  if (!res.ok) throw new Error(`Google Books HTTP ${res.status}`);
  const item = (await res.json()).items?.[0];
  if (!item) return null;

  // La scheda completa elenca tutte le misure di copertina disponibili e le dimensioni.
  const full = await fetch(`https://www.googleapis.com/books/v1/volumes/${item.id}${key ? `?key=${key}` : ""}`)
    .then((r) => (r.ok ? r.json() : item))
    .catch(() => item);
  const info = full.volumeInfo ?? item.volumeInfo;
  const links = info.imageLinks ?? {};
  const ids: { type: string; identifier: string }[] = info.industryIdentifiers ?? [];

  // Le versioni grandi esistono solo se Google le elenca: chiedere una misura maggiore della
  // miniatura restituisce il segnaposto "image not available".
  const hd = links.extraLarge ?? links.large ?? links.medium;

  return {
    isbn13,
    isbn10: ids.find((i) => i.type === "ISBN_10")?.identifier ?? null,
    title: info.title,
    subtitle: info.subtitle ?? null,
    authors: info.authors ?? [],
    publisher: info.publisher ?? null,
    published_date: info.publishedDate ?? null,
    page_count: info.pageCount ?? null,
    height_cm: info.dimensions?.height ? parseFloat(info.dimensions.height) : null,
    language: info.language ?? null,
    categories: info.categories ?? [],
    cover_url: https(hd),
    cover_thumb_url: https(links.thumbnail ?? links.smallThumbnail),
    description: info.description ?? null,
    source: "google_books",
  };
}

async function fromOpenLibrary(isbn13: string): Promise<BookInput | null> {
  const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn13}&format=json&jscmd=data`);
  if (!res.ok) throw new Error(`Open Library HTTP ${res.status}`);
  const info = (await res.json())[`ISBN:${isbn13}`];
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
    height_cm: null,
    language: null,
    categories: (info.subjects ?? []).slice(0, 5).map((s: { name: string }) => s.name),
    cover_url: null,
    cover_thumb_url: info.cover?.medium ?? null,
    description: null,
    source: "open_library",
  };
}

/** Copertina grande di Open Library; default=false evita l'immagine vuota quando manca. */
async function openLibraryCover(isbn13: string): Promise<string | null> {
  const url = `https://covers.openlibrary.org/b/isbn/${isbn13}-L.jpg?default=false`;
  const res = await fetch(url, { method: "HEAD" });
  return res.ok ? url : null;
}
