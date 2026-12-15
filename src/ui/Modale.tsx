"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cx } from "./Button";

const FOCALIZZABILI = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Intrappola il focus, chiude con Esc e riporta il focus al pulsante che ha aperto. */
function useModale(aperto: boolean, onChiudi: () => void, contenitore: RefObject<HTMLElement | null>, focusIniziale?: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!aperto) return;
    const prima = document.activeElement as HTMLElement | null;
    const el = contenitore.current;
    const timer = setTimeout(() => {
      const target = focusIniziale?.current ?? el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>(FOCALIZZABILI) ?? el;
      target?.focus();
    }, 30);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function tasto(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onChiudi();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const nodi = [...el.querySelectorAll<HTMLElement>(FOCALIZZABILI)].filter((n) => n.offsetParent !== null);
      if (nodi.length === 0) return;
      const primo = nodi[0];
      const ultimo = nodi[nodi.length - 1];
      if (e.shiftKey && document.activeElement === primo) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primo.focus();
      }
    }
    document.addEventListener("keydown", tasto);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", tasto);
      document.body.style.overflow = overflow;
      prima?.focus?.();
    };
  }, [aperto, onChiudi, contenitore, focusIniziale]);
}

/** Mantiene montato il contenuto durante l'animazione d'uscita. */
function usePresenza(aperto: boolean, durata = 300) {
  const [montato, setMontato] = useState(aperto);
  const [uscita, setUscita] = useState(false);
  useEffect(() => {
    if (aperto) {
      queueMicrotask(() => {
        setMontato(true);
        setUscita(false);
      });
      return;
    }
    if (!montato) return;
    queueMicrotask(() => setUscita(true));
    const t = setTimeout(() => {
      setMontato(false);
      setUscita(false);
    }, durata);
    return () => clearTimeout(t);
  }, [aperto, montato, durata]);
  return { montato, uscita };
}

type ModaleProps = {
  aperto: boolean;
  onChiudi: () => void;
  titolo: string;
  descrizione?: ReactNode;
  children?: ReactNode;
  azioni?: ReactNode;
  alert?: boolean;
  focusIniziale?: RefObject<HTMLElement | null>;
  larghezza?: number;
  nascondiTitolo?: boolean;
};

/** Dialogo centrato (role dialog o alertdialog). */
export function Dialog({ aperto, onChiudi, titolo, descrizione, children, azioni, alert, focusIniziale, larghezza = 440, nascondiTitolo }: ModaleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const idTitolo = useId();
  const idDesc = useId();
  const { montato, uscita } = usePresenza(aperto, 200);
  useModale(aperto, onChiudi, ref, focusIniziale);
  if (!montato) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div data-uscita={uscita || undefined} className="anim-velo absolute inset-0 bg-[rgb(25_15_5/.45)]" onClick={onChiudi} aria-hidden="true" />
      <div
        ref={ref}
        role={alert ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby={idTitolo}
        aria-describedby={descrizione ? idDesc : undefined}
        tabIndex={-1}
        data-uscita={uscita || undefined}
        className="anim-dialogo relative max-h-[calc(100dvh-32px)] w-full overflow-y-auto rounded-lg bg-carta-alta p-6 shadow-3 outline-none"
        style={{ maxWidth: larghezza }}
      >
        <h2 id={idTitolo} className={nascondiTitolo ? "sr-only" : "font-serif text-h2 font-semibold"}>
          {titolo}
        </h2>
        {descrizione && (
          <div id={idDesc} className="mt-2 text-corpo text-inchiostro-2">
            {descrizione}
          </div>
        )}
        {children && <div className="mt-4">{children}</div>}
        {azioni && <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{azioni}</div>}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Foglio dal basso: maniglia, velo, chiusura con trascinamento (> 30 % o > 0,5 px/ms).
 * Da 768 px diventa un dialogo centrato largo 480.
 */
export function Sheet({ aperto, onChiudi, titolo, descrizione, children, azioni, focusIniziale, nascondiTitolo, larghezza = 480 }: ModaleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const idTitolo = useId();
  const idDesc = useId();
  const { montato, uscita } = usePresenza(aperto, 300);
  const [dy, setDy] = useState(0);
  const trascina = useRef<{ y: number; t: number } | null>(null);
  useModale(aperto, onChiudi, ref, focusIniziale);

  const giu = useCallback((e: React.PointerEvent) => {
    if (window.matchMedia("(min-width: 768px)").matches) return;
    trascina.current = { y: e.clientY, t: performance.now() };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, []);
  const muovi = useCallback((e: React.PointerEvent) => {
    if (!trascina.current) return;
    setDy(Math.max(0, e.clientY - trascina.current.y));
  }, []);
  const su = useCallback(
    (e: React.PointerEvent) => {
      if (!trascina.current) return;
      const dist = Math.max(0, e.clientY - trascina.current.y);
      const vel = dist / Math.max(1, performance.now() - trascina.current.t);
      const altezza = ref.current?.offsetHeight ?? 1;
      trascina.current = null;
      if (dist > altezza * 0.3 || vel > 0.5) onChiudi();
      setDy(0);
    },
    [onChiudi],
  );

  if (!montato) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-4">
      <div data-uscita={uscita || undefined} className="anim-velo absolute inset-0 bg-[rgb(25_15_5/.45)]" onClick={onChiudi} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitolo}
        aria-describedby={descrizione ? idDesc : undefined}
        tabIndex={-1}
        data-uscita={uscita || undefined}
        className="anim-foglio relative flex max-h-[92dvh] w-full flex-col rounded-t-[24px] bg-carta-alta shadow-3 outline-none md:max-h-[calc(100dvh-32px)] md:rounded-lg"
        style={{ maxWidth: larghezza, transform: dy ? `translateY(${dy}px)` : undefined, transition: dy ? "none" : undefined }}
      >
        <div
          className="flex h-6 shrink-0 cursor-grab touch-none items-center justify-center md:hidden"
          onPointerDown={giu}
          onPointerMove={muovi}
          onPointerUp={su}
          onPointerCancel={su}
          aria-hidden="true"
        >
          <span className="h-[5px] w-10 rounded-full bg-linea-forte" />
        </div>
        <div className="overflow-y-auto px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-1 md:px-6 md:pb-6 md:pt-6">
          <h2 id={idTitolo} className={cx(nascondiTitolo ? "sr-only" : "font-serif text-h2 font-semibold")}>
            {titolo}
          </h2>
          {descrizione && (
            <div id={idDesc} className="mt-2 text-corpo text-inchiostro-2">
              {descrizione}
            </div>
          )}
          {children && <div className="mt-4">{children}</div>}
          {azioni && <div className="mt-6 flex flex-col gap-3">{azioni}</div>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
