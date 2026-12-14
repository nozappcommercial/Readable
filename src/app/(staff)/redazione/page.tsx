import { Suspense } from "react";
import type { Metadata } from "next";
import { richiediRuolo } from "@/core/auth";
import { getMieiArticoli } from "@/modules/redazione/queries";
import { ElencoArticoli } from "@/modules/redazione/components/ElencoArticoli";
import { ConfineErrore } from "@/ui/Errore";
import { Annuncio, Skeleton } from "@/ui/Varie";

export const metadata: Metadata = { title: "I miei articoli" };

async function Contenuto() {
  const profilo = await richiediRuolo("editor", "admin");
  return <ElencoArticoli articoli={await getMieiArticoli(profilo.id)} />;
}

function Scheletro() {
  return (
    <div>
      <Annuncio>Caricamento degli articoli</Annuncio>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-2 h-4 w-96 max-w-full" />
      <div className="mt-8 flex flex-col gap-2">
        {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full rounded-m" />)}
      </div>
    </div>
  );
}

export default function RedazionePage() {
  return (
    <ConfineErrore titolo="Non riusciamo a caricare i tuoi articoli">
      <Suspense fallback={<Scheletro />}>
        <Contenuto />
      </Suspense>
    </ConfineErrore>
  );
}
