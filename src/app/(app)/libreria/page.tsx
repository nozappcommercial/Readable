import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { PageHeader } from "@/core/components/PageHeader";
import { Loading } from "@/core/components/Loading";
import { getProfile } from "@/modules/onboarding/queries";
import { getLibrary } from "@/modules/library/queries";
import { LibraryView } from "@/modules/library/components/LibraryView";
import { signOut } from "@/modules/auth/actions";

export const metadata: Metadata = { title: "La tua libreria" };

async function Library() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (!profile.onboarded_at) redirect("/onboarding");
  const { items, shelves } = await getLibrary();
  return (
    <>
      <PageHeader title="La tua libreria" subtitle={`Ciao ${profile.display_name ?? "lettore"}, ecco i tuoi libri.`} />
      <LibraryView items={items} shelves={shelves} />
      <form action={signOut} className="mt-10 text-center">
        <button className="text-sm text-stone-500 underline">Esci</button>
      </form>
    </>
  );
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Library />
    </Suspense>
  );
}
