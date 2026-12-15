"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import {
  gradiInclinazione,
  larghezzaElemento,
  misureLibro,
  nomeLibro,
  sfalsamento,
} from "@/modules/libreria/elementi";
import type { LibroInScaffale, ShelfItem } from "@/modules/libreria/types";
import { cx } from "./Button";
import { BookCover } from "./Copertine";
import { BookSpine } from "./Scaffale";

type Pulsante = ButtonHTMLAttributes<HTMLButtonElement> & { "data-libro"?: string; [k: `data-${string}`]: string | undefined };

/**
 * Dorso inclinato: il contenitore occupa la larghezza ruotata (w·cos θ + h·sin θ);
 * il dorso ruota sul suo spigolo in basso dal lato in cui pende.
 */
export const LeaningSpine = forwardRef<HTMLButtonElement, { libro: LibroInScaffale; scala?: number; sollevato?: boolean; className?: string } & Pulsante>(
  function LeaningSpine({ libro, scala = 1, sollevato, className, ...rest }, ref) {
    const { h, w } = misureLibro(libro.book, scala);
    const { gradi, lato } = gradiInclinazione(libro.inclinazione);
    const t = (gradi * Math.PI) / 180;
    const larghezza = w * Math.cos(t) + h * Math.sin(t);
    return (
      <span className="disposizione relative block shrink-0" style={{ width: larghezza, height: h }}>
        <BookSpine
          ref={ref}
          libro={libro.book}
          inLettura={libro.status === "reading"}
          scala={scala}
          sollevato={sollevato}
          nome={nomeLibro(libro)}
          className={cx("disposizione !absolute bottom-0", className)}
          style={{
            left: lato === "destra" ? w * Math.cos(t) - w : h * Math.sin(t),
            transformOrigin: lato === "destra" ? "bottom right" : "bottom left",
            transform: `rotate(${lato === "destra" ? gradi : -gradi}deg)`,
          }}
          {...rest}
        />
      </span>
    );
  },
);

/** Libro in vetrina: copertina rivolta verso chi guarda, inclinata indietro, con ombra sotto. */
export const FaceOutBook = forwardRef<HTMLButtonElement, { libro: LibroInScaffale; scala?: number; className?: string } & Pulsante>(function FaceOutBook(
  { libro, scala = 1, className, ...rest },
  ref,
) {
  const { h } = misureLibro(libro.book, scala);
  const alta = h - 4 * scala;
  const larga = (alta * 2) / 3;
  return (
    <button
      ref={ref}
      type="button"
      aria-label={nomeLibro(libro)}
      className={cx("disposizione relative block shrink-0 transition-transform duration-[200ms] hover:-translate-y-1", className)}
      style={{ width: larga, height: h }}
      {...rest}
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-1 bottom-0 h-2 rounded-[50%] bg-black/30 blur-[3px]"
      />
      <span className="absolute bottom-[2px] left-0 block" style={{ width: larga, transform: "perspective(500px) rotateX(5deg)", transformOrigin: "bottom" }}>
        <BookCover libro={libro.book} larghezza={larga} />
      </span>
    </button>
  );
});

/** Pila: colonna di dorsi orizzontali, con sfalsamento fisso. Conta come un solo posto. */
export const BookStack = forwardRef<
  HTMLButtonElement,
  { pilaId: string; libri: LibroInScaffale[]; scala?: number; className?: string; inMano?: string | null; children?: ReactNode } & Pulsante
>(function BookStack({ pilaId, libri, scala = 1, className, inMano, children, ...rest }, ref) {
  const offset = libri.map((_, i) => sfalsamento(pilaId, i) * scala);
  const min = Math.min(0, ...offset);
  const larghezza = larghezzaElemento({ type: "pila", id: `pila:${pilaId}`, pilaId, libri }, scala);
  const nome = `Pila di ${libri.length} libri: ${libri.map((l, i) => nomeLibro(l, { indice: i, totale: libri.length })).join("; ")}`;
  return (
    <div role="group" aria-label={`Pila di ${libri.length} libri`} className="disposizione relative shrink-0" style={{ width: larghezza }}>
      <button ref={ref} type="button" aria-label={nome} className={cx("flex w-full flex-col items-start", className)} {...rest}>
        {libri.map((l, i) => (
          <BookSpine
            key={l.id}
            libro={l.book}
            statico
            scala={scala}
            orientation="horizontal"
            inLettura={l.status === "reading"}
            className={cx(inMano === l.id && "opacity-0")}
            style={{ marginLeft: offset[i] - min }}
          />
        ))}
      </button>
      {children}
    </div>
  );
});

/** Disegna un posto dello scaffale nella sua disposizione. */
export const ElementoScaffale = forwardRef<HTMLButtonElement, { item: ShelfItem; scala?: number; sollevato?: boolean; className?: string } & Pulsante>(
  function ElementoScaffale({ item, scala = 1, sollevato, className, ...rest }, ref) {
    if (item.type === "pila") return <BookStack ref={ref} pilaId={item.pilaId} libri={item.libri} scala={scala} className={className} {...rest} />;
    const l = item.libro;
    if (item.disposizione === "inclinato") return <LeaningSpine ref={ref} libro={l} scala={scala} sollevato={sollevato} className={className} {...rest} />;
    if (item.disposizione === "vetrina") return <FaceOutBook ref={ref} libro={l} scala={scala} className={className} {...rest} />;
    return (
      <BookSpine
        ref={ref}
        libro={l.book}
        inLettura={l.status === "reading"}
        scala={scala}
        sollevato={sollevato}
        orientation={item.disposizione === "sdraiato" ? "horizontal" : "vertical"}
        nome={nomeLibro(l)}
        className={cx("disposizione", className)}
        {...rest}
      />
    );
  },
);
