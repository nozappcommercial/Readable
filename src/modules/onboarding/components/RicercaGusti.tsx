"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/ui/Button";
import { ChipRimovibile } from "@/ui/Chip";
import { IconaCerca, IconaPiu, IconaProfilo, IconaSpunta } from "@/ui/icone";
import { Skeleton } from "@/ui/Varie";
import { cercaAutoriLibri } from "../actions";
import type { LibroAmato, RisultatiRicerca } from "../types";

/**
 * «Cerca un autore o un titolo» (debounce 300 ms, min 2 caratteri). Gli autori scelti
 * diventano chip rimovibili; i libri amati diventano una spunta verde (aria-pressed).
 */
export function RicercaGusti({
  autori,
  libri,
  onAutori,
  onLibri,
}: {
  autori: string[];
  libri: LibroAmato[];
  onAutori: (a: string[]) => void;
  onLibri: (l: LibroAmato[]) => void;
}) {
  const [q, setQ] = useState("");
  const [risultati, setRisultati] = useState<RisultatiRicerca | null>(null);
  const [cerco, setCerco] = useState(false);
  const turno = useRef(0);
  const id = useId();

  useEffect(() => {
    const testo = q.trim();
    if (testo.length < 2) {
      queueMicrotask(() => {
        setRisultati(null);
        setCerco(false);
      });
      return;
    }
    const mio = ++turno.current;
    queueMicrotask(() => setCerco(true));
    const t = setTimeout(async () => {
      const r = await cercaAutoriLibri(testo).catch(() => ({ autori: [], libri: [] }));
      if (mio !== turno.current) return;
      setRisultati(r);
      setCerco(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const chiave = (l: LibroAmato) => l.isbn13 ?? `${l.title}|${l.authors[0] ?? ""}`;
  const amato = (l: LibroAmato) => libri.some((x) => chiave(x) === chiave(l));

  return (
    <div>
      {autori.length > 0 && (
        <div className="mb-4">
          <p className="mb-2 text-piccolo font-semibold">Autori preferiti</p>
          <div className="flex flex-wrap gap-2">
            {autori.map((a) => (
              <ChipRimovibile key={a} testo={a} onRimuovi={() => onAutori(autori.filter((x) => x !== a))} />
            ))}
          </div>
        </div>
      )}
      {libri.length > 0 && (
        <p className="mb-4 text-piccolo text-inchiostro-2">
          Libri amati: <span className="font-semibold text-inchiostro">{libri.map((l) => l.title).join(", ")}</span>
        </p>
      )}
      <label htmlFor={id} className="sr-only">
        Cerca un autore o un titolo
      </label>
      <div className="relative">
        <IconaCerca size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-inchiostro-3" />
        <input
          id={id}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cerca un autore o un titolo"
          autoComplete="off"
          className="h-12 w-full rounded-m border-[1.5px] border-linea-forte bg-carta-alta pl-12 pr-4 outline-none focus:border-ambra focus:ring-[3px] focus:ring-ambra-tenue"
        />
      </div>

      <div className="mt-3" aria-live="polite">
        {cerco ? (
          <>
            <p role="status" className="text-piccolo text-inchiostro-2">Cerco &quot;{q.trim()}&quot;…</p>
            <div className="mt-2 flex flex-col gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 py-1">
                  <Skeleton className="h-12 w-8" />
                  <div className="flex-1 space-y-1.5"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/3" /></div>
                </div>
              ))}
            </div>
          </>
        ) : risultati && risultati.autori.length === 0 && risultati.libri.length === 0 ? (
          <p className="text-piccolo text-inchiostro-2">
            Nessun risultato per &quot;{q.trim()}&quot;. Prova con il cognome dell&apos;autore o con una parola del titolo.
          </p>
        ) : risultati ? (
          <ul className="divide-y divide-linea">
            {risultati.autori.map((a) => {
              const scelto = autori.includes(a);
              return (
                <li key={`a-${a}`}>
                  <button
                    type="button"
                    aria-pressed={scelto}
                    aria-label={scelto ? `Rimuovi ${a} dagli autori preferiti` : `Aggiungi ${a} agli autori preferiti`}
                    onClick={() => onAutori(scelto ? autori.filter((x) => x !== a) : [...autori, a])}
                    className="flex min-h-14 w-full items-center gap-3 py-2 text-left"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-carta-bassa text-inchiostro-2" aria-hidden="true">
                      <IconaProfilo size={20} />
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold">{a}</span>
                      <span className="block text-didascalia text-inchiostro-3">Autore</span>
                    </span>
                    <Segno attivo={scelto} />
                  </button>
                </li>
              );
            })}
            {risultati.libri.map((l) => {
              const scelto = amato(l);
              return (
                <li key={`l-${chiave(l)}`}>
                  <button
                    type="button"
                    aria-pressed={scelto}
                    aria-label={`Aggiungi ${l.title} ai libri amati`}
                    onClick={() => onLibri(scelto ? libri.filter((x) => chiave(x) !== chiave(l)) : [...libri, l])}
                    className="flex min-h-14 w-full items-center gap-3 py-2 text-left"
                  >
                    <span className="relative h-12 w-8 shrink-0 overflow-hidden rounded-[2px_4px_4px_2px] bg-carta-bassa" aria-hidden="true">
                      {l.cover_thumb_url && <Image src={l.cover_thumb_url} alt="" fill sizes="32px" className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{l.title}</span>
                      <span className="block truncate text-didascalia text-inchiostro-3">{l.authors.join(", ") || "Libro"}</span>
                    </span>
                    <Segno attivo={scelto} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

function Segno({ attivo }: { attivo: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "flex size-9 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-[120ms]",
        attivo ? "border-letto bg-letto text-carta-alta" : "border-linea-forte text-inchiostro-2",
      )}
    >
      {attivo ? <IconaSpunta size={18} /> : <IconaPiu size={18} />}
    </span>
  );
}
