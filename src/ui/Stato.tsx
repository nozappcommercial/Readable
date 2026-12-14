import type { ReactNode } from "react";
import { cx } from "./Button";
import { IconaLibroAperto, IconaSegnalibro, IconaSpuntaCerchio, IconaTrattinoCerchio } from "./icone";

export type StatoLibro = "to_read" | "reading" | "read" | "abandoned";

export const STATI: Record<StatoLibro, { etichetta: string; plurale: string; testo: string; fondo: string; icona: (p: { size?: number }) => ReactNode }> = {
  reading: { etichetta: "Sto leggendo", plurale: "Sto leggendo", testo: "text-leggendo", fondo: "bg-leggendo-tenue", icona: IconaLibroAperto },
  to_read: { etichetta: "Da leggere", plurale: "Da leggere", testo: "text-daleggere", fondo: "bg-daleggere-tenue", icona: IconaSegnalibro },
  read: { etichetta: "Letto", plurale: "Letti", testo: "text-letto", fondo: "bg-letto-tenue", icona: IconaSpuntaCerchio },
  abandoned: { etichetta: "Abbandonato", plurale: "Abbandonati", testo: "text-abbandonato", fondo: "bg-abbandonato-tenue", icona: IconaTrattinoCerchio },
};

export const ORDINE_STATI: StatoLibro[] = ["to_read", "reading", "read", "abandoned"];

/** Badge di stato: sempre icona + etichetta, mai solo colore. */
export function StatusBadge({ stato, className }: { stato: StatoLibro; className?: string }) {
  const s = STATI[stato];
  const Icona = s.icona;
  return (
    <span className={cx("inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-didascalia font-semibold", s.testo, s.fondo, className)}>
      <Icona size={14} />
      {s.etichetta}
    </span>
  );
}

export function Badge({ children, tono = "neutro", icona, className }: { children: ReactNode; tono?: "neutro" | "ambra" | "blu" | "verde" | "rosso" | "inchiostro"; icona?: ReactNode; className?: string }) {
  const toni = {
    neutro: "bg-carta-bassa text-inchiostro-2",
    ambra: "bg-ambra-tenue text-ambra",
    blu: "bg-daleggere-tenue text-daleggere",
    verde: "bg-letto-tenue text-letto",
    rosso: "bg-errore-tenue text-errore",
    inchiostro: "bg-inchiostro text-carta",
  };
  return (
    <span className={cx("inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-didascalia font-semibold", toni[tono], className)}>
      {icona}
      {children}
    </span>
  );
}
