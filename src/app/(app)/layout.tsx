import { Suspense } from "react";
import { BottomNav, Sidebar } from "@/ui/Navigazione";
import { InvitoInstallazione } from "@/core/components/InvitoInstallazione";

/** App dei lettori: Sidebar da 1024 px, BottomNav sotto. Il contenuto scorre sotto la pillola. */
export default function AppLayout({ children, modal }: LayoutProps<"/"> & { modal: React.ReactNode }) {
  return (
    <>
      <Suspense>
        <Sidebar />
      </Suspense>
      <div className="lg:pl-[248px]">
        <main className="pb-nav mx-auto w-full max-w-[1280px] px-5 pt-6 lg:px-10 lg:pt-10">{children}</main>
      </div>
      <Suspense>
        <BottomNav />
      </Suspense>
      <InvitoInstallazione />
      {modal}
    </>
  );
}
