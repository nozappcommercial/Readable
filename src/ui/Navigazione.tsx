"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./Button";
import { IconaBlog, IconaConsigli, IconaLibreria, IconaPiu, IconaStatistiche } from "./icone";
import { Marchio } from "./Marchio";
import { Avatar } from "./Varie";

const VOCI = [
  { href: "/libreria", etichetta: "Libreria", lunga: "La tua libreria", icona: IconaLibreria },
  { href: "/statistiche", etichetta: "Statistiche", lunga: "Statistiche", icona: IconaStatistiche },
  { href: "/consigli", etichetta: "Consigli", lunga: "Consigli", icona: IconaConsigli },
  { href: "/blog", etichetta: "Blog", lunga: "Blog", icona: IconaBlog },
];

export function voceAttiva(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`) || (href === "/libreria" && path.startsWith("/libro/"));
}

/** Voce di navigazione: pillola orizzontale da 768 px, icona sopra l'etichetta sotto. */
function Voce({ href, etichetta, lunga, icona: Icona, attiva }: (typeof VOCI)[number] & { attiva: boolean }) {
  return (
    <li className="flex-1 md:flex-none">
      <Link
        href={href}
        aria-current={attiva ? "page" : undefined}
        className={cx(
          "voce-nav flex min-h-[52px] min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold",
          "md:h-[46px] md:min-h-0 md:flex-row md:justify-start md:gap-3 md:px-[14px] md:text-[15px]",
          attiva
            ? "text-ambra md:bg-inchiostro md:font-semibold md:text-carta"
            : "text-inchiostro-2 hover:text-inchiostro md:font-medium md:hover:bg-carta-bassa",
        )}
      >
        <Icona size={20} />
        <span className="md:hidden">{etichetta}</span>
        <span className="hidden md:inline">{lunga}</span>
      </Link>
    </li>
  );
}

/** Pulsante «Aggiungi un libro»: pillola con testo da 768 px, cerchio di 52 px sotto. */
function Aggiungi({ variante }: { variante: "pannello" | "pillola" }) {
  if (variante === "pannello") {
    return (
      <Link
        href="/aggiungi"
        className="mb-[18px] hidden h-12 items-center justify-center gap-2 rounded-full bg-ambra px-5 font-semibold text-su-ambra transition-colors duration-[160ms] hover:bg-ambra-hover md:flex"
      >
        <IconaPiu size={20} />
        Aggiungi un libro
      </Link>
    );
  }
  return (
    <li className="flex flex-1 justify-center md:hidden">
      <Link
        href="/aggiungi"
        aria-label="Aggiungi un libro"
        className="flex size-[52px] items-center justify-center rounded-full bg-ambra text-su-ambra shadow-2 transition-transform duration-[120ms] active:scale-95"
      >
        <IconaPiu size={26} />
      </Link>
    </li>
  );
}

/**
 * Navigazione principale, un solo componente con due presentazioni:
 * da 768 px pannello flottante a sinistra (marchio, «Aggiungi un libro», voci, scheda profilo in fondo);
 * sotto, pillola flottante in basso (Libreria, Statistiche, +, Consigli, Blog, Profilo).
 * Il «+» è nel DOM in due punti (uno solo visibile): così l'ordine di tabulazione segue sempre quello visivo.
 */
export function AppNavVista({ path, nome }: { path: string; nome: string | null }) {
  const profiloAttivo = path === "/profilo";
  const etichettaProfilo = `Profilo e impostazioni${nome ? `, ${nome}` : ""}`;
  return (
    <nav
      aria-label="Navigazione principale"
      className={cx(
        "nav-app z-40",
        // Sotto 768 px: pillola flottante in basso.
        "fixed inset-x-3 bottom-[calc(24px+env(safe-area-inset-bottom))] rounded-full border border-linea bg-carta-alta/[.86] p-1.5 shadow-3 backdrop-blur-[16px] backdrop-saturate-[1.4]",
        // Da 768 px: pannello flottante a sinistra.
        "md:sticky md:inset-auto md:top-4 md:my-4 md:ml-4 md:flex md:min-h-[calc(100vh-32px)] md:w-[248px] md:flex-[0_0_248px] md:flex-col md:self-start md:rounded-[24px] md:bg-carta-alta md:px-3 md:pb-3 md:pt-[22px] md:shadow-1 md:backdrop-blur-none",
      )}
    >
      <Link href="/libreria" className="mb-6 hidden px-2 md:block" aria-label="Readable, vai alla libreria">
        <Marchio />
      </Link>
      <Aggiungi variante="pannello" />
      <ul className="flex items-center md:flex-col md:items-stretch md:gap-1">
        <Voce {...VOCI[0]} attiva={voceAttiva(path, VOCI[0].href)} />
        <Voce {...VOCI[1]} attiva={voceAttiva(path, VOCI[1].href)} />
        <Aggiungi variante="pillola" />
        <Voce {...VOCI[2]} attiva={voceAttiva(path, VOCI[2].href)} />
        <Voce {...VOCI[3]} attiva={voceAttiva(path, VOCI[3].href)} />
        {/* Profilo: avatar nella pillola; da 768 px è la scheda in fondo (fuori da questa lista). */}
        <li className="flex flex-1 justify-center md:hidden">
          <Link
            href="/profilo"
            aria-label={etichettaProfilo}
            aria-current={profiloAttivo ? "page" : undefined}
            className={cx("flex size-[52px] items-center justify-center rounded-full", profiloAttivo && "ring-2 ring-ambra")}
          >
            <Avatar nome={nome} size={32} />
          </Link>
        </li>
      </ul>
      <div className="hidden flex-1 md:block" aria-hidden="true" />
      <Link
        href="/profilo"
        aria-label={etichettaProfilo}
        aria-current={profiloAttivo ? "page" : undefined}
        className={cx(
          "voce-nav hidden h-[60px] items-center gap-3 rounded-[18px] px-2.5 py-2 md:flex",
          profiloAttivo ? "bg-inchiostro text-carta" : "bg-carta-bassa hover:bg-linea",
        )}
      >
        <Avatar nome={nome} size={38} />
        <span className="min-w-0">
          <span className={cx("block truncate font-semibold", profiloAttivo ? "text-carta" : "text-inchiostro")}>{nome || "Il tuo profilo"}</span>
          <span className={cx("block truncate text-didascalia", profiloAttivo ? "text-carta/75" : "text-inchiostro-2")}>Profilo e impostazioni</span>
        </span>
      </Link>
    </nav>
  );
}

export function AppNav({ nome }: { nome: string | null }) {
  const path = usePathname();
  return <AppNavVista path={path} nome={nome} />;
}
