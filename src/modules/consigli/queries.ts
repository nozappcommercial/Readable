import "server-only";
import { createClient } from "@/lib/supabase/server";
import { cercaGoogleBooks, type RisultatoLibro } from "@/modules/libro/catalogo";
import type { ArticoloSintesi } from "@/ui/Articoli";

export type LibroConsigliato = RisultatoLibro & { isbn13: string; perche: string };
export type ArticoloConsigliato = { articolo: ArticoloSintesi; perche: string };

export type Consigli =
  | { tipo: "senza_gusti" }
  | { tipo: "ok"; generi: string[]; libri: LibroConsigliato[]; articoli: ArticoloConsigliato[] };

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Consigli a regole: libri degli autori preferiti e degli autori dei libri amati (catalogo locale
 * + Google Books «inauthor:», in cache 24 h), articoli sui generi preferiti. Max 10 libri e 6 articoli.
 */
export async function getConsigli(): Promise<Consigli> {
  const supabase = await createClient();
  const [{ data: gusti }, { data: miei, error }] = await Promise.all([
    supabase.from("reading_preferences").select("genres, authors, loved_books").maybeSingle(),
    supabase.from("user_books").select("status, book:books(id, isbn13, title, authors, published_date, categories)"),
  ]);
  if (error) throw error;
  if (!gusti || (!gusti.genres.length && !gusti.authors.length && !gusti.loved_books.length)) return { tipo: "senza_gusti" };

  type Mio = { status: string; book: { id: string; isbn13: string | null; title: string; authors: string[]; published_date: string | null; categories: string[] } };
  const libreria = (miei ?? []) as unknown as Mio[];
  const isbnMiei = new Set(libreria.map((m) => m.book.isbn13).filter(Boolean));
  const titoliMiei = new Set(libreria.map((m) => norm(m.book.title)));

  // Libri amati: id del catalogo (salvati nell'onboarding).
  const idAmati = (gusti.loved_books as string[]).filter((x) => /^[0-9a-f-]{36}$/i.test(x));
  const { data: amati } = idAmati.length
    ? await supabase.from("books").select("id, title, authors").in("id", idAmati)
    : { data: [] as { id: string; title: string; authors: string[] }[] };

  const fonti: { autore: string; perche: (r: RisultatoLibro, tutti: RisultatoLibro[]) => string }[] = [];
  for (const a of gusti.authors as string[]) {
    fonti.push({
      autore: a,
      perche: (r, tutti) => {
        const ordinati = tutti.filter((t) => t.published_date).sort((x, y) => (x.published_date! < y.published_date! ? 1 : -1));
        if (ordinati[0] && ordinati[0].isbn13 === r.isbn13) return `Perché ami ${a}: è il suo ultimo libro.`;
        const posseduti = libreria.filter((m) => m.book.authors.some((x) => norm(x) === norm(a)) && m.book.published_date);
        for (const p of posseduti) {
          const prima = ordinati.filter((t) => t.published_date! < p.book.published_date!)[0];
          if (prima && prima.isbn13 === r.isbn13) return `Perché ami ${a}: è il suo romanzo precedente.`;
        }
        return `Perché ami ${a}.`;
      },
    });
  }
  for (const l of amati ?? []) {
    for (const a of l.authors.slice(0, 1)) {
      if (fonti.some((f) => norm(f.autore) === norm(a))) continue;
      fonti.push({ autore: a, perche: () => `Perché hai amato «${l.title}», dello stesso autore.` });
    }
  }

  const visti = new Set<string>();
  const libri: LibroConsigliato[] = [];
  const risultati = await Promise.all(
    fonti.slice(0, 6).map(async (f) => {
      const [{ data: locali }, esterni] = await Promise.all([
        supabase.from("books").select("isbn13, title, authors, cover_thumb_url, published_date, page_count").contains("authors", [f.autore]).limit(10),
        cercaGoogleBooks(`inauthor:"${f.autore}"`, 15),
      ]);
      const tutti = [...((locali ?? []) as RisultatoLibro[]), ...esterni].filter((r) => r.authors.some((x) => norm(x) === norm(f.autore)));
      return { f, tutti };
    }),
  );
  // Giro a turno tra gli autori, così i consigli sono vari.
  for (let giro = 0; giro < 10 && libri.length < 10; giro++) {
    for (const { f, tutti } of risultati) {
      const candidato = tutti.filter((r) => r.isbn13 && !isbnMiei.has(r.isbn13) && !titoliMiei.has(norm(r.title)) && !visti.has(norm(r.title)))[0];
      if (!candidato || libri.length >= 10) continue;
      visti.add(norm(candidato.title));
      libri.push({ ...candidato, isbn13: candidato.isbn13!, perche: f.perche(candidato, tutti) });
    }
  }

  // Articoli sui generi preferiti.
  const generi = gusti.genres as string[];
  let articoli: ArticoloConsigliato[] = [];
  if (generi.length) {
    const { data: posts } = await supabase
      .from("posts")
      .select("id, slug, title, excerpt, content, cover_url, author_name, tags, published_at, book_ids")
      .eq("status", "published")
      .overlaps("tags", generi)
      .order("published_at", { ascending: false })
      .limit(6);
    const conteggio = new Map<string, number>();
    libreria.filter((m) => m.status === "read").forEach((m) => m.book.categories.forEach((c) => conteggio.set(c, (conteggio.get(c) ?? 0) + 1)));
    const piuLetto = [...conteggio.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const idMiei = new Set(libreria.map((m) => m.book.id));
    articoli = (posts ?? []).map((p) => {
      const genere = (p.tags as string[]).find((t) => generi.includes(t)) ?? p.tags[0];
      const fuori = ((p.book_ids ?? []) as string[]).filter((id) => !idMiei.has(id)).length;
      let perche = genere === piuLetto ? `Perché ${genere} è il genere che leggi di più` : `Perché leggi ${genere}`;
      perche += fuori > 0 ? `, e ${fuori} dei libri citati non sono ancora nella tua libreria.` : ".";
      return { articolo: p as ArticoloSintesi, perche };
    });
  }

  return { tipo: "ok", generi, libri, articoli };
}
