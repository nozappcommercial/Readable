import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/core/auth";
import { Loading } from "@/core/components/Loading";
import { getMyPosts } from "@/modules/editorial/queries";
import { POST_STATUS_LABELS } from "@/modules/editorial/types";

export const metadata: Metadata = { title: "Redazione" };

async function MyPosts() {
  const profile = await requireRole("editor", "admin");
  const posts = await getMyPosts(profile.id);
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-3xl font-semibold">I miei articoli</h1>
        <Link href="/redazione/nuovo" className="rounded-lg bg-amber-700 px-4 py-2 font-semibold text-white">Nuovo articolo</Link>
      </div>
      {posts.length === 0 ? (
        <p className="text-stone-500">Nessun articolo ancora.</p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-xl bg-white dark:divide-stone-800 dark:bg-stone-900">
          {posts.map((p) => (
            <li key={p.id} className="flex items-center justify-between p-4">
              {p.status === "published" ? (
                <Link href={`/blog/${p.slug}`} className="font-medium">{p.title}</Link>
              ) : (
                <Link href={`/redazione/${p.id}`} className="font-medium">{p.title}</Link>
              )}
              <span className="text-sm text-stone-500">{POST_STATUS_LABELS[p.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function EditorialPage() {
  return (
    <Suspense fallback={<Loading />}>
      <MyPosts />
    </Suspense>
  );
}
