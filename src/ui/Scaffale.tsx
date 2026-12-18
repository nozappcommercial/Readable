"use client";

import { forwardRef, useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import { cognome } from "@/lib/formato";
import { ALTEZZA_VANO, misureLibro } from "@/modules/libreria/elementi";
import { useColoreLibro } from "@/modules/libro3d/coloreDominante";
import type { LibroVisuale } from "@/modules/libro/types";
import { cx } from "./Button";
import { IconaAvanti, IconaIndietro } from "./icone";

/** Misure del dorso: le stesse di `misureLibro` (altezza vera in cm, spessore dalle pagine). */
export function misureDorso(libro: Pick<LibroVisuale, "height_cm" | "page_count">, scala = 1) {
  const { h, w } = misureLibro(libro, scala);
  return { altezza: h, larghezza: w };
}

type DorsoProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  libro: LibroVisuale;
  inLettura?: boolean;
  scala?: number;
  sollevato?: boolean;
  statico?: boolean;
  /** vertical: in piedi (testo dal basso verso l'alto); horizontal: sdraiato (testo normale). */
  orientation?: "vertical" | "horizontal";
  /** Nome accessibile al posto di quello predefinito (per includere la disposizione). */
  nome?: string;
};

/** Dorso 2.5D (solo CSS): titolo e cognome in maiuscoletto, in piedi o sdraiato. */
export const BookSpine = forwardRef<HTMLButtonElement, DorsoProps>(function BookSpine(
  { libro, inLettura, scala = 1, sollevato, statico, orientation = "vertical", nome: nomeDato, className, style, ...rest },
  ref,
) {
  const { altezza, larghezza } = misureDorso(libro, scala);
  const colore = useColoreLibro(libro.id, libro.cover_thumb_url ?? libro.cover_url);
  const nome = nomeDato ?? `${libro.title}, ${libro.authors[0] ?? "autore sconosciuto"}${inLettura ? ", sto leggendo" : ""}`;
  const orizzontale = orientation === "horizontal";
  // Stesse ombre interne del dorso in piedi, ruotate di 90°.
  const stile: CSSProperties = {
    height: orizzontale ? larghezza : altezza,
    width: orizzontale ? altezza : larghezza,
    background: `linear-gradient(${orizzontale ? "180deg" : "90deg"}, rgb(0 0 0 / .22) 0%, rgb(255 255 255 / .1) 18%, transparent 40%, rgb(0 0 0 / .08) 82%, rgb(0 0 0 / .25) 100%), ${colore.fondo}`,
    color: colore.testo,
    boxShadow: orizzontale
      ? "inset 1px 0 0 rgb(255 255 255 / .18), inset -2px 0 0 rgb(0 0 0 / .2), 0 1px 0 rgb(0 0 0 / .25)"
      : "inset 0 1px 0 rgb(255 255 255 / .18), inset 0 -2px 0 rgb(0 0 0 / .2), 0 1px 0 rgb(0 0 0 / .25)",
    ...style,
  };
  const contenuto = (
    <>
      {inLettura && (
        <span
          aria-hidden="true"
          className={cx("absolute size-1.5 rounded-full bg-current opacity-90", orizzontale ? "left-2 top-1/2 -translate-y-1/2" : "left-1/2 top-2 -translate-x-1/2")}
        />
      )}
      <span
        className={cx("flex items-center justify-between overflow-hidden", orizzontale ? "h-full w-full gap-2 pl-4 pr-3" : "h-full py-3")}
        style={orizzontale ? undefined : { writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        aria-hidden="true"
      >
        <span className="titolo-dorso min-w-0 truncate font-serif font-semibold leading-none" style={{ ["--scala" as string]: scala, ...(orizzontale ? { maxWidth: "76%" } : { maxHeight: "78%" }) }}>
          {libro.title}
        </span>
        <span className="shrink-0 font-sans font-semibold uppercase tracking-[0.06em] opacity-85" style={{ fontSize: 10 * scala }}>
          {cognome(libro.authors[0])}
        </span>
      </span>
    </>
  );
  const classi = cx(
    "relative flex shrink-0 transition-[transform,margin] duration-[200ms] ease-[var(--ease-standard)]",
    orizzontale ? "items-center rounded-[1px_2px_2px_1px] py-0.5" : "flex-col items-center justify-end rounded-t-[2px] rounded-b-[1px] px-0.5",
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

/**
 * Luna dietro i libri, in alto a destra del vano: visibile in Luna scura (tutti i temi) e sempre in Eclissi.
 * Sale e scende di 6 px in 7 s (`anim-sorge`). Stelle e alone sono nel fondo della parete (`.parete-luna`).
 */
function LunaScaffale() {
  return <span aria-hidden="true" className="luna-scaffale anim-sorge" />;
}

/** Vano dello scaffale: parete (con la notte dei temi «Luna») e ombre interne, fila e asse di legno. Niente prospettiva sulla fila: deformerebbe i libri inclinati in trapezi. */
export function Vano({ children, className, altezza = ALTEZZA_VANO }: { children: ReactNode; className?: string; altezza?: number }) {
  return (
    <div className={cx("relative", className)}>
      <div
        className="parete-luna relative overflow-hidden rounded-t-m"
        style={{
          minHeight: altezza,
          boxShadow: "inset 0 10px 18px -8px rgb(40 25 10 / .28), inset 10px 0 14px -10px rgb(40 25 10 / .22), inset -10px 0 14px -10px rgb(40 25 10 / .22)",
        }}
      >
        <LunaScaffale />
        <div
          className="relative flex min-w-full items-end gap-[3px] px-4 pt-5"
          style={{ minHeight: altezza }}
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
      className="asse-luna relative h-[14px] rounded-b-[3px]"
      style={{ background: "linear-gradient(180deg, var(--color-legno) 0%, color-mix(in oklab, var(--color-legno), var(--color-legno-scuro) 55%) 100%)" }}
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
  altezza = ALTEZZA_VANO,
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
        className="parete-luna relative rounded-t-m"
        style={{
          boxShadow: "inset 0 10px 18px -8px rgb(40 25 10 / .28), inset 10px 0 14px -10px rgb(40 25 10 / .22), inset -10px 0 14px -10px rgb(40 25 10 / .22)",
          outline: bordoTratteggiato ? "2px dashed var(--color-ambra)" : undefined,
          outlineOffset: 3,
        }}
      >
        <LunaScaffale />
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
            style={{ minHeight: altezza }}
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
