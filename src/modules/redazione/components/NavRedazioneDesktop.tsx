"use client";

import { usePathname } from "next/navigation";
import { editorRedazione } from "@/lib/navigazione";
import { NavDesktop } from "@/ui/desktop/NavDesktop";
import { IconaFile, IconaLibreria, IconaScudo } from "@/ui/icone";
import { RigheTema } from "@/ui/luna/RigheTema";
import type { DatiProfilo } from "@/ui/MenuProfilo";

const attiva = (path: string, href: string) => (href === "/redazione" ? path === "/redazione" : path === href || path.startsWith(`${href}/`));

/**
 * Redazione da 768 px: stessa struttura del lettore. Logo con il badge «Redazione»; pillola con I miei articoli,
 * Approvazioni (solo admin, con il contatore), + per un nuovo articolo e, dopo una linea, Torna alla libreria.
 * Nell'editor (a tutto schermo) non c'è.
 */
export function NavRedazioneDesktop({ profilo, admin, coda }: { profilo: DatiProfilo; admin: boolean; coda: number }) {
  const path = usePathname();
  if (editorRedazione(path)) return null;
  return (
    <NavDesktop
      profilo={profilo}
      home={{ href: "/redazione", etichetta: "Redazione Readable" }}
      badge="Redazione"
      prima={[
        { href: "/redazione", etichetta: "I miei articoli", icona: IconaFile },
        ...(admin ? [{ href: "/admin", etichetta: "Approvazioni", icona: IconaScudo, conta: coda }] : []),
      ]}
      piu={{ href: "/redazione/nuovo", etichetta: "Nuovo articolo" }}
      extra={[{ href: "/libreria", etichetta: "Torna alla libreria", icona: IconaLibreria }]}
      attiva={attiva}
      righeMenu={<RigheTema />}
    />
  );
}

/** Spazio del contenuto in redazione: da 768 px lascia posto alla navigazione, tranne nell'editor a tutto schermo. */
export function MainRedazione({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const editor = editorRedazione(path);
  return <main className={editor ? "px-4 py-6 md:px-10 md:py-8" : "px-4 py-6 md:pb-12 md:pl-[112px] md:pr-10 md:pt-[104px]"}>{children}</main>;
}
