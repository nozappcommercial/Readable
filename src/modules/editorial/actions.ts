"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SavePostState = { error?: string };

const slugify = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

/** L'editor salva una bozza o la invia all'admin. */
export async function savePost(_prev: SavePostState, formData: FormData): Promise<SavePostState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Serve un titolo." };
  const submit = formData.get("intent") === "submit";

  const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", auth.user.id).single();

  const fields = {
    title,
    excerpt: String(formData.get("excerpt") ?? "").trim() || null,
    content: String(formData.get("content") ?? ""),
    tags: formData.getAll("tags").map(String),
    status: submit ? "submitted" : "draft",
    submitted_at: submit ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  const { error } = id
    ? await supabase.from("posts").update(fields).eq("id", id)
    : await supabase.from("posts").insert({
        ...fields,
        slug: `${slugify(title)}-${Date.now().toString(36)}`,
        author_id: auth.user.id,
        author_name: profile?.display_name ?? null,
      });

  if (error) return { error: "Salvataggio non riuscito. Un articolo già pubblicato non si può modificare." };
  redirect("/redazione");
}

/** L'admin approva (pubblica) o rimanda indietro un articolo. */
export async function reviewPost(formData: FormData) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const id = String(formData.get("id"));
  const approve = formData.get("decision") === "approve";
  await supabase
    .from("posts")
    .update(
      approve
        ? { status: "published", published_at: new Date().toISOString(), reviewed_by: auth.user.id, review_note: null }
        : { status: "rejected", reviewed_by: auth.user.id, review_note: String(formData.get("note") ?? "") || null },
    )
    .eq("id", id);
  refresh();
}
