import { Suspense } from "react";
import type { Metadata } from "next";
import { ETICHETTE_RUOLO, richiediUtente } from "@/core/auth";
import { getGusti } from "@/modules/onboarding/queries";
import { ProfiloView } from "@/modules/profilo/components/ProfiloView";
import { Annuncio, Skeleton } from "@/ui/Varie";
import pacchetto from "../../../../package.json";

export const metadata: Metadata = { title: "Profilo" };

async function Contenuto() {
  const profilo = await richiediUtente();
  const gusti = (await getGusti()) ?? { generi: [], autori: [], libriAmati: [], obiettivo: 24 };
  return (
    <ProfiloView
      nome={profilo.display_name ?? ""}
      ruolo={profilo.role}
      etichettaRuolo={ETICHETTE_RUOLO[profilo.role]}
      gusti={gusti}
      versione={pacchetto.version}
    />
  );
}

function Scheletro() {
  return (
    <div className="mx-auto max-w-[560px]">
      <Annuncio>Caricamento del profilo</Annuncio>
      <div className="mt-6 flex items-center gap-4">
        <Skeleton className="size-[72px] rounded-full" />
        <div className="space-y-2"><Skeleton className="h-7 w-40" /><Skeleton className="h-6 w-20 rounded-full" /></div>
      </div>
      {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="mt-6 h-12 w-full rounded-m" />)}
    </div>
  );
}

export default function ProfiloPage() {
  return (
    <Suspense fallback={<Scheletro />}>
      <Contenuto />
    </Suspense>
  );
}
