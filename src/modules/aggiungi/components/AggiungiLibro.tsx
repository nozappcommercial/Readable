"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { Button, IconButton, cx } from "@/ui/Button";
import { Card } from "@/ui/Varie";
import { IconaAvanti, IconaAvviso, IconaCerca, IconaChiudi, IconaCodiceBarre, IconaTastiera } from "@/ui/icone";
import { Segmented } from "@/ui/Segmented";
import { cercaLibro } from "../actions";
import { formattaIsbn, isbnValido, soloCifre } from "../isbn";
import { FotocameraNegata, Scanner } from "./Scanner";
import { RicercaTitolo } from "./RicercaTitolo";
import { precaricaScena, quandoLibero } from "@/modules/libro3d/precarica";

type Modo = "scansione" | "isbn" | "titolo";
type Stato = { fase: "pronto" } | { fase: "cerco"; isbn: string } | { fase: "non_trovato" } | { fase: "servizio"; isbn: string };

function haFotocamera() {
  return typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && window.matchMedia("(pointer: coarse)").matches;
}

const MODI: Modo[] = ["scansione", "isbn", "titolo"];

/**
 * «Aggiungi un libro»: a pieno schermo su mobile (senza navigazione), dialogo di 560 px su desktop.
 * Dal «+» (senza ?modo=) si sceglie prima il metodo: «Scansiona il codice a barre», «Inserisci l'ISBN»,
 * «Cerca per titolo». Poi le schede «Scansiona» | «ISBN» | «Titolo», sincronizzate con ?modo=.
 */
