/* eslint-disable @next/next/no-img-element */
import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/core/components/PageHeader";
import { Loading } from "@/core/components/Loading";
import { getRecommendations } from "@/modules/recommendations/engine";
import { PostCard } from "@/modules/blog/components/PostCard";

export const metadata: Metadata = { title: "Consigli" };

async function Recommendations() {
  const { tags, posts, books } = await getRecommendations();
  if (tags.length === 0 && books.length === 0) {
    return <p className="text-stone-500">Completa l&apos;onboarding o segna qualche libro come letto per ricevere consigli.</p>;
  }
  return (
    <div className="space-y-8">
      {books.length > 0 && (
        <section>
          <h2 className="mb-3 font-serif text-xl">Dai tuoi autori preferiti</h2>
          <ul className="grid grid-cols-3 gap-4">
            {books.map((b) => (
              <li key={b.id} className="text-sm">
                {b.cover_url && <img src={b.cover_url} alt="" className="mb-1 aspect-[2/3] w-full rounded-md object-cover" />}
                <p className="font-medium">{b.title}</p>
                <p className="text-xs text-stone-500">{b.authors.join(", ")}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="space-y-4">
        <h2 className="font-serif text-xl">Dal blog, per i tuoi gusti</h2>
        {posts.length === 0 ? <p className="text-stone-500">Ancora nessun articolo sui tuoi generi.</p> : posts.map((p) => <PostCard key={p.id} post={p} />)}
      </section>
    </div>
  );
}

export default function RecommendationsPage() {
  return (
    <>
      <PageHeader title="Consigli per te" subtitle="In base ai tuoi gusti e alle tue letture." />
      <Suspense fallback={<Loading />}>
        <Recommendations />
      </Suspense>
    </>
  );
}
