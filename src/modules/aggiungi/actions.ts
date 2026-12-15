"use server";

import { refresh } from "next/cache";
import { impostaToast } from "@/core/auth";
import { createClient } from "@/lib/supabase/server";
import { cercaGoogleBooks, libroPerIsbn, type RisultatoLibro } from "@/modules/libro/catalogo";
import type { StatoLibro } from "@/ui/Stato";
import { normalizeIsbn } from "./isbn";

export type EsitoCerca =
  | { esito: "trovato"; isbn13: string }
  | { esito: "gia"; id: string }
  | { esito: "non_valido" | "non_trovato" | "servizio" };

/** Ricerca per ISBN: nostro DB, poi Google Books, poi Open Library (il risultato resta in cache). */
export async function cercaLibro(isbn: string): Promise<EsitoCerca> {
  const isbn13 = normalizeIsbn(isbn);
  if (!isbn13) return { esito: "non_valido" };

  const gia = await giaInLibreria(isbn13);
  if (gia) {
    await impostaToast(`È già nella tua libreria, su "${gia.scaffale}".`);
    return { esito: "gia", id: gia.id };
  }

  const r = await libroPerIsbn(isbn13);
  if ("errore" in r) return { esito: r.errore };
  return { esito: "trovato", isbn13 };
}

export type RisultatoTitolo = RisultatoLibro & { isbn13: string };

/**
 * Ricerca per titolo (e autore) su Google Books, per chi non ha il libro in mano.
 * Tiene solo i risultati con un ISBN valido (servono per l'anteprima e lo scaffale), senza doppioni.
 */
export async function cercaPerTitolo(q: string): Promise<RisultatoTitolo[]> {
  const testo = q.trim().slice(0, 120);
  if (testo.length < 3) return [];
  const risultati = await cercaGoogleBooks(testo, 20);
  const visti = new Set<string>();
  return risultati.filter((r): r is RisultatoTitolo => {
    if (!r.isbn13 || visti.has(r.isbn13)) return false;
    visti.add(r.isbn13);
    return true;
  }).slice(0, 12);
}

export async function giaInLibreria(isbn13: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_books")
    .select("id, shelf:shelves(name), book:books!inner(isbn13)")
    .eq("book.isbn13", isbn13)
    .maybeSingle();
  if (!data) return null;
  const shelf = data.shelf as unknown as { name: string } | null;
  return { id: data.id as string, scaffale: shelf?.name ?? "La mia libreria" };
}

const STATI: StatoLibro[] = ["to_read", "reading", "read", "abandoned"];

/** «Metti qui»: un'unica azione che inserisce il libro e rinumera le posizioni. */
export async function mettiSulloScaffale(input: { bookId: string; stato: StatoLibro; scaffaleId: string; posizione: number }) {
  const stato = STATI.includes(input.stato) ? input.stato : "to_read";
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("metti_libro", {
    p_book_id: input.bookId,
    p_stato: stato,
    p_scaffale_id: input.scaffaleId,
    p_posizione: input.posizione,
  });
  if (error?.code === "23505") return { ok: false as const, errore: "È già nella tua libreria." };
  if (error || !data) return { ok: false as const, errore: "Non siamo riusciti a mettere il libro sullo scaffale. Riprova." };
  refresh();
  return { ok: true as const, id: data as string };
}
