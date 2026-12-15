"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function origin() {
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}

const destinazione = (next: unknown) => {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") ? n : "/libreria";
};

export type EsitoAccesso = { errore?: "credenziali" | "non_confermata" | "rete" } | undefined;

/** Accesso con email e password. In caso di successo reindirizza a ?next= o /libreria. */
export async function accedi(email: string, password: string, next?: string): Promise<EsitoAccesso> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    if (error.code === "email_not_confirmed") return { errore: "non_confermata" };
    if (error.status === 400 || error.code === "invalid_credentials") return { errore: "credenziali" };
    return { errore: "rete" };
  }
  redirect(destinazione(next));
}

export type EsitoRegistrazione = { errore?: "esistente" | "debole" | "rete"; conferma?: boolean; sessione?: boolean } | undefined;

/** Registrazione: il nome va in profilo.nome_visualizzato (trigger). */
export async function registrati(nome: string, email: string, password: string, next?: string): Promise<EsitoRegistrazione> {
  if (password.length < 8) return { errore: "debole" };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: nome.trim() },
      emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next && next.startsWith("/") ? next : "/onboarding")}`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") return { errore: "esistente" };
    if (error.code === "weak_password") return { errore: "debole" };
    return { errore: "rete" };
  }
  // Supabase non dice se l'email esiste già quando la conferma è attiva: identities vuote = già registrata.
  if (data.user && data.user.identities?.length === 0) return { errore: "esistente" };
  // Con la conferma email disattivata c'è già una sessione: il client va a /onboarding allo scadere del popup.
  if (data.session) return { sessione: true };
  return { conferma: true };
}

export async function inviaDiNuovo(email: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: `${await origin()}/auth/callback?next=/onboarding` } });
  return { ok: !error };
}

export async function reimpostaPassword(email: string) {
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${await origin()}/auth/callback?next=/reimposta` });
  return { ok: !error };
}

export async function nuovaPassword(password: string) {
  if (password.length < 8) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false };
  redirect("/libreria");
}

export async function accediConGoogle(next?: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(destinazione(next))}` },
  });
  if (error || !data.url) redirect("/login?errore=google");
  redirect(data.url);
}

export async function esci() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
