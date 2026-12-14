"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button, IconLink, cx } from "@/ui/Button";
import { TextField } from "@/ui/Campi";
import { Chip } from "@/ui/Chip";
import { IconaAvanti, IconaIndietro, IconaInstalla, IconaRedazione, IconaScudo, IconaUscita } from "@/ui/icone";
import { Stepper, fraseObiettivo } from "@/ui/Interattivi";
import { Dialog, Sheet } from "@/ui/Modale";
import { Segmented } from "@/ui/Segmented";
import { Badge } from "@/ui/Stato";
import { useToast } from "@/ui/Toast";
import { Avatar, Card } from "@/ui/Varie";
import { createClient } from "@/lib/supabase/client";
import { GENERI } from "@/modules/onboarding/constants";
import { salvaGusti } from "@/modules/onboarding/actions";
import { RicercaGusti } from "@/modules/onboarding/components/RicercaGusti";
import type { Gusti } from "@/modules/onboarding/types";
import { salvaNome } from "../actions";

type Tema = "chiaro" | "scuro" | "sistema";

export function applicaTema(t: Tema) {
  const html = document.documentElement;
  html.classList.add("cambio-tema");
  const scuro = t === "scuro" || (t === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  html.classList.toggle("dark", scuro);
  setTimeout(() => html.classList.remove("cambio-tema"), 220);
}

export function ProfiloView({
  nome: nomeIniziale,
  ruolo,
  etichettaRuolo,
  gusti,
  versione,
}: {
  nome: string;
  ruolo: "reader" | "editor" | "admin";
  etichettaRuolo: string;
  gusti: Gusti;
  versione: string;
}) {
  const toast = useToast();
  const [nome, setNome] = useState(nomeIniziale);
  const salvatoNome = useRef(nomeIniziale);
  const [foglioGusti, setFoglioGusti] = useState(false);
  const [foglioObiettivo, setFoglioObiettivo] = useState(false);
  const [esci, setEsci] = useState(false);
  const [tema, setTema] = useState<Tema>("sistema");
  const [standalone, setStandalone] = useState(true);
  const annullaEsci = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setTema((localStorage.getItem("readable.tema") as Tema) ?? "sistema");
      setStandalone(matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
    });
    const h = location.hash.slice(1);
    if (h === "gusti") queueMicrotask(() => setFoglioGusti(false));
    if (h === "obiettivo") queueMicrotask(() => setFoglioObiettivo(true));
  }, []);

  function cambiaTema(t: Tema) {
    setTema(t);
    localStorage.setItem("readable.tema", t);
    applicaTema(t);
  }

  async function salvaIlNome() {
    if (nome.trim() === salvatoNome.current || !nome.trim()) return;
    const r = await salvaNome(nome).catch(() => ({ ok: false }));
    if (!r.ok) {
      toast({ testo: "Il nome non è stato salvato. Controlla la connessione.", tipo: "errore", azione: { etichetta: "Riprova", onClick: salvaIlNome } });
      return;
    }
    salvatoNome.current = nome.trim();
  }

  const coloreRuolo = ruolo === "admin" ? "inchiostro" : ruolo === "editor" ? "blu" : "neutro";

  return (
    <div className="mx-auto max-w-[560px]">
      <header className="-ml-2 flex items-center gap-2 lg:hidden">
        <IconLink href="/libreria" aria-label="Indietro">
          <IconaIndietro />
        </IconLink>
        <h1 className="font-serif text-h2 font-semibold">Profilo</h1>
      </header>
      <h1 className="hidden font-serif text-h1 font-semibold lg:block">Profilo</h1>

      <div className="anim-entra mt-6 flex flex-col gap-8">
        <div className="flex items-center gap-4">
          <Avatar nome={nome} size={72} />
          <div className="min-w-0">
            <h2 className="truncate font-serif text-h2 font-semibold">{nome || "Lettore"}</h2>
            <Badge tono={coloreRuolo} className="mt-1">
              {etichettaRuolo}
            </Badge>
          </div>
        </div>

        <TextField etichetta="Nome visualizzato" value={nome} onChange={(e) => setNome(e.target.value)} onBlur={salvaIlNome} autoComplete="name" maxLength={60} />

        <section id="gusti" className="scroll-mt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-h3 font-semibold">I tuoi gusti</h2>
            <Button variante="testo" piccolo onClick={() => setFoglioGusti(true)}>
              Modifica
            </Button>
          </div>
          {gusti.generi.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {gusti.generi.map((x) => (
                <Badge key={x}>{x}</Badge>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-piccolo text-inchiostro-2">Nessun genere scelto.</p>
          )}
          <p className="mt-2 text-piccolo text-inchiostro-2">
            Autori: {gusti.autori.length ? gusti.autori.join(", ") : "nessuno"} · Libri amati: {gusti.libriAmati.length}
          </p>
        </section>

        <section id="obiettivo" className="scroll-mt-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-h3 font-semibold">Obiettivo annuale</h2>
            <Button variante="testo" piccolo onClick={() => setFoglioObiettivo(true)}>
              Modifica
            </Button>
          </div>
          <p className="mt-1 text-corpo tabular">{gusti.obiettivo} libri all&apos;anno</p>
        </section>

        <section>
          <h2 id="etichetta-aspetto" className="mb-2 font-serif text-h3 font-semibold">
            Aspetto
          </h2>
          <Segmented
            etichetta="Aspetto"
            valore={tema}
            onCambia={cambiaTema}
            opzioni={[
              { valore: "chiaro", etichetta: "Chiaro" },
              { valore: "scuro", etichetta: "Scuro" },
              { valore: "sistema", etichetta: "Sistema" },
            ]}
          />
        </section>

        <Card className="p-0">
          <ul className="divide-y divide-linea">
            {ruolo !== "reader" && (
              <VoceAzione href="/redazione" icona={<IconaRedazione />} titolo="Area redazione" testo="Scrivi e invia articoli" />
            )}
            {ruolo === "admin" && <VoceAzione href="/admin" icona={<IconaScudo />} titolo="Approvazioni" />}
            {!standalone && (
              <VoceAzione
                icona={<IconaInstalla />}
                titolo="Installa l'app"
                testo="Aggiungila alla schermata Home"
                onClick={() => window.dispatchEvent(new Event("readable:installa"))}
              />
            )}
            <VoceAzione icona={<IconaUscita />} titolo="Esci" onClick={() => setEsci(true)} />
          </ul>
        </Card>

        <p className="pb-4 text-center text-didascalia text-inchiostro-3">Readable · versione {versione}</p>
      </div>

      <FoglioGusti aperto={foglioGusti} onChiudi={() => setFoglioGusti(false)} gusti={gusti} />
      <FoglioObiettivo aperto={foglioObiettivo} onChiudi={() => setFoglioObiettivo(false)} iniziale={gusti.obiettivo} />
      <Dialog
        aperto={esci}
        onChiudi={() => setEsci(false)}
        alert
        titolo="Vuoi uscire?"
        descrizione="La tua libreria resta salvata: la ritrovi quando accedi di nuovo."
        focusIniziale={annullaEsci}
        azioni={
          <>
            <button ref={annullaEsci} type="button" onClick={() => setEsci(false)} className="inline-flex h-12 items-center justify-center rounded-m border-[1.5px] border-linea-forte bg-carta-alta px-5 font-semibold">
              Annulla
            </button>
            <BottoneEsci />
          </>
        }
      />
    </div>
  );
}

function BottoneEsci() {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button
      loading={pending}
      onClick={() =>
        start(async () => {
          await createClient().auth.signOut();
          router.push("/");
          router.refresh();
        })
      }
    >
      Esci
    </Button>
  );
}