export function AggiungiLibro({ inModale }: { inModale?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const richiesto = params.get("modo");
  const [modo, setModo] = useState<Modo | null>(() => (MODI.includes(richiesto as Modo) ? (richiesto as Modo) : null));
  const [camera, setCamera] = useState<"spenta" | "attiva" | "negata">("spenta");
  // Mentre si cerca il libro, il motore dell'anteprima 3D si scarica in background.
  useEffect(() => quandoLibero(() => void precaricaScena()), []);
  const [isbn, setIsbn] = useState("");
  const [erroreFormato, setErroreFormato] = useState(false);
  const [stato, setStato] = useState<Stato>({ fase: "pronto" });
  const [, start] = useTransition();
  const token = useRef(0);
  const campo = useRef<HTMLInputElement>(null);
  const titolo = useId();

  const chiudi = useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push("/libreria");
  }, [router]);

  const cambiaModo = (m: Modo) => {
    setModo(m);
    setCamera("spenta");
    const p = new URLSearchParams(params);
    p.set("modo", m);
    window.history.replaceState(window.history.state, "", `?${p}`);
  };

  const cerca = useCallback(
    (valore: string) => {
      if (!isbnValido(valore)) {
        setErroreFormato(true);
        campo.current?.focus();
        return;
      }
      const mio = ++token.current;
      const cifre = soloCifre(valore);
      setStato({ fase: "cerco", isbn: cifre });
      start(async () => {
        const r = await cercaLibro(cifre).catch(() => ({ esito: "servizio" as const }));
        if (mio !== token.current) return; // annullata
        if (r.esito === "trovato") router.push(`/aggiungi/${r.isbn13}`);
        else if (r.esito === "gia") router.push(`/libro/${r.id}`);
        else if (r.esito === "non_trovato" || r.esito === "non_valido") {
          setStato({ fase: "non_trovato" });
          setModo("isbn");
          setIsbn(formattaIsbn(cifre));
          setTimeout(() => campo.current?.focus(), 30);
        } else setStato({ fase: "servizio", isbn: cifre });
      });
    },
    [router],
  );

  // Con 13 cifre valide la ricerca parte da sola dopo 400 ms.
  useEffect(() => {
    const c = soloCifre(isbn);
    if (stato.fase !== "pronto" || c.length !== 13 || !isbnValido(c)) return;
    const t = setTimeout(() => cerca(c), 400);
    return () => clearTimeout(t);
  }, [isbn, stato.fase, cerca]);

  useEffect(() => {
    if (modo === "scansione" && camera === "spenta" && stato.fase === "pronto") queueMicrotask(() => setCamera("attiva"));
  }, [modo, camera, stato.fase]);

  const onLetto = useCallback((codice: string) => {
    setCamera("spenta");
    setIsbn(formattaIsbn(codice));
    cerca(codice);
  }, [cerca]);
  const onNegato = useCallback(() => setCamera("negata"), []);
  const onChiudiCamera = useCallback(() => {
    setCamera("spenta");
    setModo("isbn");
  }, []);

  const cifre = soloCifre(isbn);
  const valido = isbnValido(isbn);
  const mostraErrore = erroreFormato || ((cifre.length === 13 || (cifre.length === 10 && !cifre.startsWith("97"))) && !valido);

  // Su mobile lo sfondo è pieno: iOS prende il colore della barra di stato dagli elementi fissi in alto.
  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-carta lg:items-center lg:bg-transparent lg:p-6">
      <div className="anim-velo absolute inset-0 hidden bg-[rgb(25_15_5/.45)] lg:block" onClick={chiudi} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal={inModale ? "true" : undefined}
        aria-labelledby={titolo}
        className="anim-dialogo relative flex w-full flex-col overflow-y-auto bg-carta px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-[calc(8px+env(safe-area-inset-top))] lg:max-h-[calc(100dvh-48px)] lg:max-w-[560px] lg:rounded-xl lg:bg-carta-alta lg:p-8 lg:shadow-3"
      >
        <div className="flex items-center gap-2">
          <h1 id={titolo} className="flex-1 font-serif text-h2 font-semibold">
            Aggiungi un libro
          </h1>
          <IconButton aria-label="Chiudi" onClick={chiudi} className="-mr-2">
            <IconaChiudi />
          </IconButton>
        </div>

        {stato.fase === "cerco" ? (
          <Ricerca isbn={stato.isbn} onAnnulla={() => {
            token.current++;
            setStato({ fase: "pronto" });
          }} />
        ) : stato.fase === "servizio" ? (
          <div className="flex flex-col items-center py-10 text-center" role="alert">
            <h2 className="font-serif text-h2 font-semibold">La ricerca non risponde</h2>
            <p className="mt-2 max-w-sm text-inchiostro-2">
              Google Books e Open Library non rispondono in questo momento. Il tuo ISBN resta qui: riprova tra qualche secondo.
            </p>
            <div className="mt-6 flex w-full max-w-xs flex-col gap-3">
              <Button onClick={() => cerca(stato.isbn)}>Riprova</Button>
              <Button variante="secondario" onClick={() => router.push("/libreria")}>
                Torna alla libreria
              </Button>
            </div>
          </div>
        ) : modo === null ? (
          <SceltaMetodo fotocamera={haFotocamera()} onScegli={cambiaModo} />
        ) : (
          <>
            <Segmented
              className="mt-4"
              ruolo="tablist"
              etichetta="Come vuoi aggiungerlo"
              valore={modo}
              onCambia={cambiaModo}
              opzioni={[
                { valore: "scansione", etichetta: "Scansiona", controlla: "pannello-aggiungi" },
                { valore: "isbn", etichetta: "ISBN", controlla: "pannello-aggiungi" },
                { valore: "titolo", etichetta: "Titolo", controlla: "pannello-aggiungi" },
              ]}
            />
            <div id="pannello-aggiungi" role="tabpanel" className="mt-6">
              {modo === "scansione" ? (
                camera === "negata" ? (
                  <FotocameraNegata onRiprova={() => setCamera("attiva")} onIsbn={() => cambiaModo("isbn")} />
                ) : (
                  <div className="flex flex-col items-center py-10 text-center">
                    <p className="text-inchiostro-2">Apro la fotocamera…</p>
                    <Button variante="secondario" className="mt-4" onClick={() => setCamera("attiva")}>
                      Apri la fotocamera
                    </Button>
                  </div>
                )
              ) : modo === "titolo" ? (
                <RicercaTitolo onScegli={(codice) => cerca(codice)} />
              ) : (
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    cerca(isbn);
                  }}
                >
                  <label htmlFor="campo-isbn" className="mb-1.5 block text-piccolo font-semibold">
                    ISBN
                  </label>
                  <input
                    ref={campo}
                    id="campo-isbn"
                    autoFocus
                    inputMode="numeric"
                    autoComplete="off"
                    enterKeyHint="search"
                    value={isbn}
                    onChange={(e) => {
                      setIsbn(formattaIsbn(e.target.value));
                      setErroreFormato(false);
                      if (stato.fase === "non_trovato") setStato({ fase: "pronto" });
                    }}
                    onBlur={() => cifre.length > 0 && cifre.length !== 10 && cifre.length !== 13 && setErroreFormato(true)}
                    aria-invalid={mostraErrore || stato.fase === "non_trovato" || undefined}
                    aria-describedby="isbn-aiuto isbn-errore"
                    placeholder="978 88 0000 000 0"
                    className={cx(
                      "h-[60px] w-full rounded-m border-[1.5px] bg-carta-alta px-4 font-serif text-[24px] leading-[30px] tracking-[0.04em] outline-none tabular placeholder:text-linea-forte focus:border-ambra focus:ring-[3px] focus:ring-ambra-tenue",
                      mostraErrore || stato.fase === "non_trovato" ? "border-errore" : "border-linea-forte",
                    )}
                  />
                  <p id="isbn-errore" className="mt-1.5 text-piccolo text-errore" aria-live="polite">
                    {stato.fase === "non_trovato" ? (
                      <span className="flex items-start gap-1.5"><IconaAvviso size={16} className="mt-0.5" />Non abbiamo trovato nessun libro con questo ISBN.</span>
                    ) : mostraErrore ? (
                      <span className="flex items-start gap-1.5"><IconaAvviso size={16} className="mt-0.5" />Controlla le cifre: questo ISBN non è valido.</span>
                    ) : null}
                  </p>
                  <p id="isbn-aiuto" className="mt-1 text-didascalia text-inchiostro-3">
                    10 o 13 cifre. Spazi e trattini non servono.
                  </p>

                  {stato.fase === "non_trovato" ? (
                    <>
                      <Card className="mt-5">
                        <h2 className="font-semibold">Cosa puoi provare</h2>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-piccolo text-inchiostro-2">
                          <li>Controlla le ultime cifre: basta un numero scambiato.</li>
                          <li>Se il libro è molto vecchio, cerca un ISBN di 10 cifre nel colophon.</li>
                          <li>Scansiona il codice a barre: è più preciso.</li>
                        </ul>
                      </Card>
                      <div className="mt-6 flex flex-col gap-3">
                        <Button type="submit" disabled={!valido}>
                          Cerca di nuovo
                        </Button>
                        <Button variante="secondario" onClick={() => cambiaModo("scansione")}>
                          Scansiona il codice
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <Button type="submit" largo className="mt-6" disabled={!valido}>
                        Cerca il libro
                      </Button>
                      <div className="mt-6 flex items-center gap-4 rounded-lg bg-carta-bassa p-4">
                        <CodiceBarre />
                        <p className="text-piccolo text-inchiostro-2">
                          Lo trovi sul retro del libro, sopra il codice a barre. Inizia quasi sempre con 978 o 979.
                        </p>
                      </div>
                    </>
                  )}
                </form>
              )}
            </div>
          </>
        )}
      </div>
      {camera === "attiva" && modo === "scansione" && stato.fase === "pronto" && (
        <Scanner onLetto={onLetto} onChiudi={onChiudiCamera} onNegato={onNegato} />
      )}
    </div>
  );
}

