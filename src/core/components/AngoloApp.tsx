"use client";

import { usePathname } from "next/navigation";
import { sezionePrincipale } from "@/ui/Navigazione";
import { ProfiloAngolo } from "@/ui/ProfiloAngolo";
import type { DatiProfilo } from "@/ui/MenuProfilo";

/**
 * Angolo in alto a destra dell'app.
 * Da 768 px: pillola del profilo fissa (top 16, right 16), su tutte le pagine.
 * Sotto: avatar di 44 px nell'intestazione delle sezioni principali (scorre con la pagina).
 */
export function AngoloApp({ profilo }: { profilo: DatiProfilo }) {
  const path = usePathname();
  return (
    <>
      <ProfiloAngolo profilo={profilo} className="fixed right-4 top-4 z-30 hidden md:block" />
      {sezionePrincipale(path) && (
        <div className="absolute right-4 top-6 z-30 flex items-center gap-2 md:hidden">
          <ProfiloAngolo profilo={profilo} variante="compatta" />
        </div>
      )}
    </>
  );
}
