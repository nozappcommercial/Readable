"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { impostaToast } from "@/core/auth";
import { createClient } from "@/lib/supabase/server";
import { oggiIso } from "@/lib/formato";
import type { StatoLibro } from "@/ui/Stato";

type Esito = { ok: true } | { ok: false; errore: string };
const ERRORE = "Non riusciamo a salvare. Controlla la connessione.";

async function aggiorna(id: string, patch: Record<string, unknown>): Promise<Esito> {
  const supabase = await createClient();
  const { error } = await supabase.from("user_books").update(patch).eq("id", id);
  if (error) return { ok: false, errore: ERRORE };
  refresh();
  return { ok: true };
}

/** Cambio di stato: «Sto leggendo» imposta la data d'inizio se manca, «Letto» la data di fine a oggi. */
export async function cambiaStato(id: string, stato: StatoLibro, inizioAttuale: string | null): Promise<Esito> {
  const patch: Record<string, unknown> = { status: stato };
  if (stato === "reading" && !inizioAttuale) patch.started_at = oggiIso();
  if (stato === "read") patch.finished_at = oggiIso();
  return aggiorna(id, patch);
}

/** Voto da 0,5 a 5 a mezzi punti; `null` lo toglie. */
export async function salvaVoto(id: string, voto: number | null) {
  if (voto !== null && !(voto >= 0.5 && voto <= 5 && Number.isInteger(voto * 2))) return { ok: false as const, errore: "Voto non valido." };
  return aggiorna(id, { rating: voto });
}

export async function salvaNote(id: string, note: string) {
  return aggiorna(id, { notes: note.trim() ? note : null });
}

export async function salvaData(id: string, campo: "started_at" | "finished_at", data: string | null) {
  if (data && !/^\d{4}-\d{2}-\d{2}$/.test(data)) return { ok: false as const, errore: "Data non valida." };
  return aggiorna(id, { [campo]: data });
}

export async function registraSessione(input: { libroUtenteId: string; data: string; minuti: number; pagine: number }): Promise<Esito> {
  if (!(input.minuti >= 1)) return { ok: false, errore: "Inserisci i minuti." };
  if (!(input.pagine >= 1)) return { ok: false, errore: "Inserisci le pagine lette." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, errore: ERRORE };
  const { error } = await supabase.from("reading_sessions").insert({
    user_id: auth.user.id,
    user_book_id: input.libroUtenteId,
    read_on: /^\d{4}-\d{2}-\d{2}$/.test(input.data) ? input.data : oggiIso(),
    minutes: Math.round(input.minuti),
    pages: Math.round(input.pagine),
  });
  if (error) return { ok: false, errore: ERRORE };
  refresh();
  return { ok: true };
}

export async function eliminaSessione(id: string): Promise<Esito> {
  const supabase = await createClient();
  const { error } = await supabase.from("reading_sessions").delete().eq("id", id);
  if (error) return { ok: false, errore: ERRORE };
  refresh();
  return { ok: true };
}

/** Rimuove il libro (con voto, note e sessioni) e torna alla libreria. */
export async function rimuoviDallaLibreria(id: string, titolo: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("user_books").select("shelf_id").eq("id", id).maybeSingle();
  const { error } = await supabase.from("user_books").delete().eq("id", id);
  if (error) return { ok: false as const, errore: ERRORE };
  if (data?.shelf_id) {
    const { data: resto } = await supabase.from("user_books").select("id").eq("shelf_id", data.shelf_id).order("position");
    await Promise.all((resto ?? []).map((r, i) => supabase.from("user_books").update({ position: i + 1 }).eq("id", r.id)));
  }
  await impostaToast(`"${titolo}" è uscito dalla tua libreria.`);
  redirect("/libreria");
}
