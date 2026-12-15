import { LunaFase } from "./LunaFase";

export const percentuale = (pagina: number, pagine: number) => (pagine > 0 ? Math.round(Math.max(0, Math.min(1, pagina / pagine)) * 100) : 0);

/** Avanzamento di lettura come fase lunare (40 px): la luna si riempie man mano che leggi. */
export function AvanzamentoLuna({ pagina, pagine, size = 40 }: { pagina: number; pagine: number; size?: number }) {
  const p = percentuale(pagina, pagine);
  return (
    <div role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label="Avanzamento" className="shrink-0">
      <LunaFase frazione={pagine > 0 ? pagina / pagine : 0} size={size} />
    </div>
  );
}
