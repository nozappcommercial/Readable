"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type Esito = { ok: true } | { ok: false; errore: string };

const fallito = (errore = "Non riusciamo a salvare. Controlla la connessione."): Esito => ({ ok: false, errore });

/** Sposta un libro (riordino o cambio scaffale): l'RPC rinumera le posizioni in una transazione. */
export async function spostaLibro(libroUtenteId: string, scaffaleId: string, posizione: number, tuttaLaPila = false): Promise<Esito> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("sposta_libro", {
    p_libro_utente_id: libroUtenteId,
    p_scaffale_id: scaffaleId,
    p_nuova_posizione: posizione,
    p_tutta_la_pila: tuttaLaPila,
  });
  if (error) return fallito();
  refresh();
  return { ok: true };
}

export async function spostaScaffale(scaffaleId: string, direzione: -1 | 1): Promise<Esito> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("sposta_scaffale", { p_scaffale_id: scaffaleId, p_direzione: direzione });
  if (error) return fallito();
  refresh();
  return { ok: true };
}

function validaNome(nome: string) {
  const n = nome.trim();
  if (!n) return { errore: "Dai un nome allo scaffale." };
  if (n.length > 40) return { errore: "Al massimo 40 caratteri." };
  return { nome: n };
}

export async function creaScaffale(nome: string): Promise<{ ok: true; id: string } | { ok: false; errore: string }> {
  const v = validaNome(nome);
  if ("errore" in v) return { ok: false, errore: v.errore! };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, errore: "Accedi di nuovo per continuare." };
  const { data: ultimo } = await supabase.from("shelves").select("position").order("position", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from("shelves")
    .insert({ user_id: auth.user.id, name: v.nome, position: (ultimo?.position ?? 0) + 1 })
    .select("id")
    .single();
  if (error?.code === "23505") return { ok: false, errore: "Hai già uno scaffale con questo nome." };
  if (error) return { ok: false, errore: "Non riusciamo a salvare. Controlla la connessione." };
  refresh();
  return { ok: true, id: data.id };
}

export async function rinominaScaffale(id: string, nome: string): Promise<Esito> {
  const v = validaNome(nome);
  if ("errore" in v) return fallito(v.errore);
  const supabase = await createClient();
  const { error } = await supabase.from("shelves").update({ name: v.nome }).eq("id", id);
  if (error?.code === "23505") return fallito("Hai già uno scaffale con questo nome.");
  if (error) return fallito();
  refresh();
  return { ok: true };
}

/** Annulla l'aggiunta appena fatta (toast «Annulla») o rimuove il libro. */
export async function rimuoviLibro(libroUtenteId: string): Promise<Esito> {
  const supabase = await createClient();
  const { data } = await supabase.from("user_books").select("shelf_id").eq("id", libroUtenteId).maybeSingle();
  const { error } = await supabase.from("user_books").delete().eq("id", libroUtenteId);
  if (error) return fallito();
  if (data?.shelf_id) {
    // Ricompatta le posizioni dello scaffale.
    const { data: resto } = await supabase.from("user_books").select("id").eq("shelf_id", data.shelf_id).order("position");
    await Promise.all((resto ?? []).map((r, i) => supabase.from("user_books").update({ position: i + 1 }).eq("id", r.id)));
  }
  refresh();
  return { ok: true };
}

// ---------- Disposizioni ----------
const MESSAGGI: Record<string, string> = {
  senza_appoggio: "Serve un libro in piedi dal lato in cui pende.",
  pila_piena: "La pila è già alta quanto il ripiano",
};

function esitoRpc(error: { message?: string } | null): Esito {
  if (!error) return { ok: true };
  const chiave = Object.keys(MESSAGGI).find((k) => error.message?.includes(k));
  return fallito(chiave ? MESSAGGI[chiave] : undefined);
}

export async function impostaDisposizione(libroUtenteId: string, disposizione: "verticale" | "inclinato" | "sdraiato" | "vetrina", inclinazione: number | null): Promise<Esito> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("imposta_disposizione", {
    p_libro_utente_id: libroUtenteId,
    p_disposizione: disposizione,
    p_inclinazione: disposizione === "inclinato" ? inclinazione : null,
  });
  const e = esitoRpc(error);
  if (e.ok) refresh();
  return e;
}

export async function impila(libroUtenteId: string, sopraLibroUtenteId: string): Promise<Esito> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("impila", { p_libro_utente_id: libroUtenteId, p_sopra_libro_utente_id: sopraLibroUtenteId });
  const e = esitoRpc(error);
  if (e.ok) refresh();
  return e;
}

export async function riordinaPila(pilaId: string, ordine: string[]): Promise<Esito> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("riordina_pila", { p_pila_id: pilaId, p_ordine: ordine });
  const e = esitoRpc(error);
  if (e.ok) refresh();
  return e;
}

export async function sciogliPila(pilaId: string): Promise<Esito> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("sciogli_pila", { p_pila_id: pilaId });
  const e = esitoRpc(error);
  if (e.ok) refresh();
  return e;
}
