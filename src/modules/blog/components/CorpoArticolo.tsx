import { comeHtml, dividiTesto, sanificaHtml } from "../html";
import type { LibroCitato } from "../types";
import { LibroCitatoCard } from "./LibroCitatoCard";

/** Testo dell'articolo (max 680 px, serif 19/31) con le card dei libri citati nel punto giusto. */
export function CorpoArticolo({ contenuto, libri, slug, autenticato }: { contenuto: string; libri: LibroCitato[]; slug: string; autenticato: boolean }) {
  const pezzi = dividiTesto(sanificaHtml(comeHtml(contenuto)));
  return (
    <div className="max-w-[680px] [&>.prosa+.prosa]:mt-[1.1em]">
      {pezzi.map((p, i) => {
        if (p.tipo === "html") return <div key={i} className="prosa" dangerouslySetInnerHTML={{ __html: p.html }} />;
        const libro = libri.find((l) => l.isbn13 === p.isbn);
        return libro ? <LibroCitatoCard key={i} libro={libro} slug={slug} autenticato={autenticato} className="my-6" /> : null;
      })}
    </div>
  );
}
