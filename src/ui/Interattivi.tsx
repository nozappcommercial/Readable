"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { cx } from "./Button";
import { IconaMeno, IconaPiu, IconaStella } from "./icone";

/**
 * Voto a stelle: radiogroup di 5 radio da 44×44. ←/→ cambiano il voto,
 * toccare il voto attuale lo azzera.
 */
export function RatingStars({ valore, onCambia, etichetta = "Il tuo voto" }: { valore: number | null; onCambia: (v: number | null) => void; etichetta?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [animato, setAnimato] = useState<number | null>(null);
  const v = valore ?? 0;

  function scegli(n: number | null) {
    setAnimato(n);
    onCambia(n);
  }

  function tasto(e: KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const su = e.key === "ArrowRight" || e.key === "ArrowUp";
    const n = Math.max(1, Math.min(5, (v || (su ? 0 : 2)) + (su ? 1 : -1)));
    scegli(n);
    refs.current[n - 1]?.focus();
  }

  return (
    <div role="radiogroup" aria-label={etichetta} onKeyDown={tasto} className="flex">
      {[1, 2, 3, 4, 5].map((n) => {
        const piena = n <= v;
        return (
          <button
            key={n}
            ref={(el) => {
              refs.current[n - 1] = el;
            }}
            type="button"
            role="radio"
            aria-checked={n === v}
            aria-label={n === 1 ? "1 stella" : `${n} stelle`}
            tabIndex={n === (v || 1) ? 0 : -1}
            onClick={() => scegli(n === v ? null : n)}
            className={cx("flex size-11 items-center justify-center rounded-full", piena ? "text-ambra" : "text-linea-forte hover:text-inchiostro-3")}
          >
            <span
              key={animato !== null && n <= animato ? `a${animato}` : "f"}
              className={animato !== null && n <= animato ? "anim-stella" : undefined}
              style={{ animationDelay: `${(n - 1) * 90}ms` }}
            >
              <IconaStella size={28} piena={piena} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function StelleLettura({ valore }: { valore: number }) {
  return (
    <span role="img" aria-label={`Voto ${valore} su 5`} className="inline-flex text-ambra">
      {[1, 2, 3, 4, 5].map((n) => (
        <IconaStella key={n} size={14} piena={n <= valore} className={n <= valore ? "" : "text-linea-forte"} />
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
