import { Suspense } from "react";
import type { Metadata } from "next";
import { listArticoli } from "@/modules/blog/queries";
import { ModelloLanding } from "@/modules/libro3d/ModelloLanding";
import { ArticleCard } from "@/ui/Articoli";
import { LinkButton } from "@/ui/Button";
import { IconaCodiceBarre, IconaLibreria, IconaRuota } from "@/ui/icone";
import { PublicFooter, PublicHeader } from "@/ui/PublicHeader";
import { BookSpine, Vano } from "@/ui/Scaffale";
import { Card, GoalRing } from "@/ui/Varie";

export const metadata: Metadata = {
  title: { absolute: "Readable · La tua libreria personale, gratis" },
  description:
    "Aggiungi un libro con l'ISBN o il codice a barre, guardalo in 3D e mettilo nel punto esatto dello scaffale. Poi scopri quanto leggi, e cosa leggere dopo.",
};

const finto = (id: string, title: string, autore: string, pagine: number, altezza: number) => ({
  id,
  title,
  authors: [autore],
  page_count: pagine,
  height_cm: altezza,
  cover_url: null,
  cover_thumb_url: null,
});

const DORSI = [
  finto("l1", "Le stagioni del faro", "Irene Valli", 320, 21),
  finto("l2", "Mappe per perdersi", "Tommaso Ferri", 180, 19),
  finto("l3", "Il giardino d'inverno", "Clara Neri", 540, 23),
  finto("l4", "Cento lettere", "Ada Rossi", 260, 20),
  finto("l5", "Sale e ruggine", "Paolo Brera", 410, 22),
  finto("l6", "La casa sul canale", "Marta Gallo", 300, 21),
  finto("l7", "Notti di carta", "Luca Moro", 220, 18),
];

const PASSI = [
  { icona: IconaCodiceBarre, titolo: "Inserisci l'ISBN o scansiona", testo: "Inquadra il codice a barre sul retro, o scrivi le cifre: titolo, autori, pagine e copertina arrivano da soli." },
  { icona: IconaRuota, titolo: "Guardalo da ogni lato", testo: "Il libro compare in 3D: giralo con un dito, guarda il dorso e il retro prima di metterlo via." },
  { icona: IconaLibreria, titolo: "Mettilo dove vuoi tu", testo: "Scegli lo scaffale e il punto esatto tra due dorsi. La tua libreria, in ordine come a casa." },
];

async function UltimiArticoli() {
  const { articoli } = await listArticoli({ limite: 3 }).catch(() => ({ articoli: [] }));
  if (articoli.length === 0) return null;
  return (
    <section aria-labelledby="dal-blog" className="mt-24">
      <div className="flex items-end justify-between gap-4">
        <h2 id="dal-blog" className="font-serif text-[clamp(28px,3vw,40px)] font-semibold leading-tight">Dal blog</h2>
        <LinkButton href="/blog" variante="testo">Tutti gli articoli</LinkButton>
      </div>
      <div className="mt-6 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
        {articoli.map((a) => (
          <ArticleCard key={a.id} articolo={a} />
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto w-full max-w-[1240px] px-[clamp(20px,4vw,64px)] pb-20">
        {/* Hero */}
        <section className="grid items-center gap-10 pt-6 min-[900px]:grid-cols-[1.1fr_1fr] min-[900px]:pt-14">
          <div className="anim-entra">
            <p className="occhiello text-ambra">La tua libreria personale · gratis</p>
            <h1 className="mt-4 font-serif font-semibold leading-[1.04] tracking-[-0.025em]" style={{ fontSize: "clamp(42px, 5.4vw, 76px)" }}>
              Ogni libro che ami, al suo posto.
            </h1>
            <p className="mt-5 max-w-xl text-[18px] leading-[28px] text-inchiostro-2">
              Aggiungi un libro con l&apos;ISBN o il codice a barre, guardalo in 3D e mettilo nel punto esatto dello scaffale. Poi scopri quanto leggi, e cosa leggere dopo.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/login?scheda=registrati">Crea la tua libreria</LinkButton>
              <LinkButton href="/blog" variante="secondario">Leggi il blog</LinkButton>
            </div>
          </div>
          <div aria-hidden="true" className="relative">
            <div className="h-[340px] sm:h-[400px]">
              <ModelloLanding />
            </div>
            <Vano className="-mt-6" altezza={170}>
              {DORSI.map((d) => (
                <BookSpine key={d.id} libro={d} statico scala={0.9} />
              ))}
            </Vano>
          </div>
        </section>

        {/* Come funziona */}
        <section aria-labelledby="come-funziona" className="mt-24">
          <h2 id="come-funziona" className="font-serif text-[clamp(28px,3vw,40px)] font-semibold leading-tight">Come funziona</h2>
          <ol className="mt-8 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
            {PASSI.map((p, i) => {
              const Icona = p.icona;
              return (
                <li key={p.titolo}>
                  <Card className="h-full">
                    <span className="flex size-11 items-center justify-center rounded-full bg-ambra-tenue text-ambra" aria-hidden="true">
                      <Icona />
                    </span>
                    <p className="mt-4 occhiello text-inchiostro-3">Passo {i + 1}</p>
                    <h3 className="mt-1 font-serif text-h3 font-semibold">{p.titolo}</h3>
                    <p className="mt-2 text-inchiostro-2">{p.testo}</p>
                  </Card>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Statistiche d'esempio */}
        <section aria-labelledby="numeri" className="mt-24 grid items-center gap-10 min-[900px]:grid-cols-2">
          <div>
            <h2 id="numeri" className="font-serif text-[clamp(28px,3vw,40px)] font-semibold leading-tight">Quanto leggi, davvero</h2>
            <p className="mt-4 max-w-lg text-[18px] leading-[28px] text-inchiostro-2">
              Registra minuti e pagine dopo aver letto: Readable calcola il resto. Obiettivo dell&apos;anno, mesi migliori, generi che leggi di più.
            </p>
          </div>
          <Card className="flex flex-wrap items-center gap-6">
            <GoalRing letti={14} obiettivo={24} />
            <div className="grid flex-1 grid-cols-2 gap-4">
              {[
                ["3.812", "pagine lette"],
                ["96 h", "di lettura"],
                ["58", "sessioni"],
                ["Gialli", "genere preferito"],
              ].map(([n, t]) => (
                <div key={t}>
                  <p className="font-serif text-[28px] font-semibold leading-none tabular">{n}</p>
                  <p className="mt-1 text-piccolo text-inchiostro-2">{t}</p>
                </div>
              ))}
            </div>
            <p className="w-full text-didascalia text-inchiostro-3">Dati d&apos;esempio</p>
          </Card>
        </section>

        <Suspense>
          <UltimiArticoli />
        </Suspense>

        {/* Chiusura */}
        <section className="mt-24 rounded-xl bg-ambra-tenue px-6 py-14 text-center">
          <h2 className="mx-auto max-w-2xl font-serif text-[clamp(28px,3.4vw,44px)] font-semibold leading-tight">
            Il primo scaffale si riempie con il libro che hai sul comodino.
          </h2>
          <p className="mt-4 text-inchiostro-2">Gratis, senza pubblicità. Funziona su iPhone, Android e computer.</p>
          <LinkButton href="/login?scheda=registrati" className="mt-8">
            Crea la tua libreria
          </LinkButton>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}
