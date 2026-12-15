"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition, ViewTransition } from "react";
import { Button, IconButton, IconLink, cx } from "@/ui/Button";
import { TextArea } from "@/ui/Campi";
import { IconaAltro, IconaCestino, IconaFile, IconaIndietro, IconaPiu } from "@/ui/icone";
import { RatingStars } from "@/ui/Interattivi";
import { Dialog, Sheet } from "@/ui/Modale";
import { Segmented } from "@/ui/Segmented";
import { Badge, ORDINE_STATI, STATI, type StatoLibro } from "@/ui/Stato";
import { useToast } from "@/ui/Toast";
import { AvanzamentoLuna, percentuale } from "@/ui/luna/AvanzamentoLuna";
import { Card } from "@/ui/Varie";
import { anno, dataBreve, dataLunga, oggiIso, oreMinuti } from "@/lib/formato";
import { BookModel3D } from "@/modules/libro3d/BookModel3D";
import { FoglioSpostaScaffale } from "@/modules/libreria/components/FogliScaffale";
import { paginaAttuale } from "../types";
import type { DettaglioLibro as Dati } from "../queries";
import { cambiaStato, rimuoviDallaLibreria, salvaData, salvaNote, salvaVoto } from "../actions";
import { FoglioSessione } from "./FoglioSessione";
import { Presenza } from "@/ui/presenza";
import { generiLeggibili } from "@/lib/generi";

const ERRORE = "Non riusciamo a salvare. Controlla la connessione.";

