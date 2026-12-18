import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { richiediUtente } from "@/core/auth";
import { getDettaglioLibro } from "@/modules/libro/queries";
import { DettaglioLibro } from "@/modules/libro/components/DettaglioLibro";
import { ConfineErrore } from "@/ui/Errore";
import { Annuncio, Skeleton } from "@/ui/Varie";

export const metadata: Metadata = { title: "Libro" };

async function Contenuto({ params }: { params: Promise<{ id: string }> }) {
  await richiediUtente();
  const { id } = await params;
  const dati = await getDettaglioLibro(id);
  if (!dati) notFound();
  return <DettaglioLibro dati={dati} />;
}

function Scheletro() {
  return (
    <div className="-mx-4 -mt-[calc(var(--alto-mobile)+env(safe-area-inset-top))] md:m-0 lg:flex lg:gap-2">
      <Annuncio>Caricamento del libro</Annuncio>
      <div className="flex h-[400px] items-center justify-center bg-carta-bassa md:h-[460px] md:rounded-lg lg:h-[calc(100vh-128px)] lg:w-[45%]" style={{ perspective: 600 }}>
        <Skeleton className="h-[220px] w-[146px]" style={{ transform: "rotateY(24deg)" }} />
      </div>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3 px-5 pt-6 md:px-0 lg:px-10 lg:pt-2">
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="mt-4 h-24 w-full rounded-m" />
        <Skeleton className="h-11 w-56" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    </div>
  );
}

export default function LibroPage(props: PageProps<"/libro/[id]">) {
  return (
    <ConfineErrore
      titolo="Questo libro non si apre"
      testo="Non riusciamo a caricare i dati del libro. Controlla la connessione e riprova."
      ritorno={{ href: "/libreria", etichetta: "Torna alla libreria" }}
    >
      <Suspense fallback={<Scheletro />}>
        <Contenuto params={props.params} />
      </Suspense>
    </ConfineErrore>
  );
}
