import { Suspense } from "react";
import { requireRole } from "@/core/auth";
import { Loading } from "@/core/components/Loading";
import { PostEditor } from "@/modules/editorial/components/PostEditor";

async function NewPost() {
  await requireRole("editor", "admin");
  return (
    <>
      <h1 className="mb-6 font-serif text-3xl font-semibold">Nuovo articolo</h1>
      <PostEditor />
    </>
  );
}

export default function NewPostPage() {
  return (
    <Suspense fallback={<Loading />}>
      <NewPost />
    </Suspense>
  );
}
