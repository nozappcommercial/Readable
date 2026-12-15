"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/ui/Button";

/** Nav della redazione: 232 px da 1024, barra orizzontale sotto. */
export function NavRedazione({ miei, coda, admin }: { miei: number; coda: number; admin: boolean }) {
  const path = usePathname();
  const voci = [
    { href: "/redazione", etichetta: "I miei articoli", conta: miei, attiva: path === "/redazione" || (path.startsWith("/redazione/") && path !== "/redazione/nuovo") },
    { href: "/redazione/nuovo", etichetta: "Nuovo articolo", attiva: path === "/redazione/nuovo" },
    { href: "/blog/modello", etichetta: "Modelli di pagina", attiva: false },
    ...(admin ? [{ href: "/admin", etichetta: "Approvazioni", conta: coda, ambra: true, attiva: path.startsWith("/admin") }] : []),
  ];
  return (
    <nav aria-label="Redazione" className="border-b border-linea bg-carta-alta lg:fixed lg:bottom-0 lg:top-16 lg:w-[232px] lg:border-b-0 lg:border-r lg:bg-carta">
      <ul className="senza-barra flex gap-1 overflow-x-auto px-3 py-2 lg:flex-col lg:p-4">
        {voci.map((v) => (
          <li key={v.href}>
            <Link
              href={v.href}
              aria-current={v.attiva ? "page" : undefined}
              className={cx(
                "flex h-11 items-center gap-2 whitespace-nowrap rounded-pulsante px-3 text-piccolo font-semibold",
                v.attiva ? "bg-ambra-tenue text-ambra" : "text-inchiostro-2 hover:bg-carta-bassa hover:text-inchiostro",
              )}
            >
              <span className="flex-1">{v.etichetta}</span>
              {"conta" in v && v.conta !== undefined && (
                <span className={cx("min-w-6 rounded-full px-1.5 text-center text-didascalia tabular", "ambra" in v && v.ambra && v.conta > 0 ? "bg-ambra text-su-ambra" : "bg-carta-bassa text-inchiostro-2")}>
                  {v.conta}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
