import { Suspense } from "react";
import Link from "next/link";
import { ETICHETTE_RUOLO, getPreferenzeTema, richiediRuolo } from "@/core/auth";
import { AllineaTema } from "@/ui/tema/AllineaTema";
import { contaCoda, getMieiArticoli } from "@/modules/redazione/queries";
import { NavRedazione } from "@/modules/redazione/components/NavRedazione";
import { Logo } from "@/ui/Logo";
import { IconaIndietro } from "@/ui/icone";
import { AngoloStaff } from "@/core/components/AngoloStaff";
import { MainRedazione, NavRedazioneDesktop } from "@/modules/redazione/components/NavRedazioneDesktop";

/** Area redazione: strumento di lavoro, sans per i titoli, densità più alta. */
async function Guscio({ children }: { children: React.ReactNode }) {
  const profilo = await richiediRuolo("editor", "admin");
  const admin = profilo.role === "admin";
  const datiProfilo = { nome: profilo.display_name, ruolo: ETICHETTE_RUOLO[profilo.role], email: profilo.email };
  const [miei, coda, tema] = await Promise.all([getMieiArticoli(profilo.id), admin ? contaCoda() : Promise.resolve(0), getPreferenzeTema()]);
  return (
    <div className="min-h-dvh bg-carta">
      <AllineaTema account={tema} />
      {/* Sotto 768 px: intestazione e barra della redazione. Da 768 px: navigazione a pillola sospesa (NavRedazioneDesktop). */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-linea bg-carta-alta px-4 md:hidden">
        <Link href="/redazione" aria-label="Redazione Readable">
          <Logo size={22} />
        </Link>
        <span className="rounded-full bg-inchiostro px-2.5 py-1 text-didascalia font-semibold text-carta">Redazione</span>
        <Link href="/libreria" className="ml-auto hidden h-11 items-center gap-1 rounded-pulsante px-3 text-piccolo font-semibold text-inchiostro-2 hover:text-inchiostro sm:inline-flex">
          <IconaIndietro size={18} /> Torna alla libreria
        </Link>
        <AngoloStaff profilo={datiProfilo} />
      </header>
      <div className="md:hidden">
        <NavRedazione miei={miei.length} coda={coda} admin={admin} />
      </div>
      <NavRedazioneDesktop profilo={datiProfilo} admin={admin} coda={coda} />
      <MainRedazione>{children}</MainRedazione>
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
