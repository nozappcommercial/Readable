import Link from "next/link";
import type { Post } from "../types";

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="rounded-xl bg-white p-5 shadow-sm dark:bg-stone-900">
      <p className="text-xs uppercase tracking-wide text-amber-800 dark:text-amber-300">{post.tags.join(" · ")}</p>
      <h2 className="mt-1 font-serif text-xl font-semibold">
        <Link href={`/blog/${post.slug}`}>{post.title}</Link>
      </h2>
      {post.excerpt && <p className="mt-2 text-stone-600 dark:text-stone-400">{post.excerpt}</p>}
      <p className="mt-3 text-xs text-stone-500">
        {post.author_name} · {new Date(post.published_at).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}
      </p>
    </article>
  );
}
