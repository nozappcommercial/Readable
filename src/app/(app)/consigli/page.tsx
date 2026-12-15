import { Suspense } from "react";
import type { Metadata } from "next";
import { richiediUtente } from "@/core/auth";
import { getConsigli } from "@/modules/consigli/queries";
import { ConsigliView } from "@/modules/consigli/components/ConsigliView";
import { ConfineErrore } from "@/ui/Errore";
import { Annuncio, Skeleton } from "@/ui/Varie";

export const metadata: Metadata = { title: "Consigli" };

async function Contenuto() {
  await richiediUtente();
  return <ConsigliView consigli={await getConsigli()} />;
}

function Scheletro() {
  return (
    <div>
      <Annuncio>Caricamento dei consigli</Annuncio>
      <Skeleton className="h-7 w-64" />
      <div className="mt-4 flex gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-[116px] shrink-0">
            <Skeleton className="aspect-[2/3] w-full rounded-[3px_6px_6px_3px]" />
            <Skeleton className="mt-2 h-4 w-28" />
            <Skeleton className="mt-1 h-3 w-20" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-10 h-64 w-full rounded-lg" />
    </div>
  );
}

export default function ConsigliPage() {
  return (
    <>
      <header className="mb-8">
        <h1 className="spazio-angolo font-serif text-h1 font-semibold">Consigli</h1>
      </header>
      <ConfineErrore titolo="Nessun consiglio per ora" testo="Qualcosa non ha funzionato mentre preparavamo i consigli. Riprova tra poco.">
        <Suspense fallback={<Scheletro />}>
          <Contenuto />
        </Suspense>
      </ConfineErrore>
    </>
  );
}
