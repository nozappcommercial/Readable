import { Suspense, type ReactNode } from "react";
import { getProfilo } from "@/core/auth";
import { AppNav, AppNavVista } from "@/ui/Navigazione";

async function NavConNome() {
  const profilo = await getProfilo();
  return <AppNav nome={profilo?.display_name ?? null} />;
}

/**
 * Guscio dell'app autenticata: AppNav (pannello flottante da 768 px, pillola in basso sotto)
 * e il contenuto con il padding giusto (24/16/120 su mobile, 40/48/64 da 768 px).
 */
export function GuscioApp({ children, larghezza = 1280 }: { children: ReactNode; larghezza?: number }) {
  return (
    <div className="md:flex md:items-start">
      <Suspense fallback={<AppNavVista path="" nome={null} />}>
        <NavConNome />
      </Suspense>
      <main className="mx-auto w-full min-w-0 flex-1 px-4 pb-[calc(120px+env(safe-area-inset-bottom))] pt-6 md:px-12 md:pb-16 md:pt-10" style={{ maxWidth: larghezza + 96 }}>
        {children}
      </main>
    </div>
  );
}
