import "server-only";
import { createClient } from "@/lib/supabase/server";
import { listPosts } from "@/modules/blog/queries";
import type { Book } from "@/modules/books/types";

/**
 * Consigli v1, a regole: generi scelti nell'onboarding + generi dei libri già letti.
 * Per passare a una versione più evoluta basta cambiare questa funzione: le pagine non cambiano.
 */
export async function getRecommendations() {
  const supabase = await createClient();

  const [{ data: prefs }, { data: mine }] = await Promise.all([
    supabase.from("reading_preferences").select("genres, authors").maybeSingle(),
    supabase.from("user_books").select("book_id, status, book:books(categories)"),
  ]);

  type Mine = { book_id: string; status: string; book: { categories: string[] } };
  const owned = (mine ?? []) as unknown as Mine[];
  const ownedIds = new Set(owned.map((o) => o.book_id));
  const tastes = new Set<string>((prefs?.genres ?? []).map((g: string) => g.toLowerCase()));
  owned.filter((o) => o.status === "read").forEach((o) => o.book.categories.forEach((c) => tastes.add(c.toLowerCase())));
  const tags = [...tastes];

  const posts = await listPosts({ tags, limit: 6 });

  // Libri del catalogo condiviso che l'utente non ha ancora, dagli autori preferiti.
  let books: Pick<Book, "id" | "title" | "authors" | "cover_url">[] = [];
  const authors: string[] = prefs?.authors ?? [];
  if (authors.length) {
    const { data } = await supabase.from("books").select("id, title, authors, cover_url").overlaps("authors", authors).limit(20);
    books = (data ?? []).filter((b) => !ownedIds.has(b.id)).slice(0, 6);
  }

  return { tags, posts, books };
}
