import Image from "next/image";
import { dataLunga, tempoDiLettura } from "@/lib/formato";
import type { Articolo, LibroCitato } from "../types";
import { CorpoArticolo } from "./CorpoArticolo";
import { LibroCitatoCard } from "./LibroCitatoCard";

/** Pagina di un articolo: intestazione, copertina 16:7, testo e colonna «Libri citati». Usata dal blog e dai modelli di prova. */
export function VistaArticolo({ articolo: a, libri, autenticato }: { articolo: Articolo; libri: LibroCitato[]; autenticato: boolean }) {
  const genere = a.tags[0];
  return (
    <article>
      <header className="max-w-[880px]">
        <p className="occhiello text-ambra">
          {[genere, tempoDiLettura(a.content)].filter(Boolean).join(" · ")}
        </p>
        <h1 className="mt-3 break-words font-serif font-semibold leading-[1.08] tracking-[-0.02em] [hyphens:auto]" style={{ fontSize: "clamp(32px, 4.6vw, 60px)" }}>
          {a.title}
        </h1>
        {a.excerpt && <p className="mt-4 font-serif text-[19px] leading-[29px] text-inchiostro-2 md:text-[21px] md:leading-[32px]">{a.excerpt}</p>}
        <p className="mt-4 text-piccolo text-inchiostro-3">{[a.author_name, dataLunga(a.published_at)].filter(Boolean).join(" · ")}</p>
      </header>
      {a.cover_url && (
        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-lg bg-carta-bassa md:aspect-[16/7]">
          <Image src={a.cover_url} alt={a.title} fill priority sizes="(min-width: 1180px) 1180px, 100vw" className="object-cover" />
        </div>
      )}
      <div className="mt-10 flex flex-wrap gap-12">
        <div className="min-w-0 flex-[999_1_560px]">
          <CorpoArticolo contenuto={a.content} libri={libri} slug={a.slug} autenticato={autenticato} />
        </div>
        {libri.length > 0 && (
          <aside aria-labelledby="libri-citati" className="min-w-0 flex-[1_1_300px] lg:sticky lg:top-6 lg:self-start">
            <h2 id="libri-citati" className="font-serif text-h3 font-semibold">
              Libri citati
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              {libri.map((l) => (
                <LibroCitatoCard key={l.id} libro={l} slug={a.slug} autenticato={autenticato} />
              ))}
            </div>
          </aside>
        )}
      </div>
    </article>
  );
}
