"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function origin() {
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}

export type AuthState = { error?: string; info?: string };

function credentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

/** Accesso con email e password. */
export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = credentials(formData);
  if (!email || !password) return { error: "Inserisci email e password." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") return { error: "Devi prima confermare l'email." };
    return { error: "Email o password non corrette." };
  }
  redirect("/libreria");
}

/** Registrazione con email e password. */
export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const { email, password } = credentials(formData);
  const name = String(formData.get("name") ?? "").trim();
  if (!email || !password) return { error: "Inserisci email e password." };
  if (password.length < 8) return { error: "La password deve avere almeno 8 caratteri." };
  if (password !== String(formData.get("confirm") ?? "")) return { error: "Le due password non coincidono." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: name ? { full_name: name } : undefined,
      emailRedirectTo: `${await origin()}/auth/callback`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists") return { error: "Esiste già un account con questa email." };
    if (error.code === "weak_password") return { error: "Password troppo debole, scegline una più lunga." };
    return { error: "Registrazione non riuscita, riprova tra poco." };
  }
  // Con la conferma email disattivata Supabase crea subito la sessione.
  if (data.session) redirect("/onboarding");
  return { info: "Account creato: controlla l'email per confermarlo, poi accedi." };
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback` },
  });
  if (error || !data.url) redirect("/login?errore=google");
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
