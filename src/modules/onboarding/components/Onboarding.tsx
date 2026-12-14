"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button, IconButton, cx } from "@/ui/Button";
import { Chip } from "@/ui/Chip";
import { IconaAvviso, IconaIndietro } from "@/ui/icone";
import { Stepper, fraseObiettivo } from "@/ui/Interattivi";
import { salvaGusti, saltaOnboarding } from "../actions";
import { GENERI, SCELTE_RAPIDE } from "../constants";
import type { Gusti } from "../types";
import { RicercaGusti } from "./RicercaGusti";

const CHIAVE = "readable.onboarding.scelte";

/** Onboarding in 3 passi: generi, autori e libri amati, obiettivo. Un'unica upsert alla fine. */
export function Onboarding({ iniziali }: { iniziali: Gusti | null }) {
  const router = useRouter();
  const [passo, setPasso] = useState(1);
  const [direzione, setDirezione] = useState<"avanti" | "indietro">("avanti");
  const [g, setG] = useState<Gusti>(() => iniziali ?? { generi: [], autori: [], libriAmati: [], obiettivo: 24 });
  const [errore, setErrore] = useState(false);
  const [pending, start] = useTransition();
  const titolo = useRef<HTMLHeadingElement>(null);
  const primo = useRef(true);

  // Le scelte restano in sessionStorage tra un passo e l'altro.
  useEffect(() => {
    try {
      const s = sessionStorage.getItem(CHIAVE);
      if (s && !iniziali) {
        const dati = JSON.parse(s);
        queueMicrotask(() => {
          setG(dati.g);
          setPasso(dati.passo ?? 1);
        });
      }
    } catch {}
  }, [iniziali]);
  useEffect(() => {
    try {
      sessionStorage.setItem(CHIAVE, JSON.stringify({ g, passo }));
    } catch {}
  }, [g, passo]);

  // Il cambio di passo sposta il focus sull'H1.
  useEffect(() => {
    if (primo.current) {
      primo.current = false;
      return;
    }
    titolo.current?.focus();
  }, [passo]);

  function vai(n: number) {
    setDirezione(n > passo ? "avanti" : "indietro");
    setPasso(n);
  }

  function salta() {
    try {
      localStorage.setItem("readable.onboarding.saltato", "1");
      sessionStorage.removeItem(CHIAVE);
    } catch {}
    start(async () => {
      await saltaOnboarding();
      router.push("/libreria");
    });
  }

  function fine() {
    setErrore(false);
    start(async () => {
      const r = await salvaGusti(g).catch(() => ({ ok: false }));
      if (!r.ok) {
        setErrore(true);
        return;
      }
      try {
        sessionStorage.removeItem(CHIAVE);
      } catch {}
      router.push("/libreria");
    });
  }

  const titoli = ["Cosa ti piace leggere?", "Autori e libri che ami", "Quanti libri vuoi leggere in un anno?"];

  return (
    <div className="mx-auto flex min-h-dvh max-w-[560px] flex-col px-5 pt-[calc(12px+env(safe-area-inset-top))]">
      <header className="flex items-center gap-2">
        <div className="w-11">
          {passo > 1 && (
            <IconButton aria-label="Indietro" onClick={() => vai(passo - 1)}>
              <IconaIndietro />
            </IconButton>
          )}
        </div>
        <p id="etichetta-passo" className="flex-1 text-center text-piccolo font-semibold text-inchiostro-2">
          Passo {passo} di 3
        </p>
        <button type="button" onClick={salta} className="min-h-11 px-2 font-semibold text-ambra hover:underline">
          Salta
        </button>
      </header>
      <div role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={passo} aria-labelledby="etichetta-passo" className="mt-3 grid grid-cols-3 gap-1.5">
        {[1, 2, 3].map((i) => (
          <span key={i} className={cx("h-1.5 rounded-full transition-colors duration-[320ms]", i <= passo ? "bg-ambra" : "bg-carta-bassa")} />
        ))}
      </div>

      <main key={passo} className={cx("flex-1 pb-36 pt-8 md:pb-10", direzione === "avanti" ? "anim-passo-avanti" : "anim-passo-indietro")}>
        <h1 ref={titolo} tabIndex={-1} className="font-serif text-h1 font-semibold outline-none">
          {titoli[passo - 1]}
        </h1>

        {passo === 1 && (
          <>
            <p className="mt-2 text-inchiostro-2">Scegli i generi che preferisci: ci servono per consigliarti libri e articoli.</p>
            <div role="group" aria-label="Generi" className="mt-6 flex flex-wrap gap-2">
              {GENERI.map((genere) => {
                const sel = g.generi.includes(genere);
                return (
                  <Chip key={genere} selezionato={sel} onClick={() => setG({ ...g, generi: sel ? g.generi.filter((x) => x !== genere) : [...g.generi, genere] })}>
                    {genere}
                  </Chip>
                );
              })}
            </div>
            <p className="mt-4 text-piccolo text-inchiostro-2 tabular" aria-live="polite">
              {g.generi.length} {g.generi.length === 1 ? "scelto" : "scelti"}
            </p>
          </>
        )}

        {passo === 2 && (
          <>
            <p className="mb-6 mt-2 text-inchiostro-2">Ne bastano pochi. Puoi cambiarli dal profilo.</p>
            <RicercaGusti
              autori={g.autori}
              libri={g.libriAmati}
              onAutori={(autori) => setG({ ...g, autori })}
              onLibri={(libriAmati) => setG({ ...g, libriAmati })}
            />
          </>
        )}

        {passo === 3 && (
          <>
            <div className="mt-10">
              <Stepper valore={g.obiettivo} onCambia={(obiettivo) => setG((x) => ({ ...x, obiettivo }))} />
            </div>
            <p className="mt-3 text-center text-inchiostro-2">{fraseObiettivo(g.obiettivo)}</p>
            <div role="group" aria-label="Scelte rapide" className="mt-6 flex flex-wrap justify-center gap-2">
              {SCELTE_RAPIDE.map((n) => (
                <Chip key={n} selezionato={g.obiettivo === n} onClick={() => setG({ ...g, obiettivo: n })}>
                  {n}
                </Chip>
              ))}
            </div>
            {errore && (
              <p role="alert" className="mt-6 flex items-start gap-2 rounded-m bg-errore-tenue p-3 text-piccolo text-errore">
                <IconaAvviso size={18} className="mt-0.5 shrink-0" />
                Non siamo riusciti a salvare i tuoi gusti. Le scelte sono ancora qui: riprova.
              </p>
            )}
          </>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-carta from-60% to-transparent px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-10 md:static md:bg-none md:px-0 md:pt-0">
        <div className="mx-auto max-w-[560px]">
          {passo < 3 ? (
            <Button largo onClick={() => vai(passo + 1)}>
              Continua
            </Button>
          ) : (
            <Button largo loading={pending} onClick={fine}>
              {errore ? "Riprova" : "Inizia: apri la tua libreria"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
