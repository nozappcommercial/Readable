"use client";

import { useRef, type KeyboardEvent } from "react";
import { DESCRIZIONI_TEMA, NOMI_TEMA, TEMI, type Luna, type Tema } from "@/lib/tema";
import { IconLink, cx } from "@/ui/Button";
import { IconaIndietro, IconaSpunta } from "@/ui/icone";
import { AnteprimaTema } from "@/ui/luna/AnteprimaTema";
import { Segmented } from "@/ui/Segmented";
import { useTema } from "@/ui/tema/useTema";

/** Impostazioni dell'app (dal menu del profilo): sezione «Aspetto» con i temi «Luna». */
export function ImpostazioniView() {
  const { tema, luna, setTema, setLuna } = useTema();
  const schede = useRef<(HTMLButtonElement | null)[]>([]);

  // Radiogroup: le frecce spostano scelta e focus, Tab entra solo sul tema scelto.
  function tasto(e: KeyboardEvent<HTMLDivElement>) {
    const passo = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!passo) return;
    e.preventDefault();
    const i = (TEMI.indexOf(tema) + passo + TEMI.length) % TEMI.length;
    setTema(TEMI[i]);
    schede.current[i]?.focus();
  }

  return (
    <div className="mx-auto max-w-[720px]">
      <header className="-ml-2 flex items-center gap-2">
        <IconLink href="/profilo" aria-label="Torna al profilo">
          <IconaIndietro />
        </IconLink>
        <h1 className="font-serif text-h2 font-semibold md:text-h1">Impostazioni</h1>
      </header>
      <div className="anim-entra mt-6 flex flex-col gap-8">
        <section aria-labelledby="titolo-aspetto">
          <h2 id="titolo-aspetto" className="font-serif text-h3 font-semibold">
            Aspetto
          </h2>
          <p className="mt-1 text-piccolo text-inchiostro-2">Tre temi ispirati alla luna, ognuno in Luna chiara e Luna scura.</p>

          <div role="radiogroup" aria-label="Tema" onKeyDown={tasto} className="mt-4 grid gap-3 sm:grid-cols-3">
            {TEMI.map((t, i) => (
              <SchedaTema key={t} tema={t} scelto={t === tema} onScegli={() => setTema(t)} rif={(el) => { schede.current[i] = el; }} />
            ))}
          </div>

          <h3 id="titolo-luna" className="mb-2 mt-6 text-piccolo font-semibold">
            Luna
          </h3>
          <Segmented<Luna>
            etichetta="Luna"
            valore={luna}
            onCambia={setLuna}
            opzioni={[
              { valore: "chiara", etichetta: "Luna chiara" },
              { valore: "scura", etichetta: "Luna scura" },
              { valore: "sistema", etichetta: "Come il telefono" },
            ]}
          />
        </section>
      </div>
    </div>
  );
}

function SchedaTema({ tema, scelto, onScegli, rif }: { tema: Tema; scelto: boolean; onScegli: () => void; rif: (el: HTMLButtonElement | null) => void }) {
  return (
    <button
      ref={rif}
      type="button"
      role="radio"
      aria-checked={scelto}
      tabIndex={scelto ? 0 : -1}
      onClick={onScegli}
      className={cx(
        "scheda flex flex-col gap-3 rounded-lg border bg-carta-alta p-3 text-left text-inchiostro transition-[border-color,box-shadow] duration-[160ms]",
        scelto ? "border-ambra shadow-[0_0_0_3px_var(--color-ambra-tenue)]" : "border-linea hover:border-linea-forte",
      )}
    >
      <AnteprimaTema tema={tema} />
      <span className="flex items-start justify-between gap-2 px-1">
        <span>
          <span className="block font-semibold">{NOMI_TEMA[tema]}</span>
          <span className="mt-0.5 block text-didascalia text-inchiostro-2">{DESCRIZIONI_TEMA[tema]}</span>
        </span>
        {scelto && <IconaSpunta size={20} className="mt-0.5 shrink-0 text-ambra" />}
      </span>
    </button>
  );
}
