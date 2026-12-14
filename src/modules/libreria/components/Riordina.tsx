"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, horizontalListSortingStrategy, SortableContext, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { IconButton, classiBottone, cx } from "@/ui/Button";
import { IconaAvanti, IconaGiu, IconaIndietro, IconaManiglia, IconaMatita, IconaSu } from "@/ui/icone";
import { BookSpine, ShelfRow } from "@/ui/Scaffale";
import { useToast } from "@/ui/Toast";
import { spostaLibro } from "../actions";
import type { LibroInScaffale, ScaffaleConLibri } from "../types";

type Colonne = Record<string, LibroInScaffale[]>;

const ERRORE = "Non riusciamo a salvare. Controlla la connessione.";
const CONTENITORE = "scaffale:";

const collisioni: CollisionDetection = (args) => {
  const dentro = pointerWithin(args);
  return dentro.length ? dentro : closestCenter(args);
};

/**
 * Modalità «Riordina»: trascinamento dei dorsi dentro una fila e tra scaffali (@dnd-kit),
 * con alternativa da tastiera e pulsanti (barra in basso) e annunci aria-live in italiano.
 */
export function Riordina({
  scaffali,
  onFine,
  onRinomina,
  onSpostaScaffale,
  onAltroScaffale,
  fogli,
}: {
  scaffali: ScaffaleConLibri[];
  onFine: () => void;
  onRinomina: (s: ScaffaleConLibri) => void;
  onSpostaScaffale: (id: string, dir: -1 | 1) => Promise<void>;
  onAltroScaffale: (l: LibroInScaffale) => void;
  fogli: ReactNode;
}) {
  const toast = useToast();
  const [ordine, setOrdine] = useState(() => scaffali.map((s) => s.id));
  const [colonne, setColonne] = useState<Colonne>(() => Object.fromEntries(scaffali.map((s) => [s.id, s.libri])));
  const [attivo, setAttivo] = useState<string | null>(null);
  const [sopra, setSopra] = useState<string | null>(null);
  const [selezionato, setSelezionato] = useState<string | null>(null);
  const [preso, setPreso] = useState(false);
  const [annuncio, setAnnuncio] = useState("");
  const istantanea = useRef<Colonne | null>(null);
  const fine = useRef<HTMLButtonElement>(null);
  const nomi = useMemo(() => Object.fromEntries(scaffali.map((s) => [s.id, s.name])), [scaffali]);

  // Riallinea quando il server restituisce dati nuovi (dopo refresh()).
  const firma = scaffali.map((s) => `${s.id}:${s.name}:${s.libri.map((l) => l.id).join(",")}`).join("|");
  const ultimaFirma = useRef(firma);
  useEffect(() => {
    if (ultimaFirma.current === firma || attivo || preso) return;
    ultimaFirma.current = firma;
    queueMicrotask(() => {
      setOrdine(scaffali.map((s) => s.id));
      setColonne(Object.fromEntries(scaffali.map((s) => [s.id, s.libri])));
    });
  }, [firma, scaffali, attivo, preso]);

  useEffect(() => {
    fine.current?.focus();
  }, []);

  const sensori = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  function trova(id: string): { scaffale: string; indice: number } | null {
    if (id.startsWith(CONTENITORE)) return { scaffale: id.slice(CONTENITORE.length), indice: colonne[id.slice(CONTENITORE.length)]?.length ?? 0 };
    for (const [s, libri] of Object.entries(colonne)) {
      const i = libri.findIndex((l) => l.id === id);
      if (i >= 0) return { scaffale: s, indice: i };
    }
    return null;
  }

  const libro = (id: string | null) => (id ? Object.values(colonne).flat().find((l) => l.id === id) ?? null : null);

  async function salva(id: string, scaffale: string, indice: number, prima: Colonne) {
    const esito = await spostaLibro(id, scaffale, indice + 1);
    if (!esito.ok) {
      setColonne(prima);
      toast({ testo: ERRORE, tipo: "errore", azione: { etichetta: "Riprova", onClick: () => salva(id, scaffale, indice, prima) } });
    }
  }

  // ---------- Trascinamento ----------
  function inizio(e: DragStartEvent) {
    istantanea.current = colonne;
    setAttivo(String(e.active.id));
    setSelezionato(null);
    setPreso(false);
    navigator.vibrate?.(15);
  }

  function sopraA(e: DragOverEvent) {
    if (!e.over) return;
    const da = trova(String(e.active.id));
    const a = trova(String(e.over.id));
    if (!da || !a) return;
    setSopra(a.scaffale);
    if (da.scaffale === a.scaffale) return;
    setColonne((c) => {
      const sorgente = [...c[da.scaffale]];
      const [mosso] = sorgente.splice(da.indice, 1);
      const destinazione = [...c[a.scaffale]];
      destinazione.splice(a.indice, 0, { ...mosso, shelf_id: a.scaffale });
      return { ...c, [da.scaffale]: sorgente, [a.scaffale]: destinazione };
    });
  }

  function fineTrascina(e: DragEndEvent) {
    const id = String(e.active.id);
    setAttivo(null);
    setSopra(null);
    const prima = istantanea.current ?? colonne;
    istantanea.current = null;
    if (!e.over) {
      setColonne(prima);
      return;
    }
    const da = trova(id);
    const a = trova(String(e.over.id));
    if (!da || !a) return;
    let finale = colonne;
    let indice = da.indice;
    if (da.scaffale === a.scaffale && !String(e.over.id).startsWith(CONTENITORE) && da.indice !== a.indice) {
      finale = { ...colonne, [da.scaffale]: arrayMove(colonne[da.scaffale], da.indice, a.indice) };
      indice = a.indice;
      setColonne(finale);
    }
    const origine = Object.entries(prima).find(([, l]) => l.some((x) => x.id === id));
    const indiceOrigine = origine?.[1].findIndex((x) => x.id === id);
    if (origine?.[0] === da.scaffale && indiceOrigine === indice) return;
    salva(id, da.scaffale, indice, prima);
  }

  // ---------- Alternativa senza trascinamento ----------
  function sposta(id: string, delta: -1 | 1, salvaSubito: boolean) {
    const pos = trova(id);
    if (!pos) return;
    const fila = colonne[pos.scaffale];
    const n = pos.indice + delta;
    if (n < 0 || n >= fila.length) return;
    const prima = colonne;
    const dopo = { ...colonne, [pos.scaffale]: arrayMove(fila, pos.indice, n) };
    setColonne(dopo);
    setAnnuncio(`Spostato in posizione ${n + 1}.`);
    if (salvaSubito) salva(id, pos.scaffale, n, prima);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-riordina-libro="${id}"]`)?.scrollIntoView({ inline: "nearest", block: "nearest" }));
  }

  function tastoDorso(e: KeyboardEvent, l: LibroInScaffale) {
    const pos = trova(l.id);
    if (!pos) return;
    const n = colonne[pos.scaffale].length;
    if (e.key === "Enter") {
      e.preventDefault();
      setSelezionato(l.id);
    } else if (e.key === " ") {
      e.preventDefault();
      setSelezionato(l.id);
      if (!preso) {
        istantanea.current = colonne;
        setPreso(true);
        setAnnuncio(`Hai preso ${l.book.title}. Posizione ${pos.indice + 1} di ${n} su ${nomi[pos.scaffale]}.`);
      } else {
        setPreso(false);
        setAnnuncio(`${l.book.title} lasciato in posizione ${pos.indice + 1} su ${nomi[pos.scaffale]}.`);
        const prima = istantanea.current ?? colonne;
        istantanea.current = null;
        salva(l.id, pos.scaffale, pos.indice, prima);
      }
    } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && preso && selezionato === l.id) {
      e.preventDefault();
      sposta(l.id, e.key === "ArrowLeft" ? -1 : 1, false);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const fila = colonne[pos.scaffale];
      const altro = fila[pos.indice + (e.key === "ArrowLeft" ? -1 : 1)];
      if (altro) document.querySelector<HTMLElement>(`[data-riordina-libro="${altro.id}"]`)?.focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (preso && istantanea.current) setColonne(istantanea.current);
      istantanea.current = null;
      setPreso(false);
      setSelezionato(null);
      setAnnuncio("Spostamento annullato.");
    }
  }

  async function spostaScaffaleLocale(id: string, dir: -1 | 1) {
    const i = ordine.indexOf(id);
    const j = i + dir;
    if (j < 0 || j >= ordine.length) return;
    const prima = ordine;
    setOrdine(arrayMove(ordine, i, j));
    setAnnuncio(`${nomi[id]} spostato in posizione ${j + 1} di ${ordine.length}.`);
    try {
      await onSpostaScaffale(id, dir);
    } catch {
      setOrdine(prima);
    }
    requestAnimationFrame(() => document.getElementById(`riordina-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  const scelto = libro(selezionato);
  const posScelto = selezionato ? trova(selezionato) : null;
  const inMano = libro(attivo);

  return (
    <div className="pb-40">
      <header className="sticky top-0 z-20 -mx-5 flex items-center gap-3 border-b border-linea bg-carta/95 px-5 py-3 backdrop-blur lg:mx-0 lg:px-0">
        <h1 className="flex-1 font-serif text-h1 font-semibold">Riordina</h1>
        <button ref={fine} type="button" onClick={onFine} className={classiBottone("primario", true)}>
          Fine
        </button>
      </header>
      <p className="mt-4 rounded-m bg-ambra-tenue px-4 py-3 text-piccolo text-inchiostro">
        Tieni premuto un dorso e trascinalo. Per spostare uno scaffale usa le frecce accanto al nome.
      </p>

      <DndContext sensors={sensori} collisionDetection={collisioni} onDragStart={inizio} onDragOver={sopraA} onDragEnd={fineTrascina} onDragCancel={() => {
        if (istantanea.current) setColonne(istantanea.current);
        setAttivo(null);
        setSopra(null);
      }}>
        <div className="mt-6 flex flex-col gap-9">
          {ordine.map((sid, i) => {
            const s = scaffali.find((x) => x.id === sid);
            if (!s) return null;
            const libri = colonne[sid] ?? [];
            return (
              <section key={sid} id={`riordina-${sid}`} aria-label={`Scaffale ${s.name}`}>
                <div className="mb-2 flex items-center gap-1">
                  <IconaManiglia size={20} className="mr-1 text-inchiostro-3" />
                  <h2 className="min-w-0 flex-1 truncate font-serif text-h3 font-semibold">{s.name}</h2>
                  <IconButton aria-label={`Sposta ${s.name} su`} disabled={i === 0} onClick={() => spostaScaffaleLocale(sid, -1)}>
                    <IconaSu size={20} />
                  </IconButton>
                  <IconButton aria-label={`Sposta ${s.name} giù`} disabled={i === ordine.length - 1} onClick={() => spostaScaffaleLocale(sid, 1)}>
                    <IconaGiu size={20} />
                  </IconButton>
                  <IconButton aria-label={`Rinomina ${s.name}`} onClick={() => onRinomina(s)}>
                    <IconaMatita size={20} />
                  </IconButton>
                </div>
                <FilaOrdinabile id={sid} nome={s.name} evidenziata={!!attivo && sopra === sid}>
                  <SortableContext items={libri.map((l) => l.id)} strategy={horizontalListSortingStrategy}>
                    {libri.map((l) => (
                      <DorsoOrdinabile
                        key={l.id}
                        libro={l}
                        selezionato={selezionato === l.id}
                        preso={preso && selezionato === l.id}
                        onSeleziona={() => setSelezionato(l.id === selezionato ? null : l.id)}
                        onTasto={(e) => tastoDorso(e, l)}
                      />
                    ))}
                  </SortableContext>
                  {libri.length === 0 && <p className="mb-8 self-center text-piccolo text-inchiostro-2">Trascina qui un libro</p>}
                </FilaOrdinabile>
              </section>
            );
          })}
        </div>
        <DragOverlay dropAnimation={{ duration: 320, easing: "cubic-bezier(.34,1.4,.64,1)" }}>
          {inMano ? (
            <div style={{ transform: "translateY(-22px) rotate(-7deg)" }} className="drop-shadow-[0_24px_24px_rgb(50_30_10/.3)]">
              <BookSpine libro={inMano.book} statico inLettura={inMano.status === "reading"} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <span id="istruzioni-riordina" className="sr-only">
        Invio seleziona. Spazio prende o lascia, frecce spostano, Esc annulla.
      </span>
      <p aria-live="assertive" className="sr-only">
        {annuncio}
      </p>

      {scelto && posScelto && (
        <div className="anim-toast fixed inset-x-3 bottom-[calc(16px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-xl rounded-l bg-inchiostro p-4 text-carta shadow-3 lg:left-[calc(248px+24px)]">
          <p className="truncate font-serif text-[17px] font-semibold">{scelto.book.title}</p>
          <p className="text-didascalia text-carta/75 tabular">
            {nomi[posScelto.scaffale]} · posizione {posScelto.indice + 1} di {colonne[posScelto.scaffale].length}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={posScelto.indice === 0}
              onClick={() => sposta(scelto.id, -1, true)}
              className="inline-flex h-11 items-center gap-1 rounded-m bg-carta/10 px-3 text-piccolo font-semibold disabled:opacity-40"
            >
              <IconaIndietro size={18} /> Sposta a sinistra
            </button>
            <button
              type="button"
              disabled={posScelto.indice === colonne[posScelto.scaffale].length - 1}
              onClick={() => sposta(scelto.id, 1, true)}
              className="inline-flex h-11 items-center gap-1 rounded-m bg-carta/10 px-3 text-piccolo font-semibold disabled:opacity-40"
            >
              Sposta a destra <IconaAvanti size={18} />
            </button>
            <button type="button" onClick={() => onAltroScaffale(scelto)} className="inline-flex h-11 items-center rounded-m bg-carta/10 px-3 text-piccolo font-semibold">
              Sposta su un altro scaffale
            </button>
          </div>
        </div>
      )}
      {fogli}
    </div>
  );
}

function FilaOrdinabile({ id, nome, evidenziata, children }: { id: string; nome: string; evidenziata: boolean; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id: `${CONTENITORE}${id}` });
  return (
    <div ref={setNodeRef}>
      <ShelfRow nome={nome} bordoTratteggiato={evidenziata}>
        {children}
      </ShelfRow>
    </div>
  );
}

function DorsoOrdinabile({
  libro,
  selezionato,
  preso,
  onSeleziona,
  onTasto,
}: {
  libro: LibroInScaffale;
  selezionato: boolean;
  preso: boolean;
  onSeleziona: () => void;
  onTasto: (e: KeyboardEvent) => void;
}) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: libro.id });
  return (
    <div
      ref={setNodeRef}
      className="relative"
      style={{ transform: CSS.Translate.toString(transform), transition: transition ?? "transform 200ms var(--ease-standard)" }}
    >
      {isDragging && (
        <span aria-hidden="true" className="anim-pulsa absolute inset-y-2 left-1/2 z-10 w-[3px] -translate-x-1/2 rounded-full bg-ambra" />
      )}
      <BookSpine
        libro={libro.book}
        inLettura={libro.status === "reading"}
        data-riordina-libro={libro.id}
        aria-pressed={selezionato}
        aria-describedby="istruzioni-riordina"
        sollevato={preso || (selezionato && !isDragging)}
        className={cx("touch-manipulation", isDragging && "opacity-0", selezionato && "outline outline-[3px] outline-offset-2 outline-ambra")}
        {...listeners}
        onClick={onSeleziona}
        onKeyDown={onTasto}
      />
    </div>
  );
}
