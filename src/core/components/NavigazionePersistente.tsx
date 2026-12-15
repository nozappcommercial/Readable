"use client";

import { usePathname } from "next/navigation";
import { BarraNavVista } from "@/ui/BarraNav";
import type { DatiProfilo } from "@/ui/MenuProfilo";
import { AngoloApp } from "./AngoloApp";

/** Pagine del lettore con la navigazione: le sezioni dell'app e il Blog (non landing, accesso, onboarding, redazione). */
const SEZIONI = ["/libreria", "/libro", "/statistiche", "/consigli", "/blog", "/profilo", "/aggiungi"];
export const conNavigazione = (path: string) => SEZIONI.some((s) => path === s || path.startsWith(`${s}/`));

export function NavigazionePersistente({ profilo }: { profilo: DatiProfilo }) {
  const path = usePathname();
  if (!conNavigazione(path)) return null;
  return (
    <>
      <AngoloApp profilo={profilo} />
      <BarraNavVista path={path} />
    </>
  );
}
