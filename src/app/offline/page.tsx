import type { Metadata } from "next";
import { Marchio } from "@/ui/Marchio";
import { IconaWifiBarrato } from "@/ui/icone";
import { Riprova } from "./Riprova";

export const metadata: Metadata = { title: "Sei offline" };

/** §18.2 Fallback del service worker quando una pagina non è in cache. */
export default function Offline() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center px-5 text-center">
      <Marchio />
      <span className="anim-respira mt-10 flex size-20 items-center justify-center rounded-full bg-carta-bassa text-inchiostro-2" aria-hidden="true">
        <IconaWifiBarrato size={36} />
      </span>
      <h1 className="mt-6 font-serif text-h1 font-semibold">Sei offline</h1>
      <p className="mt-3 text-inchiostro-2">
        Questa pagina ha bisogno di internet. Quando la connessione torna, riprova: non perdi nulla di quello che hai salvato.
      </p>
      <Riprova />
    </main>
  );
}
