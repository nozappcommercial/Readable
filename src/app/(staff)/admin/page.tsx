import { Suspense } from "react";
import type { Metadata } from "next";
import { richiediRuolo } from "@/core/auth";
import { getCoda, libriPerId } from "@/modules/redazione/queries";
import { libriCitati } from "@/modules/blog/queries";
import { isbnCitati } from "@/modules/blog/html";
import { CorpoArticolo } from "@/modules/blog/components/CorpoArticolo";
import { Approvazioni } from "@/modules/admin/components/Approvazioni";
import { ConfineErrore } from "@/ui/Errore";
import { Annuncio, Skeleton } from "@/ui/Varie";

export const metadata: Metadata = { title: "Approvazioni" };

async function Contenuto() {
  const profilo = await richiediRuolo("admin");
  const coda = await getCoda();
  const tuttiId = [...new Set(coda.flatMap((a) => a.book_ids ?? []))];
  const libri = await libriPerId(tuttiId);
  // L'articolo come lo vedranno i lettori (stessi stili del blog).
  const corpi = Object.fromEntries(
    await Promise.all(
      coda.map(async (a) => {
        const citati = await libriCitati(a.book_ids ?? [], isbnCitati(a.content), profilo.id);
        return [a.id, <CorpoArticolo key={a.id} contenuto={a.content} libri={citati} slug={a.slug} autenticato />] as const;
      }),
    ),
  );
  return <Approvazioni coda={coda} libri={libri} corpi={corpi} />;
}

function Scheletro() {
  return (
    <div className="lg:flex lg:gap-8">
      <Annuncio>Caricamento della coda</Annuncio>
      <div className="flex flex-col gap-2 lg:w-[340px]">
        <Skeleton className="h-8 w-48" />
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-m" />)}
      </div>
      <Skeleton className="mt-6 h-96 flex-1 rounded-lg lg:mt-0" />
    </div>
  );
}

export default function AdminPage() {
  return (
    <ConfineErrore titolo="Non riusciamo a caricare la coda">
      <Suspense fallback={<Scheletro />}>
        <Contenuto />
      </Suspense>
    </ConfineErrore>
  );
}
