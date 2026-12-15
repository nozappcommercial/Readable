import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { generiPubblicati, listArticoli, PER_PAGINA } from "@/modules/blog/queries";
import { FiltriBlog } from "@/modules/blog/components/FiltriBlog";
import { ArticleCard, ArticleRow } from "@/ui/Articoli";
import { LinkButton, classiBottone } from "@/ui/Button";
import { ConfineErrore } from "@/ui/Errore";
import { Annuncio, EmptyState, Skeleton } from "@/ui/Varie";

export const metadata: Metadata = {
  title: "Blog",
  description: "Articoli, consigli di lettura e libri da scoprire, dalla redazione di Readable.",
};

async function Filtri() {
  const generi = await generiPubblicati();
  return generi.length ? <FiltriBlog generi={generi} /> : null;
}

async function Elenco({ searchParams }: PageProps<"/blog">) {
  const { genere, pagina } = await searchParams;
  const g = typeof genere === "string" && genere ? genere : null;
  const n = Math.max(1, Math.min(20, Number(pagina) || 1));
  const { articoli, altri } = await listArticoli({ genere: g, limite: PER_PAGINA * n });

  if (articoli.length === 0) {
    return g ? (
      <EmptyState
        titolo={`Ancora nessun articolo su ${g}`}
        testo="La redazione ci sta lavorando. Intanto, ecco tutto il resto."
        azioni={<LinkButton href="/blog">Mostra tutti gli articoli</LinkButton>}
      />
    ) : (
      <EmptyState titolo="Il blog sta per aprire" testo="I primi articoli arrivano a breve." />
    );
  }

  const [primo, ...resto] = articoli;
  const p = new URLSearchParams();
  if (g) p.set("genere", g);
  p.set("pagina", String(n + 1));
  return (
    <div key={g ?? "tutti"} className="anim-dissolvi">
      <ArticleCard articolo={primo} grande />
      {resto.length > 0 && (
        <div className="mt-4 divide-y divide-linea md:mt-6 md:grid md:grid-cols-[repeat(auto-fit,minmax(320px,1fr))] md:gap-6 md:divide-y-0">
          {resto.map((a) => (
            <div key={a.id}>
              <div className="md:hidden">
                <ArticleRow articolo={a} />
              </div>
              <ArticleCard articolo={a} className="hidden md:block" />
            </div>
          ))}
        </div>
      )}
      {altri && (
        <div className="mt-8 flex justify-center">
          <Link href={`/blog?${p}`} scroll={false} className={classiBottone("secondario")}>
            Carica altri articoli
          </Link>
        </div>
      )}
    </div>
  );
}

function Scheletro() {
  return (
    <div>
      <Annuncio>Caricamento degli articoli</Annuncio>
      <Skeleton className="aspect-[16/8] w-full rounded-lg" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-4 py-4">
          <Skeleton className="h-[112px] w-24 rounded-m" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function BlogPage(props: PageProps<"/blog">) {
  return (
    <>
      <header className="mb-5">
        <h1 className="spazio-angolo font-serif text-h1 font-semibold">Blog</h1>
        <p className="mt-1 text-inchiostro-2">Dalla redazione di Readable</p>
      </header>
      <ConfineErrore
        titolo="Il blog non si è caricato"
        testo="Controlla la connessione e riprova. Gli articoli che hai già aperto restano leggibili offline."
      >
        <Suspense fallback={<div className="h-11" />}>
          <Filtri />
        </Suspense>
        <div className="mt-6">
          <Suspense fallback={<Scheletro />}>
            <Elenco {...props} />
          </Suspense>
        </div>
      </ConfineErrore>
    </>
  );
}
