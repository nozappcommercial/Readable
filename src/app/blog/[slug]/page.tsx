import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getArticolo, libriCitati, utenteVeloce } from "@/modules/blog/queries";
import { isbnCitati } from "@/modules/blog/html";
import { CorpoArticolo } from "@/modules/blog/components/CorpoArticolo";
import { LibroCitatoCard } from "@/modules/blog/components/LibroCitatoCard";
import { ConfineErrore } from "@/ui/Errore";
import { IconaIndietro } from "@/ui/icone";
import { Annuncio, Skeleton } from "@/ui/Varie";
import { dataLunga, minutiDiLettura } from "@/lib/formato";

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
  const genere = a.tags[0];

  return (
    <article>
      <header className="max-w-[880px]">
        <p className="occhiello text-ambra">
          {[genere, `${minutiDiLettura(a.content)} minuti di lettura`].filter(Boolean).join(" · ")}
        </p>
        <h1 className="mt-3 font-serif font-semibold leading-[1.08] tracking-[-0.02em]" style={{ fontSize: "clamp(36px, 4.6vw, 60px)" }}>
          {a.title}
        </h1>
        {a.excerpt && <p className="mt-4 font-serif text-[21px] leading-[32px] text-inchiostro-2">{a.excerpt}</p>}
        <p className="mt-4 text-piccolo text-inchiostro-3">
          {[a.author_name, dataLunga(a.published_at)].filter(Boolean).join(" · ")}
        </p>
      </header>
      {a.cover_url && (
        <div className="relative mt-8 aspect-[16/7] overflow-hidden rounded-lg bg-carta-bassa">
          <Image src={a.cover_url} alt={a.title} fill priority sizes="(min-width: 1180px) 1180px, 100vw" className="object-cover" />
        </div>
      )}
      <div className="mt-10 flex flex-wrap gap-12">
        <div className="min-w-0 flex-[999_1_560px]">
          <CorpoArticolo contenuto={a.content} libri={libri} slug={a.slug} autenticato={!!utente} />
        </div>
        {libri.length > 0 && (
          <aside aria-labelledby="libri-citati" className="flex-[1_1_300px] lg:sticky lg:top-6 lg:self-start">
            <h2 id="libri-citati" className="font-serif text-h3 font-semibold">Libri citati</h2>
            <div className="mt-4 flex flex-col gap-3">
              {libri.map((l) => (
                <LibroCitatoCard key={l.id} libro={l} slug={a.slug} autenticato={!!utente} />
              ))}
            </div>
          </aside>
        )}
      </div>
    </article>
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
      <Link href="/blog" className="-ml-2 mb-6 inline-flex min-h-11 items-center gap-1 rounded-m px-2 font-semibold text-inchiostro-2 hover:text-ambra">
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
