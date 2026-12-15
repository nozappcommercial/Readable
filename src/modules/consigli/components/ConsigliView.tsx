import Link from "next/link";
import { ArticleCard } from "@/ui/Articoli";
import { LinkButton } from "@/ui/Button";
import { IconaLampadina } from "@/ui/icone";
import { Card, EmptyState } from "@/ui/Varie";
import { CopertinaRemota } from "./CopertinaRemota";
import type { Consigli } from "../queries";

export function ConsigliView({ consigli }: { consigli: Consigli }) {
  if (consigli.tipo === "senza_gusti") {
    return (
      <EmptyState
        titolo="Dicci cosa ti piace"
        testo="Hai saltato i gusti all'inizio. Scegli qualche genere e un paio di autori: i consigli arrivano subito."
        azioni={<LinkButton href="/onboarding">Scegli i tuoi gusti</LinkButton>}
      />
    );
  }
  const { libri, articoli, generi } = consigli;
  return (
    <div className="anim-entra flex flex-col gap-10">
      {generi.length > 0 && <p className="-mt-8 text-piccolo text-inchiostro-2">Scelti dai tuoi gusti: {generi.join(", ")}</p>}
      <section aria-labelledby="dai-tuoi-autori">
        <h2 id="dai-tuoi-autori" className="font-serif text-h2 font-semibold">Dai tuoi autori preferiti</h2>
        {libri.length === 0 ? (
          <EmptyState livello={3} titolo="Ancora niente da consigliarti" testo="Aggiungi qualche autore preferito: è da lì che partiamo." className="py-6" azioni={<LinkButton href="/profilo#gusti" variante="secondario">Aggiungi autori</LinkButton>} />
        ) : (
          // Schede strette (116–128 px): le copertine di Google Books sono miniature di circa 128 px e più grandi si vedono sgranate.
          <ul
            tabIndex={0}
            aria-label="Libri consigliati, scorri in orizzontale"
            className="senza-barra -mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 md:-mx-12 md:scroll-px-12 md:px-12 lg:mx-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(116px,128px))] lg:gap-x-6 lg:gap-y-8 lg:overflow-visible lg:px-0"
          >
            {libri.map((l) => (
              <li key={l.isbn13} className="relative flex w-[116px] shrink-0 snap-start flex-col lg:w-auto">
                <Link href={`/aggiungi/${l.isbn13}`} className="group block">
                  <CopertinaRemota libro={l} />
                  <p className="mt-2 line-clamp-2 font-serif text-[15px] font-semibold leading-snug group-hover:text-ambra">{l.title}</p>
                  <p className="truncate text-didascalia text-inchiostro-2">{l.authors.join(", ")}</p>
                </Link>
                <p className="mb-2 mt-1.5 flex gap-1.5 text-didascalia text-inchiostro-2">
                  <IconaLampadina size={16} className="shrink-0 text-ambra" />
                  {l.perche}
                </p>
                <LinkButton href={`/aggiungi/${l.isbn13}?stato=to_read`} variante="secondario" piccolo largo className="mt-auto" aria-label={`Aggiungi ${l.title}`}>
                  Aggiungi
                </LinkButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      {articoli.length > 0 && (
        <section aria-labelledby="dal-blog">
          <h2 id="dal-blog" className="font-serif text-h2 font-semibold">Dal blog, sui generi che ami</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {articoli.map((a) => (
              <ArticleCard key={a.articolo.id} articolo={a.articolo} perche={a.perche} />
            ))}
          </div>
        </section>
      )}

      <Card className="flex flex-col items-start gap-2 bg-ambra-tenue">
        <h2 className="font-serif text-h3 font-semibold">I consigli non ti somigliano?</h2>
        <Link href="/profilo#gusti" className="inline-flex min-h-11 items-center font-semibold text-ambra hover:underline">
          Aggiorna generi e autori preferiti
        </Link>
      </Card>
    </div>
  );
}
