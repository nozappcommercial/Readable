"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, ViewTransition, type KeyboardEvent } from "react";
import { Button, LinkButton, cx } from "@/ui/Button";
import { Chip } from "@/ui/Chip";
import { BookCover } from "@/ui/Copertine";
import { IconaCodiceBarre, IconaPiu, IconaTastiera } from "@/ui/icone";
import { DorsoMancante, ShelfRow, Vano } from "@/ui/Scaffale";
import { ElementoScaffale } from "@/ui/Disposizioni";
import { createPortal } from "react-dom";
import { costruisciElementi, postoInPila } from "../elementi";
import { useToast } from "@/ui/Toast";
import { precaricaLibro, precaricaScena, quandoLibero } from "@/modules/libro3d/precarica";
import { AvanzamentoLuna, percentuale } from "@/ui/luna/AvanzamentoLuna";
import { DodiciLune } from "@/ui/luna/DodiciLune";
import { Card, EmptyState } from "@/ui/Varie";
import type { StatoLibro } from "@/ui/Stato";
import { completaAltezze, spostaScaffale } from "../actions";
import type { DatiLibreria, InLettura, LibroInScaffale, ScaffaleConLibri } from "../types";
import { FoglioNomeScaffale, FoglioSpostaScaffale } from "./FogliScaffale";
import { Riordina } from "./Riordina";
import { SelettoreScaffale } from "./SelettoreScaffale";
import { Presenza } from "@/ui/presenza";
import { annullaArrivo, caricaScaffale, movimentoRidotto, preparaArrivo } from "@/ui/animazioni/caricaScaffale";

type Filtro = "tutti" | Extract<StatoLibro, "reading" | "to_read" | "read">;

const FILTRI: { valore: Filtro; etichetta: string }[] = [
  { valore: "tutti", etichetta: "Tutti" },
  { valore: "reading", etichetta: "Sto leggendo" },
  { valore: "to_read", etichetta: "Da leggere" },
  { valore: "read", etichetta: "Letti" },
];

const plurLibri = (n: number) => (n === 1 ? "1 libro" : `${n} libri`);

