"use client";

import { useEffect } from "react";
import { leggiCookie, type Preferenze } from "@/lib/tema";
import { impostaPreferenze } from "./useTema";

let allineato = false;

/**
 * All'accesso, se cookie e account non coincidono vince l'account e il cookie si aggiorna.
 * Una volta sola per sessione della pagina: i refresh successivi del layout non riportano indietro una scelta appena fatta.
 */
export function AllineaTema({ account }: { account: Preferenze | null }) {
  useEffect(() => {
    if (allineato || !account) return;
    allineato = true;
    const locale = leggiCookie(document.cookie);
    if (locale?.tema !== account.tema || locale?.luna !== account.luna) impostaPreferenze(account, { salva: false });
  }, [account]);
  return null;
}
