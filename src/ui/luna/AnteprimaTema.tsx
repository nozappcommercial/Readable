import type { CSSProperties } from "react";
import type { Tema } from "@/lib/tema";
import { cx } from "../Button";

/*
 * Le anteprime prendono i colori dai token del tema mostrato: ogni pezzo ha i suoi `data-tema`/`data-luna`,
 * così i blocchi di globals.css gli assegnano `--carta`, `--ambra`… di quel tema (nessun colore ripetuto qui).
 */
const fondo = (v: string): CSSProperties => ({ background: `var(--${v})` });

/** Tondo di 28 px diviso a metà (fondo chiaro / fondo scuro), con al centro un punto dell'accento chiaro e un anello dell'accento scuro. */
export function TondoTema({ tema, className }: { tema: Tema; className?: string }) {
  return (
    <span aria-hidden="true" className={cx("relative block size-7 shrink-0 overflow-hidden rounded-full border border-linea", className)}>
      <span data-tema={tema} data-luna="chiara" className="absolute inset-y-0 left-0 w-1/2" style={fondo("carta")} />
      <span data-tema={tema} data-luna="scura" className="absolute inset-y-0 right-0 w-1/2" style={fondo("carta")} />
      <span data-tema={tema} data-luna="scura" className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ boxShadow: "0 0 0 2px var(--ambra)" }}>
        <span data-tema={tema} data-luna="chiara" className="block size-full rounded-full" style={fondo("ambra")} />
      </span>
    </span>
  );
}

/** Mezza anteprima grande: un vano di scaffale con tre dorsi e la luna, su carta del tema. */
function Meta({ tema, luna }: { tema: Tema; luna: "chiara" | "scura" }) {
  return (
    <span data-tema={tema} data-luna={luna} className="flex flex-1 flex-col gap-1.5 p-2.5" style={fondo("carta")}>
      <span className="relative flex h-12 items-end gap-[3px] overflow-hidden rounded-t-[4px] px-2" style={fondo("parete")}>
        <span className="absolute right-2 top-1.5 size-2.5 rounded-full" style={{ background: "var(--luna)", boxShadow: "0 0 6px 1px color-mix(in oklab, var(--alone) 50%, transparent)" }} />
        <span className="h-8 w-2 rounded-t-[1px]" style={fondo("inchiostro")} />
        <span className="h-10 w-2.5 rounded-t-[1px]" style={fondo("ambra")} />
        <span className="h-7 w-2 rounded-t-[1px]" style={fondo("inchiostro-2")} />
      </span>
      <span className="h-1 rounded-full" style={fondo("legno")} />
      <span className="mt-1 h-1.5 w-3/4 rounded-full" style={fondo("inchiostro")} />
      <span className="h-1.5 w-1/2 rounded-full" style={fondo("linea-forte")} />
    </span>
  );
}

/** Anteprima grande per le Impostazioni: Luna chiara e Luna scura affiancate. */
export function AnteprimaTema({ tema, className }: { tema: Tema; className?: string }) {
  return (
    <span aria-hidden="true" className={cx("flex overflow-hidden rounded-m border border-linea", className)}>
      <Meta tema={tema} luna="chiara" />
      <Meta tema={tema} luna="scura" />
    </span>
  );
}
