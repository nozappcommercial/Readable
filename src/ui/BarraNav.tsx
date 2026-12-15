"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { IconaPiu } from "./icone";
import { VOCI, voceAttiva } from "./Navigazione";

const PRESSIONE_LUNGA = 500;
const DURATA_ETICHETTA = 1500;

/** Schermate a tutto schermo senza barra: il flusso di aggiunta (anteprima 3D e posizionamento compresi). Riordina la nasconde da sé (`html[data-riordina]`). */
export function barraNascosta(path: string) {
  return path === "/aggiungi" || path.startsWith("/aggiungi/");
}

type Voce = (typeof VOCI)[number];

/**
 * Voce della barra: solo icona, la voce attiva mostra anche il nome.
 * Il nome è sempre nel DOM (colonna di griglia 0fr → 1fr), così ogni link ha il suo nome accessibile.
 * Pressione lunga (500 ms) su una voce inattiva: etichetta sopra la barra per 1,5 s, senza aprire la pagina.
 */
function VoceBarra({ voce, attiva }: { voce: Voce; attiva: boolean }) {
  const { href, etichetta, icona: Icona } = voce;
  const idEtichetta = useId();
  const [suggerimento, setSuggerimento] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nascondi = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const premuta = useRef(false);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(nascondi.current);
    },
    [],
  );

  function inizia() {
    if (attiva) return;
    premuta.current = false;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      premuta.current = true;
      setSuggerimento(true);
      clearTimeout(nascondi.current);
      nascondi.current = setTimeout(() => setSuggerimento(false), DURATA_ETICHETTA);
    }, PRESSIONE_LUNGA);
  }

  function rilascia() {
    clearTimeout(timer.current);
    if (premuta.current) setSuggerimento(false);
  }

  function clic(e: MouseEvent<HTMLAnchorElement>) {
    // Dopo una pressione lunga il rilascio non apre la pagina.
    if (premuta.current) {
      e.preventDefault();
      premuta.current = false;
    }
  }

  return (
    <li className="relative">
      <Link
        href={href}
        aria-current={attiva ? "page" : undefined}
        aria-describedby={suggerimento ? idEtichetta : undefined}
        className="barra-voce"
        onPointerDown={inizia}
        onPointerUp={rilascia}
        onPointerCancel={rilascia}
        onPointerLeave={rilascia}
        onContextMenu={(e) => e.preventDefault()}
        onClick={clic}
      >
        <Icona size={24} />
        <span className="barra-voce-nome">
          <span className="lbl">{etichetta}</span>
        </span>
      </Link>
      {suggerimento && (
        <span id={idEtichetta} role="tooltip" className="barra-suggerimento">
          {etichetta}
        </span>
      )}
    </li>
  );
}

/**
 * Barra di navigazione mobile (< 768 px), variante «Etichetta sulla voce attiva»:
 * pillola flottante alta 60 px e centrata, con Libreria, Statistiche, +, Consigli, Blog.
 * Quando cambia la voce attiva la vecchia si stringe e la nuova si allarga insieme (CSS, `barra-voce`):
 * la pillola si ricentra da sola perché la sua larghezza segue il contenuto.
 */
export function BarraNavVista({ path }: { path: string }) {
  if (barraNascosta(path)) return null;
  const [libreria, statistiche, consigli, blog] = VOCI;
  return (
    <nav aria-label="Navigazione principale" className="barra-nav nav-app md:hidden">
      <ul className="flex items-center gap-1">
        <VoceBarra voce={libreria} attiva={voceAttiva(path, libreria.href)} />
        <VoceBarra voce={statistiche} attiva={voceAttiva(path, statistiche.href)} />
        <li>
          <Link href="/aggiungi" aria-label="Aggiungi un libro" className="barra-aggiungi">
            <IconaPiu size={26} />
          </Link>
        </li>
        <VoceBarra voce={consigli} attiva={voceAttiva(path, consigli.href)} />
        <VoceBarra voce={blog} attiva={voceAttiva(path, blog.href)} />
      </ul>
    </nav>
  );
}

export function BarraNav() {
  const path = usePathname();
  return <BarraNavVista path={path} />;
}
