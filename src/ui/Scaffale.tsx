"use client";

import { forwardRef, useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { cognome } from "@/lib/formato";
import { useColoreLibro } from "@/modules/libro3d/coloreDominante";
import type { LibroVisuale } from "@/modules/libro/types";
import { cx } from "./Button";
import { IconaAvanti, IconaIndietro } from "./icone";

/** Misure del dorso: altezza = (altezza_cm ?? 21) × 7,6; larghezza = clamp(22, 4 + pagine × 0,065, 56). */
export function misureDorso(libro: Pick<LibroVisuale, "height_cm" | "page_count">, scala = 1) {
  const altezza = (libro.height_cm ?? 21) * 7.6 * scala;
  const larghezza = Math.min(56, Math.max(22, 4 + (libro.page_count ?? 200) * 0.065)) * scala;
  return { altezza, larghezza };
}

type DorsoProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  libro: LibroVisuale;
  inLettura?: boolean;
  scala?: number;
  sollevato?: boolean;
  statico?: boolean;
};

/** Dorso 2.5D (solo CSS): titolo dal basso verso l'alto, cognome in maiuscoletto. */
export const BookSpine = forwardRef<HTMLButtonElement, DorsoProps>(function BookSpine(
  { libro, inLettura, scala = 1, sollevato, statico, className, style, ...rest },
  ref,
) {
  const { altezza, larghezza } = misureDorso(libro, scala);
  const colore = useColoreLibro(libro.id, libro.cover_thumb_url ?? libro.cover_url);
  const nome = `${libro.title}, ${libro.authors[0] ?? "autore sconosciuto"}${inLettura ? ", sto leggendo" : ""}`;
  const stile: CSSProperties = {
    height: altezza,
    width: larghezza,
    background: `linear-gradient(90deg, rgb(0 0 0 / .22) 0%, rgb(255 255 255 / .1) 18%, transparent 40%, rgb(0 0 0 / .08) 82%, rgb(0 0 0 / .25) 100%), ${colore.fondo}`,
    color: colore.testo,
    boxShadow: "inset 0 1px 0 rgb(255 255 255 / .18), inset 0 -2px 0 rgb(0 0 0 / .2), 0 1px 0 rgb(0 0 0 / .25)",
    ...style,
  };
  const contenuto = (
    <>
      {inLettura && <span aria-hidden="true" className="absolute left-1/2 top-2 size-1.5 -translate-x-1/2 rounded-full bg-current opacity-90" />}
      <span
        className="flex h-full items-center justify-between overflow-hidden py-3"
        style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        aria-hidden="true"
      >
        <span className="truncate font-serif font-semibold" style={{ fontSize: 12.5 * scala, maxHeight: "72%" }}>
          {libro.title}
        </span>
        <span className="shrink-0 font-sans font-semibold uppercase tracking-[0.06em] opacity-85" style={{ fontSize: 9.5 * scala }}>
          {cognome(libro.authors[0])}
        </span>
      </span>
    </>
  );
  const classi = cx(
    "relative flex shrink-0 flex-col items-center justify-end rounded-t-[2px] rounded-b-[1px] px-0.5 transition-[transform,margin] duration-[200ms] ease-[var(--ease-standard)]",
    sollevato && "anim-solleva z-10 shadow-3",
    className,
  );
  if (statico) {
    return (
      <span className={classi} style={stile} aria-hidden="true">
        {contenuto}
      </span>
    );
  }
  return (
    <button ref={ref} type="button" aria-label={nome} className={classi} style={stile} {...rest}>
      {contenuto}
    </button>
  );
});

/** Dorso segnaposto tratteggiato (stati vuoti, 404). */
export function DorsoMancante({ altezza = 160, larghezza = 34, children }: { altezza?: number; larghezza?: number; children?: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-t-[2px] border-2 border-dashed border-linea-forte text-inchiostro-3"
      style={{ height: altezza, width: larghezza }}
    >
      {children}
    </span>
  );
}

/** Vano dello scaffale: parete con ombre interne, fila in prospettiva e asse di legno. */
export function Vano({ children, className, altezza = 196, piatto }: { children: ReactNode; className?: string; altezza?: number; piatto?: boolean }) {
  return (
    <div className={cx("relative", className)}>
      <div
        className="relative overflow-hidden rounded-t-m"
        style={{
          minHeight: altezza,
          background: "linear-gradient(180deg, color-mix(in oklab, var(--color-parete), black 6%) 0%, var(--color-parete) 30%, var(--color-parete) 100%)",
          boxShadow: "inset 0 10px 18px -8px rgb(40 25 10 / .28), inset 10px 0 14px -10px rgb(40 25 10 / .22), inset -10px 0 14px -10px rgb(40 25 10 / .22)",
        }}
      >
        <div
          className="flex min-w-full items-end gap-[3px] px-4 pt-5"
          style={{ minHeight: altezza, transform: piatto ? undefined : "perspective(700px) rotateX(5deg)", transformOrigin: "bottom" }}
        >
          {children}
        </div>
      </div>
      <Asse />
    </div>
  );
}

