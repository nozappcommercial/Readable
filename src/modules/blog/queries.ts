import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Post } from "./types";

const FIELDS = "id, slug, title, excerpt, content, cover_url, author_name, tags, published_at";

export async function listPosts(opts: { tags?: string[]; limit?: number } = {}): Promise<Post[]> {
  const supabase = await createClient();
  let query = supabase.from("posts").select(FIELDS).eq("status", "published").order("published_at", { ascending: false }).limit(opts.limit ?? 20);
  if (opts.tags?.length) query = query.overlaps("tags", opts.tags);
  const { data } = await query;
  return (data ?? []) as Post[];
}

export async function getPost(slug: string): Promise<Post | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select(FIELDS).eq("slug", slug).eq("status", "published").maybeSingle();
  return data as Post | null;
}