export function DettaglioLibro({ dati }: { dati: Dati }) {
  const toast = useToast();
  const libro = dati.book;
  const [, start] = useTransition();
  const [stato, setStatoOttimista] = useOptimistic(dati.status);
  const [voto, setVotoOttimista] = useOptimistic(dati.rating);
  const [sessione, setSessione] = useState(false);
  const [sposta, setSposta] = useState(false);
  const [rimuovi, setRimuovi] = useState(false);
  const [data, setData] = useState<null | "started_at" | "finished_at">(null);
  const [menu, setMenu] = useState(false);
  const annulla = useRef<HTMLButtonElement>(null);

  const pagina = paginaAttuale(libro.page_count, dati.sessioni);
  const minuti = dati.sessioni.reduce((a, s) => a + s.minutes, 0);
  const pagineSessioni = dati.sessioni.reduce((a, s) => a + (s.pages ?? 0), 0);
  const riga = [libro.publisher, anno(libro.published_date), libro.page_count ? `${libro.page_count} pagine` : null, libro.height_cm ? `${String(libro.height_cm).replace(".", ",")} cm` : null].filter(Boolean).join(" · ");

  function nuovoStato(s: StatoLibro) {
    start(async () => {
      setStatoOttimista(s);
      const r = await cambiaStato(dati.id, s, dati.started_at);
      if (!r.ok) return toast({ testo: ERRORE, tipo: "errore", azione: { etichetta: "Riprova", onClick: () => nuovoStato(s) } });
      if (s === "read") toast({ testo: "Segnato come letto. Data di fine: oggi.", azione: { etichetta: "Modifica", onClick: () => setData("finished_at") } });
    });
  }

  function nuovoVoto(v: number | null) {
    start(async () => {
      setVotoOttimista(v);
      const r = await salvaVoto(dati.id, v);
      if (!r.ok) toast({ testo: ERRORE, tipo: "errore", azione: { etichetta: "Riprova", onClick: () => nuovoVoto(v) } });
    });
  }

  return (
    <div className="-mx-4 -mt-[calc(36px+env(safe-area-inset-top))] md:-mx-12 md:-mt-10 lg:flex lg:items-start">
      {/* Palco */}
      <div className="relative h-[400px] bg-carta-bassa lg:sticky lg:top-0 lg:h-[calc(100vh-0px)] lg:w-[45%]">
        <ViewTransition name={`libro-${dati.id}`}>
          <div className="size-full">
            <BookModel3D libro={{ ...libro }} modalita="dettaglio" altezza2D={260} />
          </div>
        </ViewTransition>
        <div className="absolute inset-x-0 top-0 flex justify-between p-3 pt-[calc(12px+env(safe-area-inset-top))] md:max-lg:pr-[296px] lg:p-6">
          <IconLink href="/libreria" pieno aria-label="Torna alla libreria">
            <IconaIndietro />
          </IconLink>
          <div className="relative">
            <IconButton pieno aria-label="Altre azioni" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <IconaAltro />
            </IconButton>
            <Presenza aperto={menu}>
              {(uscita) => (
              <Menu uscita={uscita} onChiudi={() => setMenu(false)}>
                <button role="menuitem" type="button" className="flex min-h-11 w-full items-center rounded-sm px-3 text-left hover:bg-carta-bassa" onClick={() => { setMenu(false); setSposta(true); }}>
                  Sposta su un altro scaffale
                </button>
                <button role="menuitem" type="button" className="flex min-h-11 w-full items-center rounded-sm px-3 text-left text-errore hover:bg-errore-tenue" onClick={() => { setMenu(false); setRimuovi(true); }}>
                  Rimuovi dalla libreria
                </button>
              </Menu>
              )}
            </Presenza>
          </div>
        </div>
      </div>

      {/* Dati */}
      <div className="anim-entra mx-auto flex w-full max-w-[560px] flex-col gap-7 px-5 pt-6 lg:px-10 lg:pt-[84px]">
        <header>
          <h1 className="font-serif text-h1 font-semibold">{libro.title}</h1>
          {libro.subtitle && <p className="mt-1 font-serif text-[18px] italic text-inchiostro-2">{libro.subtitle}</p>}
          {libro.authors.length > 0 && <p className="mt-2 text-corpo font-semibold">{libro.authors.join(", ")}</p>}
          {riga && <p className="mt-1 text-piccolo text-inchiostro-3">{riga}</p>}
          {generiLeggibili(libro.categories).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {generiLeggibili(libro.categories).map((g) => (
                <Badge key={g}>{g}</Badge>
              ))}
            </div>
          )}
        </header>

        <Segmented
          etichetta="Stato del libro"
          colonne={2}
          valore={stato}
          onCambia={nuovoStato}
          opzioni={ORDINE_STATI.map((s) => {
            const Icona = STATI[s].icona;
            return { valore: s, etichetta: <><Icona size={18} />{STATI[s].etichetta}</> };
          })}
        />

        {stato === "reading" && (
          <Card>
            <h2 className="text-piccolo font-semibold text-inchiostro-2">A che punto sei</h2>
            {libro.page_count ? (
              <>
                <div className="mt-1 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-serif text-h3 font-semibold tabular">
                      {pagina} di {libro.page_count} pagine
                    </p>
                    <p className="mt-0.5 text-didascalia text-inchiostro-3 tabular">{percentuale(pagina, libro.page_count)}% del libro</p>
                  </div>
                  <AvanzamentoLuna pagina={pagina} pagine={libro.page_count} />
                </div>
              </>
            ) : (
              <p className="mt-1 font-serif text-h3 font-semibold tabular">{pagina} pagine lette</p>
            )}
            <Button variante="secondario" largo className="mt-4" icona={<IconaPiu size={18} />} onClick={() => setSessione(true)}>
              Registra una sessione
            </Button>
          </Card>
        )}

        <section>
          <h2 className="mb-1 text-piccolo font-semibold">Il tuo voto</h2>
          <div className="-ml-2.5 flex items-center gap-2">
            <RatingStars valore={voto} onCambia={nuovoVoto} />
            {voto ? (
              <span aria-hidden="true" className="text-piccolo text-inchiostro-2 tabular">
                {voto.toLocaleString("it-IT", { minimumFractionDigits: 1 })}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-didascalia text-inchiostro-3">Tocca la metà sinistra di una stella per la mezza stella.</p>
        </section>

        <dl className="divide-y divide-linea rounded-lg border border-linea bg-carta-alta">
          <RigaMeta etichetta="Iniziato il" valore={dati.started_at ? dataLunga(dati.started_at) : null} azione={dati.started_at ? "Modifica" : "Aggiungi"} onAzione={() => setData("started_at")} />
          <RigaMeta etichetta="Finito il" valore={dati.finished_at ? dataLunga(dati.finished_at) : null} azione={dati.finished_at ? "Modifica" : "Aggiungi"} onAzione={() => setData("finished_at")} />
          <RigaMeta
            etichetta="Scaffale"
            valore={dati.scaffale ? dati.scaffale.nome : null}
            dettaglio={dati.scaffale ? `posizione ${dati.scaffale.posizione} di ${dati.scaffale.totale}` : undefined}
            azione="Sposta"
            onAzione={() => setSposta(true)}
          />
        </dl>

        <Note id={dati.id} iniziali={dati.notes ?? ""} />

        {libro.description && (
          <section>
            <h2 className="font-serif text-h3 font-semibold">Trama</h2>
            <p className="testo-lettura mt-2 whitespace-pre-line text-[17px] leading-[27px] text-inchiostro">{libro.description}</p>
          </section>
        )}

        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-h3 font-semibold">Sessioni di lettura</h2>
            <Button variante="testo" piccolo icona={<IconaPiu size={18} />} onClick={() => setSessione(true)}>
              Aggiungi
            </Button>
          </div>
          {dati.sessioni.length > 0 ? (
            <>
              <p className="mt-1 text-piccolo text-inchiostro-2 tabular">
                {dati.sessioni.length === 1 ? "1 sessione" : `${dati.sessioni.length} sessioni`} · {oreMinuti(minuti)} · {pagineSessioni} pagine
              </p>
              <ul className="mt-3 divide-y divide-linea">
                {dati.sessioni.map((s) => (
                  <li key={s.id} className="flex min-h-11 items-center gap-3 py-2 text-piccolo tabular">
                    <span className="w-16 font-semibold">{dataBreve(s.read_on)}</span>
                    <span className="flex-1 text-inchiostro-2">{s.minutes} min</span>
                    <span className="text-inchiostro-2">{s.pages ?? 0} pagine</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-piccolo text-inchiostro-2">Ancora nessuna sessione: registra minuti e pagine dopo aver letto.</p>
          )}
        </section>

        <div aria-disabled="true" className="flex items-center gap-4 rounded-lg border border-dashed border-linea-forte p-4 opacity-70">
          <span className="flex size-11 items-center justify-center rounded-m bg-carta-bassa text-inchiostro-2" aria-hidden="true">
            <IconaFile />
          </span>
          <div className="flex-1">
            <p className="font-semibold">Collega il tuo EPUB</p>
            <p className="text-piccolo text-inchiostro-2">Apri il file del libro con un tocco.</p>
          </div>
          <Badge tono="ambra">Presto</Badge>
        </div>

        <Button variante="pericolo" largo icona={<IconaCestino size={20} />} onClick={() => setRimuovi(true)} className="mb-6">
          Rimuovi dalla libreria
        </Button>
      </div>

      <FoglioSessione
        aperto={sessione}
        onChiudi={() => setSessione(false)}
        libri={[{ id: dati.id, libro, pagina, inLettura: true }]}
        iniziale={dati.id}
      />
      {sposta && (
        <FoglioSpostaScaffale aperto onChiudi={() => setSposta(false)} libroUtenteId={dati.id} attuale={dati.shelf_id} scaffali={dati.scaffali} />
      )}
      {data && (
        <FoglioData
          campo={data}
          iniziale={(data === "started_at" ? dati.started_at : dati.finished_at) ?? oggiIso()}
          onChiudi={() => setData(null)}
          onSalva={async (v) => {
            const r = await salvaData(dati.id, data, v);
            if (!r.ok) toast({ testo: ERRORE, tipo: "errore" });
            setData(null);
          }}
        />
      )}
      <Dialog
        aperto={rimuovi}
        onChiudi={() => setRimuovi(false)}
        alert
        titolo="Rimuovere il libro?"
        focusIniziale={annulla}
        descrizione={`"${libro.title}" uscirà dalla tua libreria insieme a voto, note e ${dati.sessioni.length === 1 ? "1 sessione" : `${dati.sessioni.length} sessioni`} di lettura. Non si può annullare.`}
        azioni={
          <>
            <button ref={annulla} type="button" onClick={() => setRimuovi(false)} className="inline-flex h-12 items-center justify-center rounded-pulsante border-[1.5px] border-linea-forte bg-carta-alta px-5 font-semibold">
              Annulla
            </button>
            <RimuoviConferma id={dati.id} titolo={libro.title} />
          </>
        }
      />
    </div>
  );
}

function RimuoviConferma({ id, titolo }: { id: string; titolo: string }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <Button
      variante="pericolo"
      loading={pending}
      className="!bg-errore !text-white dark:!text-carta"
      onClick={() =>
        start(async () => {
          const r = await rimuoviDallaLibreria(id, titolo);
          if (r && !r.ok) toast({ testo: r.errore, tipo: "errore" });
        })
      }
    >
      Rimuovi
    </Button>
  );
}

function RigaMeta({ etichetta, valore, dettaglio, azione, onAzione }: { etichetta: string; valore: string | null; dettaglio?: string; azione: string; onAzione: () => void }) {
  return (
    <div className="flex min-h-14 items-center gap-3 px-4">
      <dt className="w-24 shrink-0 text-piccolo text-inchiostro-2">{etichetta}</dt>
      <dd className="flex flex-1 items-center gap-2">
        <span className="min-w-0 flex-1 py-2">
          <span className={cx("block text-piccolo", valore ? "font-semibold" : "text-inchiostro-3")}>{valore ?? "—"}</span>
          {dettaglio && <span className="block text-didascalia text-inchiostro-2">{dettaglio}</span>}
        </span>
        <button type="button" onClick={onAzione} className="min-h-11 px-2 text-piccolo font-semibold text-ambra hover:underline" aria-label={`${azione}: ${etichetta.toLowerCase()}`}>
          {azione}
        </button>
      </dd>
    </div>
  );
}

/** Note salvate 800 ms dopo l'ultima battuta, con «Salvato» per 2 s. */
function Note({ id, iniziali }: { id: string; iniziali: string }) {
  const [testo, setTesto] = useState(iniziali);
  const [salvato, setSalvato] = useState(false);
  const toast = useToast();
  const primo = useRef(true);
  useEffect(() => {
    if (primo.current) {
      primo.current = false;
      return;
    }
    const t = setTimeout(async () => {
      const r = await salvaNote(id, testo);
      if (!r.ok) return toast({ testo: ERRORE, tipo: "errore" });
      setSalvato(true);
      setTimeout(() => setSalvato(false), 2000);
    }, 800);
    return () => clearTimeout(t);
  }, [testo, id, toast]);
  return (
    <div className="relative">
      <TextArea etichetta="Note" value={testo} onChange={(e) => setTesto(e.target.value)} placeholder="Citazioni, pensieri, dove l'hai comprato…" />
      <p role="status" className={cx("absolute right-1 top-0 text-didascalia text-letto transition-opacity duration-[200ms]", salvato ? "opacity-100" : "opacity-0")}>
        Salvato
      </p>
    </div>
  );
}

function FoglioData({ campo, iniziale, onChiudi, onSalva }: { campo: "started_at" | "finished_at"; iniziale: string; onChiudi: () => void; onSalva: (v: string | null) => Promise<void> }) {
  const [v, setV] = useState(iniziale);
  const [pending, start] = useTransition();
  return (
    <Sheet
      aperto
      onChiudi={onChiudi}
      titolo={campo === "started_at" ? "Iniziato il" : "Finito il"}
      azioni={
        <>
          <Button largo loading={pending} onClick={() => start(() => onSalva(v || null))}>
            Salva la data
          </Button>
          <Button variante="testo" onClick={() => start(() => onSalva(null))}>
            Togli la data
          </Button>
        </>
      }
    >
      <label htmlFor="data-libro" className="sr-only">
        Data
      </label>
      <input
        id="data-libro"
        type="date"
        value={v}
        max={oggiIso()}
        onChange={(e) => setV(e.target.value)}
        className="h-12 w-full rounded-m border-[1.5px] border-linea-forte bg-carta-alta px-4 outline-none focus:border-ambra"
      />
    </Sheet>
  );
}

function Menu({ children, onChiudi, uscita }: { children: React.ReactNode; onChiudi: () => void; uscita: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const fuori = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onChiudi();
    const tasto = (e: KeyboardEvent) => {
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
  return (
    <div ref={ref} role="menu" aria-label="Altre azioni" data-uscita={uscita || undefined} className="anim-dialogo absolute right-0 z-20 mt-2 w-64 rounded-m border border-linea bg-carta-alta p-1 shadow-3">
      {children}
    </div>
  );
}
