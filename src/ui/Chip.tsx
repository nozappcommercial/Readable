"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./Button";
import { IconaChiudi, IconaSpunta } from "./icone";

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & { selezionato?: boolean; conta?: number; icona?: ReactNode };

/** Chip da 44 px: filtro (aria-pressed) con spunta quando selezionato. */
export function Chip({ selezionato, conta, icona, className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selezionato}
      className={cx(
        "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-pulsante border-[1.5px] px-4 text-piccolo font-semibold transition-colors duration-[120ms] ease-[var(--ease-standard)]",
        selezionato
          ? "border-inchiostro bg-inchiostro text-carta"
          : "border-linea-forte bg-carta-alta text-inchiostro hover:border-inchiostro-3",
        className,
      )}
      {...rest}
    >
      {selezionato ? <IconaSpunta size={16} /> : icona}
      {children}
      {conta !== undefined && <span className={cx("tabular", selezionato ? "text-carta/75" : "text-inchiostro-3")}>{conta}</span>}
    </button>
  );
}

/** Chip rimovibile (autori preferiti). */
export function ChipRimovibile({ testo, onRimuovi }: { testo: string; onRimuovi: () => void }) {
  return (
    <span className="inline-flex h-11 items-center gap-1 rounded-pulsante border-[1.5px] border-inchiostro bg-inchiostro pl-4 pr-1 text-piccolo font-semibold text-carta">
      {testo}
      <button
        type="button"
        onClick={onRimuovi}
        aria-label={`Rimuovi ${testo}`}
        className="flex size-9 items-center justify-center rounded-full hover:bg-carta/15"
      >
        <IconaChiudi size={16} />
      </button>
    </span>
  );
}

export type OpzioneFiltro = { valore: string; etichetta: string; conta?: number };

/** Fila di chip a scorrimento orizzontale. */
export function FilterChips({
  opzioni,
  valore,
  onCambia,
  etichetta,
  className,
}: {
  opzioni: OpzioneFiltro[];
  valore: string;
  onCambia: (v: string) => void;
  etichetta: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={etichetta} className={cx("senza-barra -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5", className)}>
      {opzioni.map((o) => (
        <Chip key={o.valore} selezionato={valore === o.valore} conta={o.conta} onClick={() => onCambia(o.valore)}>
          {o.etichetta}
        </Chip>
      ))}
    </div>
  );
}
