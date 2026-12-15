"use client";

import { useTema } from "../tema/useTema";
import { LunaFase } from "./LunaFase";

/**
 * Su mobile, nell'intestazione delle sezioni, a sinistra dell'avatar: luna piena in Luna chiara, falce in Luna scura.
 * Le due lune sono entrambe nel DOM e le mostra `html[data-luna]`, così l'icona è giusta già al primo paint.
 */
export function PulsanteLuna() {
  const { lunaEffettiva, setLuna } = useTema();
  const scura = lunaEffettiva === "scura";
  return (
    <button
      type="button"
      aria-label={scura ? "Passa a Luna chiara" : "Passa a Luna scura"}
      onClick={() => setLuna(scura ? "chiara" : "scura")}
      className="flex size-11 items-center justify-center rounded-full text-inchiostro transition-colors duration-[160ms] hover:bg-carta-bassa"
    >
      <LunaFase frazione={1} size={22} className="solo-luna-chiara" />
      <LunaFase frazione={0.18} size={22} className="solo-luna-scura" />
    </button>
  );
}
