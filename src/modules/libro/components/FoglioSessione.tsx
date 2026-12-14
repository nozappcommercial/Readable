"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/ui/Button";
import { TextField } from "@/ui/Campi";
import { BookCover } from "@/ui/Copertine";
import { Sheet } from "@/ui/Modale";
import { useToast } from "@/ui/Toast";
import { oggiIso } from "@/lib/formato";
import type { LibroVisuale } from "../types";
import { registraSessione } from "../actions";

export type LibroSessione = { id: string; libro: Pick<LibroVisuale, "id" | "title" | "authors" | "cover_url" | "cover_thumb_url" | "page_count">; pagina: number; inLettura?: boolean };

/**
 * «Registra una sessione»: Data (oggi), Minuti, Pagine lette (min 1), con l'aiuto
 * «Arrivi a pag. …». Dalle statistiche c'è in più il campo «Libro».
 */
export function FoglioSessione({ aperto, onChiudi, libri, iniziale }: { aperto: boolean; onChiudi: () => void; libri: LibroSessione[]; iniziale?: string }) {
  const toast = useToast();
  const [scelto, setScelto] = useState(iniziale ?? libri[0]?.id ?? "");
  const [data, setData] = useState(oggiIso());
  const [minuti, setMinuti] = useState("");
  const [pagine, setPagine] = useState("");
  const [errori, setErrori] = useState<{ minuti?: string; pagine?: string }>({});
  const [pending, start] = useTransition();
  const rifMinuti = useRef<HTMLInputElement>(null);
  const rifPagine = useRef<HTMLInputElement>(null);
  const voce = libri.find((l) => l.id === scelto);
  const tot = voce?.libro.page_count ?? null;
  const p = Number(pagine) || 0;

  function salva(e: React.FormEvent) {
    e.preventDefault();
    const m = Number(minuti);
    const nuovi: typeof errori = {};
    if (!(m >= 1)) nuovi.minuti = "Inserisci i minuti.";
    if (!(p >= 1)) nuovi.pagine = "Inserisci le pagine lette.";
    else if (tot && voce && voce.pagina + p > tot) nuovi.pagine = "Supera le pagine del libro: controlla il numero.";
    setErrori(nuovi);
    if (nuovi.minuti) return rifMinuti.current?.focus();
    if (nuovi.pagine) return rifPagine.current?.focus();
    start(async () => {
      const r = await registraSessione({ libroUtenteId: scelto, data, minuti: m, pagine: p });
      if (!r.ok) {
        toast({ testo: r.errore, tipo: "errore" });
        return;
      }
      toast({ testo: "Sessione salvata." });
      setMinuti("");
      setPagine("");
      onChiudi();
    });
  }

  return (
    <Sheet aperto={aperto} onChiudi={onChiudi} titolo="Registra una sessione">
      <form onSubmit={salva} noValidate className="flex flex-col gap-4">
        {libri.length > 1 || !iniziale ? (
          <div>
            <label htmlFor="sessione-libro" className="mb-1.5 block text-piccolo font-semibold">
              Libro
            </label>
            <select
              id="sessione-libro"
              value={scelto}
              onChange={(e) => setScelto(e.target.value)}
              className="h-12 w-full rounded-m border-[1.5px] border-linea-forte bg-carta-alta px-3 outline-none focus:border-ambra focus:ring-[3px] focus:ring-ambra-tenue"
            >
              {libri.some((l) => l.inLettura) && (
                <optgroup label="Sto leggendo">
                  {libri.filter((l) => l.inLettura).map((l) => (
                    <option key={l.id} value={l.id}>{l.libro.title}</option>
                  ))}
                </optgroup>
              )}
              <optgroup label={libri.some((l) => l.inLettura) ? "Altri libri" : "I tuoi libri"}>
                {libri.filter((l) => !l.inLettura).map((l) => (
                  <option key={l.id} value={l.id}>{l.libro.title}</option>
                ))}
              </optgroup>
            </select>
          </div>
        ) : null}
        {voce && (
          <div className="flex items-center gap-3 rounded-m bg-carta-bassa p-3">
            <BookCover libro={voce.libro} larghezza={40} className="w-10 shrink-0" />
            <div className="min-w-0">
              <p className="truncate font-serif font-semibold">{voce.libro.title}</p>
              {tot ? <p className="text-didascalia text-inchiostro-2 tabular">pag. {voce.pagina} di {tot}</p> : null}
            </div>
          </div>
        )}
        <TextField etichetta="Data" type="date" value={data} max={oggiIso()} onChange={(e) => setData(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            ref={rifMinuti}
            etichetta="Minuti"
            type="number"
            inputMode="numeric"
            min={1}
            value={minuti}
            onChange={(e) => setMinuti(e.target.value)}
            errore={errori.minuti}
          />
          <TextField
            ref={rifPagine}
            etichetta="Pagine lette"
            type="number"
            inputMode="numeric"
            min={1}
            value={pagine}
            onChange={(e) => setPagine(e.target.value)}
            errore={errori.pagine}
            aiuto={voce && p > 0 ? `Arrivi a pag. ${voce.pagina + p}` : undefined}
          />
        </div>
        <Button type="submit" largo loading={pending} className="mt-2">
          Salva sessione
        </Button>
      </form>
    </Sheet>
  );
}
