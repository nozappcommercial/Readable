"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./Button";

export type OpzioneSegmented<T extends string> = { valore: T; etichetta: ReactNode; id?: string; controlla?: string };

/**
 * Controllo segmentato: radiogroup (scelta) o tablist (schede).
 * Frecce per spostarsi, celle ≥ 44 px, selezionata su carta-alta con ombra 1.
 */
export function Segmented<T extends string>({
  opzioni,
  valore,
  onCambia,
  etichetta,
  ruolo = "radiogroup",
  colonne,
  className,
}: {
  opzioni: OpzioneSegmented<T>[];
  valore: T;
  onCambia: (v: T) => void;
  etichetta: string;
  ruolo?: "radiogroup" | "tablist";
  colonne?: number;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const indice = opzioni.findIndex((o) => o.valore === valore);

  function tasto(e: KeyboardEvent) {
    const avanti = e.key === "ArrowRight" || e.key === "ArrowDown";
    const indietro = e.key === "ArrowLeft" || e.key === "ArrowUp";
    if (!avanti && !indietro) return;
    e.preventDefault();
    const n = (indice + (avanti ? 1 : -1) + opzioni.length) % opzioni.length;
    onCambia(opzioni[n].valore);
    refs.current[n]?.focus();
  }

  const tab = ruolo === "tablist";
  return (
    <div
      role={ruolo}
      aria-label={etichetta}
      onKeyDown={tasto}
      className={cx("grid gap-1 rounded-gruppo bg-carta-bassa p-1", className)}
      style={{ gridTemplateColumns: `repeat(${colonne ?? opzioni.length}, minmax(0, 1fr))` }}
    >
      {opzioni.map((o, i) => {
        const sel = o.valore === valore;
        return (
          <button
            key={o.valore}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            id={o.id}
            role={tab ? "tab" : "radio"}
            aria-checked={tab ? undefined : sel}
            aria-selected={tab ? sel : undefined}
            aria-controls={o.controlla}
            tabIndex={sel || (indice < 0 && i === 0) ? 0 : -1}
            onClick={() => onCambia(o.valore)}
            className={cx(
              "flex min-h-11 items-center justify-center gap-1.5 rounded-pulsante px-3 text-piccolo font-semibold transition-[background-color,color,box-shadow] duration-[120ms]",
              sel ? "bg-carta-alta text-inchiostro shadow-1" : "text-inchiostro-2 hover:text-inchiostro",
            )}
          >
            {o.etichetta}
          </button>
        );
      })}
    </div>
  );
}
