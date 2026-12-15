import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { richiediRuolo } from "@/core/auth";
import { VistaArticolo } from "@/modules/blog/components/VistaArticolo";
import { modello } from "@/modules/blog/modelli";
import { IconaIndietro } from "@/ui/icone";

export const metadata: Metadata = { title: "Modello di articolo", robots: { index: false } };

async function Modello({ params }: PageProps<"/blog/modello/[tipo]">) {
  await richiediRuolo("editor", "admin");
  const { tipo } = await params;
  const m = modello(tipo);
  if (!m) notFound();
  return (
    <>
      <p role="note" className="mb-6 rounded-m bg-daleggere-tenue p-3 text-piccolo text-daleggere">
        Modello «{m.nome}»: {m.descrizione} Non è pubblicato.
      </p>
      <VistaArticolo articolo={m.articolo} libri={m.libri} autenticato />
    </>
  );
}

export default function ModelloPage(props: PageProps<"/blog/modello/[tipo]">) {
  return (
    <>
      <Link href="/blog/modello" className="-ml-2 mb-6 inline-flex min-h-11 items-center gap-1 rounded-pulsante px-2 font-semibold text-inchiostro-2 hover:text-ambra">
        <IconaIndietro size={20} /> Tutti i modelli
      </Link>
      <Suspense>
        <Modello {...props} />
      </Suspense>
    </>
  );
}
