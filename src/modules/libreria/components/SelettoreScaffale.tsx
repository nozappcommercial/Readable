"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cx } from "@/ui/Button";
import { IconaGiu, IconaSpunta } from "@/ui/icone";
import type { Scaffale } from "../types";
import { Presenza } from "@/ui/presenza";

/** «Tutti gli scaffali ▾»: listbox per mostrare un solo scaffale (?scaffale=). */
export function SelettoreScaffale({ scaffali, valore, onCambia }: { scaffali: Scaffale[]; valore: string | null; onCambia: (id: string | null) => void }) {
  const [aperto, setAperto] = useState(false);
  const opzioni = [{ id: null as string | null, name: "Tutti gli scaffali" }, ...scaffali];
  const indiceScelto = Math.max(0, opzioni.findIndex((o) => o.id === valore));
  const [attivo, setAttivo] = useState(indiceScelto);
  const lista = useRef<HTMLUListElement>(null);
  const pulsante = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!aperto) return;
    function fuori(e: PointerEvent) {
      if (!lista.current?.contains(e.target as Node) && !pulsante.current?.contains(e.target as Node)) setAperto(false);
    }
    document.addEventListener("pointerdown", fuori);
    return () => document.removeEventListener("pointerdown", fuori);
  }, [aperto]);

  function scegli(i: number) {
    onCambia(opzioni[i].id);
    setAperto(false);
    pulsante.current?.focus();
  }

  function tasto(e: KeyboardEvent) {
    if (e.key === "ArrowDown") setAttivo((a) => Math.min(opzioni.length - 1, a + 1));
    else if (e.key === "ArrowUp") setAttivo((a) => Math.max(0, a - 1));
    else if (e.key === "Home") setAttivo(0);
    else if (e.key === "End") setAttivo(opzioni.length - 1);
    else if (e.key === "Enter" || e.key === " ") scegli(attivo);
    else if (e.key === "Escape" || e.key === "Tab") {
      setAperto(false);
      if (e.key === "Escape") pulsante.current?.focus();
      return;
    } else return;
    e.preventDefault();
  }

  return (
    <div className="relative">
      <button
        ref={pulsante}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={aperto}
        aria-controls={id}
        onClick={() => {
          setAttivo(indiceScelto);
          setAperto((a) => !a);
        }}
        className="inline-flex h-11 max-w-[60vw] items-center gap-1.5 rounded-pulsante border-[1.5px] border-linea-forte bg-carta-alta px-3.5 text-piccolo font-semibold"
      >
        <span className="truncate">{opzioni[indiceScelto].name}</span>
        <IconaGiu size={16} className={cx("shrink-0 transition-transform duration-[120ms]", aperto && "rotate-180")} />
      </button>
      <Presenza aperto={aperto}>
        {(uscita) => (
        <ul
          data-uscita={uscita || undefined}
          ref={(el) => {
            lista.current = el;
            // La lista compare un attimo dopo l'apertura (Presenza): il focus va dato qui.
            if (el && !uscita && document.activeElement !== el) el.focus();
          }}
          id={id}
          role="listbox"
          tabIndex={-1}
          aria-label="Scaffale da mostrare"
          aria-activedescendant={`${id}-${attivo}`}
          onKeyDown={tasto}
          className="anim-dialogo absolute left-0 z-30 mt-2 max-h-72 min-w-56 overflow-y-auto rounded-m border border-linea bg-carta-alta p-1 shadow-3 outline-none lg:left-auto lg:right-0"
        >
          {opzioni.map((o, i) => (
            <li
              key={o.id ?? "tutti"}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === indiceScelto}
              onClick={() => scegli(i)}
              onPointerMove={() => setAttivo(i)}
              className={cx("flex min-h-11 cursor-pointer items-center gap-2 rounded-sm px-3 text-piccolo", i === attivo && "bg-carta-bassa", i === indiceScelto && "font-semibold")}
            >
              <span className="w-4">{i === indiceScelto && <IconaSpunta size={16} />}</span>
              {o.name}
            </li>
          ))}
        </ul>
      )}
      </Presenza>
    </div>
  );
}
