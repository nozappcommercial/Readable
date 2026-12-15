"use client";

import { useEffect, useState } from "react";
import { IconLink } from "@/ui/Button";
import { IconaIndietro } from "@/ui/icone";
import { Segmented } from "@/ui/Segmented";

type Tema = "chiaro" | "scuro" | "sistema";

function applicaTema(t: Tema) {
  const html = document.documentElement;
  html.classList.add("cambio-tema");
  const scuro = t === "scuro" || (t === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  html.classList.toggle("dark", scuro);
  setTimeout(() => html.classList.remove("cambio-tema"), 220);
}

/** Impostazioni dell'app (dal menu del profilo): per ora l'aspetto. */
export function ImpostazioniView() {
  const [tema, setTema] = useState<Tema>("sistema");
  useEffect(() => {
    queueMicrotask(() => setTema((localStorage.getItem("readable.tema") as Tema) ?? "sistema"));
  }, []);

  function cambiaTema(t: Tema) {
    setTema(t);
    localStorage.setItem("readable.tema", t);
    applicaTema(t);
  }

  return (
    <div className="mx-auto max-w-[560px]">
      <header className="-ml-2 flex items-center gap-2">
        <IconLink href="/profilo" aria-label="Torna al profilo">
          <IconaIndietro />
        </IconLink>
        <h1 className="font-serif text-h2 font-semibold md:text-h1">Impostazioni</h1>
      </header>
      <div className="anim-entra mt-6 flex flex-col gap-8">
        <section>
          <h2 className="mb-2 font-serif text-h3 font-semibold">Aspetto</h2>
          <Segmented
            etichetta="Aspetto"
            valore={tema}
            onCambia={cambiaTema}
            opzioni={[
              { valore: "chiaro", etichetta: "Chiaro" },
              { valore: "scuro", etichetta: "Scuro" },
              { valore: "sistema", etichetta: "Sistema" },
            ]}
          />
        </section>
      </div>
    </div>
  );
}
