import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { impostaToast, richiediUtente } from "@/core/auth";
import { libroPerIsbn } from "@/modules/libro/catalogo";
import { giaInLibreria } from "@/modules/aggiungi/actions";
import { normalizeIsbn } from "@/modules/aggiungi/isbn";
import { Anteprima } from "@/modules/aggiungi/components/Anteprima";
import { ScheletroAnteprima } from "@/modules/aggiungi/components/Scheletri";
import { ConfineErrore } from "@/ui/Errore";
import type { StatoLibro } from "@/ui/Stato";

export const metadata: Metadata = { title: "Anteprima" };

const STATI: StatoLibro[] = ["to_read", "reading", "read", "abandoned"];

async function Contenuto({ params, searchParams }: PageProps<"/aggiungi/[isbn]">) {
  await richiediUtente();
  const { isbn } = await params;
  const { stato } = await searchParams;
  const isbn13 = normalizeIsbn(isbn);
  if (!isbn13) notFound();

  const gia = await giaInLibreria(isbn13);
  if (gia) {
    await impostaToast(`È già nella tua libreria, su "${gia.scaffale}".`);
    redirect(`/libro/${gia.id}`);
  }
  const r = await libroPerIsbn(isbn13);
  if ("errore" in r) {
    if (r.errore === "servizio") throw new Error("servizio");
    notFound();
  }
  const iniziale = STATI.includes(stato as StatoLibro) ? (stato as StatoLibro) : "to_read";
  return <Anteprima libro={r.libro} statoIniziale={iniziale} />;
}

export default function AnteprimaPage(props: PageProps<"/aggiungi/[isbn]">) {
  return (
    <ConfineErrore
      titolo="La ricerca non risponde"
      testo="Google Books e Open Library non rispondono in questo momento. Riprova tra qualche secondo."
      ritorno={{ href: "/libreria", etichetta: "Torna alla libreria" }}
    >
      <Suspense fallback={<ScheletroAnteprima />}>
        <Contenuto {...props} />
      </Suspense>
    </ConfineErrore>
  );
}
