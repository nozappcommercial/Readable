import { Suspense } from "react";
import type { Metadata } from "next";
import { Loading } from "@/core/components/Loading";
import { listPosts } from "@/modules/blog/queries";
import { PostCard } from "@/modules/blog/components/PostCard";

export const metadata: Metadata = { title: "Blog", description: "Articoli, consigli e letture dalla nostra redazione." };

async function Posts() {
  const posts = await listPosts();
  if (posts.length === 0) return <p className="text-stone-500">Presto i primi articoli.</p>;
  return <div className="space-y-4">{posts.map((p) => <PostCard key={p.id} post={p} />)}</div>;
}

export default function BlogPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Posts />
    </Suspense>
  );
}
