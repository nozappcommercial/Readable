import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ReadingStats = {
  booksRead: number;
  booksReadThisYear: number;
  yearlyGoal: number | null;
  pagesRead: number;
  minutesRead: number;
  sessions: number;
  readingNow: { id: string; title: string }[];
};

export async function getStats(): Promise<ReadingStats> {
  const supabase = await createClient();
  const year = new Date().getFullYear();

  const [books, sessions, prefs] = await Promise.all([
    supabase.from("user_books").select("id, status, finished_at, book:books(title, page_count)"),
    supabase.from("reading_sessions").select("minutes, pages"),
    supabase.from("reading_preferences").select("yearly_goal").maybeSingle(),
  ]);

  type Row = { id: string; status: string; finished_at: string | null; book: { title: string; page_count: number | null } };
  const rows = (books.data ?? []) as unknown as Row[];
  const read = rows.filter((r) => r.status === "read");
  const sessionRows = sessions.data ?? [];

  return {
    booksRead: read.length,
    booksReadThisYear: read.filter((r) => r.finished_at?.startsWith(String(year))).length,
    yearlyGoal: prefs.data?.yearly_goal ?? null,
    // Pagine: libri finiti + pagine registrate nelle sessioni dei libri in corso.
    pagesRead: read.reduce((acc, r) => acc + (r.book.page_count ?? 0), 0),
    minutesRead: sessionRows.reduce((acc, s) => acc + s.minutes, 0),
    sessions: sessionRows.length,
    readingNow: rows.filter((r) => r.status === "reading").map((r) => ({ id: r.id, title: r.book.title })),
  };
}
