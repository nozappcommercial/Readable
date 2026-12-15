"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { IconaMeno, IconaPiu, IconaStella } from "./icone";

/** «3,5 stelle», «1 stella», «mezza stella». */
export function testoVoto(v: number) {
  if (v === 0.5) return "mezza stella";
  const n = v.toLocaleString("it-IT", { maximumFractionDigits: 1 });
  return v === 1 ? "1 stella" : `${n} stelle`;
}

/** Una stella piena, mezza (metà sinistra) o vuota. */
function Stella({ riempimento, size }: { riempimento: 0 | 0.5 | 1; size: number }) {
  return (
    <span className="relative inline-flex" style={{ width: size, height: size }}>
      <IconaStella size={size} className="absolute inset-0 text-linea-forte" />
      {riempimento > 0 && (
        <span className="absolute inset-y-0 left-0 overflow-hidden text-ambra" style={{ width: riempimento === 1 ? size : size / 2 }}>
          <IconaStella size={size} piena />
        </span>
      )}
    </span>
  );
}

const riempimento = (v: number, n: number): 0 | 0.5 | 1 => (v >= n ? 1 : v >= n - 0.5 ? 0.5 : 0);

/**
 * Voto a stelle con le mezze stelle: un solo controllo `role="slider"` (0,5–5, passo 0,5) largo 5 × 44 px.
 * Tocco su una stella: voto pieno; di nuovo sulla stessa: mezzo voto; ancora: di nuovo pieno (il tocco non toglie mai il voto).
 * Per togliere il voto c'è il pulsante «−» accanto (o Canc / Backspace). Frecce ±0,5, Home/Fine.
 */
export function RatingStars({
  valore,
  onCambia,
  etichetta = "Il tuo voto",
  mostraValore = false,
}: {
  valore: number | null;
  onCambia: (v: number | null) => void;
  etichetta?: string;
  /** Mostra il voto in cifre («3,5») tra le stelle e il pulsante «−». */
  mostraValore?: boolean;
}) {
  const [animato, setAnimato] = useState<number | null>(null);
  const v = valore ?? 0;

  function scegli(n: number | null) {
    setAnimato(n);
    onCambia(n);
  }

  function tasto(e: KeyboardEvent) {
    let n: number | null | undefined;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") n = Math.min(5, (v || 0) + 0.5);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") n = Math.max(0.5, (v || 1) - 0.5);
    else if (e.key === "Home") n = 0.5;
    else if (e.key === "End") n = 5;
    else if (e.key === "Delete" || e.key === "Backspace") n = null;
    if (n === undefined) return;
    e.preventDefault();
    scegli(n);
  }

  // Pieno → mezzo → pieno sulla stessa stella; un'altra stella parte sempre dal pieno.
  const tocco = (stella: number) => scegli(v === stella ? stella - 0.5 : stella);

  return (
    <div className="inline-flex items-center">
    <div
      role="slider"
      tabIndex={0}
      aria-label={etichetta}
      aria-valuemin={0.5}
      aria-valuemax={5}
      aria-valuenow={valore ?? undefined}
      aria-valuetext={valore ? testoVoto(valore) : "nessun voto"}
      onKeyDown={tasto}
      className="inline-flex rounded-pulsante"
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => tocco(n)}
          className="flex size-11 items-center justify-center rounded-full hover:bg-carta-bassa"
        >
          <span
            key={animato !== null && n <= Math.ceil(animato) ? `a${animato}` : "f"}
            className={animato !== null && n <= Math.ceil(animato) ? "anim-stella" : undefined}
            style={{ animationDelay: `${(n - 1) * 90}ms` }}
          >
            <Stella riempimento={riempimento(v, n)} size={28} />
          </span>
        </button>
      ))}
    </div>
    {valore !== null && mostraValore && (
      <span aria-hidden="true" className="ml-2 text-piccolo text-inchiostro-2 tabular">
        {valore.toLocaleString("it-IT", { minimumFractionDigits: 1 })}
      </span>
    )}
    {valore !== null && (
      <button
        type="button"
        onClick={() => scegli(null)}
        aria-label="Togli il voto"
        title="Togli il voto"
        className="ml-1 flex size-11 items-center justify-center rounded-pulsante text-inchiostro-2 hover:bg-carta-bassa hover:text-inchiostro"
      >
        <IconaMeno size={20} />
      </button>
    )}
    </div>
  );
}

export function StelleLettura({ valore }: { valore: number }) {
  return (
    <span role="img" aria-label={`Voto ${valore.toLocaleString("it-IT")} su 5`} className="inline-flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <Stella key={n} riempimento={riempimento(valore, n)} size={14} />
      ))}
    </span>
  );
}

/** Stepper − / + (tieni premuto per ripetere), con il numero grande in Newsreader. */
export function Stepper({ valore, onCambia, min = 1, max = 365, id }: { valore: number; onCambia: (v: number) => void; min?: number; max?: number; id?: string }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attuale = useRef(valore);
  useEffect(() => {
    attuale.current = valore;
  }, [valore]);

  const ferma = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => ferma, []);

  function passo(d: number) {
    const n = Math.max(min, Math.min(max, attuale.current + d));
    attuale.current = n;
    onCambia(n);
    return n;
  }

  function premi(d: number) {
    passo(d);
    const ripeti = (ritardo: number) => {
      timer.current = setTimeout(() => {
        const n = passo(d);
        if (n > min && n < max) ripeti(Math.max(40, ritardo * 0.85));
      }, ritardo);
    };
    ripeti(450);
  }

  const pulsante = "flex size-14 items-center justify-center rounded-full border-[1.5px] border-linea-forte bg-carta-alta text-inchiostro disabled:opacity-40 active:scale-95 transition-transform";
  return (
    <div className="flex items-center justify-center gap-6">
      <button
        type="button"
        aria-label="Un libro in meno"
        className={pulsante}
        disabled={valore <= min}
        onPointerDown={(e) => {
          e.preventDefault();
          premi(-1);
        }}
        onPointerUp={ferma}
        onPointerLeave={ferma}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), passo(-1))}
      >
        <IconaMeno />
      </button>
      <output id={id} aria-live="polite" className="tabular min-w-[2.2ch] text-center font-serif text-[88px] font-semibold leading-none text-ambra">
        {valore}
      </output>
      <button
        type="button"
        aria-label="Un libro in più"
        className={pulsante}
        disabled={valore >= max}
        onPointerDown={(e) => {
          e.preventDefault();
          premi(1);
        }}
        onPointerUp={ferma}
        onPointerLeave={ferma}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), passo(1))}
      >
        <IconaPiu />
      </button>
    </div>
  );
}

export function fraseObiettivo(n: number) {
  if (n >= 52) {
    const s = Math.round((n / 52) * 10) / 10;
    return `Circa ${String(s).replace(".", ",")} a settimana`;
  }
  const m = Math.round((n / 12) * 10) / 10;
  return `Circa ${String(m).replace(".", ",")} al mese`;
}
