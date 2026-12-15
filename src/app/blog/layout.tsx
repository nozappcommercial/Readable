import { Suspense } from "react";
import { utenteVeloce } from "@/modules/blog/queries";
import { GuscioApp } from "@/core/components/GuscioApp";
import { PublicFooter, PublicHeader } from "@/ui/PublicHeader";

/** I visitatori vedono l'header pubblico; chi ha fatto l'accesso, la navigazione dell'app. */
async function Guscio({ children }: { children: React.ReactNode }) {
  const utente = await utenteVeloce();
  if (!utente) {
    return (
      <>
        <PublicHeader />
        <main className="mx-auto w-full max-w-[1180px] px-[clamp(20px,4vw,64px)] pb-16 pt-4">{children}</main>
        <PublicFooter />
      </>
    );
  }
  return <GuscioApp larghezza={1180}>{children}</GuscioApp>;
}

export default function BlogLayout({ children }: LayoutProps<"/blog">) {
  return (
    <Suspense>
      <Guscio>{children}</Guscio>
    </Suspense>
  );
}
