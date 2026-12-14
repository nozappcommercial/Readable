import { Suspense } from "react";
import type { Metadata } from "next";
import { requireRole } from "@/core/auth";
import { Loading } from "@/core/components/Loading";
import { getReviewQueue } from "@/modules/editorial/queries";
import { reviewPost } from "@/modules/editorial/actions";
import { PostBody } from "@/modules/blog/components/PostBody";

export const metadata: Metadata = { title: "Approvazioni" };

async function Queue() {
  await requireRole("admin");
  const posts = await getReviewQueue();
  if (posts.length === 0) return <p className="text-stone-500">Nessun articolo in attesa.</p>;
  return (
    <div className="space-y-6">
      {posts.map((p) => (
        <article key={p.id} className="rounded-xl bg-white p-6 dark:bg-stone-900">
          <p className="text-xs text-stone-500">{p.author_name} · {p.tags.join(", ")}</p>
          <h2 className="mb-4 mt-1 font-serif text-2xl font-semibold">{p.title}</h2>
          <details className="mb-4">
            <summary className="cursor-pointer text-sm underline">Leggi il testo</summary>
            <div className="mt-3"><PostBody content={p.content} /></div>
          </details>
          <form action={reviewPost} className="flex flex-wrap gap-2">
            <input type="hidden" name="id" value={p.id} />
            <input name="note" placeholder="Nota per l'editor (se rimandi indietro)" className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-stone-700 dark:bg-stone-900" />
            <button name="decision" value="reject" className="rounded-lg border border-stone-300 px-4 py-2 text-sm dark:border-stone-700">Rimanda indietro</button>
            <button name="decision" value="approve" className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white">Approva e pubblica</button>
          </form>
        </article>
      ))}
    </div>
  );
}

export default function AdminPage() {
  return (
    <>
      <h1 className="mb-6 font-serif text-3xl font-semibold">Articoli da approvare</h1>
      <Suspense fallback={<Loading />}>
        <Queue />
      </Suspense>
    </>
  );
}
