"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ReadingStatus } from "./types";

const today = () => new Date().toISOString().slice(0, 10);

/** Salva il nuovo ordine dei libri dopo il trascinamento. */
export async function reorderBooks(orderedIds: string[]) {
  const supabase = await createClient();
  await Promise.all(
    orderedIds.map((id, index) => supabase.from("user_books").update({ position: index + 1 }).eq("id", id)),
  );
}

export async function setStatus(id: string, status: ReadingStatus) {
  const supabase = await createClient();
  const patch: Record<string, unknown> = { status };
  if (status === "reading") patch.started_at = today();
  if (status === "read") patch.finished_at = today();
  await supabase.from("user_books").update(patch).eq("id", id);
  refresh();
}

export async function moveToShelf(id: string, shelfId: string | null) {
  const supabase = await createClient();
  await supabase.from("user_books").update({ shelf_id: shelfId }).eq("id", id);
  refresh();
}

export async function createShelf(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  await supabase.from("shelves").insert({ user_id: auth.user.id, name, position: Date.now() });
  refresh();
}

export async function removeFromLibrary(id: string) {
  const supabase = await createClient();
  await supabase.from("user_books").delete().eq("id", id);
  refresh();
}
