import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Ruolo = "reader" | "editor" | "admin";

export type Profilo = { id: string; display_name: string | null; role: Ruolo; onboarded_at: string | null; email: string | null };

export const ETICHETTE_RUOLO: Record<Ruolo, string> = { reader: "Lettore", editor: "Editor", admin: "Admin" };

/** Profilo dell'utente corrente (una sola query per richiesta). */
export const getProfilo = cache(async (): Promise<Profilo | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const leggi = () => supabase.from("profiles").select("id, display_name, role, onboarded_at").eq("id", auth.user!.id).maybeSingle();
  let { data } = await leggi();
  if (!data) {
    // Account creato prima del trigger: crea profilo e scaffale di partenza.
    await supabase.rpc("assicura_profilo");
    ({ data } = await leggi());
  }
  const email = auth.user.email ?? null;
  return data ? { ...(data as Omit<Profilo, "email">), email } : { id: auth.user.id, display_name: null, role: "reader", onboarded_at: null, email };
});

export async function richiediUtente() {
  const profilo = await getProfilo();
  if (!profilo) redirect("/login");
  return profilo;
}

/** Blocca la pagina se l'utente non ha uno dei ruoli richiesti (il proxy fa già il redirect con toast). */
export async function richiediRuolo(...ruoli: Ruolo[]) {
  const profilo = await richiediUtente();
  if (!ruoli.includes(profilo.role)) notFound();
  return profilo;
}

/** Toast «flash» per la prossima pagina (letto dal ToastProvider). */
export async function impostaToast(testo: string, tipo: "info" | "errore" = "info") {
  const c = await cookies();
  c.set("readable_toast", encodeURIComponent(JSON.stringify({ testo, tipo })), { path: "/", maxAge: 30, httpOnly: false });
}
