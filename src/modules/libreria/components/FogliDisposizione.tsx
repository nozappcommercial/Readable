"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useTransition } from "react";
import { Button, IconButton, cx } from "@/ui/Button";
import { BookCover } from "@/ui/Copertine";
import { IconaGiu, IconaManiglia, IconaSu } from "@/ui/icone";
import { Sheet } from "@/ui/Modale";
import { Segmented } from "@/ui/Segmented";
import { ETICHETTE_DISPOSIZIONE, postoInPila } from "../elementi";
import type { Disposizione, LibroInScaffale } from "../types";

export type Scelta = { disposizione: Exclude<Disposizione, "pila">; inclinazione: number | null } | { disposizione: "pila" };

/** Pittogrammi delle cinque disposizioni (decorativi). */
function Pittogramma({ d }: { d: Disposizione }) {
  const p = { fill: "currentColor", rx: 1.5 };
  return (
    <svg width="44" height="36" viewBox="0 0 44 36" aria-hidden="true">
      <rect x="2" y="33" width="40" height="2" rx="1" fill="currentColor" opacity=".35" />
      {d === "verticale" && (
        <>
          <rect x="12" y="6" width="7" height="27" {...p} opacity=".45" />
          <rect x="20" y="4" width="8" height="29" {...p} />
        </>
      )}
      {d === "inclinato" && (
        <>
          <rect x="12" y="6" width="7" height="27" {...p} opacity=".45" />
          <rect x="20" y="5" width="8" height="28" {...p} transform="rotate(14 28 33)" />
        </>
      )}
      {d === "sdraiato" && <rect x="8" y="25" width="28" height="8" {...p} />}
      {d === "pila" && (
        <>
          <rect x="9" y="25" width="26" height="8" {...p} opacity=".45" />
          <rect x="11" y="17" width="25" height="7.5" {...p} />
          <rect x="8" y="9.5" width="24" height="7" {...p} opacity=".7" />
        </>
      )}
      {d === "vetrina" && <rect x="13" y="4" width="18" height="28" {...p} transform="skewX(-4)" />}
    </svg>
  );
}

const ORDINE: Disposizione[] = ["verticale", "inclinato", "sdraiato", "pila", "vetrina"];

/**
 * «Come lo metti?»: cinque disposizioni (radiogroup di card), lato dell'inclinazione,
 * «In pila» solo accanto a un libro sdraiato o a una pila. Anteprima mentre scegli, salvataggio con «Fatto».
 */
