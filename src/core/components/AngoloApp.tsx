"use client";

import { usePathname } from "next/navigation";
import { sezionePrincipale } from "@/lib/navigazione";
import { PulsanteLuna } from "@/ui/luna/PulsanteLuna";
import { RigheTema } from "@/ui/luna/RigheTema";
import { ProfiloAngolo } from "@/ui/ProfiloAngolo";
import type { DatiProfilo } from "@/ui/MenuProfilo";

/**
 * Angolo in alto a destra dell'app, solo sotto 768 px: `PulsanteLuna` e avatar di 44 px nell'intestazione
 * delle sezioni principali (scorre con la pagina). Da 768 px il profilo è in basso a sinistra (`NavDesktop`).
 */
export function AngoloApp({ profilo }: { profilo: DatiProfilo }) {
  const path = usePathname();
  if (!sezionePrincipale(path)) return null;
  return (
    <div className="angolo-mobile absolute right-4 top-[calc(var(--angolo-mobile)+env(safe-area-inset-top))] z-30 flex items-center gap-2 md:hidden">
      <PulsanteLuna />
      <ProfiloAngolo profilo={profilo} righeMenu={<RigheTema />} />
    </div>
  );
}
