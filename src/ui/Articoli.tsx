import Image from "next/image";
import Link from "next/link";
import { dataLunga, minutiDiLettura } from "@/lib/formato";
import { cx } from "./Button";
import { IconaLampadina } from "./icone";

export type ArticoloSintesi = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_url: string | null;
  author_name: string | null;
  tags: string[];
  published_at: string;
};

function Immagine({ src, alt, sizes, className }: { src: string | null; alt: string; sizes: string; className?: string }) {
  return (
    <div className={cx("relative overflow-hidden bg-carta-bassa", className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(120%_90%_at_20%_10%,var(--color-ambra-tenue),var(--color-carta-bassa))]" />
      )}
    </div>
  );
}

/** Card grande dell'articolo: un unico link, con il titolo come nome accessibile. */
export function ArticleCard({ articolo, perche, grande, className }: { articolo: ArticoloSintesi; perche?: string; grande?: boolean; className?: string }) {
  return (
    <article className={cx("group relative overflow-hidden rounded-lg border border-linea bg-carta-alta shadow-1", className)}>
      <Immagine src={articolo.cover_url} alt="" sizes={grande ? "(min-width: 1024px) 1180px, 100vw" : "(min-width: 768px) 360px, 100vw"} className={grande ? "aspect-[16/8]" : "aspect-[16/9]"} />
      <div className="p-5">
        {articolo.tags[0] && <p className="occhiello text-ambra">{articolo.tags[0]}</p>}
        <h3 className={cx("mt-1.5 font-serif font-semibold text-inchiostro", grande ? "text-[26px] leading-[32px]" : "text-[20px] leading-[26px]")}>
          <Link href={`/blog/${articolo.slug}`} className="after:absolute after:inset-0 group-hover:text-ambra">
            {articolo.title}
          </Link>
        </h3>
        {articolo.excerpt && <p className="mt-2 line-clamp-3 text-corpo text-inchiostro-2">{articolo.excerpt}</p>}
        {perche && (
          <p className="mt-3 flex items-start gap-2 text-piccolo text-inchiostro-2">
            <IconaLampadina size={18} className="shrink-0 text-ambra" />
            {perche}
          </p>
        )}
        <p className="mt-3 text-didascalia text-inchiostro-3">
          {dataLunga(articolo.published_at)} · {minutiDiLettura(articolo.content)} min
        </p>
      </div>
    </article>
  );
}

/** Riga dell'elenco: immagine 96×112, occhiello genere, titolo serif 18/23, data · minuti. */
export function ArticleRow({ articolo }: { articolo: ArticoloSintesi }) {
  return (
    <article className="group relative flex gap-4 py-4">
      <Immagine src={articolo.cover_url} alt="" sizes="96px" className="h-[112px] w-24 shrink-0 rounded-m" />
      <div className="min-w-0 flex-1">
        {articolo.tags[0] && <p className="occhiello text-ambra">{articolo.tags[0]}</p>}
        <h3 className="mt-1 font-serif text-[18px] font-semibold leading-[23px]">
          <Link href={`/blog/${articolo.slug}`} className="after:absolute after:inset-0 group-hover:text-ambra">
            {articolo.title}
          </Link>
        </h3>
        <p className="mt-2 text-didascalia text-inchiostro-3">
          {dataLunga(articolo.published_at)} · {minutiDiLettura(articolo.content)} min
        </p>
      </div>
    </article>
  );
}