function VoceAzione({ href, onClick, icona, titolo, testo }: { href?: string; onClick?: () => void; icona: React.ReactNode; titolo: string; testo?: string }) {
  const contenuto = (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-carta-bassa text-inchiostro-2" aria-hidden="true">
        {icona}
      </span>
      <span className="flex-1">
        <span className="block font-semibold">{titolo}</span>
        {testo && <span className="block text-piccolo text-inchiostro-2">{testo}</span>}
      </span>
      <IconaAvanti size={18} className="text-inchiostro-3" />
    </>
  );
  const classi = "flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left hover:bg-carta-bassa/60";
  return (
    <li>
      {href ? (
        <Link href={href} className={classi}>
          {contenuto}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={classi}>
          {contenuto}
        </button>
      )}
    </li>
  );
}

function FoglioGusti({ aperto, onChiudi, gusti }: { aperto: boolean; onChiudi: () => void; gusti: Gusti }) {
  const toast = useToast();
  const [g, setG] = useState(gusti);
  const [pending, start] = useTransition();
  return (
    <Sheet
      aperto={aperto}
      onChiudi={onChiudi}
      titolo="I tuoi gusti"
      larghezza={560}
      azioni={
        <Button
          largo
          loading={pending}
          onClick={() =>
            start(async () => {
              const r = await salvaGusti({ generi: g.generi, autori: g.autori, libriAmati: g.libriAmati }).catch(() => ({ ok: false }));
              if (!r.ok) return toast({ testo: "Non riusciamo a salvare. Controlla la connessione.", tipo: "errore" });
              toast({ testo: "Gusti salvati." });
              onChiudi();
            })
          }
        >
          Salva i gusti
        </Button>
      }
    >
      <p className="mb-2 text-piccolo font-semibold">Generi</p>
      <div role="group" aria-label="Generi" className="flex flex-wrap gap-2">
        {GENERI.map((x) => {
          const sel = g.generi.includes(x);
          return (
            <Chip key={x} selezionato={sel} onClick={() => setG({ ...g, generi: sel ? g.generi.filter((y) => y !== x) : [...g.generi, x] })}>
              {x}
            </Chip>
          );
        })}
      </div>
      <div className="mt-6">
        <p className="mb-2 text-piccolo font-semibold">Aggiungi</p>
        <RicercaGusti autori={g.autori} libri={g.libriAmati} onAutori={(autori) => setG({ ...g, autori })} onLibri={(libriAmati) => setG({ ...g, libriAmati })} />
      </div>
    </Sheet>
  );
}

function FoglioObiettivo({ aperto, onChiudi, iniziale }: { aperto: boolean; onChiudi: () => void; iniziale: number }) {
  const toast = useToast();
  const [n, setN] = useState(iniziale);
  const [pending, start] = useTransition();
  return (
    <Sheet
      aperto={aperto}
      onChiudi={onChiudi}
      titolo="Quanti libri vuoi leggere in un anno?"
      azioni={
        <Button
          largo
          loading={pending}
          onClick={() =>
            start(async () => {
              const r = await salvaGusti({ obiettivo: n }).catch(() => ({ ok: false }));
              if (!r.ok) return toast({ testo: "Non riusciamo a salvare. Controlla la connessione.", tipo: "errore" });
              onChiudi();
            })
          }
        >
          Salva l&apos;obiettivo
        </Button>
      }
    >
      <div className="py-4">
        <Stepper valore={n} onCambia={setN} />
        <p className={cx("mt-3 text-center text-inchiostro-2")}>{fraseObiettivo(n)}</p>
      </div>
    </Sheet>
  );
}
