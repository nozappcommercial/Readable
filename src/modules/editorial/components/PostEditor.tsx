"use client";

import { useActionState } from "react";
import { savePost, type SavePostState } from "../actions";
import { GENRES } from "@/modules/onboarding/constants";
import type { EditorialPost } from "../types";

const field = "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-900";

/** Editor dell'articolo. Il testo è semplice: un paragrafo per ogni riga vuota. */
export function PostEditor({ post }: { post?: EditorialPost }) {
  const [state, action, pending] = useActionState<SavePostState, FormData>(savePost, {});

  return (
    <form action={action} className="space-y-4">
      {post && <input type="hidden" name="id" value={post.id} />}
      {post?.status === "rejected" && post.review_note && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Nota dell&apos;admin: {post.review_note}</p>
      )}
      <label className="block">
        <span className="text-sm font-medium">Titolo</span>
        <input name="title" defaultValue={post?.title} required className={`${field} font-serif text-xl`} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Sommario</span>
        <input name="excerpt" defaultValue={post?.excerpt ?? ""} className={field} />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Testo</span>
        <textarea name="content" defaultValue={post?.content} rows={16} className={`${field} font-serif leading-relaxed`} />
      </label>
      <fieldset>
        <legend className="text-sm font-medium">Generi (servono per i consigli)</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <label key={g} className="cursor-pointer">
              <input type="checkbox" name="tags" value={g} defaultChecked={post?.tags.includes(g)} className="peer sr-only" />
              <span className="inline-block rounded-full border border-stone-300 px-3 py-1 text-sm capitalize peer-checked:border-amber-700 peer-checked:bg-amber-100 peer-checked:text-amber-900 dark:border-stone-700">
                {g}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-3">
        <button name="intent" value="draft" disabled={pending} className="rounded-lg border border-stone-300 px-4 py-2 font-semibold dark:border-stone-700">
          Salva bozza
        </button>
        <button name="intent" value="submit" disabled={pending} className="rounded-lg bg-amber-700 px-4 py-2 font-semibold text-white">
          Invia per approvazione
        </button>
      </div>
    </form>
  );
}
