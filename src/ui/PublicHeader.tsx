import Link from "next/link";
import { classiBottone } from "./Button";
import { Logo } from "./Logo";

/** Header pubblico: marchio, Blog, Accedi, Registrati. */
export function PublicHeader() {
  return (
    <header className="mx-auto flex w-full max-w-[1240px] items-center gap-2 px-[clamp(20px,4vw,64px)] py-4">
      <Link href="/" aria-label="Readable, home">
        <Logo />
      </Link>
      <nav aria-label="Navigazione pubblica" className="ml-auto flex items-center gap-1 sm:gap-2">
        <Link href="/blog" className="hidden h-11 items-center rounded-pulsante px-3 font-semibold text-inchiostro-2 hover:text-inchiostro sm:inline-flex">
          Blog
        </Link>
        <Link href="/login" className="inline-flex h-11 items-center rounded-pulsante px-3 font-semibold text-inchiostro hover:text-ambra">
          Accedi
        </Link>
        <Link href="/login?scheda=registrati" className={classiBottone("primario", true)}>
          Registrati
        </Link>
      </nav>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-linea">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-4 px-[clamp(20px,4vw,64px)] py-8 text-piccolo text-inchiostro-2">
        <Logo size={20} />
        <nav aria-label="Link del sito" className="ml-auto flex gap-4">
          <Link href="/blog" className="hover:text-inchiostro">Blog</Link>
          <Link href="/login" className="hover:text-inchiostro">Accedi</Link>
        </nav>
        <p className="w-full text-didascalia text-inchiostro-3">Gratis, senza pubblicità. Funziona su iPhone, Android e computer.</p>
      </div>
    </footer>
  );
}
