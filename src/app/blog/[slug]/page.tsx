import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getArticolo, libriCitati, utenteVeloce } from "@/modules/blog/queries";
import { isbnCitati } from "@/modules/blog/html";
import { VistaArticolo } from "@/modules/blog/components/VistaArticolo";
import { ScheletroCommenti, SezioneCommenti } from "@/modules/blog/components/Commenti";
import { ConfineErrore } from "@/ui/Errore";
import { IconaIndietro } from "@/ui/icone";
import { Annuncio, Skeleton } from "@/ui/Varie";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = await getArticolo(slug).catch(() => null);
  return a ? { title: a.title, description: a.excerpt ?? undefined } : { title: "Articolo" };
}

async function Articolo({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const [a, utente] = await Promise.all([getArticolo(slug), utenteVeloce()]);
  if (!a) notFound();
  const isbn = isbnCitati(a.content);
  const libri = await libriCitati(a.book_ids ?? [], isbn, utente);
  return (
    <>
      <VistaArticolo articolo={a} libri={libri} autenticato={!!utente} />
      <ConfineErrore titolo="I commenti non si sono caricati" testo="Controlla la connessione e riprova.">
        <Suspense fallback={<ScheletroCommenti />}>
          <SezioneCommenti postId={a.id} slug={a.slug} />
        </Suspense>
      </ConfineErrore>
    </>
  );
}

function Scheletro() {
  return (
    <div className="max-w-[680px]">
      <Annuncio>Caricamento dell&apos;articolo</Annuncio>
      <Skeleton className="h-3 w-40" />
      <Skeleton className="mt-4 h-12 w-full" />
      <Skeleton className="mt-2 h-12 w-2/3" />
      {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="mt-4 h-4 w-full" />)}
    </div>
  );
}

export default function ArticoloPage(props: PageProps<"/blog/[slug]">) {
  return (
    <>
      <Link href="/blog" className="-ml-2 mb-6 inline-flex min-h-11 items-center gap-1 rounded-pulsante px-2 font-semibold text-inchiostro-2 hover:text-ambra">
        <IconaIndietro size={20} /> Tutti gli articoli
      </Link>
      <ConfineErrore titolo="Questo articolo non si è caricato" testo="Controlla la connessione e riprova.">
        <Suspense fallback={<Scheletro />}>
          <Articolo {...props} />
        </Suspense>
      </ConfineErrore>
    </>
  );
}
