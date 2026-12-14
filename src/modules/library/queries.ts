import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { LibraryItem, Shelf } from "./types";

export async function getLibrary(): Promise<{ items: LibraryItem[]; shelves: Shelf[] }> {
  const supabase = await createClient();
  const [items, shelves] = await Promise.all([
    supabase
      .from("user_books")
      .select("id, status, position, rating, shelf_id, book:books(id, title, authors, cover_url, cover_thumb_url, page_count, categories)")
      .order("position"),
    supabase.from("shelves").select("id, name, position").order("position"),
  ]);
  return {
    items: (items.data ?? []) as unknown as LibraryItem[],
    shelves: (shelves.data ?? []) as Shelf[],
  };
}
