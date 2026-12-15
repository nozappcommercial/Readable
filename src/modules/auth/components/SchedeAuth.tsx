"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/ui/Button";

export type Scheda = "accedi" | "registrati";

const ORDINE: Scheda[] = ["accedi", "registrati"];
const ETICHETTE: Record<Scheda, string> = { accedi: "Accedi", registrati: "Registrati" };
const DURATA = 280;

type Fase = "fermo" | "prepara" | "anima";

const ridotto = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Schede Accedi ↔ Registrati (pattern ARIA Tabs) con cambio animato:
 * la pillola scorre (280 ms), il contenitore anima l'altezza (misurata con ResizeObserver),
 * il pannello uscente scivola di 32 px verso la scheda che lasci e quello entrante arriva
 * dal lato opposto. Alla fine il pannello nascosto è inert, aria-hidden e visibility hidden.
 */
export function SchedeAuth({
  scheda,
  onCambia,
  pannelli,
  className,
}: {
  scheda: Scheda;
  onCambia: (s: Scheda) => void;
  pannelli: Record<Scheda, ReactNode>;
  className?: string;
}) {
  const [visibile, setVisibile] = useState<Scheda>(scheda); // il pannello «in primo piano»
  const [uscente, setUscente] = useState<Scheda | null>(null);
  const [fase, setFase] = useState<Fase>("fermo");
  const [altezza, setAltezza] = useState<number | null>(null);
  const contenitore = useRef<HTMLDivElement>(null);
  const pannello = useRef<Record<Scheda, HTMLDivElement | null>>({ accedi: null, registrati: null });
  const altezze = useRef<Record<Scheda, number>>({ accedi: 0, registrati: 0 });
  const tab = useRef<Record<Scheda, HTMLButtonElement | null>>({ accedi: null, registrati: null });
  const daMettereAFuoco = useRef(false);
  const puntatore = useRef<string>("mouse");

  // Misura le altezze dei pannelli e del contenitore (anche quando cambiano, per esempio con gli errori).
  useEffect(() => {
    const ro = new ResizeObserver((voci) => {
      for (const v of voci) {
        const el = v.target as HTMLElement;
        altezze.current[el.dataset.pannello as Scheda] = el.offsetHeight;
      }
    });
    ORDINE.forEach((s) => pannello.current[s] && ro.observe(pannello.current[s]!));
    return () => ro.disconnect();
  }, []);

  // La scheda richiesta cambia: parte la transizione (stato derivato dalla prop, durante il render).
  const [precedente, setPrecedente] = useState(scheda);
  if (scheda !== precedente) {
    setPrecedente(scheda);
    if (ridotto()) {
      setVisibile(scheda);
      setUscente(null);
      setFase("fermo");
      setAltezza(null);
    } else {
      setUscente(visibile);
      setVisibile(scheda);
      setFase("prepara");
    }
  }

  // «prepara» ha messo il pannello entrante sul lato giusto senza transizione: ora si anima.
  useLayoutEffect(() => {
    if (fase !== "prepara") return;
    const c = contenitore.current;
    const da = (uscente && (pannello.current[uscente]?.offsetHeight || altezze.current[uscente])) || 0;
    const a = pannello.current[visibile]?.offsetHeight || altezze.current[visibile];
    if (c && da) {
      // Altezza di partenza applicata subito, poi letta per fissarla prima della transizione.
      c.style.transition = "none";
      c.style.height = `${da}px`;
      void c.offsetHeight;
    }
    setAltezza(a);
    setFase("anima");
  }, [fase, visibile, uscente]);

  useEffect(() => {
    if (fase !== "anima") return;
    if (daMettereAFuoco.current) {
      daMettereAFuoco.current = false;
      pannello.current[visibile]?.querySelector<HTMLElement>("input, select, textarea")?.focus({ preventScroll: true });
    }
    const t = setTimeout(() => {
      setFase("fermo");
      setUscente(null);
      setAltezza(null);
    }, DURATA);
    return () => clearTimeout(t);
  }, [fase, visibile]);

  // Con movimento ridotto il focus va comunque sul primo campo.
  useEffect(() => {
    if (fase === "fermo" && daMettereAFuoco.current) {
      daMettereAFuoco.current = false;
      pannello.current[visibile]?.querySelector<HTMLElement>("input, select, textarea")?.focus({ preventScroll: true });
    }
  }, [fase, visibile]);

  function scegli(s: Scheda, daTastiera: boolean) {
    if (s === scheda) return;
    daMettereAFuoco.current = daTastiera || puntatore.current === "touch" || puntatore.current === "pen";
    onCambia(s);
  }

  function tasto(e: KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const i = ORDINE.indexOf(scheda);
    const n = e.key === "Home" ? 0 : e.key === "End" ? ORDINE.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + ORDINE.length) % ORDINE.length;
    tab.current[ORDINE[n]]?.focus();
    scegli(ORDINE[n], true);
  }

  // Direzione: +1 andando a destra (Registrati), −1 tornando a sinistra (Accedi).
  const direzione = uscente ? (ORDINE.indexOf(visibile) > ORDINE.indexOf(uscente) ? 1 : -1) : 1;

  function stile(s: Scheda): React.CSSProperties {
    const attivo = s === visibile;
    const inUscita = s === uscente;
    if (fase === "fermo" || (!attivo && !inUscita)) {
      return attivo ? { position: "relative" } : { position: "absolute", inset: "0 0 auto 0", visibility: "hidden", opacity: 0 };
    }
    const transizione = `transform ${DURATA}ms var(--ease-standard), opacity 200ms var(--ease-standard)`;
    if (attivo) {
      return fase === "prepara"
        ? { position: "relative", transform: `translateX(${direzione * 32}px)`, opacity: 0, transition: "none" }
        : { position: "relative", transform: "translateX(0)", opacity: 1, transition: transizione };
    }
    return {
      position: "absolute",
      inset: "0 0 auto 0",
      transform: fase === "prepara" ? "translateX(0)" : `translateX(${-direzione * 32}px)`,
      opacity: fase === "prepara" ? 1 : 0,
      transition: fase === "prepara" ? "none" : transizione,
      pointerEvents: "none",
    };
  }

  const indice = ORDINE.indexOf(scheda);
  return (
    <div className={className}>
      <div role="tablist" aria-label="Accedi o registrati" onKeyDown={tasto} className="relative grid grid-cols-2 gap-1 rounded-gruppo bg-carta-bassa p-1">
        <span
          aria-hidden="true"
          className="pillola-scheda absolute inset-y-1 left-1 rounded-pulsante bg-carta-alta shadow-1"
          style={{ width: "calc(50% - 6px)", transform: indice ? "translateX(calc(100% + 4px))" : "translateX(0)" }}
        />
        {ORDINE.map((s) => {
          const sel = s === scheda;
          return (
            <button
              key={s}
              ref={(el) => {
                tab.current[s] = el;
              }}
              type="button"
              role="tab"
              id={`scheda-${s}`}
              aria-selected={sel}
              aria-controls={`pannello-${s}`}
              tabIndex={sel ? 0 : -1}
              onPointerDown={(e) => {
                puntatore.current = e.pointerType;
              }}
              onClick={(e) => scegli(s, e.detail === 0)}
              className={cx(
                "etichetta-scheda relative z-10 flex min-h-11 items-center justify-center rounded-[9px] px-3 text-piccolo font-semibold",
                sel ? "text-inchiostro" : "text-inchiostro-2 hover:text-inchiostro",
              )}
            >
              {ETICHETTE[s]}
            </button>
          );
        })}
      </div>

      <div
        ref={contenitore}
        className="relative mt-6"
        style={{
          height: altezza ?? undefined,
          overflow: fase === "fermo" ? undefined : "hidden",
          transition: fase === "anima" ? `height ${DURATA}ms var(--ease-standard)` : undefined,
        }}
      >
        {ORDINE.map((s) => {
          const nascosto = s !== visibile && !(s === uscente && fase !== "fermo");
          return (
            <div
              key={s}
              ref={(el) => {
                pannello.current[s] = el;
              }}
              data-pannello={s}
              id={`pannello-${s}`}
              role="tabpanel"
              aria-labelledby={`scheda-${s}`}
              aria-hidden={s !== visibile ? true : undefined}
              inert={nascosto || s !== visibile ? true : undefined}
              style={stile(s)}
            >
              {pannelli[s]}
            </div>
          );
        })}
      </div>
    </div>
  );
}
