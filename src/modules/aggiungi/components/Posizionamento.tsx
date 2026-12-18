"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { IconButton, cx } from "@/ui/Button";
import { BookCover } from "@/ui/Copertine";
import { IconaAvanti, IconaIndietro } from "@/ui/icone";
import { Asse, BookSpine } from "@/ui/Scaffale";
import { caricaScaffale, movimentoRidotto } from "@/ui/animazioni/caricaScaffale";
import { ElementoScaffale } from "@/ui/Disposizioni";
import { costruisciElementi } from "@/modules/libreria/elementi";
import { useToast } from "@/ui/Toast";
import type { StatoLibro } from "@/ui/Stato";
import type { LibroVisuale } from "@/modules/libro/types";
import type { ScaffaleConLibri } from "@/modules/libreria/types";
import { rimuoviLibro, spostaLibro } from "@/modules/libreria/actions";
import { mettiSulloScaffale } from "../actions";

type Modalita = { tipo: "aggiungi"; bookId: string; stato: StatoLibro } | { tipo: "sposta"; libroUtenteId: string };

const FASCIA = 48;

/**
 * §10.2 «Scegli il suo posto»: il libro «in mano» si trascina tra due dorsi (lo scaffale
 * scorre da solo vicino ai bordi), oppure si tocca un dorso o si usano le frecce.
 * Nessun salvataggio prima di «Metti qui».
 */
