import { Suspense, type ReactNode } from "react";
import { AppNav, AppNavVista } from "@/ui/Navigazione";

/**
 * Guscio dell'app autenticata: AppNav (pannello flottante da 768 px) e il contenuto con il padding giusto
 * (36/16/100 + zone sicure su mobile, 40/48/64 da 768 px).
 * Barra mobile, luna e profilo stanno nel layout radice (`NavigazioneLettore`), così non si smontano tra le sezioni.
 */
export function GuscioApp({ children, larghezza = 1280 }: { children: ReactNode; larghezza?: number }) {
  return (
    <div className="relative md:flex md:items-start">
      <Suspense fallback={<AppNavVista path="" />}>
        <AppNav />
      </Suspense>
      <main className="mx-auto w-full min-w-0 flex-1 px-4 pb-[calc(100px+env(safe-area-inset-bottom))] pt-[calc(36px+env(safe-area-inset-top))] md:px-12 md:pb-16 md:pt-10" style={{ maxWidth: larghezza + 96 }}>
        {children}
      </main>
    </div>
  );
}
