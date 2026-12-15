"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  type DropAnimation,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, horizontalListSortingStrategy, SortableContext, useSortable, type SortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { IconButton, classiBottone, cx } from "@/ui/Button";
import { ElementoScaffale } from "@/ui/Disposizioni";
import { IconaAvanti, IconaGiu, IconaIndietro, IconaManiglia, IconaMatita, IconaSu } from "@/ui/icone";
import { BookSpine, ShelfRow } from "@/ui/Scaffale";
import { useToast } from "@/ui/Toast";
import { impila, impostaDisposizione, riordinaPila, sciogliPila, spostaLibro } from "../actions";
import { costruisciElementi, ETICHETTE_DISPOSIZIONE, puoImpilare } from "../elementi";
import { applicaDisposizione, eLibro, haAppoggio, impilabile, impilaLocale, riordinaLocale, sciogliLocale, vicinoImpilabile } from "../operazioni";
import type { LibroInScaffale, ScaffaleConLibri, ShelfItem } from "../types";
import { FoglioDisposizione, FoglioPila, type Scelta } from "./FogliDisposizione";

type Colonne = Record<string, ShelfItem[]>;

const ERRORE = "Non riusciamo a salvare. Controlla la connessione.";

/**
 * Rilascio: il libro va al suo posto e intanto scende dai 22 px di sollevamento e si raddrizza, senza rimbalzo.
 * Prima il sollevamento restava fino alla fine e la curva rimbalzava oltre: il libro arrivava alto e storto e poi
 * scattava al suo posto, come se tornasse indietro per un errore.
 */
const POSA: DropAnimation = {
  duration: 280,
  easing: "cubic-bezier(.2, 0, 0, 1)",
  sideEffects({ active, dragOverlay }) {
    active.node.style.opacity = "0";
    const sollevato = dragOverlay.node.querySelector<HTMLElement>("[data-sollevato]");
    if (sollevato && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sollevato.style.transition = "transform 280ms cubic-bezier(.2, 0, 0, 1), filter 280ms linear";
      sollevato.style.transform = "none";
      sollevato.style.filter = "none";
    }
    return () => {
      active.node.style.opacity = "";
    };
  },
};
const PIENA = "La pila è già alta quanto il ripiano";
const CONTENITORE = "scaffale:";

const collisioni: CollisionDetection = (args) => {
  const dentro = pointerWithin(args);
  return dentro.length ? dentro : closestCenter(args);
};

const daScaffali = (scaffali: ScaffaleConLibri[]): Colonne => Object.fromEntries(scaffali.map((s) => [s.id, costruisciElementi(s.libri)]));

/** Primo libro della pila (quello in cima): serve alle RPC che lavorano su un libro. */
const libroRappresentante = (it: ShelfItem) => (it.type === "pila" ? it.libri[0] : it.libro);
const titoloItem = (it: ShelfItem) => (it.type === "pila" ? `pila di ${it.libri.length} libri` : it.libro.book.title);

