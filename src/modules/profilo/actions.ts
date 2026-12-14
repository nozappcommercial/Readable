"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function salvaNome(nome: string): Promise<{ ok: boolean; errore?: string }> {
  const n = nome.trim().slice(0, 60);
  if (!n) return { ok: false, errore: "Scrivi il tuo nome." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false };
  const { error } = await supabase.from("profiles").update({ display_name: n }).eq("id", auth.user.id);
  if (error) return { ok: false };
  refresh();
  return { ok: true };
}
