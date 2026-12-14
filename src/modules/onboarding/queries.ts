import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getProfile() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase.from("profiles").select("id, display_name, role, onboarded_at").eq("id", auth.user.id).single();
  return data as { id: string; display_name: string | null; role: string; onboarded_at: string | null } | null;
}

export async function getPreferences() {
  const supabase = await createClient();
  const { data } = await supabase.from("reading_preferences").select("genres, authors, loved_books, yearly_goal").maybeSingle();
  return data as { genres: string[]; authors: string[]; loved_books: string[]; yearly_goal: number | null } | null;
}
