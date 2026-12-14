import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/core/auth";
import { Loading } from "@/core/components/Loading";
import { getPostForEdit } from "@/modules/editorial/queries";
import { PostEditor } from "@/modules/editorial/components/PostEditor";

async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("editor", "admin");
  const { id } = await params;
  const post = await getPostForEdit(id);
  if (!post || post.status === "published") notFound();
  return (
    <>
      <h1 className="mb-6 font-serif text-3xl font-semibold">Modifica articolo</h1>
      <PostEditor post={post} />
    </>
  );
}

export default function EditPostPage(props: PageProps<"/redazione/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <EditPost params={props.params} />
    </Suspense>
  );
}
