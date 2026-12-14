"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Registra una sessione di lettura (minuti e pagine). */
export async function logSession(formData: FormData) {
  const minutes = Number(formData.get("minutes"));
  const pages = Number(formData.get("pages")) || null;
  const userBookId = String(formData.get("user_book_id") ?? "");
  if (!userBookId || !(minutes > 0)) return;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;

  await supabase.from("reading_sessions").insert({ user_id: auth.user.id, user_book_id: userBookId, minutes, pages });
  refresh();
}
