"use client";

import Link from "next/link";
import { useState } from "react";
import { LinkButton, cx } from "@/ui/Button";
import { IconaPiu } from "@/ui/icone";
import { EmptyState } from "@/ui/Varie";
import { quandoRelativo } from "@/lib/formato";
import type { ArticoloRedazione, StatoArticolo } from "../types";
import { StatoArticoloBadge } from "./StatoArticoloBadge";

type Scheda = "tutti" | StatoArticolo;
const SCHEDE: { valore: Scheda; etichetta: string }[] = [
  { valore: "tutti", etichetta: "Tutti" },
  { valore: "draft", etichetta: "Bozze" },
  { valore: "submitted", etichetta: "Inviati" },
  { valore: "rejected", etichetta: "Da rivedere" },
  { valore: "published", etichetta: "Pubblicati" },
];

const modificabile = (s: StatoArticolo) => s === "draft" || s === "rejected";

export function ElencoArticoli({ articoli }: { articoli: ArticoloRedazione[] }) {
  const [scheda, setScheda] = useState<Scheda>("tutti");
  const visibili = scheda === "tutti" ? articoli : articoli.filter((a) => a.status === scheda);
  const conta = (s: Scheda) => (s === "tutti" ? articoli.length : articoli.filter((a) => a.status === s).length);

  return (
    <div>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex-1">
          <h1 className="text-[28px] font-semibold leading-[34px] tracking-[-0.01em]">I miei articoli</h1>
          <p className="mt-1 max-w-xl text-piccolo text-inchiostro-2">
            Le bozze sono visibili solo a te. Gli articoli inviati aspettano l&apos;approvazione di un admin.
          </p>
        </div>
        <LinkButton href="/redazione/nuovo" icona={<IconaPiu size={20} />}>
          Nuovo articolo
        </LinkButton>
      </div>

      {articoli.length === 0 ? (
        <EmptyState
          titolo="Il tuo primo articolo"
          testo="Scrivi una bozza: resta privata finché non la invii per l'approvazione."
          azioni={<LinkButton href="/redazione/nuovo">Nuovo articolo</LinkButton>}
        />
      ) : (
        <>
          <div role="tablist" aria-label="Stato degli articoli" className="senza-barra mt-6 flex gap-1 overflow-x-auto border-b border-linea">
            {SCHEDE.map((s) => (
              <button
                key={s.valore}
                type="button"
                role="tab"
                aria-selected={scheda === s.valore}
                aria-controls="tabella-articoli"
                onClick={() => setScheda(s.valore)}
                className={cx(
                  "-mb-px flex h-11 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 text-piccolo font-semibold",
                  scheda === s.valore ? "border-ambra text-inchiostro" : "border-transparent text-inchiostro-2 hover:text-inchiostro",
                )}
              >
                {s.etichetta}
                <span className="tabular text-inchiostro-3">{conta(s.valore)}</span>
              </button>
            ))}
          </div>

          <div id="tabella-articoli" role="tabpanel" className="mt-4">
            {visibili.length === 0 ? (
              <p className="py-8 text-center text-piccolo text-inchiostro-2">Nessun articolo in questa scheda.</p>
            ) : (
              <>
                {/* Card sotto 768 px */}
                <ul className="flex flex-col gap-3 md:hidden">
                  {visibili.map((a) => (
                    <li key={a.id} className="relative rounded-m border border-linea bg-carta-alta p-4">
                      <div className="flex items-start gap-3">
                        <div className="min-w-0 flex-1">
                          <Link href={`/redazione/${a.id}`} className="text-[15px] font-semibold leading-5 after:absolute after:inset-0">
                            {a.title}
                          </Link>
                          <Sommario testo={a.excerpt} />
                        </div>
                        <StatoArticoloBadge stato={a.status} />
                      </div>
                      <p className="mt-2 text-didascalia text-inchiostro-3">
                        {[a.tags[0], quandoRelativo(a.updated_at)].filter(Boolean).join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
                {/* Tabella da 768 px */}
                <div className="hidden overflow-x-auto rounded-m border border-linea bg-carta-alta md:block">
                  <table className="w-full text-left text-piccolo">
                    <thead className="border-b border-linea text-inchiostro-2">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-semibold">Titolo</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Genere</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Stato</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Modificato</th>
                        <th scope="col" className="px-4 py-3"><span className="sr-only">Azioni</span></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-linea">
                      {visibili.map((a) => (
                        <tr key={a.id}>
                          <td className="max-w-[420px] px-4 py-3">
                            <p className="text-[15px] font-semibold leading-5">{a.title}</p>
                            <Sommario testo={a.excerpt} />
                          </td>
                          <td className="px-4 py-3 text-inchiostro-2">{a.tags[0] ?? "—"}</td>
                          <td className="px-4 py-3"><StatoArticoloBadge stato={a.status} /></td>
                          <td className="whitespace-nowrap px-4 py-3 text-inchiostro-2 tabular">{quandoRelativo(a.updated_at)}</td>
                          <td className="px-4 py-3 text-right">
                            <Link href={`/redazione/${a.id}`} className="inline-flex min-h-11 items-center px-2 font-semibold text-ambra hover:underline" aria-label={`${modificabile(a.status) ? "Modifica" : "Apri"} ${a.title}`}>
                              {modificabile(a.status) ? "Modifica" : "Apri"}
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Sommario({ testo }: { testo: string | null }) {
  return testo ? (
    <p className="mt-0.5 line-clamp-1 text-didascalia text-inchiostro-2">{testo}</p>
  ) : (
    <p className="mt-0.5 text-didascalia italic text-inchiostro-3">Senza sommario</p>
  );
}
