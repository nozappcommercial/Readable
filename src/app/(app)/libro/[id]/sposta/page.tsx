import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { richiediUtente } from "@/core/auth";
import { getDettaglioLibro } from "@/modules/libro/queries";
import { getScaffaliPerPosizionare } from "@/modules/aggiungi/queries";
import { Posizionamento } from "@/modules/aggiungi/components/Posizionamento";
import { ConfineErrore } from "@/ui/Errore";
import { Annuncio } from "@/ui/Varie";

export const metadata: Metadata = { title: "Scegli il suo posto" };

/** §10.2 in modalità spostamento: il libro esiste già, si sceglie solo il posto. */
async function Contenuto({ params, searchParams }: PageProps<"/libro/[id]/sposta">) {
  await richiediUtente();
  const { id } = await params;
  const { scaffale } = await searchParams;
  const [dati, { scaffali }] = await Promise.all([getDettaglioLibro(id), getScaffaliPerPosizionare()]);
  if (!dati) notFound();
  const iniziale = scaffali.some((s) => s.id === scaffale) ? String(scaffale) : (dati.shelf_id ?? scaffali[0].id);
  return <Posizionamento libro={dati.book} scaffali={scaffali} iniziale={iniziale} modalita={{ tipo: "sposta", libroUtenteId: id }} />;
}

export default function SpostaPage(props: PageProps<"/libro/[id]/sposta">) {
  return (
    <ConfineErrore titolo="Non riusciamo ad aprire gli scaffali" testo="Controlla la connessione e riprova." ritorno={{ href: "/libreria", etichetta: "Torna alla libreria" }}>
      <Suspense fallback={<Annuncio>Caricamento degli scaffali</Annuncio>}>
        <Contenuto {...props} />
      </Suspense>
    </ConfineErrore>
  );
}
