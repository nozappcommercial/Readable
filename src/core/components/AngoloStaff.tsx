"use client";

import { RigheTema } from "@/ui/luna/RigheTema";
import { ProfiloAngolo } from "@/ui/ProfiloAngolo";
import type { DatiProfilo } from "@/ui/MenuProfilo";

/** Profilo nell'intestazione della redazione su mobile; da 768 px il profilo è in basso a sinistra (`NavDesktop`). */
export function AngoloStaff({ profilo }: { profilo: DatiProfilo }) {
  return <ProfiloAngolo profilo={profilo} righeMenu={<RigheTema />} className="ml-auto sm:ml-0 md:hidden" />;
}