/** Primo passo dopo il «+»: tre modi di cercare il libro. Su telefono la scansione è in cima ed evidenziata. */
function SceltaMetodo({ fotocamera, onScegli }: { fotocamera: boolean; onScegli: (m: Modo) => void }) {
  const opzioni: { modo: Modo; titolo: string; testo: string; icona: React.ReactNode }[] = [
    { modo: "scansione", titolo: "Scansiona il codice a barre", testo: "Inquadra il retro del libro: è il modo più veloce.", icona: <IconaCodiceBarre size={24} /> },
    { modo: "isbn", titolo: "Inserisci l'ISBN", testo: "Le 13 cifre sopra il codice a barre.", icona: <IconaTastiera size={24} /> },
    { modo: "titolo", titolo: "Cerca per titolo", testo: "Titolo o autore, se non hai il libro sotto mano.", icona: <IconaCerca size={24} /> },
  ];
  return (
    <div className="mt-6">
      <h2 className="text-piccolo font-semibold text-inchiostro-2">Come vuoi cercarlo?</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {opzioni.map((o, i) => {
          const principale = fotocamera && i === 0;
          return (
            <li key={o.modo}>
              <button
                type="button"
                onClick={() => onScegli(o.modo)}
                className={cx(
                  "flex min-h-[76px] w-full items-center gap-4 rounded-lg border px-4 py-3 text-left transition-colors duration-[150ms]",
                  principale ? "border-ambra bg-ambra-tenue hover:bg-ambra-tenue/70" : "border-linea bg-carta-alta hover:bg-carta-bassa",
                )}
              >
                <span className={cx("flex size-11 shrink-0 items-center justify-center rounded-full", principale ? "bg-ambra text-su-ambra" : "bg-carta-bassa text-inchiostro")}>
                  {o.icona}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-inchiostro">{o.titolo}</span>
                  <span className="mt-0.5 block text-piccolo text-inchiostro-2">{o.testo}</span>
                </span>
                <IconaAvanti size={20} className="shrink-0 text-inchiostro-3" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Ricerca({ isbn, onAnnulla }: { isbn: string; onAnnulla: () => void }) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <div style={{ perspective: 600 }} aria-hidden="true">
        <div className="scheletro h-[180px] w-[120px] rounded-[3px_8px_8px_3px] shadow-2" style={{ transform: "rotateY(24deg)" }} />
      </div>
      <p role="status" className="mt-8 font-serif text-h3 font-semibold">
        Cerco il libro…
      </p>
      <p className="mt-1 text-piccolo text-inchiostro-2 tabular">ISBN {formattaIsbn(isbn)}</p>
      <Button variante="secondario" className="mt-6" onClick={onAnnulla}>
        Annulla
      </Button>
    </div>
  );
}

function CodiceBarre() {
  const barre = [2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 1, 3, 1, 2];
  let x = 0;
  return (
    <svg width="72" height="48" viewBox="0 0 72 48" aria-hidden="true" className="shrink-0 text-inchiostro">
      {barre.map((w, i) => {
        const r = i % 2 === 0 ? <rect key={i} x={x} y="0" width={w} height="38" fill="currentColor" /> : null;
        x += w + 1.2;
        return r;
      })}
      <text x="0" y="47" fontSize="8" fill="currentColor" fontFamily="var(--font-sans)">978 …</text>
    </svg>
  );
}
