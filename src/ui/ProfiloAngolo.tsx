"use client";

import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { caricaGoccia } from "./animazioni/caricaGoccia";
import { cx } from "./Button";
import { MenuProfilo, type DatiProfilo } from "./MenuProfilo";
import { Presenza } from "./presenza";
import { Avatar } from "./Varie";

/**
 * Profilo nell'intestazione su mobile (< 768 px): avatar tondo di 44 px che apre `MenuProfilo` sotto di sé.
 * Da 768 px il profilo è in basso a sinistra, dentro `NavDesktop`.
 */
export function ProfiloAngolo({ profilo, className, righeMenu }: { profilo: DatiProfilo; className?: string; righeMenu?: ReactNode }) {
  const [aperto, setAperto] = useState(false);
  const pulsante = useRef<HTMLButtonElement>(null);
  const id = useId();
  const chiudi = useCallback((torna?: boolean) => {
    setAperto(false);
    if (torna) pulsante.current?.focus();
  }, []);
  const precarica = () => void caricaGoccia().catch(() => {});

  return (
    <div className={cx("relative", className)}>
      <button
        ref={pulsante}
        type="button"
        aria-haspopup="menu"
        aria-expanded={aperto}
        aria-controls={aperto ? id : undefined}
        aria-label={`Profilo e impostazioni${profilo.nome ? `, ${profilo.nome}` : ""}`}
        onClick={() => setAperto((a) => !a)}
        // anime.js (solo per questo menu) si scarica quando l'utente sta per aprirlo.
        onPointerEnter={precarica}
        onPointerDown={precarica}
        onFocus={precarica}
        className="flex size-11 items-center justify-center rounded-full text-inchiostro"
      >
        <Avatar nome={profilo.nome} size={44} />
      </button>
      <Presenza aperto={aperto} durata={280}>
        {(uscita) => (
          <MenuProfilo id={id} profilo={profilo} uscita={uscita} onChiudi={chiudi} pulsante={pulsante} origine="calc(100% - 22px) -30px">
            {righeMenu}
          </MenuProfilo>
        )}
      </Presenza>
    </div>
  );
}
