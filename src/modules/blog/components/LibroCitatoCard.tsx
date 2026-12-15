import Link from "next/link";
import { classiBottone, cx } from "@/ui/Button";
import { BookCover } from "@/ui/Copertine";
import { IconaPiu, IconaSpunta } from "@/ui/icone";
import type { LibroCitato } from "../types";

/** Libro citato: copertina 64, titolo, autore · pagine e il pulsante giusto per chi legge. */
export function LibroCitatoCard({ libro, slug, autenticato, className }: { libro: LibroCitato; slug: string; autenticato: boolean; className?: string }) {
  const riga = [libro.authors[0], libro.page_count ? `${libro.page_count} pagine` : null].filter(Boolean).join(" · ");
  let azione;
  if (libro.mio) {
    azione = (
      <Link href={`/libro/${libro.mio}`} aria-label="Già nella tua libreria: apri" className={cx(classiBottone("secondario", true), "border-letto text-letto")}>
        <IconaSpunta size={18} /> Nella libreria
      </Link>
    );
  } else if (!autenticato) {
    azione = (
      <Link href={`/login?next=${encodeURIComponent(`/blog/${slug}`)}`} className={classiBottone("secondario", true)}>
        <IconaPiu size={18} /> Aggiungi alla libreria
      </Link>
    );
  } else if (libro.isbn13) {
    azione = (
      <Link href={`/aggiungi/${libro.isbn13}?stato=to_read`} className={classiBottone("secondario", true)}>
        <IconaPiu size={18} /> Aggiungi alla libreria
      </Link>
    );
  }
  return (
    <div className={cx("not-prose flex gap-4 rounded-lg border border-linea bg-carta-alta p-4 font-sans shadow-1", className)}>
      <BookCover libro={libro} larghezza={64} className="w-16 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <p className="font-serif text-[18px] font-semibold leading-snug">{libro.title}</p>
        {riga && <p className="text-piccolo text-inchiostro-2">{riga}</p>}
        <div className="mt-auto pt-2">{azione}</div>
      </div>
    </div>
  );
}
