import "server-only";
import { cacheLife } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeIsbn } from "@/modules/aggiungi/isbn";
import { altezzaCm, altezzaDaDimensioni } from "./misure";
import { CAMPI_LIBRO, type Libro, type LibroInput } from "./types";

/**
 * Catalogo dei libri: prima il nostro DB (cache), poi Google Books, poi Open Library.
 * Per aggiungere una fonte basta inserire una funzione in FONTI.
 */
const FONTI = [daGoogleBooks, daOpenLibrary];

export type EsitoRicerca = { libro: LibroInput } | { errore: "non_trovato" | "servizio" };

const conTimeout = (ms: number) => AbortSignal.timeout(ms);

export async function cercaIsbnFuori(isbn13: string): Promise<EsitoRicerca> {
  let libro: LibroInput | null = null;
  let fallite = 0;
  for (const fonte of FONTI) {
    try {
      libro = await fonte(isbn13);
      if (libro) break;
    } catch (error) {
      fallite++;
      console.error(`[catalogo] ${fonte.name} non ha risposto`, error);
    }
  }
  if (!libro) return { errore: fallite === FONTI.length ? "servizio" : "non_trovato" };
  if (!libro.cover_url) {
    try {
      libro.cover_url = await copertinaOpenLibrary(isbn13);
    } catch {}
  }
  if (!libro.height_cm) libro.height_cm = await altezzaOpenLibrary(isbn13);
  return { libro };
}

/** Restituisce il libro dal catalogo locale o lo cerca fuori e lo salva. */
export async function libroPerIsbn(isbn: string): Promise<{ libro: Libro } | { errore: "non_valido" | "non_trovato" | "servizio" }> {
  const isbn13 = normalizeIsbn(isbn);
  if (!isbn13) return { errore: "non_valido" };
  const supabase = await createClient();
  const { data } = await supabase.from("books").select(CAMPI_LIBRO).eq("isbn13", isbn13).maybeSingle();
  if (data) return { libro: data as Libro };

  const esito = await cercaIsbnFuori(isbn13);
  if ("errore" in esito) return esito;
  const { data: inserito, error } = await supabase.from("books").insert(esito.libro).select(CAMPI_LIBRO).single();
  if (error) {
    // Inserito nel frattempo da un'altra richiesta.
    const { data: esistente } = await supabase.from("books").select(CAMPI_LIBRO).eq("isbn13", isbn13).maybeSingle();
    if (esistente) return { libro: esistente as Libro };
    return { errore: "servizio" };
  }
  return { libro: inserito as Libro };
}

/** https e senza l'effetto «pagina arrotolata» di Google Books (`edge=curl`). */
const https = (url?: string | null) => url?.replace("http://", "https://").replace(/([?&])edge=curl(&|$)/, (_, a: string, b: string) => (b ? a : "")) ?? null;
const chiaveGoogle = () => (process.env.GOOGLE_BOOKS_API_KEY ? `&key=${process.env.GOOGLE_BOOKS_API_KEY}` : "");

type VolumeGoogle = {
  id: string;
  volumeInfo: {
    title: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    pageCount?: number;
    language?: string;
    categories?: string[];
    description?: string;
    dimensions?: { height?: string };
    imageLinks?: Record<string, string>;
    industryIdentifiers?: { type: string; identifier: string }[];
  };
};

function daVolume(item: VolumeGoogle, isbn13?: string): LibroInput | null {
  const info = item.volumeInfo;
  const ids = info.industryIdentifiers ?? [];
  const codice = isbn13 ?? ids.find((i) => i.type === "ISBN_13")?.identifier ?? null;
  const links = info.imageLinks ?? {};
  // Le versioni grandi esistono solo se Google le elenca.
  const hd = links.extraLarge ?? links.large ?? links.medium;
  return {
    isbn13: codice,
    isbn10: ids.find((i) => i.type === "ISBN_10")?.identifier ?? null,
    title: info.title,
    subtitle: info.subtitle ?? null,
    authors: info.authors ?? [],
    publisher: info.publisher ?? null,
    published_date: info.publishedDate ?? null,
    page_count: info.pageCount ?? null,
    height_cm: altezzaCm(info.dimensions?.height),
    language: info.language ?? null,
    categories: info.categories ?? [],
    cover_url: https(hd),
    cover_thumb_url: https(links.thumbnail ?? links.smallThumbnail),
    description: info.description ? info.description.replace(/<[^>]+>/g, "") : null,
    source: "google_books",
  };
}

