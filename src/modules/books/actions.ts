"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { normalizeIsbn } from "./isbn";
import { lookupIsbn } from "./lookup";

export type AddBookState = { error?: string };

const STATUSES = ["to_read", "reading", "read"] as const;

/** Aggiunge un libro alla libreria dell'utente partendo dall'ISBN. */
export async function addBookByIsbn(_prev: AddBookState, formData: FormData): Promise<AddBookState> {
  const isbn = normalizeIsbn(String(formData.get("isbn") ?? ""));
  if (!isbn) return { error: "ISBN non valido: controlla le cifre (10 o 13)." };

  const statusInput = String(formData.get("status") ?? "to_read");
  const status = (STATUSES as readonly string[]).includes(statusInput) ? statusInput : "to_read";

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  // 1. Il libro è già nel catalogo?
  let { data: book } = await supabase.from("books").select("id").eq("isbn13", isbn).maybeSingle();

  // 2. Altrimenti lo cerchiamo nelle API e lo salviamo.
  if (!book) {
    const found = await lookupIsbn(isbn);
    if (!found) return { error: "Non abbiamo trovato questo ISBN. Presto potrai inserirlo a mano." };
    const { data: inserted, error } = await supabase.from("books").insert(found).select("id").single();
    if (error) return { error: "Errore nel salvataggio del libro." };
    book = inserted;
  }

  // 3. Lo aggiungiamo in fondo alla libreria.
  const { data: last } = await supabase
    .from("user_books")
    .select("position")
    .eq("user_id", auth.user.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase.from("user_books").insert({
    user_id: auth.user.id,
    book_id: book!.id,
    status,
    position: (last?.position ?? 0) + 1,
    finished_at: status === "read" ? new Date().toISOString().slice(0, 10) : null,
    started_at: status === "reading" ? new Date().toISOString().slice(0, 10) : null,
  });

  if (error?.code === "23505") return { error: "Questo libro è già nella tua libreria." };
  if (error) return { error: "Errore nell'aggiunta alla libreria." };

  redirect("/libreria");
}
