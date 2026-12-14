import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getProfilo } from "@/core/auth";
import { getLibreria, haGusti } from "@/modules/libreria/queries";
import { LibraryView } from "@/modules/libreria/components/LibraryView";
import { ScheletroLibreria } from "@/modules/libreria/components/ScheletroLibreria";
import { ConfineErrore } from "@/ui/Errore";

export const metadata: Metadata = { title: "La tua libreria" };

async function Libreria() {
  const profilo = await getProfilo();
  if (!profilo) redirect("/login?next=/libreria");
  // Primo accesso senza gusti e senza onboarding saltato → onboarding.
  if (!profilo.onboarded_at && !(await haGusti())) redirect("/onboarding");
  const dati = await getLibreria(new Date().getFullYear());
  return <LibraryView dati={dati} nome={profilo.display_name} />;
}

export default function LibreriaPage() {
  return (
    <ConfineErrore
      titolo="Non riusciamo ad aprire la libreria"
      testo="Sembra che la connessione si sia interrotta. I tuoi libri sono al sicuro: riprova tra poco."
    >
      <Suspense fallback={<ScheletroLibreria />}>
        <Libreria />
      </Suspense>
    </ConfineErrore>
  );
}
