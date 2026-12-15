"use client";

import { ProfiloAngolo } from "@/ui/ProfiloAngolo";
import type { DatiProfilo } from "@/ui/MenuProfilo";

/** Profilo nell'intestazione della redazione: pillola da 768 px, avatar tondo sotto. */
export function AngoloStaff({ profilo }: { profilo: DatiProfilo }) {
  return (
    <div className="ml-auto flex items-center gap-2 sm:ml-0">
      <ProfiloAngolo profilo={profilo} className="hidden md:block" />
      <ProfiloAngolo profilo={profilo} variante="compatta" className="md:hidden" />
    </div>
  );
}
