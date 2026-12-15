import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { richiediRuolo } from "@/core/auth";
import { MODELLI } from "@/modules/blog/modelli";
import { IconaAvanti } from "@/ui/icone";

export const metadata: Metadata = { title: "Modelli di articolo", robots: { index: false } };

async function Elenco() {
  await richiediRuolo("editor", "admin");
  return (
    <ul className="mt-6 divide-y divide-linea overflow-hidden rounded-lg border border-linea bg-carta-alta">
      {MODELLI.map((m) => (
        <li key={m.tipo}>
          <Link href={`/blog/modello/${m.tipo}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-carta-bassa">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{m.nome}</span>
              <span className="block text-piccolo text-inchiostro-2">{m.descrizione}</span>
            </span>
            <IconaAvanti size={18} className="shrink-0 text-inchiostro-3" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Solo redazione: modelli di articolo per controllare impaginazione e spazi in tutti i temi. */
export default function ModelliPage() {
  return (
    <div className="max-w-[680px]">
      <h1 className="font-serif text-h1 font-semibold">Modelli di articolo</h1>
      <p className="mt-1 text-piccolo text-inchiostro-2">Pagine di prova per la redazione: non sono pubblicate e non compaiono nel blog.</p>
      <Suspense>
        <Elenco />
      </Suspense>
    </div>
  );
}
