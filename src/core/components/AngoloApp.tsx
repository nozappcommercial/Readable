"use client";

import { usePathname } from "next/navigation";
import { sezionePrincipale } from "@/ui/Navigazione";
import { PulsanteLuna } from "@/ui/luna/PulsanteLuna";
import { RigheTema } from "@/ui/luna/RigheTema";
import { ProfiloAngolo } from "@/ui/ProfiloAngolo";
import type { DatiProfilo } from "@/ui/MenuProfilo";

/**
 * Angolo in alto a destra dell'app.
 * Da 768 px: pillola del profilo fissa (top 16, right 16), su tutte le pagine.
 * Sotto: `PulsanteLuna` e avatar di 44 px nell'intestazione delle sezioni principali (scorre con la pagina).
 * Il menu del profilo contiene anche le righe del tema.
 */
export function AngoloApp({ profilo }: { profilo: DatiProfilo }) {
  const path = usePathname();
  return (
    <>
      <div className="fixed right-4 top-4 z-30 hidden md:block">
        <ProfiloAngolo profilo={profilo} righeMenu={<RigheTema />} />
      </div>
      {sezionePrincipale(path) && (
        <div className="absolute right-4 top-[calc(32px+env(safe-area-inset-top))] z-30 flex items-center gap-2 md:hidden">
          <PulsanteLuna />
          <ProfiloAngolo profilo={profilo} variante="compatta" righeMenu={<RigheTema />} />
        </div>
      )}
    </>
  );
}
