"use client";

import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "./Button";
import { IconaGiu } from "./icone";
import { caricaGoccia } from "./animazioni/caricaGoccia";
import { MenuProfilo, type DatiProfilo } from "./MenuProfilo";
import { Presenza } from "./presenza";
import { Avatar } from "./Varie";

/**
 * Profilo nell'angolo in alto a destra: apre `MenuProfilo`.
 * - `piena` (≥ 768 px): pillola alta 52 con avatar 38, nome, ruolo e freccia.
 * - `compatta` (< 768 px): avatar tondo di 44 px, senza nome né freccia.
 * La posizione la decide chi la usa (fissa nell'app, in linea nell'intestazione della redazione).
 */
export function ProfiloAngolo({
  profilo,
  variante = "piena",
  className,
  righeMenu,
}: {
  profilo: DatiProfilo;
  variante?: "piena" | "compatta";
  className?: string;
  /** Righe del tema da mettere nel menu. */
  righeMenu?: ReactNode;
}) {
  const [aperto, setAperto] = useState(false);
  const pulsante = useRef<HTMLButtonElement>(null);
  const id = useId();
  const chiudi = useCallback((torna?: boolean) => {
    setAperto(false);
    if (torna) pulsante.current?.focus();
  }, []);
  const etichetta = `Profilo e impostazioni${profilo.nome ? `, ${profilo.nome}` : ""}`;

  return (
    <div className={cx("relative", className)}>
      <button
        ref={pulsante}
        type="button"
        aria-haspopup="menu"
        aria-expanded={aperto}
        aria-controls={aperto ? id : undefined}
        aria-label={etichetta}
        onClick={() => setAperto((a) => !a)}
        // anime.js (solo per questo menu) si scarica quando l'utente sta per aprirlo.
        onPointerEnter={() => void caricaGoccia().catch(() => {})}
        onPointerDown={() => void caricaGoccia().catch(() => {})}
        onFocus={() => void caricaGoccia().catch(() => {})}
        className={cx(
          "flex items-center rounded-full text-inchiostro",
          variante === "piena"
            ? "h-[52px] gap-2.5 border border-linea bg-carta-alta py-1.5 pl-1.5 pr-3.5 shadow-1 transition-colors duration-[160ms] hover:bg-carta-bassa"
            : "size-11 justify-center",
        )}
      >
        <Avatar nome={profilo.nome} size={variante === "piena" ? 38 : 44} />
        {variante === "piena" && (
          <>
            <span className="min-w-0 max-w-[160px] text-left" aria-hidden="true">
              <span className="block truncate text-piccolo font-semibold text-inchiostro">{profilo.nome || "Il tuo profilo"}</span>
              <span className="block truncate text-didascalia text-inchiostro-2">{profilo.ruolo}</span>
            </span>
            <IconaGiu size={16} className={cx("shrink-0 text-inchiostro-3 transition-transform duration-[200ms]", aperto && "rotate-180")} />
          </>
        )}
      </button>
      <Presenza aperto={aperto} durata={280}>
        {(uscita) => (
          <MenuProfilo id={id} profilo={profilo} uscita={uscita} onChiudi={chiudi} pulsante={pulsante} origine={variante === "piena" ? "calc(100% - 26px) -34px" : "calc(100% - 22px) -30px"}>
            {righeMenu}
          </MenuProfilo>
        )}
      </Presenza>
    </div>
  );
}
