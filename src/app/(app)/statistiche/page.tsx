import { Suspense } from "react";
import type { Metadata } from "next";
import { richiediUtente } from "@/core/auth";
import { oggiIso } from "@/lib/formato";
import { getDatiStatistiche } from "@/modules/statistiche/queries";
import { getLibriPerSessione } from "@/modules/libro/queries";
import { StatsView } from "@/modules/statistiche/components/StatsView";
import { ConfineErrore } from "@/ui/Errore";
import { Annuncio, Skeleton } from "@/ui/Varie";

export const metadata: Metadata = { title: "Statistiche" };

async function Statistiche() {
  await richiediUtente();
  const [dati, libri] = await Promise.all([getDatiStatistiche(), getLibriPerSessione()]);
  return <StatsView dati={dati} oggi={oggiIso()} libriSessione={libri} />;
}

function Scheletro() {
  return (
    <div>
      <Annuncio>Caricamento delle statistiche</Annuncio>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-2 h-4 w-56" />
      <Skeleton className="mt-5 h-[52px] w-full max-w-md rounded-gruppo" />
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <div className="flex items-center gap-5 rounded-lg border border-linea p-5 lg:col-span-4">
          <Skeleton className="size-[132px] rounded-full" />
          <div className="flex-1 space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-6 w-32" /></div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:col-span-8">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-lg" />)}
        </div>
        <Skeleton className="h-72 rounded-lg lg:col-span-12" />
      </div>
    </div>
  );
}

export default function StatistichePage() {
  return (
    <ConfineErrore titolo="Non riusciamo a fare i conti" testo="Le tue sessioni sono salvate, ma ora non riusciamo a caricarle. Riprova tra poco.">
      <Suspense fallback={<Scheletro />}>
        <Statistiche />
      </Suspense>
    </ConfineErrore>
  );
}
