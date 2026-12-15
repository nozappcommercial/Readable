"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BookCover } from "@/ui/Copertine";
import { IconaAvanti, IconaCerca } from "@/ui/icone";
import { Skeleton } from "@/ui/Varie";
import { anno } from "@/lib/formato";
import { cercaPerTitolo, type RisultatoTitolo } from "../actions";

type Stato = { fase: "vuoto" } | { fase: "cerco" } | { fase: "risultati"; libri: RisultatoTitolo[] } | { fase: "errore" };

/**
 * «Titolo»: si scrive il titolo (anche con l'autore) e compaiono i libri di Google Books con un ISBN.
 * La ricerca parte 350 ms dopo l'ultima lettera, da 3 caratteri; toccare un risultato apre l'anteprima come con l'ISBN.
 */
export function RicercaTitolo({ onScegli }: { onScegli: (isbn13: string) => void }) {
  const [testo, setTesto] = useState("");
  const [stato, setStato] = useState<Stato>({ fase: "vuoto" });
  const ultima = useRef(0);
  const id = useId();

  useEffect(() => {
    const q = testo.trim();
    if (q.length < 3) {
      queueMicrotask(() => setStato({ fase: "vuoto" }));
      return;
    }
    const mia = ++ultima.current;
    queueMicrotask(() => setStato({ fase: "cerco" }));
    const t = setTimeout(async () => {
      const libri = await cercaPerTitolo(q).catch(() => null);
      if (mia !== ultima.current) return;
      setStato(libri ? { fase: "risultati", libri } : { fase: "errore" });
    }, 350);
    return () => clearTimeout(t);
  }, [testo]);

  const annuncio =
    stato.fase === "cerco" ? "Cerco…" : stato.fase === "errore" ? "La ricerca non risponde. Riprova tra poco." : stato.fase === "risultati" ? (stato.libri.length === 0 ? "Nessun libro trovato." : stato.libri.length === 1 ? "1 libro trovato." : `${stato.libri.length} libri trovati.`) : "";

  return (
    <div>
      <label htmlFor={`${id}-campo`} className="mb-1.5 block text-piccolo font-semibold">
        Titolo del libro
      </label>
      <div className="relative">
        <IconaCerca size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-inchiostro-3" />
        <input
          id={`${id}-campo`}
          type="search"
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          aria-describedby={`${id}-aiuto`}
          aria-controls={`${id}-elenco`}
          placeholder="Es. Il nome della rosa"
          className="h-14 w-full rounded-m border-[1.5px] border-linea-forte bg-carta-alta pl-12 pr-4 text-corpo outline-none placeholder:text-inchiostro-3 focus:border-ambra focus:ring-[3px] focus:ring-ambra-tenue"
        />
      </div>
      <p id={`${id}-aiuto`} className="mt-1 text-didascalia text-inchiostro-3">
        Puoi aggiungere l&apos;autore per restringere la ricerca.
      </p>
      <p role="status" className="sr-only">
        {annuncio}
      </p>

      {stato.fase === "cerco" && (
        <ul aria-hidden="true" className="mt-5 flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-3">
              <Skeleton className="h-[60px] w-10" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {stato.fase === "errore" && <p className="mt-5 text-piccolo text-errore">La ricerca non risponde. Riprova tra qualche secondo.</p>}
      {stato.fase === "risultati" && stato.libri.length === 0 && (
        <p className="mt-5 text-piccolo text-inchiostro-2">Nessun libro con questo titolo. Prova con meno parole o aggiungi l&apos;autore.</p>
      )}
      {stato.fase === "risultati" && stato.libri.length > 0 && (
        <ul id={`${id}-elenco`} aria-label="Risultati" className="-mx-2 mt-4 flex flex-col">
          {stato.libri.map((l) => (
            <li key={l.isbn13}>
              <button
                type="button"
                onClick={() => onScegli(l.isbn13)}
                className="flex min-h-[76px] w-full items-center gap-3 rounded-m px-2 py-2 text-left hover:bg-carta-bassa"
              >
                <BookCover
                  libro={{ id: `isbn-${l.isbn13}`, title: l.title, authors: l.authors, cover_url: null, cover_thumb_url: l.cover_thumb_url }}
                  larghezza={40}
                  className="w-10 shrink-0"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{l.title}</span>
                  <span className="block truncate text-piccolo text-inchiostro-2">
                    {[l.authors.join(", "), anno(l.published_date), l.page_count ? `${l.page_count} pagine` : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <IconaAvanti size={18} className="shrink-0 text-inchiostro-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