export function Asse() {
  return (
    <div
      aria-hidden="true"
      className="relative h-[14px] rounded-b-[3px]"
      style={{
        background: "linear-gradient(180deg, var(--color-legno) 0%, color-mix(in oklab, var(--color-legno), var(--color-legno-scuro) 55%) 100%)",
        boxShadow: "0 6px 10px -4px rgb(50 30 10 / .35), inset 0 1px 0 rgb(255 255 255 / .25)",
      }}
    />
  );
}

/**
 * Fila scorrevole di uno scaffale pieno: sfumature ai bordi solo dove c'è altro,
 * indicatore di posizione sotto l'asse, frecce al passaggio del mouse (desktop),
 * Shift + rotella in orizzontale, frecce da tastiera tra i dorsi (roving tabindex).
 */
export function ShelfRow({
  nome,
  children,
  altezza = 196,
  rifScorrimento,
  onTasto,
  className,
  bordoTratteggiato,
}: {
  nome: string;
  children: ReactNode;
  altezza?: number;
  rifScorrimento?: (el: HTMLDivElement | null) => void;
  onTasto?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  className?: string;
  bordoTratteggiato?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [stato, setStato] = useState({ sinistra: false, destra: false, trabocca: false, inizio: 0, visibile: 1 });

  const aggiorna = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setStato({
      sinistra: el.scrollLeft > 2,
      destra: el.scrollLeft < max - 2,
      trabocca: max > 2,
      inizio: el.scrollWidth ? el.scrollLeft / el.scrollWidth : 0,
      visibile: el.scrollWidth ? el.clientWidth / el.scrollWidth : 1,
    });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    aggiorna();
    const ro = new ResizeObserver(aggiorna);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [aggiorna]);

  function scorri(dir: number) {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  const freccia = "absolute top-1/2 z-20 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-carta-alta text-inchiostro shadow-2 opacity-0 transition-opacity duration-[200ms] group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:hover)]:flex";

  return (
    <div className={cx("group relative", className)}>
      <div
        className="relative rounded-t-m"
        style={{
          background: "linear-gradient(180deg, color-mix(in oklab, var(--color-parete), black 6%) 0%, var(--color-parete) 30%, var(--color-parete) 100%)",
          boxShadow: "inset 0 10px 18px -8px rgb(40 25 10 / .28), inset 10px 0 14px -10px rgb(40 25 10 / .22), inset -10px 0 14px -10px rgb(40 25 10 / .22)",
          outline: bordoTratteggiato ? "2px dashed var(--color-ambra)" : undefined,
          outlineOffset: 3,
        }}
      >
        <div
          ref={(el) => {
            ref.current = el;
            rifScorrimento?.(el);
          }}
          tabIndex={0}
          role="group"
          aria-label={`Libri dello scaffale ${nome}, scorri in orizzontale`}
          onScroll={aggiorna}
          onKeyDown={onTasto}
          className="senza-barra relative overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-t-m focus-visible:outline-offset-[-3px]"
        >
          <div
            className="flex w-max min-w-full items-end gap-[3px] px-4 pt-5"
            style={{ minHeight: altezza, transform: "perspective(700px) rotateX(5deg)", transformOrigin: "bottom" }}
          >
            {children}
          </div>
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[22px] rounded-tl-m transition-opacity duration-[200ms]"
          style={{ background: "linear-gradient(90deg, var(--color-parete), transparent)", opacity: stato.sinistra ? 1 : 0 }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[22px] rounded-tr-m transition-opacity duration-[200ms]"
          style={{ background: "linear-gradient(270deg, var(--color-parete), transparent)", opacity: stato.destra ? 1 : 0 }}
        />
        {stato.sinistra && (
          <button type="button" aria-label="Scorri a sinistra" onClick={() => scorri(-1)} className={cx(freccia, "left-2")}>
            <IconaIndietro size={20} />
          </button>
        )}
        {stato.destra && (
          <button type="button" aria-label="Scorri a destra" onClick={() => scorri(1)} className={cx(freccia, "right-2")}>
            <IconaAvanti size={20} />
          </button>
        )}
      </div>
      <Asse />
      {stato.trabocca && (
        <div aria-hidden="true" className="relative mx-auto mt-2.5 h-1 w-14 overflow-hidden rounded-full bg-linea-forte">
          <span
            className="absolute inset-y-0 rounded-full bg-inchiostro-2"
            style={{ left: `${stato.inizio * 100}%`, width: `${Math.max(12, stato.visibile * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}