export function FoglioDisposizione({
  libro,
  scaffale,
  iniziale,
  appoggio,
  impilabile,
  onAnteprima,
  onFatto,
  onAnnulla,
}: {
  libro: LibroInScaffale;
  scaffale: string;
  iniziale: Scelta;
  /** Lati con un vicino in piedi (per «Inclinato»). */
  appoggio: { sinistra: boolean; destra: boolean };
  /** C'è un libro sdraiato o una pila accanto (per «In pila»). */
  impilabile: boolean;
  onAnteprima: (s: Scelta) => void;
  onFatto: (s: Scelta) => Promise<boolean>;
  onAnnulla: () => void;
}) {
  const [scelta, setScelta] = useState<Scelta>(iniziale);
  const [pending, start] = useTransition();
  const latoIniziale: "sinistra" | "destra" =
    scelta.disposizione === "inclinato" && (scelta.inclinazione ?? 12) < 0 ? "sinistra" : appoggio.destra ? "destra" : "sinistra";
  const [lato, setLato] = useState<"sinistra" | "destra">(latoIniziale);

  function scegli(s: Scelta) {
    setScelta(s);
    onAnteprima(s);
  }

  function scegliDisposizione(d: Disposizione) {
    if (d === "pila") return scegli({ disposizione: "pila" });
    if (d === "inclinato") {
      const l = appoggio[lato] ? lato : appoggio.destra ? "destra" : "sinistra";
      setLato(l);
      return scegli({ disposizione: "inclinato", inclinazione: l === "sinistra" ? -12 : 12 });
    }
    scegli({ disposizione: d, inclinazione: null });
  }

  const disattiva = (d: Disposizione) =>
    d === "pila" ? !impilabile && iniziale.disposizione !== "pila" : d === "inclinato" ? !appoggio.sinistra && !appoggio.destra && iniziale.disposizione !== "inclinato" : false;
  const aiuto = (d: Disposizione) => (d === "pila" ? "Mettilo accanto a un libro sdraiato" : d === "inclinato" ? "Serve un libro in piedi accanto" : null);

  return (
    <Sheet
      aperto
      onChiudi={onAnnulla}
      titolo="Come lo metti?"
      azioni={
        <Button
          largo
          loading={pending}
          onClick={() =>
            start(async () => {
              await onFatto(scelta);
            })
          }
        >
          Fatto
        </Button>
      }
    >
      <div className="flex items-center gap-3">
        <BookCover libro={libro.book} larghezza={40} className="w-10 shrink-0" />
        <div className="min-w-0">
          <p className="truncate font-serif text-[17px] font-semibold">{libro.book.title}</p>
          <p className="truncate text-didascalia text-inchiostro-2">
            {libro.book.title} · {scaffale}
          </p>
        </div>
      </div>
      <div role="radiogroup" aria-label="Disposizione" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ORDINE.map((d) => {
          const sel = scelta.disposizione === d;
          const off = disattiva(d);
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={sel}
              disabled={off}
              aria-describedby={off ? `aiuto-${d}` : undefined}
              onClick={() => scegliDisposizione(d)}
              className={cx(
                "flex min-h-[92px] flex-col items-center justify-center gap-1.5 rounded-m border-[1.5px] p-2 text-piccolo font-semibold transition-colors duration-[120ms]",
                sel ? "border-ambra bg-ambra-tenue text-ambra" : "border-linea bg-carta-alta text-inchiostro-2 hover:border-linea-forte",
                off && "opacity-50",
              )}
            >
              <Pittogramma d={d} />
              {ETICHETTE_DISPOSIZIONE[d]}
              {off && (
                <span id={`aiuto-${d}`} className="text-center text-[11px] font-normal leading-tight text-inchiostro-3">
                  {aiuto(d)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {scelta.disposizione === "inclinato" && (
        <Segmented
          className="mt-4"
          etichetta="Lato dell'inclinazione"
          valore={lato}
          onCambia={(l) => {
            if (!appoggio[l]) return;
            setLato(l);
            scegli({ disposizione: "inclinato", inclinazione: l === "sinistra" ? -12 : 12 });
          }}
          opzioni={[
            { valore: "sinistra", etichetta: <span className={cx(!appoggio.sinistra && "opacity-50")}>Verso sinistra</span> },
            { valore: "destra", etichetta: <span className={cx(!appoggio.destra && "opacity-50")}>Verso destra</span> },
          ]}
        />
      )}
    </Sheet>
  );
}

/** «Pila di {n} libri»: ordine dall'alto in basso, con trascinamento delle righe o frecce. */
export function FoglioPila({
  libri: iniziali,
  onRiordina,
  onSciogli,
  onChiudi,
}: {
  libri: LibroInScaffale[];
  onRiordina: (ordine: string[]) => Promise<boolean>;
  onSciogli: () => Promise<boolean>;
  onChiudi: () => void;
}) {
  const [libri, setLibri] = useState(iniziali);
  const [annuncio, setAnnuncio] = useState("");
  const [pending, start] = useTransition();
  const sensori = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function sposta(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= libri.length) return;
    const nuovi = arrayMove(libri, i, j);
    setLibri(nuovi);
    setAnnuncio(`${libri[i].book.title}: ${postoInPila(j, nuovi.length).toLowerCase()}, ${j + 1} di ${nuovi.length}.`);
  }

  function fine(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const da = libri.findIndex((l) => l.id === e.active.id);
    const a = libri.findIndex((l) => l.id === e.over!.id);
    const nuovi = arrayMove(libri, da, a);
    setLibri(nuovi);
    setAnnuncio(`${libri[da].book.title}: ${postoInPila(a, nuovi.length).toLowerCase()}, ${a + 1} di ${nuovi.length}.`);
  }

  const cambiato = libri.some((l, i) => l.id !== iniziali[i]?.id);

  return (
    <Sheet
      aperto
      onChiudi={onChiudi}
      titolo={`Pila di ${libri.length} libri`}
      descrizione="L'ordine è dall'alto in basso. Trascina le righe o usa le frecce."
      azioni={
        <div className="flex gap-3">
          <Button variante="secondario" className="flex-1" disabled={pending} onClick={() => start(async () => void (await onSciogli()))}>
            Sciogli la pila
          </Button>
          <Button
            className="flex-1"
            loading={pending}
            onClick={() =>
              start(async () => {
                if (cambiato) await onRiordina(libri.map((l) => l.id));
                else onChiudi();
              })
            }
          >
            Fatto
          </Button>
        </div>
      }
    >
      <DndContext sensors={sensori} collisionDetection={closestCenter} onDragEnd={fine}>
        <SortableContext items={libri.map((l) => l.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-1.5">
            {libri.map((l, i) => (
              <RigaPila key={l.id} libro={l} indice={i} totale={libri.length} onSu={() => sposta(i, -1)} onGiu={() => sposta(i, 1)} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
      <p aria-live="polite" className="sr-only">
        {annuncio}
      </p>
    </Sheet>
  );
}

function RigaPila({ libro, indice, totale, onSu, onGiu }: { libro: LibroInScaffale; indice: number; totale: number; onSu: () => void; onGiu: () => void }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: libro.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx("flex items-center gap-2 rounded-m border border-linea bg-carta-alta py-1.5 pl-1 pr-1", isDragging && "relative z-10 shadow-3")}
    >
      <button
        type="button"
        aria-label={`Trascina ${libro.book.title}`}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center text-inchiostro-3 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <IconaManiglia size={20} />
      </button>
      <BookCover libro={libro.book} larghezza={28} className="w-7 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-piccolo font-semibold">{libro.book.title}</span>
        <span className="block text-didascalia text-inchiostro-3">{postoInPila(indice, totale)}</span>
      </span>
      <IconButton aria-label={`Sposta ${libro.book.title} su`} disabled={indice === 0} onClick={onSu}>
        <IconaSu size={20} />
      </IconButton>
      <IconButton aria-label={`Sposta ${libro.book.title} giù`} disabled={indice === totale - 1} onClick={onGiu}>
        <IconaGiu size={20} />
      </IconButton>
    </li>
  );
}
