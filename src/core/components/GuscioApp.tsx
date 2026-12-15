import { Suspense, type ReactNode } from "react";
import { ETICHETTE_RUOLO, getPreferenzeTema, getProfilo } from "@/core/auth";
import { AllineaTema } from "@/ui/tema/AllineaTema";
import { AppNav, AppNavVista } from "@/ui/Navigazione";
import { BarraNav, BarraNavVista } from "@/ui/BarraNav";
import { AngoloApp } from "./AngoloApp";

async function AngoloConProfilo() {
  const [profilo, tema] = await Promise.all([getProfilo(), getPreferenzeTema()]);
  if (!profilo) return null;
  return (
    <>
      <AllineaTema account={tema} />
      <AngoloApp profilo={{ nome: profilo.display_name, ruolo: ETICHETTE_RUOLO[profilo.role], email: profilo.email }} />
    </>
  );
}

/**
 * Guscio dell'app autenticata: AppNav (pannello flottante da 768 px), BarraNav (pillola in basso sotto),
 * profilo nell'angolo in alto a destra
 * e il contenuto con il padding giusto (36/16/100 + zone sicure su mobile, 40/48/64 da 768 px).
 */
export function GuscioApp({ children, larghezza = 1280 }: { children: ReactNode; larghezza?: number }) {
  return (
    <div className="relative md:flex md:items-start">
      <Suspense
        fallback={
          <>
            <AppNavVista path="" />
            <BarraNavVista path="" />
          </>
        }
      >
        <AppNav />
        <BarraNav />
      </Suspense>
      <Suspense>
        <AngoloConProfilo />
      </Suspense>
      <main className="mx-auto w-full min-w-0 flex-1 px-4 pb-[calc(100px+env(safe-area-inset-bottom))] pt-[calc(36px+env(safe-area-inset-top))] md:px-12 md:pb-16 md:pt-10" style={{ maxWidth: larghezza + 96 }}>
        {children}
      </main>
    </div>
  );
}
