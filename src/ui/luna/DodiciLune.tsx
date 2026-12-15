import { cx } from "../Button";
import { LunaFase } from "./LunaFase";

const INIZIALI = ["G", "F", "M", "A", "M", "G", "L", "A", "S", "O", "N", "D"];
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];

/** Libri finiti (stato «letto») in ciascun mese di `anno`, da gennaio. */
export function libriPerMese(righe: { status: string; finished_at: string | null }[], anno: number) {
  const mesi = Array<number>(12).fill(0);
  for (const r of righe) {
    if (r.status !== "read" || !r.finished_at?.startsWith(String(anno))) continue;
    const m = Number(r.finished_at.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) mesi[m]++;
  }
  return mesi;
}

/** Libri al mese per una luna piena: obiettivo/12, arrotondato per eccesso (con 24 ne servono 2). */
export const perMese = (obiettivo: number) => Math.max(1, Math.ceil(obiettivo / 12));

/**
 * Obiettivo dell'anno come dodici lune: ogni mese è pieno quando raggiunge `obiettivo/12` libri, altrimenti ne mostra la frazione.
 * In alto a destra «19 di 24» (numero in serif). Il gruppo è un'immagine con la regola nell'etichetta;
 * sotto, una tabella solo per i lettori di schermo con i numeri per mese.
 */
export function DodiciLune({
  mesi,
  obiettivo,
  anno,
  titolo,
  className,
}: {
  /** Libri letti in ciascun mese (12 valori, da gennaio). */
  mesi: number[];
  obiettivo: number;
  anno: number;
  titolo?: React.ReactNode;
  className?: string;
}) {
  const letti = mesi.reduce((a, b) => a + b, 0);
  const soglia = perMese(obiettivo);
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        {titolo ?? <span />}
        <p className="shrink-0 text-piccolo text-inchiostro-2 tabular">
          <span className="font-serif text-h3 font-semibold text-inchiostro">{letti}</span> di {obiettivo}
        </p>
      </div>
      <div
        role="img"
        aria-label={`Obiettivo ${anno}: ${letti} libri letti su ${obiettivo}. Ogni luna è un mese ed è piena quando nel mese leggi ${soglia === 1 ? "1 libro" : `${soglia} libri`}.`}
        className="mt-3 grid grid-cols-12 gap-0.5"
      >
        {mesi.slice(0, 12).map((n, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <LunaFase frazione={n / soglia} size={20} className="max-w-full" />
            <span aria-hidden="true" className={cx("text-[11px] font-semibold leading-none", n >= soglia ? "text-inchiostro" : "text-inchiostro-3")}>
              {INIZIALI[i]}
            </span>
          </div>
        ))}
      </div>
      <table className="sr-only">
        <caption>Libri letti per mese nel {anno}</caption>
        <thead>
          <tr>
            <th scope="col">Mese</th>
            <th scope="col">Libri letti</th>
          </tr>
        </thead>
        <tbody>
          {mesi.slice(0, 12).map((n, i) => (
            <tr key={i}>
              <th scope="row">{MESI[i]}</th>
              <td>{n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
