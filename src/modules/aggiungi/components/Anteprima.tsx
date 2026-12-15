"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, IconButton, cx } from "@/ui/Button";
import { IconaChiudi, IconaRuota } from "@/ui/icone";
import { Segmented } from "@/ui/Segmented";
import { ORDINE_STATI, STATI, type StatoLibro } from "@/ui/Stato";
import { anno } from "@/lib/formato";
import { BookModel3D, type ControlliModello, type Lato } from "@/modules/libro3d/BookModel3D";
import type { Libro } from "@/modules/libro/types";

/** Riga «{editore} · {anno} · {pagine} pagine · {primo genere}», senza campi mancanti. */
export function rigaDati(libro: Pick<Libro, "publisher" | "published_date" | "page_count" | "categories">) {
  return [libro.publisher, anno(libro.published_date), libro.page_count ? `${libro.page_count} pagine` : null, libro.categories[0]].filter(Boolean).join(" · ");
}

/** Pulsanti «Mostra il lato: Fronte · Dorso · Retro», alternativa accessibile ai gesti. */
export function PulsantiLato({ modello, className }: { modello: React.RefObject<ControlliModello | null>; className?: string }) {
  const [lato, setLato] = useState<Lato>("fronte");
  return (
    <div role="group" aria-label="Mostra il lato" className={cx("flex items-center gap-1 rounded-full bg-carta-alta/85 p-1 shadow-1 backdrop-blur", className)}>
      <span className="pl-3 pr-1 text-didascalia font-semibold text-inchiostro-2">Mostra il lato:</span>
      {(["fronte", "dorso", "retro"] as Lato[]).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lato === l}
          onClick={() => {
            setLato(l);
            modello.current?.mostraLato(l);
          }}
          className={cx("min-h-11 rounded-full px-3 text-piccolo font-semibold capitalize", lato === l ? "bg-inchiostro text-carta" : "text-inchiostro hover:bg-carta-bassa")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function Trama({ testo }: { testo: string }) {
  const [aperta, setAperta] = useState(false);
  return (
    <div>
      <p
        className={cx("overflow-hidden text-corpo text-inchiostro-2 transition-[max-height] duration-[200ms] ease-[var(--ease-standard)]")}
        style={{ maxHeight: aperta ? 2000 : "3rem", display: aperta ? "block" : "-webkit-box", WebkitLineClamp: aperta ? undefined : 2, WebkitBoxOrient: "vertical" }}
      >
        {testo}
      </p>
      <button type="button" onClick={() => setAperta((a) => !a)} aria-expanded={aperta} className="mt-1 min-h-11 font-semibold text-ambra hover:underline">
        {aperta ? "Mostra meno" : "Leggi tutto"}
      </button>
    </div>
  );
}

/** §10.1 Anteprima: palco 3D in alto, foglio dati dal basso, stato, «Aggiungi alla libreria». */
export function Anteprima({ libro, statoIniziale }: { libro: Libro; statoIniziale: StatoLibro }) {
  const router = useRouter();
  const modello = useRef<ControlliModello>(null);
  const [stato, setStato] = useState<StatoLibro>(statoIniziale);
  const [auto, setAuto] = useState(false);
  const [alto, setAlto] = useState(false);
  const trascina = useRef<number | null>(null);
  const riga = rigaDati(libro);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-carta lg:flex">
      {/* Palco */}
      <div
        className={cx(
          "relative transition-[height] duration-[320ms] ease-[var(--ease-standard)] lg:h-full lg:flex-1",
          alto ? "h-[220px]" : "h-[52dvh]",
        )}
        style={{ background: "var(--sfondo-palco)" }}
      >
        <style>{`:root{--sfondo-palco:radial-gradient(80% 60% at 50% 42%, var(--color-carta-alta), var(--color-carta) 55%, var(--color-carta-bassa))} [data-luna="scura"]{--sfondo-palco:radial-gradient(80% 60% at 50% 42%, var(--color-carta-alta), var(--color-carta-bassa))}`}</style>
        <BookModel3D ref={modello} libro={libro} modalita="anteprima" altezza2D={alto ? 150 : 260} />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3 pt-[calc(12px+env(safe-area-inset-top))]">
          <IconButton pieno aria-label="Chiudi" className="pointer-events-auto" onClick={() => router.push("/libreria")}>
            <IconaChiudi />
          </IconButton>
          <IconButton
            pieno
            aria-label="Rotazione automatica"
            aria-pressed={auto}
            className={cx("pointer-events-auto", auto && "!bg-inchiostro !text-carta")}
            onClick={() => {
              setAuto(!auto);
              modello.current?.autoRotazione(!auto);
            }}
          >
            <IconaRuota />
          </IconButton>
        </div>
        <p className={cx("pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-inchiostro/75 px-3 py-1.5 text-didascalia text-carta", alto ? "hidden" : "bottom-24 lg:bottom-24")}>
          Trascina per ruotarlo · doppio tocco per girarlo
        </p>
        <PulsantiLato modello={modello} className={cx("absolute bottom-10 left-1/2 -translate-x-1/2 lg:bottom-8", alto && "hidden")} />
      </div>

      {/* Foglio dati */}
      <section
        aria-label="Dati del libro"
        className={cx(
          "absolute inset-x-0 bottom-0 flex flex-col overflow-y-auto rounded-t-[24px] bg-carta-alta shadow-3 transition-[top] duration-[320ms] ease-[var(--ease-standard)] lg:static lg:w-[480px] lg:rounded-none lg:shadow-none",
          alto ? "top-[120px]" : "top-[calc(52dvh-8px)]",
        )}
      >
        <div
          className="flex h-7 shrink-0 cursor-grab touch-none items-center justify-center lg:hidden"
          onPointerDown={(e) => {
            trascina.current = e.clientY;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerUp={(e) => {
            if (trascina.current === null) return;
            const dy = e.clientY - trascina.current;
            trascina.current = null;
            if (dy < -30) setAlto(true);
            else if (dy > 30) setAlto(false);
          }}
          aria-hidden="true"
        >
          <span className="h-[5px] w-10 rounded-full bg-linea-forte" />
        </div>
        <div className="anim-entra flex flex-1 flex-col gap-4 px-5 pb-[calc(20px+env(safe-area-inset-bottom))] lg:justify-center lg:px-10 lg:py-10">
          <div>
            <h1 className="font-serif text-h2 font-semibold">{libro.title}</h1>
            {libro.subtitle && <p className="mt-1 font-serif text-[16px] italic text-inchiostro-2">{libro.subtitle}</p>}
            {libro.authors.length > 0 && <p className="mt-2 font-semibold">{libro.authors.join(", ")}</p>}
            {riga && <p className="mt-1 text-piccolo text-inchiostro-3">{riga}</p>}
          </div>
          {libro.description && <Trama testo={libro.description} />}
          <div>
            <p id="etichetta-stato" className="mb-2 text-piccolo font-semibold">
              In che stato è?
            </p>
            <Segmented
              etichetta="In che stato è?"
              colonne={2}
              valore={stato}
              onCambia={setStato}
              opzioni={ORDINE_STATI.map((s) => {
                const Icona = STATI[s].icona;
                return { valore: s, etichetta: <><Icona size={18} />{STATI[s].etichetta}</> };
              })}
            />
          </div>
          <Button largo className="mt-2" onClick={() => router.push(`/aggiungi/${libro.isbn13}/posiziona?stato=${stato}`)}>
            Aggiungi alla libreria
          </Button>
        </div>
      </section>
    </div>
  );
}
