"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./Button";
import { IconaChiudi, IconaSpunta } from "./icone";

type Props = {
  title: string;
  children?: ReactNode;
  /** Durata prima che il popup scada (default 6000 ms). */
  durationMs?: number;
  tone?: "success" | "info";
  /** Chiamata quando il tempo finisce, dopo l'animazione d'uscita. */
  onExpire?: () => void;
  /** Chiamata alla chiusura manuale (pulsante o Esc), dopo l'animazione d'uscita. */
  onClose?: () => void;
};

const USCITA_MS = 240;
const USCITA_RIDOTTA_MS = 120;

/**
 * Popup a tempo in alto: scade da solo e non resta. Il timer si ferma con il mouse
 * sopra o il focus dentro (WCAG 2.2.1) e riparte dal tempo che mancava. La scadenza usa
 * un timeout (funziona anche con la scheda in background); la barra si aggiorna a ogni frame.
 * Non sposta il focus; Esc chiude.
 */
export function TimedNotice({ title, children, durationMs = 6000, tone = "success", onExpire, onClose }: Props) {
  const [uscita, setUscita] = useState(false);
  const [sopra, setSopra] = useState(false);
  const [focusDentro, setFocusDentro] = useState(false);
  const barra = useRef<HTMLSpanElement>(null);
  const trascorso = useRef(0);
  const inizio = useRef(0);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const raf = useRef(0);
  const chiuso = useRef(false);
  const callback = useRef({ onExpire, onClose });
  useEffect(() => {
    callback.current = { onExpire, onClose };
  });

  const ridotto = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const esci = useCallback((motivo: "scaduto" | "chiuso") => {
    if (chiuso.current) return;
    chiuso.current = true;
    if (timeout.current) clearTimeout(timeout.current);
    cancelAnimationFrame(raf.current);
    setUscita(true);
    setTimeout(() => (motivo === "scaduto" ? callback.current.onExpire : callback.current.onClose)?.(), ridotto() ? USCITA_RIDOTTA_MS : USCITA_MS);
  }, []);

  const inPausa = sopra || focusDentro;
  useEffect(() => {
    if (chiuso.current) return;
    if (inPausa) return;
    inizio.current = Date.now();
    const disegna = () => {
      const fatto = trascorso.current + (Date.now() - inizio.current);
      if (barra.current) barra.current.style.transform = `scaleX(${Math.max(0, 1 - fatto / durationMs)})`;
      raf.current = requestAnimationFrame(disegna);
    };
    timeout.current = setTimeout(() => esci("scaduto"), Math.max(0, durationMs - trascorso.current));
    raf.current = requestAnimationFrame(disegna);
    return () => {
      // Pausa: accumula il tempo passato e ferma timer e barra.
      trascorso.current += Date.now() - inizio.current;
      if (timeout.current) clearTimeout(timeout.current);
      cancelAnimationFrame(raf.current);
    };
  }, [inPausa, durationMs, esci]);

  useEffect(() => {
    const tasto = (e: KeyboardEvent) => e.key === "Escape" && esci("chiuso");
    document.addEventListener("keydown", tasto);
    return () => document.removeEventListener("keydown", tasto);
  }, [esci]);

  const successo = tone === "success";
  return (
    <div
      role="status"
      aria-live="polite"
      data-uscita={uscita || undefined}
      onMouseEnter={() => setSopra(true)}
      onMouseLeave={() => setSopra(false)}
      onFocus={() => setFocusDentro(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocusDentro(false)}
      className="avviso-tempo fixed inset-x-3 top-[calc(12px+env(safe-area-inset-top))] z-[90] overflow-hidden rounded-[18px] border border-linea bg-carta-alta shadow-3 md:mx-auto md:max-w-[420px]"
    >
      <div className="flex items-start gap-3 py-3 pl-4 pr-1.5">
        <span
          aria-hidden="true"
          className={cx("mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full", successo ? "bg-letto-tenue text-letto" : "bg-daleggere-tenue text-daleggere")}
        >
          <IconaSpunta size={22} />
        </span>
        <div className="min-w-0 flex-1 py-0.5">
          <p className="text-[16px] font-semibold leading-[22px] text-inchiostro">{title}</p>
          {children && <div className="mt-0.5 text-piccolo text-inchiostro-2">{children}</div>}
        </div>
        <button
          type="button"
          aria-label="Chiudi"
          onClick={() => esci("chiuso")}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-inchiostro-2 hover:bg-carta-bassa hover:text-inchiostro"
        >
          <IconaChiudi size={20} />
        </button>
      </div>
      <div className="h-1 bg-carta-bassa" aria-hidden="true">
        <span ref={barra} data-testid="barra-tempo" className={cx("block h-full origin-left", successo ? "bg-letto" : "bg-daleggere")} />
      </div>
    </div>
  );
}
