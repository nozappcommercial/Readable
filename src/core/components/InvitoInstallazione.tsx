"use client";

import { useEffect, useRef, useState } from "react";
import { Button, IconButton } from "@/ui/Button";
import { IconaChiudi, IconaCondividi, IconaQuadratoPiu } from "@/ui/icone";
import { Sheet } from "@/ui/Modale";
import { Presenza } from "@/ui/presenza";

type EventoInstalla = Event & { prompt: () => Promise<void> };
const CHIAVE_NON_ORA = "readable.installa.nonOra";

/** §18.3 Invito a installare: dopo il secondo libro (mai prima di 30 s, mai se standalone) o dal profilo. */
export function InvitoInstallazione() {
  const [mostra, setMostra] = useState<null | "ios" | "banner">(null);
  const [safari, setSafari] = useState(true);
  const evento = useRef<EventoInstalla | null>(null);
  const inizio = useRef(0);

  useEffect(() => {
    inizio.current = Date.now();
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    queueMicrotask(() => setSafari(!/crios|fxios|edgios/i.test(navigator.userAgent)));
    const bip = (e: Event) => {
      e.preventDefault();
      evento.current = e as EventoInstalla;
    };
    const apri = (forza: boolean) => {
      if (!forza) {
        const nonOra = Number(localStorage.getItem(CHIAVE_NON_ORA) ?? 0);
        if (Date.now() - nonOra < 14 * 86_400_000) return;
        if (Number(localStorage.getItem("readable.libriAggiunti") ?? 0) < 2) return;
        if (Date.now() - inizio.current < 30_000) return;
      }
      if (ios) setMostra("ios");
      else if (evento.current) setMostra("banner");
    };
    const daProfilo = () => apri(true);
    const dopoLibro = () => setTimeout(() => apri(false), 1500);
    window.addEventListener("beforeinstallprompt", bip);
    window.addEventListener("readable:installa", daProfilo);
    window.addEventListener("readable:libro-aggiunto", dopoLibro);
    return () => {
      window.removeEventListener("beforeinstallprompt", bip);
      window.removeEventListener("readable:installa", daProfilo);
      window.removeEventListener("readable:libro-aggiunto", dopoLibro);
    };
  }, []);

  const nonOra = () => {
    localStorage.setItem(CHIAVE_NON_ORA, String(Date.now()));
    setMostra(null);
  };

  const banner = (
    <Presenza aperto={mostra === "banner"} durata={240}>
      {(uscita) => (
      <div data-uscita={uscita || undefined} className="anim-cala fixed inset-x-3 top-[calc(12px+env(safe-area-inset-top))] z-[75] mx-auto flex max-w-md items-center gap-3 rounded-lg bg-carta-alta p-3 shadow-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- icona SVG statica */}
        <img src="/icons/icon.svg" alt="" width={44} height={44} className="size-11 shrink-0 rounded-m shadow-1" />
        <div className="flex-1">
          <p className="font-semibold">Installa l&apos;app</p>
          <p className="text-piccolo text-inchiostro-2">Si apre dalla Home.</p>
        </div>
        <Button piccolo onClick={async () => { await evento.current?.prompt(); setMostra(null); }}>Installa</Button>
        <IconButton aria-label="Non ora" onClick={nonOra}><IconaChiudi /></IconButton>
      </div>
      )}
    </Presenza>
  );

  return (
    <>
    {banner}
    <Sheet
      aperto={mostra === "ios"}
      onChiudi={nonOra}
      titolo="Metti Readable nella Home"
      descrizione={safari ? "Si apre a tutto schermo, come un'app. Ci vogliono tre tocchi in Safari." : "Apri Readable in Safari per aggiungerla alla Home."}
      azioni={<><Button largo onClick={() => setMostra(null)}>Ho capito</Button><Button variante="testo" onClick={nonOra}>Non ora</Button></>}
    >
      {safari && (
        <ol className="flex flex-col gap-3">
          {[
            [<>Tocca <strong>Condividi</strong> nella barra di Safari</>, <IconaCondividi key="c" />],
            [<>Scegli <strong>Aggiungi alla schermata Home</strong></>, <IconaQuadratoPiu key="q" />],
            [<>Tocca <strong>Aggiungi</strong> in alto a destra</>, <span key="a" className="text-piccolo font-semibold">Aggiungi</span>],
          ].map(([testo, icona], i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ambra-tenue font-semibold text-ambra">{i + 1}</span>
              <span className="flex-1">{testo}</span>
              <span className="flex size-11 items-center justify-center rounded-m bg-carta-bassa" aria-hidden="true">{icona}</span>
            </li>
          ))}
        </ol>
      )}
    </Sheet>
    </>
  );
}
