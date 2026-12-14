"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./Button";
import { IconaBlog, IconaConsigli, IconaLibreria, IconaPiu, IconaProfilo, IconaStatistiche } from "./icone";
import { Marchio } from "./Marchio";

const VOCI = [
  { href: "/libreria", etichetta: "Libreria", lunga: "La tua libreria", icona: IconaLibreria },
  { href: "/statistiche", etichetta: "Statistiche", lunga: "Statistiche", icona: IconaStatistiche },
  { href: "/consigli", etichetta: "Consigli", lunga: "Consigli", icona: IconaConsigli },
  { href: "/blog", etichetta: "Blog", lunga: "Blog", icona: IconaBlog },
];

function attiva(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`) || (href === "/libreria" && path.startsWith("/libro/"));
}

/** Pillola flottante sotto 1024 px: Libreria, Statistiche, +, Consigli, Blog. */
export function BottomNav() {
  const path = usePathname();
  const voce = (v: (typeof VOCI)[number]) => {
    const on = attiva(path, v.href);
    const Icona = v.icona;
    return (
      <li key={v.href} className="flex-1">
        <Link
          href={v.href}
          aria-current={on ? "page" : undefined}
          className={cx(
            "flex h-14 flex-col items-center justify-center gap-0.5 rounded-[28px] text-[11px] font-semibold transition-colors duration-[120ms]",
            on ? "bg-ambra-tenue text-ambra" : "text-inchiostro-2 hover:text-inchiostro",
          )}
        >
          <Icona size={22} />
          {v.etichetta}
        </Link>
      </li>
    );
  };
  return (
    <nav
      aria-label="Navigazione principale"
      className="nav-basso fixed inset-x-3 bottom-[calc(18px+env(safe-area-inset-bottom))] z-40 h-[68px] rounded-[34px] border border-linea bg-carta-alta/[.82] p-1.5 shadow-[0_10px_30px_rgb(60_40_20/.18),0_2px_6px_rgb(60_40_20/.08)] backdrop-blur-[16px] backdrop-saturate-[1.4] lg:hidden"
    >
      <ul className="flex h-full items-center">
        {VOCI.slice(0, 2).map(voce)}
        <li className="flex flex-1 justify-center">
          <Link
            href="/aggiungi"
            aria-label="Aggiungi un libro"
            className="flex size-[52px] items-center justify-center rounded-full bg-ambra text-su-ambra shadow-2 transition-transform duration-[120ms] active:scale-95"
          >
            <IconaPiu size={26} />
          </Link>
        </li>
        {VOCI.slice(2).map(voce)}
      </ul>
    </nav>
  );
}

/** Barra laterale da 1024 px: marchio, «Aggiungi un libro», voci, Profilo. */
export function Sidebar() {
  const path = usePathname();
  const voci = [...VOCI, { href: "/profilo", etichetta: "Profilo", lunga: "Profilo", icona: IconaProfilo }];
  return (
    <aside className="nav-app fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-linea bg-carta px-4 py-6 lg:flex">
      <Link href="/libreria" className="mb-6 px-2" aria-label="Readable, vai alla libreria">
        <Marchio />
      </Link>
      <Link
        href="/aggiungi"
        className="mb-6 inline-flex h-12 items-center justify-center gap-2 rounded-m bg-ambra px-5 font-semibold text-su-ambra transition-colors hover:bg-ambra-hover"
      >
        <IconaPiu size={20} />
        Aggiungi un libro
      </Link>
      <nav aria-label="Navigazione principale">
        <ul className="flex flex-col gap-1">
          {voci.map((v) => {
            const on = attiva(path, v.href);
            const Icona = v.icona;
            return (
              <li key={v.href}>
                <Link
                  href={v.href}
                  aria-current={on ? "page" : undefined}
                  className={cx(
                    "flex h-11 items-center gap-3 rounded-m px-3 text-corpo font-semibold transition-colors duration-[120ms]",
                    on ? "bg-ambra-tenue text-ambra" : "text-inchiostro-2 hover:bg-carta-bassa hover:text-inchiostro",
                  )}
                >
                  <Icona size={20} />
                  {v.lunga}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