export function Posizionamento({
  libro,
  scaffali: tutti,
  iniziale,
  modalita,
}: {
  libro: LibroVisuale;
  scaffali: ScaffaleConLibri[];
  iniziale: string;
  modalita: Modalita;
}) {
  const router = useRouter();
  const toast = useToast();
  const escluso = modalita.tipo === "sposta" ? modalita.libroUtenteId : null;
  const scaffali = tutti.map((s) => ({ ...s, libri: s.libri.filter((l) => l.id !== escluso) }));
  const [scelto, setScelto] = useState(iniziale);
  const indiceScaffale = Math.max(0, scaffali.findIndex((s) => s.id === scelto));
  const scaffale = scaffali[indiceScaffale];
  const prossimo = scaffali[indiceScaffale + 1] ?? null;
  // Si conta per posti: una pila è un posto solo.
  const elementi = costruisciElementi(scaffale.libri);
  const n = elementi.length;
  const [pos, setPos] = useState(n); // in fondo
  const [trascina, setTrascina] = useState<{ x: number; y: number } | null>(null);
  const [mano, setMano] = useState<number | null>(null);
  const [lati, setLati] = useState({ sinistra: false, destra: false });
  const [annuncio, setAnnuncio] = useState("");
  const [pending, start] = useTransition();
  const fila = useRef<HTMLDivElement>(null);
  const contenitore = useRef<HTMLDivElement>(null);
  const varco = useRef<HTMLSpanElement>(null);
  const metti = useRef<HTMLButtonElement>(null);
  const zonaProssimo = useRef<HTMLDivElement>(null);
  const libroInMano = useRef<HTMLDivElement>(null);
  const rilascio = useRef<DOMRect | null>(null);
  const autoscroll = useRef<{ raf: number; v: number }>({ raf: 0, v: 0 });
  // Il libro è nel varco (dopo il rilascio o «Metti qui»): non oscilla più e non segue il varco con la transizione.
  const [posando, setPosando] = useState(false);
  const corsa = useRef<{ fatto: Promise<unknown>; annulla: () => void } | null>(null);

  useEffect(() => {
    metti.current?.focus();
    // Le animazioni servono al rilascio e a «Metti qui»: si scaricano subito, a pagina ferma.
    void caricaScaffale().catch(() => {});
  }, []);

  const cambiaScaffale = useCallback(
    (id: string) => {
      setScelto(id);
      const s = scaffali.find((x) => x.id === id);
      const posti = s ? costruisciElementi(s.libri).length : 0;
      setPos(posti);
      setAnnuncio(`${s?.name}: posizione ${posti + 1} di ${posti + 1}.`);
    },
    [scaffali],
  );

  // Posizione del libro «in mano» sopra il varco e frecce dei lati.
  const misura = useCallback(() => {
    const f = fila.current, v = varco.current, c = contenitore.current;
    if (!f || !v || !c) return;
    const r = v.getBoundingClientRect();
    const rc = c.getBoundingClientRect();
    setMano(r.left + r.width / 2 - rc.left);
    setLati({ sinistra: f.scrollLeft > 2, destra: f.scrollLeft < f.scrollWidth - f.clientWidth - 2 });
  }, []);

  useLayoutEffect(() => {
    misura();
  }, [pos, scelto, misura]);

  // Le frecce fanno scorrere lo scaffale per tenere visibile il punto d'inserimento.
  useEffect(() => {
    if (trascina) return;
    varco.current?.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
  }, [pos, scelto, trascina]);

  function sposta(delta: -1 | 1) {
    const p = Math.max(0, Math.min(n, pos + delta));
    setPos(p);
    setAnnuncio(`Spostato in posizione ${p + 1}.`);
  }

  // ---------- Trascinamento del libro in mano ----------
  function varcoPiuVicino(x: number) {
    const f = fila.current;
    if (!f) return pos;
    const dorsi = [...f.querySelectorAll<HTMLElement>("[data-dorso]")];
    if (dorsi.length === 0) return 0;
    let migliore = dorsi.length;
    let distanza = Infinity;
    for (let i = 0; i <= dorsi.length; i++) {
      const bordo = i < dorsi.length ? dorsi[i].getBoundingClientRect().left : dorsi[dorsi.length - 1].getBoundingClientRect().right;
      const d = Math.abs(bordo - x);
      if (d < distanza) {
        distanza = d;
        migliore = i;
      }
    }
    return migliore;
  }

  function ciclo() {
    const a = autoscroll.current;
    if (a.v && fila.current) {
      fila.current.scrollLeft += a.v;
      misura();
    }
    a.raf = requestAnimationFrame(ciclo);
  }

  function inizia(e: React.PointerEvent) {
    if (e.button !== 0) return;
    // Niente selezione di testo e niente trascinamento nativo della copertina (in Safari si mangia il rilascio).
    e.preventDefault();
    if (pending) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    rimettiInMano();
    setTrascina({ x: e.clientX, y: e.clientY });
    autoscroll.current.raf = requestAnimationFrame(ciclo);
  }

  function muovi(e: React.PointerEvent) {
    if (!trascina) return;
    setTrascina({ x: e.clientX, y: e.clientY });
    // Sopra lo scaffale successivo lo si seleziona.
    const zp = zonaProssimo.current?.getBoundingClientRect();
    if (prossimo && zp && e.clientY > zp.top && e.clientY < zp.bottom) {
      cambiaScaffale(prossimo.id);
      return;
    }
    const f = fila.current;
    if (f) {
      const r = f.getBoundingClientRect();
      const sx = e.clientX - r.left, dx = r.right - e.clientX;
      autoscroll.current.v = sx < FASCIA ? -12 * (1 - Math.max(0, sx) / FASCIA) : dx < FASCIA ? 12 * (1 - Math.max(0, dx) / FASCIA) : 0;
    }
    const p = varcoPiuVicino(e.clientX);
    if (p !== pos) setPos(p);
  }

  function lascia() {
    if (!trascina) return;
    rilascio.current = libroInMano.current?.getBoundingClientRect() ?? null;
    cancelAnimationFrame(autoscroll.current.raf);
    autoscroll.current.v = 0;
    setTrascina(null);
    setAnnuncio(`Posato in posizione ${pos + 1} di ${n + 1} su ${scaffale.name}. Premi «Metti qui» per confermare.`);
  }
  const lasciaRef = useRef(lascia);
  const posaRef = useRef(posa);
  const rimettiRef = useRef(rimettiInMano);
  useLayoutEffect(() => {
    lasciaRef.current = lascia;
    posaRef.current = posa;
    rimettiRef.current = rimettiInMano;
  });

  // Al rilascio il libro scende nel varco dal punto in cui l'hai lasciato, e lì resta finché non lo riprendi.
  useLayoutEffect(() => {
    const da = rilascio.current, el = libroInMano.current;
    rilascio.current = null;
    if (trascina || !da || !el) return;
    // Niente transizione su `left` mentre il libro va nel varco: le misure devono essere quelle finali.
    el.style.transition = "none";
    const a = el.getBoundingClientRect();
    const dx = da.left - a.left, dy = da.top - a.top;
    // Fino all'arrivo di anime.js il libro resta dove l'hai lasciato (nessun salto).
    if (!movimentoRidotto()) el.style.transform = `translate(${dx}px, ${dy}px)`;
    void posaRef.current({ x: dx, y: dy }).then((c) => {
      if (!c) el.style.transform = "";
    });
  }, [trascina]);

  // Se la finestra cambia misura, il punto d'arrivo non vale più: il libro torna in mano sopra il varco.
  useEffect(() => {
    const ridimensiona = () => {
      rimettiRef.current();
      misura();
    };
    window.addEventListener("resize", ridimensiona);
    return () => window.removeEventListener("resize", ridimensiona);
  }, [misura]);

  // Se il varco cambia (frecce, tocco su un dorso, altro scaffale) il libro torna in mano sopra il nuovo punto.
  const ultimo = useRef({ pos, scelto });
  useEffect(() => {
    if (ultimo.current.pos === pos && ultimo.current.scelto === scelto) return;
    ultimo.current = { pos, scelto };
    if (!trascina) rimettiRef.current();
  }, [pos, scelto, trascina]);

  // Rete di sicurezza: se il rilascio non arriva al libro (cattura persa), chiude comunque il trascinamento.
  useEffect(() => {
    if (!trascina) return;
    const fine = () => lasciaRef.current();
    window.addEventListener("pointerup", fine);
    window.addEventListener("pointercancel", fine);
    window.addEventListener("blur", fine);
    return () => {
      window.removeEventListener("pointerup", fine);
      window.removeEventListener("pointercancel", fine);
      window.removeEventListener("blur", fine);
    };
  }, [trascina]);

  // ---------- Conferma ----------
  /**
   * Porta il libro nel varco (anime.js) e restituisce la corsa: `fatto` a fine movimento, `annulla` per
   * rimetterlo in mano. Se è già nel varco restituisce la corsa in atto. null se anime.js non si scarica.
   */
  async function posa(da?: { x: number; y: number }) {
    if (corsa.current) return corsa.current;
    const el = libroInMano.current, v = varco.current;
    if (!el || !v) return null;
    try {
      const m = await caricaScaffale();
      setPosando(true);
      corsa.current = m.posaNelVarco(el, v, { da, ridotto: movimentoRidotto() });
      return corsa.current;
    } catch {
      return null;
    }
  }

  function rimettiInMano() {
    const c = corsa.current;
    if (!c) return;
    corsa.current = null;
    setPosando(false);
    c.annulla();
    if (libroInMano.current) libroInMano.current.style.transition = "";
  }

  function conferma() {
    start(async () => {
      const discesa = posa();
      if (modalita.tipo === "aggiungi") {
        const [r, c] = await Promise.all([
          mettiSulloScaffale({ bookId: modalita.bookId, stato: modalita.stato, scaffaleId: scaffale.id, posizione: pos + 1 }),
          discesa,
        ]);
        if (!r.ok) {
          rimettiInMano();
          toast({ testo: r.errore, tipo: "errore", azione: { etichetta: "Riprova", onClick: conferma } });
          return;
        }
        await c?.fatto;
        try {
          localStorage.setItem("readable.libriAggiunti", String(Number(localStorage.getItem("readable.libriAggiunti") ?? 0) + 1));
          window.dispatchEvent(new Event("readable:libro-aggiunto"));
        } catch {}
        toast({
          testo: `"${libro.title}" è su ${scaffale.name}`,
          azione: {
            etichetta: "Annulla",
            onClick: async () => {
              const esito = await rimuoviLibro(r.id);
              if (!esito.ok) toast({ testo: "Non riusciamo a salvare. Controlla la connessione.", tipo: "errore" });
            },
          },
        });
        router.push(`/libreria?evidenzia=${r.id}`);
      } else {
        const [r, c] = await Promise.all([spostaLibro(modalita.libroUtenteId, scaffale.id, pos + 1), discesa]);
        if (!r.ok) {
          rimettiInMano();
          toast({ testo: "Non siamo riusciti a mettere il libro sullo scaffale. Riprova.", tipo: "errore", azione: { etichetta: "Riprova", onClick: conferma } });
          return;
        }
        await c?.fatto;
        toast({ testo: `"${libro.title}" è su ${scaffale.name}` });
        router.push(`/libreria?evidenzia=${modalita.libroUtenteId}`);
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-carta">
      <header className="flex items-center gap-2 px-3 pb-2 pt-[calc(8px+env(safe-area-inset-top))] lg:px-8 lg:pt-6">
        <IconButton aria-label="Indietro" onClick={() => router.back()}>
          <IconaIndietro />
        </IconButton>
        <h1 className="font-serif text-h2 font-semibold">Scegli il suo posto</h1>
      </header>
      <div className="flex-1 overflow-y-auto px-5 pb-48 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="text-piccolo text-inchiostro-2">Trascina il libro tra due dorsi; vicino al bordo lo scaffale scorre. Puoi anche toccare un punto o usare le frecce.</p>
          <div role="radiogroup" aria-label="Scaffale" className="senza-barra -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-0.5">
            {scaffali.map((s) => {
              const sel = s.id === scaffale.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  onClick={() => cambiaScaffale(s.id)}
                  className={cx(
                    "inline-flex h-11 shrink-0 items-center rounded-full border-[1.5px] px-4 text-piccolo font-semibold",
                    sel ? "border-inchiostro bg-inchiostro text-carta" : "border-linea-forte bg-carta-alta",
                  )}
                >
                  {s.name}
                </button>
              );
            })}
          </div>

          <div ref={contenitore} className="relative mt-40">
            {/* Libro «in mano» */}
            {mano !== null && (
              <div
                ref={libroInMano}
                aria-hidden="true"
                onPointerDown={inizia}
                onPointerMove={muovi}
                onPointerUp={lascia}
                onPointerCancel={lascia}
                onLostPointerCapture={lascia}
                onDragStart={(e) => e.preventDefault()}
                className={cx(
                  "absolute z-20 w-24 cursor-grab touch-none select-none active:cursor-grabbing",
                  !trascina && !posando && "transition-[left] duration-[200ms] ease-[var(--ease-standard)]",
                  pending && "pointer-events-none",
                )}
                style={
                  trascina
                    ? { position: "fixed", left: trascina.x - 48, top: trascina.y - 72 }
                    : { left: mano - 48, bottom: "calc(100% - 24px)" }
                }
              >
                <div
                  className={cx("shadow-3 transition-transform duration-[240ms] ease-[var(--ease-standard)]", !trascina && !posando && "anim-mano")}
                  style={{ transform: posando ? "rotate(0deg)" : "rotate(-6deg)" }}
                >
                  <BookCover libro={libro} larghezza={96} />
                </div>
              </div>
            )}
            <div
              className="relative rounded-t-m"
              style={{
                background: "var(--color-parete)",
                boxShadow: "inset 0 10px 18px -8px rgb(40 25 10 / .28)",
                outline: trascina ? "2px dashed var(--color-ambra)" : undefined,
                outlineOffset: 3,
              }}
            >
              <div ref={fila} onScroll={misura} className="senza-barra overflow-x-auto overscroll-x-contain">
                <div className="flex min-h-[280px] w-max min-w-full items-end px-4 pt-5">
                  {elementi.map((item, i) => (
                    <span key={item.id} className="flex items-end">
                      {i === pos && <Varco rif={varco} libro={posando ? libro : null} />}
                      <ElementoScaffale
                        data-dorso=""
                        item={item}
                        className="mx-[1.5px]"
                        onClick={() => {
                          setPos(i);
                          setAnnuncio(`Spostato in posizione ${i + 1}.`);
                        }}
                      />
                    </span>
                  ))}
                  {pos >= n && <Varco rif={varco} libro={posando ? libro : null} />}
                </div>
              </div>
              {lati.sinistra && (
                <button type="button" aria-label="Scorri a sinistra" onClick={() => fila.current?.scrollBy({ left: -200, behavior: "smooth" })} className="absolute left-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-carta-alta shadow-2">
                  <IconaIndietro size={18} />
                </button>
              )}
              {lati.destra && (
                <button type="button" aria-label="Scorri a destra" onClick={() => fila.current?.scrollBy({ left: 200, behavior: "smooth" })} className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-carta-alta shadow-2">
                  <IconaAvanti size={18} />
                </button>
              )}
            </div>
            <Asse />
          </div>

          {prossimo && (
            <div ref={zonaProssimo} className="mt-10 opacity-55" aria-hidden="true">
              <p className="mb-2 font-serif text-h3 font-semibold">{prossimo.name}</p>
              <div className="flex min-h-[150px] items-end gap-[3px] overflow-hidden rounded-t-m bg-parete px-4 pt-4">
                {costruisciElementi(prossimo.libri)
                  .slice(0, 24)
                  .map((item) => (
                    <ElementoScaffale key={item.id} item={item} scala={0.8} tabIndex={-1} />
                  ))}
              </div>
              <Asse />
            </div>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-carta-alta px-5 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3">
          <p role="status" className="w-full text-piccolo font-semibold tabular lg:w-auto lg:flex-1">
            {scaffale.name} · posizione {pos + 1} di {n + 1}
          </p>
          <IconButton aria-label="Sposta a sinistra" disabled={pos === 0} onClick={() => sposta(-1)} className="border-[1.5px] border-linea-forte">
            <IconaIndietro size={20} />
          </IconButton>
          <IconButton aria-label="Sposta a destra" disabled={pos >= n} onClick={() => sposta(1)} className="border-[1.5px] border-linea-forte">
            <IconaAvanti size={20} />
          </IconButton>
          <button
            ref={metti}
            type="button"
            onClick={conferma}
            disabled={pending}
            aria-busy={pending || undefined}
            className="ml-auto inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-pulsante bg-ambra px-6 font-semibold text-su-ambra hover:bg-ambra-hover disabled:opacity-60 lg:flex-none"
          >
            {pending ? <span className="anim-gira inline-block size-[18px] rounded-full border-[3px] border-current border-r-transparent" aria-hidden="true" /> : null}
            Metti qui
          </button>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {annuncio}
      </p>
    </div>
  );
}

/** Punto d'inserimento: una barretta ambra che pulsa; con il libro posato, il suo dorso vero che scende al suo posto. */
function Varco({ rif, libro }: { rif: React.RefObject<HTMLSpanElement | null>; libro: LibroVisuale | null }) {
  if (libro) {
    return (
      <span ref={rif} aria-hidden="true" className="mx-[1.5px] flex shrink-0 self-end">
        <BookSpine libro={libro} statico className="posa-dorso" />
      </span>
    );
  }
  return <span ref={rif} aria-hidden="true" className="anim-pulsa mx-[15px] h-[200px] w-[3px] shrink-0 self-end rounded-full bg-ambra" />;
}
