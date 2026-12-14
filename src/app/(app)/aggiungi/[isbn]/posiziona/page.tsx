import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { impostaToast, richiediUtente } from "@/core/auth";
import { libroPerIsbn } from "@/modules/libro/catalogo";
import { giaInLibreria } from "@/modules/aggiungi/actions";
import { normalizeIsbn } from "@/modules/aggiungi/isbn";
import { getScaffaliPerPosizionare } from "@/modules/aggiungi/queries";
import { Posizionamento } from "@/modules/aggiungi/components/Posizionamento";
import { ConfineErrore } from "@/ui/Errore";
import { Annuncio } from "@/ui/Varie";
import type { StatoLibro } from "@/ui/Stato";

export const metadata: Metadata = { title: "Scegli il suo posto" };

const STATI: StatoLibro[] = ["to_read", "reading", "read", "abandoned"];

async function Contenuto({ params, searchParams }: PageProps<"/aggiungi/[isbn]/posiziona">) {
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
  const [r, { scaffali, ultimoUsato }] = await Promise.all([libroPerIsbn(isbn13), getScaffaliPerPosizionare()]);
  if ("errore" in r) notFound();
  if (scaffali.length === 0) throw new Error("nessuno scaffale");
  const iniziale = scaffali.some((s) => s.id === ultimoUsato) ? ultimoUsato! : scaffali[0].id;
  return (
    <Posizionamento
      libro={r.libro}
      scaffali={scaffali}
      iniziale={iniziale}
      modalita={{ tipo: "aggiungi", bookId: r.libro.id, stato: STATI.includes(stato as StatoLibro) ? (stato as StatoLibro) : "to_read" }}
    />
  );
}

export default function PosizionaPage(props: PageProps<"/aggiungi/[isbn]/posiziona">) {
  return (
    <ConfineErrore titolo="Non riusciamo ad aprire gli scaffali" testo="Controlla la connessione e riprova." ritorno={{ href: "/libreria", etichetta: "Torna alla libreria" }}>
      <Suspense fallback={<Annuncio>Caricamento degli scaffali</Annuncio>}>
        <Contenuto {...props} />
      </Suspense>
    </ConfineErrore>
  );
}
