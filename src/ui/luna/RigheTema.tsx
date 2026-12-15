"use client";

import { NOMI_TEMA, TEMI } from "@/lib/tema";
import { cx } from "../Button";
import { useTema } from "../tema/useTema";
import { TondoTema } from "./AnteprimaTema";
import { InterruttoreLuna } from "./InterruttoreLuna";

/**
 * Righe del tema in `MenuProfilo`: «Tema» con l'interruttore (Luna chiara / Luna scura)
 * e il gruppo «Scegli il tema» con Argento, Raccolto ed Eclissi.
 * Le voci sono `menuitemcheckbox` / `menuitemradio` con tabindex −1: le muovono le frecce del menu.
 */
export function RigheTema() {
  const { tema, lunaEffettiva, setTema } = useTema();
  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-3 px-3 py-1">
        <span>
          <span className="occhiello block text-inchiostro-2">Tema</span>
          <span className="block text-piccolo font-semibold text-inchiostro">{lunaEffettiva === "scura" ? "Luna scura" : "Luna chiara"}</span>
        </span>
        <InterruttoreLuna ruolo="menuitemcheckbox" tabIndex={-1} />
      </div>
      <div role="group" aria-label="Scegli il tema" className="grid grid-cols-3 gap-1 px-1 pb-1 pt-1.5">
        {TEMI.map((t) => {
          const attivo = t === tema;
          return (
            <button
              key={t}
              type="button"
              role="menuitemradio"
              aria-checked={attivo}
              tabIndex={-1}
              onClick={() => setTema(t)}
              className={cx(
                "flex min-h-[60px] flex-col items-center justify-center gap-1.5 rounded-m border px-1 py-2 text-didascalia font-semibold text-inchiostro",
                attivo ? "border-ambra shadow-[0_0_0_3px_var(--color-ambra-tenue)]" : "border-transparent hover:bg-carta-bassa",
              )}
            >
              <TondoTema tema={t} />
              {NOMI_TEMA[t]}
            </button>
          );
        })}
      </div>
    </>
  );
}