/**
 * Modalità «Riordina»: trascinamento dei posti dentro una fila e tra scaffali (@dnd-kit),
 * impilamento sopra un libro sdraiato o una pila, foglio «Come lo metti?» e foglio della pila,
 * alternativa da tastiera e pulsanti (barra in basso), annunci aria-live in italiano.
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
  const [colonne, setColonne] = useState<Colonne>(() => daScaffali(scaffali));
  const [attivo, setAttivo] = useState<string | null>(null);
  const [sopra, setSopra] = useState<string | null>(null);
  const [impilaSu, setImpilaSu] = useState<string | null>(null);
  const [selezionato, setSelezionato] = useState<string | null>(null);
  const [preso, setPreso] = useState(false);
  const [foglio, setFoglio] = useState<{ tipo: "disposizione" | "pila"; id: string; base: Colonne } | null>(null);
  const [posato, setPosato] = useState<string | null>(null);
  const [annuncio, setAnnuncio] = useState("");
  const istantanea = useRef<Colonne | null>(null);
  const avvisoPieno = useRef<string | null>(null);
  const fine = useRef<HTMLButtonElement>(null);
  const nomi = useMemo(() => Object.fromEntries(scaffali.map((s) => [s.id, s.name])), [scaffali]);

  // Riallinea quando il server restituisce dati nuovi (dopo refresh()).
  const firma = scaffali
    .map((s) => `${s.id}:${s.name}:${s.libri.map((l) => `${l.id}/${l.position}/${l.disposizione}/${l.inclinazione}/${l.pila_id}/${l.pila_ordine}`).join(",")}`)
    .join("|");
  const ultimaFirma = useRef(firma);
  useEffect(() => {
    if (ultimaFirma.current === firma || attivo || preso || foglio) return;
    ultimaFirma.current = firma;
    queueMicrotask(() => {
      setOrdine(scaffali.map((s) => s.id));
      setColonne(daScaffali(scaffali));
    });
  }, [firma, scaffali, attivo, preso, foglio]);

  useEffect(() => {
    fine.current?.focus();
  }, []);

  const sensori = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  function trova(id: string): { scaffale: string; indice: number } | null {
    if (id.startsWith(CONTENITORE)) {
      const s = id.slice(CONTENITORE.length);
      return { scaffale: s, indice: colonne[s]?.length ?? 0 };
    }
    for (const [s, items] of Object.entries(colonne)) {
      const i = items.findIndex((x) => x.id === id);
      if (i >= 0) return { scaffale: s, indice: i };
    }
    return null;
  }
  const item = (id: string | null) => (id ? Object.values(colonne).flat().find((x) => x.id === id) ?? null : null);

  function errore(e: { ok: false; errore: string }, prima: Colonne, riprova?: () => void) {
    setColonne(prima);
    toast({ testo: e.errore || ERRORE, tipo: "errore", azione: riprova ? { etichetta: "Riprova", onClick: riprova } : undefined });
  }

  async function salvaPosto(id: string, scaffale: string, indice: number, prima: Colonne) {
    const it = item(id) ?? prima[Object.keys(prima).find((s) => prima[s].some((x) => x.id === id)) ?? ""]?.find((x) => x.id === id);
    if (!it) return;
    const r = await spostaLibro(libroRappresentante(it).id, scaffale, indice + 1, it.type === "pila");
    if (!r.ok) errore(r, prima, () => salvaPosto(id, scaffale, indice, prima));
  }

  // ---------- Trascinamento ----------
  /** Sopra un libro sdraiato o una pila, con il centro del libro preso nella parte centrale: si impila. */
  function bersaglioImpila(e: DragMoveEvent | DragOverEvent): string | null {
    const idPreso = String(e.active.id);
    const preso = item(idPreso);
    if (!eLibro(preso) || !e.over) return null;
    const idSotto = String(e.over.id);
    const sotto = item(idSotto);
    if (!sotto || idSotto === idPreso || !impilabile(sotto)) return null;
    const r = e.active.rect.current.translated;
    if (!r) return null;
    const centro = r.left + r.width / 2;
    const o = e.over.rect;
    if (centro < o.left + o.width * 0.2 || centro > o.right - o.width * 0.2) return null;
    if (!puoImpilare(sotto, preso.libro)) {
      if (avvisoPieno.current !== idSotto) {
        avvisoPieno.current = idSotto;
        toast({ testo: PIENA });
      }
      return null;
    }
    return idSotto;
  }

  function inizio(e: DragStartEvent) {
    istantanea.current = colonne;
    avvisoPieno.current = null;
    setAttivo(String(e.active.id));
    setSelezionato(null);
    setPreso(false);
    navigator.vibrate?.(15);
  }

  function muovi(e: DragMoveEvent) {
    setImpilaSu(bersaglioImpila(e));
  }

  function sopraA(e: DragOverEvent) {
    if (!e.over) return;
    const b = bersaglioImpila(e);
    setImpilaSu(b);
    const da = trova(String(e.active.id));
    const a = trova(String(e.over.id));
    if (!da || !a) return;
    setSopra(a.scaffale);
    if (b || da.scaffale === a.scaffale) return;
    setColonne((c) => {
      const sorgente = [...c[da.scaffale]];
      const [mosso] = sorgente.splice(da.indice, 1);
      const destinazione = [...c[a.scaffale]];
      destinazione.splice(a.indice, 0, mosso);
      return { ...c, [da.scaffale]: sorgente, [a.scaffale]: destinazione };
    });
  }

  function fineTrascina(e: DragEndEvent) {
    const id = String(e.active.id);
    const suPila = impilaSu;
    setAttivo(null);
    setSopra(null);
    setImpilaSu(null);
    const prima = istantanea.current ?? colonne;
    istantanea.current = null;
    if (!e.over) {
      setColonne(prima);
      return;
    }

    if (suPila) {
      const pos = trova(suPila);
      const libro = item(id);
      const sotto = item(suPila);
      if (!pos || !eLibro(libro) || !sotto) return;
      const scaffaleLibro = trova(id)!.scaffale;
      const senza = { ...colonne, [scaffaleLibro]: colonne[scaffaleLibro].filter((x) => x.id !== id) };
      const conLibro = [...senza[pos.scaffale]];
      const dopo = impilaLocale([libro, ...conLibro], id, suPila);
      setColonne({ ...senza, [pos.scaffale]: dopo });
      const n = sotto.type === "pila" ? sotto.libri.length + 1 : 2;
      const titoloSotto = sotto.type === "pila" ? sotto.libri[0].book.title : sotto.libro.book.title;
      setAnnuncio(`Sopra «${titoloSotto}» · pila di ${n}`);
      const nuova = dopo.find((x) => x.type === "pila" && x.libri.some((l) => l.id === id));
      if (nuova) {
        setPosato(nuova.id);
        setTimeout(() => setPosato(null), 400);
      }
      impila(id, libroRappresentante(sotto).id).then((r) => {
        if (!r.ok) errore(r, prima);
      });
      return;
    }

    const da = trova(id);
    const a = trova(String(e.over.id));
    if (!da || !a) return;
    let indice = da.indice;
    if (da.scaffale === a.scaffale && !String(e.over.id).startsWith(CONTENITORE) && da.indice !== a.indice) {
      setColonne({ ...colonne, [da.scaffale]: arrayMove(colonne[da.scaffale], da.indice, a.indice) });
      indice = a.indice;
    }
    const origine = Object.entries(prima).find(([, l]) => l.some((x) => x.id === id));
    const indiceOrigine = origine?.[1].findIndex((x) => x.id === id);
    if (origine?.[0] === da.scaffale && indiceOrigine === indice) return;
    salvaPosto(id, da.scaffale, indice, prima);
  }

  // Mentre si impila, gli altri posti non si spostano.
  const strategia: SortingStrategy = (args) => (impilaSu ? null : horizontalListSortingStrategy(args));

  // ---------- Alternativa senza trascinamento ----------
  function sposta(id: string, delta: -1 | 1, salvaSubito: boolean) {
    const pos = trova(id);
    if (!pos) return;
    const fila = colonne[pos.scaffale];
    const n = pos.indice + delta;
    if (n < 0 || n >= fila.length) return;
    const prima = colonne;
    setColonne({ ...colonne, [pos.scaffale]: arrayMove(fila, pos.indice, n) });
    setAnnuncio(`Spostato in posizione ${n + 1}.`);
    if (salvaSubito) salvaPosto(id, pos.scaffale, n, prima);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-riordina="${id}"]`)?.scrollIntoView({ inline: "nearest", block: "nearest" }));
  }

  function apriFoglio(it: ShelfItem) {
    istantanea.current = colonne;
    setFoglio({ tipo: it.type === "pila" ? "pila" : "disposizione", id: it.id, base: colonne });
  }

  function tastoPosto(e: KeyboardEvent, it: ShelfItem) {
    const pos = trova(it.id);
    if (!pos) return;
    const n = colonne[pos.scaffale].length;
    const titolo = titoloItem(it);
    if (e.key === "Enter") {
      e.preventDefault();
      if (selezionato === it.id) apriFoglio(it);
      else setSelezionato(it.id);
    } else if (e.key === " ") {
      e.preventDefault();
      setSelezionato(it.id);
      if (!preso) {
        istantanea.current = colonne;
        setPreso(true);
        setAnnuncio(`Hai preso ${titolo}. Posizione ${pos.indice + 1} di ${n} su ${nomi[pos.scaffale]}.`);
      } else {
        setPreso(false);
        setAnnuncio(`${titolo} lasciato in posizione ${pos.indice + 1} su ${nomi[pos.scaffale]}.`);
        const prima = istantanea.current ?? colonne;
        istantanea.current = null;
        salvaPosto(it.id, pos.scaffale, pos.indice, prima);
      }
    } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && preso && selezionato === it.id) {
      e.preventDefault();
      sposta(it.id, e.key === "ArrowLeft" ? -1 : 1, false);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const altro = colonne[pos.scaffale][pos.indice + (e.key === "ArrowLeft" ? -1 : 1)];
      if (altro) document.querySelector<HTMLElement>(`[data-riordina="${altro.id}"]`)?.focus();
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

  // ---------- Foglio «Come lo metti?» ----------
  function contestoFoglio() {
    if (!foglio || foglio.tipo !== "disposizione") return null;
    const base = foglio.base;
    const sid = Object.keys(base).find((s) => base[s].some((x) => x.id === foglio.id));
    if (!sid) return null;
    const items = base[sid];
    const i = items.findIndex((x) => x.id === foglio.id);
    const it = items[i];
    if (!eLibro(it)) return null;
    return { sid, items, i, it };
  }
  const ctx = contestoFoglio();

  function anteprima(s: Scelta) {
    if (!ctx) return;
    let nuovi: ShelfItem[];
    if (s.disposizione === "pila") {
      const j = vicinoImpilabile(ctx.items, ctx.i);
      nuovi = j === null ? ctx.items : impilaLocale(ctx.items, ctx.it.id, ctx.items[j].id);
    } else nuovi = applicaDisposizione(ctx.items, ctx.it.id, s.disposizione, s.inclinazione);
    setColonne({ ...(foglio?.base ?? colonne), [ctx.sid]: nuovi });
  }

  async function salvaScelta(s: Scelta) {
    if (!ctx) return false;
    const prima = istantanea.current ?? colonne;
    const titolo = ctx.it.libro.book.title;
    let r;
    if (s.disposizione === "pila") {
      const j = vicinoImpilabile(ctx.items, ctx.i);
      if (j === null) return false;
      r = await impila(ctx.it.id, libroRappresentante(ctx.items[j]).id);
    } else {
      r = await impostaDisposizione(ctx.it.id, s.disposizione, s.inclinazione);
    }
    istantanea.current = null;
    setFoglio(null);
    if (!r.ok) {
      errore(r, prima);
      return false;
    }
    setAnnuncio(`${titolo}: ${ETICHETTE_DISPOSIZIONE[s.disposizione].toLowerCase()}.`);
    return true;
  }

  function annullaFoglio() {
    if (istantanea.current) setColonne(istantanea.current);
    istantanea.current = null;
    setFoglio(null);
  }

  const pilaAperta = foglio?.tipo === "pila" ? item(foglio.id) : null;
  const scaffaleDi = (id: string) => trova(id)?.scaffale ?? "";

  const scelto = item(selezionato);
  const posScelto = selezionato ? trova(selezionato) : null;
  const inMano = item(attivo);

  return (
    <div className="pb-40">
      <header className="sticky top-0 z-20 -mx-4 flex items-center gap-3 border-b border-linea bg-carta/95 px-4 py-3 backdrop-blur md:mx-0 md:px-0">
        <h1 className="flex-1 font-serif text-h1 font-semibold">Riordina</h1>
        <button ref={fine} type="button" onClick={onFine} className={classiBottone("primario", true)}>
          Fine
        </button>
      </header>
      <p className="mt-4 rounded-m bg-ambra-tenue px-4 py-3 text-piccolo text-inchiostro">
        Tieni premuto un dorso e trascinalo. Per spostare uno scaffale usa le frecce accanto al nome.
      </p>

      <DndContext
        sensors={sensori}
        collisionDetection={collisioni}
        onDragStart={inizio}
        onDragMove={muovi}
        onDragOver={sopraA}
        onDragEnd={fineTrascina}
        onDragCancel={() => {
          if (istantanea.current) setColonne(istantanea.current);
          setAttivo(null);
          setSopra(null);
          setImpilaSu(null);
        }}
      >
        <div className="mt-6 flex flex-col gap-9">
          {ordine.map((sid, i) => {
            const s = scaffali.find((x) => x.id === sid);
            if (!s) return null;
            const items = colonne[sid] ?? [];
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
                <FilaOrdinabile id={sid} nome={s.name} evidenziata={!!attivo && !impilaSu && sopra === sid}>
                  <SortableContext items={items.map((x) => x.id)} strategy={strategia}>
                    {items.map((it) => (
                      <PostoOrdinabile
                        key={it.id}
                        item={it}
                        selezionato={selezionato === it.id}
                        preso={preso && selezionato === it.id}
                        zonaImpila={impilaSu === it.id}
                        posato={posato === it.id}
                        onSeleziona={() => {
                          setSelezionato(it.id);
                          apriFoglio(it);
                        }}
                        onTasto={(e) => tastoPosto(e, it)}
                      />
                    ))}
                  </SortableContext>
                  {items.length === 0 && <p className="mb-8 self-center text-piccolo text-inchiostro-2">Trascina qui un libro</p>}
                </FilaOrdinabile>
              </section>
            );
          })}
        </div>
        <DragOverlay dropAnimation={POSA}>
          {inMano ? (
            <div data-sollevato style={{ transform: "translateY(-22px) rotate(-7deg)" }} className="drop-shadow-[0_24px_24px_rgb(50_30_10/.3)]">
              {inMano.type === "book" ? (
                <div className="giro-libro" style={{ transform: impilaSu ? "rotate(90deg)" : "rotate(0deg)", transformOrigin: "center bottom" }}>
                  <BookSpine libro={inMano.libro.book} statico inLettura={inMano.libro.status === "reading"} />
                </div>
              ) : (
                <ElementoScaffale item={inMano} tabIndex={-1} aria-hidden="true" />
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <span id="istruzioni-riordina" className="sr-only">
        Invio seleziona; di nuovo Invio apre «Come lo metti?». Spazio prende o lascia, frecce spostano, Esc annulla.
      </span>
      <p aria-live="assertive" className="sr-only">
        {annuncio}
      </p>

      {scelto && posScelto && !foglio && (
        <div className="anim-toast fixed inset-x-3 bottom-[calc(16px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-xl rounded-lg bg-inchiostro p-4 text-carta shadow-3 md:left-[calc(280px+24px)]">
          <p className="truncate font-serif text-[17px] font-semibold">{scelto.type === "pila" ? `Pila di ${scelto.libri.length} libri` : scelto.libro.book.title}</p>
          <p className="text-didascalia text-carta/75 tabular" role="status">
            {annuncio.startsWith("Sopra «") ? annuncio : `${nomi[posScelto.scaffale]} · posizione ${posScelto.indice + 1} di ${colonne[posScelto.scaffale].length}`}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={posScelto.indice === 0}
              onClick={() => sposta(scelto.id, -1, true)}
              className="inline-flex h-11 items-center gap-1 rounded-pulsante bg-carta/10 px-3 text-piccolo font-semibold disabled:opacity-40"
            >
              <IconaIndietro size={18} /> Sposta a sinistra
            </button>
            <button
              type="button"
              disabled={posScelto.indice === colonne[posScelto.scaffale].length - 1}
              onClick={() => sposta(scelto.id, 1, true)}
              className="inline-flex h-11 items-center gap-1 rounded-pulsante bg-carta/10 px-3 text-piccolo font-semibold disabled:opacity-40"
            >
              Sposta a destra <IconaAvanti size={18} />
            </button>
            <button type="button" onClick={() => apriFoglio(scelto)} className="inline-flex h-11 items-center rounded-pulsante bg-carta/10 px-3 text-piccolo font-semibold">
              {scelto.type === "pila" ? "Ordine della pila" : "Come lo metti?"}
            </button>
            {scelto.type === "book" && (
              <button type="button" onClick={() => onAltroScaffale(scelto.libro)} className="inline-flex h-11 items-center rounded-pulsante bg-carta/10 px-3 text-piccolo font-semibold">
                Sposta su un altro scaffale
              </button>
            )}
          </div>
        </div>
      )}

      {ctx && (
        <FoglioDisposizione
          key={ctx.it.id}
          libro={ctx.it.libro}
          scaffale={nomi[ctx.sid]}
          iniziale={{ disposizione: ctx.it.disposizione, inclinazione: ctx.it.inclinazione }}
          appoggio={{ sinistra: haAppoggio(ctx.items, ctx.i, -1), destra: haAppoggio(ctx.items, ctx.i, 1) }}
          impilabile={vicinoImpilabile(ctx.items, ctx.i) !== null}
          onAnteprima={anteprima}
          onFatto={salvaScelta}
          onAnnulla={annullaFoglio}
        />
      )}
      {pilaAperta && pilaAperta.type === "pila" && (
        <FoglioPila
          key={pilaAperta.id}
          libri={pilaAperta.libri}
          onChiudi={annullaFoglio}
          onRiordina={async (nuovo) => {
            const sid = scaffaleDi(pilaAperta.id);
            const prima = istantanea.current ?? colonne;
            setColonne({ ...colonne, [sid]: riordinaLocale(colonne[sid], pilaAperta.id, nuovo) });
            istantanea.current = null;
            setFoglio(null);
            const r = await riordinaPila(pilaAperta.pilaId, nuovo);
            if (!r.ok) errore(r, prima);
            else setAnnuncio(`Pila riordinata: in cima «${pilaAperta.libri.find((l) => l.id === nuovo[0])?.book.title}».`);
            return r.ok;
          }}
          onSciogli={async () => {
            const sid = scaffaleDi(pilaAperta.id);
            const prima = istantanea.current ?? colonne;
            setColonne({ ...colonne, [sid]: sciogliLocale(colonne[sid], pilaAperta.id) });
            istantanea.current = null;
            setFoglio(null);
            setSelezionato(null);
            const r = await sciogliPila(pilaAperta.pilaId);
            if (!r.ok) errore(r, prima);
            else setAnnuncio(`Pila sciolta: ${pilaAperta.libri.length} libri sdraiati.`);
            return r.ok;
          }}
        />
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

function PostoOrdinabile({
  item,
  selezionato,
  preso,
  zonaImpila,
  posato,
  onSeleziona,
  onTasto,
}: {
  item: ShelfItem;
  selezionato: boolean;
  preso: boolean;
  zonaImpila: boolean;
  posato: boolean;
  onSeleziona: () => void;
  onTasto: (e: KeyboardEvent) => void;
}) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <div
      ref={setNodeRef}
      className={cx("relative flex items-end", posato && "posa-pila")}
      style={{ transform: CSS.Translate.toString(transform), transition: transition ?? "transform 200ms var(--ease-standard)" }}
    >
      {isDragging && <span aria-hidden="true" className="anim-pulsa absolute inset-y-2 left-1/2 z-10 w-[3px] -translate-x-1/2 rounded-full bg-ambra" />}
      {zonaImpila && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-1.5 -top-9 bottom-0 z-10 flex items-start justify-center rounded-m border-2 border-dashed border-ambra bg-ambra-tenue/45"
        >
          <span className="mt-1 whitespace-nowrap rounded-full bg-ambra px-2 py-0.5 text-[11px] font-semibold text-su-ambra">Rilascia per impilare</span>
        </span>
      )}
      <ElementoScaffale
        item={item}
        data-riordina={item.id}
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
