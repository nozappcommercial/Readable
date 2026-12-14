import { Suspense } from "react";
import Link from "next/link";
import { ETICHETTE_RUOLO, richiediRuolo } from "@/core/auth";
import { contaCoda, getMieiArticoli } from "@/modules/redazione/queries";
import { NavRedazione } from "@/modules/redazione/components/NavRedazione";
import { Marchio } from "@/ui/Marchio";
import { IconaIndietro } from "@/ui/icone";
import { Avatar } from "@/ui/Varie";

/** Area redazione: strumento di lavoro, sans per i titoli, densità più alta. */
async function Guscio({ children }: { children: React.ReactNode }) {
  const profilo = await richiediRuolo("editor", "admin");
  const admin = profilo.role === "admin";
  const [miei, coda] = await Promise.all([getMieiArticoli(profilo.id), admin ? contaCoda() : Promise.resolve(0)]);
  return (
    <div className="min-h-dvh bg-carta">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-linea bg-carta-alta px-4 lg:px-6">
        <Link href="/redazione" aria-label="Redazione Readable">
          <Marchio size={28} />
        </Link>
        <span className="rounded-full bg-inchiostro px-2.5 py-1 text-didascalia font-semibold text-carta">Redazione</span>
        <Link href="/libreria" className="ml-auto hidden h-11 items-center gap-1 rounded-m px-3 text-piccolo font-semibold text-inchiostro-2 hover:text-inchiostro sm:inline-flex">
          <IconaIndietro size={18} /> Torna alla libreria
        </Link>
        <span className="ml-auto flex items-center gap-2 sm:ml-0">
          <Avatar nome={profilo.display_name} size={36} />
          <span className="hidden text-piccolo md:block">
            {profilo.display_name ?? "Redazione"} · {ETICHETTE_RUOLO[profilo.role]}
          </span>
        </span>
      </header>
      <NavRedazione miei={miei.length} coda={coda} admin={admin} />
      <main className="px-4 py-6 lg:ml-[232px] lg:px-10 lg:py-8">{children}</main>
    </div>
  );
}

export default function StaffLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense>
      <Guscio>{children}</Guscio>
    </Suspense>
  );
}
