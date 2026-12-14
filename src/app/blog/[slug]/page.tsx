import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Loading } from "@/core/components/Loading";
import { getPost } from "@/modules/blog/queries";
import { PostBody } from "@/modules/blog/components/PostBody";

async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();
  return (
    <article>
      <p className="text-xs uppercase tracking-wide text-amber-800 dark:text-amber-300">{post.tags.join(" · ")}</p>
      <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight">{post.title}</h1>
      <p className="mb-8 mt-3 text-sm text-stone-500">
        {post.author_name} · {new Date(post.published_at).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}
      </p>
      <PostBody content={post.content} />
    </article>
  );
}

export default function PostPage(props: PageProps<"/blog/[slug]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Article params={props.params} />
    </Suspense>
  );
}
