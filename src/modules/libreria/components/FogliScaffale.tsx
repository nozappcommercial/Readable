"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/ui/Button";
import { TextField } from "@/ui/Campi";
import { IconaPiu, IconaSpunta } from "@/ui/icone";
import { Sheet } from "@/ui/Modale";
import { cx } from "@/ui/Button";
import { creaScaffale, rinominaScaffale } from "../actions";

/** Foglio «Nuovo scaffale» (o «Rinomina»): nome max 40 caratteri. */
export function FoglioNomeScaffale({
  aperto,
  onChiudi,
  onCreato,
  rinomina,
}: {
  aperto: boolean;
  onChiudi: () => void;
  onCreato?: (id: string, nome: string) => void;
  rinomina?: { id: string; nome: string };
}) {
  const [nome, setNome] = useState(rinomina?.nome ?? "");
  const [errore, setErrore] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const campo = useRef<HTMLInputElement>(null);

  function invia(e: React.FormEvent) {
    e.preventDefault();
    const n = nome.trim();
    if (!n) {
      setErrore("Dai un nome allo scaffale.");
      campo.current?.focus();
      return;
    }
    start(async () => {
      const esito = rinomina ? await rinominaScaffale(rinomina.id, n) : await creaScaffale(n);
      if (!esito.ok) {
        setErrore(esito.errore);
        campo.current?.focus();
        return;
      }
      setNome("");
      setErrore(null);
      onCreato?.("id" in esito ? (esito.id as string) : rinomina!.id, n);
      onChiudi();
    });
  }

  return (
    <Sheet aperto={aperto} onChiudi={onChiudi} titolo={rinomina ? `Rinomina ${rinomina.nome}` : "Nuovo scaffale"} focusIniziale={campo}>
      <form onSubmit={invia} noValidate>
        <TextField
          ref={campo}
          etichetta="Nome dello scaffale"
          value={nome}
          maxLength={40}
          onChange={(e) => {
            setNome(e.target.value);
            if (errore) setErrore(null);
          }}
          errore={errore}
          aiuto={`Puoi cambiarlo quando vuoi. ${nome.length} di 40 caratteri.`}
          autoComplete="off"
        />
        <Button type="submit" largo loading={pending} className="mt-6">
          {rinomina ? "Salva il nome" : "Crea scaffale"}
        </Button>
      </form>
    </Sheet>
  );
}

/** Foglio «Sposta su un altro scaffale»: poi si sceglie la posizione (§10.2, modalità spostamento). */
export function FoglioSpostaScaffale({
  aperto,
  onChiudi,
  libroUtenteId,
  scaffali,
  attuale,
}: {
  aperto: boolean;
  onChiudi: () => void;
  libroUtenteId: string;
  scaffali: { id: string; name: string; conta: number }[];
  attuale: string | null;
}) {
  const router = useRouter();
  const [scelto, setScelto] = useState<string>(scaffali.find((s) => s.id !== attuale)?.id ?? attuale ?? "");
  const [nuovo, setNuovo] = useState(false);
  const [extra, setExtra] = useState<{ id: string; name: string; conta: number }[]>([]);
  const tutti = [...scaffali, ...extra];

  return (
    <>
      <Sheet
        aperto={aperto && !nuovo}
        onChiudi={onChiudi}
        titolo="Sposta su un altro scaffale"
        azioni={
          <Button largo disabled={!scelto} onClick={() => router.push(`/libro/${libroUtenteId}/sposta?scaffale=${scelto}`)}>
            Sposta e scegli la posizione
          </Button>
        }
      >
        <div role="radiogroup" aria-label="Scaffali" className="flex flex-col gap-1">
          {tutti.map((s) => {
            const sel = s.id === scelto;
            return (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={sel}
                onClick={() => setScelto(s.id)}
                className={cx(
                  "flex min-h-14 items-center gap-3 rounded-m border-[1.5px] px-4 text-left",
                  sel ? "border-ambra bg-ambra-tenue" : "border-linea hover:border-linea-forte",
                )}
              >
                <span className={cx("flex size-5 items-center justify-center rounded-full border-2", sel ? "border-ambra bg-ambra text-su-ambra" : "border-linea-forte")}>
                  {sel && <IconaSpunta size={12} strokeWidth={3} />}
                </span>
                <span className="flex-1 font-semibold">
                  {s.name}
                  {s.id === attuale && <span className="ml-2 text-didascalia font-normal text-inchiostro-3">(attuale)</span>}
                </span>
                <span className="tabular text-piccolo text-inchiostro-3">{s.conta === 1 ? "1 libro" : `${s.conta} libri`}</span>
              </button>
            );
          })}
          <button type="button" onClick={() => setNuovo(true)} className="flex min-h-14 items-center gap-3 rounded-m px-4 font-semibold text-ambra hover:bg-carta-bassa">
            <IconaPiu size={20} />
            Nuovo scaffale
          </button>
        </div>
      </Sheet>
      <FoglioNomeScaffale
        aperto={nuovo}
        onChiudi={() => setNuovo(false)}
        onCreato={(id, name) => {
          setExtra((e) => [...e, { id, name, conta: 0 }]);
          setScelto(id);
        }}
      />
    </>
  );
}
