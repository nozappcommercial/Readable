import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { richiediRuolo } from "@/core/auth";
import { getArticoloRedazione, libriPerId, nomeProfilo } from "@/modules/redazione/queries";
import { EditorArticolo } from "@/modules/redazione/components/EditorArticolo";
import { ScheletroEditor } from "@/modules/redazione/components/ScheletroEditor";
import { ConfineErrore } from "@/ui/Errore";

export const metadata: Metadata = { title: "Articolo" };

async function Contenuto({ params }: { params: Promise<{ id: string }> }) {
  const profilo = await richiediRuolo("editor", "admin");
  const { id } = await params;
  const articolo = await getArticoloRedazione(id);
  // Non trovato o non proprio (l'admin vede tutto) → 404.
  if (!articolo || (profilo.role !== "admin" && articolo.author_id !== profilo.id)) notFound();
  const [libri, admin] = await Promise.all([libriPerId(articolo.book_ids ?? []), nomeProfilo(articolo.reviewed_by)]);
  return (
    <EditorArticolo
      articolo={articolo}
      libriIniziali={libri}
      autoreId={articolo.author_id ?? profilo.id}
      nota={articolo.status === "rejected" ? { admin, quando: articolo.updated_at } : null}
    />
  );
}

export default function ArticoloRedazionePage(props: PageProps<"/redazione/[id]">) {
  return (
    <ConfineErrore titolo="Non riusciamo a caricare l'articolo" ritorno={{ href: "/redazione", etichetta: "I miei articoli" }}>
      <Suspense fallback={<ScheletroEditor />}>
        <Contenuto params={props.params} />
      </Suspense>
    </ConfineErrore>
  );
}
