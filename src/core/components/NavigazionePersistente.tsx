"use client";

import { usePathname } from "next/navigation";
import { conNavigazione, schermoIntero, voceAttiva } from "@/lib/navigazione";
import { BarraNavVista } from "@/ui/BarraNav";
import { NavDesktop } from "@/ui/desktop/NavDesktop";
import { RigheTema } from "@/ui/luna/RigheTema";
import type { DatiProfilo } from "@/ui/MenuProfilo";
import { VOCI } from "@/ui/Navigazione";
import { AngoloApp } from "./AngoloApp";

export { conNavigazione };

const [LIBRERIA, STATISTICHE, CONSIGLI, BLOG] = VOCI;

/** Navigazione del lettore: `NavDesktop` da 768 px, `BarraNav` e angolo (luna + avatar) sotto. */
export function NavigazionePersistente({ profilo }: { profilo: DatiProfilo }) {
  const path = usePathname();
  if (!conNavigazione(path)) return null;
  return (
    <>
      <AngoloApp profilo={profilo} />
      <BarraNavVista path={path} />
      {!schermoIntero(path) && (
        <NavDesktop
          profilo={profilo}
          home={{ href: "/libreria", etichetta: "Readable, vai alla tua libreria" }}
          prima={[LIBRERIA, STATISTICHE]}
          piu={{ href: "/aggiungi", etichetta: "Aggiungi un libro" }}
          dopo={[CONSIGLI, BLOG]}
          attiva={voceAttiva}
          righeMenu={<RigheTema />}
        />
      )}
    </>
  );
}
