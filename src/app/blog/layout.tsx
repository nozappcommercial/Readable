import { Suspense } from "react";
import { utenteVeloce } from "@/modules/blog/queries";
import { BottomNav, Sidebar } from "@/ui/Navigazione";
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
  return (
    <>
      <Sidebar />
      <div className="lg:pl-[248px]">
        <main className="pb-nav mx-auto w-full max-w-[1180px] px-5 pt-6 lg:px-10 lg:pt-10">{children}</main>
      </div>
      <BottomNav />
    </>
  );
}

export default function BlogLayout({ children }: LayoutProps<"/blog">) {
  return (
    <Suspense>
      <Guscio>{children}</Guscio>
    </Suspense>
  );
}
