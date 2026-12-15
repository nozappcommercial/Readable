"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./Button";
import { IconaBlog, IconaConsigli, IconaLibreria, IconaPiu, IconaStatistiche } from "./icone";
import { Logo } from "./Logo";

export const VOCI = [
  { href: "/libreria", etichetta: "Libreria", lunga: "La tua libreria", icona: IconaLibreria },
  { href: "/statistiche", etichetta: "Statistiche", lunga: "Statistiche", icona: IconaStatistiche },
  { href: "/consigli", etichetta: "Consigli", lunga: "Consigli", icona: IconaConsigli },
  { href: "/blog", etichetta: "Blog", lunga: "Blog", icona: IconaBlog },
] as const;

/** Voce attiva dal primo segmento del percorso; il dettaglio libro (`/libro/…`) appartiene a Libreria. */
export function voceAttiva(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`) || (href === "/libreria" && path.startsWith("/libro/"));
}

/** Voce del pannello laterale: pillola orizzontale (icona + nome). */
function Voce({ href, lunga, icona: Icona, attiva }: (typeof VOCI)[number] & { attiva: boolean }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={attiva ? "page" : undefined}
        className={cx(
          "voce-nav flex h-[46px] items-center gap-3 rounded-full px-[14px] text-[15px]",
          attiva ? "bg-inchiostro font-semibold text-carta" : "font-medium text-inchiostro-2 hover:bg-carta-bassa hover:text-inchiostro",
        )}
      >
        <Icona size={20} />
        {lunga}
      </Link>
    </li>
  );
}

/**
 * Navigazione principale da 768 px: pannello flottante a sinistra (marchio, «Aggiungi un libro», voci).
 * Sotto i 768 px la navigazione è `BarraNav` (pillola in basso); il profilo sta in `ProfiloAngolo`.
 */
export function AppNavVista({ path }: { path: string }) {
  return (
    <nav
      aria-label="Navigazione principale"
      className="nav-app sticky top-4 z-40 my-4 ml-4 hidden min-h-[calc(100vh-32px)] w-[248px] flex-[0_0_248px] flex-col self-start rounded-[24px] border border-linea bg-carta-alta px-3 pb-3 pt-[22px] shadow-1 md:flex"
    >
      <Link href="/libreria" className="mb-6 block px-2" aria-label="Readable, vai alla tua libreria">
        <Logo />
      </Link>
      <Link
        href="/aggiungi"
        className="mb-[18px] flex h-12 items-center justify-center gap-2 rounded-full bg-ambra px-5 font-semibold text-su-ambra transition-colors duration-[160ms] hover:bg-ambra-hover"
      >
        <IconaPiu size={20} />
        Aggiungi un libro
      </Link>
      <ul className="flex flex-col gap-1">
        {VOCI.map((v) => (
          <Voce key={v.href} {...v} attiva={voceAttiva(path, v.href)} />
        ))}
      </ul>
      <div className="flex-1" aria-hidden="true" />
    </nav>
  );
}

/** Sotto 768 px l'avatar del profilo sta in alto a destra solo nelle sezioni principali (nelle pagine di dettaglio l'angolo è delle loro azioni). */
export function sezionePrincipale(path: string) {
  return path === "/aggiungi" || VOCI.some((v) => v.href === path);
}

export function AppNav() {
  const path = usePathname();
  return <AppNavVista path={path} />;
}