async function daGoogleBooks(isbn13: string): Promise<LibroInput | null> {
  const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn13}${chiaveGoogle()}`, { signal: conTimeout(6000) });
  if (!res.ok) throw new Error(`Google Books HTTP ${res.status}`);
  const item = (await res.json()).items?.[0] as VolumeGoogle | undefined;
  if (!item) return null;
  // La scheda completa elenca tutte le misure di copertina e le dimensioni.
  const completo = await fetch(`https://www.googleapis.com/books/v1/volumes/${item.id}?${chiaveGoogle().slice(1)}`, { signal: conTimeout(5000) })
    .then((r) => (r.ok ? (r.json() as Promise<VolumeGoogle>) : item))
    .catch(() => item);
  return daVolume(completo, isbn13);
}

async function daOpenLibrary(isbn13: string): Promise<LibroInput | null> {
  const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn13}&format=json&jscmd=data`, { signal: conTimeout(6000) });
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

/** Altezza dalla scheda dell'edizione su Open Library (`physical_dimensions`); null se manca o non risponde. */
async function altezzaOpenLibrary(isbn13: string): Promise<number | null> {
  try {
    const res = await fetch(`https://openlibrary.org/isbn/${isbn13}.json`, { signal: conTimeout(5000) });
    if (!res.ok) return null;
    return altezzaDaDimensioni((await res.json()).physical_dimensions);
  } catch {
    return null;
  }
}

/**
 * Altezza in cm di un libro già salvato: prima Google Books (scheda completa), poi Open Library.
 * `undefined` se nessuna delle due fonti ha risposto (si riprova un'altra volta), `null` se non hanno la misura.
 */
export async function cercaAltezza(isbn13: string): Promise<number | null | undefined> {
  let risposte = 0;
  try {
    const libro = await daGoogleBooks(isbn13);
    risposte++;
    if (libro?.height_cm) return libro.height_cm;
  } catch {}
  try {
    const res = await fetch(`https://openlibrary.org/isbn/${isbn13}.json`, { signal: conTimeout(5000) });
    if (res.ok || res.status === 404) risposte++;
    if (res.ok) return altezzaDaDimensioni((await res.json()).physical_dimensions);
  } catch {}
  return risposte ? null : undefined;
}

/** Copertina grande di Open Library; default=false evita l'immagine vuota quando manca. */
async function copertinaOpenLibrary(isbn13: string): Promise<string | null> {
  const url = `https://covers.openlibrary.org/b/isbn/${isbn13}-L.jpg?default=false`;
  const res = await fetch(url, { method: "HEAD", signal: conTimeout(4000) });
  return res.ok ? url : null;
}

export type RisultatoLibro = { isbn13: string | null; title: string; authors: string[]; cover_thumb_url: string | null; published_date: string | null; page_count: number | null };

/** Ricerca libera su Google Books (titolo, autore, ISBN), in cache 24 h. */
export async function cercaGoogleBooks(q: string, max = 10): Promise<RisultatoLibro[]> {
  "use cache";
  cacheLife("days");
  try {
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=${max}&printType=books${chiaveGoogle()}`,
      { signal: conTimeout(5000) },
    );
    if (!res.ok) return [];
    const items = ((await res.json()).items ?? []) as VolumeGoogle[];
    return items
      .map((i) => daVolume(i))
      .filter((l): l is LibroInput => !!l && !!l.title)
      .map((l) => ({
        isbn13: l.isbn13 && normalizeIsbn(l.isbn13) ? l.isbn13 : null,
        title: l.title,
        authors: l.authors,
        cover_thumb_url: l.cover_thumb_url,
        published_date: l.published_date,
        page_count: l.page_count,
      }));
  } catch {
    return [];
  }
}
