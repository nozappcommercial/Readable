"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const list = (value: FormDataEntryValue | null) =>
  String(value ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20);

export async function saveOnboarding(formData: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const goal = Number(formData.get("yearly_goal"));
  await supabase.from("reading_preferences").upsert({
    user_id: auth.user.id,
    genres: formData.getAll("genres").map(String),
    authors: list(formData.get("authors")),
    loved_books: list(formData.get("loved_books")),
    yearly_goal: goal > 0 ? goal : null,
    updated_at: new Date().toISOString(),
  });
  await supabase.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", auth.user.id);

  redirect("/libreria");
}