export function LibraryView({ dati }: { dati: DatiLibreria }) {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const scaffaleParam = params.get("scaffale");
  const evidenzia = params.get("evidenzia");

  // A pagina ferma: motore 3D e libri in lettura (i più probabili da aprire), così il dettaglio parte già pronto.
  useEffect(
    () =>
      quandoLibero(() => {
        void precaricaScena();
        dati.inLettura.slice(0, 3).forEach((l) => precaricaLibro(l.libro));
      }),
    [dati.inLettura],
  );

  // Libri salvati senza altezza: a pagina ferma la cerchiamo, pochi per volta (al massimo 5 giri per visita).
  useEffect(() => {
    let vivo = true;
    const ferma = quandoLibero(async () => {
      for (let giro = 0; giro < 5 && vivo; giro++) {
        const esito = await completaAltezze().catch(() => null);
        if (!esito?.altri) break;
      }
    });
    return () => {
      vivo = false;
      ferma?.();
    };
  }, []);

  const [filtro, setFiltro] = useState<Filtro>("tutti");
  const [riordina, setRiordina] = useState(false);
  const [nuovoScaffale, setNuovoScaffale] = useState(false);
  const [rinomina, setRinomina] = useState<{ id: string; nome: string } | null>(null);
  const [spostaSu, setSpostaSu] = useState<LibroInScaffale | null>(null);
  const [scorriA, setScorriA] = useState<string | null>(null);

  const tutti = useMemo(() => dati.scaffali.flatMap((s) => s.libri), [dati.scaffali]);
  const conta = useMemo(
    () => ({
      tutti: tutti.length,
      reading: tutti.filter((l) => l.status === "reading").length,
      to_read: tutti.filter((l) => l.status === "to_read").length,
      read: tutti.filter((l) => l.status === "read").length,
    }),
    [tutti],
  );

  const visibili = useMemo(() => {
    return dati.scaffali
      .filter((s) => !scaffaleParam || s.id === scaffaleParam)
      .map((s) => ({ ...s, libri: filtro === "tutti" ? s.libri : s.libri.filter((l) => l.status === filtro) }))
      .filter((s) => filtro === "tutti" || s.libri.length > 0);
  }, [dati.scaffali, filtro, scaffaleParam]);

  // Su mobile la navigazione in basso si nasconde in modalità riordina.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-riordina", riordina);
    return () => document.documentElement.removeAttribute("data-riordina");
  }, [riordina]);

  const cambiaScaffale = useCallback(
    (id: string | null) => {
      const p = new URLSearchParams(params);
      if (id) p.set("scaffale", id);
      else p.delete("scaffale");
      p.delete("evidenzia");
      router.replace(`/libreria${p.size ? `?${p}` : ""}`, { scroll: false });
    },
    [params, router],
  );

  // Dopo «Metti qui» il libro nuovo arriva sullo scaffale (anime.js): prima del primo frame il suo posto è chiuso,
  // poi si apre e il libro scende. Con «riduci movimento» resta solo il contorno ambra che svanisce.
  useLayoutEffect(() => {
    if (!evidenzia || movimentoRidotto()) return;
    const el = document.querySelector<HTMLElement>(".posa-libro");
    if (!el) return;
    preparaArrivo(el);
    let vivo = true;
    caricaScaffale()
      .then((a) => {
        if (vivo) void a.arrivaSulloScaffale(el);
      })
      .catch(() => annullaArrivo(el));
    return () => {
      vivo = false;
    };
  }, [evidenzia]);

  // Lo scaffale scorre fino al libro nuovo.
  useEffect(() => {
    if (!evidenzia) return;
    const t = setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-libro="${evidenzia}"]`);
      el?.scrollIntoView({ block: "center", inline: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      const url = new URL(location.href);
      url.searchParams.delete("evidenzia");
      history.replaceState(history.state, "", url);
    }, 60);
    return () => clearTimeout(t);
  }, [evidenzia]);

  useEffect(() => {
    if (!scorriA) return;
    document.getElementById(`scaffale-${scorriA}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [scorriA, dati.scaffali]);

  const sottotitolo = dati.totale === 0 ? "Ancora nessun libro" : `${plurLibri(dati.totale)} · ${dati.scaffali.length === 1 ? "1 scaffale" : `${dati.scaffali.length} scaffali`}`;

  if (riordina) {
    return (
      <Riordina
        scaffali={dati.scaffali}
        onFine={() => setRiordina(false)}
        onRinomina={(s) => setRinomina({ id: s.id, nome: s.name })}
        onSpostaScaffale={async (id, dir) => {
          const esito = await spostaScaffale(id, dir);
          if (!esito.ok) toast({ testo: "Non riusciamo a salvare. Controlla la connessione.", tipo: "errore" });
        }}
        onAltroScaffale={(l) => setSpostaSu(l)}
        fogli={
          <>
            {rinomina && <FoglioNomeScaffale key={rinomina.id} aperto onChiudi={() => setRinomina(null)} rinomina={rinomina} />}
            {spostaSu && (
              <FoglioSpostaScaffale
                aperto
                onChiudi={() => setSpostaSu(null)}
                libroUtenteId={spostaSu.id}
                attuale={spostaSu.shelf_id}
                scaffali={dati.scaffali.map((s) => ({ id: s.id, name: s.name, conta: s.libri.length }))}
              />
            )}
          </>
        }
      />
    );
  }

  const vuota = dati.totale === 0;
  const primoInLettura = dati.inLettura[0];

  return (
    <div className="lg:flex lg:gap-10">
      <div className="anim-entra min-w-0 flex-1">
        {/* Da 1024 px il conteggio sta sulla riga del titolo, all'altezza dei pulsanti: una riga in meno. */}
        <header className="flex items-start gap-3 lg:items-center">
          <div className="min-w-0 flex-1 lg:flex lg:items-baseline lg:gap-3">
            <h1 className="spazio-angolo font-serif text-h1 font-semibold">La tua libreria</h1>
            <p className="mt-1 text-piccolo text-inchiostro-2 tabular lg:mt-0">{sottotitolo}</p>
          </div>
          {!vuota && (
            <div className="hidden items-center gap-2 lg:flex">
              <Button variante="secondario" piccolo icona={<IconaPiu size={18} />} onClick={() => setNuovoScaffale(true)}>
                Nuovo scaffale
              </Button>
              <Button variante="secondario" piccolo onClick={() => setRiordina(true)}>
                Riordina
              </Button>
            </div>
          )}
        </header>

        {vuota ? (
          <LibreriaVuota />
        ) : (
          <>
            {/* relative z-20: ogni blocco di anim-entra è un livello a sé, quindi la lista degli scaffali
                deve stare in un blocco sopra la scheda «Sto leggendo» e gli scaffali che vengono dopo. */}
            <div className="relative z-20 mt-5 lg:mt-4 lg:flex lg:items-center lg:gap-4">
              <div role="group" aria-label="Filtra per stato" className="senza-barra -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 md:-mx-12 md:px-12 lg:mx-0 lg:px-0">
                {FILTRI.map((f) => (
                  <Chip key={f.valore} selezionato={filtro === f.valore} conta={conta[f.valore]} onClick={() => setFiltro(f.valore)}>
                    {f.etichetta}
                  </Chip>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 lg:ml-auto lg:mt-0">
                <SelettoreScaffale scaffali={dati.scaffali} valore={scaffaleParam} onCambia={cambiaScaffale} />
                <Button variante="testo" piccolo className="ml-auto lg:hidden" onClick={() => setRiordina(true)}>
                  Riordina
                </Button>
              </div>
            </div>

            {primoInLettura && (
              <div className="mt-5 lg:hidden">
                <CardInLettura libro={primoInLettura} />
              </div>
            )}

            <div key={`${filtro}-${scaffaleParam}`} className="anim-dissolvi mt-8 flex flex-col gap-10 lg:mt-6">
              {visibili.length === 0 ? (
                <FiltroVuoto filtro={filtro} conta={conta} onMostra={() => setFiltro("to_read")} />
              ) : (
                visibili.map((s) => (
                  <Scaffale
                    key={s.id}
                    scaffale={s}
                    filtrato={filtro !== "tutti"}
                    evidenzia={evidenzia}
                    onLungaPressione={() => setRiordina(true)}
                    onTutti={() => cambiaScaffale(s.id)}
                  />
                ))
              )}
            </div>

            <div className="mt-8 flex justify-center lg:hidden">
              <Button variante="secondario" icona={<IconaPiu size={18} />} onClick={() => setNuovoScaffale(true)}>
                Nuovo scaffale
              </Button>
            </div>
          </>
        )}
      </div>

      {!vuota && (
        <aside className="hidden w-[clamp(280px,24vw,340px)] shrink-0 flex-col gap-4 lg:flex" aria-label="Lettura in corso e obiettivo">
          {dati.inLettura.length > 0 && (
            <section>
              <h2 className="mb-3 text-piccolo font-semibold text-inchiostro-2">Sto leggendo</h2>
              <div className="flex flex-col gap-3">
                {dati.inLettura.map((l) => (
                  <CardInLettura key={l.id} libro={l} />
                ))}
              </div>
            </section>
          )}
          {dati.obiettivo.obiettivo && (
            <Card>
              <DodiciLune
                titolo={<p className="occhiello text-ambra">Obiettivo {dati.obiettivo.anno}</p>}
                mesi={dati.obiettivo.mesi}
                obiettivo={dati.obiettivo.obiettivo}
                anno={dati.obiettivo.anno}
              />
              <Link href="/statistiche" className="mt-4 inline-flex min-h-11 items-center font-semibold text-ambra hover:underline">
                Vedi le statistiche
              </Link>
            </Card>
          )}
        </aside>
      )}

      <FoglioNomeScaffale
        aperto={nuovoScaffale}
        onChiudi={() => setNuovoScaffale(false)}
        onCreato={(id) => {
          setScorriA(id);
          if (scaffaleParam) cambiaScaffale(null);
        }}
      />
    </div>
  );
}

function CardInLettura({ libro }: { libro: InLettura }) {
  return (
    <Link
      href={`/libro/${libro.id}`}
      onPointerEnter={() => precaricaLibro(libro.libro)}
      onFocus={() => precaricaLibro(libro.libro)}
      className="scheda flex items-center gap-4 rounded-lg border border-linea bg-carta-alta p-4 shadow-1 transition-shadow hover:shadow-2">
      <BookCover libro={libro.libro} larghezza={56} className="w-14 shrink-0 self-start" />
      <div className="min-w-0 flex-1">
        <p className="occhiello text-leggendo">Sto leggendo</p>
        <p className="mt-1 truncate font-serif text-[17px] font-semibold leading-snug">{libro.titolo}</p>
        <p className="truncate text-piccolo text-inchiostro-2">{libro.autori.join(", ")}</p>
        {libro.pagine ? (
          <p className="mt-1.5 text-didascalia text-inchiostro-3 tabular">
            pag. {libro.pagina} di {libro.pagine} · {percentuale(libro.pagina, libro.pagine)}%
          </p>
        ) : null}
      </div>
      {libro.pagine ? <AvanzamentoLuna pagina={libro.pagina} pagine={libro.pagine} /> : null}
    </Link>
  );
}

/** Uno scaffale: intestazione (nome, «{n} libri ›») e fila di dorsi scorrevole. */
function Scaffale({
  scaffale,
  filtrato,
  evidenzia,
  onLungaPressione,
  onTutti,
}: {
  scaffale: ScaffaleConLibri;
  filtrato: boolean;
  evidenzia: string | null;
  onLungaPressione: () => void;
  onTutti: () => void;
}) {
  const elementi = useMemo(() => costruisciElementi(scaffale.libri), [scaffale.libri]);
  function intento(e: React.SyntheticEvent) {
    const id = (e.target as HTMLElement).closest("[data-libro]")?.getAttribute("data-libro");
    const libro = id ? scaffale.libri.find((l) => l.id === id) : undefined;
    if (libro) precaricaLibro(libro.book);
  }
  const [attivo, setAttivo] = useState(0);
  const [menuPila, setMenuPila] = useState<string | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const lunga = useRef<{ t: ReturnType<typeof setTimeout>; scattata: boolean } | null>(null);
  const router = useRouter();

  function tasto(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    if (!(e.target instanceof HTMLButtonElement) || !e.target.dataset.posto) return;
    e.preventDefault();
    const n = Math.max(0, Math.min(elementi.length - 1, attivo + (e.key === "ArrowRight" ? 1 : -1)));
    setAttivo(n);
    const el = refs.current[n];
    el?.focus();
    el?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }

  const pressione = {
    onPointerDown: () => {
      const t = setTimeout(() => {
        if (lunga.current) lunga.current.scattata = true;
        navigator.vibrate?.(20);
        onLungaPressione();
      }, 500);
      lunga.current = { t, scattata: false };
    },
    onPointerUp: () => lunga.current && clearTimeout(lunga.current.t),
    onPointerLeave: () => lunga.current && clearTimeout(lunga.current.t),
    onPointerCancel: () => lunga.current && clearTimeout(lunga.current.t),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };

  return (
    <section
      id={`scaffale-${scaffale.id}`}
      aria-label={`Scaffale ${scaffale.name}`}
      className="scroll-mt-6"
      // Intenzione di aprire un libro (mouse sopra, focus, tocco): precarica copertina e colore del suo modello 3D.
      onPointerOverCapture={intento}
      onFocusCapture={intento}
    >
      <div className="mb-3 flex items-baseline gap-3">
        <h3 className="min-w-0 flex-1 truncate font-serif text-h3 font-semibold">{scaffale.name}</h3>
        <button type="button" onClick={onTutti} className="inline-flex min-h-11 items-center text-piccolo font-semibold text-inchiostro-2 hover:text-ambra tabular">
          {plurLibri(scaffale.libri.length)} ›
        </button>
      </div>
      {elementi.length === 0 ? (
        <Vano>
          <DorsoMancante>
            <IconaPiu size={18} />
          </DorsoMancante>
          <p className="mb-6 ml-3 self-center text-piccolo text-inchiostro-2">{filtrato ? "Nessun libro qui" : "Scaffale vuoto"}</p>
        </Vano>
      ) : (
        <ShelfRow nome={scaffale.name} onTasto={tasto}>
          {elementi.map((item, i) => {
            const comune = {
              ref: (el: HTMLButtonElement | null) => {
                refs.current[i] = el;
              },
              "data-posto": item.id,
              tabIndex: i === attivo ? 0 : -1,
              onFocus: () => setAttivo(i),
              ...pressione,
            };
            if (item.type === "pila") {
              return (
                <div key={item.id} className="relative">
                  <ElementoScaffale
                    item={item}
                    {...comune}
                    aria-haspopup="menu"
                    aria-expanded={menuPila === item.id}
                    className={cx("hover:-translate-y-1", item.libri.some((l) => l.id === evidenzia) && "posa-libro")}
                    onClick={() => {
                      if (lunga.current?.scattata) return;
                      setMenuPila(menuPila === item.id ? null : item.id);
                    }}
                  />
                  <Presenza aperto={menuPila === item.id}>{(uscita) => <MenuPila libri={item.libri} uscita={uscita} onChiudi={() => setMenuPila(null)} />}</Presenza>
                </div>
              );
            }
            const l = item.libro;
            return (
              <ViewTransition key={item.id} name={`libro-${l.id}`}>
                <ElementoScaffale
                  item={item}
                  {...comune}
                  data-libro={l.id}
                  className={cx("hover:-translate-y-1.5", evidenzia === l.id && "posa-libro")}
                  onClick={() => {
                    if (lunga.current?.scattata) return;
                    router.push(`/libro/${l.id}`);
                  }}
                />
              </ViewTransition>
            );
          })}
        </ShelfRow>
      )}
    </section>
  );
}

/** Fuori da «Riordina», toccare una pila apre un piccolo menu con i suoi libri. */
function MenuPila({ libri, onChiudi, uscita }: { libri: LibroInScaffale[]; onChiudi: () => void; uscita: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const fuori = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onChiudi();
    const tasto = (e: globalThis.KeyboardEvent) => {
      const voci = [...(ref.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
      const i = voci.indexOf(document.activeElement as HTMLElement);
      if (e.key === "Escape") onChiudi();
      else if (e.key === "ArrowDown") voci[(i + 1) % voci.length]?.focus();
      else if (e.key === "ArrowUp") voci[(i - 1 + voci.length) % voci.length]?.focus();
    };
    document.addEventListener("pointerdown", fuori);
    document.addEventListener("keydown", tasto);
    return () => {
      document.removeEventListener("pointerdown", fuori);
      document.removeEventListener("keydown", tasto);
    };
  }, [onChiudi]);
  return createPortal(
    <div ref={ref} role="menu" aria-label={`Pila di ${libri.length} libri`} data-uscita={uscita || undefined} className="anim-dialogo fixed inset-x-4 bottom-[calc(94px+env(safe-area-inset-bottom))] z-50 mx-auto max-w-sm rounded-lg border border-linea bg-carta-alta p-1.5 shadow-3">
      <p className="px-3 pb-1 pt-2 text-didascalia font-semibold text-inchiostro-2">Pila di {libri.length} libri</p>
      {libri.map((l, i) => (
        <Link key={l.id} role="menuitem" href={`/libro/${l.id}`} className="flex min-h-12 items-center gap-3 rounded-m px-3 hover:bg-carta-bassa focus:bg-carta-bassa">
          <BookCover libro={l.book} larghezza={28} className="w-7 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-piccolo font-semibold">{l.book.title}</span>
            <span className="block text-didascalia text-inchiostro-3">{postoInPila(i, libri.length)}</span>
          </span>
        </Link>
      ))}
    </div>,
    document.body,
  );
}

function LibreriaVuota() {
  return (
    <div className="mt-8">
      <Vano altezza={180}>
        <DorsoMancante altezza={150} larghezza={38}>
          <IconaPiu size={20} />
        </DorsoMancante>
      </Vano>
      <EmptyState
        titolo="Il primo scaffale ti aspetta"
        testo="Aggiungi un libro che hai sul comodino: basta l'ISBN o il codice a barre."
        azioni={
          <>
            <LinkButton href="/aggiungi?modo=scansione" icona={<IconaCodiceBarre size={20} />}>
              Scansiona un codice a barre
            </LinkButton>
            <LinkButton href="/aggiungi?modo=isbn" variante="secondario" icona={<IconaTastiera size={20} />}>
              Inserisci l&apos;ISBN
            </LinkButton>
          </>
        }
      />
    </div>
  );
}

function FiltroVuoto({ filtro, conta, onMostra }: { filtro: Filtro; conta: Record<Filtro, number>; onMostra: () => void }) {
  if (filtro === "reading") {
    return (
      <EmptyState
        titolo="Nessun libro in lettura"
        testo={conta.to_read ? `Ne hai ${conta.to_read} che aspettano. Aprine uno e segna "Sto leggendo".` : `Aprine uno e segna "Sto leggendo".`}
        azioni={conta.to_read ? <Button onClick={onMostra}>Mostra i {conta.to_read} da leggere</Button> : undefined}
      />
    );
  }
  if (filtro === "to_read") return <EmptyState titolo="Nessun libro da leggere" testo={`Quando aggiungi un libro, scegli "Da leggere".`} />;
  if (filtro === "read") return <EmptyState titolo="Ancora nessun libro finito" testo={`Quando finisci un libro, segnalo come "Letto": finirà qui e nelle statistiche.`} />;
  return <EmptyState titolo="Nessun libro qui" />;
}

