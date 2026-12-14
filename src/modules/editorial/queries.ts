import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { EditorialPost } from "./types";

const FIELDS = "id, slug, title, excerpt, content, tags, status, review_note, author_name, submitted_at, updated_at";

/** Articoli dell'editor corrente (le regole RLS filtrano già per autore). */
export async function getMyPosts(userId: string): Promise<EditorialPost[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select(FIELDS).eq("author_id", userId).order("updated_at", { ascending: false });
  return (data ?? []) as EditorialPost[];
}

export async function getPostForEdit(id: string): Promise<EditorialPost | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select(FIELDS).eq("id", id).maybeSingle();
  return data as EditorialPost | null;
}

/** Coda dell'admin: articoli inviati, dal più vecchio. */
export async function getReviewQueue(): Promise<EditorialPost[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select(FIELDS).eq("status", "submitted").order("submitted_at");
  return (data ?? []) as EditorialPost[];
}
