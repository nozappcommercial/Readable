"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

import { MAX_COMMENTO, type EsitoCommento } from "./types";

/** Nuovo commento su un articolo pubblicato. Firma, autore e limite di 5 al minuto li mette il database. */
export async function aggiungiCommento(postId: string, testo: string): Promise<EsitoCommento> {
  const corpo = testo.trim();
  if (!corpo) return { ok: false, errore: "Scrivi qualcosa prima di pubblicare." };
  if (corpo.length > MAX_COMMENTO) return { ok: false, errore: `Il commento può avere al massimo ${MAX_COMMENTO} caratteri.` };
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { ok: false, errore: "Accedi per commentare." };
  const { error } = await supabase.from("post_comments").insert({ post_id: postId, body: corpo });
  if (error) {
    if (error.message.includes("troppi_commenti")) return { ok: false, errore: "Hai scritto molti commenti di seguito. Riprova tra un minuto." };
    return { ok: false, errore: "Non riusciamo a pubblicare il commento. Controlla la connessione e riprova." };
  }
  refresh();
  return { ok: true };
}

/** Cancella un commento: i propri, o qualsiasi se admin (lo decide la policy). */
export async function eliminaCommento(id: string): Promise<EsitoCommento> {
  const supabase = await createClient();
  const { error, count } = await supabase.from("post_comments").delete({ count: "exact" }).eq("id", id);
  if (error || !count) return { ok: false, errore: "Non riusciamo a eliminare il commento. Riprova." };
  refresh();
  return { ok: true };
}
