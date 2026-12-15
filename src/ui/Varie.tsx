import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "./Button";

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("scheda rounded-lg border border-linea bg-carta-alta p-5 shadow-1", className)} {...rest}>
      {children}
    </div>
  );
}

/** Barra di avanzamento: cresce da sinistra al primo render (800 ms). */
export function ProgressBar({ valore, colore = "bg-ambra", alta = 8, etichetta, className }: { valore: number; colore?: string; alta?: number; etichetta?: string; className?: string }) {
  const v = Math.max(0, Math.min(1, valore));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      aria-label={etichetta}
      className={cx("overflow-hidden rounded-full bg-carta-bassa", className)}
      style={{ height: alta }}
    >
      <div key={v} className={cx("anim-barra h-full rounded-full", colore)} style={{ width: `${v * 100}%` }} />
    </div>
  );
}

/** Anello dell'obiettivo (132 px), con il valore al centro. */
export function GoalRing({ letti, obiettivo, size = 132 }: { letti: number; obiettivo: number; size?: number }) {
  const r = (size - 14) / 2;
  const lunghezza = 2 * Math.PI * r;
  const p = obiettivo > 0 ? Math.min(1, letti / obiettivo) : 0;
  return (
    <div role="img" aria-label={`Obiettivo al ${Math.round(p * 100)}%`} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-carta-bassa)" strokeWidth="12" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-letto)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={lunghezza}
          strokeDashoffset={lunghezza * (1 - p)}
          style={{ ["--lunghezza" as string]: lunghezza, animation: "anello 800ms var(--ease-standard) both" }}
        />
      </svg>
      <style>{`@keyframes anello { from { stroke-dashoffset: var(--lunghezza); } } @media (prefers-reduced-motion: reduce) { circle { animation: none !important; } }`}</style>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="tabular font-serif text-[36px] font-semibold leading-none">{letti}</span>
        <span className="mt-1 text-didascalia text-inchiostro-2">di {obiettivo}</span>
      </div>
    </div>
  );
}

/** Scheletro con riflesso, sempre accompagnato da un testo nascosto role="status" nella pagina. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  // Il raggio predefinito vale solo se chi lo usa non ne dà uno (due classi rounded-* in conflitto vincerebbe l'ordine del CSS).
  return <div aria-hidden="true" className={cx("scheletro", !/\brounded-/.test(className ?? "") && "rounded-sm", className)} style={style} />;
}

export function Annuncio({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="sr-only">
      {children}
    </p>
  );
}

export function EmptyState({ titolo, testo, illustrazione, azioni, livello = 2, className }: { titolo: string; testo?: ReactNode; illustrazione?: ReactNode; azioni?: ReactNode; livello?: 2 | 3; className?: string }) {
  const H = livello === 2 ? "h2" : "h3";
  return (
    <div className={cx("flex flex-col items-center px-4 py-10 text-center", className)}>
      {illustrazione}
      <H className={cx("font-serif font-semibold", livello === 2 ? "text-h2" : "text-h3", illustrazione ? "mt-6" : "")}>{titolo}</H>
      {testo && <p className="mt-2 max-w-sm text-corpo text-inchiostro-2">{testo}</p>}
      {azioni && <div className="mt-6 flex w-full max-w-xs flex-col gap-3">{azioni}</div>}
    </div>
  );
}

export function ErrorState({ titolo, testo, azioni, className }: { titolo: string; testo?: ReactNode; azioni?: ReactNode; className?: string }) {
  return (
    <div role="alert" className={cx("flex flex-col items-center px-4 py-10 text-center", className)}>
      <div className="anim-respira flex size-16 items-center justify-center rounded-full bg-carta-bassa text-inchiostro-2" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <path d="M4 5h12v14H6a2 2 0 0 1-2-2z" />
          <path d="M8 9l4 4M12 9l-4 4" />
        </svg>
      </div>
      <h2 className="mt-5 font-serif text-h2 font-semibold">{titolo}</h2>
      {testo && <p className="mt-2 max-w-sm text-corpo text-inchiostro-2">{testo}</p>}
      {azioni && <div className="mt-6 flex w-full max-w-xs flex-col gap-3">{azioni}</div>}
    </div>
  );
}

export function Occhiello({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("occhiello text-ambra", className)}>{children}</p>;
}

export function Avatar({ nome, size = 44, testo, className }: { nome: string | null | undefined; size?: number; /** Corpo delle iniziali in px (predefinito: 40 % del lato). */ testo?: number; className?: string }) {
  const parti = (nome ?? "").trim().split(/\s+/).filter(Boolean);
  const ini = parti.length === 0 ? "R" : (parti[0][0] + (parti.length > 1 ? parti[parti.length - 1][0] : "")).toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cx("inline-flex shrink-0 items-center justify-center rounded-full bg-ambra-tenue font-serif font-semibold text-ambra", className)}
      style={{ width: size, height: size, fontSize: testo ?? size * 0.4 }}
    >
      {ini}
    </span>
  );
}
