"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Mantiene montato il contenuto durante l'animazione d'uscita (`data-uscita`). */
export function usePresenza(aperto: boolean, durata = 300) {
  const [montato, setMontato] = useState(aperto);
  const [uscita, setUscita] = useState(false);
  useEffect(() => {
    if (aperto) {
      queueMicrotask(() => {
        setMontato(true);
        setUscita(false);
      });
      return;
    }
    if (!montato) return;
    queueMicrotask(() => setUscita(true));
    const t = setTimeout(() => {
      setMontato(false);
      setUscita(false);
    }, durata);
    return () => clearTimeout(t);
  }, [aperto, montato, durata]);
  return { montato, uscita };
}

/** Come `aperto && …`, ma lascia il tempo all'uscita: il figlio riceve `uscita` da mettere in `data-uscita`. */
export function Presenza({ aperto, durata = 200, children }: { aperto: boolean; durata?: number; children: (uscita: boolean) => ReactNode }) {
  const { montato, uscita } = usePresenza(aperto, durata);
  return montato ? children(uscita) : null;
}
