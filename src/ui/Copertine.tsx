"use client";

import Image from "next/image";
import { useState } from "react";
import { tintaLibro } from "@/lib/colori";
import { useColoreLibro } from "@/modules/libro3d/coloreDominante";
import type { LibroVisuale } from "@/modules/libro/types";
import { cx } from "./Button";

type Props = {
  libro: Pick<LibroVisuale, "id" | "title" | "authors" | "cover_url" | "cover_thumb_url">;
  /** Larghezza mostrata in px (per sizes e per la regola della miniatura). */
  larghezza: number;
  className?: string;
  priority?: boolean;
  /** Testo alternativo: vuoto se il titolo è già scritto accanto. */
  alt?: string;
};

const FORMA = "relative aspect-[2/3] overflow-hidden rounded-[3px_6px_6px_3px] shadow-2";

/** Google Books aggiunge l'effetto «pagina arrotolata» con `edge=curl`: lo togliamo anche dagli indirizzi già salvati. */
export const senzaArricciatura = (url: string | null | undefined) => url?.replace(/([?&])edge=curl(&|$)/, (_, a, b) => (b ? a : "")) ?? null;

/** Filo d'ombra della cerniera, al 4 % dal bordo sinistro. */
function Cerniera() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-[4%] w-[2px] bg-gradient-to-r from-black/20 via-white/10 to-transparent"
    />
  );
}

/** Copertina a tinta unita: titolo in Newsreader, filetto, autore in maiuscoletto. */
export function PlainCover({ libro, className, alt }: Omit<Props, "larghezza"> & { alt?: string }) {
  const t = tintaLibro(libro.id);
  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cx(FORMA, "[container-type:inline-size]", className)}
      style={{ background: t.fondo, color: t.testo }}
    >
      <div className="flex h-full flex-col" style={{ padding: "14cqw 10cqw 12cqw 16cqw" }}>
        <p className="line-clamp-5 font-serif font-semibold" style={{ fontSize: "14cqw", lineHeight: 1.08 }}>
          {libro.title}
        </p>
        <span className="block" style={{ marginTop: "7cqw", height: 2, width: "28%", background: "currentColor", opacity: 0.8 }} />
        <p className="mt-auto font-sans font-semibold uppercase" style={{ fontSize: "7.5cqw", letterSpacing: "0.08em", lineHeight: 1.2 }}>
          {libro.authors[0] ?? ""}
        </p>
      </div>
      <Cerniera />
    </div>
  );
}

/**
 * Copertina: copertina grande se c'è, altrimenti la miniatura, altrimenti PlainCover.
 * La miniatura non si ingrandisce oltre 2×: se lo spazio è più grande,
 * sta al centro di una lastra 2:3 del suo colore dominante.
 */
export function BookCover({ libro, larghezza, className, priority, alt = "" }: Props) {
  const [rotta, setRotta] = useState(false);
  const grande = senzaArricciatura(libro.cover_url);
  const miniatura = senzaArricciatura(libro.cover_thumb_url);
  const src = !rotta ? (grande ?? miniatura) : null;
  const soloMiniatura = !grande && !!miniatura && larghezza > 256;
  const colore = useColoreLibro(libro.id, soloMiniatura ? miniatura : null);

  if (!src) return <PlainCover libro={libro} className={className} alt={alt} />;

  if (soloMiniatura) {
    return (
      <div
        className={cx("relative flex aspect-[2/3] items-center justify-center rounded-[6px]", className)}
        style={{ background: `color-mix(in oklab, ${colore.fondo} 30%, var(--color-carta-bassa))` }}
      >
        <div className={cx(FORMA, "w-[256px] max-w-[70%]")}>
          <Image src={src} alt={alt} fill sizes="256px" className="object-cover" onError={() => setRotta(true)} priority={priority} />
          <Cerniera />
        </div>
      </div>
    );
  }

  return (
    <div className={cx(FORMA, "bg-carta-bassa", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={`${Math.ceil(larghezza)}px`}
        className="object-cover"
        onError={() => setRotta(true)}
        priority={priority}
      />
      <Cerniera />
    </div>
  );
}
