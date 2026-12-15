import { GuscioApp } from "@/core/components/GuscioApp";
import { InvitoInstallazione } from "@/core/components/InvitoInstallazione";

/** App dei lettori: AppNav (pannello flottante da 768 px, pillola in basso sotto). */
export default function AppLayout({ children, modal }: LayoutProps<"/"> & { modal: React.ReactNode }) {
  return (
    <>
      <GuscioApp>{children}</GuscioApp>
      <InvitoInstallazione />
      {modal}
    </>
  );
}
